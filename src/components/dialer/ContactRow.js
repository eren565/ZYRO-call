import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Phone } from 'lucide-react-native';

/**
 * Memoized compact vertical contact row matching the ZYRO screenshot layout
 * with bordered circular avatar, name, phone number, and green call button.
 */
const ContactRow = React.memo(
  function ContactRow({
    contact,
    isDark,
    accentColor = '#16A34A',
    accentSoft = 'rgba(34, 197, 94, 0.14)',
    isExactMatch,
    showSectionHeader,
    onPressRow,
    onPressCall,
  }) {
    const primaryNumber = contact.phones?.[0]?.number || '';
    const extraCount = (contact.phones?.length || 0) - 1;
    const initial = (contact.name?.charAt(0) || '?').toUpperCase();
    const avatarSource = contact.imageUri
      ? { uri: contact.imageUri }
      : contact.assignedAvatarSource || null;

    return (
      <View>
        {showSectionHeader ? (
          <Text
            style={{ color: accentColor }}
            className="px-1 pb-1 pt-1.5 text-[11px] font-bold uppercase tracking-wider"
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
            {avatarSource ? (
              <Image
                source={avatarSource}
                recyclingKey={String(contact.id)}
                cachePolicy="memory-disk"
                contentFit="cover"
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 21,
                  borderWidth: 1,
                  borderColor: isDark ? '#3E4250' : '#E2E8F0',
                  backgroundColor: '#DCFCE7',
                }}
              />
            ) : (
              <View
                style={{ backgroundColor: accentSoft }}
                className={`h-[42px] w-[42px] items-center justify-center overflow-hidden rounded-full border ${
                  isDark ? 'border-[#3E4250]' : 'border-slate-200'
                }`}
              >
                <Text
                  style={{ color: accentColor }}
                  className="text-[15px] font-bold"
                >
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
            style={{ backgroundColor: accentSoft }}
            className="h-9 w-9 items-center justify-center rounded-full active:opacity-80"
          >
            <Phone size={18} color={accentColor} />
          </Pressable>
        </Pressable>
      </View>
    );
  },
  (prev, next) =>
    prev.contact.id === next.contact.id &&
    prev.contact.name === next.contact.name &&
    prev.contact.imageUri === next.contact.imageUri &&
    prev.contact.assignedAvatarId === next.contact.assignedAvatarId &&
    prev.contact.phones?.[0]?.number === next.contact.phones?.[0]?.number &&
    prev.contact.sectionLetter === next.contact.sectionLetter &&
    prev.isDark === next.isDark &&
    prev.accentColor === next.accentColor &&
    prev.accentSoft === next.accentSoft &&
    prev.isExactMatch === next.isExactMatch &&
    prev.showSectionHeader === next.showSectionHeader
);

export default ContactRow;
