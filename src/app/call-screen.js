import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  AppState,
  Linking,
  Platform,
  Pressable,
  Text,
  ToastAndroid,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import {
  RecordingPresets,
  getRecordingPermissionsAsync,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
} from 'expo-audio';
import {
  BellOff,
  Clock,
  Disc,
  Grip,
  Mic,
  MicOff,
  Phone,
  PhoneOff,
  Square,
  Volume2,
  X,
} from 'lucide-react-native';
import CallBackgroundSurface from '../components/profile/CallBackgroundSurface';
import { SimCardIcon } from '../components/profile/ProfileIcons';
import {
  useAppPreferences,
} from '../context/AppPreferencesContext';
import {
  resolveEffectiveCallBackground,
  resolveEffectiveCallBackgroundAsync,
} from '../utils/callBackgroundSystem';
import { saveRecordingEntry } from '../utils/callRecordingsStorage';
import { subscribeContactProfilePrefs } from '../utils/contactProfileStorage';
import { safeBack } from '../utils/navigation';
import {
  getCallRecordingCapabilitiesAsync,
  placeCallWithSimAsync,
  requestSimPermissionsAsync,
} from '../../modules/zyro-sim-manager';

const DTMF_ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['*', '0', '#'],
];

function formatTimerClock(totalSeconds) {
  const sec = Math.max(0, Math.floor(totalSeconds || 0));
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function showCallNotice(title, message) {
  if (Platform.OS === 'android') {
    ToastAndroid.show(message, ToastAndroid.SHORT);
  } else {
    Alert.alert(title, message);
  }
}

/**
 * Shared Incoming, Outgoing, and Active Call screen powered by ZYRO's unified
 * Individual -> Global -> Default background resolution and optional call recording.
 */
export default function CallScreen() {
  const params = useLocalSearchParams();
  const insets = useSafeAreaInsets();
  const { preferences } = useAppPreferences();

  const initialMode =
    params.mode === 'incoming' || params.mode === 'active'
      ? params.mode
      : 'outgoing';
  const paramContactId = typeof params.contactId === 'string' ? params.contactId : '';
  const paramNumber = typeof params.number === 'string' ? params.number : '';
  const paramName = typeof params.name === 'string' ? params.name : '';
  const paramImageUri = typeof params.imageUri === 'string' ? params.imageUri : '';
  const simSlot = Number(params.simSlot) || 1;
  const subscriptionId =
    typeof params.subscriptionId === 'string' && params.subscriptionId !== ''
      ? Number(params.subscriptionId)
      : null;
  const isDemoMode = params.demoMode === 'true';
  const autoPlaceNative = params.autoPlaceNative === 'true';

  const [callState, setCallState] = useState(initialMode); // 'incoming' | 'outgoing' | 'active'
  const [isFocused, setIsFocused] = useState(true);
  const [matchedContact, setMatchedContact] = useState(null);
  const [effectiveBackground, setEffectiveBackground] = useState(() =>
    resolveEffectiveCallBackground({
      contactId: paramContactId,
      number: paramNumber,
      globalBackground: preferences.globalCallBackground,
    })
  );
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [muted, setMuted] = useState(false);
  const [speakerOn, setSpeakerOn] = useState(false);
  const [keypadVisible, setKeypadVisible] = useState(false);
  const [silenced, setSilenced] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [recordingNote, setRecordingNote] = useState('');

  const nativeDialInitiatedRef = useRef(false);
  const callDirectionRef = useRef(initialMode === 'incoming' ? 'incoming' : 'outgoing');
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const recorderStartedAtRef = useRef(0);
  const activeRecordingRef = useRef(false);
  const activeRef = useRef(true);

  const loadResolvedCaller = useCallback(async () => {
    const res = await resolveEffectiveCallBackgroundAsync({
      contactId: paramContactId,
      number: paramNumber,
      demoMode: isDemoMode,
      globalBackground: preferences.globalCallBackground,
    });
    if (!activeRef.current) return;
    setMatchedContact(res.matchedContact || null);
    setEffectiveBackground(res.effectiveBackground);
  }, [paramContactId, paramNumber, isDemoMode, preferences.globalCallBackground]);

  useFocusEffect(
    useCallback(() => {
      activeRef.current = true;
      setIsFocused(true);
      loadResolvedCaller();
      const unsub = subscribeContactProfilePrefs(() => {
        loadResolvedCaller();
      });

      return () => {
        activeRef.current = false;
        setIsFocused(false);
        unsub();
      };
    }, [loadResolvedCaller])
  );

  useEffect(() => {
    const sub = AppState.addEventListener('change', (next) => {
      setIsFocused(next === 'active');
    });
    return () => sub.remove();
  }, []);

  // Place native Android cellular call on outgoing launch in Production mode without disrupting telephony.
  useEffect(() => {
    if (!autoPlaceNative || isDemoMode || nativeDialInitiatedRef.current) return;
    const clean = String(paramNumber || '').replace(/[^\d+*#]/g, '');
    if (!clean) return;
    nativeDialInitiatedRef.current = true;

    const timer = setTimeout(async () => {
      if (typeof subscriptionId === 'number' && !Number.isNaN(subscriptionId)) {
        const res = await placeCallWithSimAsync(clean, subscriptionId);
        if (res?.initiated) return;
        if (res?.reason === 'call-permission-denied') {
          const perm = await requestSimPermissionsAsync();
          if (perm?.granted) {
            const retry = await placeCallWithSimAsync(clean, subscriptionId);
            if (retry?.initiated) return;
          }
        }
      }
      Linking.openURL(`tel:${clean}`).catch(() => {});
    }, 120);

    return () => clearTimeout(timer);
  }, [autoPlaceNative, isDemoMode, paramNumber, subscriptionId]);

  // Simulate connecting -> active progression in Demo outgoing mode cleanly.
  useEffect(() => {
    if (!isDemoMode || callState !== 'outgoing') return undefined;
    const timer = setTimeout(() => {
      setCallState('active');
    }, 1600);
    return () => clearTimeout(timer);
  }, [isDemoMode, callState]);

  // Active call duration clock
  useEffect(() => {
    if (callState !== 'active') return undefined;
    const timer = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [callState]);

  // Recording elapsed timer
  useEffect(() => {
    if (!isRecording) return undefined;
    const timer = setInterval(() => {
      setRecordingSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [isRecording]);

  const stopAndPersistRecording = useCallback(async () => {
    if (!activeRecordingRef.current) return null;
    activeRecordingRef.current = false;
    setIsRecording(false);

    try {
      await recorder.stop();
      const recordedUri = recorder.uri;
      const elapsed = Math.max(
        1,
        Math.round((Date.now() - (recorderStartedAtRef.current || Date.now())) / 1000)
      );
      if (recordedUri) {
        const entry = await saveRecordingEntry({
          sourceUri: recordedUri,
          contactId: matchedContact?.id || paramContactId || '',
          number: paramNumber || matchedContact?.phones?.[0]?.number || '',
          contactName: matchedContact?.name || paramName || '',
          callType: callDirectionRef.current,
          durationSeconds: elapsed,
          simSlot,
          createdAt: Date.now(),
          isDemo: false,
        });
        showCallNotice('Recording Saved', 'Added recording to Contact Profile.');
        return entry;
      }
    } catch {
      showCallNotice('Recording Stopped', 'Unable to save captured audio clip.');
    }
    return null;
  }, [matchedContact, paramContactId, paramNumber, paramName, simSlot, recorder]);

  useEffect(() => {
    return () => {
      if (activeRecordingRef.current) {
        activeRecordingRef.current = false;
        recorder.stop().catch(() => {});
      }
    };
  }, [recorder]);

  const handleToggleRecord = useCallback(async () => {
    if (isRecording) {
      await stopAndPersistRecording();
      setRecordingSeconds(0);
      return;
    }

    try {
      let perm = await getRecordingPermissionsAsync();
      if (!perm?.granted) {
        perm = await requestRecordingPermissionsAsync();
      }
      if (!perm?.granted) {
        Alert.alert(
          'Microphone Permission Needed',
          'Grant Microphone permission to save audio recordings in ZYRO.'
        );
        return;
      }

      const caps = await getCallRecordingCapabilitiesAsync();
      if (caps.systemVoiceCallCaptureRestricted) {
        setRecordingNote(
          'Android restricts third-party apps from capturing carrier downlink audio; capturing local microphone audio.'
        );
      }

      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
        interruptionMode: 'mixWithOthers',
      });
      await recorder.prepareToRecordAsync();
      recorder.record();
      recorderStartedAtRef.current = Date.now();
      activeRecordingRef.current = true;
      setRecordingSeconds(0);
      setIsRecording(true);
    } catch {
      activeRecordingRef.current = false;
      setIsRecording(false);
      Alert.alert(
        'Recording Unavailable',
        'Android or the active telephony session did not permit audio capture on this device.'
      );
    }
  }, [isRecording, stopAndPersistRecording, recorder]);

  const handleEndOrDeclineCall = useCallback(async () => {
    if (activeRecordingRef.current) {
      await stopAndPersistRecording();
    }
    safeBack('/(tabs)');
  }, [stopAndPersistRecording]);

  const handleAnswerCall = useCallback(() => {
    callDirectionRef.current = 'incoming';
    setElapsedSeconds(0);
    setCallState('active');
  }, []);

  const displayName =
    matchedContact?.name ||
    (paramName && paramName.trim()) ||
    paramNumber ||
    'Unknown Caller';
  const displayNumber = paramNumber || matchedContact?.phones?.[0]?.number || '';
  const avatarSource = useMemo(() => {
    const uri = matchedContact?.imageUri || paramImageUri;
    if (uri) return { uri };
    return matchedContact?.assignedAvatarSource || null;
  }, [matchedContact, paramImageUri]);
  const initial = (displayName.charAt(0) || '?').toUpperCase();

  const backgroundLabel =
    effectiveBackground.source === 'individual'
      ? 'Individual Contact Background'
      : effectiveBackground.source === 'global'
        ? 'Global ZYRO Background'
        : 'Default ZYRO Background';

  const statusText =
    callState === 'incoming'
      ? silenced
        ? 'Incoming Call (Muted)'
        : 'Incoming ZYRO Call'
      : callState === 'outgoing'
        ? 'Calling...'
        : formatTimerClock(elapsedSeconds);

  return (
    <View style={{ flex: 1, backgroundColor: '#07101A' }}>
      <StatusBar style="light" translucent backgroundColor="transparent" />

      {/* Shared Priority Background Surface */}
      <CallBackgroundSurface
        background={effectiveBackground}
        isFocused={isFocused}
        variant="fullscreen"
        onMediaError={() =>
          setEffectiveBackground({
            source: 'default',
            uri: null,
            type: 'default',
            updatedAt: 0,
            isDefault: true,
          })
        }
      />

      {/* Foreground Call Content */}
      <View
        style={{
          flex: 1,
          paddingTop: insets.top + 16,
          paddingBottom: Math.max(insets.bottom, 24) + 12,
          paddingHorizontal: 22,
          justifyContent: 'space-between',
        }}
      >
        {/* Top Row: Background Source Chip & Back */}
        <View className="flex-row items-center justify-between">
          <View
            style={{
              backgroundColor: 'rgba(10, 18, 30, 0.72)',
              borderColor: 'rgba(56, 189, 248, 0.35)',
              borderWidth: 1,
            }}
            className="flex-row items-center gap-1.5 rounded-full px-3 py-1"
          >
            <SimCardIcon size={13} color="#38BDF8" />
            <Text className="text-[11px] font-semibold text-slate-200">
              SIM {simSlot} · {backgroundLabel}
            </Text>
          </View>

          <Pressable
            onPress={handleEndOrDeclineCall}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Close call screen"
            style={{
              width: 36,
              height: 36,
              borderRadius: 18,
              backgroundColor: 'rgba(10, 18, 30, 0.72)',
              borderWidth: 1,
              borderColor: 'rgba(148, 163, 184, 0.3)',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <X size={18} color="#E2E8F0" />
          </Pressable>
        </View>

        {/* Center Identity */}
        <View className="items-center px-4">
          <View
            style={{
              width: 132,
              height: 132,
              borderRadius: 66,
              borderWidth: 3,
              borderColor: '#22D3EE',
              backgroundColor: '#0E1928',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
              shadowColor: '#22D3EE',
              shadowOpacity: 0.45,
              shadowRadius: 14,
              elevation: 10,
            }}
          >
            {avatarSource ? (
              <Image
                source={avatarSource}
                contentFit="cover"
                cachePolicy="memory-disk"
                style={{ width: '100%', height: '100%' }}
              />
            ) : (
              <Text className="text-4xl font-bold text-cyan-300">{initial}</Text>
            )}
          </View>

          <Text
            numberOfLines={1}
            className="mt-4 text-center text-[28px] font-bold text-white"
          >
            {displayName}
          </Text>
          {displayNumber ? (
            <Text className="mt-1 text-center text-sm font-medium text-slate-200">
              {displayNumber}
            </Text>
          ) : null}

          <View
            style={{
              backgroundColor: 'rgba(15, 24, 38, 0.78)',
              borderColor: 'rgba(56, 189, 248, 0.35)',
              borderWidth: 1,
            }}
            className="mt-3 flex-row items-center gap-2 rounded-full px-4 py-1.5"
          >
            <Clock size={13} color="#38BDF8" />
            <Text className="text-xs font-bold text-cyan-200">{statusText}</Text>
          </View>

          {isRecording ? (
            <View className="mt-2.5 flex-row items-center gap-1.5 rounded-full border border-red-400/50 bg-red-500/20 px-3 py-1">
              <Disc size={12} color="#EF4444" />
              <Text className="text-[11px] font-bold text-red-300">
                Recording · {formatTimerClock(recordingSeconds)}
              </Text>
            </View>
          ) : null}

          {recordingNote ? (
            <Text className="mt-2 max-w-[300px] text-center text-[11px] leading-4 text-slate-300">
              {recordingNote}
            </Text>
          ) : null}
        </View>

        {/* Bottom Controls */}
        <View>
          {callState === 'incoming' ? (
            <View className="gap-7">
              <View className="flex-row justify-center gap-5">
                <Pressable
                  onPress={() => setSilenced((prev) => !prev)}
                  style={{
                    backgroundColor: silenced
                      ? 'rgba(56, 189, 248, 0.25)'
                      : 'rgba(14, 23, 36, 0.82)',
                    borderColor: silenced ? '#38BDF8' : '#293B52',
                    borderWidth: 1,
                  }}
                  className="flex-row items-center gap-2 rounded-full px-4 py-2.5"
                >
                  <BellOff size={16} color="#E2E8F0" />
                  <Text className="text-xs font-semibold text-slate-100">
                    {silenced ? 'Silenced' : 'Silence'}
                  </Text>
                </Pressable>
              </View>

              <View className="flex-row items-center justify-around px-4">
                <View className="items-center gap-2">
                  <Pressable
                    onPress={handleEndOrDeclineCall}
                    accessibilityRole="button"
                    accessibilityLabel="Decline call"
                    style={{
                      width: 72,
                      height: 72,
                      borderRadius: 36,
                      backgroundColor: '#EF4444',
                      alignItems: 'center',
                      justifyContent: 'center',
                      elevation: 6,
                    }}
                    className="active:opacity-85"
                  >
                    <PhoneOff size={28} color="#FFFFFF" />
                  </Pressable>
                  <Text className="text-xs font-semibold text-slate-200">
                    Decline
                  </Text>
                </View>

                <View className="items-center gap-2">
                  <Pressable
                    onPress={handleAnswerCall}
                    accessibilityRole="button"
                    accessibilityLabel="Answer call"
                    style={{
                      width: 72,
                      height: 72,
                      borderRadius: 36,
                      backgroundColor: '#22C55E',
                      alignItems: 'center',
                      justifyContent: 'center',
                      elevation: 6,
                    }}
                    className="active:opacity-85"
                  >
                    <Phone size={28} color="#FFFFFF" />
                  </Pressable>
                  <Text className="text-xs font-semibold text-slate-200">
                    Answer
                  </Text>
                </View>
              </View>
            </View>
          ) : (
            <View className="gap-6">
              {keypadVisible ? (
                <View
                  style={{
                    backgroundColor: 'rgba(12, 20, 32, 0.88)',
                    borderColor: '#243447',
                    borderWidth: 1,
                    borderRadius: 22,
                    padding: 12,
                    gap: 8,
                  }}
                >
                  {DTMF_ROWS.map((row) => (
                    <View key={row.join('')} className="flex-row gap-2">
                      {row.map((digit) => (
                        <Pressable
                          key={digit}
                          onPress={() => showCallNotice('DTMF', `Pressed ${digit}`)}
                          style={{
                            flex: 1,
                            height: 44,
                            borderRadius: 12,
                            backgroundColor: 'rgba(22, 34, 51, 0.9)',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Text className="text-base font-bold text-white">
                            {digit}
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  ))}
                </View>
              ) : null}

              <View
                style={{
                  backgroundColor: 'rgba(12, 20, 32, 0.82)',
                  borderColor: '#243447',
                  borderWidth: 1,
                  borderRadius: 24,
                  paddingVertical: 14,
                  paddingHorizontal: 10,
                }}
                className="flex-row justify-around"
              >
                <Pressable
                  onPress={() => setMuted((prev) => !prev)}
                  className="items-center gap-1.5"
                >
                  <View
                    style={{
                      width: 50,
                      height: 50,
                      borderRadius: 25,
                      backgroundColor: muted ? '#38BDF8' : 'rgba(28, 42, 62, 0.9)',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {muted ? (
                      <MicOff size={20} color="#091018" />
                    ) : (
                      <Mic size={20} color="#FFFFFF" />
                    )}
                  </View>
                  <Text className="text-[11px] font-semibold text-slate-200">
                    Mute
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => setKeypadVisible((prev) => !prev)}
                  className="items-center gap-1.5"
                >
                  <View
                    style={{
                      width: 50,
                      height: 50,
                      borderRadius: 25,
                      backgroundColor: keypadVisible
                        ? '#38BDF8'
                        : 'rgba(28, 42, 62, 0.9)',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Grip size={20} color={keypadVisible ? '#091018' : '#FFFFFF'} />
                  </View>
                  <Text className="text-[11px] font-semibold text-slate-200">
                    Keypad
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => setSpeakerOn((prev) => !prev)}
                  className="items-center gap-1.5"
                >
                  <View
                    style={{
                      width: 50,
                      height: 50,
                      borderRadius: 25,
                      backgroundColor: speakerOn ? '#38BDF8' : 'rgba(28, 42, 62, 0.9)',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Volume2 size={20} color={speakerOn ? '#091018' : '#FFFFFF'} />
                  </View>
                  <Text className="text-[11px] font-semibold text-slate-200">
                    Speaker
                  </Text>
                </Pressable>

                <Pressable
                  onPress={handleToggleRecord}
                  accessibilityRole="button"
                  accessibilityLabel={isRecording ? 'Stop recording' : 'Record call'}
                  className="items-center gap-1.5"
                >
                  <View
                    style={{
                      width: 50,
                      height: 50,
                      borderRadius: 25,
                      backgroundColor: isRecording
                        ? '#EF4444'
                        : 'rgba(28, 42, 62, 0.9)',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {isRecording ? (
                      <Square size={18} color="#FFFFFF" />
                    ) : (
                      <Disc size={20} color="#38BDF8" />
                    )}
                  </View>
                  <Text className="text-[11px] font-semibold text-slate-200">
                    {isRecording ? 'Stop Rec' : 'Record'}
                  </Text>
                </Pressable>
              </View>

              <View className="items-center">
                <Pressable
                  onPress={handleEndOrDeclineCall}
                  accessibilityRole="button"
                  accessibilityLabel="End call"
                  style={{
                    width: 72,
                    height: 72,
                    borderRadius: 36,
                    backgroundColor: '#EF4444',
                    alignItems: 'center',
                    justifyContent: 'center',
                    elevation: 8,
                  }}
                  className="active:opacity-85"
                >
                  <PhoneOff size={28} color="#FFFFFF" />
                </Pressable>
              </View>
            </View>
          )}
        </View>
      </View>
    </View>
  );
}
