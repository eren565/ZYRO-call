import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Contacts from 'expo-contacts';
import { router } from 'expo-router';
import { Phone, Users } from 'lucide-react-native';
import AppHeader from '../../components/header/AppHeader';

/**
 * Contacts tab backed by expo-contacts when permission is granted.
 */
export default function ContactsScreen() {
  const [contacts, setContacts] = useState([]);
  const [permissionStatus, setPermissionStatus] = useState('undetermined');

  const loadContacts = useCallback(async (requestIfNeeded = false) => {
    try {
      const current = await Contacts.getPermissionsAsync();
      let status = current.status;

      if (status !== 'granted' && requestIfNeeded) {
        const requested = await Contacts.requestPermissionsAsync();
        status = requested.status;
      }

      setPermissionStatus(status);

      if (status === 'granted') {
        const { data } = await Contacts.getContactsAsync({
          fields: [Contacts.Fields.PhoneNumbers],
          pageSize: 50,
          sort: Contacts.SortTypes.FirstName,
        });
        setContacts(
          (data || []).filter((item) => item.phoneNumbers?.length > 0)
        );
      }
    } catch {
      setPermissionStatus('denied');
    }
  }, []);

  useEffect(() => {
    loadContacts(false);
  }, [loadContacts]);

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-white">
      <AppHeader title="Contacts" subtitle="Your saved people" />

      {permissionStatus !== 'granted' ? (
        <View className="flex-1 items-center justify-center px-8 pb-24">
          <View className="mb-4 h-16 w-16 items-center justify-center rounded-2xl bg-green-100">
            <Users size={30} color="#16A34A" />
          </View>
          <Text className="text-center text-lg font-bold text-slate-900">
            Access your contacts
          </Text>
          <Text className="mt-2 text-center text-sm text-slate-500">
            Allow ZYRO to display your phone contacts for instant calling and
            call notes.
          </Text>
          <Pressable
            onPress={() => loadContacts(true)}
            className="mt-6 rounded-2xl bg-green-500 px-6 py-3.5 active:bg-green-600"
          >
            <Text className="text-sm font-bold text-white">
              Allow Contacts Access
            </Text>
          </Pressable>
        </View>
      ) : (
        <ScrollView
          className="flex-1 px-5"
          contentContainerClassName="pt-4 pb-28 gap-3"
        >
          {contacts.length === 0 ? (
            <View className="items-center py-12">
              <Text className="text-sm text-slate-500">
                No contacts with phone numbers found.
              </Text>
            </View>
          ) : (
            contacts.map((contact) => {
              const primaryNumber = contact.phoneNumbers[0]?.number || '';
              const displayName = contact.name || primaryNumber || 'Unnamed';

              return (
                <View
                  key={contact.id}
                  className="flex-row items-center justify-between rounded-2xl border border-slate-100 bg-slate-50 px-4 py-3.5"
                >
                  <View className="flex-1 flex-row items-center gap-3.5 pr-3">
                    <View className="h-11 w-11 items-center justify-center rounded-full bg-green-100">
                      <Text className="text-base font-bold text-green-700">
                        {displayName.charAt(0).toUpperCase()}
                      </Text>
                    </View>
                    <View className="flex-1">
                      <Text
                        numberOfLines={1}
                        className="text-base font-semibold text-slate-900"
                      >
                        {displayName}
                      </Text>
                      <Text className="mt-0.5 text-xs text-slate-500">
                        {primaryNumber}
                      </Text>
                    </View>
                  </View>

                  <Pressable
                    onPress={() =>
                      router.push({
                        pathname: '/dialer',
                        params: { number: primaryNumber },
                      })
                    }
                    className="h-10 w-10 items-center justify-center rounded-full bg-green-50 active:bg-green-100"
                  >
                    <Phone size={18} color="#16A34A" />
                  </Pressable>
                </View>
              );
            })
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
