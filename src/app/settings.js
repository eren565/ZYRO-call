import React, { useState } from 'react';
import { ScrollView, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Constants from 'expo-constants';
import SubScreenHeader from '../components/common/SubScreenHeader';
import { useAppPreferences } from '../context/AppPreferencesContext';

/**
 * ZYRO Settings screen accessible from the sidebar, header dropdown, and Dialer header.
 */
export default function SettingsScreen() {
  const { preferences, theme, updatePreferences } = useAppPreferences();
  const [autoNotesPrompt, setAutoNotesPrompt] = useState(true);
  const version = Constants.expoConfig?.version || '1.0.0';
  const isDark = theme.isDark;

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      className={`flex-1 ${isDark ? 'bg-[#17181D]' : 'bg-white'}`}
    >
      <SubScreenHeader title="Settings" subtitle="General ZYRO preferences" />

      <ScrollView
        className="flex-1 px-4"
        contentContainerClassName="gap-3 py-4"
        showsVerticalScrollIndicator={false}
      >
        <View
          className={`rounded-2xl border p-4 ${
            isDark
              ? 'border-[#343640] bg-[#1F2128]'
              : 'border-[#E5E7EB] bg-[#F8FAFC]'
          }`}
        >
          <View className="flex-row items-center justify-between">
            <View className="flex-1 pr-4">
              <Text
                className={`text-base font-semibold ${
                  isDark ? 'text-[#F9FAFB]' : 'text-[#111827]'
                }`}
              >
                Keypad Sound
              </Text>
              <Text
                className={`mt-0.5 text-xs ${
                  isDark ? 'text-[#9CA3AF]' : 'text-[#64748B]'
                }`}
              >
                Play custom ZYRO audio clicks when tapping dialer keys
              </Text>
            </View>
            <Switch
              value={preferences.dialerSoundEnabled !== false}
              onValueChange={(val) =>
                updatePreferences({ dialerSoundEnabled: val })
              }
              trackColor={{ false: '#CBD5E1', true: theme.accent }}
              thumbColor="#FFFFFF"
            />
          </View>
        </View>

        <View
          className={`rounded-2xl border p-4 ${
            isDark
              ? 'border-[#343640] bg-[#1F2128]'
              : 'border-[#E5E7EB] bg-[#F8FAFC]'
          }`}
        >
          <View className="flex-row items-center justify-between">
            <View className="flex-1 pr-4">
              <Text
                className={`text-base font-semibold ${
                  isDark ? 'text-[#F9FAFB]' : 'text-[#111827]'
                }`}
              >
                Keypad Vibration
              </Text>
              <Text
                className={`mt-0.5 text-xs ${
                  isDark ? 'text-[#9CA3AF]' : 'text-[#64748B]'
                }`}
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
          className={`rounded-2xl border p-4 ${
            isDark
              ? 'border-[#343640] bg-[#1F2128]'
              : 'border-[#E5E7EB] bg-[#F8FAFC]'
          }`}
        >
          <View className="flex-row items-center justify-between">
            <View className="flex-1 pr-4">
              <Text
                className={`text-base font-semibold ${
                  isDark ? 'text-[#F9FAFB]' : 'text-[#111827]'
                }`}
              >
                Post-Call Note Prompt
              </Text>
              <Text
                className={`mt-0.5 text-xs ${
                  isDark ? 'text-[#9CA3AF]' : 'text-[#64748B]'
                }`}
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
          className={`rounded-2xl border p-4 ${
            isDark
              ? 'border-[#343640] bg-[#1F2128]'
              : 'border-[#E5E7EB] bg-[#F8FAFC]'
          }`}
        >
          <Text
            className={`text-sm font-semibold ${
              isDark ? 'text-[#F9FAFB]' : 'text-[#111827]'
            }`}
          >
            ZYRO Calling App
          </Text>
          <Text
            className={`mt-1 text-xs ${
              isDark ? 'text-[#9CA3AF]' : 'text-[#64748B]'
            }`}
          >
            Version {version}
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
