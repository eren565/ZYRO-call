import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  Share,
  Text,
  TextInput,
  ToastAndroid,
  View,
} from 'react-native';
import {
  AudioLines,
  Download,
  Edit3,
  EllipsisVertical,
  Mic,
  Pause,
  Play,
  Share2,
  Trash2,
  X,
} from 'lucide-react-native';
import {
  getPlaybackStateForRecording,
  seekRecordingPlayback,
  subscribeRecordingPlayback,
  toggleRecordingPlayback,
} from '../../utils/callAudioManager';
import {
  deleteRecordingEntry,
  exportRecordingEntry,
  renameRecordingEntry,
} from '../../utils/callRecordingsStorage';

const CARD_SURFACE = 'rgba(16, 25, 37, 0.92)';
const CARD_BORDER = '#243447';
const INNER_CARD_BG = 'rgba(11, 19, 29, 0.94)';
const INNER_CARD_BORDER = '#1E2D3F';

function formatPlaybackClock(seconds) {
  const safe = Math.max(0, Math.floor(Number(seconds) || 0));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function showRecordingToast(title, message) {
  if (Platform.OS === 'android') {
    ToastAndroid.show(message, ToastAndroid.SHORT);
  } else {
    Alert.alert(title, message);
  }
}

/**
 * Interactive cyan seek bar supporting tap and smooth drag scrubbing tied directly to real audio time.
 */
const RecordingSeekSlider = React.memo(function RecordingSeekSlider({
  currentTime,
  duration,
  disabled,
  onSeekCommit,
}) {
  const trackWidthRef = useRef(1);
  const [draggingRatio, setDraggingRatio] = useState(null);
  const ratioFromLive =
    duration > 0 ? Math.max(0, Math.min(1, currentTime / duration)) : 0;
  const activeRatio = draggingRatio !== null ? draggingRatio : ratioFromLive;

  const computeRatio = useCallback((locationX) => {
    const w = Math.max(1, trackWidthRef.current);
    return Math.max(0, Math.min(1, locationX / w));
  }, []);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !disabled && duration > 0,
        onMoveShouldSetPanResponder: () => !disabled && duration > 0,
        onPanResponderGrant: (evt) => {
          setDraggingRatio(computeRatio(evt.nativeEvent.locationX));
        },
        onPanResponderMove: (evt) => {
          setDraggingRatio(computeRatio(evt.nativeEvent.locationX));
        },
        onPanResponderRelease: (evt) => {
          const r = computeRatio(evt.nativeEvent.locationX);
          setDraggingRatio(null);
          if (duration > 0) {
            onSeekCommit?.(r * duration);
          }
        },
        onPanResponderTerminate: () => {
          setDraggingRatio(null);
        },
      }),
    [disabled, duration, computeRatio, onSeekCommit]
  );

  return (
    <View
      onLayout={(e) => {
        trackWidthRef.current = e.nativeEvent.layout.width || 1;
      }}
      {...panResponder.panHandlers}
      accessibilityRole="adjustable"
      accessibilityLabel="Audio playback progress"
      style={{
        flex: 1,
        height: 28,
        justifyContent: 'center',
      }}
    >
      <View
        style={{
          height: 4,
          borderRadius: 2,
          backgroundColor: '#223346',
          overflow: 'hidden',
        }}
      >
        <View
          style={{
            width: `${Math.round(activeRatio * 1000) / 10}%`,
            height: '100%',
            backgroundColor: '#22D3EE',
          }}
        />
      </View>

      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: `${Math.round(activeRatio * 1000) / 10}%`,
          marginLeft: -6,
          width: 12,
          height: 12,
          borderRadius: 6,
          backgroundColor: '#38BDF8',
          borderWidth: 2,
          borderColor: '#E0F2FE',
          shadowColor: '#22D3EE',
          shadowOpacity: 0.6,
          shadowRadius: 4,
          elevation: 3,
        }}
      />
    </View>
  );
});

/**
 * Isolated, memoized Call Recording card.
 * Subscribes only to its own recordingId so playback ticks never re-render unrelated cards or the profile screen.
 */
export const CallRecordingCard = React.memo(function CallRecordingCard({
  recording,
  isLast = false,
  onPressMenu,
}) {
  const [playback, setPlayback] = useState(() =>
    getPlaybackStateForRecording(recording.id, recording.durationSeconds)
  );
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    setPlayback(
      getPlaybackStateForRecording(recording.id, recording.durationSeconds)
    );
    const unsub = subscribeRecordingPlayback(recording.id, (nextState) => {
      setPlayback(nextState);
    });
    return unsub;
  }, [recording.id, recording.durationSeconds]);

  const effectiveDuration =
    playback.duration > 0 ? playback.duration : recording.durationSeconds || 0;
  const formattedCurrent = formatPlaybackClock(playback.currentTime);
  const formattedTotal = formatPlaybackClock(effectiveDuration);

  const handleTogglePlay = useCallback(() => {
    toggleRecordingPlayback(recording);
  }, [recording]);

  const handleSeek = useCallback(
    (seconds) => {
      seekRecordingPlayback(recording, seconds);
    },
    [recording]
  );

  const handleDownload = useCallback(async () => {
    if (downloading) return;
    setDownloading(true);
    try {
      const res = await exportRecordingEntry(recording);
      if (res?.success) {
        showRecordingToast(
          res.alreadyExists ? 'Already Downloaded' : 'Recording Downloaded',
          res.alreadyExists
            ? `Saved in ${res.displayPath}`
            : `Saved to ${res.displayPath}`
        );
      } else {
        Alert.alert(
          'Export Unavailable',
          res?.error || 'Could not export this audio file to Android Downloads.'
        );
      }
    } finally {
      setDownloading(false);
    }
  }, [downloading, recording]);

  return (
    <View
      style={{
        marginHorizontal: 14,
        backgroundColor: CARD_SURFACE,
        borderLeftWidth: 1,
        borderRightWidth: 1,
        borderColor: CARD_BORDER,
        paddingHorizontal: 13,
        paddingBottom: isLast ? 4 : 9,
      }}
    >
      <View
        style={{
          backgroundColor: INNER_CARD_BG,
          borderWidth: 1,
          borderColor: playback.playing ? '#29577A' : INNER_CARD_BORDER,
          borderRadius: 14,
          paddingHorizontal: 12,
          paddingVertical: 11,
          gap: 10,
        }}
      >
        {/* Row 1: Waveform icon + Recording Type/Date/Time + Overflow Menu */}
        <View className="flex-row items-center justify-between gap-2.5">
          <View className="flex-1 flex-row items-center gap-3">
            <View
              style={{
                width: 40,
                height: 40,
                borderRadius: 11,
                backgroundColor: '#0F2538',
                borderWidth: 1,
                borderColor: '#1E4668',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <AudioLines size={19} color="#38BDF8" />
            </View>

            <View className="flex-1">
              <Text
                numberOfLines={1}
                className="text-[13.5px] font-bold text-white"
              >
                {recording.title}
              </Text>
              <Text
                numberOfLines={1}
                className="mt-0.5 text-[11.5px] text-slate-400"
              >
                {recording.dateTimeLabel}
                {recording.fileMissing ? ' · File unavailable' : ''}
              </Text>
            </View>
          </View>

          <Pressable
            onPress={() => onPressMenu?.(recording)}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={`Recording options for ${recording.title}`}
            className="h-8 w-8 items-center justify-center rounded-full active:opacity-70"
          >
            <EllipsisVertical size={17} color="#E2E8F0" />
          </Pressable>
        </View>

        {/* Row 2: Play/Pause + Current Time + Interactive Seek Slider + Total Duration + Download */}
        <View className="flex-row items-center gap-2.5">
          <Pressable
            onPress={handleTogglePlay}
            accessibilityRole="button"
            accessibilityLabel={playback.playing ? 'Pause recording' : 'Play recording'}
            style={{
              width: 34,
              height: 34,
              borderRadius: 17,
              borderWidth: 1.5,
              borderColor: recording.fileMissing ? '#475569' : '#38BDF8',
              backgroundColor: playback.playing
                ? 'rgba(56, 189, 248, 0.16)'
                : 'rgba(13, 25, 38, 0.9)',
              alignItems: 'center',
              justifyContent: 'center',
            }}
            className="active:opacity-75"
          >
            {playback.playing ? (
              <Pause size={15} color="#38BDF8" fill="#38BDF8" />
            ) : (
              <Play
                size={15}
                color={recording.fileMissing ? '#64748B' : '#38BDF8'}
                fill={recording.fileMissing ? '#64748B' : '#38BDF8'}
              />
            )}
          </Pressable>

          <Text
            style={{ fontVariant: ['tabular-nums'], minWidth: 36 }}
            className="text-[11.5px] font-medium text-slate-300"
          >
            {formattedCurrent}
          </Text>

          <RecordingSeekSlider
            currentTime={playback.currentTime}
            duration={effectiveDuration}
            disabled={Boolean(recording.fileMissing)}
            onSeekCommit={handleSeek}
          />

          <Text
            style={{ fontVariant: ['tabular-nums'], minWidth: 36, textAlign: 'right' }}
            className="text-[11.5px] font-medium text-slate-300"
          >
            {formattedTotal}
          </Text>

          <Pressable
            onPress={handleDownload}
            hitSlop={8}
            disabled={downloading}
            accessibilityRole="button"
            accessibilityLabel={`Download ${recording.title}`}
            className="h-8 w-8 items-center justify-center rounded-full active:opacity-70"
          >
            {downloading ? (
              <ActivityIndicator size="small" color="#38BDF8" />
            ) : (
              <Download size={17} color="#38BDF8" />
            )}
          </Pressable>
        </View>

        {playback.error ? (
          <Text className="text-[11px] font-medium text-red-400">
            {playback.error}
          </Text>
        ) : null}
      </View>
    </View>
  );
});

/**
 * Header cap for the Call Recordings section seamlessly joining with virtualized cards below.
 */
export const CallRecordingsHeaderCard = React.memo(function CallRecordingsHeaderCard({
  count,
  isDemoMode,
}) {
  const hasItems = count > 0;
  return (
    <View
      style={{
        marginHorizontal: 14,
        backgroundColor: CARD_SURFACE,
        borderTopWidth: 1,
        borderLeftWidth: 1,
        borderRightWidth: 1,
        borderBottomWidth: hasItems ? 0 : 1,
        borderColor: CARD_BORDER,
        borderTopLeftRadius: 18,
        borderTopRightRadius: 18,
        borderBottomLeftRadius: hasItems ? 0 : 18,
        borderBottomRightRadius: hasItems ? 0 : 18,
        paddingHorizontal: 13,
        paddingTop: 13,
        paddingBottom: hasItems ? 11 : 13,
      }}
    >
      <View className="flex-row items-center justify-between gap-2">
        <View className="flex-row items-center gap-2">
          <Mic size={17} color="#38BDF8" />
          <Text className="text-[15px] font-bold text-white">
            Call Recordings
          </Text>
        </View>

        <View
          style={{
            backgroundColor: '#122436',
            borderWidth: 1,
            borderColor: '#254463',
            borderRadius: 999,
            paddingHorizontal: 11,
            paddingVertical: 4,
          }}
        >
          <Text className="text-[11.5px] font-semibold text-cyan-300">
            {count} {count === 1 ? 'Recording' : 'Recordings'}
          </Text>
        </View>
      </View>

      {!hasItems ? (
        <View
          style={{
            marginTop: 11,
            backgroundColor: INNER_CARD_BG,
            borderWidth: 1,
            borderColor: INNER_CARD_BORDER,
            borderRadius: 13,
            paddingHorizontal: 14,
            paddingVertical: 18,
            alignItems: 'center',
          }}
        >
          <Mic size={22} color="#38BDF8" />
          <Text className="mt-2 text-[13.5px] font-semibold text-slate-200">
            No call recordings yet.
          </Text>
          <Text className="mt-1 text-center text-[11.5px] leading-4 text-slate-400">
            {isDemoMode
              ? 'Demo recordings linked to this contact will appear here.'
              : 'Recordings saved in ZYRO for this contact will appear here automatically.'}
          </Text>
        </View>
      ) : null}
    </View>
  );
});

/**
 * Bottom rounded border cap closing the Call Recordings card when items exist.
 */
export function CallRecordingsFooterCard({ visible }) {
  if (!visible) return null;
  return (
    <View
      style={{
        marginHorizontal: 14,
        height: 11,
        backgroundColor: CARD_SURFACE,
        borderLeftWidth: 1,
        borderRightWidth: 1,
        borderBottomWidth: 1,
        borderColor: CARD_BORDER,
        borderBottomLeftRadius: 18,
        borderBottomRightRadius: 18,
      }}
    />
  );
}

/**
 * Overflow menu + rename dialog modals for an individual call recording item.
 */
export function RecordingActionsModalHost({
  selectedRecording,
  onCloseMenu,
  onDeleted,
  onRenamed,
}) {
  const [renameOpen, setRenameOpen] = useState(false);
  const [renameText, setRenameText] = useState('');

  useEffect(() => {
    if (selectedRecording) {
      setRenameText(selectedRecording.title || '');
    }
  }, [selectedRecording]);

  const currentPlayback = selectedRecording
    ? getPlaybackStateForRecording(
        selectedRecording.id,
        selectedRecording.durationSeconds
      )
    : null;

  const handlePlayFromMenu = useCallback(() => {
    const rec = selectedRecording;
    onCloseMenu?.();
    if (rec) {
      toggleRecordingPlayback(rec);
    }
  }, [selectedRecording, onCloseMenu]);

  const handleOpenRename = useCallback(() => {
    setRenameOpen(true);
  }, []);

  const handleSaveRename = useCallback(async () => {
    if (!selectedRecording || !renameText.trim()) return;
    if (selectedRecording.isDemo) {
      showRecordingToast('Demo Mode', 'Sample demo titles remain fixed.');
      setRenameOpen(false);
      onCloseMenu?.();
      return;
    }
    const ok = await renameRecordingEntry(selectedRecording.id, renameText);
    setRenameOpen(false);
    onCloseMenu?.();
    if (ok) {
      onRenamed?.();
      showRecordingToast('Renamed', 'Recording title updated.');
    }
  }, [selectedRecording, renameText, onCloseMenu, onRenamed]);

  const handleShareRecording = useCallback(async () => {
    const rec = selectedRecording;
    onCloseMenu?.();
    if (!rec) return;
    if (rec.fileMissing) {
      Alert.alert('Unavailable', 'Audio file is missing on device.');
      return;
    }
    try {
      await Share.share({
        title: rec.title,
        url: rec.uri || undefined,
        message: `${rec.title} (${rec.dateTimeLabel})`,
      });
    } catch {
      // User cancelled share sheet
    }
  }, [selectedRecording, onCloseMenu]);

  const handleConfirmDelete = useCallback(() => {
    const rec = selectedRecording;
    onCloseMenu?.();
    if (!rec) return;

    Alert.alert(
      'Delete Recording?',
      `Delete "${rec.title}" (${rec.dateTimeLabel})? This removes both the entry and audio file.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await deleteRecordingEntry(rec);
            onDeleted?.(rec);
            showRecordingToast('Deleted', 'Recording removed.');
          },
        },
      ]
    );
  }, [selectedRecording, onCloseMenu, onDeleted]);

  return (
    <>
      <Modal
        visible={Boolean(selectedRecording) && !renameOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={onCloseMenu}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(4, 8, 15, 0.72)',
            justifyContent: 'flex-end',
          }}
        >
          <Pressable onPress={onCloseMenu} style={{ flex: 1 }} />
          <View
            style={{
              backgroundColor: '#0E1621',
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              borderTopWidth: 1,
              borderColor: '#23344A',
              padding: 18,
              gap: 8,
            }}
          >
            <View className="flex-row items-center justify-between pb-1">
              <View className="flex-1 pr-3">
                <Text numberOfLines={1} className="text-base font-bold text-white">
                  {selectedRecording?.title || 'Recording Options'}
                </Text>
                <Text className="mt-0.5 text-xs text-slate-400">
                  {selectedRecording?.dateTimeLabel}
                </Text>
              </View>
              <Pressable
                onPress={onCloseMenu}
                className="h-9 w-9 items-center justify-center rounded-full bg-[#162333]"
              >
                <X size={17} color="#CBD5E1" />
              </Pressable>
            </View>

            <Pressable
              onPress={handlePlayFromMenu}
              className="flex-row items-center gap-3 rounded-xl bg-[#131E2D] px-4 py-3.5 active:opacity-80"
            >
              {currentPlayback?.playing ? (
                <Pause size={18} color="#38BDF8" />
              ) : (
                <Play size={18} color="#38BDF8" />
              )}
              <Text className="text-sm font-semibold text-white">
                {currentPlayback?.playing ? 'Pause Recording' : 'Play Recording'}
              </Text>
            </Pressable>

            <Pressable
              onPress={handleOpenRename}
              className="flex-row items-center gap-3 rounded-xl bg-[#131E2D] px-4 py-3.5 active:opacity-80"
            >
              <Edit3 size={18} color="#38BDF8" />
              <Text className="text-sm font-semibold text-white">Rename</Text>
            </Pressable>

            <Pressable
              onPress={handleShareRecording}
              className="flex-row items-center gap-3 rounded-xl bg-[#131E2D] px-4 py-3.5 active:opacity-80"
            >
              <Share2 size={18} color="#38BDF8" />
              <Text className="text-sm font-semibold text-white">Share</Text>
            </Pressable>

            <Pressable
              onPress={handleConfirmDelete}
              className="flex-row items-center gap-3 rounded-xl border border-red-500/35 bg-red-500/15 px-4 py-3.5 active:opacity-80"
            >
              <Trash2 size={18} color="#EF4444" />
              <Text className="text-sm font-semibold text-red-400">Delete</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <Modal
        visible={renameOpen && Boolean(selectedRecording)}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setRenameOpen(false)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(4, 8, 15, 0.78)',
            justifyContent: 'center',
            paddingHorizontal: 22,
          }}
        >
          <View
            style={{
              backgroundColor: '#0E1621',
              borderRadius: 22,
              borderWidth: 1,
              borderColor: '#23344A',
              padding: 18,
            }}
          >
            <Text className="text-base font-bold text-white">
              Rename Recording
            </Text>
            <TextInput
              value={renameText}
              onChangeText={setRenameText}
              placeholder="Enter recording title..."
              placeholderTextColor="#64748B"
              style={{
                marginTop: 12,
                backgroundColor: '#091018',
                borderWidth: 1,
                borderColor: '#26384E',
                borderRadius: 12,
                paddingHorizontal: 14,
                paddingVertical: 11,
                color: '#F8FAFC',
                fontSize: 14,
              }}
            />
            <View className="mt-4 flex-row gap-2.5">
              <Pressable
                onPress={() => {
                  setRenameOpen(false);
                  onCloseMenu?.();
                }}
                style={{
                  flex: 1,
                  height: 44,
                  borderRadius: 12,
                  backgroundColor: '#131E2D',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text className="text-xs font-bold text-slate-300">Cancel</Text>
              </Pressable>
              <Pressable
                onPress={handleSaveRename}
                style={{
                  flex: 1,
                  height: 44,
                  borderRadius: 12,
                  backgroundColor: '#16A34A',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text className="text-xs font-bold text-white">Save</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}
