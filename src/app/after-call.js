import React from 'react';
import { ScrollView, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import SubScreenHeader from '../components/common/SubScreenHeader';
import { useAppPreferences } from '../context/AppPreferencesContext';

const AFTER_CALL_TOGGLES = [
  {
    key: 'showCallSummary',
    title: 'Show Post-Call Summary',
    description: 'Display call duration and contact quick actions in ZYRO',
  },
  {
    key: 'promptQuickNote',
    title: 'Quick Note Prompt',
    description: 'Offer a one-tap shortcut to save a note after ending a call',
  },
  {
    key: 'showQuickCallback',
    title: 'Quick Callback Button',
    description: 'Include an instant redial button on the after-call card',
  },
  {
    key: 'autoReminderSuggestion',
    title: 'Follow-Up Reminder Suggestion',
    description: 'Suggest creating a follow-up reminder for missed or short calls',
  },
];

/**
 * After Call Options screen with locally persisted user preferences.
 */
export default function AfterCallOptionsScreen() {
  const { preferences, theme, updateAfterCallPref } = useAppPreferences();
  const afterCall = preferences.afterCall;

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      style={{ backgroundColor: theme.background }}
      className="flex-1"
    >
      <SubScreenHeader
        title="After Call Options"
        subtitle="Actions shown when a call ends"
      />

      <ScrollView
        className="flex-1 px-4"
        contentContainerStyle={{ paddingVertical: 16, gap: 12 }}
        showsVerticalScrollIndicator={false}
      >
        {AFTER_CALL_TOGGLES.map((item) => (
          <View
            key={item.key}
            style={{
              backgroundColor: theme.surface,
              borderColor: theme.divider,
            }}
            className="flex-row items-center justify-between rounded-2xl border p-4"
          >
            <View className="flex-1 pr-4">
              <Text
                style={{ color: theme.textPrimary }}
                className="text-[15px] font-semibold"
              >
                {item.title}
              </Text>
              <Text
                style={{ color: theme.textSecondary }}
                className="mt-1 text-xs leading-4"
              >
                {item.description}
              </Text>
            </View>
            <Switch
              value={Boolean(afterCall[item.key])}
              onValueChange={(val) => updateAfterCallPref(item.key, val)}
              trackColor={{ false: '#CBD5E1', true: theme.accent }}
              thumbColor="#FFFFFF"
            />
          </View>
        ))}

        <View
          style={{
            backgroundColor: theme.surface,
            borderColor: theme.divider,
          }}
          className="mt-2 rounded-2xl border p-4"
        >
          <Text
            style={{ color: theme.textSecondary }}
            className="text-xs leading-5"
          >
            Your preferences are saved locally on this device. Automatic
            post-call overlay detection across system phone calls requires
            native Android call-state integration in a custom development build.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
