import React, { useState } from 'react';
import { Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';

/**
 * ZYRO Settings screen accessible from the header gear icon.
 */
export default function SettingsScreen() {
  const [hapticsEnabled, setHapticsEnabled] = useState(true);
  const [autoNotesPrompt, setAutoNotesPrompt] = useState(true);

  return (
    <SafeAreaView edges={['top', 'bottom']} className="flex-1 bg-white">
      <View className="flex-row items-center gap-3 border-b border-slate-100 px-5 py-3.5">
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Go Back"
          className="h-10 w-10 items-center justify-center rounded-full bg-slate-100 active:bg-slate-200"
        >
          <ArrowLeft size={20} color="#0F172A" />
        </Pressable>
        <Text className="text-xl font-bold text-slate-900">Settings</Text>
      </View>

      <ScrollView className="flex-1 px-5" contentContainerClassName="py-5 gap-4">
        <View className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
          <View className="flex-row items-center justify-between">
            <View className="flex-1 pr-4">
              <Text className="text-base font-semibold text-slate-900">
                Dialer Haptic Feedback
              </Text>
              <Text className="mt-0.5 text-xs text-slate-500">
                Vibrate gently when pressing keypad digits
              </Text>
            </View>
            <Switch
              value={hapticsEnabled}
              onValueChange={setHapticsEnabled}
              trackColor={{ false: '#CBD5E1', true: '#22C55E' }}
              thumbColor="#FFFFFF"
            />
          </View>
        </View>

        <View className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
          <View className="flex-row items-center justify-between">
            <View className="flex-1 pr-4">
              <Text className="text-base font-semibold text-slate-900">
                Post-Call Note Prompt
              </Text>
              <Text className="mt-0.5 text-xs text-slate-500">
                Remind to save a quick note after important calls
              </Text>
            </View>
            <Switch
              value={autoNotesPrompt}
              onValueChange={setAutoNotesPrompt}
              trackColor={{ false: '#CBD5E1', true: '#22C55E' }}
              thumbColor="#FFFFFF"
            />
          </View>
        </View>

        <View className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
          <Text className="text-sm font-semibold text-slate-900">
            ZYRO Calling App
          </Text>
          <Text className="mt-1 text-xs text-slate-500">Version 1.0.0</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
