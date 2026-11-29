import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Contact } from 'expo-contacts';
import {
  Edit3,
  Mail,
  Phone,
  Star,
  StickyNote,
} from 'lucide-react-native';
import SubScreenHeader from '../components/common/SubScreenHeader';
import { useAppPreferences } from '../context/AppPreferencesContext';
import {
  isContactFavorite,
  loadFavoriteState,
  setContactFavoriteStatus,
  subscribeFavorites,
} from '../utils/favoritesStorage';
import {
  resolveAvatarForContactProfile,
  subscribeAvatarLibrary,
} from '../utils/avatarLibraryStorage';

/**
 * Displays saved device contact details, all phone numbers, and dial/edit actions.
 */
export default function ContactProfileScreen() {
  const params = useLocalSearchParams();
  const { theme } = useAppPreferences();
  const isDark = theme.isDark;

  const contactId = typeof params.id === 'string' ? params.id : '';
  const fallbackName = typeof params.name === 'string' ? params.name : 'Contact';
  const fallbackNumber = typeof params.number === 'string' ? params.number : '';
  const fallbackImageUri =
    typeof params.imageUri === 'string' && params.imageUri.length > 0
      ? params.imageUri
      : null;

  const [loading, setLoading] = useState(Boolean(contactId));
  const [details, setDetails] = useState(null);
  const [favoriteState, setFavoriteState] = useState({ ids: [], unstarredIds: [] });
  const [resolvedAvatarSource, setResolvedAvatarSource] = useState(
    fallbackImageUri ? { uri: fallbackImageUri } : null
  );

  const loadProfile = useCallback(async () => {
    const favState = await loadFavoriteState();
    setFavoriteState(favState);

    if (!contactId) {
      const resolved = await resolveAvatarForContactProfile(
        '',
        fallbackImageUri
      );
      setResolvedAvatarSource(
        resolved.uri ? { uri: resolved.uri } : resolved.source
      );
      setLoading(false);
      return;
    }

    try {
      const contact = new Contact(contactId);
      const data = await contact.getDetails([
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
      setDetails(data);
      const realUri = data?.image || data?.thumbnail || fallbackImageUri;
      const resolved = await resolveAvatarForContactProfile(contactId, realUri);
      setResolvedAvatarSource(
        resolved.uri ? { uri: resolved.uri } : resolved.source
      );
    } catch {
      setDetails(null);
      const resolved = await resolveAvatarForContactProfile(
        contactId,
        fallbackImageUri
      );
      setResolvedAvatarSource(
        resolved.uri ? { uri: resolved.uri } : resolved.source
      );
    } finally {
      setLoading(false);
    }
  }, [contactId, fallbackImageUri]);

  useFocusEffect(
    useCallback(() => {
      loadProfile();
      const unsubscribeFavorites = subscribeFavorites((nextState) => {
        setFavoriteState(nextState);
      });
      const unsubscribeAvatars = subscribeAvatarLibrary(() => {
        loadProfile();
      });
      return () => {
        unsubscribeFavorites();
        unsubscribeAvatars();
      };
    }, [loadProfile])
  );

  const displayName =
    details?.fullName?.trim() ||
    [details?.givenName, details?.familyName].filter(Boolean).join(' ').trim() ||
    fallbackName;

  const displayImage = details?.image || details?.thumbnail || fallbackImageUri;
  const effectiveAvatarSource = displayImage
    ? { uri: displayImage }
    : resolvedAvatarSource;

  const phones =
    Array.isArray(details?.phones) && details.phones.length > 0
      ? details.phones.filter((p) => p?.number)
      : fallbackNumber
        ? [{ id: 'fallback', label: 'mobile', number: fallbackNumber }]
        : [];

  const emails = Array.isArray(details?.emails)
    ? details.emails.filter((e) => e?.address)
    : [];

  const handleDialNumber = (number) => {
    const clean = number.replace(/[^\d+*#]/g, '');
    if (!clean) return;
    Linking.openURL(`tel:${clean}`).catch(() => {
      Alert.alert(
        'Cannot Open Dialer',
        'Unable to hand off this number to the Android phone app.'
      );
    });
  };

  const handleLoadIntoDialer = (number) => {
    router.navigate({
      pathname: '/dialer',
      params: { number },
    });
  };

  const handleEditContact = async () => {
    if (!contactId) return;
    try {
      const updated = await new Contact(contactId).editWithForm();
      if (updated) {
        loadProfile();
      }
    } catch {
      Alert.alert(
        'Editor Unavailable',
        'Unable to open the native contact editor for this contact.'
      );
    }
  };

  const initial = (displayName.charAt(0) || '?').toUpperCase();

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      className={`flex-1 ${isDark ? 'bg-[#17181D]' : 'bg-white'}`}
    >
      <SubScreenHeader title="Contact Profile" />

      <ScrollView
        className="flex-1 px-5"
        contentContainerStyle={{ paddingTop: 24, paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="items-center">
          {effectiveAvatarSource ? (
            <Image
              source={effectiveAvatarSource}
              className="h-24 w-24 rounded-full bg-green-100"
              resizeMode="cover"
            />
          ) : (
            <View className="h-24 w-24 items-center justify-center rounded-full bg-green-500/15">
              <Text className="text-3xl font-bold text-green-600">
                {initial}
              </Text>
            </View>
          )}

          <Text
            className={`mt-4 text-center text-2xl font-bold ${
              isDark ? 'text-[#F9FAFB]' : 'text-slate-900'
            }`}
          >
            {displayName}
          </Text>

          {contactId ? (
            <View className="mt-3 flex-row items-center gap-2.5">
              <Pressable
                onPress={() => {
                  const currentlyFav = isContactFavorite(
                    contactId,
                    details?.isFavourite,
                    favoriteState
                  );
                  setContactFavoriteStatus(contactId, !currentlyFav);
                }}
                className={`flex-row items-center gap-1.5 rounded-full px-4 py-2 ${
                  isContactFavorite(
                    contactId,
                    details?.isFavourite,
                    favoriteState
                  )
                    ? 'bg-amber-500/15'
                    : isDark
                      ? 'bg-[#292B33] active:bg-[#343640]'
                      : 'bg-slate-100 active:bg-slate-200'
                }`}
              >
                <Star
                  size={15}
                  color={
                    isContactFavorite(
                      contactId,
                      details?.isFavourite,
                      favoriteState
                    )
                      ? '#F59E0B'
                      : isDark
                        ? '#F9FAFB'
                        : '#334155'
                  }
                  fill={
                    isContactFavorite(
                      contactId,
                      details?.isFavourite,
                      favoriteState
                    )
                      ? '#F59E0B'
                      : 'none'
                  }
                />
                <Text
                  className={`text-xs font-semibold ${
                    isContactFavorite(
                      contactId,
                      details?.isFavourite,
                      favoriteState
                    )
                      ? 'text-amber-500'
                      : isDark
                        ? 'text-[#F9FAFB]'
                        : 'text-slate-700'
                  }`}
                >
                  {isContactFavorite(
                    contactId,
                    details?.isFavourite,
                    favoriteState
                  )
                    ? 'Favourited'
                    : 'Favourite'}
                </Text>
              </Pressable>

              <Pressable
                onPress={handleEditContact}
                className={`flex-row items-center gap-1.5 rounded-full px-4 py-2 ${
                  isDark
                    ? 'bg-[#292B33] active:bg-[#343640]'
                    : 'bg-slate-100 active:bg-slate-200'
                }`}
              >
                <Edit3 size={15} color={isDark ? '#F9FAFB' : '#334155'} />
                <Text
                  className={`text-xs font-semibold ${
                    isDark ? 'text-[#F9FAFB]' : 'text-slate-700'
                  }`}
                >
                  Edit Contact
                </Text>
              </Pressable>
            </View>
          ) : null}
        </View>

        {loading ? (
          <View className="py-10">
            <ActivityIndicator color="#22C55E" />
          </View>
        ) : (
          <View className="mt-7 gap-4">
            <View
              className={`rounded-2xl border p-4 ${
                isDark
                  ? 'border-[#333642] bg-[#22242C]'
                  : 'border-slate-100 bg-slate-50'
              }`}
            >
              <Text
                className={`mb-3 text-xs font-semibold uppercase tracking-wider ${
                  isDark ? 'text-[#9CA3AF]' : 'text-slate-500'
                }`}
              >
                Phone Numbers
              </Text>

              {phones.length === 0 ? (
                <Text
                  className={`text-sm ${
                    isDark ? 'text-[#9CA3AF]' : 'text-slate-500'
                  }`}
                >
                  No phone numbers saved.
                </Text>
              ) : (
                <View className="gap-3">
                  {phones.map((item, index) => (
                    <View
                      key={item.id || `${item.number}_${index}`}
                      className="flex-row items-center justify-between"
                    >
                      <Pressable
                        onPress={() => handleLoadIntoDialer(item.number)}
                        className="flex-1 pr-3"
                      >
                        <Text
                          className={`text-base font-semibold ${
                            isDark ? 'text-[#F9FAFB]' : 'text-slate-900'
                          }`}
                        >
                          {item.number}
                        </Text>
                        <Text
                          className={`text-xs capitalize ${
                            isDark ? 'text-[#9CA3AF]' : 'text-slate-500'
                          }`}
                        >
                          {item.label || 'mobile'} · Tap to insert in dialer
                        </Text>
                      </Pressable>

                      <Pressable
                        onPress={() => handleDialNumber(item.number)}
                        accessibilityRole="button"
                        accessibilityLabel={`Call ${item.number}`}
                        className="h-11 w-11 items-center justify-center rounded-full bg-green-500/15 active:bg-green-500/25"
                      >
                        <Phone size={18} color="#22C55E" />
                      </Pressable>
                    </View>
                  ))}
                </View>
              )}
            </View>

            {emails.length > 0 ? (
              <View
                className={`rounded-2xl border p-4 ${
                  isDark
                    ? 'border-[#333642] bg-[#22242C]'
                    : 'border-slate-100 bg-slate-50'
                }`}
              >
                <Text
                  className={`mb-3 text-xs font-semibold uppercase tracking-wider ${
                    isDark ? 'text-[#9CA3AF]' : 'text-slate-500'
                  }`}
                >
                  Email Addresses
                </Text>
                <View className="gap-2.5">
                  {emails.map((email, idx) => (
                    <View
                      key={email.id || `${email.address}_${idx}`}
                      className="flex-row items-center gap-2.5"
                    >
                      <Mail size={16} color="#22C55E" />
                      <View className="flex-1">
                        <Text
                          className={`text-sm font-medium ${
                            isDark ? 'text-[#F9FAFB]' : 'text-slate-900'
                          }`}
                        >
                          {email.address}
                        </Text>
                        {email.label ? (
                          <Text
                            className={`text-xs capitalize ${
                              isDark ? 'text-[#9CA3AF]' : 'text-slate-500'
                            }`}
                          >
                            {email.label}
                          </Text>
                        ) : null}
                      </View>
                    </View>
                  ))}
                </View>
              </View>
            ) : null}

            {details?.note ? (
              <View
                className={`rounded-2xl border p-4 ${
                  isDark
                    ? 'border-[#333642] bg-[#22242C]'
                    : 'border-slate-100 bg-slate-50'
                }`}
              >
                <View className="mb-2 flex-row items-center gap-2">
                  <StickyNote size={15} color="#22C55E" />
                  <Text
                    className={`text-xs font-semibold uppercase tracking-wider ${
                      isDark ? 'text-[#9CA3AF]' : 'text-slate-500'
                    }`}
                  >
                    Notes
                  </Text>
                </View>
                <Text
                  className={`text-sm leading-5 ${
                    isDark ? 'text-[#D1D5DB]' : 'text-slate-700'
                  }`}
                >
                  {details.note}
                </Text>
              </View>
            ) : null}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
