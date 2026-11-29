import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Linking,
  Pressable,
  ScrollView,
  SectionList,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect } from 'expo-router';
import AppHeader from '../../components/header/AppHeader';
import CallLogRow from '../../components/calls/CallLogRow';
import {
  FAB_METRICS,
  FILTER_METRICS,
  RECENT_ROW_METRICS,
} from '../../constants/layout';
import { useAppPreferences } from '../../context/AppPreferencesContext';
import { subscribeAvatarLibrary } from '../../utils/avatarLibraryStorage';
import { fetchDeviceContacts, normalizePhone } from '../../utils/contactsHelper';

const SAMPLE_CALLS = [
  {
    id: '1',
    name: 'Aarav Sharma',
    number: '+91 98765 43210',
    type: 'incoming',
    dateGroup: 'Today',
    time: '10:42 AM',
    duration: '4m 18s',
    sim: 1,
    isHd: true,
  },
  {
    id: '2',
    name: 'Priya Nair',
    number: '+91 98111 22334',
    type: 'missed',
    dateGroup: 'Today',
    time: '9:15 AM',
    duration: '',
    sim: 1,
    isHd: false,
  },
  {
    id: '3',
    name: 'Kabir Mehta',
    number: '+91 98220 44556',
    type: 'outgoing',
    dateGroup: 'Today',
    time: '8:05 AM',
    duration: '1m 42s',
    sim: 2,
    isHd: true,
  },
  {
    id: '4',
    name: 'Rohan Verma',
    number: '+91 97654 11223',
    type: 'outgoing',
    dateGroup: 'Yesterday',
    time: '7:30 PM',
    duration: '12m 05s',
    sim: 1,
    isHd: true,
  },
  {
    id: '5',
    name: 'Meera Kapoor',
    number: '+91 99887 66554',
    type: 'incoming',
    dateGroup: 'Yesterday',
    time: '3:18 PM',
    duration: '2m 50s',
    sim: 2,
    isHd: false,
  },
  {
    id: '6',
    name: 'Ananya Joshi',
    number: '+91 98450 77889',
    type: 'missed',
    dateGroup: 'Yesterday',
    time: '11:12 AM',
    duration: '',
    sim: 1,
    isHd: false,
  },
  {
    id: '7',
    name: 'Vikram Patel',
    number: '+91 98980 12345',
    type: 'incoming',
    dateGroup: '26 Nov 2026',
    time: '6:40 PM',
    duration: '6m 12s',
    sim: 1,
    isHd: true,
  },
  {
    id: '8',
    name: 'Sneha Kulkarni',
    number: '+91 97300 99881',
    type: 'outgoing',
    dateGroup: '26 Nov 2026',
    time: '1:25 PM',
    duration: '3m 04s',
    sim: 2,
    isHd: false,
  },
];

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'missed', label: 'Missed' },
  { id: 'incoming', label: 'Incoming' },
  { id: 'outgoing', label: 'Outgoing' },
  { id: 'cancelled', label: 'Cancelled' },
];

/**
 * Default ZYRO home tab showing date-grouped compact recent call history.
 */
export default function RecentCallsScreen() {
  const { theme } = useAppPreferences();
  const [filter, setFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [contactsList, setContactsList] = useState([]);
  const [activeOpenId, setActiveOpenId] = useState(null);

  const refreshContacts = useCallback(async () => {
    try {
      const res = await fetchDeviceContacts(false);
      setContactsList(Array.isArray(res?.contacts) ? res.contacts : []);
    } catch {
      // Non-fatal: falls back to initials if contacts are unavailable
    }
  }, []);

  useEffect(() => {
    refreshContacts();
    const unsubAvatars = subscribeAvatarLibrary(() => {
      refreshContacts();
    });
    return () => {
      unsubAvatars();
    };
  }, [refreshContacts]);

  useFocusEffect(
    useCallback(() => {
      refreshContacts();
      return () => {
        setActiveOpenId(null);
      };
    }, [refreshContacts])
  );

  const contactLookup = useMemo(() => {
    const byId = new Map();
    const byPhone = new Map();
    for (const contact of contactsList) {
      if (contact?.id) {
        byId.set(contact.id, contact);
      }
      for (const p of contact?.phones || []) {
        const key = p.localDigits || p.digits;
        if (key && !byPhone.has(key)) {
          byPhone.set(key, contact);
        }
      }
    }
    return { byId, byPhone };
  }, [contactsList]);

  const sections = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    const groups = new Map();

    for (const call of SAMPLE_CALLS) {
      if (filter !== 'all' && call.type !== filter) continue;
      if (
        normalizedQuery &&
        !call.name.toLowerCase().includes(normalizedQuery) &&
        !call.number.toLowerCase().includes(normalizedQuery)
      ) {
        continue;
      }

      const { digits, localDigits } = normalizePhone(call.number || '');
      const matchedContact =
        (call.contactId && contactLookup.byId.get(call.contactId)) ||
        contactLookup.byPhone.get(localDigits || digits) ||
        null;

      const enrichedCall = {
        ...call,
        contactId: call.contactId || matchedContact?.id || '',
        avatarUri: matchedContact?.imageUri || call.avatarUri || null,
        avatarSource: matchedContact?.imageUri
          ? null
          : matchedContact?.assignedAvatarSource || call.avatarSource || null,
      };

      if (!groups.has(call.dateGroup)) {
        groups.set(call.dateGroup, []);
      }
      groups.get(call.dateGroup).push(enrichedCall);
    }

    return Array.from(groups.entries()).map(([title, data]) => ({
      title,
      data,
    }));
  }, [filter, searchQuery, contactLookup]);

  const handleOpenDialer = useCallback((call) => {
    if (!call) return;
    router.push({
      pathname: '/dialer',
      params: {
        number: call.number,
        contactId: call.contactId || '',
      },
    });
  }, []);

  const handleOpenMessage = useCallback(async (call) => {
    const clean = String(call?.number || '').replace(/[^\d+*#]/g, '');
    if (!clean) {
      Alert.alert('Cannot Message', 'No valid phone number is attached to this entry.');
      return;
    }

    const smsUrl = `sms:${clean}`;
    try {
      await Linking.openURL(smsUrl);
      return;
    } catch {
      try {
        await Linking.openURL(`smsto:${clean}`);
        return;
      } catch {
        Alert.alert(
          'Messaging Unavailable',
          `No SMS composer app is available to open a message draft for ${call?.name || clean} (${call?.number || clean}).`
        );
      }
    }
  }, []);

  const handleRowPress = useCallback(
    (call) => {
      handleOpenDialer(call);
    },
    [handleOpenDialer]
  );

  const handleSwipeBegin = useCallback((callId) => {
    setActiveOpenId(callId);
  }, []);

  const handleOpenChange = useCallback((callId, isOpen) => {
    setActiveOpenId((prev) => {
      if (isOpen) return callId;
      return prev === callId ? null : prev;
    });
  }, []);

  const scrollBottomSpace =
    FAB_METRICS.size + FAB_METRICS.marginBottomAboveTabs + 24;

  return (
    <SafeAreaView
      edges={['top']}
      style={{ backgroundColor: theme.background }}
      className="flex-1"
    >
      <AppHeader
        searchQuery={searchQuery}
        onSearchChange={(q) => {
          setActiveOpenId(null);
          setSearchQuery(q);
        }}
      />

      <View className="flex-row items-center justify-between gap-2 px-4 pb-1.5 pt-2.5">
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
          className="flex-1"
        >
          {FILTERS.map((f) => {
            const active = filter === f.id;
            return (
              <Pressable
                key={f.id}
                onPress={() => {
                  setActiveOpenId(null);
                  setFilter(f.id);
                }}
                style={{
                  height: FILTER_METRICS.height,
                  paddingHorizontal: FILTER_METRICS.paddingHorizontal,
                  backgroundColor: active
                    ? theme.accent
                    : theme.surfaceSecondary,
                }}
                className="items-center justify-center rounded-full"
              >
                <Text
                  style={{
                    fontSize: FILTER_METRICS.fontSize,
                    color: active ? '#FFFFFF' : theme.textSecondary,
                  }}
                  className="font-semibold"
                >
                  {f.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        stickySectionHeadersEnabled={false}
        showsVerticalScrollIndicator={false}
        onScrollBeginDrag={() => {
          if (activeOpenId !== null) setActiveOpenId(null);
        }}
        contentContainerStyle={{
          paddingHorizontal: RECENT_ROW_METRICS.listHorizontalMargin,
          paddingTop: 4,
          paddingBottom: scrollBottomSpace,
        }}
        ItemSeparatorComponent={() => (
          <View style={{ height: RECENT_ROW_METRICS.cardGap }} />
        )}
        renderSectionHeader={({ section: { title } }) => (
          <View className="px-1.5 pb-1 pt-2">
            <Text
              style={{ color: theme.textSecondary }}
              className="text-[12.5px] font-semibold"
            >
              {title}
            </Text>
          </View>
        )}
        renderItem={({ item }) => (
          <CallLogRow
            call={item}
            isCardOpen={activeOpenId === item.id}
            onSwipeBegin={handleSwipeBegin}
            onOpenChange={handleOpenChange}
            onPressCall={handleOpenDialer}
            onPressMessage={handleOpenMessage}
            onPressRow={handleRowPress}
          />
        )}
        ListEmptyComponent={() => (
          <View className="items-center py-12">
            <Text
              style={{ color: theme.textSecondary }}
              className="text-[14px]"
            >
              No matching calls found.
            </Text>
          </View>
        )}
      />
    </SafeAreaView>
  );
}
