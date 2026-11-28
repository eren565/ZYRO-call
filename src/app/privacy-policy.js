import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ShieldCheck } from 'lucide-react-native';
import SubScreenHeader from '../components/common/SubScreenHeader';
import { useAppPreferences } from '../context/AppPreferencesContext';

/**
 * Draft Privacy Policy placeholder for ZYRO.
 */
export default function PrivacyPolicyScreen() {
  const { theme } = useAppPreferences();

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      style={{ backgroundColor: theme.background }}
      className="flex-1"
    >
      <SubScreenHeader
        title="Privacy Policy"
        subtitle="Draft Placeholder"
      />

      <ScrollView
        className="flex-1 px-4"
        contentContainerStyle={{ paddingVertical: 16, gap: 14 }}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={{
            backgroundColor: 'rgba(34, 197, 94, 0.12)',
            borderColor: 'rgba(34, 197, 94, 0.25)',
          }}
          className="flex-row items-center gap-3 rounded-2xl border p-4"
        >
          <ShieldCheck size={22} color={theme.accent} />
          <View className="flex-1">
            <Text
              style={{ color: theme.textPrimary }}
              className="text-sm font-bold"
            >
              Draft Placeholder — Legal Review Pending
            </Text>
            <Text
              style={{ color: theme.textSecondary }}
              className="mt-0.5 text-xs"
            >
              Replace this draft with your official ZYRO privacy policy before
              Play Store publication.
            </Text>
          </View>
        </View>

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
            1. Local Preferences & Contacts
          </Text>
          <Text
            style={{ color: theme.textSecondary }}
            className="mt-1.5 text-sm leading-5"
          >
            ZYRO stores UI preferences (such as theme selection and after-call
            toggles) locally on your device. Device contacts are accessed only
            when you grant Android Contacts permission.
          </Text>

          <Text
            style={{ color: theme.textPrimary }}
            className="mt-4 text-base font-bold"
          >
            2. Publishing Checklist
          </Text>
          <Text
            style={{ color: theme.textSecondary }}
            className="mt-1.5 text-sm leading-5"
          >
            Add your legal entity name, data retention terms, contact channel,
            and effective date to finalize this document.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
