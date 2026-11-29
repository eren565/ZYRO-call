import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Constants from 'expo-constants';
import {
  Bug,
  ChevronRight,
  CircleQuestionMark,
  MessageSquare,
  OctagonExclamationPoint,
} from 'lucide-react-native';
import SubScreenHeader from '../components/common/SubScreenHeader';
import { useAppPreferences } from '../context/AppPreferencesContext';
import { safePush } from '../utils/navigation';

const FAQS = [
  {
    q: 'Why do some native calling features show unavailable?',
    a: 'Expo Go does not include custom Android Telecom or CallScreeningService modules. A custom development build is required for system dialer integration.',
  },
  {
    q: 'How do I change the ZYRO theme?',
    a: 'Open the sidebar and tap Personalize ZYRO to choose System Default, Light, or Dark appearance.',
  },
];

/**
 * ZYRO Support page without fabricated email addresses or URLs.
 */
export default function SupportScreen() {
  const { theme } = useAppPreferences();
  const supportChannel = Constants.expoConfig?.extra?.supportUrl || null;

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      style={{ backgroundColor: theme.background }}
      className="flex-1"
    >
      <SubScreenHeader
        title="Contact Support"
        subtitle="Help, FAQs & troubleshooting"
      />

      <ScrollView
        className="flex-1 px-4"
        contentContainerStyle={{ paddingVertical: 16, gap: 14 }}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={{
            backgroundColor: theme.surface,
            borderColor: theme.divider,
          }}
          className="rounded-2xl border p-4"
        >
          <View className="flex-row items-center gap-2.5">
            <CircleQuestionMark size={20} color={theme.accent} />
            <Text
              style={{ color: theme.textPrimary }}
              className="text-base font-bold"
            >
              Contact Support
            </Text>
          </View>
          <Text
            style={{ color: theme.textSecondary }}
            className="mt-1.5 text-sm leading-5"
          >
            {supportChannel
              ? `Official support portal configured: ${supportChannel}`
              : 'No external support email or URL has been configured in app.json yet.'}
          </Text>
        </View>

        <Pressable
          onPress={() => safePush('/feedback')}
          style={{
            backgroundColor: theme.surface,
            borderColor: theme.divider,
          }}
          className="flex-row items-center justify-between rounded-2xl border p-4"
        >
          <View className="flex-1 flex-row items-center gap-3 pr-2">
            <Bug size={20} color="#F97316" />
            <View className="flex-1">
              <Text
                style={{ color: theme.textPrimary }}
                className="text-base font-bold"
              >
                Report a Bug
              </Text>
              <Text
                style={{ color: theme.textSecondary }}
                className="mt-0.5 text-xs"
              >
                Draft a bug report using the feedback form
              </Text>
            </View>
          </View>
          <ChevronRight size={20} color={theme.textSecondary} />
        </Pressable>

        <Pressable
          onPress={() => safePush('/troubleshooting')}
          style={{
            backgroundColor: theme.surface,
            borderColor: theme.divider,
          }}
          className="flex-row items-center justify-between rounded-2xl border p-4"
        >
          <View className="flex-1 flex-row items-center gap-3 pr-2">
            <OctagonExclamationPoint size={20} color={theme.accent} />
            <View className="flex-1">
              <Text
                style={{ color: theme.textPrimary }}
                className="text-base font-bold"
              >
                App Troubleshooting
              </Text>
              <Text
                style={{ color: theme.textSecondary }}
                className="mt-0.5 text-xs"
              >
                Permissions, call audio, and responsiveness checks
              </Text>
            </View>
          </View>
          <ChevronRight size={20} color={theme.textSecondary} />
        </Pressable>

        <View
          style={{
            backgroundColor: theme.surface,
            borderColor: theme.divider,
          }}
          className="rounded-2xl border p-4"
        >
          <View className="flex-row items-center gap-2.5">
            <MessageSquare size={20} color={theme.accent} />
            <Text
              style={{ color: theme.textPrimary }}
              className="text-base font-bold"
            >
              Frequently Asked Questions
            </Text>
          </View>
          <View className="mt-3 gap-3">
            {FAQS.map((item, idx) => (
              <View key={idx}>
                <Text
                  style={{ color: theme.textPrimary }}
                  className="text-sm font-semibold"
                >
                  {item.q}
                </Text>
                <Text
                  style={{ color: theme.textSecondary }}
                  className="mt-1 text-xs leading-5"
                >
                  {item.a}
                </Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
