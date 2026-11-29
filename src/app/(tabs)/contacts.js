import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, Platform, Pressable, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { Phone, Plus, Star, Users } from 'lucide-react-native';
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
  isContactFavorite,
  loadFavoriteState,
  setContactFavoriteStatus,
  subscribeFavorites,
} from '../../utils/favoritesStorage';
import { safePush } from '../../utils/navigation';

const ContactRowSeparator = () => <View style={{ height: CARD_METRICS.gap }} />;

const ContactTabRow = React.memo(
  function ContactTabRow({
    contact,
    isFav,
    theme,
    onPressProfile,
    onToggleFavorite,
    onPressCall,
  }) {
    const primaryNumber = contact.phones[0]?.number || '';
    const avatarSource = contact.imageUri
      ? { uri: contact.imageUri }
      : contact.assignedAvatarSource || null;

    return (
      <Pressable
        onPress={() => onPressProfile(contact)}
        style={({ pressed }) => ({
          minHeight: CARD_METRICS.minHeight,
          paddingHorizontal: CARD_METRICS.paddingHorizontal,
          paddingVertical: CARD_METRICS.paddingVertical,
          borderRadius: CARD_METRICS.borderRadius,
          backgroundColor: pressed ? theme.pressed : theme.surface,
          borderColor: theme.divider,
        })}
        className="flex-row items-center justify-between border"
      >
        <View className="flex-1 flex-row items-center gap-3.5 pr-3">
          {avatarSource ? (
            <Image
              source={avatarSource}
              recyclingKey={String(contact.id)}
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
                {contact.name.charAt(0).toUpperCase()}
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
              {contact.name}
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
              {contact.phones.length > 1
                ? ` (+${contact.phones.length - 1})`
                : ''}
            </Text>
          </View>
        </View>

        <View className="flex-row items-center gap-1.5">
          <Pressable
            onPress={() => onToggleFavorite(contact.id, !isFav)}
            accessibilityRole="button"
            accessibilityLabel={`Toggle favorite for ${contact.name}`}
            className="h-10 w-10 items-center justify-center rounded-full active:opacity-75"
          >
            <Star
              size={19}
              color={isFav ? '#F59E0B' : theme.textSecondary}
              fill={isFav ? '#F59E0B' : 'none'}
            />
          </Pressable>

          <Pressable
            onPress={() => onPressCall(primaryNumber)}
            accessibilityRole="button"
            accessibilityLabel={`Call ${contact.name}`}
            style={{
              width: CARD_METRICS.callButtonSize,
              height: CARD_METRICS.callButtonSize,
              backgroundColor: theme.accentSoft,
            }}
            className="items-center justify-center rounded-full active:opacity-80"
          >
            <Phone size={CARD_METRICS.callIconSize} color={theme.accent} />
          </Pressable>
        </View>
      </Pressable>
    );
  },
  (prev, next) =>
    prev.contact.id === next.contact.id &&
    prev.contact.name === next.contact.name &&
    prev.contact.imageUri === next.contact.imageUri &&
    prev.contact.assignedAvatarId === next.contact.assignedAvatarId &&
    prev.contact.phones[0]?.number === next.contact.phones[0]?.number &&
    prev.contact.phones.length === next.contact.phones.length &&
    prev.isFav === next.isFav &&
    prev.theme === next.theme
);

/**
 * Contacts tab backed by Expo SDK 58 Contact API, reactive to theme & accent color.
 */
export default function ContactsScreen() {
  const { theme } = useAppPreferences();
  const initialContactsSnapshot = getCachedDeviceContactsSnapshot();
  const [contacts, setContacts] = useState(initialContactsSnapshot.contacts);
  const [permissionStatus, setPermissionStatus] = useState(
    initialContactsSnapshot.status
  );
  const [favoriteState, setFavoriteState] = useState(getCachedFavoriteState);
  const [searchQuery, setSearchQuery] = useState('');

  const loadContacts = useCallback(async (requestIfNeeded = false) => {
    try {
      const [result, favState] = await Promise.all([
        fetchDeviceContacts(requestIfNeeded),
        loadFavoriteState(),
      ]);
      setPermissionStatus(result.status);
      setContacts(result.contacts);
      setFavoriteState(favState);
    } catch {
      setPermissionStatus('denied');
    }
  }, []);

  useEffect(() => {
    const unsubscribeFavorites = subscribeFavorites((nextState) => {
      setFavoriteState(nextState);
    });
    const unsubscribeContacts = subscribeContactsCache((snapshot) => {
      setPermissionStatus(snapshot.status);
      setContacts(snapshot.contacts);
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
        .then(([result, favState]) => {
          if (!active) return;
          setPermissionStatus(result.status);
          setContacts((prev) =>
            prev === result.contacts ? prev : result.contacts
          );
          setFavoriteState((prev) => (prev === favState ? prev : favState));
        })
        .catch(() => {
          if (active) setPermissionStatus('denied');
        });
      return () => {
        active = false;
      };
    }, [])
  );

  const filteredContacts = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    if (!normalizedQuery) return contacts;
    return contacts.filter((contact) => {
      const nameMatch = contact.name.toLowerCase().includes(normalizedQuery);
      if (nameMatch) return true;
      return contact.phones.some((p) =>
        p.number.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [contacts, searchQuery]);

  const handlePressProfile = useCallback((contact) => {
    const primaryNumber = contact.phones[0]?.number || '';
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

  const handleToggleFavorite = useCallback((contactId, nextFav) => {
    setContactFavoriteStatus(contactId, nextFav);
  }, []);

  const handlePressCall = useCallback((primaryNumber) => {
    safePush({
      pathname: '/dialer',
      params: { number: primaryNumber },
    });
  }, []);

  const handleOpenAddContact = useCallback(() => {
    safePush('/add-contact');
  }, []);

  const keyExtractor = useCallback((item) => item.id, []);

  const renderContactItem = useCallback(
    ({ item }) => {
      const isFav = isContactFavorite(
        item.id,
        item.isFavourite,
        favoriteState
      );
      return (
        <ContactTabRow
          contact={item}
          isFav={isFav}
          theme={theme}
          onPressProfile={handlePressProfile}
          onToggleFavorite={handleToggleFavorite}
          onPressCall={handlePressCall}
        />
      );
    },
    [
      favoriteState,
      theme,
      handlePressProfile,
      handleToggleFavorite,
      handlePressCall,
    ]
  );

  const renderEmptyComponent = useCallback(
    () => (
      <View className="items-center py-12">
        <Text style={{ color: theme.textSecondary }} className="text-[15px]">
          {contacts.length === 0
            ? 'No contacts with phone numbers found.'
            : 'No matching contacts found.'}
        </Text>
      </View>
    ),
    [theme.textSecondary, contacts.length]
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

      {permissionStatus === 'granted' ? (
        <View className="flex-row justify-end px-4 pt-2.5">
          <Pressable
            onPress={handleOpenAddContact}
            style={{ backgroundColor: theme.accentSoft }}
            className="flex-row items-center gap-1.5 rounded-full px-3.5 py-2 active:opacity-80"
          >
            <Plus size={16} color={theme.accent} />
            <Text style={{ color: theme.accent }} className="text-xs font-bold">
              Add Contact
            </Text>
          </Pressable>
        </View>
      ) : null}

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
        <FlatList
          data={filteredContacts}
          keyExtractor={keyExtractor}
          renderItem={renderContactItem}
          ItemSeparatorComponent={ContactRowSeparator}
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
