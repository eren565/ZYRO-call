import React from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { Phone } from 'lucide-react-native';

/**
 * Memoized compact vertical contact row matching the ZYRO screenshot layout
 * with bordered circular avatar, name, phone number, and green call button.
 */
const ContactRow = React.memo(
  function ContactRow({
    contact,
    isDark,
    isExactMatch,
    showSectionHeader,
    onPressRow,
    onPressCall,
  }) {
    const primaryNumber = contact.phones?.[0]?.number || '';
    const extraCount = (contact.phones?.length || 0) - 1;
    const initial = (contact.name?.charAt(0) || '?').toUpperCase();

    return (
      <View>
        {showSectionHeader ? (
          <Text
            className={`px-1 pb-1 pt-1.5 text-[11px] font-bold uppercase tracking-wider ${
              isDark ? 'text-green-400' : 'text-green-700'
            }`}
          >
            {contact.sectionLetter}
          </Text>
        ) : null}

        <Pressable
          onPress={() => onPressRow(contact)}
          accessibilityRole="button"
          accessibilityLabel={`Select ${contact.name}`}
          className={`flex-row items-center justify-between rounded-xl px-2.5 py-2 ${
            isExactMatch
              ? isDark
                ? 'border border-green-500/40 bg-green-500/10 active:bg-green-500/20'
                : 'border border-green-200 bg-green-50 active:bg-green-100'
              : isDark
                ? 'bg-[#22242C] active:bg-[#2E313B]'
                : 'bg-slate-50 active:bg-slate-100'
          }`}
        >
          <View className="flex-1 flex-row items-center gap-3 pr-2">
            {contact.imageUri ? (
              <Image
                source={{ uri: contact.imageUri }}
                className={`h-[42px] w-[42px] overflow-hidden rounded-full border bg-green-100 ${
                  isDark ? 'border-[#3E4250]' : 'border-slate-200'
                }`}
                resizeMode="cover"
              />
            ) : (
              <View
                className={`h-[42px] w-[42px] items-center justify-center overflow-hidden rounded-full border bg-green-100 ${
                  isDark ? 'border-[#3E4250]' : 'border-slate-200'
                }`}
              >
                <Text className="text-[15px] font-bold text-green-700">
                  {initial}
                </Text>
              </View>
            )}

            <View className="flex-1">
              <Text
                numberOfLines={1}
                className={`text-[15px] font-semibold ${
                  isDark ? 'text-[#F9FAFB]' : 'text-gray-900'
                }`}
              >
                {contact.name}
              </Text>
              <Text
                numberOfLines={1}
                className={`mt-0.5 text-[12.5px] ${
                  isDark ? 'text-[#9CA3AF]' : 'text-slate-500'
                }`}
              >
                {primaryNumber}
                {extraCount > 0 ? ` (+${extraCount})` : ''}
              </Text>
            </View>
          </View>

          <Pressable
            onPress={() => onPressCall(contact)}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={`Call ${contact.name}`}
            className={`h-9 w-9 items-center justify-center rounded-full ${
              isDark
                ? 'bg-green-500/15 active:bg-green-500/25'
                : 'bg-green-100 active:bg-green-200'
            }`}
          >
            <Phone size={18} color="#16A34A" />
          </Pressable>
        </Pressable>
      </View>
    );
  },
  (prev, next) =>
    prev.contact.id === next.contact.id &&
    prev.contact.name === next.contact.name &&
    prev.contact.imageUri === next.contact.imageUri &&
    prev.contact.phones?.[0]?.number === next.contact.phones?.[0]?.number &&
    prev.contact.sectionLetter === next.contact.sectionLetter &&
    prev.isDark === next.isDark &&
    prev.isExactMatch === next.isExactMatch &&
    prev.showSectionHeader === next.showSectionHeader
);

export default ContactRow;
