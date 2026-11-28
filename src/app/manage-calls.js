import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ban, PhoneCall, SlidersHorizontal } from 'lucide-react-native';
import SubScreenHeader from '../components/common/SubScreenHeader';
import { useAppPreferences } from '../context/AppPreferencesContext';

/**
 * Manage Calls screen outlining call history, blocked numbers, and preferences.
 */
export default function ManageCallsScreen() {
  const { theme } = useAppPreferences();

  const sections = [
    {
      key: 'history',
      icon: PhoneCall,
      title: 'Call History Management',
      description:
        'System call-log sync and bulk call-log deletion require Android READ_CALL_LOG / WRITE_CALL_LOG permissions in a native build.',
    },
    {
      key: 'blocked',
      icon: Ban,
      title: 'Blocked Numbers',
      description:
        'System-level call blocking requires Android CallScreeningService / BlockedNumberContract native integration (not yet enabled).',
    },
    {
      key: 'preferences',
      icon: SlidersHorizontal,
      title: 'Call Preferences',
      description:
        'Use ZYRO Settings and After Call Options to customize dialer haptics and post-call workflows.',
    },
  ];

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      style={{ backgroundColor: theme.background }}
      className="flex-1"
    >
      <SubScreenHeader
        title="Manage Calls"
        subtitle="Call history, blocking & preferences"
      />

      <ScrollView
        className="flex-1 px-4"
        contentContainerStyle={{ paddingVertical: 16, gap: 14 }}
        showsVerticalScrollIndicator={false}
      >
        {sections.map((section) => {
          const IconComp = section.icon;
          return (
            <View
              key={section.key}
              style={{
                backgroundColor: theme.surface,
                borderColor: theme.divider,
              }}
              className="rounded-2xl border p-4"
            >
              <View className="flex-row items-center gap-3">
                <View
                  style={{ backgroundColor: 'rgba(34, 197, 94, 0.14)' }}
                  className="h-10 w-10 items-center justify-center rounded-xl"
                >
                  <IconComp size={20} color={theme.accent} />
                </View>
                <Text
                  style={{ color: theme.textPrimary }}
                  className="flex-1 text-base font-bold"
                >
                  {section.title}
                </Text>
              </View>
              <Text
                style={{ color: theme.textSecondary }}
                className="mt-2.5 text-sm leading-5"
              >
                {section.description}
              </Text>
            </View>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}
