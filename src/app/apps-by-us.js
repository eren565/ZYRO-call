import React from 'react';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Grid2x2Plus } from 'lucide-react-native';
import SubScreenHeader from '../components/common/SubScreenHeader';
import { useAppPreferences } from '../context/AppPreferencesContext';

/**
 * Made by Us screen displaying an honest empty state when no other apps are published.
 */
export default function AppsByUsScreen() {
  const { theme } = useAppPreferences();

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      style={{ backgroundColor: theme.background }}
      className="flex-1"
    >
      <SubScreenHeader
        title="Made by Us"
        subtitle="More useful apps from our team"
      />

      <View className="flex-1 items-center justify-center px-8 pb-16">
        <View
          style={{ backgroundColor: 'rgba(34, 197, 94, 0.14)' }}
          className="mb-5 h-20 w-20 items-center justify-center rounded-2xl"
        >
          <Grid2x2Plus size={36} color={theme.accent} />
        </View>
        <Text
          style={{ color: theme.textPrimary }}
          className="text-center text-lg font-bold"
        >
          No other apps available yet
        </Text>
        <Text
          style={{ color: theme.textSecondary }}
          className="mt-2 text-center text-sm leading-5"
        >
          Future apps built by the ZYRO team will appear here once released.
        </Text>
      </View>
    </SafeAreaView>
  );
}
