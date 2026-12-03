import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams } from 'expo-router';
import {
  Contact,
  getPermissionsAsync,
  requestPermissionsAsync,
} from 'expo-contacts';
import { Check, Phone, Star, User, UserPlus } from 'lucide-react-native';
import SubScreenHeader from '../components/common/SubScreenHeader';
import { useAppPreferences } from '../context/AppPreferencesContext';
import { saveDemoContact } from '../utils/callHistoryHelper';
import { invalidateContactsCache, isCompletePhoneNumber } from '../utils/contactsHelper';
import { setContactFavoriteStatus } from '../utils/favoritesStorage';
import { safeBack } from '../utils/navigation';

const PHONE_LABELS = ['mobile', 'work', 'home'];

/**
 * Screen to save an unknown dialer number as a real Android device contact.
 */
export default function AddContactScreen() {
  const params = useLocalSearchParams();
  const { theme } = useAppPreferences();
  const isDark = theme.isDark;

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState(
    typeof params.number === 'string' ? params.number : ''
  );
  const [phoneLabel, setPhoneLabel] = useState('mobile');
  const [markAsFavorite, setMarkAsFavorite] = useState(false);
  const [saving, setSaving] = useState(false);
  const firstNameInputRef = useRef(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      firstNameInputRef.current?.focus();
    }, 120);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (typeof params.number === 'string' && params.number.trim().length > 0) {
      setPhoneNumber(params.number);
    }
  }, [params.number]);

  const trimmedFirst = firstName.trim();
  const trimmedLast = lastName.trim();
  const trimmedPhone = phoneNumber.trim();
  const hasCompletePhone = isCompletePhoneNumber(trimmedPhone);
  const canSave =
    (trimmedFirst.length > 0 || trimmedLast.length > 0) &&
    hasCompletePhone &&
    !saving;

  const handleSave = async () => {
    if (!canSave) {
      if (!hasCompletePhone && trimmedPhone.length > 0) {
        Alert.alert(
          'Incomplete Phone Number',
          'Enter a complete phone number with subscriber digits (a country code like +91 alone is not a full number).'
        );
      }
      return;
    }

    setSaving(true);
    try {
      if (params.demoMode === 'true') {
        const fullName = [trimmedFirst, trimmedLast].filter(Boolean).join(' ');
        const createdDemo = await saveDemoContact({
          name: fullName,
          number: trimmedPhone,
          label: phoneLabel,
        });
        if (markAsFavorite && createdDemo?.id) {
          await setContactFavoriteStatus(createdDemo.id, true);
        }
        safeBack();
        return;
      }

      const perm = await getPermissionsAsync();
      let status = perm.status;
      let canAskAgain = perm.canAskAgain !== false;

      if (status !== 'granted') {
        const requested = await requestPermissionsAsync();
        status = requested.status;
        canAskAgain = requested.canAskAgain !== false;
      }

      if (status !== 'granted') {
        Alert.alert(
          'Contacts Permission Needed',
          'Allow contacts access so ZYRO can save this contact to your phone.',
          canAskAgain
            ? [{ text: 'OK' }]
            : [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Open Settings',
                  onPress: () => Linking.openSettings().catch(() => {}),
                },
              ]
        );
        return;
      }

      const created = await Contact.create({
        givenName: trimmedFirst || trimmedLast,
        familyName: trimmedFirst && trimmedLast ? trimmedLast : undefined,
        phones: [{ label: phoneLabel, number: trimmedPhone }],
      });

      if (markAsFavorite && created?.id) {
        await setContactFavoriteStatus(created.id, true);
      }

      invalidateContactsCache();
      safeBack();
    } catch (error) {
      Alert.alert(
        'Could Not Save Contact',
        error?.message ||
          'Saving contacts requires WRITE_CONTACTS permission in a development or production Android build.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      className={`flex-1 ${isDark ? 'bg-[#17181D]' : 'bg-white'}`}
    >
      <SubScreenHeader
        title="Add to Contacts"
        subtitle="Save number to device contacts"
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1"
      >
        <ScrollView
          className="flex-1 px-5"
          contentContainerStyle={{ paddingTop: 20, paddingBottom: 32 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View className="mb-6 items-center">
            <View className="h-20 w-20 items-center justify-center rounded-full bg-green-500/15">
              <UserPlus size={34} color="#22C55E" />
            </View>
            <Text
              className={`mt-2.5 text-sm font-medium ${
                isDark ? 'text-[#9CA3AF]' : 'text-slate-500'
              }`}
            >
              New Device Contact
            </Text>
          </View>

          <View className="gap-4">
            <View>
              <Text
                className={`mb-1.5 text-xs font-semibold uppercase tracking-wider ${
                  isDark ? 'text-[#9CA3AF]' : 'text-slate-500'
                }`}
              >
                First Name *
              </Text>
              <View
                className={`flex-row items-center gap-3 rounded-2xl border px-4 py-3 ${
                  isDark
                    ? 'border-[#333642] bg-[#292B33]'
                    : 'border-slate-200 bg-slate-50'
                }`}
              >
                <User size={18} color={isDark ? '#9CA3AF' : '#64748B'} />
                <TextInput
                  ref={firstNameInputRef}
                  value={firstName}
                  onChangeText={setFirstName}
                  placeholder="Enter first name"
                  placeholderTextColor={isDark ? '#6B7280' : '#94A3B8'}
                  returnKeyType="next"
                  className={`flex-1 text-base font-medium ${
                    isDark ? 'text-[#F9FAFB]' : 'text-slate-900'
                  }`}
                />
              </View>
            </View>

            <View>
              <Text
                className={`mb-1.5 text-xs font-semibold uppercase tracking-wider ${
                  isDark ? 'text-[#9CA3AF]' : 'text-slate-500'
                }`}
              >
                Last Name
              </Text>
              <View
                className={`flex-row items-center gap-3 rounded-2xl border px-4 py-3 ${
                  isDark
                    ? 'border-[#333642] bg-[#292B33]'
                    : 'border-slate-200 bg-slate-50'
                }`}
              >
                <User size={18} color={isDark ? '#9CA3AF' : '#64748B'} />
                <TextInput
                  value={lastName}
                  onChangeText={setLastName}
                  placeholder="Optional last name"
                  placeholderTextColor={isDark ? '#6B7280' : '#94A3B8'}
                  returnKeyType="next"
                  className={`flex-1 text-base font-medium ${
                    isDark ? 'text-[#F9FAFB]' : 'text-slate-900'
                  }`}
                />
              </View>
            </View>

            <View>
              <Text
                className={`mb-1.5 text-xs font-semibold uppercase tracking-wider ${
                  isDark ? 'text-[#9CA3AF]' : 'text-slate-500'
                }`}
              >
                Phone Number *
              </Text>
              <View
                className={`flex-row items-center gap-3 rounded-2xl border px-4 py-3 ${
                  isDark
                    ? 'border-[#333642] bg-[#292B33]'
                    : 'border-slate-200 bg-slate-50'
                }`}
              >
                <Phone size={18} color={isDark ? '#9CA3AF' : '#64748B'} />
                <TextInput
                  value={phoneNumber}
                  onChangeText={setPhoneNumber}
                  placeholder="Phone number"
                  placeholderTextColor={isDark ? '#6B7280' : '#94A3B8'}
                  keyboardType="phone-pad"
                  className={`flex-1 text-base font-semibold tracking-wide ${
                    isDark ? 'text-[#F9FAFB]' : 'text-slate-900'
                  }`}
                />
              </View>
            </View>

            <View>
              <Text
                className={`mb-2 text-xs font-semibold uppercase tracking-wider ${
                  isDark ? 'text-[#9CA3AF]' : 'text-slate-500'
                }`}
              >
                Label
              </Text>
              <View className="flex-row gap-2.5">
                {PHONE_LABELS.map((label) => {
                  const selected = phoneLabel === label;
                  return (
                    <Pressable
                      key={label}
                      onPress={() => setPhoneLabel(label)}
                      className={`rounded-full px-4 py-2 ${
                        selected
                          ? 'bg-green-500'
                          : isDark
                            ? 'bg-[#292B33]'
                            : 'bg-slate-100'
                      }`}
                    >
                      <Text
                        className={`text-xs font-semibold capitalize ${
                          selected
                            ? 'text-white'
                            : isDark
                              ? 'text-[#D1D5DB]'
                              : 'text-slate-700'
                        }`}
                      >
                        {label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <Pressable
              onPress={() => setMarkAsFavorite((prev) => !prev)}
              accessibilityRole="button"
              accessibilityLabel="Mark as Favourite"
              className={`flex-row items-center justify-between rounded-2xl border px-4 py-3 ${
                markAsFavorite
                  ? 'border-amber-400/50 bg-amber-500/10'
                  : isDark
                    ? 'border-[#333642] bg-[#292B33]'
                    : 'border-slate-200 bg-slate-50'
              }`}
            >
              <View className="flex-row items-center gap-2.5">
                <Star
                  size={18}
                  color={markAsFavorite ? '#F59E0B' : isDark ? '#9CA3AF' : '#64748B'}
                  fill={markAsFavorite ? '#F59E0B' : 'none'}
                />
                <Text
                  className={`text-sm font-semibold ${
                    isDark ? 'text-[#F9FAFB]' : 'text-slate-800'
                  }`}
                >
                  Add to Favourites
                </Text>
              </View>
              <Text
                className={`text-xs font-semibold ${
                  markAsFavorite ? 'text-amber-500' : 'text-slate-400'
                }`}
              >
                {markAsFavorite ? 'Pinned' : 'Off'}
              </Text>
            </Pressable>
          </View>

          <Pressable
            onPress={handleSave}
            disabled={!canSave}
            accessibilityRole="button"
            accessibilityLabel="Save Contact"
            className={`mt-8 flex-row items-center justify-center gap-2 rounded-2xl py-4 ${
              canSave
                ? 'bg-green-500 active:bg-green-600'
                : isDark
                  ? 'bg-[#292B33] opacity-60'
                  : 'bg-slate-200 opacity-70'
            }`}
          >
            {saving ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Check
                  size={20}
                  color={canSave ? '#FFFFFF' : isDark ? '#9CA3AF' : '#64748B'}
                />
                <Text
                  className={`text-base font-bold ${
                    canSave
                      ? 'text-white'
                      : isDark
                        ? 'text-[#9CA3AF]'
                        : 'text-slate-500'
                  }`}
                >
                  Save Contact
                </Text>
              </>
            )}
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
