import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Check, Phone, Smartphone } from 'lucide-react-native';
import SubScreenHeader from '../components/common/SubScreenHeader';
import { useAppPreferences } from '../context/AppPreferencesContext';

const SECTIONS = [
  {
    key: 'backgroundStyle',
    title: 'Background',
    subtitle: 'Choose the backdrop style for incoming & outgoing calls',
    options: [
      { id: 'clean-white', label: 'Clean White' },
      { id: 'soft-green', label: 'Soft ZYRO Tint' },
      { id: 'dark-slate', label: 'Deep Slate' },
    ],
  },
  {
    key: 'callerPhotoStyle',
    title: 'Caller Photo',
    subtitle: 'Adjust how contact portraits appear during calls',
    options: [
      { id: 'large-circle', label: 'Large Circle' },
      { id: 'rounded-card', label: 'Rounded Portrait' },
      { id: 'minimal-badge', label: 'Minimal Initials' },
    ],
  },
  {
    key: 'buttonLayout',
    title: 'Button Layout',
    subtitle: 'Configure call controls placement',
    options: [
      { id: 'standard-grid', label: '3×2 Classic Grid' },
      { id: 'bottom-bar', label: 'Compact Bottom Bar' },
    ],
  },
  {
    key: 'animationStyle',
    title: 'Animations',
    subtitle: 'Entrance & ring visual motion',
    options: [
      { id: 'smooth-spring', label: 'Smooth Spring' },
      { id: 'gentle-pulse', label: 'Gentle Pulse' },
      { id: 'reduced', label: 'Minimal Motion' },
    ],
  },
  {
    key: 'callTheme',
    title: 'Themes',
    subtitle: 'Overall call screen mood',
    options: [
      { id: 'zyro-green', label: 'ZYRO Green' },
      { id: 'monochrome', label: 'Monochrome' },
    ],
  },
];

/**
 * Screen for configuring incoming and outgoing call screen presets.
 */
export default function CustomizeCallScreen() {
  const { preferences, theme, updateCallScreenPref } = useAppPreferences();
  const callScreen = preferences.callScreen;

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      style={{ backgroundColor: theme.background }}
      className="flex-1"
    >
      <SubScreenHeader
        title="Customize Call Screen"
        subtitle="Incoming & outgoing call design"
      />

      <ScrollView
        className="flex-1 px-4"
        contentContainerStyle={{ paddingVertical: 16, gap: 16 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Live preview card */}
        <View
          style={{
            backgroundColor:
              callScreen.backgroundStyle === 'dark-slate'
                ? '#17181D'
                : callScreen.backgroundStyle === 'soft-green'
                ? '#ECFDF5'
                : theme.surface,
            borderColor: theme.divider,
          }}
          className="items-center rounded-2xl border p-5"
        >
          <Text
            style={{
              color:
                callScreen.backgroundStyle === 'dark-slate'
                  ? '#9CA3AF'
                  : theme.textSecondary,
            }}
            className="text-xs font-semibold uppercase tracking-wider"
          >
            Preview · {callScreen.callTheme}
          </Text>
          <View
            style={{ backgroundColor: 'rgba(34, 197, 94, 0.16)' }}
            className={`mt-4 h-16 w-16 items-center justify-center ${
              callScreen.callerPhotoStyle === 'rounded-card'
                ? 'rounded-2xl'
                : 'rounded-full'
            }`}
          >
            <Smartphone size={28} color={theme.accent} />
          </View>
          <Text
            style={{
              color:
                callScreen.backgroundStyle === 'dark-slate'
                  ? '#F9FAFB'
                  : theme.textPrimary,
            }}
            className="mt-3 text-base font-bold"
          >
            Incoming ZYRO Call
          </Text>
          <View className="mt-4 flex-row items-center gap-4">
            <View
              style={{ backgroundColor: theme.accent }}
              className="h-11 w-11 items-center justify-center rounded-full"
            >
              <Phone size={18} color="#FFFFFF" />
            </View>
          </View>
        </View>

        {SECTIONS.map((section) => (
          <View
            key={section.key}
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
              {section.title}
            </Text>
            <Text
              style={{ color: theme.textSecondary }}
              className="mt-0.5 text-xs"
            >
              {section.subtitle}
            </Text>

            <View className="mt-3 flex-row flex-wrap gap-2">
              {section.options.map((opt) => {
                const selected = callScreen[section.key] === opt.id;
                return (
                  <Pressable
                    key={opt.id}
                    onPress={() => updateCallScreenPref(section.key, opt.id)}
                    style={{
                      borderColor: selected ? theme.accent : theme.divider,
                      backgroundColor: selected
                        ? 'rgba(34, 197, 94, 0.14)'
                        : theme.background,
                    }}
                    className="flex-row items-center gap-1.5 rounded-full border px-3.5 py-2"
                  >
                    {selected ? (
                      <Check size={14} color={theme.accent} />
                    ) : null}
                    <Text
                      style={{
                        color: selected ? theme.accent : theme.textPrimary,
                      }}
                      className="text-xs font-semibold"
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
