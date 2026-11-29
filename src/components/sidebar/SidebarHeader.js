import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Image } from 'expo-image';
import Constants from 'expo-constants';
import { X } from 'lucide-react-native';
import {
  getAppIconById,
  resolveIconShapeAsset,
} from '../../constants/appIcons';
import { useAppPreferences } from '../../context/AppPreferencesContext';

/**
 * Clean ZYRO sidebar header showing active ZYRO app icon preview, app name,
 * tagline, dynamic version, and close button.
 */
const SidebarHeader = React.memo(function SidebarHeader({ theme, onClose }) {
  const { preferences } = useAppPreferences();
  const activeIcon = getAppIconById(preferences.selectedAppIcon);
  const shapeAsset = resolveIconShapeAsset(
    activeIcon,
    preferences.selectedIconShape
  );
  const iconSize = Math.round(34 * (shapeAsset.visualScale || 1));
  const version = Constants.expoConfig?.version || '1.0.0';
  const isDark = theme.isDark;

  return (
    <View className="px-5 pb-4 pt-2">
      <View className="flex-row items-start justify-between">
        <View className="flex-1 flex-row items-center gap-3 pr-3">
          <View
            style={{
              backgroundColor: activeIcon.bgColor,
              borderColor: theme.accent,
              width: 44,
              height: 44,
              borderRadius: shapeAsset.shape === 'circle' ? 22 : 14,
            }}
            className="items-center justify-center overflow-hidden border"
          >
            <Image
              source={shapeAsset.source}
              cachePolicy="memory-disk"
              contentFit="contain"
              style={{ width: iconSize, height: iconSize }}
            />
          </View>

          <View className="flex-1">
            <View className="flex-row items-center gap-2">
              <Text
                className={`text-[24px] font-extrabold tracking-tight ${
                  isDark ? 'text-[#F9FAFB]' : 'text-[#111827]'
                }`}
              >
                ZYRO
              </Text>
            </View>
            <Text
              className={`text-xs font-medium ${
                isDark ? 'text-[#9CA3AF]' : 'text-[#64748B]'
              }`}
            >
              Your calls. Your style. · v{version}
            </Text>
          </View>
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
});

export default SidebarHeader;
