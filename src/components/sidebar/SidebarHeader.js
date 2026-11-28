import React from 'react';
import { Pressable, Text, View } from 'react-native';
import Constants from 'expo-constants';
import { X } from 'lucide-react-native';

/**
 * Clean ZYRO sidebar header showing app name, tagline, dynamic version, and close button.
 */
export default function SidebarHeader({ theme, onClose }) {
  const version = Constants.expoConfig?.version || '1.0.0';
  const isDark = theme.isDark;

  return (
    <View className="px-5 pb-4 pt-2">
      <View className="flex-row items-start justify-between">
        <View className="flex-1 pr-3">
          <Text
            className={`text-[26px] font-extrabold tracking-tight ${
              isDark ? 'text-[#F9FAFB]' : 'text-[#111827]'
            }`}
          >
            ZYRO
          </Text>
          <Text
            className={`mt-1 text-sm font-medium ${
              isDark ? 'text-[#9CA3AF]' : 'text-[#64748B]'
            }`}
          >
            Your calls. Your style.
          </Text>
          <Text
            className={`mt-1 text-xs font-medium opacity-75 ${
              isDark ? 'text-[#9CA3AF]' : 'text-[#64748B]'
            }`}
          >
            v{version}
          </Text>
        </View>

        <Pressable
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close sidebar"
          className={`h-10 w-10 items-center justify-center rounded-full ${
            isDark ? 'active:bg-[#292B33]' : 'active:bg-[#F1F5F9]'
          }`}
        >
          <X size={22} color={theme.textSecondary} />
        </Pressable>
      </View>
    </View>
  );
}
