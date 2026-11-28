import React, { useCallback, useEffect, useState } from 'react';
import { Image, Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect } from 'expo-router';
import { Phone, Star, Users } from 'lucide-react-native';
import AppHeader from '../../components/header/AppHeader';
import { CARD_METRICS, COLORS, FAB_METRICS } from '../../constants/layout';
import { fetchDeviceContacts } from '../../utils/contactsHelper';
import {
  loadFavoriteState,
  resolveFavoriteContacts,
  setContactFavoriteStatus,
  subscribeFavorites,
} from '../../utils/favoritesStorage';

/**
 * Favorites tab backed by persisted ZYRO favorites + real Android device contacts.
 */
export default function FavoritesScreen() {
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
    const unsubscribe = subscribeFavorites((nextState) => {
      setFavoriteState(nextState);
    });
    return unsubscribe;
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
            Allow ZYRO to display your favorite contacts for instant calling.
          </Text>
          <Pressable
            onPress={() => loadData(true)}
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
          {filteredFavorites.length === 0 ? (
            <View className="items-center px-6 py-16">
              <View className="mb-4 h-16 w-16 items-center justify-center rounded-2xl bg-green-50">
                <Star size={28} color={COLORS.accentDark} />
              </View>
              <Text className="text-center text-base font-semibold text-[#111827]">
                {favoriteContacts.length === 0
                  ? 'No favorite contacts yet'
                  : 'No matching favorites found'}
              </Text>
              <Text className="mt-1.5 text-center text-sm text-[#64748B]">
                {favoriteContacts.length === 0
                  ? 'Star any contact in the Contacts tab to pin them here and in the ZYRO Dialer.'
                  : 'Try another name or phone number.'}
              </Text>
              {favoriteContacts.length === 0 ? (
                <Pressable
                  onPress={() => router.push('/(tabs)/contacts')}
                  className="mt-5 rounded-full bg-green-500 px-5 py-2.5 active:bg-green-600"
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
                  style={{
                    minHeight: CARD_METRICS.minHeight,
                    paddingHorizontal: CARD_METRICS.paddingHorizontal,
                    paddingVertical: CARD_METRICS.paddingVertical,
                  }}
                  className="flex-row items-center justify-between rounded-2xl border border-slate-100 bg-slate-50 active:bg-slate-100"
                >
                  <View className="flex-1 flex-row items-center gap-3.5 pr-2">
                    {fav.imageUri ? (
                      <Image
                        source={{ uri: fav.imageUri }}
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
                          {fav.name.charAt(0).toUpperCase()}
                        </Text>
                      </View>
                    )}

                    <View className="flex-1">
                      <Text
                        numberOfLines={1}
                        style={{ fontSize: CARD_METRICS.titleSize }}
                        className="font-semibold text-[#111827]"
                      >
                        {fav.name}
                      </Text>
                      <Text
                        numberOfLines={1}
                        style={{ fontSize: CARD_METRICS.subtitleSize }}
                        className="mt-0.5 text-[#64748B]"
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
                      className="h-10 w-10 items-center justify-center rounded-full active:bg-amber-50"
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
                      }}
                      className="items-center justify-center rounded-full bg-green-500 active:bg-green-600"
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
