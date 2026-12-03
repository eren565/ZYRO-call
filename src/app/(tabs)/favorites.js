import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Linking,
  Platform,
  Pressable,
  Text,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { Phone, Star, Users } from 'lucide-react-native';
import AppHeader from '../../components/header/AppHeader';
import { CARD_METRICS, FAB_METRICS } from '../../constants/layout';
import { useAppPreferences } from '../../context/AppPreferencesContext';
import {
  fetchDeviceContacts,
  getCachedDeviceContactsSnapshot,
  subscribeContactsCache,
} from '../../utils/contactsHelper';
import {
  getCachedFavoriteState,
  loadFavoriteState,
  resolveFavoriteContacts,
  setContactFavoriteStatus,
  subscribeFavorites,
} from '../../utils/favoritesStorage';
import { launchZyroCall } from '../../utils/callLauncher';
import { safeNavigate, safePush } from '../../utils/navigation';
import { isNativeCallLogAvailable } from '../../../modules/zyro-sim-manager';

const FavoriteRowSeparator = () => (
  <View style={{ height: CARD_METRICS.gap }} />
);

const FavoriteTabRow = React.memo(
  function FavoriteTabRow({
    fav,
    theme,
    onPressDialer,
    onRemoveFavorite,
    onDirectCall,
  }) {
    const primaryNumber = fav.phones[0]?.number || '';
    const avatarSource = fav.imageUri
      ? { uri: fav.imageUri }
      : fav.assignedAvatarSource || null;

    return (
      <Pressable
        onPress={() => onPressDialer(primaryNumber)}
        style={({ pressed }) => ({
          minHeight: CARD_METRICS.minHeight,
          paddingHorizontal: CARD_METRICS.paddingHorizontal,
          paddingVertical: CARD_METRICS.paddingVertical,
          backgroundColor: pressed ? theme.pressed : theme.surface,
          borderColor: theme.divider,
        })}
        className="flex-row items-center justify-between rounded-2xl border"
      >
        <View className="flex-1 flex-row items-center gap-3.5 pr-2">
          {avatarSource ? (
            <Image
              source={avatarSource}
              recyclingKey={String(fav.id)}
              cachePolicy="memory-disk"
              contentFit="cover"
              style={{
                width: CARD_METRICS.avatarSize,
                height: CARD_METRICS.avatarSize,
                borderRadius: CARD_METRICS.avatarSize / 2,
                backgroundColor: theme.accentSoft,
              }}
            />
          ) : (
            <View
              style={{
                width: CARD_METRICS.avatarSize,
                height: CARD_METRICS.avatarSize,
                backgroundColor: theme.accentSoft,
              }}
              className="items-center justify-center rounded-full"
            >
              <Text
                style={{
                  fontSize: CARD_METRICS.avatarFontSize,
                  color: theme.accent,
                }}
                className="font-bold"
              >
                {fav.name.charAt(0).toUpperCase()}
              </Text>
            </View>
          )}

          <View className="flex-1">
            <Text
              numberOfLines={1}
              style={{
                fontSize: CARD_METRICS.titleSize,
                color: theme.textPrimary,
              }}
              className="font-semibold"
            >
              {fav.name}
            </Text>
            <Text
              numberOfLines={1}
              style={{
                fontSize: CARD_METRICS.subtitleSize,
                color: theme.textSecondary,
              }}
              className="mt-0.5"
            >
              {primaryNumber}
            </Text>
          </View>
        </View>

        <View className="flex-row items-center gap-1.5">
          <Pressable
            onPress={() => onRemoveFavorite(fav.id)}
            accessibilityRole="button"
            accessibilityLabel={`Remove ${fav.name} from favorites`}
            className="h-10 w-10 items-center justify-center rounded-full active:opacity-75"
          >
            <Star size={20} color="#F59E0B" fill="#F59E0B" />
          </Pressable>

          <Pressable
            onPress={() => onDirectCall(primaryNumber, fav)}
            accessibilityRole="button"
            accessibilityLabel={`Call ${fav.name}`}
            style={{
              width: CARD_METRICS.callButtonSize,
              height: CARD_METRICS.callButtonSize,
              backgroundColor: theme.accent,
            }}
            className="items-center justify-center rounded-full active:opacity-90"
          >
            <Phone size={CARD_METRICS.callIconSize} color="#FFFFFF" />
          </Pressable>
        </View>
      </Pressable>
    );
  },
  (prev, next) =>
    prev.fav.id === next.fav.id &&
    prev.fav.name === next.fav.name &&
    prev.fav.imageUri === next.fav.imageUri &&
    prev.fav.assignedAvatarId === next.fav.assignedAvatarId &&
    prev.fav.phones[0]?.number === next.fav.phones[0]?.number &&
    prev.theme === next.theme
);

/**
 * Favorites tab backed by persisted ZYRO favorites + real Android device contacts,
 * responsive to active app theme and accent color.
 */
export default function FavoritesScreen() {
  const { theme } = useAppPreferences();
  const initialContactsSnapshot = getCachedDeviceContactsSnapshot();
  const [contacts, setContacts] = useState(initialContactsSnapshot.contacts);
  const [permissionStatus, setPermissionStatus] = useState(
    initialContactsSnapshot.status
  );
  const [contactsHydrated, setContactsHydrated] = useState(
    Boolean(initialContactsSnapshot.hydrated)
  );
  const [favoriteState, setFavoriteState] = useState(getCachedFavoriteState);
  const [searchQuery, setSearchQuery] = useState('');

  const loadData = useCallback(async (requestIfNeeded = false) => {
    try {
      const [contactsResult, favState] = await Promise.all([
        fetchDeviceContacts(requestIfNeeded),
        loadFavoriteState(),
      ]);
      setPermissionStatus((prev) =>
        prev === contactsResult.status ? prev : contactsResult.status
      );
      setContacts((prev) =>
        prev === contactsResult.contacts ? prev : contactsResult.contacts
      );
      setFavoriteState((prev) => (prev === favState ? prev : favState));
      setContactsHydrated(true);
    } catch {
      setPermissionStatus('denied');
      setContactsHydrated(true);
    }
  }, []);

  useEffect(() => {
    const unsubscribeFavorites = subscribeFavorites((nextState) => {
      setFavoriteState((prev) => (prev === nextState ? prev : nextState));
    });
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
    return () => {
      unsubscribeFavorites();
      unsubscribeContacts();
    };
  }, []);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      Promise.all([fetchDeviceContacts(false), loadFavoriteState()])
        .then(([contactsResult, favState]) => {
          if (!active) return;
          setPermissionStatus((prev) =>
            prev === contactsResult.status ? prev : contactsResult.status
          );
          setContacts((prev) =>
            prev === contactsResult.contacts ? prev : contactsResult.contacts
          );
          setFavoriteState((prev) => (prev === favState ? prev : favState));
          setContactsHydrated(true);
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

  const favoriteContacts = useMemo(
    () => resolveFavoriteContacts(contacts, favoriteState),
    [contacts, favoriteState]
  );

  const filteredFavorites = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    if (!normalizedQuery) return favoriteContacts;
    return favoriteContacts.filter((fav) => {
      const nameMatch = fav.name.toLowerCase().includes(normalizedQuery);
      if (nameMatch) return true;
      return fav.phones.some((p) =>
        p.number.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [favoriteContacts, searchQuery]);

  const handlePressDialer = useCallback((primaryNumber) => {
    safePush({
      pathname: '/dialer',
      params: { number: primaryNumber },
    });
  }, []);

  const handleRemoveFavorite = useCallback((favId) => {
    setContactFavoriteStatus(favId, false);
  }, []);

  const handleDirectCall = useCallback((primaryNumber, favContact = null) => {
    const clean = (primaryNumber || '').replace(/[^\d+*#]/g, '');
    if (!clean) return;
    launchZyroCall({
      number: primaryNumber,
      contactId: favContact?.id || '',
      name: favContact?.name || '',
      imageUri: favContact?.imageUri || '',
      demoMode: !isNativeCallLogAvailable(),
      mode: 'outgoing',
    });
  }, []);

  const handleBrowseContacts = useCallback(() => {
    safeNavigate('/(tabs)/contacts');
  }, []);

  const keyExtractor = useCallback((item) => item.id, []);

  const renderFavoriteItem = useCallback(
    ({ item }) => (
      <FavoriteTabRow
        fav={item}
        theme={theme}
        onPressDialer={handlePressDialer}
        onRemoveFavorite={handleRemoveFavorite}
        onDirectCall={handleDirectCall}
      />
    ),
    [theme, handlePressDialer, handleRemoveFavorite, handleDirectCall]
  );

  const renderEmptyComponent = useCallback(
    () => (
      <View className="items-center px-6 py-16">
        <View
          style={{ backgroundColor: theme.accentSoft }}
          className="mb-4 h-16 w-16 items-center justify-center rounded-2xl"
        >
          <Star size={28} color={theme.accent} />
        </View>
        <Text
          style={{ color: theme.textPrimary }}
          className="text-center text-base font-semibold"
        >
          {!contactsHydrated && favoriteContacts.length === 0
            ? 'Loading favorites...'
            : favoriteContacts.length === 0
              ? 'No favorite contacts yet'
              : 'No matching favorites found'}
        </Text>
        <Text
          style={{ color: theme.textSecondary }}
          className="mt-1.5 text-center text-sm"
        >
          {!contactsHydrated && favoriteContacts.length === 0
            ? 'Syncing saved favorites and device contacts.'
            : favoriteContacts.length === 0
              ? 'Star any contact in the Contacts tab to pin them here and in the ZYRO Dialer.'
              : 'Try another name or phone number.'}
        </Text>
        {contactsHydrated && favoriteContacts.length === 0 ? (
          <Pressable
            onPress={handleBrowseContacts}
            style={{ backgroundColor: theme.accent }}
            className="mt-5 rounded-full px-5 py-2.5 active:opacity-90"
          >
            <Text className="text-sm font-bold text-white">
              Browse Contacts
            </Text>
          </Pressable>
        ) : null}
      </View>
    ),
    [
      theme.accentSoft,
      theme.accent,
      theme.textPrimary,
      theme.textSecondary,
      contactsHydrated,
      favoriteContacts.length,
      handleBrowseContacts,
    ]
  );

  const scrollBottomSpace =
    FAB_METRICS.size + FAB_METRICS.marginBottomAboveTabs + 24;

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
            Allow ZYRO to display your favorite contacts for instant calling.
          </Text>
          <Pressable
            onPress={() => loadData(true)}
            style={{ backgroundColor: theme.accent }}
            className="mt-6 min-h-[50px] items-center justify-center rounded-2xl px-7 py-3.5 active:opacity-90"
          >
            <Text className="text-[15px] font-bold text-white">
              Allow Contacts Access
            </Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={filteredFavorites}
          keyExtractor={keyExtractor}
          renderItem={renderFavoriteItem}
          ItemSeparatorComponent={FavoriteRowSeparator}
          ListEmptyComponent={renderEmptyComponent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          initialNumToRender={12}
          maxToRenderPerBatch={10}
          windowSize={7}
          removeClippedSubviews={Platform.OS === 'android'}
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingTop: 14,
            paddingBottom: scrollBottomSpace,
          }}
        />
      )}
    </SafeAreaView>
  );
}
