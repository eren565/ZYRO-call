import React, { useState } from 'react';
import { Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronRight, OctagonExclamationPoint } from 'lucide-react-native';
import SubScreenHeader from '../components/common/SubScreenHeader';
import { useAppPreferences } from '../context/AppPreferencesContext';
import { safePush } from '../utils/navigation';

const TOPICS = [
  {
    key: 'unresponsive',
    title: 'App not responding',
    detail:
      'Force close ZYRO from Android recent apps, clear temporary cache, and reopen. In Expo Go development, press "r" in Metro to reload the JS bundle.',
  },
  {
    key: 'calls',
    title: 'Calls not working',
    detail:
      'Verify a SIM card or calling account is active on your device and that ZYRO can launch the Android system tel: handler.',
  },
  {
    key: 'permissions',
    title: 'Contact permissions',
    detail:
      'If contacts are missing, open Android App Settings and ensure Contacts permission is set to Allow.',
    hasSettingsAction: true,
  },
  {
    key: 'notifications',
    title: 'Notification issues',
    detail:
      'Check Android notification channels and battery optimization settings so incoming call alerts are not suppressed.',
    hasSettingsAction: true,
  },
];

/**
 * Troubleshooting screen accessible from the sidebar "Having trouble or issue?" button.
 */
export default function TroubleshootingScreen() {
  const { theme } = useAppPreferences();
  const [expandedKey, setExpandedKey] = useState('permissions');

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      style={{ backgroundColor: theme.background }}
      className="flex-1"
    >
      <SubScreenHeader
        title="Troubleshooting"
        subtitle="Resolve common ZYRO issues"
      />

      <ScrollView
        className="flex-1 px-4"
        contentContainerStyle={{ paddingVertical: 16, gap: 12 }}
        showsVerticalScrollIndicator={false}
      >
        {TOPICS.map((topic) => {
          const isOpen = expandedKey === topic.key;
          return (
            <Pressable
              key={topic.key}
              onPress={() => setExpandedKey(isOpen ? null : topic.key)}
              style={{
                backgroundColor: theme.surface,
                borderColor: theme.divider,
              }}
              className="rounded-2xl border p-4"
            >
              <View className="flex-row items-center justify-between">
                <View className="flex-1 flex-row items-center gap-3 pr-2">
                  <OctagonExclamationPoint size={20} color="#F97316" />
                  <Text
                    style={{ color: theme.textPrimary }}
                    className="flex-1 text-[15px] font-bold"
                  >
                    {topic.title}
                  </Text>
                </View>
                <ChevronRight
                  size={18}
                  color={theme.textSecondary}
                  style={{
                    transform: [{ rotate: isOpen ? '90deg' : '0deg' }],
                  }}
                />
              </View>

              {isOpen ? (
                <View className="mt-3">
                  <Text
                    style={{ color: theme.textSecondary }}
                    className="text-sm leading-5"
                  >
                    {topic.detail}
                  </Text>
                  {topic.hasSettingsAction ? (
                    <Pressable
                      onPress={() => Linking.openSettings().catch(() => {})}
                      style={{ backgroundColor: 'rgba(34, 197, 94, 0.14)' }}
                      className="mt-3 self-start rounded-xl px-4 py-2"
                    >
                      <Text
                        style={{ color: theme.accent }}
                        className="text-xs font-bold"
                      >
                        Open Android App Settings
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
              ) : null}
            </Pressable>
          );
        })}

        <Pressable
          onPress={() => safePush('/feedback')}
          style={{
            backgroundColor: theme.surface,
            borderColor: theme.divider,
          }}
          className="mt-1 flex-row items-center justify-between rounded-2xl border p-4"
        >
          <View className="flex-1 pr-2">
            <Text
              style={{ color: theme.textPrimary }}
              className="text-[15px] font-bold"
            >
              Report a problem
            </Text>
            <Text
              style={{ color: theme.textSecondary }}
              className="mt-0.5 text-xs"
            >
              Describe what happened in the feedback screen
            </Text>
          </View>
          <ChevronRight size={18} color={theme.textSecondary} />
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}
