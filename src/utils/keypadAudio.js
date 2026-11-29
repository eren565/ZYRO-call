import { Asset } from 'expo-asset';
import {
  createAudioPlayer,
  preload as expoAudioPreload,
  setAudioModeAsync,
} from 'expo-audio';
import {
  DEFAULT_DIALER_SOUND_ID,
  DIALER_SOUND_STYLES,
  getDialerSoundById,
} from '../constants/dialerSounds';
import {
  isNativeSoundPoolAvailable,
  loadNativeSoundAsync,
  playNativeSound,
  releaseNativeSoundPool,
} from '../../modules/zyro-sound-pool';

const PLAYBACK_VOLUME = 1.0;
const DELETE_VOLUME = 0.78;
const VOICE_POOL_SIZE = 2;
const MAX_CACHED_STYLE_POOLS = 2;
const VOICE_REARM_DELAY_MS = 400;
const KEYPAD_KEY_REGEX = /^[0-9*#]$/;

function createSingletonSoundEngine() {
  const stylePools = new Map();
  const localUris = new Map();
  const assetPromises = new Map();
  let audioModePromise = null;
  let audioModeReady = false;
  let preloadPromise = null;
  let disposed = false;

  const ensureAudioMode = () => {
    if (!audioModePromise) {
      audioModePromise = setAudioModeAsync({
        playsInSilentMode: true,
        shouldPlayInBackground: false,
        interruptionMode: 'mixWithOthers',
      })
        .then(() => {
          audioModeReady = true;
        })
        .catch(() => {
          audioModeReady = true;
        });
    }
    return audioModePromise;
  };

  const resolveStyleAssetAsync = async (style) => {
    if (localUris.has(style.id)) {
      return localUris.get(style.id);
    }

    if (!assetPromises.has(style.id)) {
      const promise = (async () => {
        try {
          const asset = Asset.fromModule(style.source);
          await asset.downloadAsync();
          const uri = asset.localUri || asset.uri;
          if (uri) {
            localUris.set(style.id, uri);
            if (isNativeSoundPoolAvailable()) {
              await loadNativeSoundAsync(style.id, uri);
            } else {
              await expoAudioPreload({ uri }).catch(() => {});
            }
          }
          return uri || null;
        } catch {
          return null;
        }
      })();
      assetPromises.set(style.id, promise);
    }

    return assetPromises.get(style.id);
  };

  const createVoice = (style, resolvedUri) => {
    const source = resolvedUri ? { uri: resolvedUri } : style.source;
    const player = createAudioPlayer(source, {
      updateInterval: 60000,
      keepAudioSessionActive: false,
    });
    player.volume = PLAYBACK_VOLUME;
    return {
      player,
      readyAtZero: true,
      hasPlayed: false,
      rearmTimer: null,
    };
  };

  const removeVoice = (voice) => {
    if (!voice) return;
    if (voice.rearmTimer) {
      clearTimeout(voice.rearmTimer);
      voice.rearmTimer = null;
    }
    try {
      voice.player.pause();
      if (typeof voice.player.remove === 'function') {
        voice.player.remove();
      }
    } catch {
      // Ignore cleanup errors
    }
  };

  const evictOldPoolsIfNeeded = (keepId) => {
    while (stylePools.size > MAX_CACHED_STYLE_POOLS) {
      let oldestKey = null;
      for (const key of stylePools.keys()) {
        if (key !== keepId) {
          oldestKey = key;
          break;
        }
      }
      if (!oldestKey) break;
      const stale = stylePools.get(oldestKey);
      stylePools.delete(oldestKey);
      if (stale) {
        for (const voice of stale.voices) {
          removeVoice(voice);
        }
      }
    }
  };

  const ensureStylePool = (styleId) => {
    const resolved = getDialerSoundById(styleId);
    if (!resolved?.source) return null;

    if (stylePools.has(resolved.id)) {
      const existing = stylePools.get(resolved.id);
      stylePools.delete(resolved.id);
      stylePools.set(resolved.id, existing);
      return existing;
    }

    const cachedUri = localUris.get(resolved.id);
    if (!cachedUri) {
      // Trigger async cache first so ExoPlayer never stalls building a null/HTTP player
      resolveStyleAssetAsync(resolved).then((uri) => {
        if (!disposed && uri && !isNativeSoundPoolAvailable()) {
          ensureStylePool(resolved.id);
        }
      });
      return null;
    }

    const voices = [];
    for (let i = 0; i < VOICE_POOL_SIZE; i += 1) {
      try {
        voices.push(createVoice(resolved, cachedUri));
      } catch {
        // Ignore individual voice errors
      }
    }
    if (voices.length === 0) return null;

    const pool = { voices, cursor: 0, style: resolved };
    stylePools.set(resolved.id, pool);
    evictOldPoolsIfNeeded(resolved.id);
    return pool;
  };

  const rearmVoiceLater = (voice) => {
    if (voice.rearmTimer) {
      clearTimeout(voice.rearmTimer);
    }
    voice.rearmTimer = setTimeout(() => {
      voice.rearmTimer = null;
      if (disposed) return;
      try {
        const seekResult = voice.player.seekTo(0);
        if (seekResult && typeof seekResult.then === 'function') {
          seekResult
            .then(() => {
              if (!disposed) {
                voice.readyAtZero = true;
              }
            })
            .catch(() => {});
        } else {
          voice.readyAtZero = true;
        }
      } catch {
        // Fail safely
      }
    }, VOICE_REARM_DELAY_MS);
  };

  const preload = (preferredStyleId = DEFAULT_DIALER_SOUND_ID) => {
    if (disposed) return Promise.resolve();
    ensureAudioMode();

    const resolvedPreferredId = getDialerSoundById(preferredStyleId).id;

    if (preloadPromise) {
      if (!isNativeSoundPoolAvailable()) {
        ensureStylePool(resolvedPreferredId);
      }
      return preloadPromise;
    }

    preloadPromise = Promise.all(
      DIALER_SOUND_STYLES.map(async (style) => {
        const uri = await resolveStyleAssetAsync(style);
        if (
          !disposed &&
          uri &&
          !isNativeSoundPoolAvailable() &&
          style.id === resolvedPreferredId
        ) {
          ensureStylePool(style.id);
        }
      })
    );

    return preloadPromise;
  };

  const stop = () => {
    for (const pool of stylePools.values()) {
      for (const voice of pool.voices) {
        if (voice.rearmTimer) {
          clearTimeout(voice.rearmTimer);
          voice.rearmTimer = null;
        }
        try {
          if (voice.player.playing) {
            voice.player.pause();
          }
          if (voice.hasPlayed) {
            voice.player.seekTo(0).catch(() => {});
          }
          voice.readyAtZero = true;
        } catch {
          // Ignore stop errors
        }
      }
    }
  };

  const triggerPoolVoice = (pool, style, volume) => {
    if (disposed || !pool || pool.voices.length === 0) return;

    const len = pool.voices.length;
    let chosenIdx = -1;

    for (let offset = 0; offset < len; offset += 1) {
      const idx = (pool.cursor + offset) % len;
      if (pool.voices[idx].readyAtZero) {
        chosenIdx = idx;
        break;
      }
    }

    if (chosenIdx === -1) {
      chosenIdx = pool.cursor % len;
    }
    pool.cursor = (chosenIdx + 1) % len;

    let voice = pool.voices[chosenIdx];
    if (voice.player.currentStatus?.error) {
      removeVoice(voice);
      try {
        voice = createVoice(style, localUris.get(style.id));
        pool.voices[chosenIdx] = voice;
      } catch {
        return;
      }
    }

    if (voice.rearmTimer) {
      clearTimeout(voice.rearmTimer);
      voice.rearmTimer = null;
    }

    try {
      voice.player.volume = volume;

      if (voice.readyAtZero) {
        voice.readyAtZero = false;
        voice.hasPlayed = true;
        voice.player.play();
        rearmVoiceLater(voice);
        return;
      }

      const seekResult = voice.player.seekTo(0);
      if (seekResult && typeof seekResult.then === 'function') {
        seekResult
          .then(() => {
            if (!disposed) {
              voice.hasPlayed = true;
              voice.readyAtZero = false;
              voice.player.play();
              rearmVoiceLater(voice);
            }
          })
          .catch(() => {});
      } else {
        voice.hasPlayed = true;
        voice.readyAtZero = false;
        voice.player.play();
        rearmVoiceLater(voice);
      }
    } catch {
      // Fail safely without impacting UI responsiveness
    }
  };

  const playStyle = (
    styleId = DEFAULT_DIALER_SOUND_ID,
    volume = PLAYBACK_VOLUME
  ) => {
    if (disposed) return;

    const resolved = getDialerSoundById(styleId);

    // Fastest path (<10ms): Android SoundPool in native ZYRO builds
    if (isNativeSoundPoolAvailable() && playNativeSound(resolved.id, volume)) {
      return;
    }

    const pool = ensureStylePool(resolved.id);
    if (!pool) {
      resolveStyleAssetAsync(resolved).then((uri) => {
        if (!disposed && uri) {
          if (isNativeSoundPoolAvailable()) {
            playNativeSound(resolved.id, volume);
            return;
          }
          const readyPool = ensureStylePool(resolved.id);
          if (readyPool) {
            ensureAudioMode().then(() => {
              triggerPoolVoice(readyPool, readyPool.style, volume);
            });
          }
        }
      });
      return;
    }

    if (!audioModeReady) {
      ensureAudioMode().then(() => {
        triggerPoolVoice(pool, pool.style, volume);
      });
      return;
    }

    triggerPoolVoice(pool, pool.style, volume);
  };

  const playKey = (digit, styleId = DEFAULT_DIALER_SOUND_ID) => {
    if (!KEYPAD_KEY_REGEX.test(String(digit))) {
      return;
    }
    playStyle(styleId, PLAYBACK_VOLUME);
  };

  const playDigit = (digit, styleId = DEFAULT_DIALER_SOUND_ID) => {
    playKey(digit, styleId);
  };

  const playDelete = (styleId = DEFAULT_DIALER_SOUND_ID) => {
    playStyle(styleId, DELETE_VOLUME);
  };

  const releaseAll = () => {
    disposed = true;
    localUris.clear();
    assetPromises.clear();
    preloadPromise = null;
    for (const pool of stylePools.values()) {
      for (const voice of pool.voices) {
        removeVoice(voice);
      }
    }
    stylePools.clear();
    releaseNativeSoundPool();
  };

  return {
    preload,
    playStyle,
    playKey,
    playDigit,
    playDelete,
    stop,
    releaseAll,
  };
}

let sharedEngine = null;

export function getKeypadSoundEngine() {
  if (!sharedEngine) {
    sharedEngine = createSingletonSoundEngine();
  }
  return sharedEngine;
}

export function preloadKeypadAudio(preferredStyleId = DEFAULT_DIALER_SOUND_ID) {
  return getKeypadSoundEngine().preload(preferredStyleId);
}

/**
 * Returns a controller backed by the warm global ZYRO sound engine.
 * Calling dispose() stops active voices without tearing down preloaded pools across screens.
 */
export function createKeypadSoundController() {
  const engine = getKeypadSoundEngine();
  return {
    preload: (styleId) => engine.preload(styleId),
    playStyle: (styleId, volume) => engine.playStyle(styleId, volume),
    playKey: (digit, styleId) => engine.playKey(digit, styleId),
    playDigit: (digit, styleId) => engine.playDigit(digit, styleId),
    playDelete: (styleId) => engine.playDelete(styleId),
    stop: () => engine.stop(),
    dispose: () => engine.stop(),
    releaseAll: () => {
      engine.releaseAll();
      sharedEngine = null;
    },
  };
}
