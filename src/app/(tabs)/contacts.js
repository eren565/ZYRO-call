import React, { useCallback, useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect } from 'expo-router';
import { Phone, Star, Users } from 'lucide-react-native';
import AppHeader from '../../components/header/AppHeader';
import { CARD_METRICS, COLORS, FAB_METRICS } from '../../constants/layout';
import { fetchDeviceContacts } from '../../utils/contactsHelper';
import {
  isContactFavorite,
  loadFavoriteState,
  setContactFavoriteStatus,
  subscribeFavorites,
} from '../../utils/favoritesStorage';

/**
 * Contacts tab backed by Expo SDK 58 Contact API when permission is granted.
 */
export default function ContactsScreen() {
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
    const unsubscribe = subscribeFavorites((nextState) => {
      setFavoriteState(nextState);
    });
    return unsubscribe;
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
    <SafeAreaView edges={['top']} className="flex-1 bg-white">
      <AppHeader searchQuery={searchQuery} onSearchChange={setSearchQuery} />

      {permissionStatus !== 'granted' ? (
        <View className="flex-1 items-center justify-center px-8 pb-28">
          <View className="mb-5 h-20 w-20 items-center justify-center rounded-2xl bg-green-100">
            <Users size={36} color={COLORS.accentDark} />
          </View>
          <Text className="text-center text-xl font-bold text-[#111827]">
            Access your contacts
          </Text>
          <Text className="mt-2.5 text-center text-[15px] leading-6 text-[#64748B]">
            Allow ZYRO to display your phone contacts for instant calling and
            call notes.
          </Text>
          <Pressable
            onPress={() => loadContacts(true)}
            className="mt-6 min-h-[50px] items-center justify-center rounded-2xl bg-green-500 px-7 py-3.5 active:bg-green-600"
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
              <Text className="text-[15px] text-[#64748B]">
                {contacts.length === 0
                  ? 'No contacts with phone numbers found.'
                  : 'No matching contacts found.'}
              </Text>
            </View>
          ) : (
            filteredContacts.map((contact) => {
              const primaryNumber = contact.phones[0]?.number || '';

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
                  style={{
                    minHeight: CARD_METRICS.minHeight,
                    paddingHorizontal: CARD_METRICS.paddingHorizontal,
                    paddingVertical: CARD_METRICS.paddingVertical,
                    borderRadius: CARD_METRICS.borderRadius,
                  }}
                  className="flex-row items-center justify-between border border-slate-100 bg-slate-50 active:bg-slate-100"
                >
                  <View className="flex-1 flex-row items-center gap-3.5 pr-3">
                    {contact.imageUri ? (
                      <Image
                        source={{ uri: contact.imageUri }}
                        style={{
                          width: CARD_METRICS.avatarSize,
                          height: CARD_METRICS.avatarSize,
                        }}
                        className="rounded-full bg-green-100"
                        resizeMode="cover"
                      />
                    ) : (
                      <View
                        style={{
                          width: CARD_METRICS.avatarSize,
                          height: CARD_METRICS.avatarSize,
                        }}
                        className="items-center justify-center rounded-full bg-green-100"
                      >
                        <Text
                          style={{ fontSize: CARD_METRICS.avatarFontSize }}
                          className="font-bold text-green-700"
                        >
                          {contact.name.charAt(0).toUpperCase()}
                        </Text>
                      </View>
                    )}

                    <View className="flex-1">
                      <Text
                        numberOfLines={1}
                        style={{ fontSize: CARD_METRICS.titleSize }}
                        className="font-semibold text-[#111827]"
                      >
                        {contact.name}
                      </Text>
                      <Text
                        numberOfLines={1}
                        style={{ fontSize: CARD_METRICS.subtitleSize }}
                        className="mt-0.5 text-[#64748B]"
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
                      onPress={() => {
                        const currentlyFav = isContactFavorite(
                          contact.id,
                          contact.isFavourite,
                          favoriteState
                        );
                        setContactFavoriteStatus(contact.id, !currentlyFav);
                      }}
                      accessibilityRole="button"
                      accessibilityLabel={`Toggle favorite for ${contact.name}`}
                      className="h-10 w-10 items-center justify-center rounded-full active:bg-amber-50"
                    >
                      <Star
                        size={19}
                        color={
                          isContactFavorite(
                            contact.id,
                            contact.isFavourite,
                            favoriteState
                          )
                            ? '#F59E0B'
                            : '#94A3B8'
                        }
                        fill={
                          isContactFavorite(
                            contact.id,
                            contact.isFavourite,
                            favoriteState
                          )
                            ? '#F59E0B'
                            : 'none'
                        }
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
                      }}
                      className="items-center justify-center rounded-full bg-green-50 active:bg-green-100"
                    >
                      <Phone
                        size={CARD_METRICS.callIconSize}
                        color={COLORS.accentDark}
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
