import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';

let activePlayer = null;
let activeRecordingId = null;
let activeStatusSub = null;
let activeStatus = {
  playing: false,
  isLoaded: false,
  isBuffering: false,
  currentTime: 0,
  duration: 0,
  error: null,
};

const listenersById = new Map();
const globalListeners = new Set();

function emitForId(id, payload) {
  const subs = listenersById.get(id);
  if (subs) {
    for (const cb of subs) {
      try {
        cb(payload);
      } catch {
        // Ignore subscriber errors
      }
    }
  }
  for (const cb of globalListeners) {
    try {
      cb(id, payload);
    } catch {
      // Ignore subscriber errors
    }
  }
}

function getIdleState(fallbackDuration = 0) {
  return {
    playing: false,
    isLoaded: false,
    isBuffering: false,
    currentTime: 0,
    duration: fallbackDuration,
    error: null,
  };
}

export function getPlaybackStateForRecording(recordingId, fallbackDuration = 0) {
  if (!recordingId || recordingId !== activeRecordingId) {
    return getIdleState(fallbackDuration);
  }
  return {
    ...activeStatus,
    duration: activeStatus.duration > 0 ? activeStatus.duration : fallbackDuration,
  };
}

/**
 * Subscribes a single recording card to real playback progress updates without re-rendering other cards.
 */
export function subscribeRecordingPlayback(recordingId, listener) {
  if (!listenersById.has(recordingId)) {
    listenersById.set(recordingId, new Set());
  }
  listenersById.get(recordingId).add(listener);
  return () => {
    const set = listenersById.get(recordingId);
    if (set) {
      set.delete(listener);
      if (set.size === 0) listenersById.delete(recordingId);
    }
  };
}

function teardownCurrentPlayer() {
  const prevId = activeRecordingId;
  if (activeStatusSub) {
    try {
      activeStatusSub.remove();
    } catch {
      // Ignore
    }
    activeStatusSub = null;
  }
  if (activePlayer) {
    try {
      activePlayer.pause();
      activePlayer.remove();
    } catch {
      // Ignore native player teardown race
    }
    activePlayer = null;
  }
  activeRecordingId = null;
  activeStatus = getIdleState(0);
  if (prevId) {
    emitForId(prevId, getIdleState(0));
  }
}

async function ensurePlaybackAudioMode() {
  try {
    await setAudioModeAsync({
      playsInSilentMode: true,
      allowsRecording: false,
      interruptionMode: 'doNotMix',
      shouldPlayInBackground: false,
      shouldRouteThroughEarpiece: false,
    });
  } catch {
    // Best-effort audio session configuration
  }
}

function resolvePlayerSource(recording) {
  if (recording?.uri) return { uri: recording.uri };
  if (typeof recording?.assetSource === 'number') return recording.assetSource;
  return null;
}

/**
 * Starts, pauses, resumes, or replays a real audio recording using expo-audio,
 * automatically stopping any previously playing recording.
 */
export async function toggleRecordingPlayback(recording) {
  if (!recording?.id) return;
  if (recording.fileMissing) {
    emitForId(recording.id, {
      ...getIdleState(recording.durationSeconds || 0),
      error: 'Audio file could not be found on this device.',
    });
    return;
  }

  const source = resolvePlayerSource(recording);
  if (!source) {
    emitForId(recording.id, {
      ...getIdleState(recording.durationSeconds || 0),
      error: 'No valid audio source attached to this recording.',
    });
    return;
  }

  // Same recording tapped: toggle pause/resume or replay if finished.
  if (activeRecordingId === recording.id && activePlayer) {
    try {
      if (activeStatus.playing) {
        activePlayer.pause();
        activeStatus = { ...activeStatus, playing: false };
        emitForId(recording.id, { ...activeStatus });
      } else {
        const dur = activeStatus.duration || recording.durationSeconds || 0;
        if (dur > 0 && activeStatus.currentTime >= dur - 0.15) {
          await activePlayer.seekTo(0);
          activeStatus = { ...activeStatus, currentTime: 0 };
        }
        await ensurePlaybackAudioMode();
        activePlayer.play();
        activeStatus = { ...activeStatus, playing: true, error: null };
        emitForId(recording.id, { ...activeStatus });
      }
    } catch {
      teardownCurrentPlayer();
      emitForId(recording.id, {
        ...getIdleState(recording.durationSeconds || 0),
        error: 'Unable to control playback for this audio file.',
      });
    }
    return;
  }

  // Switching recordings: release any previous active player immediately.
  teardownCurrentPlayer();
  await ensurePlaybackAudioMode();

  try {
    const player = createAudioPlayer(source, { updateInterval: 180 });
    activePlayer = player;
    activeRecordingId = recording.id;
    activeStatus = {
      playing: true,
      isLoaded: Boolean(player.isLoaded),
      isBuffering: Boolean(player.isBuffering),
      currentTime: 0,
      duration:
        Number(player.duration) > 0
          ? Number(player.duration)
          : recording.durationSeconds || 0,
      error: null,
    };
    emitForId(recording.id, { ...activeStatus });

    activeStatusSub = player.addListener('playbackStatusUpdate', (status) => {
      if (activeRecordingId !== recording.id) return;

      const resolvedDuration =
        Number(status?.duration) > 0
          ? Number(status.duration)
          : activeStatus.duration || recording.durationSeconds || 0;
      const didFinish = Boolean(status?.didJustFinish);
      const nextCurrentTime = didFinish
        ? 0
        : Math.max(0, Math.min(resolvedDuration || Number.MAX_SAFE_INTEGER, Number(status?.currentTime) || 0));

      if (didFinish) {
        try {
          player.pause();
          player.seekTo(0).catch(() => {});
        } catch {
          // Ignore seek reset race
        }
      }

      activeStatus = {
        playing: didFinish ? false : Boolean(status?.playing),
        isLoaded: Boolean(status?.isLoaded),
        isBuffering: Boolean(status?.isBuffering),
        currentTime: nextCurrentTime,
        duration: resolvedDuration,
        error: status?.error ? String(status.error) : null,
      };
      emitForId(recording.id, { ...activeStatus });
    });

    player.play();
  } catch {
    teardownCurrentPlayer();
    emitForId(recording.id, {
      ...getIdleState(recording.durationSeconds || 0),
      error: 'This recording file cannot be played.',
    });
  }
}

/**
 * Seeks real audio playback to the target second offset on the active player,
 * or prepares and seeks if seeking a paused/unloaded recording card.
 */
export async function seekRecordingPlayback(recording, targetSeconds) {
  if (!recording?.id || recording.fileMissing) return;
  const bounded = Math.max(0, Number(targetSeconds) || 0);

  if (activeRecordingId === recording.id && activePlayer) {
    try {
      await activePlayer.seekTo(bounded);
      activeStatus = { ...activeStatus, currentTime: bounded, error: null };
      emitForId(recording.id, { ...activeStatus });
    } catch {
      // Ignore native seek race
    }
    return;
  }

  // User dragged slider on another card: start paused at requested timestamp.
  const source = resolvePlayerSource(recording);
  if (!source) return;

  teardownCurrentPlayer();
  await ensurePlaybackAudioMode();
  try {
    const player = createAudioPlayer(source, { updateInterval: 180 });
    activePlayer = player;
    activeRecordingId = recording.id;
    activeStatus = {
      playing: false,
      isLoaded: Boolean(player.isLoaded),
      isBuffering: Boolean(player.isBuffering),
      currentTime: bounded,
      duration: recording.durationSeconds || 0,
      error: null,
    };
    emitForId(recording.id, { ...activeStatus });

    activeStatusSub = player.addListener('playbackStatusUpdate', (status) => {
      if (activeRecordingId !== recording.id) return;
      const resolvedDuration =
        Number(status?.duration) > 0
          ? Number(status.duration)
          : activeStatus.duration || recording.durationSeconds || 0;
      const didFinish = Boolean(status?.didJustFinish);
      activeStatus = {
        playing: didFinish ? false : Boolean(status?.playing),
        isLoaded: Boolean(status?.isLoaded),
        isBuffering: Boolean(status?.isBuffering),
        currentTime: didFinish ? 0 : Number(status?.currentTime) || 0,
        duration: resolvedDuration,
        error: status?.error ? String(status.error) : null,
      };
      emitForId(recording.id, { ...activeStatus });
    });

    await player.seekTo(bounded);
  } catch {
    teardownCurrentPlayer();
  }
}

/**
 * Releases any active AudioPlayer cleanly when leaving Contact Profile or starting a call.
 */
export function stopAllRecordingPlayback() {
  teardownCurrentPlayer();
}
