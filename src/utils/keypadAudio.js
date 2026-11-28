import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';

const ZYRO_SOUNDS = {
  low: require('../../assets/sounds/zyro-click.wav'),
  mid: require('../../assets/sounds/zyro-click-mid.wav'),
  high: require('../../assets/sounds/zyro-click-high.wav'),
  delete: require('../../assets/sounds/zyro-delete.wav'),
  call: require('../../assets/sounds/zyro-call.wav'),
};

const DIGIT_VARIANT = {
  '1': 'low',
  '4': 'low',
  '7': 'low',
  '*': 'low',
  '2': 'mid',
  '5': 'mid',
  '8': 'mid',
  '0': 'mid',
  '3': 'high',
  '6': 'high',
  '9': 'high',
  '#': 'high',
};

const PLAYBACK_VOLUME = 0.8;

/**
 * Low-latency ZYRO audio controller using bundled WAV assets, 0.8 playback volume,
 * silent-mode respect, and single-voice gating to avoid overlapping clicks.
 */
export function createKeypadSoundController() {
  const players = new Map();
  const playedBefore = new Set();
  let activePlayer = null;
  let audioModePromise = null;
  let playToken = 0;
  let disposed = false;

  const ensureAudioMode = () => {
    if (!audioModePromise) {
      audioModePromise = setAudioModeAsync({
        playsInSilentMode: false,
        shouldPlayInBackground: false,
        interruptionMode: 'mixWithOthers',
      }).catch(() => {});
    }
    return audioModePromise;
  };

  const getPlayer = (variantKey) => {
    const source = ZYRO_SOUNDS[variantKey];
    if (!source) return null;

    if (!players.has(variantKey)) {
      const player = createAudioPlayer(source);
      player.volume = PLAYBACK_VOLUME;
      players.set(variantKey, player);
    }
    return players.get(variantKey);
  };

  const preload = () => {
    ensureAudioMode();
    for (const key of Object.keys(ZYRO_SOUNDS)) {
      try {
        getPlayer(key);
      } catch {
        // Ignore individual preload failures
      }
    }
  };

  const playVariant = (variantKey) => {
    if (disposed) return;
    ensureAudioMode();

    const nextPlayer = getPlayer(variantKey);
    if (!nextPlayer) return;

    const currentToken = ++playToken;

    try {
      if (activePlayer && activePlayer !== nextPlayer) {
        activePlayer.pause();
      }
      activePlayer = nextPlayer;
      nextPlayer.volume = PLAYBACK_VOLUME;

      if (!playedBefore.has(variantKey)) {
        playedBefore.add(variantKey);
        nextPlayer.play();
        return;
      }

      nextPlayer.pause();
      nextPlayer
        .seekTo(0)
        .then(() => {
          if (!disposed && currentToken === playToken) {
            nextPlayer.play();
          }
        })
        .catch(() => {
          if (!disposed && currentToken === playToken) {
            nextPlayer.play();
          }
        });
    } catch {
      // Fail safely without breaking keypad input
    }
  };

  const playKey = (digit) => {
    playVariant(DIGIT_VARIANT[digit] || 'low');
  };

  const playDelete = () => {
    playVariant('delete');
  };

  const playCall = () => {
    playVariant('call');
  };

  const dispose = () => {
    disposed = true;
    playToken += 1;
    activePlayer = null;
    playedBefore.clear();
    for (const player of players.values()) {
      try {
        player.pause();
        if (typeof player.remove === 'function') {
          player.remove();
        }
        if (typeof player.release === 'function') {
          player.release();
        }
      } catch {
        // Ignore cleanup errors
      }
    }
    players.clear();
  };

  return { preload, playKey, playDelete, playCall, dispose };
}
