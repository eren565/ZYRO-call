import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  Share,
  Text,
  ToastAndroid,
  View,
  useWindowDimensions,
} from 'react-native';
import { Image } from 'expo-image';
import * as Clipboard from 'expo-clipboard';
import { StatusBar } from 'expo-status-bar';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Contact } from 'expo-contacts';
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpRight,
  Ban,
  Bell,
  ChevronDown,
  ChevronRight,
  Clock,
  Copy,
  EllipsisVertical,
  FileText,
  Mail,
  MessageCircle,
  Pencil,
  Phone,
  Share2,
  Star,
  Video,
} from 'lucide-react-native';
import ProfileBackgroundMediaModal from '../components/profile/ProfileBackgroundMediaModal';
import ProfileHeroVideo from '../components/profile/ProfileHeroVideo';
import {
  DefaultHeroScenicBackdrop,
  HeroBottomFadeOverlay,
  ImageCameraBadgeIcon,
  SimCardIcon,
  WhatsAppIcon,
} from '../components/profile/ProfileIcons';
import {
  ProfileNotesModal,
  ProfileOverflowMenuModal,
  ProfileRecentCallsModal,
  ProfileRingtoneModal,
  SimSelectorModal,
} from '../components/profile/ProfileModals';
import { useAppPreferences } from '../context/AppPreferencesContext';
import { DEFAULT_DIALER_SOUND_ID } from '../constants/dialerSounds';
import { resolveAvatarForContactProfile, subscribeAvatarLibrary } from '../utils/avatarLibraryStorage';
import { loadContactRecentCalls } from '../utils/callHistoryHelper';
import {
  buildContactProfileStorageKey,
  CONTACT_RINGTONES,
  getCachedContactProfilePrefs,
  loadContactProfilePrefs,
  updateContactProfilePrefs,
} from '../utils/contactProfileStorage';
import { invalidateContactsCache } from '../utils/contactsHelper';
import {
  getCachedFavoriteState,
  isContactFavorite,
  loadFavoriteState,
  setContactFavoriteStatus,
  subscribeFavorites,
} from '../utils/favoritesStorage';
import { createKeypadSoundController } from '../utils/keypadAudio';
import { safeBack, safeNavigate } from '../utils/navigation';
import {
  getSimStateAsync,
  placeCallWithSimAsync,
  requestCallLogPermissionAsync,
  requestSimPermissionsAsync,
} from '../../modules/zyro-sim-manager';

const CARD_SURFACE = 'rgba(16, 25, 37, 0.92)';
const CARD_BORDER = '#243447';

function showFeedbackToast(title, message) {
  if (Platform.OS === 'android') {
    ToastAndroid.show(message, ToastAndroid.SHORT);
  } else {
    Alert.alert(title, message);
  }
}

/**
 * ZYRO Contact Profile screen with custom per-contact image/video hero background,
 * transparent action header, SIM selector, quick actions, phone shortcuts, recent calls,
 * and bottom contact controls.
 */
export default function ContactProfileScreen() {
  const params = useLocalSearchParams();
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();
  const [isFocused, setIsFocused] = useState(true);
  const { preferences } = useAppPreferences();

  const contactId = typeof params.id === 'string' ? params.id : '';
  const fallbackName =
    typeof params.name === 'string' && params.name.trim()
      ? params.name.trim()
      : 'Contact';
  const fallbackNumber =
    typeof params.number === 'string' ? params.number : '';
  const fallbackImageUri =
    typeof params.imageUri === 'string' && params.imageUri.length > 0
      ? params.imageUri
      : null;

  const storageKey = useMemo(
    () => buildContactProfileStorageKey(contactId, fallbackNumber),
    [contactId, fallbackNumber]
  );

  const [loading, setLoading] = useState(Boolean(contactId));
  const [details, setDetails] = useState(null);
  const [favoriteState, setFavoriteState] = useState(getCachedFavoriteState);
  const [resolvedAvatarSource, setResolvedAvatarSource] = useState(
    fallbackImageUri ? { uri: fallbackImageUri } : null
  );
  const [profilePrefs, setProfilePrefs] = useState(() =>
    getCachedContactProfilePrefs(storageKey)
  );
  const [simState, setSimState] = useState({
    supported: false,
    permissionGranted: false,
    reason: 'checking',
    sims: [],
  });
  const [recentCallsState, setRecentCallsState] = useState({
    source: 'demo',
    permissionGranted: true,
    calls: [],
  });

  // Modals
  const [mediaModalOpen, setMediaModalOpen] = useState(false);
  const [simModalOpen, setSimModalOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [notesModalOpen, setNotesModalOpen] = useState(false);
  const [ringtoneModalOpen, setRingtoneModalOpen] = useState(false);
  const [historyModalOpen, setHistoryModalOpen] = useState(false);

  const mountedRef = useRef(true);
  const ringtoneControllerRef = useRef(null);

  useEffect(() => {
    const controller = createKeypadSoundController();
    ringtoneControllerRef.current = controller;
    controller.preload(
      preferences.dialerSoundStyle || DEFAULT_DIALER_SOUND_ID
    );
    return () => {
      controller.dispose();
      ringtoneControllerRef.current = null;
    };
  }, [preferences.dialerSoundStyle]);

  const loadAllProfileData = useCallback(
    async (isActive = () => true) => {
      const [favState, storedPrefs, simRes] = await Promise.all([
        loadFavoriteState(),
        loadContactProfilePrefs(storageKey),
        getSimStateAsync(),
      ]);
      if (!isActive()) return;

      setFavoriteState(favState);
      setProfilePrefs(storedPrefs);
      setSimState(simRes);

      let loadedDetails = null;
      if (!contactId) {
        const resolved = await resolveAvatarForContactProfile(
          '',
          fallbackImageUri
        );
        if (!isActive()) return;
        setResolvedAvatarSource(
          resolved.uri ? { uri: resolved.uri } : resolved.source
        );
        setLoading(false);
      } else {
        try {
          const contact = new Contact(contactId);
          loadedDetails = await contact.getDetails([
            'fullName',
            'givenName',
            'familyName',
            'phones',
            'emails',
            'note',
            'thumbnail',
            'image',
            'isFavourite',
          ]);
          if (!isActive()) return;
          setDetails(loadedDetails);
          const realUri =
            loadedDetails?.image ||
            loadedDetails?.thumbnail ||
            fallbackImageUri;
          const resolved = await resolveAvatarForContactProfile(
            contactId,
            realUri
          );
          if (!isActive()) return;
          setResolvedAvatarSource(
            resolved.uri ? { uri: resolved.uri } : resolved.source
          );
        } catch {
          if (!isActive()) return;
          setDetails(null);
          const resolved = await resolveAvatarForContactProfile(
            contactId,
            fallbackImageUri
          );
          if (!isActive()) return;
          setResolvedAvatarSource(
            resolved.uri ? { uri: resolved.uri } : resolved.source
          );
        } finally {
          if (isActive()) setLoading(false);
        }
      }

      const activePhones =
        Array.isArray(loadedDetails?.phones) && loadedDetails.phones.length > 0
          ? loadedDetails.phones.filter((p) => p?.number)
          : fallbackNumber
            ? [{ id: 'fallback', label: 'mobile', number: fallbackNumber }]
            : [];

      const callsRes = await loadContactRecentCalls(contactId, activePhones);
      if (isActive()) {
        setRecentCallsState(callsRes);
      }
    },
    [contactId, fallbackImageUri, fallbackNumber, storageKey]
  );

  useFocusEffect(
    useCallback(() => {
      let active = true;
      mountedRef.current = true;
      setIsFocused(true);
      const checkActive = () => active && mountedRef.current;

      loadAllProfileData(checkActive);
      const unsubFavs = subscribeFavorites((nextState) => {
        if (checkActive()) setFavoriteState(nextState);
      });
      const unsubAvatars = subscribeAvatarLibrary(() => {
        loadAllProfileData(checkActive);
      });

      return () => {
        active = false;
        mountedRef.current = false;
        setIsFocused(false);
        unsubFavs();
        unsubAvatars();
      };
    }, [loadAllProfileData])
  );

  const displayName =
    details?.fullName?.trim() ||
    [details?.givenName, details?.familyName].filter(Boolean).join(' ').trim() ||
    fallbackName;

  const displayImage = details?.image || details?.thumbnail || fallbackImageUri;
  const effectiveAvatarSource = displayImage
    ? { uri: displayImage }
    : resolvedAvatarSource;

  const phones = useMemo(() => {
    if (Array.isArray(details?.phones) && details.phones.length > 0) {
      return details.phones.filter((p) => p?.number);
    }
    return fallbackNumber
      ? [{ id: 'fallback', label: 'mobile', number: fallbackNumber }]
      : [];
  }, [details?.phones, fallbackNumber]);

  const primaryNumber = phones[0]?.number || '';

  const emails = useMemo(
    () =>
      Array.isArray(details?.emails)
        ? details.emails.filter((e) => e?.address)
        : [],
    [details?.emails]
  );

  const sims = simState.sims || [];
  const selectedSim = useMemo(() => {
    if (sims.length === 0) return null;
    if (profilePrefs.preferredSimSubscriptionId !== null) {
      const matched = sims.find(
        (s) => s.subscriptionId === profilePrefs.preferredSimSubscriptionId
      );
      if (matched) return matched;
    }
    return sims[0];
  }, [sims, profilePrefs.preferredSimSubscriptionId]);

  const simSelectorLabel = selectedSim
    ? `SIM ${selectedSim.slotNumber}${
        selectedSim.slotNumber === 1 || selectedSim.subscriptionId === sims[0]?.subscriptionId
          ? ' (Primary)'
          : ` · ${selectedSim.displayName}`
      }`
    : 'SIM 1 (Primary)';

  const simShortLabel = selectedSim ? `SIM ${selectedSim.slotNumber}` : 'SIM 1';

  const isFav = contactId
    ? isContactFavorite(contactId, details?.isFavourite, favoriteState)
    : false;
  const initial = (displayName.charAt(0) || '?').toUpperCase();

  const dialPhoneNumber = useCallback(
    async (rawNumber) => {
      const clean = String(rawNumber || primaryNumber).replace(/[^\d+*#]/g, '');
      if (!clean) {
        Alert.alert('No Phone Number', 'This contact has no valid phone number.');
        return;
      }

      if (selectedSim && typeof selectedSim.subscriptionId === 'number') {
        const res = await placeCallWithSimAsync(clean, selectedSim.subscriptionId);
        if (res.initiated) return;

        if (res.reason === 'call-permission-denied') {
          const perm = await requestSimPermissionsAsync();
          const refreshed = await getSimStateAsync();
          setSimState(refreshed);
          if (perm?.granted) {
            const retry = await placeCallWithSimAsync(
              clean,
              selectedSim.subscriptionId
            );
            if (retry.initiated) return;
          }
        }
      }

      Linking.openURL(`tel:${clean}`).catch(() => {
        Alert.alert(
          'Cannot Open Dialer',
          'Unable to hand off this number to the Android phone app.'
        );
      });
    },
    [primaryNumber, selectedSim]
  );

  const handleMessageNumber = useCallback(
    async (rawNumber) => {
      const clean = String(rawNumber || primaryNumber).replace(/[^\d+*#]/g, '');
      if (!clean) {
        Alert.alert('No Phone Number', 'This contact has no valid phone number.');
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
            'No SMS app is available to message this contact.'
          );
        }
      }
    },
    [primaryNumber]
  );

  const handleVideoCall = useCallback(async () => {
    const clean = primaryNumber.replace(/[^\d+]/g, '');
    if (!clean) {
      Alert.alert('No Phone Number', 'This contact has no number for video calling.');
      return;
    }

    const candidates = [
      `whatsapp://call?phone=${clean.replace(/\+/g, '')}`,
      `https://meet.google.com/`,
    ];
    for (const url of candidates) {
      try {
        const supported = await Linking.canOpenURL(url);
        if (supported && url.startsWith('whatsapp://')) {
          await Linking.openURL(url);
          return;
        }
      } catch {
        // Try next option
      }
    }

    Alert.alert(
      'Video Call',
      'Direct carrier video calling requires native Android Telecom integration. Opening standard dialer or WhatsApp if available.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Voice Call', onPress: () => dialPhoneNumber(primaryNumber) },
      ]
    );
  }, [primaryNumber, dialPhoneNumber]);

  const handleMail = useCallback(async () => {
    const firstEmail = emails[0]?.address;
    if (!firstEmail) {
      Alert.alert(
        'No Email Saved',
        `${displayName} does not have an email address saved in contacts.`
      );
      return;
    }
    try {
      await Linking.openURL(`mailto:${firstEmail}`);
    } catch {
      Alert.alert('Email Unavailable', 'No email app is configured on this device.');
    }
  }, [emails, displayName]);

  const handleCopyNumber = useCallback(
    async (rawNumber) => {
      const target = String(rawNumber || primaryNumber).trim();
      if (!target) return;
      await Clipboard.setStringAsync(target);
      showFeedbackToast('Copied', `Copied ${target}`);
    },
    [primaryNumber]
  );

  const handleEditContact = useCallback(async () => {
    if (!contactId) {
      showFeedbackToast(
        'Unsaved Number',
        'Save this number to Contacts first to edit details.'
      );
      return;
    }
    try {
      const updated = await new Contact(contactId).editWithForm();
      if (updated) {
        invalidateContactsCache();
        loadAllProfileData(() => mountedRef.current);
      }
    } catch {
      Alert.alert(
        'Editor Unavailable',
        'Unable to open the native contact editor for this contact.'
      );
    }
  }, [contactId, loadAllProfileData]);

  const handleToggleFavorite = useCallback(() => {
    if (!contactId) {
      showFeedbackToast(
        'Unsaved Number',
        'Save this contact first to pin as a Favourite.'
      );
      return;
    }
    setContactFavoriteStatus(contactId, !isFav);
  }, [contactId, isFav]);

  const handleShareContact = useCallback(async () => {
    const summaryLines = [
      displayName,
      ...phones.map((p) => p.number),
      ...emails.map((e) => e.address),
    ].filter(Boolean);
    try {
      await Share.share({
        title: displayName,
        message: summaryLines.join('\n'),
      });
    } catch {
      // User cancelled share sheet
    }
  }, [displayName, phones, emails]);

  const handleWhatsApp = useCallback(async () => {
    const digitsOnly = primaryNumber.replace(/\D/g, '');
    if (!digitsOnly) {
      Alert.alert('No Phone Number', 'This contact has no valid WhatsApp number.');
      return;
    }
    const appUrl = `whatsapp://send?phone=${digitsOnly}`;
    const webUrl = `https://wa.me/${digitsOnly}`;
    try {
      const supported = await Linking.canOpenURL(appUrl);
      await Linking.openURL(supported ? appUrl : webUrl);
    } catch {
      Alert.alert('WhatsApp Unavailable', 'WhatsApp could not be opened on this device.');
    }
  }, [primaryNumber]);

  const handleToggleBlock = useCallback(() => {
    const nextBlocked = !profilePrefs.blocked;
    Alert.alert(
      nextBlocked ? `Block ${displayName}?` : `Unblock ${displayName}?`,
      nextBlocked
        ? 'Blocked status will be saved in ZYRO. System-wide Android call screening requires Default Caller ID / Screening role.'
        : 'This contact will no longer be marked blocked in ZYRO.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: nextBlocked ? 'Block' : 'Unblock',
          style: nextBlocked ? 'destructive' : 'default',
          onPress: async () => {
            const updated = await updateContactProfilePrefs(storageKey, {
              blocked: nextBlocked,
            });
            setProfilePrefs(updated);
            showFeedbackToast(
              'Updated',
              nextBlocked ? `${displayName} blocked` : `${displayName} unblocked`
            );
          },
        },
      ]
    );
  }, [profilePrefs.blocked, displayName, storageKey]);

  const handleApplyBackground = useCallback(
    async (media) => {
      const updated = await updateContactProfilePrefs(storageKey, {
        background: media,
      });
      setProfilePrefs(updated);
      showFeedbackToast('Background Applied', 'Contact background updated.');
    },
    [storageKey]
  );

  const handleRemoveBackground = useCallback(async () => {
    const updated = await updateContactProfilePrefs(storageKey, {
      background: null,
    });
    setProfilePrefs(updated);
    showFeedbackToast('Background Removed', 'Restored default background.');
  }, [storageKey]);

  const handleSelectSim = useCallback(
    async (sim) => {
      const updated = await updateContactProfilePrefs(storageKey, {
        preferredSimSubscriptionId: sim.subscriptionId,
      });
      setProfilePrefs(updated);
    },
    [storageKey]
  );

  const handleRequestSimPerm = useCallback(async () => {
    await requestSimPermissionsAsync();
    const res = await getSimStateAsync();
    setSimState(res);
  }, []);

  const handleRequestCallLogPerm = useCallback(async () => {
    const res = await requestCallLogPermissionAsync();
    if (res?.granted) {
      const callsRes = await loadContactRecentCalls(contactId, phones);
      setRecentCallsState(callsRes);
    }
  }, [contactId, phones]);

  const handleSaveNote = useCallback(
    async (nextNote) => {
      const updated = await updateContactProfilePrefs(storageKey, {
        note: nextNote,
      });
      setProfilePrefs(updated);
      showFeedbackToast('Saved', 'Contact note updated.');
    },
    [storageKey]
  );

  const handleSelectRingtone = useCallback(
    async (tone) => {
      const updated = await updateContactProfilePrefs(storageKey, {
        ringtoneId: tone.id,
      });
      setProfilePrefs(updated);
      if (tone.id !== 'silent') {
        ringtoneControllerRef.current?.playStyle(
          preferences.dialerSoundStyle || DEFAULT_DIALER_SOUND_ID
        );
      }
      showFeedbackToast('Ringtone Saved', `${tone.label} assigned`);
    },
    [storageKey, preferences.dialerSoundStyle]
  );

  const handleHeroMediaError = useCallback(async () => {
    const updated = await updateContactProfilePrefs(storageKey, {
      background: null,
    });
    setProfilePrefs(updated);
    showFeedbackToast(
      'Background Reset',
      'Saved background media file was unavailable.'
    );
  }, [storageKey]);

  const activeBackground = profilePrefs.background;
  const heroHeight = Math.max(
    305,
    Math.min(350, Math.round(screenWidth * 0.78))
  ) + insets.top;
  const visibleCalls = recentCallsState.calls.slice(0, 3);
  const activeRingtoneLabel =
    CONTACT_RINGTONES.find((r) => r.id === profilePrefs.ringtoneId)?.label ||
    'Ringtone';

  return (
    <SafeAreaView
      edges={['bottom']}
      style={{ flex: 1, backgroundColor: '#091018' }}
    >
      {isFocused ? (
        <StatusBar style="light" translucent backgroundColor="transparent" />
      ) : null}

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 28 }}
        showsVerticalScrollIndicator={false}
      >
        {/* HERO BACKGROUND AREA */}
        <View
          style={{
            minHeight: heroHeight,
            width: '100%',
            backgroundColor: '#091018',
            overflow: 'hidden',
          }}
        >
          {/* Background Layer: Custom Video / Custom Image / Default Scenic Backdrop */}
          <View
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              height: heroHeight,
            }}
            pointerEvents="none"
          >
            {activeBackground?.uri ? (
              activeBackground.type === 'video' ? (
                <ProfileHeroVideo
                  key={activeBackground.uri}
                  uri={activeBackground.uri}
                  isFocused={isFocused && !mediaModalOpen}
                  onMediaError={handleHeroMediaError}
                />
              ) : (
                <Image
                  source={{ uri: activeBackground.uri }}
                  contentFit="cover"
                  cachePolicy="memory-disk"
                  style={{ width: '100%', height: '100%' }}
                  onError={handleHeroMediaError}
                />
              )
            ) : (
              <DefaultHeroScenicBackdrop />
            )}

            <HeroBottomFadeOverlay />
          </View>

          {/* COMPLETELY TRANSPARENT HEADER OVERLAID ON HERO MEDIA */}
          <View
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              paddingTop: insets.top + 8,
              paddingHorizontal: 14,
              zIndex: 20,
              backgroundColor: 'transparent',
            }}
            className="flex-row items-center justify-between"
          >
            <Pressable
              onPress={() => safeBack()}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Go back"
              className="h-10 w-10 items-center justify-center rounded-full active:opacity-70"
            >
              <ArrowLeft size={23} color="#FFFFFF" />
            </Pressable>

            <View className="flex-row items-center gap-4 pr-1">
              <Pressable
                onPress={handleEditContact}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Edit contact"
                className="h-9 w-9 items-center justify-center rounded-full active:opacity-70"
              >
                <Pencil size={20} color="#FFFFFF" />
              </Pressable>

              <Pressable
                onPress={handleToggleFavorite}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Toggle favourite"
                className="h-9 w-9 items-center justify-center rounded-full active:opacity-70"
              >
                <Star
                  size={21}
                  color={isFav ? '#F59E0B' : '#FFFFFF'}
                  fill={isFav ? '#F59E0B' : 'none'}
                />
              </Pressable>

              <Pressable
                onPress={handleShareContact}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Share contact"
                className="h-9 w-9 items-center justify-center rounded-full active:opacity-70"
              >
                <Share2 size={20} color="#FFFFFF" />
              </Pressable>

              <Pressable
                onPress={() => setMenuOpen(true)}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="More options"
                className="h-9 w-9 items-center justify-center rounded-full active:opacity-70"
              >
                <EllipsisVertical size={21} color="#FFFFFF" />
              </Pressable>
            </View>
          </View>

          {/* MANDATORY UPPER-RIGHT IMAGE + CAMERA ICON */}
          <Pressable
            onPress={() => setMediaModalOpen(true)}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Change profile background"
            style={{
              position: 'absolute',
              top: insets.top + 56,
              right: 16,
              zIndex: 18,
              width: 40,
              height: 38,
              borderRadius: 11,
              backgroundColor: 'rgba(13, 21, 32, 0.72)',
              borderWidth: 1,
              borderColor: 'rgba(148, 163, 184, 0.35)',
              alignItems: 'center',
              justifyContent: 'center',
            }}
            className="active:opacity-80"
          >
            <ImageCameraBadgeIcon size={21} color="#E2F1FF" accent="#38BDF8" />
          </Pressable>

          {/* CENTERED AVATAR + NAME + PHONE + SIM SELECTOR */}
          <View
            style={{
              paddingTop: insets.top + 64,
              paddingBottom: 14,
              paddingHorizontal: 20,
              alignItems: 'center',
            }}
          >
            <View
              style={{
                width: 128,
                height: 128,
                borderRadius: 64,
                borderWidth: 2.5,
                borderColor: '#22D3EE',
                backgroundColor: '#0F1A28',
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden',
                shadowColor: '#22D3EE',
                shadowOffset: { width: 0, height: 0 },
                shadowOpacity: 0.45,
                shadowRadius: 12,
                elevation: 10,
              }}
            >
              {effectiveAvatarSource ? (
                <Image
                  source={effectiveAvatarSource}
                  cachePolicy="memory-disk"
                  contentFit="cover"
                  style={{ width: '100%', height: '100%' }}
                />
              ) : (
                <Text className="text-4xl font-bold text-cyan-300">
                  {initial}
                </Text>
              )}
            </View>

            <Text
              numberOfLines={1}
              style={{
                marginTop: 12,
                fontSize: 25,
                fontWeight: '700',
                color: '#FFFFFF',
                textAlign: 'center',
              }}
            >
              {displayName}
            </Text>

            {primaryNumber ? (
              <Text
                numberOfLines={1}
                style={{
                  marginTop: 3,
                  fontSize: 14,
                  fontWeight: '500',
                  color: '#E2E8F0',
                  letterSpacing: 0.2,
                }}
              >
                {primaryNumber}
              </Text>
            ) : null}

            {profilePrefs.blocked ? (
              <View className="mt-1.5 rounded-full border border-red-500/40 bg-red-500/15 px-3 py-0.5">
                <Text className="text-[11px] font-bold text-red-400">
                  Blocked Contact
                </Text>
              </View>
            ) : null}

            {/* COMPACT SIM SELECTOR PILL */}
            <Pressable
              onPress={() => setSimModalOpen(true)}
              accessibilityRole="button"
              accessibilityLabel={`Select SIM, current ${simSelectorLabel}`}
              style={{
                marginTop: 11,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
                borderRadius: 999,
                paddingHorizontal: 14,
                paddingVertical: 7,
                backgroundColor: 'rgba(15, 24, 36, 0.88)',
                borderWidth: 1,
                borderColor: '#2A3B4F',
              }}
              className="active:opacity-80"
            >
              <SimCardIcon size={14} color="#93C5FD" />
              <Text className="text-xs font-semibold text-slate-100">
                {simSelectorLabel}
              </Text>
              <ChevronDown size={14} color="#CBD5E1" />
            </Pressable>
          </View>
        </View>

        {/* BODY CONTENT */}
        <View style={{ paddingHorizontal: 14, gap: 13 }}>
          {/* 4 QUICK ACTION BUTTONS */}
          <View style={{ flexDirection: 'row', gap: 9 }}>
            <Pressable
              onPress={() => dialPhoneNumber(primaryNumber)}
              accessibilityRole="button"
              accessibilityLabel="Call"
              style={{
                flex: 1,
                height: 68,
                borderRadius: 15,
                backgroundColor: '#15803D',
                borderWidth: 1,
                borderColor: '#22C55E',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 5,
              }}
              className="active:opacity-85"
            >
              <Phone size={20} color="#FFFFFF" />
              <Text className="text-xs font-semibold text-white">Call</Text>
            </Pressable>

            <Pressable
              onPress={handleVideoCall}
              accessibilityRole="button"
              accessibilityLabel="Video"
              style={{
                flex: 1,
                height: 68,
                borderRadius: 15,
                backgroundColor: CARD_SURFACE,
                borderWidth: 1,
                borderColor: CARD_BORDER,
                alignItems: 'center',
                justifyContent: 'center',
                gap: 5,
              }}
              className="active:opacity-80"
            >
              <Video size={20} color="#38BDF8" />
              <Text className="text-xs font-semibold text-slate-100">
                Video
              </Text>
            </Pressable>

            <Pressable
              onPress={() => handleMessageNumber(primaryNumber)}
              accessibilityRole="button"
              accessibilityLabel="Message"
              style={{
                flex: 1,
                height: 68,
                borderRadius: 15,
                backgroundColor: CARD_SURFACE,
                borderWidth: 1,
                borderColor: CARD_BORDER,
                alignItems: 'center',
                justifyContent: 'center',
                gap: 5,
              }}
              className="active:opacity-80"
            >
              <MessageCircle size={20} color="#22D3EE" />
              <Text className="text-xs font-semibold text-slate-100">
                Message
              </Text>
            </Pressable>

            <Pressable
              onPress={handleMail}
              accessibilityRole="button"
              accessibilityLabel="Mail"
              style={{
                flex: 1,
                height: 68,
                borderRadius: 15,
                backgroundColor: CARD_SURFACE,
                borderWidth: 1,
                borderColor: CARD_BORDER,
                alignItems: 'center',
                justifyContent: 'center',
                gap: 5,
              }}
              className="active:opacity-80"
            >
              <Mail size={20} color="#38BDF8" />
              <Text className="text-xs font-semibold text-slate-100">Mail</Text>
            </Pressable>
          </View>

          {loading ? (
            <View className="py-6">
              <ActivityIndicator color="#22D3EE" />
            </View>
          ) : null}

          {/* PHONE NUMBER CARD */}
          <View
            style={{
              backgroundColor: CARD_SURFACE,
              borderWidth: 1,
              borderColor: CARD_BORDER,
              borderRadius: 18,
              paddingHorizontal: 14,
              paddingVertical: 12,
            }}
          >
            {phones.length === 0 ? (
              <Text className="py-2 text-xs text-slate-400">
                No phone numbers saved for this contact.
              </Text>
            ) : (
              phones.map((item, idx) => (
                <View key={item.id || `${item.number}_${idx}`}>
                  {idx > 0 ? (
                    <View
                      style={{
                        height: 1,
                        backgroundColor: '#1E2D3F',
                        marginVertical: 10,
                      }}
                    />
                  ) : null}

                  <View className="flex-row items-center justify-between gap-2">
                    <Pressable
                      onPress={() =>
                        safeNavigate({
                          pathname: '/dialer',
                          params: { number: item.number },
                        })
                      }
                      className="flex-1 flex-row items-center gap-3 pr-2"
                    >
                      <Phone size={18} color="#CBD5E1" />
                      <View className="flex-1">
                        <Text
                          numberOfLines={1}
                          className="text-[15px] font-bold text-white"
                        >
                          {item.number}
                        </Text>
                        <Text
                          numberOfLines={1}
                          className="mt-0.5 text-xs capitalize text-slate-400"
                        >
                          {item.label || 'Mobile'}  ·  {simShortLabel}
                        </Text>
                      </View>
                    </Pressable>

                    <View className="flex-row items-center gap-2">
                      <Pressable
                        onPress={() => dialPhoneNumber(item.number)}
                        accessibilityRole="button"
                        accessibilityLabel={`Call ${item.number}`}
                        style={{
                          width: 36,
                          height: 36,
                          borderRadius: 18,
                          backgroundColor: '#16A34A',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                        className="active:opacity-80"
                      >
                        <Phone size={16} color="#FFFFFF" />
                      </Pressable>

                      <Pressable
                        onPress={() => handleMessageNumber(item.number)}
                        accessibilityRole="button"
                        accessibilityLabel={`Message ${item.number}`}
                        style={{
                          width: 36,
                          height: 36,
                          borderRadius: 18,
                          backgroundColor: 'rgba(14, 165, 233, 0.14)',
                          borderWidth: 1,
                          borderColor: '#234B69',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                        className="active:opacity-80"
                      >
                        <MessageCircle size={16} color="#38BDF8" />
                      </Pressable>

                      <Pressable
                        onPress={() => handleCopyNumber(item.number)}
                        accessibilityRole="button"
                        accessibilityLabel={`Copy ${item.number}`}
                        style={{
                          width: 36,
                          height: 36,
                          borderRadius: 18,
                          backgroundColor: 'rgba(28, 43, 62, 0.72)',
                          borderWidth: 1,
                          borderColor: '#2B4058',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                        className="active:opacity-80"
                      >
                        <Copy size={15} color="#7DD3FC" />
                      </Pressable>
                    </View>
                  </View>
                </View>
              ))
            )}
          </View>

          {/* RECENT CALLS CARD */}
          <View
            style={{
              backgroundColor: CARD_SURFACE,
              borderWidth: 1,
              borderColor: CARD_BORDER,
              borderRadius: 18,
              padding: 13,
            }}
          >
            <View className="mb-2.5 flex-row items-center justify-between">
              <View className="flex-row items-center gap-2">
                <Clock size={16} color="#E2E8F0" />
                <Text className="text-[14.5px] font-bold text-white">
                  Recent Calls
                </Text>
              </View>

              <Pressable
                onPress={() => {
                  if (recentCallsState.calls.length > 0) {
                    setHistoryModalOpen(true);
                  } else if (recentCallsState.source === 'permission-needed') {
                    handleRequestCallLogPerm();
                  }
                }}
                hitSlop={8}
                className="flex-row items-center gap-0.5 active:opacity-75"
              >
                <Text className="text-xs font-semibold text-slate-200">
                  View All
                </Text>
                <ChevronRight size={14} color="#E2E8F0" />
              </Pressable>
            </View>

            {recentCallsState.source === 'permission-needed' ? (
              <View className="items-center rounded-xl border border-[#1E2D3F] bg-[#0D1520] px-3 py-4">
                <Text className="text-center text-xs text-slate-300">
                  Allow Call Log access to view real Android call history with{' '}
                  {displayName}.
                </Text>
                <Pressable
                  onPress={handleRequestCallLogPerm}
                  className="mt-2.5 rounded-full border border-cyan-400/40 bg-cyan-500/15 px-4 py-1.5"
                >
                  <Text className="text-xs font-bold text-cyan-300">
                    Allow Call Log Access
                  </Text>
                </Pressable>
              </View>
            ) : visibleCalls.length === 0 ? (
              <View className="rounded-xl border border-[#1E2D3F] bg-[#0D1520] px-3 py-3.5">
                <Text className="text-center text-xs text-slate-400">
                  No recent call records for this contact.
                </Text>
              </View>
            ) : (
              <View style={{ gap: 7 }}>
                {visibleCalls.map((item) => {
                  const isMissed = item.type === 'missed';
                  const isOutgoing = item.type === 'outgoing';
                  const isCancelled = item.type === 'cancelled';
                  const typeTitle = isMissed
                    ? 'Missed Call'
                    : isOutgoing
                      ? 'Outgoing Call'
                      : isCancelled
                        ? 'Cancelled Call'
                        : 'Incoming Call';

                  return (
                    <View
                      key={item.id}
                      style={{
                        backgroundColor: 'rgba(12, 20, 30, 0.9)',
                        borderWidth: 1,
                        borderColor: '#1E2D3F',
                        borderRadius: 12,
                        paddingHorizontal: 11,
                        paddingVertical: 9,
                      }}
                      className="flex-row items-center justify-between"
                    >
                      <View className="flex-1 flex-row items-center gap-3 pr-2">
                        {isOutgoing ? (
                          <ArrowUpRight size={17} color="#22C55E" />
                        ) : isMissed ? (
                          <ArrowUpRight size={17} color="#EF4444" />
                        ) : (
                          <ArrowDownLeft
                            size={17}
                            color={isCancelled ? '#F59E0B' : '#38BDF8'}
                          />
                        )}
                        <View className="flex-1">
                          <Text className="text-[13.5px] font-semibold text-white">
                            {typeTitle}
                          </Text>
                          <Text
                            numberOfLines={1}
                            className="mt-0.5 text-[11.5px] text-slate-400"
                          >
                            {item.dateTimeLabel}  ·  {item.simLabel}
                          </Text>
                        </View>
                      </View>

                      {item.durationLabel ? (
                        <Text className="text-xs font-medium text-slate-300">
                          {item.durationLabel}
                        </Text>
                      ) : (
                        <Pressable
                          onPress={() => dialPhoneNumber(item.number)}
                          hitSlop={6}
                          accessibilityRole="button"
                          accessibilityLabel="Return call"
                          style={{
                            width: 30,
                            height: 30,
                            borderRadius: 15,
                            backgroundColor: 'rgba(14, 165, 233, 0.14)',
                            borderWidth: 1,
                            borderColor: '#234B69',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                          className="active:opacity-80"
                        >
                          <Phone size={13} color="#38BDF8" />
                        </Pressable>
                      )}
                    </View>
                  );
                })}
              </View>
            )}
          </View>

          {/* 4 BOTTOM CONTACT ACTIONS */}
          <View style={{ flexDirection: 'row', gap: 9 }}>
            <Pressable
              onPress={handleWhatsApp}
              accessibilityRole="button"
              accessibilityLabel="WhatsApp"
              style={{
                flex: 1,
                height: 68,
                borderRadius: 15,
                backgroundColor: CARD_SURFACE,
                borderWidth: 1,
                borderColor: CARD_BORDER,
                alignItems: 'center',
                justifyContent: 'center',
                gap: 5,
              }}
              className="active:opacity-80"
            >
              <WhatsAppIcon size={20} color="#22C55E" />
              <Text className="text-[11.5px] font-semibold text-slate-100">
                WhatsApp
              </Text>
            </Pressable>

            <Pressable
              onPress={handleToggleBlock}
              accessibilityRole="button"
              accessibilityLabel={profilePrefs.blocked ? 'Unblock' : 'Block'}
              style={{
                flex: 1,
                height: 68,
                borderRadius: 15,
                backgroundColor: profilePrefs.blocked
                  ? 'rgba(127, 29, 29, 0.25)'
                  : CARD_SURFACE,
                borderWidth: 1,
                borderColor: profilePrefs.blocked
                  ? 'rgba(239, 68, 68, 0.5)'
                  : CARD_BORDER,
                alignItems: 'center',
                justifyContent: 'center',
                gap: 5,
              }}
              className="active:opacity-80"
            >
              <Ban size={20} color="#EF4444" />
              <Text className="text-[11.5px] font-semibold text-slate-100">
                {profilePrefs.blocked ? 'Unblock' : 'Block'}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setNotesModalOpen(true)}
              accessibilityRole="button"
              accessibilityLabel="Notes"
              style={{
                flex: 1,
                height: 68,
                borderRadius: 15,
                backgroundColor: CARD_SURFACE,
                borderWidth: 1,
                borderColor:
                  profilePrefs.note || details?.note ? '#38BDF8' : CARD_BORDER,
                alignItems: 'center',
                justifyContent: 'center',
                gap: 5,
              }}
              className="active:opacity-80"
            >
              <FileText size={20} color="#38BDF8" />
              <Text className="text-[11.5px] font-semibold text-slate-100">
                Notes
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setRingtoneModalOpen(true)}
              accessibilityRole="button"
              accessibilityLabel={`Ringtone: ${activeRingtoneLabel}`}
              style={{
                flex: 1,
                height: 68,
                borderRadius: 15,
                backgroundColor: CARD_SURFACE,
                borderWidth: 1,
                borderColor:
                  profilePrefs.ringtoneId !== 'default'
                    ? '#38BDF8'
                    : CARD_BORDER,
                alignItems: 'center',
                justifyContent: 'center',
                gap: 5,
              }}
              className="active:opacity-80"
            >
              <Bell size={20} color="#38BDF8" />
              <Text
                numberOfLines={1}
                className="px-1 text-[11.5px] font-semibold text-slate-100"
              >
                Ringtone
              </Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>

      {/* PROFILE BACKGROUND MEDIA MODAL (Triggered ONLY by upper-right Image+Camera icon) */}
      <ProfileBackgroundMediaModal
        visible={mediaModalOpen}
        contactName={displayName}
        currentBackground={activeBackground}
        onApply={handleApplyBackground}
        onRemove={handleRemoveBackground}
        onClose={() => setMediaModalOpen(false)}
      />

      <SimSelectorModal
        visible={simModalOpen}
        sims={sims}
        selectedSimId={selectedSim?.subscriptionId ?? null}
        simSupportReason={simState.reason}
        onSelectSim={handleSelectSim}
        onRequestSimPermission={handleRequestSimPerm}
        onClose={() => setSimModalOpen(false)}
      />

      <ProfileOverflowMenuModal
        visible={menuOpen}
        isFav={isFav}
        isBlocked={profilePrefs.blocked}
        onCopyPrimary={() => handleCopyNumber(primaryNumber)}
        onEdit={handleEditContact}
        onToggleFav={handleToggleFavorite}
        onOpenBackgroundPicker={() => setMediaModalOpen(true)}
        onToggleBlock={handleToggleBlock}
        onClose={() => setMenuOpen(false)}
      />

      <ProfileNotesModal
        visible={notesModalOpen}
        contactName={displayName}
        nativeNote={details?.note || ''}
        savedNote={profilePrefs.note}
        onSaveNote={handleSaveNote}
        onClose={() => setNotesModalOpen(false)}
      />

      <ProfileRingtoneModal
        visible={ringtoneModalOpen}
        selectedRingtoneId={profilePrefs.ringtoneId}
        onSelectRingtone={handleSelectRingtone}
        onClose={() => setRingtoneModalOpen(false)}
      />

      <ProfileRecentCallsModal
        visible={historyModalOpen}
        contactName={displayName}
        calls={recentCallsState.calls}
        onCallBack={dialPhoneNumber}
        onClose={() => setHistoryModalOpen(false)}
      />
    </SafeAreaView>
  );
}
