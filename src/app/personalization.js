import React from 'react';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Check, Moon, Smartphone, Sun } from 'lucide-react-native';
import SubScreenHeader from '../components/common/SubScreenHeader';
import { useAppPreferences } from '../context/AppPreferencesContext';

const THEME_MODES = [
  { id: 'system', label: 'System Default', icon: Smartphone },
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'dark', label: 'Dark', icon: Moon },
];

const ACCENT_COLORS = [
  { id: '#22C55E', label: 'ZYRO Green' },
  { id: '#16A34A', label: 'Forest' },
  { id: '#10B981', label: 'Emerald' },
  { id: '#0EA5E9', label: 'Sky' },
];

const APP_ICON_VARIANTS = [
  { id: 'classic', label: 'Classic ZYRO', bg: '#111827', ring: '#22C55E' },
  { id: 'pure-white', label: 'Pure White', bg: '#FFFFFF', ring: '#22C55E' },
  { id: 'mint-glow', label: 'Mint Glow', bg: '#ECFDF5', ring: '#16A34A' },
  { id: 'midnight', label: 'Midnight', bg: '#090D16', ring: '#39E75F' },
  { id: 'emerald', label: 'Emerald', bg: '#064E3B', ring: '#34D399' },
  { id: 'slate', label: 'Slate Minimal', bg: '#334155', ring: '#F8FAFC' },
  { id: 'carbon', label: 'Carbon Lime', bg: '#18181B', ring: '#84CC16' },
];

/**
 * Personalization screen for ZYRO themes, accent colors, appearance, and 7 icon previews.
 */
export default function PersonalizationScreen() {
  const { preferences, theme, updatePreferences } = useAppPreferences();

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      style={{ backgroundColor: theme.background }}
      className="flex-1"
    >
      <SubScreenHeader
        title="Personalize ZYRO"
        subtitle="Themes, accents & icon previews"
      />

      <ScrollView
        className="flex-1 px-4"
        contentContainerStyle={{ paddingVertical: 16, gap: 16 }}
        showsVerticalScrollIndicator={false}
      >
        {/* App Themes / Appearance */}
        <View
          style={{
            backgroundColor: theme.surface,
            borderColor: theme.divider,
          }}
          className="rounded-2xl border p-4"
        >
          <Text
            style={{ color: theme.textPrimary }}
            className="text-base font-bold"
          >
            App Theme & Appearance
          </Text>
          <Text
            style={{ color: theme.textSecondary }}
            className="mt-0.5 text-xs"
          >
            Choose light, dark, or follow your Android device appearance
          </Text>

          <View className="mt-3 gap-2">
            {THEME_MODES.map((mode) => {
              const IconComp = mode.icon;
              const selected = preferences.themeMode === mode.id;
              return (
                <Pressable
                  key={mode.id}
                  onPress={() => updatePreferences({ themeMode: mode.id })}
                  style={{
                    borderColor: selected ? theme.accent : theme.divider,
                    backgroundColor: selected
                      ? 'rgba(34, 197, 94, 0.14)'
                      : theme.background,
                  }}
                  className="flex-row items-center justify-between rounded-xl border px-3.5 py-3"
                >
                  <View className="flex-row items-center gap-3">
                    <IconComp
                      size={20}
                      color={selected ? theme.accent : theme.textSecondary}
                    />
                    <Text
                      style={{ color: theme.textPrimary }}
                      className="text-sm font-semibold"
                    >
                      {mode.label}
                    </Text>
                  </View>
                  {selected ? <Check size={18} color={theme.accent} /> : null}
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Accent Colors */}
        <View
          style={{
            backgroundColor: theme.surface,
            borderColor: theme.divider,
          }}
          className="rounded-2xl border p-4"
        >
          <Text
            style={{ color: theme.textPrimary }}
            className="text-base font-bold"
          >
            Accent Color
          </Text>
          <View className="mt-3 flex-row flex-wrap gap-2.5">
            {ACCENT_COLORS.map((colorItem) => {
              const selected = preferences.accentColor === colorItem.id;
              return (
                <Pressable
                  key={colorItem.id}
                  onPress={() =>
                    updatePreferences({ accentColor: colorItem.id })
                  }
                  style={{
                    borderColor: selected ? colorItem.id : theme.divider,
                    backgroundColor: theme.background,
                  }}
                  className="flex-row items-center gap-2 rounded-full border px-3.5 py-2"
                >
                  <View
                    style={{ backgroundColor: colorItem.id }}
                    className="h-4 w-4 rounded-full"
                  />
                  <Text
                    style={{ color: theme.textPrimary }}
                    className="text-xs font-semibold"
                  >
                    {colorItem.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* 7 ZYRO App Icon Variants (UI Preview) */}
        <View
          style={{
            backgroundColor: theme.surface,
            borderColor: theme.divider,
          }}
          className="rounded-2xl border p-4"
        >
          <Text
            style={{ color: theme.textPrimary }}
            className="text-base font-bold"
          >
            ZYRO App Icons (7 Variants)
          </Text>
          <Text
            style={{ color: theme.textSecondary }}
            className="mt-0.5 text-xs"
          >
            UI preview selection. Applying a launcher icon on Android requires
            native activity-alias configuration in a custom build.
          </Text>

          <View className="mt-3.5 flex-row flex-wrap gap-3">
            {APP_ICON_VARIANTS.map((variant) => {
              const selected = preferences.selectedAppIcon === variant.id;
              return (
                <Pressable
                  key={variant.id}
                  onPress={() =>
                    updatePreferences({ selectedAppIcon: variant.id })
                  }
                  style={{
                    borderColor: selected ? theme.accent : theme.divider,
                    backgroundColor: theme.background,
                  }}
                  className="w-[30%] items-center rounded-2xl border p-2.5"
                >
                  <View
                    style={{
                      backgroundColor: variant.bg,
                      borderColor: variant.ring,
                    }}
                    className="h-12 w-12 items-center justify-center rounded-2xl border-2"
                  >
                    <Image
                      source={require('../../assets/logo/loadingLogo.png')}
                      className="h-7 w-7"
                      resizeMode="contain"
                    />
                  </View>
                  <Text
                    numberOfLines={1}
                    style={{ color: theme.textPrimary }}
                    className="mt-1.5 text-[11px] font-semibold"
                  >
                    {variant.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
