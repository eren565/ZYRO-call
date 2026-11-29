import React, { useEffect, useState } from 'react';
import {
  Linking,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Contacts from 'expo-contacts';
import { Activity, ShieldCheck } from 'lucide-react-native';
import SubScreenHeader from '../components/common/SubScreenHeader';
import { useAppPreferences } from '../context/AppPreferencesContext';

/**
 * Call Status screen showing real permission status and Android native capability states.
 */
export default function CallStatusScreen() {
  const { theme } = useAppPreferences();
  const [contactsPermission, setContactsPermission] = useState('checking...');

  useEffect(() => {
    let active = true;
    Contacts.getPermissionsAsync()
      .then((res) => {
        if (active) setContactsPermission(res.status);
      })
      .catch(() => {
        if (active) setContactsPermission('unavailable');
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      style={{ backgroundColor: theme.background }}
      className="flex-1"
    >
      <SubScreenHeader
        title="Call Status"
        subtitle="Calling capabilities & permissions"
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
            <ShieldCheck size={20} color={theme.accent} />
            <Text
              style={{ color: theme.textPrimary }}
              className="text-base font-bold"
            >
              Contacts Permission
            </Text>
          </View>
          <Text
            style={{ color: theme.textSecondary }}
            className="mt-1.5 text-sm"
          >
            Current status: {contactsPermission}
          </Text>
          <Pressable
            onPress={() => Linking.openSettings().catch(() => {})}
            style={{ backgroundColor: 'rgba(34, 197, 94, 0.14)' }}
            className="mt-3 self-start rounded-xl px-4 py-2.5"
          >
            <Text
              style={{ color: theme.accent }}
              className="text-xs font-bold"
            >
              Open System App Settings
            </Text>
          </Pressable>
        </View>

        <View
          style={{
            backgroundColor: theme.surface,
            borderColor: theme.divider,
          }}
          className="rounded-2xl border p-4"
        >
          <View className="flex-row items-center gap-2.5">
            <Activity size={20} color={theme.textSecondary} />
            <Text
              style={{ color: theme.textPrimary }}
              className="text-base font-bold"
            >
              Native Android Call State & Default Dialer
            </Text>
          </View>
          <Text
            style={{ color: theme.textSecondary }}
            className="mt-1.5 text-sm leading-5"
          >
            {Platform.OS === 'android'
              ? 'Unavailable in Expo Go. Reading live cellular call state, SIM slots, and InCallService requires an Android development build with native Telecom APIs.'
              : 'Android Telecom call-state monitoring is unavailable on this platform.'}
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
