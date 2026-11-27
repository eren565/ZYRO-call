import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Settings } from 'lucide-react-native';

/**
 * Shared top bar for the main ZYRO tab screens with quick navigation to Settings.
 */
export default function AppHeader({ title, subtitle }) {
  return (
    <View className="flex-row items-center justify-between border-b border-slate-100 bg-white px-5 py-3.5">
      <View>
        <Text className="text-2xl font-bold tracking-tight text-slate-900">
          {title}
        </Text>
        {subtitle ? (
          <Text className="text-xs font-medium text-slate-500">{subtitle}</Text>
        ) : null}
      </View>

      <Pressable
        onPress={() => router.push('/settings')}
        accessibilityRole="button"
        accessibilityLabel="Open Settings"
        className="h-10 w-10 items-center justify-center rounded-full bg-slate-100 active:bg-slate-200"
      >
        <Settings size={20} color="#334155" />
      </Pressable>
    </View>
  );
}
