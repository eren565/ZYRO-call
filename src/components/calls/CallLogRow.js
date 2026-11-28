import React from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import {
  Phone,
  PhoneIncoming,
  PhoneMissed,
  PhoneOutgoing,
} from 'lucide-react-native';
import { COLORS, RECENT_ROW_METRICS } from '../../constants/layout';

function CallStatusIcon({ type }) {
  if (type === 'missed') {
    return (
      <PhoneMissed
        size={RECENT_ROW_METRICS.statusIconSize}
        color={COLORS.danger}
      />
    );
  }
  if (type === 'outgoing') {
    return (
      <PhoneOutgoing
        size={RECENT_ROW_METRICS.statusIconSize}
        color={COLORS.accentDark}
      />
    );
  }
  return (
    <PhoneIncoming
      size={RECENT_ROW_METRICS.statusIconSize}
      color="#22C55E"
    />
  );
}

/**
 * Compact flat call-history row for Recent Calls (Jolt-inspired density with ZYRO green/white theme).
 */
export default function CallLogRow({ call, onPressCall, onPressRow }) {
  const initial = (call.name || '?').trim().charAt(0).toUpperCase();
  const isMissed = call.type === 'missed';

  return (
    <Pressable
      onPress={() => onPressRow?.(call)}
      style={{
        minHeight: RECENT_ROW_METRICS.minHeight,
        paddingHorizontal: RECENT_ROW_METRICS.paddingHorizontal,
        paddingVertical: RECENT_ROW_METRICS.paddingVertical,
      }}
      className="flex-row items-center justify-between rounded-xl active:bg-slate-50"
    >
      {/* LEFT: Compact circular avatar */}
      <View className="flex-1 flex-row items-center gap-3 pr-2">
        {call.avatar ? (
          <Image
            source={{ uri: call.avatar }}
            style={{
              width: RECENT_ROW_METRICS.avatarSize,
              height: RECENT_ROW_METRICS.avatarSize,
            }}
            className="rounded-full bg-green-100"
            resizeMode="cover"
          />
        ) : (
          <View
            style={{
              width: RECENT_ROW_METRICS.avatarSize,
              height: RECENT_ROW_METRICS.avatarSize,
            }}
            className="items-center justify-center rounded-full bg-green-100"
          >
            <Text
              style={{ fontSize: RECENT_ROW_METRICS.avatarFontSize }}
              className="font-bold text-green-700"
            >
              {initial}
            </Text>
          </View>
        )}

        {/* CENTER: Name + single-line call metadata */}
        <View className="flex-1 justify-center">
          <Text
            numberOfLines={1}
            style={{ fontSize: RECENT_ROW_METRICS.titleSize }}
            className={`font-semibold ${
              isMissed ? 'text-red-600' : 'text-[#111827]'
            }`}
          >
            {call.name}
          </Text>

          <View className="mt-1 flex-row items-center gap-1.5">
            {call.sim ? (
              <View className="h-4 min-w-[16px] items-center justify-center rounded border border-slate-300 px-1">
                <Text className="text-[10px] font-bold leading-3 text-[#64748B]">
                  {call.sim}
                </Text>
              </View>
            ) : null}

            {call.isHd ? (
              <View className="h-4 items-center justify-center rounded bg-[#F1F5F9] px-1">
                <Text className="text-[10px] font-bold leading-3 text-[#64748B]">
                  HD
                </Text>
              </View>
            ) : null}

            <CallStatusIcon type={call.type} />

            <Text
              numberOfLines={1}
              style={{ fontSize: RECENT_ROW_METRICS.metaSize }}
              className="flex-1 text-[#64748B]"
            >
              {call.time}
              {call.duration ? ` · ${call.duration}` : ''}
            </Text>
          </View>
        </View>
      </View>

      {/* RIGHT: Easy-to-tap green phone icon */}
      <Pressable
        onPress={() => onPressCall?.(call)}
        hitSlop={6}
        accessibilityRole="button"
        accessibilityLabel={`Call ${call.name}`}
        className="h-11 w-11 items-center justify-center rounded-full active:bg-green-50"
      >
        <Phone
          size={RECENT_ROW_METRICS.callIconSize}
          color={COLORS.accentDark}
        />
      </Pressable>
    </Pressable>
  );
}
