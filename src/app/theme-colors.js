import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Check, Moon, Smartphone, Sun } from 'lucide-react-native';
import SubScreenHeader from '../components/common/SubScreenHeader';
import {
  ACCENT_COLORS,
  THEME_MODES,
  useAppPreferences,
} from '../context/AppPreferencesContext';

const THEME_ICONS = {
  system: Smartphone,
  light: Sun,
  dark: Moon,
};

/**
 * Dedicated Theme & Colors screen controlling global ZYRO appearance
 * (System Default, Light, Dark) and live accent colors across all screens.
 */
export default function ThemeColorsScreen() {
  const { preferences, theme, updatePreferences } = useAppPreferences();

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      style={{ backgroundColor: theme.background }}
      className="flex-1"
    >
      <SubScreenHeader
        title="Theme & Colors"
        subtitle="Appearance mode & accent color"
      />

      <ScrollView
        className="flex-1 px-4"
        contentContainerStyle={{ paddingVertical: 16, gap: 18 }}
        showsVerticalScrollIndicator={false}
      >
        {/* App Theme Section */}
        <View
          style={{
            backgroundColor: theme.surface,
            borderColor: theme.divider,
          }}
          className="rounded-3xl border p-4"
        >
          <Text
            style={{ color: theme.textPrimary }}
            className="text-base font-bold"
          >
            App Theme
          </Text>
          <Text
            style={{ color: theme.textSecondary }}
            className="mt-0.5 text-xs"
          >
            Applied immediately across all ZYRO screens and menus
          </Text>

          <View className="mt-3.5 gap-2.5">
            {THEME_MODES.map((mode) => {
              const IconComp = THEME_ICONS[mode.id] || Smartphone;
              const selected = preferences.themeMode === mode.id;

              return (
                <Pressable
                  key={mode.id}
                  onPress={() => updatePreferences({ themeMode: mode.id })}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  accessibilityLabel={mode.label}
                  style={{
                    borderColor: selected ? theme.accent : theme.divider,
                    backgroundColor: selected
                      ? theme.accentSoft
                      : theme.background,
                  }}
                  className="flex-row items-center justify-between rounded-2xl border-2 px-3.5 py-3"
                >
                  <View className="flex-1 flex-row items-center gap-3 pr-2">
                    <View
                      style={{
                        backgroundColor: selected
                          ? theme.accent
                          : theme.surfaceSecondary,
                      }}
                      className="h-10 w-10 items-center justify-center rounded-xl"
                    >
                      <IconComp
                        size={19}
                        color={selected ? '#FFFFFF' : theme.textSecondary}
                      />
                    </View>

                    <View className="flex-1">
                      <Text
                        style={{ color: theme.textPrimary }}
                        className="text-sm font-bold"
                      >
                        {mode.label}
                      </Text>
                      <Text
                        style={{ color: theme.textSecondary }}
                        className="mt-0.5 text-xs"
                      >
                        {mode.description}
                      </Text>
                    </View>
                  </View>

                  <View
                    style={{
                      borderColor: selected ? theme.accent : theme.divider,
                      backgroundColor: selected ? theme.accent : 'transparent',
                    }}
                    className="h-6 w-6 items-center justify-center rounded-full border-2"
                  >
                    {selected ? (
                      <Check size={13} color="#FFFFFF" strokeWidth={3} />
                    ) : null}
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Accent Color Section */}
        <View
          style={{
            backgroundColor: theme.surface,
            borderColor: theme.divider,
          }}
          className="rounded-3xl border p-4"
        >
          <Text
            style={{ color: theme.textPrimary }}
            className="text-base font-bold"
          >
            Accent Color
          </Text>
          <Text
            style={{ color: theme.textSecondary }}
            className="mt-0.5 text-xs"
          >
            Updates buttons, active tabs, icons, switches and highlights
          </Text>

          <View className="mt-3.5 flex-row flex-wrap gap-3">
            {ACCENT_COLORS.map((colorItem) => {
              const selected =
                (preferences.accentColor || '#22C55E') === colorItem.id;

              return (
                <Pressable
                  key={colorItem.id}
                  onPress={() =>
                    updatePreferences({ accentColor: colorItem.id })
                  }
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  accessibilityLabel={colorItem.label}
                  style={{
                    borderColor: selected ? colorItem.id : theme.divider,
                    backgroundColor: selected
                      ? theme.accentSoft
                      : theme.background,
                  }}
                  className="w-[48%] flex-row items-center justify-between rounded-2xl border-2 px-3.5 py-3"
                >
                  <View className="flex-1 flex-row items-center gap-2.5 pr-1">
                    <View
                      style={{ backgroundColor: colorItem.id }}
                      className="h-6 w-6 rounded-full"
                    />
                    <Text
                      numberOfLines={1}
                      style={{ color: theme.textPrimary }}
                      className="flex-1 text-xs font-bold"
                    >
                      {colorItem.label}
                    </Text>
                  </View>

                  {selected ? (
                    <View
                      style={{ backgroundColor: colorItem.id }}
                      className="h-5 w-5 items-center justify-center rounded-full"
                    >
                      <Check size={12} color="#FFFFFF" strokeWidth={3} />
                    </View>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
