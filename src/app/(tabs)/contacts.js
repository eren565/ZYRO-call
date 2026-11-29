import React, { useCallback, useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect } from 'expo-router';
import { Phone, Plus, Star, Users } from 'lucide-react-native';
import AppHeader from '../../components/header/AppHeader';
import { CARD_METRICS, FAB_METRICS } from '../../constants/layout';
import { useAppPreferences } from '../../context/AppPreferencesContext';
import { fetchDeviceContacts } from '../../utils/contactsHelper';
import {
  isContactFavorite,
  loadFavoriteState,
  setContactFavoriteStatus,
  subscribeFavorites,
} from '../../utils/favoritesStorage';
import { subscribeAvatarLibrary } from '../../utils/avatarLibraryStorage';

/**
 * Contacts tab backed by Expo SDK 58 Contact API, reactive to theme & accent color.
 */
export default function ContactsScreen() {
  const { theme } = useAppPreferences();
  const [contacts, setContacts] = useState([]);
  const [permissionStatus, setPermissionStatus] = useState('undetermined');
  const [favoriteState, setFavoriteState] = useState({ ids: [], unstarredIds: [] });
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
    loadContacts(false);
    const unsubscribeFavorites = subscribeFavorites((nextState) => {
      setFavoriteState(nextState);
    });
    const unsubscribeAvatars = subscribeAvatarLibrary(() => {
      loadContacts(false);
    });
    return () => {
      unsubscribeFavorites();
      unsubscribeAvatars();
    };
  }, [loadContacts]);

  useFocusEffect(
    useCallback(() => {
      loadContacts(false);
    }, [loadContacts])
  );

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredContacts = contacts.filter((contact) => {
    if (!normalizedQuery) return true;
    const nameMatch = contact.name.toLowerCase().includes(normalizedQuery);
    const numMatch = contact.phones.some((p) =>
      p.number.toLowerCase().includes(normalizedQuery)
    );
    return nameMatch || numMatch;
  });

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
            onPress={() => router.push('/add-contact')}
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
        <ScrollView
          className="flex-1 px-4"
          contentContainerStyle={{
            paddingTop: 14,
            paddingBottom: scrollBottomSpace,
            gap: CARD_METRICS.gap,
          }}
          showsVerticalScrollIndicator={false}
        >
          {filteredContacts.length === 0 ? (
            <View className="items-center py-12">
              <Text
                style={{ color: theme.textSecondary }}
                className="text-[15px]"
              >
                {contacts.length === 0
                  ? 'No contacts with phone numbers found.'
                  : 'No matching contacts found.'}
              </Text>
            </View>
          ) : (
            filteredContacts.map((contact) => {
              const primaryNumber = contact.phones[0]?.number || '';
              const isFav = isContactFavorite(
                contact.id,
                contact.isFavourite,
                favoriteState
              );

              return (
                <Pressable
                  key={contact.id}
                  onPress={() =>
                    router.push({
                      pathname: '/contact-profile',
                      params: {
                        id: contact.id,
                        name: contact.name,
                        number: primaryNumber,
                        imageUri: contact.imageUri || '',
                      },
                    })
                  }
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
                    {contact.imageUri || contact.assignedAvatarSource ? (
                      <Image
                        source={
                          contact.imageUri
                            ? { uri: contact.imageUri }
                            : contact.assignedAvatarSource
                        }
                        style={{
                          width: CARD_METRICS.avatarSize,
                          height: CARD_METRICS.avatarSize,
                          backgroundColor: theme.accentSoft,
                        }}
                        className="rounded-full"
                        resizeMode="cover"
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
                      onPress={() =>
                        setContactFavoriteStatus(contact.id, !isFav)
                      }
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
                      onPress={() =>
                        router.push({
                          pathname: '/dialer',
                          params: { number: primaryNumber },
                        })
                      }
                      accessibilityRole="button"
                      accessibilityLabel={`Call ${contact.name}`}
                      style={{
                        width: CARD_METRICS.callButtonSize,
                        height: CARD_METRICS.callButtonSize,
                        backgroundColor: theme.accentSoft,
                      }}
                      className="items-center justify-center rounded-full active:opacity-80"
                    >
                      <Phone
                        size={CARD_METRICS.callIconSize}
                        color={theme.accent}
                      />
                    </Pressable>
                  </View>
                </Pressable>
              );
            })
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
