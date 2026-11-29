import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Alert,
  AppState,
  FlatList,
  Linking,
  Modal,
  Platform,
  Pressable,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { ChevronRight, Phone, Star, UserPlus, Users } from 'lucide-react-native';
import ContactRow from '../components/dialer/ContactRow';
import DialerKeypadPanel from '../components/dialer/DialerKeypadPanel';
import { useAppPreferences } from '../context/AppPreferencesContext';
import {
  buildSortedContactList,
  fetchDeviceContacts,
  getCachedDeviceContactsSnapshot,
  matchContactsForQuery,
  subscribeContactsCache,
} from '../utils/contactsHelper';
import {
  getCachedFavoriteState,
  loadFavoriteState,
  resolveFavoriteContacts,
  subscribeFavorites,
} from '../utils/favoritesStorage';
import { safePush } from '../utils/navigation';
import { DEFAULT_DIALER_SOUND_ID } from '../constants/dialerSounds';
import { createKeypadSoundController } from '../utils/keypadAudio';
import {
  getSimStateAsync,
  placeCallWithSimAsync,
  requestSimPermissionsAsync,
} from '../../modules/zyro-sim-manager';

const FAVORITES_SEPARATOR = () => <View className="w-2.5" />;
const FAVORITES_EDGE = () => <View className="w-4" />;
const CONTACTS_SEPARATOR = () => <View className="h-1.5" />;
const CONTACTS_FOOTER = () => <View className="h-2" />;

/**
 * ZYRO Dialer screen matching the restored horizontal Favourites + vertical Contacts
 * + responsive rounded-square keypad layout with decoupled zero-lag input.
 */
export default function DialerScreen() {
  const params = useLocalSearchParams();
  const { height: windowHeight } = useWindowDimensions();
  const { preferences, theme } = useAppPreferences();
  const isDark = theme.isDark;
  const isCompactHeight = windowHeight < 760;

  const initialSnapshot = getCachedDeviceContactsSnapshot();
  const [phoneNumber, setPhoneNumber] = useState('');
  const [filterQuery, setFilterQuery] = useState('');
  const [contacts, setContacts] = useState(initialSnapshot.contacts);
  const [contactsPermission, setContactsPermission] = useState({
    status: initialSnapshot.status,
    canAskAgain: initialSnapshot.canAskAgain,
  });
  const [favoriteState, setFavoriteState] = useState(getCachedFavoriteState);
  const [multiNumberContact, setMultiNumberContact] = useState(null);
  const [simChooserNumber, setSimChooserNumber] = useState(null);
  const [simState, setSimState] = useState({
    supported: false,
    permissionGranted: false,
    reason: 'checking',
    sims: [],
  });

  const soundControllerRef = useRef(null);
  const phoneNumberRef = useRef(phoneNumber);
  const hapticsEnabledRef = useRef(preferences.dialerHapticsEnabled !== false);
  const soundEnabledRef = useRef(preferences.dialerSoundEnabled !== false);
  const soundStyleRef = useRef(
    preferences.dialerSoundStyle || DEFAULT_DIALER_SOUND_ID
  );

  phoneNumberRef.current = phoneNumber;
  hapticsEnabledRef.current = preferences.dialerHapticsEnabled !== false;
  soundEnabledRef.current = preferences.dialerSoundEnabled !== false;
  soundStyleRef.current =
    preferences.dialerSoundStyle || DEFAULT_DIALER_SOUND_ID;

  useEffect(() => {
    const controller = createKeypadSoundController();
    soundControllerRef.current = controller;
    if (soundEnabledRef.current) {
      controller.preload(soundStyleRef.current);
    }

    return () => {
      controller.dispose();
      soundControllerRef.current = null;
    };
  }, []);

  useEffect(() => {
    soundControllerRef.current?.stop();
    if (preferences.dialerSoundEnabled !== false) {
      soundControllerRef.current?.preload(
        preferences.dialerSoundStyle || DEFAULT_DIALER_SOUND_ID
      );
    }
  }, [preferences.dialerSoundEnabled, preferences.dialerSoundStyle]);

  useEffect(() => {
    if (typeof params.number === 'string' && params.number.length > 0) {
      setPhoneNumber(params.number);
    }
  }, [params.number]);

  // Debounce list filtering so rapid digit taps never wait on FlatList rendering.
  useEffect(() => {
    if (phoneNumber.length === 0) {
      setFilterQuery('');
      return undefined;
    }

    const timer = setTimeout(() => {
      setFilterQuery(phoneNumber);
    }, 80);

    return () => clearTimeout(timer);
  }, [phoneNumber]);

  const loadContactsAndFavorites = useCallback(
    async (requestIfNeeded = false, forceRefresh = false) => {
      try {
        const [contactResult, favState] = await Promise.all([
          fetchDeviceContacts(requestIfNeeded, { forceRefresh }),
          loadFavoriteState(),
        ]);
        setContactsPermission({
          status: contactResult.status,
          canAskAgain: contactResult.canAskAgain,
        });
        setContacts(contactResult.contacts);
        setFavoriteState(favState);

        if (
          requestIfNeeded &&
          contactResult.status !== 'granted' &&
          contactResult.canAskAgain === false
        ) {
          Linking.openSettings().catch(() => {});
        }
      } catch {
        setContactsPermission((prev) => ({
          status: 'denied',
          canAskAgain: prev.canAskAgain,
        }));
      }
    },
    []
  );

  const refreshSimState = useCallback(async () => {
    const state = await getSimStateAsync();
    setSimState(state);
  }, []);

  useEffect(() => {
    let active = true;
    refreshSimState();

    const unsubscribeFavorites = subscribeFavorites((nextState) => {
      if (active) setFavoriteState(nextState);
    });

    const unsubscribeContacts = subscribeContactsCache((snapshot) => {
      if (!active) return;
      setContactsPermission({
        status: snapshot.status,
        canAskAgain: snapshot.canAskAgain,
      });
      setContacts(snapshot.contacts);
    });

    const appSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        refreshSimState();
        loadContactsAndFavorites(false, true);
      }
    });

    return () => {
      active = false;
      unsubscribeFavorites();
      unsubscribeContacts();
      appSub.remove();
    };
  }, [refreshSimState, loadContactsAndFavorites]);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      Promise.all([fetchDeviceContacts(false), loadFavoriteState()])
        .then(([contactResult, favState]) => {
          if (!active) return;
          setContactsPermission({
            status: contactResult.status,
            canAskAgain: contactResult.canAskAgain,
          });
          setContacts((prev) =>
            prev === contactResult.contacts ? prev : contactResult.contacts
          );
          setFavoriteState((prev) => (prev === favState ? prev : favState));
        })
        .catch(() => {
          if (active) {
            setContactsPermission((prev) => ({
              status: 'denied',
              canAskAgain: prev.canAskAgain,
            }));
          }
        });
      return () => {
        active = false;
      };
    }, [])
  );

  const favoriteContacts = useMemo(
    () => resolveFavoriteContacts(contacts, favoriteState),
    [contacts, favoriteState]
  );

  const favoriteIdSet = useMemo(
    () => new Set(favoriteContacts.map((fav) => fav.id)),
    [favoriteContacts]
  );

  const filterDigitCount = filterQuery.replace(/\D/g, '').length;

  const verticalContacts = useMemo(
    () =>
      buildSortedContactList(
        contacts,
        favoriteIdSet,
        filterDigitCount > 0 ? filterQuery : ''
      ),
    [contacts, favoriteIdSet, filterQuery, filterDigitCount]
  );

  const { exactMatch, suggestions: allMatches } = useMemo(() => {
    if (filterDigitCount === 0) {
      return { exactMatch: null, suggestions: [] };
    }
    return matchContactsForQuery(contacts, filterQuery);
  }, [contacts, filterQuery, filterDigitCount]);

  const hasFavorites = favoriteContacts.length > 0;
  const isUnknownNumber =
    filterDigitCount > 0 && !exactMatch && allMatches.length === 0;

  const sims = simState.sims || [];
  const visibleSims = sims.length >= 2 ? sims.slice(0, 2) : sims;

  const handleDigitPressIn = useCallback((digit) => {
    if (soundEnabledRef.current && /^[0-9*#]$/.test(String(digit))) {
      soundControllerRef.current?.playKey(digit, soundStyleRef.current);
    }
  }, []);

  const handleDigitPress = useCallback((digit) => {
    setPhoneNumber((prev) => prev + digit);

    if (hapticsEnabledRef.current) {
      Haptics.selectionAsync().catch(() => {});
    }
  }, []);

  const handleDeletePressIn = useCallback(() => {
    if (soundEnabledRef.current) {
      soundControllerRef.current?.playDelete(soundStyleRef.current);
    }
  }, []);

  const handleBackspace = useCallback(() => {
    setPhoneNumber((prev) => (prev.length > 0 ? prev.slice(0, -1) : prev));

    if (hapticsEnabledRef.current) {
      Haptics.selectionAsync().catch(() => {});
    }
  }, []);

  const handleClear = useCallback(() => {
    setPhoneNumber('');

    if (hapticsEnabledRef.current) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
  }, []);

  const openSystemDialer = useCallback((sanitizedNumber) => {
    Linking.openURL(`tel:${sanitizedNumber}`).catch(() => {
      Alert.alert(
        'Cannot Open Dialer',
        'Unable to hand off this number to the Android phone app.'
      );
    });
  }, []);

  const handleCall = useCallback(
    async (sim = null, overrideNumber = null) => {
      const rawTarget =
        overrideNumber !== null ? overrideNumber : phoneNumberRef.current;
      const sanitized = (rawTarget || '').replace(/[^\d+*#]/g, '');
      if (!sanitized) return;

      if (hapticsEnabledRef.current) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
      }

      if (sim && typeof sim.subscriptionId === 'number') {
        const result = await placeCallWithSimAsync(
          sanitized,
          sim.subscriptionId
        );
        if (result.initiated) {
          return;
        }

        if (result.reason === 'call-permission-denied') {
          const perm = await requestSimPermissionsAsync();
          await refreshSimState();
          if (perm?.granted) {
            const retry = await placeCallWithSimAsync(
              sanitized,
              sim.subscriptionId
            );
            if (retry.initiated) return;
          }
        }
      }

      openSystemDialer(sanitized);
    },
    [refreshSimState, openSystemDialer]
  );

  const handleKeypadCall = useCallback(
    (sim = null) => {
      handleCall(sim, null);
    },
    [handleCall]
  );

  const handleContactRowPress = useCallback((contact) => {
    if (!contact?.phones || contact.phones.length === 0) return;

    if (hapticsEnabledRef.current) {
      Haptics.selectionAsync().catch(() => {});
    }

    if (contact.phones.length === 1) {
      setPhoneNumber(contact.phones[0].number);
      return;
    }

    setMultiNumberContact(contact);
  }, []);

  const handleDirectCallContact = useCallback(
    (contact) => {
      const number = contact?.phones?.[0]?.number;
      if (!number) return;

      if (visibleSims.length >= 2) {
        setSimChooserNumber({ name: contact.name, number });
        return;
      }

      handleCall(visibleSims.length === 1 ? visibleSims[0] : null, number);
    },
    [visibleSims, handleCall]
  );

  const keyExtractor = useCallback((item) => item.id, []);

  const renderFavoriteCard = useCallback(
    ({ item }) => {
      const primaryNumber = item.phones?.[0]?.number || '';
      const initial = (item.name?.charAt(0) || '?').toUpperCase();
      const avatarSource = item.imageUri
        ? { uri: item.imageUri }
        : item.assignedAvatarSource || null;

      return (
        <Pressable
          onPress={() => handleContactRowPress(item)}
          accessibilityRole="button"
          accessibilityLabel={`Select favourite ${item.name}`}
          className={`h-[78px] w-[156px] justify-between rounded-2xl border p-2.5 ${
            isDark
              ? 'border-[#333642] bg-[#22242C] active:bg-[#2E313B]'
              : 'border-slate-200 bg-slate-50 active:bg-slate-100'
          }`}
        >
          <View className="flex-row items-center gap-2">
            {avatarSource ? (
              <Image
                source={avatarSource}
                recyclingKey={String(item.id)}
                cachePolicy="memory-disk"
                contentFit="cover"
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  borderWidth: 1,
                  borderColor: isDark ? '#3E4250' : '#E2E8F0',
                  backgroundColor: '#DCFCE7',
                }}
              />
            ) : (
              <View
                className={`h-9 w-9 items-center justify-center overflow-hidden rounded-full border bg-green-100 ${
                  isDark ? 'border-[#3E4250]' : 'border-slate-200'
                }`}
              >
                <Text className="text-sm font-bold text-green-700">
                  {initial}
                </Text>
              </View>
            )}

            <View className="flex-1">
              <View className="flex-row items-center gap-1">
                <Star size={11} color="#F59E0B" fill="#F59E0B" />
                <Text
                  numberOfLines={1}
                  className={`flex-1 text-[13px] font-semibold ${
                    isDark ? 'text-[#F9FAFB]' : 'text-gray-900'
                  }`}
                >
                  {item.name}
                </Text>
              </View>
            </View>
          </View>

          <View className="flex-row items-center justify-between gap-1.5">
            <Text
              numberOfLines={1}
              className={`flex-1 text-[11px] font-medium ${
                isDark ? 'text-[#9CA3AF]' : 'text-slate-500'
              }`}
            >
              {primaryNumber}
            </Text>

            <Pressable
              onPress={() => handleDirectCallContact(item)}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={`Call ${item.name}`}
              className={`h-7 w-7 items-center justify-center rounded-full ${
                isDark
                  ? 'bg-green-500/20 active:bg-green-500/30'
                  : 'bg-green-100 active:bg-green-200'
              }`}
            >
              <Phone size={14} color="#16A34A" />
            </Pressable>
          </View>
        </Pressable>
      );
    },
    [isDark, handleContactRowPress, handleDirectCallContact]
  );

  const renderVerticalContact = useCallback(
    ({ item }) => (
      <ContactRow
        contact={item}
        isDark={isDark}
        accentColor={theme.accent}
        accentSoft={theme.accentSoft}
        isExactMatch={filterDigitCount > 0 && exactMatch?.id === item.id}
        showSectionHeader={Boolean(item.isGroupStart && filterDigitCount === 0)}
        onPressRow={handleContactRowPress}
        onPressCall={handleDirectCallContact}
      />
    ),
    [
      isDark,
      theme.accent,
      theme.accentSoft,
      filterDigitCount,
      exactMatch?.id,
      handleContactRowPress,
      handleDirectCallContact,
    ]
  );

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      className={`flex-1 ${isDark ? 'bg-[#17181D]' : 'bg-white'}`}
    >
      {/* 1. FAVOURITES — HORIZONTAL CARDS AT TOP */}
      {hasFavorites ? (
        <View
          className={`border-b pb-2.5 pt-2 ${
            isDark ? 'border-[#2D303B]' : 'border-slate-200'
          }`}
        >
          <FlatList
            data={favoriteContacts}
            horizontal
            keyExtractor={keyExtractor}
            renderItem={renderFavoriteCard}
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            ItemSeparatorComponent={FAVORITES_SEPARATOR}
            ListHeaderComponent={FAVORITES_EDGE}
            ListFooterComponent={FAVORITES_EDGE}
          />
        </View>
      ) : null}

      {/* 2. CONTACTS — VERTICAL LIST */}
      <View className="min-h-[116px] flex-1 px-4 pt-2">
        {contactsPermission.status !== 'granted' ? (
          <View className="flex-1 items-center justify-center px-4">
            <View className="mb-2 h-11 w-11 items-center justify-center rounded-full bg-green-500/15">
              <Users size={22} color="#16A34A" />
            </View>
            <Text
              className={`text-center text-sm font-semibold ${
                isDark ? 'text-[#F9FAFB]' : 'text-gray-900'
              }`}
            >
              Allow contacts access
            </Text>
            <Text
              className={`mt-1 text-center text-xs ${
                isDark ? 'text-[#9CA3AF]' : 'text-slate-500'
              }`}
            >
              Show your phone contacts here and filter with the keypad
            </Text>
            <Pressable
              onPress={() => loadContactsAndFavorites(true)}
              className="mt-3 rounded-full bg-green-500 px-4 py-2 active:bg-green-600"
            >
              <Text className="text-xs font-bold text-white">Allow Access</Text>
            </Pressable>
          </View>
        ) : verticalContacts.length === 0 ? (
          <View className="flex-1 items-center justify-center px-4">
            {isUnknownNumber ? (
              <View className="items-center">
                <Text
                  className={`text-center text-sm font-semibold ${
                    isDark ? 'text-[#D1D5DB]' : 'text-slate-700'
                  }`}
                >
                  Unknown number
                </Text>
                <Text
                  className={`mt-0.5 text-center text-xs ${
                    isDark ? 'text-[#9CA3AF]' : 'text-slate-500'
                  }`}
                >
                  Not saved in device contacts
                </Text>
                <Pressable
                  onPress={() =>
                    safePush({
                      pathname: '/add-contact',
                      params: { number: phoneNumber },
                    })
                  }
                  className="mt-2.5 flex-row items-center gap-1.5 rounded-full bg-green-500 px-4 py-1.5 active:bg-green-600"
                >
                  <UserPlus size={13} color="#FFFFFF" />
                  <Text className="text-xs font-bold text-white">
                    Add to Contacts
                  </Text>
                </Pressable>
              </View>
            ) : (
              <Text
                className={`text-center text-sm ${
                  isDark ? 'text-[#9CA3AF]' : 'text-slate-500'
                }`}
              >
                {filterDigitCount > 0 && exactMatch
                  ? 'Matched in Favourites above'
                  : contacts.length === 0
                    ? 'No contacts saved on this device.'
                    : 'All saved contacts are pinned in Favourites above.'}
              </Text>
            )}
          </View>
        ) : (
          <FlatList
            data={verticalContacts}
            keyExtractor={keyExtractor}
            renderItem={renderVerticalContact}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            initialNumToRender={12}
            maxToRenderPerBatch={10}
            windowSize={7}
            removeClippedSubviews={Platform.OS === 'android'}
            maintainVisibleContentPosition={{ minIndexForVisible: 0 }}
            ItemSeparatorComponent={CONTACTS_SEPARATOR}
            ListFooterComponent={CONTACTS_FOOTER}
          />
        )}
      </View>

      {/* 3. DIALER PANEL */}
      <DialerKeypadPanel
        phoneNumber={phoneNumber}
        sims={visibleSims}
        isDark={isDark}
        accentColor={theme.accent}
        isCompactHeight={isCompactHeight}
        onDigitPress={handleDigitPress}
        onDigitPressIn={handleDigitPressIn}
        onBackspace={handleBackspace}
        onDeletePressIn={handleDeletePressIn}
        onClear={handleClear}
        onCall={handleKeypadCall}
      />

      {/* Multi-Number Picker Modal */}
      <Modal
        visible={Boolean(multiNumberContact)}
        transparent
        animationType="fade"
        onRequestClose={() => setMultiNumberContact(null)}
      >
        <Pressable
          onPress={() => setMultiNumberContact(null)}
          className="flex-1 items-center justify-center bg-black/50 px-6"
        >
          <Pressable
            onPress={() => {}}
            className={`w-full max-w-[340px] rounded-3xl p-5 ${
              isDark ? 'bg-[#22242C]' : 'bg-white'
            }`}
          >
            <Text
              className={`text-base font-bold ${
                isDark ? 'text-[#F9FAFB]' : 'text-slate-900'
              }`}
            >
              {multiNumberContact?.name}
            </Text>
            <Text
              className={`mt-0.5 text-xs ${
                isDark ? 'text-[#9CA3AF]' : 'text-slate-500'
              }`}
            >
              Choose a number to insert into dialer
            </Text>

            <View className="mt-4 gap-2.5">
              {(multiNumberContact?.phones || []).map((phone, index) => (
                <Pressable
                  key={phone.id || `${phone.number}_${index}`}
                  onPress={() => {
                    setPhoneNumber(phone.number);
                    setMultiNumberContact(null);
                  }}
                  className={`flex-row items-center justify-between rounded-2xl border px-4 py-3 ${
                    isDark
                      ? 'border-[#333642] bg-[#292B33] active:bg-[#343640]'
                      : 'border-slate-100 bg-slate-50 active:bg-slate-100'
                  }`}
                >
                  <View>
                    <Text
                      className={`text-sm font-semibold ${
                        isDark ? 'text-[#F9FAFB]' : 'text-slate-900'
                      }`}
                    >
                      {phone.number}
                    </Text>
                    <Text
                      className={`text-xs capitalize ${
                        isDark ? 'text-[#9CA3AF]' : 'text-slate-500'
                      }`}
                    >
                      {phone.label || 'mobile'}
                    </Text>
                  </View>
                  <ChevronRight size={17} color="#22C55E" />
                </Pressable>
              ))}
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Dual SIM Chooser Modal for Direct Contact / Favourite Calls */}
      <Modal
        visible={Boolean(simChooserNumber)}
        transparent
        animationType="fade"
        onRequestClose={() => setSimChooserNumber(null)}
      >
        <Pressable
          onPress={() => setSimChooserNumber(null)}
          className="flex-1 items-center justify-center bg-black/50 px-6"
        >
          <Pressable
            onPress={() => {}}
            className={`w-full max-w-[340px] rounded-3xl p-5 ${
              isDark ? 'bg-[#22242C]' : 'bg-white'
            }`}
          >
            <Text
              className={`text-base font-bold ${
                isDark ? 'text-[#F9FAFB]' : 'text-slate-900'
              }`}
            >
              Call {simChooserNumber?.name}
            </Text>
            <Text
              className={`mt-0.5 text-xs ${
                isDark ? 'text-[#9CA3AF]' : 'text-slate-500'
              }`}
            >
              {simChooserNumber?.number}
            </Text>

            <View className="mt-4 gap-2.5">
              {visibleSims.map((sim) => (
                <Pressable
                  key={sim.subscriptionId}
                  onPress={() => {
                    const target = simChooserNumber?.number;
                    setSimChooserNumber(null);
                    handleCall(sim, target);
                  }}
                  className={`flex-row items-center justify-between rounded-2xl border px-4 py-3 ${
                    isDark
                      ? 'border-[#333642] bg-[#292B33] active:bg-[#343640]'
                      : 'border-slate-100 bg-slate-50 active:bg-slate-100'
                  }`}
                >
                  <View>
                    <Text
                      className={`text-sm font-semibold ${
                        isDark ? 'text-[#F9FAFB]' : 'text-slate-900'
                      }`}
                    >
                      SIM {sim.slotNumber}
                      {sim.isEmbedded ? ' (eSIM)' : ''}
                    </Text>
                    <Text
                      className={`text-xs ${
                        isDark ? 'text-[#9CA3AF]' : 'text-slate-500'
                      }`}
                    >
                      {sim.number || sim.displayName}
                    </Text>
                  </View>
                  <Phone size={18} color="#22C55E" />
                </Pressable>
              ))}
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}
