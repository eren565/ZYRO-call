import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Linking,
  Modal,
  Pressable,
  SectionList,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { MessageCircle, Phone, Users, X } from 'lucide-react-native';
import AlphabetSlider from '../../components/contacts/AlphabetSlider';
import SwipeableContactRow from '../../components/contacts/SwipeableContactRow';
import AppHeader from '../../components/header/AppHeader';
import { FAB_METRICS, RECENT_ROW_METRICS } from '../../constants/layout';
import { useAppPreferences } from '../../context/AppPreferencesContext';
import { launchZyroCall } from '../../utils/callLauncher';
import {
  findContactProfileRecord,
  getCachedAllContactProfiles,
  loadAllContactProfiles,
  subscribeContactProfilePrefs,
} from '../../utils/contactProfileStorage';
import {
  buildAlphabeticalContactSections,
  fetchDeviceContacts,
  getCachedDeviceContactsSnapshot,
  subscribeContactsCache,
} from '../../utils/contactsHelper';
import { safePush } from '../../utils/navigation';
import {
  getSimStateAsync,
  isNativeCallLogAvailable,
} from '../../../modules/zyro-sim-manager';

const SECTION_HEADER_HEIGHT = 34;

const ContactRowSeparator = () => (
  <View style={{ height: RECENT_ROW_METRICS.cardGap }} />
);

/**
 * Contacts tab backed by real Android device contacts (Expo Contacts),
 * featuring A-Z alphabetical sections, continuous finger-drag AlphabetSlider,
 * and left-swipe Call / Message actions preserving Recent Calls card styling.
 */
export default function ContactsScreen() {
  const { theme, preferences } = useAppPreferences();
  const isDemoMode = !isNativeCallLogAvailable();
  const hapticsEnabled = preferences?.dialerHapticsEnabled !== false;

  const initialContactsSnapshot = getCachedDeviceContactsSnapshot();
  const [contacts, setContacts] = useState(initialContactsSnapshot.contacts);
  const [permissionStatus, setPermissionStatus] = useState(
    initialContactsSnapshot.status
  );
  const [contactsHydrated, setContactsHydrated] = useState(
    Boolean(initialContactsSnapshot.hydrated)
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [activeLetter, setActiveLetter] = useState(null);
  const [activeSwipeId, setActiveSwipeId] = useState(null);
  const [simList, setSimList] = useState([]);
  const [profileStore, setProfileStore] = useState(getCachedAllContactProfiles);
  const [numberPickerState, setNumberPickerState] = useState({
    visible: false,
    action: 'call',
    contact: null,
  });

  const sectionListRef = useRef(null);
  const manualScrollLockUntilRef = useRef(0);
  const pendingJumpTargetRef = useRef(null);

  const loadContacts = useCallback(async (requestIfNeeded = false) => {
    try {
      const result = await fetchDeviceContacts(requestIfNeeded);
      setPermissionStatus((prev) =>
        prev === result.status ? prev : result.status
      );
      setContacts((prev) => (prev === result.contacts ? prev : result.contacts));
      setContactsHydrated(true);
    } catch {
      setPermissionStatus('denied');
      setContactsHydrated(true);
    }
  }, []);

  useEffect(() => {
    const unsubscribeContacts = subscribeContactsCache((snapshot) => {
      setPermissionStatus((prev) =>
        prev === snapshot.status ? prev : snapshot.status
      );
      setContacts((prev) =>
        prev === snapshot.contacts ? prev : snapshot.contacts
      );
      if (snapshot.hydrated) {
        setContactsHydrated(true);
      }
    });
    const unsubscribeProfiles = subscribeContactProfilePrefs((store) => {
      setProfileStore(store);
    });
    return () => {
      unsubscribeContacts();
      unsubscribeProfiles();
    };
  }, []);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      Promise.all([
        fetchDeviceContacts(false),
        loadAllContactProfiles(),
        getSimStateAsync(),
      ])
        .then(([contactsRes, profiles, simState]) => {
          if (!active) return;
          setPermissionStatus((prev) =>
            prev === contactsRes.status ? prev : contactsRes.status
          );
          setContacts((prev) =>
            prev === contactsRes.contacts ? prev : contactsRes.contacts
          );
          setContactsHydrated(true);
          if (profiles) {
            setProfileStore(profiles);
          }
          if (Array.isArray(simState?.sims)) {
            setSimList(simState.sims);
          }
        })
        .catch(() => {
          if (active) {
            setPermissionStatus('denied');
            setContactsHydrated(true);
          }
        });
      return () => {
        active = false;
      };
    }, [])
  );

  const { sections, availableLetters, sectionIndexByLetter } = useMemo(
    () => buildAlphabeticalContactSections(contacts, searchQuery),
    [contacts, searchQuery]
  );

  const { flatLayouts, sectionOffsets } = useMemo(() => {
    const layouts = [];
    const offsets = [];
    let offset = 0;

    for (const section of sections) {
      offsets.push(offset);

      layouts.push({
        offset,
        length: SECTION_HEADER_HEIGHT,
        index: layouts.length,
      });
      offset += SECTION_HEADER_HEIGHT;

      const count = section.data.length;
      for (let j = 0; j < count; j++) {
        const len =
          RECENT_ROW_METRICS.minHeight +
          (j < count - 1 ? RECENT_ROW_METRICS.cardGap : 0);
        layouts.push({ offset, length: len, index: layouts.length });
        offset += len;
      }

      layouts.push({ offset, length: 0, index: layouts.length });
    }

    return { flatLayouts: layouts, sectionOffsets: offsets };
  }, [sections]);

  useEffect(() => {
    if (sections.length === 0) {
      setActiveLetter(null);
      return;
    }
    setActiveLetter((prev) =>
      prev && availableLetters.has(prev) ? prev : sections[0].title
    );
  }, [sections, availableLetters]);

  const getItemLayout = useCallback(
    (_data, index) => flatLayouts[index] || { length: 0, offset: 0, index },
    [flatLayouts]
  );

  const handleListScroll = useCallback(
    (event) => {
      if (Date.now() < manualScrollLockUntilRef.current) return;
      if (sections.length === 0) return;

      const scrollY = Math.max(0, event?.nativeEvent?.contentOffset?.y || 0);
      const probeY = scrollY + SECTION_HEADER_HEIGHT;

      let lo = 0;
      let hi = sectionOffsets.length - 1;
      let foundIdx = 0;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        if (sectionOffsets[mid] <= probeY) {
          foundIdx = mid;
          lo = mid + 1;
        } else {
          hi = mid - 1;
        }
      }

      const nextLetter = sections[foundIdx]?.title;
      if (nextLetter) {
        setActiveLetter((prev) => (prev === nextLetter ? prev : nextLetter));
      }
    },
    [sections, sectionOffsets]
  );

  const handleSelectIndexLetter = useCallback(
    (letter, { animated = true } = {}) => {
      const sectionIndex = sectionIndexByLetter.get(letter);
      if (sectionIndex === undefined) return;

      if (activeSwipeId !== null) {
        setActiveSwipeId(null);
      }

      manualScrollLockUntilRef.current = Date.now() + (animated ? 480 : 120);
      setActiveLetter((prev) => (prev === letter ? prev : letter));

      const offsetY = sectionOffsets[sectionIndex] || 0;
      pendingJumpTargetRef.current = { sectionIndex, offsetY };

      if (!animated) {
        const scrollResponder = sectionListRef.current?.getScrollResponder?.();
        if (scrollResponder?.scrollTo) {
          scrollResponder.scrollTo({ y: offsetY, animated: false });
          return;
        }
      }

      sectionListRef.current?.scrollToLocation({
        sectionIndex,
        itemIndex: 0,
        animated: Boolean(animated),
        viewPosition: 0,
      });
    },
    [activeSwipeId, sectionIndexByLetter, sectionOffsets]
  );

  const handleScrollToIndexFailed = useCallback(() => {
    const pending = pendingJumpTargetRef.current;
    if (!pending) return;

    const { sectionIndex, offsetY } = pending;
    const scrollResponder = sectionListRef.current?.getScrollResponder?.();
    if (scrollResponder?.scrollTo) {
      scrollResponder.scrollTo({ y: offsetY, animated: false });
    }

    setTimeout(() => {
      sectionListRef.current?.scrollToLocation({
        sectionIndex,
        itemIndex: 0,
        animated: false,
        viewPosition: 0,
      });
    }, 50);
  }, []);

  const executeCallWithNumber = useCallback(
    (contact, rawNumber) => {
      const clean = String(rawNumber || '').replace(/[^\d+*#]/g, '');
      if (!clean) {
        Alert.alert('Cannot Call', 'This contact has no valid phone number.');
        return;
      }

      const { record } = findContactProfileRecord(
        {
          contactId: contact?.id || '',
          number: rawNumber,
          phones: contact?.phones || [],
        },
        profileStore
      );

      let chosenSim = null;
      if (simList.length > 0) {
        if (record?.preferredSimSubscriptionId !== null && record?.preferredSimSubscriptionId !== undefined) {
          chosenSim = simList.find(
            (s) => s.subscriptionId === record.preferredSimSubscriptionId
          );
        }
        if (!chosenSim) {
          chosenSim = simList[0];
        }
      }

      launchZyroCall({
        number: rawNumber,
        contactId: contact?.id || '',
        name: contact?.name || rawNumber,
        imageUri: contact?.imageUri || '',
        simSlot: chosenSim?.slotNumber || 1,
        subscriptionId:
          chosenSim && typeof chosenSim.subscriptionId === 'number'
            ? chosenSim.subscriptionId
            : null,
        demoMode: isDemoMode,
        mode: 'outgoing',
      });
    },
    [isDemoMode, profileStore, simList]
  );

  const executeMessageWithNumber = useCallback(
    async (contact, rawNumber) => {
      const clean = String(rawNumber || '').replace(/[^\d+*#]/g, '');
      if (!clean) {
        Alert.alert('Cannot Message', 'This contact has no valid phone number.');
        return;
      }

      if (isDemoMode) {
        Alert.alert(
          'Demo Mode Message',
          `Simulated SMS draft for ${contact?.name || clean} (${rawNumber || clean}) without sending automatically.`
        );
        return;
      }

      try {
        await Linking.openURL(`sms:${clean}`);
      } catch {
        try {
          await Linking.openURL(`smsto:${clean}`);
        } catch {
          Alert.alert(
            'Messaging Unavailable',
            `No SMS app is available to open a message draft for ${contact?.name || clean} (${rawNumber || clean}).`
          );
        }
      }
    },
    [isDemoMode]
  );

  const handlePressCall = useCallback(
    (contact) => {
      const phones = contact?.phones || [];
      if (phones.length === 0) {
        Alert.alert('No Phone Number', 'This contact has no saved phone number.');
        return;
      }
      if (phones.length === 1) {
        executeCallWithNumber(contact, phones[0].number);
        return;
      }
      setNumberPickerState({
        visible: true,
        action: 'call',
        contact,
      });
    },
    [executeCallWithNumber]
  );

  const handlePressMessage = useCallback(
    (contact) => {
      const phones = contact?.phones || [];
      if (phones.length === 0) {
        Alert.alert('No Phone Number', 'This contact has no saved phone number.');
        return;
      }
      if (phones.length === 1) {
        executeMessageWithNumber(contact, phones[0].number);
        return;
      }
      setNumberPickerState({
        visible: true,
        action: 'message',
        contact,
      });
    },
    [executeMessageWithNumber]
  );

  const handlePickNumber = useCallback(
    (phoneItem) => {
      const { action, contact } = numberPickerState;
      setNumberPickerState({ visible: false, action: 'call', contact: null });
      if (!contact || !phoneItem?.number) return;

      if (action === 'message') {
        executeMessageWithNumber(contact, phoneItem.number);
      } else {
        executeCallWithNumber(contact, phoneItem.number);
      }
    },
    [numberPickerState, executeCallWithNumber, executeMessageWithNumber]
  );

  const handleSwipeBegin = useCallback((contactId) => {
    setActiveSwipeId((prev) => (prev && prev !== contactId ? null : prev));
  }, []);

  const handleSwipeOpenChange = useCallback((contactId, open) => {
    setActiveSwipeId((prev) => {
      if (open) return contactId;
      return prev === contactId ? null : prev;
    });
  }, []);

  const handlePressProfile = useCallback((contact) => {
    const primaryNumber = contact.phones?.[0]?.number || '';
    setActiveSwipeId(null);
    safePush({
      pathname: '/contact-profile',
      params: {
        id: contact.id,
        name: contact.name,
        number: primaryNumber,
        imageUri: contact.imageUri || '',
      },
    });
  }, []);

  const keyExtractor = useCallback(
    (item, index) => String(item.id || `${item.name}_${index}`),
    []
  );

  const renderSectionHeader = useCallback(
    ({ section: { title } }) => (
      <View
        style={{
          height: SECTION_HEADER_HEIGHT,
          paddingTop: 6,
          paddingBottom: 2,
          paddingHorizontal: 6,
          justifyContent: 'center',
        }}
      >
        <Text
          style={{
            fontSize: 12.5,
            fontWeight: '700',
            letterSpacing: 0.6,
            color: theme.accent,
          }}
        >
          {title}
        </Text>
      </View>
    ),
    [theme.accent]
  );

  const renderContactItem = useCallback(
    ({ item }) => (
      <SwipeableContactRow
        contact={item}
        theme={theme}
        isOpen={activeSwipeId === item.id}
        hapticsEnabled={hapticsEnabled}
        onSwipeBegin={handleSwipeBegin}
        onOpenChange={handleSwipeOpenChange}
        onPressProfile={handlePressProfile}
        onPressCall={handlePressCall}
        onPressMessage={handlePressMessage}
      />
    ),
    [
      theme,
      activeSwipeId,
      hapticsEnabled,
      handleSwipeBegin,
      handleSwipeOpenChange,
      handlePressProfile,
      handlePressCall,
      handlePressMessage,
    ]
  );

  const renderEmptyComponent = useCallback(
    () => (
      <View className="items-center py-12">
        <Text style={{ color: theme.textSecondary }} className="text-[15px]">
          {!contactsHydrated && contacts.length === 0
            ? 'Loading contacts...'
            : contacts.length === 0
              ? 'No contacts with phone numbers found.'
              : 'No matching contacts found.'}
        </Text>
      </View>
    ),
    [theme.textSecondary, contactsHydrated, contacts.length]
  );

  const scrollBottomSpace =
    FAB_METRICS.size + FAB_METRICS.marginBottomAboveTabs + 24;
  const indexBarBottomSpace =
    FAB_METRICS.size + FAB_METRICS.marginBottomAboveTabs + 8;

  const pickerContact = numberPickerState.contact;
  const pickerActionLabel =
    numberPickerState.action === 'message' ? 'Message' : 'Call';

  return (
    <SafeAreaView
      edges={['top']}
      style={{ backgroundColor: theme.background }}
      className="flex-1"
    >
      <AppHeader searchQuery={searchQuery} onSearchChange={setSearchQuery} />

      {permissionStatus !== 'granted' ? (
        <View className="flex-1 items-center justify-center px-8 pb-28">
          <View
            style={{ backgroundColor: theme.accentSoft }}
            className="mb-5 h-20 w-20 items-center justify-center rounded-2xl"
          >
            <Users size={36} color={theme.accent} />
          </View>
          <Text
            style={{ color: theme.textPrimary }}
            className="text-center text-xl font-bold"
          >
            Access your contacts
          </Text>
          <Text
            style={{ color: theme.textSecondary }}
            className="mt-2.5 text-center text-[15px] leading-6"
          >
            Allow ZYRO to display your phone contacts for instant calling and
            call notes.
          </Text>
          <Pressable
            onPress={() => loadContacts(true)}
            style={{ backgroundColor: theme.accent }}
            className="mt-6 min-h-[50px] items-center justify-center rounded-2xl px-7 py-3.5 active:opacity-90"
          >
            <Text className="text-[15px] font-bold text-white">
              Allow Contacts Access
            </Text>
          </Pressable>
        </View>
      ) : (
        <View style={{ flex: 1, flexDirection: 'row' }}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <SectionList
              ref={sectionListRef}
              sections={sections}
              keyExtractor={keyExtractor}
              renderSectionHeader={renderSectionHeader}
              renderItem={renderContactItem}
              ItemSeparatorComponent={ContactRowSeparator}
              ListEmptyComponent={renderEmptyComponent}
              stickySectionHeadersEnabled={false}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              initialNumToRender={14}
              maxToRenderPerBatch={12}
              windowSize={9}
              removeClippedSubviews={false}
              getItemLayout={getItemLayout}
              onScroll={handleListScroll}
              scrollEventThrottle={16}
              onScrollBeginDrag={() => {
                if (activeSwipeId !== null) setActiveSwipeId(null);
              }}
              onScrollToIndexFailed={handleScrollToIndexFailed}
              contentContainerStyle={{
                paddingLeft: RECENT_ROW_METRICS.listHorizontalMargin,
                paddingRight: 4,
                paddingTop: 4,
                paddingBottom: scrollBottomSpace,
              }}
            />
          </View>

          {sections.length > 0 ? (
            <AlphabetSlider
              activeLetter={activeLetter}
              availableLetters={availableLetters}
              theme={theme}
              bottomOffset={indexBarBottomSpace}
              hapticsEnabled={hapticsEnabled}
              onSelectLetter={handleSelectIndexLetter}
            />
          ) : null}
        </View>
      )}

      <Modal
        visible={numberPickerState.visible}
        transparent
        animationType="fade"
        onRequestClose={() =>
          setNumberPickerState({ visible: false, action: 'call', contact: null })
        }
      >
        <Pressable
          onPress={() =>
            setNumberPickerState({ visible: false, action: 'call', contact: null })
          }
          style={{
            flex: 1,
            backgroundColor: 'rgba(6, 10, 16, 0.72)',
            justifyContent: 'center',
            paddingHorizontal: 24,
          }}
        >
          <Pressable
            onPress={(e) => e?.stopPropagation?.()}
            style={{
              backgroundColor: theme.surface,
              borderColor: theme.divider,
              borderWidth: 1,
              borderRadius: 22,
              padding: 18,
            }}
          >
            <View className="mb-3 flex-row items-center justify-between">
              <View className="flex-1 pr-2">
                <Text
                  numberOfLines={1}
                  style={{ color: theme.textPrimary }}
                  className="text-base font-bold"
                >
                  {pickerActionLabel} {pickerContact?.name || 'Contact'}
                </Text>
                <Text
                  style={{ color: theme.textSecondary }}
                  className="mt-0.5 text-xs"
                >
                  Choose a phone number
                </Text>
              </View>
              <Pressable
                onPress={() =>
                  setNumberPickerState({
                    visible: false,
                    action: 'call',
                    contact: null,
                  })
                }
                hitSlop={8}
                className="h-8 w-8 items-center justify-center rounded-full"
                style={{ backgroundColor: theme.surfaceSecondary }}
              >
                <X size={16} color={theme.textSecondary} />
              </Pressable>
            </View>

            <View className="gap-2">
              {(pickerContact?.phones || []).map((phoneItem, idx) => (
                <Pressable
                  key={phoneItem.id || `${phoneItem.number}_${idx}`}
                  onPress={() => handlePickNumber(phoneItem)}
                  style={{
                    backgroundColor: theme.background,
                    borderColor: theme.divider,
                    borderWidth: 1,
                    borderRadius: 14,
                    paddingHorizontal: 14,
                    paddingVertical: 12,
                  }}
                  className="flex-row items-center justify-between active:opacity-80"
                >
                  <View className="flex-1 pr-3">
                    <Text
                      style={{ color: theme.textPrimary }}
                      className="text-sm font-bold"
                    >
                      {phoneItem.number}
                    </Text>
                    <Text
                      style={{ color: theme.textSecondary }}
                      className="mt-0.5 text-[11px] capitalize"
                    >
                      {phoneItem.label || 'mobile'}
                    </Text>
                  </View>
                  <View
                    style={{ backgroundColor: theme.accentSoft }}
                    className="h-9 w-9 items-center justify-center rounded-full"
                  >
                    {numberPickerState.action === 'message' ? (
                      <MessageCircle size={17} color={theme.accent} />
                    ) : (
                      <Phone size={17} color={theme.accent} />
                    )}
                  </View>
                </Pressable>
              ))}
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}
