import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  AppState,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  SectionList,
  Text,
  ToastAndroid,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import AppHeader from '../../components/header/AppHeader';
import CallLogRow from '../../components/calls/CallLogRow';
import { ProfileRecentCallsModal } from '../../components/profile/ProfileModals';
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
import {
  buildContactMatchLookup,
  formatCallDurationClock,
  formatCallTimestamp,
  getCachedRecentCallsSnapshot,
  invalidateRecentCallsCache,
  loadAllRecentCalls,
  loadContactRecentCalls,
  loadDemoContacts,
  matchCallToSavedContact,
} from '../../utils/callHistoryHelper';
import {
  getCachedFavoriteState,
  isContactFavorite,
  isNumberFavorite,
  loadFavoriteState,
  setContactFavoriteStatus,
  setPhoneFavoriteStatus,
  subscribeFavorites,
} from '../../utils/favoritesStorage';
import { launchZyroCall } from '../../utils/callLauncher';
import { safePush } from '../../utils/navigation';
import {
  isNativeCallLogAvailable,
  requestCallLogPermissionAsync,
} from '../../../modules/zyro-sim-manager';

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

function showActionNotice(title, message) {
  if (Platform.OS === 'android') {
    ToastAndroid.show(message, ToastAndroid.SHORT);
  } else {
    Alert.alert(title, message);
  }
}

/**
 * Default ZYRO home tab showing date-grouped compact recent call history
 * with expandable per-card action panels in both Production and Demo modes.
 */
export default function RecentCallsScreen() {
  const { theme } = useAppPreferences();
  const isNativeBuild = isNativeCallLogAvailable();
  const isDemoMode = !isNativeBuild;

  const initialContactsSnap = getCachedDeviceContactsSnapshot();
  const initialCallsSnap = getCachedRecentCallsSnapshot({ demoMode: isDemoMode });
  const [filter, setFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [contactsList, setContactsList] = useState(
    () => (isDemoMode ? [] : initialContactsSnap.contacts)
  );
  const [contactsPermission, setContactsPermission] = useState(
    isDemoMode ? 'granted' : initialContactsSnap.status
  );
  const [callLogPermissionGranted, setCallLogPermissionGranted] = useState(
    initialCallsSnap.permissionGranted !== false
  );
  const [recentCalls, setRecentCalls] = useState(() => initialCallsSnap.calls);
  const [callsStatus, setCallsStatus] = useState(() =>
    initialCallsSnap.hydrated ? 'ready' : 'loading'
  );
  const [favoriteState, setFavoriteState] = useState(getCachedFavoriteState);
  const [expandedCallId, setExpandedCallId] = useState(null);
  const [activeSwipeId, setActiveSwipeId] = useState(null);
  const [historyModalState, setHistoryModalState] = useState({
    visible: false,
    contactName: '',
    calls: [],
  });

  const applyLoadedTabData = useCallback(
    (callsRes, favState, contactsRes) => {
      const nextCalls = Array.isArray(callsRes?.calls) ? callsRes.calls : [];
      const nextCallPerm = callsRes?.permissionGranted !== false;

      setRecentCalls((prev) => (prev === nextCalls ? prev : nextCalls));
      setCallLogPermissionGranted((prev) =>
        prev === nextCallPerm ? prev : nextCallPerm
      );
      setCallsStatus('ready');
      setFavoriteState((prev) => (prev === favState ? prev : favState));

      if (isDemoMode) {
        setContactsPermission((prev) => (prev === 'granted' ? prev : 'granted'));
        const nextDemoContacts = Array.isArray(contactsRes) ? contactsRes : [];
        setContactsList((prev) =>
          prev === nextDemoContacts ? prev : nextDemoContacts
        );
      } else {
        const nextStatus = contactsRes?.status || 'undetermined';
        const nextContacts = Array.isArray(contactsRes?.contacts)
          ? contactsRes.contacts
          : [];
        setContactsPermission((prev) =>
          prev === nextStatus ? prev : nextStatus
        );
        setContactsList((prev) =>
          prev === nextContacts ? prev : nextContacts
        );
      }
    },
    [isDemoMode]
  );

  const refreshAllData = useCallback(
    async (forceRefresh = false) => {
      if (forceRefresh) {
        invalidateRecentCallsCache();
      }
      try {
        const [callsRes, favState, contactsRes] = await Promise.all([
          loadAllRecentCalls({ demoMode: isDemoMode, forceRefresh }),
          loadFavoriteState(),
          isDemoMode ? loadDemoContacts() : fetchDeviceContacts(false),
        ]);
        applyLoadedTabData(callsRes, favState, contactsRes);
      } catch {
        setCallsStatus((prev) => (prev === 'ready' ? 'ready' : 'error'));
      }
    },
    [isDemoMode, applyLoadedTabData]
  );

  useEffect(() => {
    const unsubFavorites = subscribeFavorites((nextFavs) => {
      setFavoriteState((prev) => (prev === nextFavs ? prev : nextFavs));
    });
    const unsubContacts = isDemoMode
      ? () => {}
      : subscribeContactsCache((snap) => {
          setContactsPermission((prev) =>
            prev === snap.status ? prev : snap.status
          );
          const nextContacts = Array.isArray(snap.contacts)
            ? snap.contacts
            : [];
          setContactsList((prev) =>
            prev === nextContacts ? prev : nextContacts
          );
        });

    const appSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        refreshAllData(true);
      }
    });

    return () => {
      unsubFavorites();
      unsubContacts();
      appSub.remove();
    };
  }, [isDemoMode, refreshAllData]);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      (async () => {
        try {
          const [callsRes, favState, contactsRes] = await Promise.all([
            loadAllRecentCalls({ demoMode: isDemoMode }),
            loadFavoriteState(),
            isDemoMode ? loadDemoContacts() : fetchDeviceContacts(false),
          ]);
          if (!active) return;
          applyLoadedTabData(callsRes, favState, contactsRes);
        } catch {
          if (active) {
            setCallsStatus((prev) => (prev === 'ready' ? 'ready' : 'error'));
          }
        }
      })();

      return () => {
        active = false;
        setActiveSwipeId(null);
      };
    }, [isDemoMode, applyLoadedTabData])
  );

  const canVerifyContacts = isDemoMode || contactsPermission === 'granted';

  const contactLookup = useMemo(
    () => buildContactMatchLookup(contactsList),
    [contactsList]
  );

  const enrichedCalls = useMemo(() => {
    return (recentCalls || []).map((call) => {
      const matchedContact = matchCallToSavedContact(
        call,
        contactLookup,
        canVerifyContacts
      );

      const isSavedContact = Boolean(matchedContact);
      return {
        ...call,
        isSavedContact,
        contactId: matchedContact?.id || '',
        isNativeFavourite: Boolean(matchedContact?.isFavourite),
        name: matchedContact?.name || call.name || call.number || 'Unknown',
        avatarUri: matchedContact?.imageUri || null,
        avatarSource: matchedContact?.imageUri
          ? null
          : matchedContact?.assignedAvatarSource || null,
      };
    });
  }, [recentCalls, contactLookup, canVerifyContacts]);

  const sections = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    const groups = new Map();

    for (const call of enrichedCalls) {
      if (filter !== 'all' && call.type !== filter) continue;
      if (
        normalizedQuery &&
        !(call.name || '').toLowerCase().includes(normalizedQuery) &&
        !(call.number || '').toLowerCase().includes(normalizedQuery)
      ) {
        continue;
      }

      const groupKey = call.dateGroup || 'Recent';
      if (!groups.has(groupKey)) {
        groups.set(groupKey, []);
      }
      groups.get(groupKey).push(call);
    }

    return Array.from(groups.entries()).map(([title, data]) => ({
      title,
      data,
    }));
  }, [enrichedCalls, filter, searchQuery]);

  const checkCallIsFavorite = useCallback(
    (call) => {
      if (!call) return false;
      if (call.isSavedContact && call.contactId) {
        return isContactFavorite(
          call.contactId,
          call.isNativeFavourite,
          favoriteState
        );
      }
      return isNumberFavorite(call.number, favoriteState);
    },
    [favoriteState]
  );

  const handleToggleExpand = useCallback((callId) => {
    setActiveSwipeId(null);
    setExpandedCallId((prev) => (prev === callId ? null : callId));
  }, []);

  const handleOpenDialer = useCallback(
    (call) => {
      if (!call?.number) return;
      launchZyroCall({
        number: call.number,
        contactId: call.contactId || '',
        name: call.name || call.number || '',
        imageUri: call.avatarUri || '',
        simSlot: call.sim || 1,
        demoMode: isDemoMode,
        mode: 'outgoing',
      });
    },
    [isDemoMode]
  );

  const handleOpenMessage = useCallback(
    async (call) => {
      const clean = String(call?.number || '').replace(/[^\d+*#]/g, '');
      if (!clean) {
        Alert.alert(
          'Cannot Message',
          'No valid phone number is attached to this entry.'
        );
        return;
      }

      if (isDemoMode) {
        Alert.alert(
          'Demo Mode Message',
          `Simulated SMS draft for ${call?.name || clean} (${call?.number || clean}) without opening real messaging.`
        );
        return;
      }

      const smsUrl = `sms:${clean}`;
      try {
        await Linking.openURL(smsUrl);
      } catch {
        try {
          await Linking.openURL(`smsto:${clean}`);
        } catch {
          Alert.alert(
            'Messaging Unavailable',
            `No SMS composer app is available to open a message draft for ${call?.name || clean} (${call?.number || clean}).`
          );
        }
      }
    },
    [isDemoMode]
  );

  const handlePressViewContact = useCallback(
    (call) => {
      if (!call) return;
      safePush({
        pathname: '/contact-profile',
        params: {
          id: call.contactId || '',
          name: call.name || call.number || 'Contact',
          number: call.number || '',
          imageUri: call.avatarUri || '',
          demoMode: isDemoMode ? 'true' : 'false',
        },
      });
    },
    [isDemoMode]
  );

  const handlePressAddContact = useCallback(
    (call) => {
      if (!call?.number) {
        Alert.alert('Cannot Add Contact', 'No phone number on this entry.');
        return;
      }
      safePush({
        pathname: '/add-contact',
        params: {
          number: call.number,
          demoMode: isDemoMode ? 'true' : 'false',
        },
      });
    },
    [isDemoMode]
  );

  const handlePressHistory = useCallback(
    async (call) => {
      if (!call) return;
      const { digits, localDigits } = normalizePhone(call.number || '');
      const targetKey = localDigits || digits;

      if (!isDemoMode && isNativeBuild && targetKey) {
        const res = await loadContactRecentCalls(
          call.contactId || '',
          [{ number: call.number }],
          { demoMode: false }
        );
        if (res.source === 'permission-needed') {
          const perm = await requestCallLogPermissionAsync();
          if (perm?.granted) {
            const retried = await loadContactRecentCalls(
              call.contactId || '',
              [{ number: call.number }],
              { demoMode: false }
            );
            setHistoryModalState({
              visible: true,
              contactName: call.name || call.number,
              calls: retried.calls || [],
            });
            return;
          }
          Alert.alert(
            'Call Log Permission Needed',
            'Allow Call Log access to view full Android call history for this number.'
          );
          return;
        }
        setHistoryModalState({
          visible: true,
          contactName: call.name || call.number,
          calls: res.calls || [],
        });
        return;
      }

      // Group strictly by matching contactId (when saved) or normalized phone number
      const matching = enrichedCalls
        .filter((entry) => {
          if (call.contactId && entry.contactId === call.contactId) {
            return true;
          }
          const eNorm = normalizePhone(entry.number || '');
          const eKey = eNorm.localDigits || eNorm.digits;
          return Boolean(targetKey && eKey && eKey === targetKey);
        })
        .map((entry) => ({
          id: String(entry.id),
          type: entry.type || 'incoming',
          number: entry.number,
          dateTimeLabel: entry.timestamp
            ? formatCallTimestamp(entry.timestamp)
            : `${entry.dateGroup}, ${entry.time}`,
          simLabel: entry.sim ? `SIM ${entry.sim}` : 'SIM 1',
          durationLabel:
            entry.type === 'missed'
              ? ''
              : entry.durationSeconds
                ? formatCallDurationClock(entry.durationSeconds)
                : entry.duration || '',
        }));

      setHistoryModalState({
        visible: true,
        contactName: call.name || call.number,
        calls: matching,
      });
    },
    [isDemoMode, isNativeBuild, enrichedCalls]
  );

  const handlePressToggleFavorite = useCallback(
    async (call) => {
      if (!call) return;
      const currentlyFav = checkCallIsFavorite(call);
      const nextFav = !currentlyFav;

      if (call.isSavedContact && call.contactId) {
        await setContactFavoriteStatus(call.contactId, nextFav);
      } else {
        await setPhoneFavoriteStatus(
          call.number,
          nextFav,
          call.name || call.number
        );
      }

      showActionNotice(
        'Favorites',
        nextFav
          ? `Added ${call.name || call.number} to Favorites`
          : `Removed ${call.name || call.number} from Favorites`
      );
    },
    [checkCallIsFavorite]
  );

  const handleRequestCallLogAccess = useCallback(async () => {
    const res = await requestCallLogPermissionAsync();
    if (res?.granted) {
      refreshAllData(true);
    } else {
      Alert.alert(
        'Call Log Permission Denied',
        'Enable Call Log permission in Android App Settings to view real call history.'
      );
    }
  }, [refreshAllData]);

  const handleRequestContactsAccess = useCallback(async () => {
    const res = await fetchDeviceContacts(true);
    setContactsPermission(res.status);
    setContactsList(Array.isArray(res.contacts) ? res.contacts : []);
  }, []);

  const handleSwipeBegin = useCallback((callId) => {
    setActiveSwipeId(callId);
  }, []);

  const handleOpenChange = useCallback((callId, isOpen) => {
    setActiveSwipeId((prev) => {
      if (isOpen) return callId;
      return prev === callId ? null : prev;
    });
  }, []);

  const handleSearchChange = useCallback((q) => {
    setActiveSwipeId(null);
    setExpandedCallId(null);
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
        isExpanded={expandedCallId === item.id}
        isFavorite={checkCallIsFavorite(item)}
        isCardOpen={activeSwipeId === item.id}
        onToggleExpand={handleToggleExpand}
        onSwipeBegin={handleSwipeBegin}
        onOpenChange={handleOpenChange}
        onPressCall={handleOpenDialer}
        onPressMessage={handleOpenMessage}
        onPressViewContact={handlePressViewContact}
        onPressAddContact={handlePressAddContact}
        onPressHistory={handlePressHistory}
        onPressToggleFavorite={handlePressToggleFavorite}
      />
    ),
    [
      expandedCallId,
      checkCallIsFavorite,
      activeSwipeId,
      handleToggleExpand,
      handleSwipeBegin,
      handleOpenChange,
      handleOpenDialer,
      handleOpenMessage,
      handlePressViewContact,
      handlePressAddContact,
      handlePressHistory,
      handlePressToggleFavorite,
    ]
  );

  const renderListHeader = useCallback(() => {
    if (!isDemoMode && !callLogPermissionGranted) {
      return (
        <View
          style={{
            backgroundColor: theme.surface,
            borderColor: theme.divider,
          }}
          className="mb-2 rounded-2xl border p-3.5"
        >
          <Text
            style={{ color: theme.textPrimary }}
            className="text-sm font-bold"
          >
            Allow Call Log Access
          </Text>
          <Text
            style={{ color: theme.textSecondary }}
            className="mt-1 text-xs leading-4"
          >
            Grant Call Log permission so ZYRO can display your real Android
            call history here.
          </Text>
          <Pressable
            onPress={handleRequestCallLogAccess}
            style={{ backgroundColor: theme.accent }}
            className="mt-2.5 self-start rounded-full px-4 py-1.5"
          >
            <Text className="text-xs font-bold text-white">
              Allow Call Log Access
            </Text>
          </Pressable>
        </View>
      );
    }

    if (!isDemoMode && contactsPermission !== 'granted') {
      return (
        <View
          style={{
            backgroundColor: theme.surface,
            borderColor: theme.divider,
          }}
          className="mb-2 flex-row items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5"
        >
          <Text
            style={{ color: theme.textSecondary }}
            className="flex-1 text-xs"
          >
            Allow Contacts permission to match saved contacts accurately.
          </Text>
          <Pressable
            onPress={handleRequestContactsAccess}
            style={{ backgroundColor: theme.accentSoft }}
            className="rounded-full px-3 py-1.5"
          >
            <Text style={{ color: theme.accent }} className="text-xs font-bold">
              Allow
            </Text>
          </Pressable>
        </View>
      );
    }

    return null;
  }, [
    isDemoMode,
    callLogPermissionGranted,
    contactsPermission,
    theme.surface,
    theme.divider,
    theme.textPrimary,
    theme.textSecondary,
    theme.accent,
    theme.accentSoft,
    handleRequestCallLogAccess,
    handleRequestContactsAccess,
  ]);

  const renderEmptyComponent = useCallback(() => {
    if (callsStatus === 'loading' && recentCalls.length === 0) {
      return (
        <View className="items-center gap-3 py-12">
          <ActivityIndicator size="small" color={theme.accent} />
          <Text style={{ color: theme.textSecondary }} className="text-[14px]">
            Loading recent calls...
          </Text>
        </View>
      );
    }

    if (callsStatus === 'error' && recentCalls.length === 0) {
      return (
        <View className="items-center gap-3 px-6 py-12">
          <Text
            style={{ color: theme.textSecondary }}
            className="text-center text-[14px]"
          >
            Unable to load recent calls right now.
          </Text>
          <Pressable
            onPress={() => {
              setCallsStatus('loading');
              refreshAllData(true);
            }}
            style={{ backgroundColor: theme.accentSoft }}
            className="rounded-full px-4 py-2 active:opacity-80"
          >
            <Text style={{ color: theme.accent }} className="text-xs font-bold">
              Try Again
            </Text>
          </Pressable>
        </View>
      );
    }

    return (
      <View className="items-center py-12">
        <Text style={{ color: theme.textSecondary }} className="text-[14px]">
          {!isDemoMode && !callLogPermissionGranted
            ? 'Call Log permission is required to list calls.'
            : 'No matching calls found.'}
        </Text>
      </View>
    );
  }, [
    callsStatus,
    recentCalls.length,
    theme.accent,
    theme.accentSoft,
    theme.textSecondary,
    isDemoMode,
    callLogPermissionGranted,
    refreshAllData,
  ]);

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
                  setActiveSwipeId(null);
                  setExpandedCallId(null);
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
        initialNumToRender={12}
        maxToRenderPerBatch={10}
        windowSize={7}
        removeClippedSubviews={false}
        onScrollBeginDrag={() => {
          if (activeSwipeId !== null) setActiveSwipeId(null);
        }}
        contentContainerStyle={{
          paddingHorizontal: RECENT_ROW_METRICS.listHorizontalMargin,
          paddingTop: 4,
          paddingBottom: scrollBottomSpace,
        }}
        ListHeaderComponent={renderListHeader}
        ItemSeparatorComponent={CallItemSeparator}
        renderSectionHeader={renderSectionHeader}
        renderItem={renderCallItem}
        ListEmptyComponent={renderEmptyComponent}
      />

      <ProfileRecentCallsModal
        visible={historyModalState.visible}
        contactName={historyModalState.contactName}
        calls={historyModalState.calls}
        onCallBack={(num) =>
          handleOpenDialer({
            name: historyModalState.contactName,
            number: num,
          })
        }
        onClose={() =>
          setHistoryModalState((prev) => ({ ...prev, visible: false }))
        }
      />
    </SafeAreaView>
  );
}
