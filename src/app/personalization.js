import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import {
  AppWindow,
  ChevronRight,
  Images,
  Palette,
} from 'lucide-react-native';
import SubScreenHeader from '../components/common/SubScreenHeader';
import {
  getAppIconById,
  resolveIconShapeAsset,
} from '../constants/appIcons';
import {
  THEME_MODES,
  useAppPreferences,
} from '../context/AppPreferencesContext';
import {
  AVATAR_COLLECTIONS,
  getCachedAvatarLibraryState,
  loadAvatarLibraryState,
} from '../utils/avatarLibraryStorage';
import { safePush } from '../utils/navigation';

function formatAvatarBadge(state) {
  if (!state) return '';
  const activeCols = AVATAR_COLLECTIONS.filter(
    (col) => state.collections?.[col.id]?.enabled
  );
  if (state.simpleStyleEnabled) {
    return 'Simple';
  }
  if (state.autoAssignEnabled && activeCols.length > 0) {
    const totalSelected = activeCols.reduce(
      (sum, col) =>
        sum + (state.collections?.[col.id]?.selectedAvatarIds?.length || 0),
      0
    );
    return `${totalSelected} active`;
  }
  return '';
}

/**
 * Redesigned Personalize ZYRO hub featuring Theme & Colors and App Icon
 * while keeping Avatar Library accessible below.
 */
export default function PersonalizationScreen() {
  const { preferences, theme } = useAppPreferences();
  const [avatarBadgeText, setAvatarBadgeText] = useState(() =>
    formatAvatarBadge(getCachedAvatarLibraryState())
  );

  useFocusEffect(
    useCallback(() => {
      let active = true;
      loadAvatarLibraryState()
        .then((state) => {
          if (!active) return;
          setAvatarBadgeText(formatAvatarBadge(state));
        })
        .catch(() => {});
      return () => {
        active = false;
      };
    }, [])
  );

  const activeThemeLabel =
    THEME_MODES.find((m) => m.id === preferences.themeMode)?.label ||
    'System Default';
  const activeIcon = getAppIconById(preferences.selectedAppIcon);
  const activeIconShape = resolveIconShapeAsset(
    activeIcon,
    preferences.selectedIconShape
  );

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      style={{ backgroundColor: theme.background }}
      className="flex-1"
    >
      <SubScreenHeader
        title="Personalize ZYRO"
        subtitle="Appearance, accent colors & app icon"
      />

      <ScrollView
        className="flex-1 px-4"
        contentContainerStyle={{ paddingVertical: 16, gap: 14 }}
        showsVerticalScrollIndicator={false}
      >
        {/* 1. Theme & Colors */}
        <Pressable
          onPress={() => safePush('/theme-colors')}
          accessibilityRole="button"
          accessibilityLabel="Open Theme & Colors"
          style={({ pressed }) => ({
            backgroundColor: pressed ? theme.pressed : theme.surface,
            borderColor: theme.divider,
          })}
          className="flex-row items-center justify-between rounded-2xl border p-4"
        >
          <View className="flex-1 flex-row items-center gap-3.5 pr-3">
            <View
              style={{ backgroundColor: theme.accentSoft }}
              className="h-12 w-12 items-center justify-center rounded-2xl"
            >
              <Palette size={23} color={theme.accent} />
            </View>

            <View className="flex-1">
              <View className="flex-row flex-wrap items-center gap-2">
                <Text
                  style={{ color: theme.textPrimary }}
                  className="text-base font-bold"
                >
                  Theme & Colors
                </Text>
                <View
                  style={{ backgroundColor: theme.accentSoft }}
                  className="flex-row items-center gap-1.5 rounded-full px-2.5 py-0.5"
                >
                  <View
                    style={{ backgroundColor: theme.accent }}
                    className="h-2 w-2 rounded-full"
                  />
                  <Text
                    style={{ color: theme.accent }}
                    className="text-[10.5px] font-bold"
                  >
                    {activeThemeLabel}
                  </Text>
                </View>
              </View>

              <Text
                style={{ color: theme.textSecondary }}
                className="mt-1 text-xs leading-4"
              >
                Customize your app appearance, theme and accent colors.
              </Text>
            </View>
          </View>

          <ChevronRight size={20} color={theme.textSecondary} />
        </Pressable>

        {/* 2. App Icon (Directly below Theme & Colors) */}
        <Pressable
          onPress={() => safePush('/app-icon')}
          accessibilityRole="button"
          accessibilityLabel="Open App Icon"
          style={({ pressed }) => ({
            backgroundColor: pressed ? theme.pressed : theme.surface,
            borderColor: theme.divider,
          })}
          className="flex-row items-center justify-between rounded-2xl border p-4"
        >
          <View className="flex-1 flex-row items-center gap-3.5 pr-3">
            <View
              style={{ backgroundColor: theme.accentSoft }}
              className="h-12 w-12 items-center justify-center rounded-2xl"
            >
              <AppWindow size={23} color={theme.accent} />
            </View>

            <View className="flex-1">
              <View className="flex-row flex-wrap items-center gap-2">
                <Text
                  style={{ color: theme.textPrimary }}
                  className="text-base font-bold"
                >
                  App Icon
                </Text>
                <View
                  style={{ backgroundColor: theme.accentSoft }}
                  className="flex-row items-center gap-1.5 rounded-full px-2 py-0.5"
                >
                  <Image
                    source={activeIconShape.source}
                    cachePolicy="memory-disk"
                    contentFit="contain"
                    style={{
                      width: 14,
                      height: 14,
                      borderRadius: activeIconShape.shape === 'circle' ? 7 : 3,
                    }}
                  />
                  <Text
                    style={{ color: theme.accent }}
                    className="text-[10.5px] font-bold"
                  >
                    {activeIcon.label}
                  </Text>
                </View>
              </View>

              <Text
                style={{ color: theme.textSecondary }}
                className="mt-1 text-xs leading-4"
              >
                Choose your favourite ZYRO app icon.
              </Text>
            </View>
          </View>

          <ChevronRight size={20} color={theme.textSecondary} />
        </Pressable>

        {/* Subtle divider + Avatar Library */}
        <View
          style={{ backgroundColor: theme.divider }}
          className="my-1 h-px"
        />

        <Pressable
          onPress={() => safePush('/avatar-library')}
          accessibilityRole="button"
          accessibilityLabel="Open Avatar Library"
          style={({ pressed }) => ({
            backgroundColor: pressed ? theme.pressed : theme.surface,
            borderColor: theme.divider,
          })}
          className="flex-row items-center justify-between rounded-2xl border p-4"
        >
          <View className="flex-1 flex-row items-center gap-3.5 pr-3">
            <View
              style={{ backgroundColor: theme.accentSoft }}
              className="h-12 w-12 items-center justify-center rounded-2xl"
            >
              <Images size={23} color={theme.accent} />
            </View>
            <View className="flex-1">
              <View className="flex-row items-center gap-2">
                <Text
                  style={{ color: theme.textPrimary }}
                  className="text-base font-bold"
                >
                  Avatar Library
                </Text>
                {avatarBadgeText ? (
                  <View
                    style={{ backgroundColor: theme.accentSoft }}
                    className="rounded-full px-2 py-0.5"
                  >
                    <Text
                      style={{ color: theme.accent }}
                      className="text-[10px] font-bold"
                    >
                      {avatarBadgeText}
                    </Text>
                  </View>
                ) : null}
              </View>
              <Text
                style={{ color: theme.textSecondary }}
                className="mt-0.5 text-xs"
              >
                Choose and manage your contact avatars.
              </Text>
            </View>
          </View>

          <ChevronRight size={20} color={theme.textSecondary} />
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}
