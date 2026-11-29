import React, { useCallback, useEffect, useState } from 'react';
import { Image, Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect } from 'expo-router';
import { Phone, Star, Users } from 'lucide-react-native';
import AppHeader from '../../components/header/AppHeader';
import { CARD_METRICS, FAB_METRICS } from '../../constants/layout';
import { useAppPreferences } from '../../context/AppPreferencesContext';
import { fetchDeviceContacts } from '../../utils/contactsHelper';
import {
  loadFavoriteState,
  resolveFavoriteContacts,
  setContactFavoriteStatus,
  subscribeFavorites,
} from '../../utils/favoritesStorage';
import { subscribeAvatarLibrary } from '../../utils/avatarLibraryStorage';

/**
 * Favorites tab backed by persisted ZYRO favorites + real Android device contacts,
 * responsive to active app theme and accent color.
 */
export default function FavoritesScreen() {
  const { theme } = useAppPreferences();
  const [contacts, setContacts] = useState([]);
  const [permissionStatus, setPermissionStatus] = useState('undetermined');
  const [favoriteState, setFavoriteState] = useState({ ids: [], unstarredIds: [] });
  const [searchQuery, setSearchQuery] = useState('');

  const loadData = useCallback(async (requestIfNeeded = false) => {
    try {
      const [contactsResult, favState] = await Promise.all([
        fetchDeviceContacts(requestIfNeeded),
        loadFavoriteState(),
      ]);
      setPermissionStatus(contactsResult.status);
      setContacts(contactsResult.contacts);
      setFavoriteState(favState);
    } catch {
      setPermissionStatus('denied');
    }
  }, []);

  useEffect(() => {
    loadData(false);
    const unsubscribeFavorites = subscribeFavorites((nextState) => {
      setFavoriteState(nextState);
    });
    const unsubscribeAvatars = subscribeAvatarLibrary(() => {
      loadData(false);
    });
    return () => {
      unsubscribeFavorites();
      unsubscribeAvatars();
    };
  }, [loadData]);

  useFocusEffect(
    useCallback(() => {
      loadData(false);
    }, [loadData])
  );

  const favoriteContacts = resolveFavoriteContacts(contacts, favoriteState);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredFavorites = favoriteContacts.filter((fav) => {
    if (!normalizedQuery) return true;
    const nameMatch = fav.name.toLowerCase().includes(normalizedQuery);
    const numMatch = fav.phones.some((p) =>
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
        <ScrollView
          className="flex-1 px-4"
          contentContainerStyle={{
            paddingTop: 14,
            paddingBottom: scrollBottomSpace,
            gap: CARD_METRICS.gap,
          }}
          showsVerticalScrollIndicator={false}
        >
          {filteredFavorites.length === 0 ? (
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
                {favoriteContacts.length === 0
                  ? 'No favorite contacts yet'
                  : 'No matching favorites found'}
              </Text>
              <Text
                style={{ color: theme.textSecondary }}
                className="mt-1.5 text-center text-sm"
              >
                {favoriteContacts.length === 0
                  ? 'Star any contact in the Contacts tab to pin them here and in the ZYRO Dialer.'
                  : 'Try another name or phone number.'}
              </Text>
              {favoriteContacts.length === 0 ? (
                <Pressable
                  onPress={() => router.push('/(tabs)/contacts')}
                  style={{ backgroundColor: theme.accent }}
                  className="mt-5 rounded-full px-5 py-2.5 active:opacity-90"
                >
                  <Text className="text-sm font-bold text-white">
                    Browse Contacts
                  </Text>
                </Pressable>
              ) : null}
            </View>
          ) : (
            filteredFavorites.map((fav) => {
              const primaryNumber = fav.phones[0]?.number || '';
              return (
                <Pressable
                  key={fav.id}
                  onPress={() =>
                    router.push({
                      pathname: '/dialer',
                      params: { number: primaryNumber },
                    })
                  }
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
                    {fav.imageUri || fav.assignedAvatarSource ? (
                      <Image
                        source={
                          fav.imageUri
                            ? { uri: fav.imageUri }
                            : fav.assignedAvatarSource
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
                      onPress={() => setContactFavoriteStatus(fav.id, false)}
                      accessibilityRole="button"
                      accessibilityLabel={`Remove ${fav.name} from favorites`}
                      className="h-10 w-10 items-center justify-center rounded-full active:opacity-75"
                    >
                      <Star size={20} color="#F59E0B" fill="#F59E0B" />
                    </Pressable>

                    <Pressable
                      onPress={() => {
                        const clean = primaryNumber.replace(/[^\d+*#]/g, '');
                        if (clean) {
                          Linking.openURL(`tel:${clean}`).catch(() => {});
                        }
                      }}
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
            })
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
