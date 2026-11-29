import React from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import {
  Phone,
  PhoneIncoming,
  PhoneMissed,
  PhoneOutgoing,
} from 'lucide-react-native';
import { COLORS, RECENT_ROW_METRICS } from '../../constants/layout';
import { useAppPreferences } from '../../context/AppPreferencesContext';

function CallStatusIcon({ type, accentColor }) {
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
        color={accentColor}
      />
    );
  }
  return (
    <PhoneIncoming
      size={RECENT_ROW_METRICS.statusIconSize}
      color={accentColor}
    />
  );
}

/**
 * Compact flat call-history row respecting active theme & accent color.
 */
export default function CallLogRow({ call, onPressCall, onPressRow }) {
  const { theme } = useAppPreferences();
  const initial = (call.name || '?').trim().charAt(0).toUpperCase();
  const isMissed = call.type === 'missed';

  return (
    <Pressable
      onPress={() => onPressRow?.(call)}
      style={({ pressed }) => ({
        minHeight: RECENT_ROW_METRICS.minHeight,
        paddingHorizontal: RECENT_ROW_METRICS.paddingHorizontal,
        paddingVertical: RECENT_ROW_METRICS.paddingVertical,
        backgroundColor: pressed ? theme.pressed : 'transparent',
      })}
      className="flex-row items-center justify-between rounded-xl"
    >
      {/* LEFT: Compact circular avatar */}
      <View className="flex-1 flex-row items-center gap-3 pr-2">
        {call.avatar ? (
          <Image
            source={{ uri: call.avatar }}
            style={{
              width: RECENT_ROW_METRICS.avatarSize,
              height: RECENT_ROW_METRICS.avatarSize,
              backgroundColor: theme.accentSoft,
            }}
            className="rounded-full"
            resizeMode="cover"
          />
        ) : (
          <View
            style={{
              width: RECENT_ROW_METRICS.avatarSize,
              height: RECENT_ROW_METRICS.avatarSize,
              backgroundColor: theme.accentSoft,
            }}
            className="items-center justify-center rounded-full"
          >
            <Text
              style={{
                fontSize: RECENT_ROW_METRICS.avatarFontSize,
                color: theme.accent,
              }}
              className="font-bold"
            >
              {initial}
            </Text>
          </View>
        )}

        {/* CENTER: Name + single-line call metadata */}
        <View className="flex-1 justify-center">
          <Text
            numberOfLines={1}
            style={{
              fontSize: RECENT_ROW_METRICS.titleSize,
              color: isMissed ? COLORS.danger : theme.textPrimary,
            }}
            className="font-semibold"
          >
            {call.name}
          </Text>

          <View className="mt-1 flex-row items-center gap-1.5">
            {call.sim ? (
              <View
                style={{ borderColor: theme.divider }}
                className="h-4 min-w-[16px] items-center justify-center rounded border px-1"
              >
                <Text
                  style={{ color: theme.textSecondary }}
                  className="text-[10px] font-bold leading-3"
                >
                  {call.sim}
                </Text>
              </View>
            ) : null}

            {call.isHd ? (
              <View
                style={{ backgroundColor: theme.surfaceSecondary }}
                className="h-4 items-center justify-center rounded px-1"
              >
                <Text
                  style={{ color: theme.textSecondary }}
                  className="text-[10px] font-bold leading-3"
                >
                  HD
                </Text>
              </View>
            ) : null}

            <CallStatusIcon type={call.type} accentColor={theme.accent} />

            <Text
              numberOfLines={1}
              style={{
                fontSize: RECENT_ROW_METRICS.metaSize,
                color: theme.textSecondary,
              }}
              className="flex-1"
            >
              {call.time}
              {call.duration ? ` · ${call.duration}` : ''}
            </Text>
          </View>
        </View>
      </View>

      {/* RIGHT: Easy-to-tap themed phone icon */}
      <Pressable
        onPress={() => onPressCall?.(call)}
        hitSlop={6}
        accessibilityRole="button"
        accessibilityLabel={`Call ${call.name}`}
        style={({ pressed }) => ({
          backgroundColor: pressed ? theme.accentSoft : 'transparent',
        })}
        className="h-11 w-11 items-center justify-center rounded-full"
      >
        <Phone size={RECENT_ROW_METRICS.callIconSize} color={theme.accent} />
      </Pressable>
    </Pressable>
  );
}
