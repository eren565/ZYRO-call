import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Check, Image as ImageIcon, Phone, PhoneIncoming, Smartphone } from 'lucide-react-native';
import SubScreenHeader from '../components/common/SubScreenHeader';
import CallBackgroundSurface from '../components/profile/CallBackgroundSurface';
import ProfileBackgroundMediaModal from '../components/profile/ProfileBackgroundMediaModal';
import { useAppPreferences } from '../context/AppPreferencesContext';
import { cleanupReplacedBackgroundUriAsync } from '../utils/callBackgroundSystem';
import { launchZyroCall } from '../utils/callLauncher';
import { isNativeCallLogAvailable } from '../../modules/zyro-sim-manager';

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
  const { preferences, theme, updatePreferences, updateCallScreenPref } = useAppPreferences();
  const [globalModalOpen, setGlobalModalOpen] = useState(false);
  const callScreen = preferences.callScreen;
  const globalBg = preferences.globalCallBackground || null;
  const isDemoMode = !isNativeCallLogAvailable();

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
            borderColor: theme.divider,
            overflow: 'hidden',
            minHeight: 196,
          }}
          className="items-center justify-center rounded-2xl border p-5"
        >
          <CallBackgroundSurface
            background={
              globalBg || { source: 'default', type: 'default', uri: null }
            }
            isFocused={!globalModalOpen}
            variant="fullscreen"
            onMediaError={() => updatePreferences({ globalCallBackground: null })}
          />
          <Text className="text-xs font-semibold uppercase tracking-wider text-slate-200">
            Preview · {globalBg ? (globalBg.type === 'video' ? 'Global Video' : 'Global Image') : callScreen.callTheme}
          </Text>
          <View
            style={{ backgroundColor: 'rgba(34, 197, 94, 0.2)' }}
            className={`mt-4 h-16 w-16 items-center justify-center ${
              callScreen.callerPhotoStyle === 'rounded-card'
                ? 'rounded-2xl'
                : 'rounded-full'
            }`}
          >
            <Smartphone size={28} color="#22D3EE" />
          </View>
          <Text className="mt-3 text-base font-bold text-white">
            Incoming ZYRO Call
          </Text>
          <View className="mt-4 flex-row flex-wrap items-center justify-center gap-2.5">
            <Pressable
              onPress={() => setGlobalModalOpen(true)}
              style={{
                backgroundColor: 'rgba(14, 23, 36, 0.85)',
                borderColor: 'rgba(56, 189, 248, 0.5)',
              }}
              className="flex-row items-center gap-1.5 rounded-full border px-3.5 py-2"
            >
              <ImageIcon size={14} color="#38BDF8" />
              <Text className="text-xs font-bold text-white">
                {globalBg ? 'Edit Global Background' : 'Set Global Background'}
              </Text>
            </Pressable>

            <Pressable
              onPress={() =>
                launchZyroCall({
                  mode: 'incoming',
                  name: isDemoMode ? 'Vikram Patel' : 'ZYRO Caller Preview',
                  number: '+91 98980 12345',
                  contactId: isDemoMode ? 'demo-vikram' : '',
                  demoMode: isDemoMode,
                  autoPlaceNative: false,
                })
              }
              style={{ backgroundColor: '#16A34A' }}
              className="flex-row items-center gap-1.5 rounded-full px-3.5 py-2"
            >
              <PhoneIncoming size={14} color="#FFFFFF" />
              <Text className="text-xs font-bold text-white">Test Incoming</Text>
            </Pressable>

            <Pressable
              onPress={() =>
                launchZyroCall({
                  mode: 'outgoing',
                  name: isDemoMode ? 'Vikram Patel' : 'ZYRO Caller Preview',
                  number: '+91 98980 12345',
                  contactId: isDemoMode ? 'demo-vikram' : '',
                  demoMode: isDemoMode,
                  autoPlaceNative: false,
                })
              }
              style={{
                backgroundColor: 'rgba(14, 165, 233, 0.25)',
                borderColor: '#38BDF8',
              }}
              className="flex-row items-center gap-1.5 rounded-full border px-3.5 py-2"
            >
              <Phone size={14} color="#FFFFFF" />
              <Text className="text-xs font-bold text-white">Test Outgoing</Text>
            </Pressable>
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

      <ProfileBackgroundMediaModal
        visible={globalModalOpen}
        mode="global"
        currentBackground={globalBg}
        onApply={async (media) => {
          const prevUri = preferences.globalCallBackground?.uri;
          updatePreferences({ globalCallBackground: media });
          await cleanupReplacedBackgroundUriAsync(prevUri, media?.uri);
        }}
        onRemove={async () => {
          const prevUri = preferences.globalCallBackground?.uri;
          updatePreferences({ globalCallBackground: null });
          await cleanupReplacedBackgroundUriAsync(prevUri, null);
        }}
        onClose={() => setGlobalModalOpen(false)}
      />
    </SafeAreaView>
  );
}
