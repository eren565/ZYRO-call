import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  SectionList,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import AppHeader from '../../components/header/AppHeader';
import CallLogRow from '../../components/calls/CallLogRow';
import {
  FAB_METRICS,
  FILTER_METRICS,
  RECENT_ROW_METRICS,
} from '../../constants/layout';
import { useAppPreferences } from '../../context/AppPreferencesContext';
import {
  fetchDeviceContacts,
  getCachedDeviceContactsSnapshot,
  normalizePhone,
  subscribeContactsCache,
} from '../../utils/contactsHelper';
import { DEMO_RECENT_CALLS } from '../../utils/callHistoryHelper';
import { safePush } from '../../utils/navigation';

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'missed', label: 'Missed' },
  { id: 'incoming', label: 'Incoming' },
  { id: 'outgoing', label: 'Outgoing' },
  { id: 'cancelled', label: 'Cancelled' },
];

const CallItemSeparator = () => (
  <View style={{ height: RECENT_ROW_METRICS.cardGap }} />
);

/**
 * Default ZYRO home tab showing date-grouped compact recent call history.
 */
export default function RecentCallsScreen() {
  const { theme } = useAppPreferences();
  const [filter, setFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [contactsList, setContactsList] = useState(
    () => getCachedDeviceContactsSnapshot().contacts
  );
  const [activeOpenId, setActiveOpenId] = useState(null);

  useEffect(() => {
    const unsubContacts = subscribeContactsCache((snapshot) => {
      if (Array.isArray(snapshot?.contacts)) {
        setContactsList(snapshot.contacts);
      }
    });
    return () => {
      unsubContacts();
    };
  }, []);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      fetchDeviceContacts(false)
        .then((res) => {
          if (!active) return;
          const next = Array.isArray(res?.contacts) ? res.contacts : [];
          setContactsList((prev) => (prev === next ? prev : next));
        })
        .catch(() => {
          // Non-fatal: falls back to initials if contacts are unavailable
        });

      return () => {
        active = false;
        setActiveOpenId(null);
      };
    }, [])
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

    for (const call of DEMO_RECENT_CALLS) {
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
    safePush({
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

  const handleSearchChange = useCallback((q) => {
    setActiveOpenId(null);
    setSearchQuery(q);
  }, []);

  const keyExtractor = useCallback((item) => item.id, []);

  const renderSectionHeader = useCallback(
    ({ section: { title } }) => (
      <View className="px-1.5 pb-1 pt-2">
        <Text
          style={{ color: theme.textSecondary }}
          className="text-[12.5px] font-semibold"
        >
          {title}
        </Text>
      </View>
    ),
    [theme.textSecondary]
  );

  const renderCallItem = useCallback(
    ({ item }) => (
      <CallLogRow
        call={item}
        isCardOpen={activeOpenId === item.id}
        onSwipeBegin={handleSwipeBegin}
        onOpenChange={handleOpenChange}
        onPressCall={handleOpenDialer}
        onPressMessage={handleOpenMessage}
        onPressRow={handleRowPress}
      />
    ),
    [
      activeOpenId,
      handleSwipeBegin,
      handleOpenChange,
      handleOpenDialer,
      handleOpenMessage,
      handleRowPress,
    ]
  );

  const renderEmptyComponent = useCallback(
    () => (
      <View className="items-center py-12">
        <Text style={{ color: theme.textSecondary }} className="text-[14px]">
          No matching calls found.
        </Text>
      </View>
    ),
    [theme.textSecondary]
  );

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
        onSearchChange={handleSearchChange}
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
        keyExtractor={keyExtractor}
        stickySectionHeadersEnabled={false}
        showsVerticalScrollIndicator={false}
        initialNumToRender={10}
        maxToRenderPerBatch={10}
        windowSize={7}
        removeClippedSubviews={Platform.OS === 'android'}
        onScrollBeginDrag={() => {
          if (activeOpenId !== null) setActiveOpenId(null);
        }}
        contentContainerStyle={{
          paddingHorizontal: RECENT_ROW_METRICS.listHorizontalMargin,
          paddingTop: 4,
          paddingBottom: scrollBottomSpace,
        }}
        ItemSeparatorComponent={CallItemSeparator}
        renderSectionHeader={renderSectionHeader}
        renderItem={renderCallItem}
        ListEmptyComponent={renderEmptyComponent}
      />
    </SafeAreaView>
  );
}
