import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Constants from 'expo-constants';
import { Check, Image as ImageIcon, Trash2, Volume2 } from 'lucide-react-native';
import SubScreenHeader from '../components/common/SubScreenHeader';
import CallBackgroundSurface from '../components/profile/CallBackgroundSurface';
import ProfileBackgroundMediaModal from '../components/profile/ProfileBackgroundMediaModal';
import {
  DEFAULT_DIALER_SOUND_ID,
  DIALER_SOUND_STYLES,
} from '../constants/dialerSounds';
import { useAppPreferences } from '../context/AppPreferencesContext';
import { cleanupReplacedBackgroundUriAsync } from '../utils/callBackgroundSystem';
import { createKeypadSoundController } from '../utils/keypadAudio';

/**
 * ZYRO Settings screen accessible from the sidebar, header dropdown, and Dialer header.
 */
export default function SettingsScreen() {
  const { preferences, theme, updatePreferences } = useAppPreferences();
  const [autoNotesPrompt, setAutoNotesPrompt] = useState(true);
  const [bgModalOpen, setBgModalOpen] = useState(false);
  const previewControllerRef = useRef(null);
  const version = Constants.expoConfig?.version || '1.0.0';
  const soundEnabled = preferences.dialerSoundEnabled !== false;
  const selectedSoundId =
    preferences.dialerSoundStyle || DEFAULT_DIALER_SOUND_ID;
  const globalBg = preferences.globalCallBackground || null;

  const handleApplyGlobalBg = useCallback(
    async (media) => {
      const prevUri = preferences.globalCallBackground?.uri;
      updatePreferences({ globalCallBackground: media });
      await cleanupReplacedBackgroundUriAsync(prevUri, media?.uri);
    },
    [preferences.globalCallBackground?.uri, updatePreferences]
  );

  const handleRemoveGlobalBg = useCallback(async () => {
    const prevUri = preferences.globalCallBackground?.uri;
    updatePreferences({ globalCallBackground: null });
    await cleanupReplacedBackgroundUriAsync(prevUri, null);
  }, [preferences.globalCallBackground?.uri, updatePreferences]);

  useEffect(() => {
    const controller = createKeypadSoundController();
    previewControllerRef.current = controller;
    controller.preload(selectedSoundId);

    return () => {
      controller.dispose();
      previewControllerRef.current = null;
    };
  }, []);

  const handleSelectSoundStyle = useCallback(
    (styleId) => {
      updatePreferences({ dialerSoundStyle: styleId });
      if (soundEnabled) {
        previewControllerRef.current?.playStyle(styleId);
      } else {
        previewControllerRef.current?.stop();
      }
    },
    [soundEnabled, updatePreferences]
  );

  const handlePreviewSound = useCallback((styleId) => {
    previewControllerRef.current?.playStyle(styleId);
  }, []);

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      style={{ backgroundColor: theme.background }}
      className="flex-1"
    >
      <SubScreenHeader title="Settings" subtitle="General ZYRO preferences" />

      <ScrollView
        className="flex-1 px-4"
        contentContainerStyle={{ gap: 12, paddingVertical: 16 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Global Call & Profile Background */}
        <View
          style={{
            backgroundColor: theme.surface,
            borderColor: theme.divider,
          }}
          className="rounded-2xl border p-4"
        >
          <View className="flex-row items-center justify-between gap-2">
            <View className="flex-1">
              <Text
                style={{ color: theme.textPrimary }}
                className="text-base font-semibold"
              >
                Global Call & Profile Background
              </Text>
              <Text
                style={{ color: theme.textSecondary }}
                className="mt-0.5 text-xs leading-4"
              >
                Used on profiles and calls unless a contact has an individual override
              </Text>
            </View>
            <View
              style={{ backgroundColor: theme.accentSoft }}
              className="rounded-full px-2.5 py-1"
            >
              <Text style={{ color: theme.accent }} className="text-[11px] font-bold">
                {globalBg
                  ? globalBg.type === 'video'
                    ? 'Global Video'
                    : 'Global Image'
                  : 'Default'}
              </Text>
            </View>
          </View>

          <View
            style={{
              height: 112,
              borderRadius: 14,
              overflow: 'hidden',
              marginTop: 12,
              borderWidth: 1,
              borderColor: theme.divider,
            }}
          >
            <CallBackgroundSurface
              background={
                globalBg || { source: 'default', type: 'default', uri: null }
              }
              isFocused={!bgModalOpen}
              variant="hero"
              onMediaError={handleRemoveGlobalBg}
            />
          </View>

          <View className="mt-3 flex-row gap-2.5">
            <Pressable
              onPress={() => setBgModalOpen(true)}
              style={{ backgroundColor: theme.accentSoft, borderColor: theme.accentBorder }}
              className="flex-1 flex-row items-center justify-center gap-2 rounded-xl border py-2.5 active:opacity-80"
            >
              <ImageIcon size={16} color={theme.accent} />
              <Text style={{ color: theme.accent }} className="text-xs font-bold">
                {globalBg ? 'Change Image / Video' : 'Choose Image / Video'}
              </Text>
            </Pressable>

            {globalBg ? (
              <Pressable
                onPress={handleRemoveGlobalBg}
                style={{
                  backgroundColor: 'rgba(239, 68, 68, 0.12)',
                  borderColor: 'rgba(239, 68, 68, 0.4)',
                }}
                className="flex-row items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2.5 active:opacity-80"
              >
                <Trash2 size={15} color="#EF4444" />
                <Text className="text-xs font-bold text-red-400">Remove</Text>
              </Pressable>
            ) : null}
          </View>
        </View>

        <View
          style={{
            backgroundColor: theme.surface,
            borderColor: theme.divider,
          }}
          className="rounded-2xl border p-4"
        >
          <View className="flex-row items-center justify-between">
            <View className="flex-1 pr-4">
              <Text
                style={{ color: theme.textPrimary }}
                className="text-base font-semibold"
              >
                Keypad Sound
              </Text>
              <Text
                style={{ color: theme.textSecondary }}
                className="mt-0.5 text-xs"
              >
                Play custom ZYRO audio clicks when tapping dialer numbers 0–9
              </Text>
            </View>
            <Switch
              value={soundEnabled}
              onValueChange={(val) => {
                if (!val) {
                  previewControllerRef.current?.stop();
                }
                updatePreferences({ dialerSoundEnabled: val });
              }}
              trackColor={{ false: '#CBD5E1', true: theme.accent }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View
            style={{ backgroundColor: theme.divider }}
            className="my-3.5 h-px"
          />

          <Text
            style={{ color: theme.textSecondary }}
            className="mb-2.5 text-[11px] font-bold uppercase tracking-wider"
          >
            Keypad Sound Style
          </Text>

          <View style={{ opacity: soundEnabled ? 1 : 0.65 }} className="gap-2">
            {DIALER_SOUND_STYLES.map((style) => {
              const selected = selectedSoundId === style.id;

              return (
                <View
                  key={style.id}
                  style={{
                    borderColor: selected ? theme.accent : theme.divider,
                    backgroundColor: selected
                      ? theme.accentSoft
                      : theme.background,
                  }}
                  className="flex-row items-center justify-between rounded-xl border px-3 py-2.5"
                >
                  <Pressable
                    onPress={() => handleSelectSoundStyle(style.id)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    accessibilityLabel={`Select ${style.label} keypad sound`}
                    className="flex-1 flex-row items-center gap-2.5 pr-2"
                  >
                    <View
                      style={{
                        borderColor: selected ? theme.accent : theme.divider,
                        backgroundColor: selected
                          ? theme.accent
                          : 'transparent',
                      }}
                      className="h-5 w-5 items-center justify-center rounded-full border-2"
                    >
                      {selected ? (
                        <Check size={11} color="#FFFFFF" strokeWidth={3} />
                      ) : null}
                    </View>

                    <View className="flex-1">
                      <Text
                        style={{ color: theme.textPrimary }}
                        className="text-sm font-semibold"
                      >
                        {style.label}
                      </Text>
                      <Text
                        style={{ color: theme.textSecondary }}
                        className="text-[11px]"
                      >
                        {style.description}
                      </Text>
                    </View>
                  </Pressable>

                  <Pressable
                    onPress={() => handlePreviewSound(style.id)}
                    hitSlop={6}
                    accessibilityRole="button"
                    accessibilityLabel={`Preview ${style.label}`}
                    style={{
                      backgroundColor: theme.surfaceSecondary,
                      borderColor: theme.divider,
                    }}
                    className="flex-row items-center gap-1 rounded-full border px-2.5 py-1.5 active:opacity-75"
                  >
                    <Volume2 size={13} color={theme.accent} />
                    <Text
                      style={{ color: theme.textPrimary }}
                      className="text-[11px] font-semibold"
                    >
                      Preview
                    </Text>
                  </Pressable>
                </View>
              );
            })}
          </View>
        </View>

        <View
          style={{
            backgroundColor: theme.surface,
            borderColor: theme.divider,
          }}
          className="rounded-2xl border p-4"
        >
          <View className="flex-row items-center justify-between">
            <View className="flex-1 pr-4">
              <Text
                style={{ color: theme.textPrimary }}
                className="text-base font-semibold"
              >
                Keypad Vibration
              </Text>
              <Text
                style={{ color: theme.textSecondary }}
                className="mt-0.5 text-xs"
              >
                Use Android haptic feedback when tapping dialer keys
              </Text>
            </View>
            <Switch
              value={preferences.dialerHapticsEnabled !== false}
              onValueChange={(val) =>
                updatePreferences({ dialerHapticsEnabled: val })
              }
              trackColor={{ false: '#CBD5E1', true: theme.accent }}
              thumbColor="#FFFFFF"
            />
          </View>
        </View>

        <View
          style={{
            backgroundColor: theme.surface,
            borderColor: theme.divider,
          }}
          className="rounded-2xl border p-4"
        >
          <View className="flex-row items-center justify-between">
            <View className="flex-1 pr-4">
              <Text
                style={{ color: theme.textPrimary }}
                className="text-base font-semibold"
              >
                Post-Call Note Prompt
              </Text>
              <Text
                style={{ color: theme.textSecondary }}
                className="mt-0.5 text-xs"
              >
                Remind to save a quick note after important calls
              </Text>
            </View>
            <Switch
              value={autoNotesPrompt}
              onValueChange={setAutoNotesPrompt}
              trackColor={{ false: '#CBD5E1', true: theme.accent }}
              thumbColor="#FFFFFF"
            />
          </View>
        </View>

        <View
          style={{
            backgroundColor: theme.surface,
            borderColor: theme.divider,
          }}
          className="rounded-2xl border p-4"
        >
          <View className="flex-row items-center justify-between">
            <View>
              <Text
                style={{ color: theme.textPrimary }}
                className="text-sm font-semibold"
              >
                ZYRO Calling App
              </Text>
              <Text
                style={{ color: theme.textSecondary }}
                className="mt-1 text-xs"
              >
                Version {version}
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>

      <ProfileBackgroundMediaModal
        visible={bgModalOpen}
        mode="global"
        currentBackground={globalBg}
        onApply={handleApplyGlobalBg}
        onRemove={handleRemoveGlobalBg}
        onClose={() => setBgModalOpen(false)}
      />
    </SafeAreaView>
  );
}
