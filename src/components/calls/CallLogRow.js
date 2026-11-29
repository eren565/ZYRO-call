import React, { useCallback, useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  interpolate,
  interpolateColor,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import {
  MessageCircle,
  Phone,
  PhoneIncoming,
  PhoneMissed,
  PhoneOutgoing,
} from 'lucide-react-native';
import {
  COLORS,
  RECENT_ROW_METRICS,
  RECENT_SWIPE_CONFIG,
} from '../../constants/layout';
import { useAppPreferences } from '../../context/AppPreferencesContext';

const SPRING_CONFIG = {
  damping: 22,
  stiffness: 235,
  mass: 0.8,
  overshootClamping: false,
};

function getCallTypeLabel(type) {
  switch (type) {
    case 'missed':
      return 'Missed';
    case 'outgoing':
      return 'Outgoing';
    case 'cancelled':
      return 'Cancelled';
    default:
      return 'Incoming';
  }
}

function CallStatusIcon({ type, accentColor }) {
  if (type === 'missed') {
    return (
      <PhoneMissed
        size={RECENT_ROW_METRICS.statusIconSize}
        color={COLORS.danger}
      />
    );
  }
  if (type === 'cancelled') {
    return (
      <PhoneOutgoing
        size={RECENT_ROW_METRICS.statusIconSize}
        color="#F59E0B"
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
 * Balanced, spacious Recent Calls card with:
 * - Normal state: circular avatar, aligned name + metadata, filled circular blue Message & green Call buttons
 * - Swipe state: card slides over an expanding rounded action panel behind it
 *   - Swipe Right: RED -> GREEN -> Call
 *   - Swipe Left: RED -> PURPLE -> BLUE -> Message
 */
const CallLogRow = React.memo(
  function CallLogRow({
    call,
    isCardOpen = false,
    onSwipeBegin,
    onOpenChange,
    onPressCall,
    onPressMessage,
    onPressRow,
  }) {
    const { theme, preferences } = useAppPreferences();
    const initial = (call.name || '?').trim().charAt(0).toUpperCase();
    const isMissed = call.type === 'missed';
    const hapticsEnabled = preferences?.dialerHapticsEnabled !== false;

    const translateX = useSharedValue(0);
    const dragStartX = useSharedValue(0);
    const thresholdX = useSharedValue(118);
    const maxDragX = useSharedValue(296);
    const crossedThreshold = useSharedValue(false);
    const hasFired = useSharedValue(false);

    useEffect(() => {
      if (!isCardOpen && translateX.value !== 0) {
        translateX.value = withSpring(0, SPRING_CONFIG);
      }
    }, [isCardOpen, translateX]);

    const handleCardLayout = useCallback(
      (event) => {
        const measured = event?.nativeEvent?.layout?.width;
        if (measured && measured > 0) {
          const maxSwipe = Math.min(
            RECENT_SWIPE_CONFIG.maxMaxSwipeDistance,
            Math.max(
              RECENT_SWIPE_CONFIG.minMaxSwipeDistance,
              measured * RECENT_SWIPE_CONFIG.maxSwipeRatio
            )
          );
          const ratio = Math.min(
            RECENT_SWIPE_CONFIG.maxActivationRatio,
            Math.max(
              RECENT_SWIPE_CONFIG.minActivationRatio,
              RECENT_SWIPE_CONFIG.activationRatio
            )
          );
          maxDragX.value = maxSwipe;
          thresholdX.value = maxSwipe * ratio;
        }
      },
      [thresholdX, maxDragX]
    );

    const triggerHapticTick = useCallback(() => {
      if (!hapticsEnabled) return;
      Haptics.selectionAsync().catch(() => {});
    }, [hapticsEnabled]);

    const notifySwipeBegin = useCallback(() => {
      onSwipeBegin?.(call.id);
    }, [call.id, onSwipeBegin]);

    const notifyOpenState = useCallback(
      (open) => {
        onOpenChange?.(call.id, open);
      },
      [call.id, onOpenChange]
    );

    const triggerCallAction = useCallback(() => {
      onOpenChange?.(call.id, false);
      onPressCall?.(call);
    }, [call, onOpenChange, onPressCall]);

    const triggerMessageAction = useCallback(() => {
      onOpenChange?.(call.id, false);
      onPressMessage?.(call);
    }, [call, onOpenChange, onPressMessage]);

    const panGesture = Gesture.Pan()
      .activeOffsetX(RECENT_SWIPE_CONFIG.panActiveOffsetX)
      .failOffsetY(RECENT_SWIPE_CONFIG.panFailOffsetY)
      .onStart(() => {
        dragStartX.value = translateX.value;
        crossedThreshold.value = false;
        hasFired.value = false;
        runOnJS(notifySwipeBegin)();
      })
      .onUpdate((event) => {
        const threshold = thresholdX.value;
        const maxPull = maxDragX.value;
        const raw = dragStartX.value + event.translationX;

        let next = raw;
        if (raw > threshold) {
          next = threshold + (raw - threshold) * 0.35;
        } else if (raw < -threshold) {
          next = -threshold + (raw + threshold) * 0.35;
        }

        translateX.value = Math.max(-maxPull, Math.min(maxPull, next));

        const past = Math.abs(translateX.value) >= threshold;
        if (past && !crossedThreshold.value) {
          crossedThreshold.value = true;
          runOnJS(triggerHapticTick)();
        } else if (!past && crossedThreshold.value) {
          crossedThreshold.value = false;
        }
      })
      .onEnd(() => {
        const threshold = thresholdX.value;
        const current = translateX.value;

        if (!hasFired.value && current >= threshold) {
          hasFired.value = true;
          translateX.value = withSpring(0, SPRING_CONFIG);
          runOnJS(triggerCallAction)();
          return;
        }

        if (!hasFired.value && current <= -threshold) {
          hasFired.value = true;
          translateX.value = withSpring(0, SPRING_CONFIG);
          runOnJS(triggerMessageAction)();
          return;
        }

        translateX.value = withSpring(0, SPRING_CONFIG);
        runOnJS(notifyOpenState)(false);
      })
      .onFinalize((_event, success) => {
        if (!success && !hasFired.value) {
          translateX.value = withSpring(0, SPRING_CONFIG);
          runOnJS(notifyOpenState)(false);
        }
      });

    const cardAnimatedStyle = useAnimatedStyle(() => ({
      transform: [{ translateX: translateX.value }],
    }));

    // Left panel (Swipe Right -> Call): RED -> Intermediate Red -> Intermediate Green -> GREEN
    const leftActionStyle = useAnimatedStyle(() => {
      const tx = translateX.value;
      const progress = Math.max(0, Math.min(1, tx / thresholdX.value));
      const backgroundColor = interpolateColor(
        progress,
        RECENT_SWIPE_CONFIG.progressStops,
        RECENT_SWIPE_CONFIG.callColors
      );
      return {
        opacity: tx > 2 ? 1 : 0,
        width: tx > 0 ? tx + 22 : 0,
        backgroundColor,
      };
    });

    const leftIconScaleStyle = useAnimatedStyle(() => {
      const tx = Math.max(0, translateX.value);
      const progress = Math.min(1, tx / thresholdX.value);
      return {
        opacity: interpolate(tx, [16, 44], [0, 1], 'clamp'),
        transform: [
          {
            scale: interpolate(
              progress,
              [0, 0.5, 1],
              [0.8, 0.96, 1.14],
              'clamp'
            ),
          },
        ],
      };
    });

    // Right panel (Swipe Left -> Message): RED -> Pink -> Purple -> Indigo -> BLUE
    const rightActionStyle = useAnimatedStyle(() => {
      const tx = translateX.value;
      const progress = Math.max(0, Math.min(1, -tx / thresholdX.value));
      const backgroundColor = interpolateColor(
        progress,
        RECENT_SWIPE_CONFIG.progressStops,
        RECENT_SWIPE_CONFIG.messageColors
      );
      return {
        opacity: tx < -2 ? 1 : 0,
        width: tx < 0 ? -tx + 22 : 0,
        backgroundColor,
      };
    });

    const rightIconScaleStyle = useAnimatedStyle(() => {
      const tx = Math.max(0, -translateX.value);
      const progress = Math.min(1, tx / thresholdX.value);
      return {
        opacity: interpolate(tx, [16, 44], [0, 1], 'clamp'),
        transform: [
          {
            scale: interpolate(
              progress,
              [0, 0.5, 1],
              [0.8, 0.96, 1.14],
              'clamp'
            ),
          },
        ],
      };
    });

    const handleCardBodyPress = useCallback(() => {
      if (isCardOpen) {
        translateX.value = withSpring(0, SPRING_CONFIG);
        onOpenChange?.(call.id, false);
        return;
      }
      onPressRow?.(call);
    }, [isCardOpen, translateX, onOpenChange, onPressRow, call]);

    const handleQuickCallPress = useCallback(() => {
      translateX.value = withSpring(0, SPRING_CONFIG);
      triggerCallAction();
    }, [translateX, triggerCallAction]);

    const handleQuickMessagePress = useCallback(() => {
      translateX.value = withSpring(0, SPRING_CONFIG);
      triggerMessageAction();
    }, [translateX, triggerMessageAction]);

    // Priority: Real contact photo (avatarUri) > ZYRO avatar (avatarSource) > Fallback avatar > Initial
    const avatarSource = call.avatarUri
      ? { uri: call.avatarUri }
      : call.avatarSource
        ? call.avatarSource
        : call.avatar
          ? { uri: call.avatar }
          : null;

    const typeLabel = getCallTypeLabel(call.type);
    const avatarRadius = RECENT_ROW_METRICS.avatarSize / 2;

    return (
      <View
        onLayout={handleCardLayout}
        style={{ borderRadius: RECENT_ROW_METRICS.borderRadius }}
        className="relative overflow-hidden"
      >
        {/* LEFT UNDERLAY: Revealed on Swipe Right (RED -> GREEN Call Action) */}
        <Animated.View
          style={[
            leftActionStyle,
            {
              position: 'absolute',
              top: 0,
              bottom: 0,
              left: 0,
              zIndex: 1,
              borderRadius: RECENT_ROW_METRICS.borderRadius,
              paddingRight: 22,
              alignItems: 'center',
              justifyContent: 'center',
            },
          ]}
        >
          <Animated.View
            style={leftIconScaleStyle}
            className="items-center justify-center"
          >
            <Phone size={24} color="#FFFFFF" strokeWidth={2.3} />
          </Animated.View>
        </Animated.View>

        {/* RIGHT UNDERLAY: Revealed on Swipe Left (RED -> PURPLE -> BLUE Message Action) */}
        <Animated.View
          style={[
            rightActionStyle,
            {
              position: 'absolute',
              top: 0,
              bottom: 0,
              right: 0,
              zIndex: 1,
              borderRadius: RECENT_ROW_METRICS.borderRadius,
              paddingLeft: 22,
              alignItems: 'center',
              justifyContent: 'center',
            },
          ]}
        >
          <Animated.View
            style={rightIconScaleStyle}
            className="items-center justify-center"
          >
            <MessageCircle size={24} color="#FFFFFF" strokeWidth={2.3} />
          </Animated.View>
        </Animated.View>

        {/* FOREGROUND SLIDING CONTACT CARD */}
        <GestureDetector gesture={panGesture}>
          <Animated.View
            style={[
              cardAnimatedStyle,
              {
                zIndex: 2,
                backgroundColor: theme.surface,
                borderColor: theme.divider,
                borderRadius: RECENT_ROW_METRICS.borderRadius,
                borderWidth: 1,
              },
            ]}
          >
            <Pressable
              onPress={handleCardBodyPress}
              className="active:opacity-90"
            >
              <View
                style={{
                  minHeight: RECENT_ROW_METRICS.minHeight,
                  paddingHorizontal: RECENT_ROW_METRICS.paddingHorizontal,
                  paddingVertical: RECENT_ROW_METRICS.paddingVertical,
                  borderRadius: RECENT_ROW_METRICS.borderRadius,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                {/* LEFT + MIDDLE: Circular Avatar & Two-Line Compact Contact Details */}
                <View className="min-w-0 flex-1 flex-row items-center gap-2.5 pr-1.5">
                  <View
                    style={{
                      width: RECENT_ROW_METRICS.avatarSize,
                      height: RECENT_ROW_METRICS.avatarSize,
                      borderRadius: avatarRadius,
                      backgroundColor: theme.accentSoft,
                      borderColor: theme.divider,
                      borderWidth: 1,
                      overflow: 'hidden',
                    }}
                    className="shrink-0 items-center justify-center"
                  >
                    {avatarSource ? (
                      <Image
                        source={avatarSource}
                        recyclingKey={String(call.id)}
                        cachePolicy="memory-disk"
                        contentFit="cover"
                        style={{
                          width: RECENT_ROW_METRICS.avatarSize,
                          height: RECENT_ROW_METRICS.avatarSize,
                        }}
                      />
                    ) : (
                      <Text
                        style={{
                          fontSize: RECENT_ROW_METRICS.avatarFontSize,
                          color: theme.accent,
                        }}
                        className="font-bold"
                      >
                        {initial}
                      </Text>
                    )}
                  </View>

                  <View className="min-w-0 flex-1 justify-center">
                    <Text
                      numberOfLines={1}
                      ellipsizeMode="tail"
                      style={{
                        fontSize: RECENT_ROW_METRICS.titleSize,
                        lineHeight: 20,
                        color: isMissed ? COLORS.danger : theme.textPrimary,
                      }}
                      className="font-bold"
                    >
                      {call.name}
                    </Text>

                    {/* Line 2: Call icon + Status + SIM + HD + Time · Duration on ONE line */}
                    <View className="mt-1 min-w-0 flex-row items-center gap-1">
                      <CallStatusIcon type={call.type} accentColor={theme.accent} />

                      <Text
                        numberOfLines={1}
                        style={{
                          fontSize: RECENT_ROW_METRICS.statusTextSize,
                          lineHeight: 16,
                          color: isMissed ? COLORS.danger : theme.textSecondary,
                        }}
                        className="shrink-0 font-semibold"
                      >
                        {typeLabel}
                      </Text>

                      {call.sim ? (
                        <View
                          style={{
                            height: RECENT_ROW_METRICS.badgeHeight,
                            borderColor: theme.divider,
                            backgroundColor: theme.surfaceSecondary,
                          }}
                          className="shrink-0 items-center justify-center rounded border px-1"
                        >
                          <Text
                            style={{ color: theme.textSecondary }}
                            className="text-[9.5px] font-bold leading-3"
                          >
                            SIM {call.sim}
                          </Text>
                        </View>
                      ) : null}

                      {call.isHd ? (
                        <View
                          style={{
                            height: RECENT_ROW_METRICS.badgeHeight,
                            backgroundColor: theme.accentSoft,
                          }}
                          className="shrink-0 items-center justify-center rounded px-1"
                        >
                          <Text
                            style={{ color: theme.accent }}
                            className="text-[9.5px] font-bold leading-3"
                          >
                            HD
                          </Text>
                        </View>
                      ) : null}

                      <Text
                        numberOfLines={1}
                        ellipsizeMode="tail"
                        style={{
                          fontSize: RECENT_ROW_METRICS.metaSize,
                          lineHeight: 16,
                          color: theme.textSecondary,
                        }}
                        className="min-w-0 flex-1"
                      >
                        {call.time}
                        {call.duration ? ` · ${call.duration}` : ''}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* RIGHT: Filled Circular Message (#0EA5E9) & Call (#16A34A) Buttons */}
                <View
                  style={{ gap: RECENT_ROW_METRICS.actionGap }}
                  className="shrink-0 flex-row items-center"
                >
                  <Pressable
                    onPress={handleQuickMessagePress}
                    hitSlop={4}
                    accessibilityRole="button"
                    accessibilityLabel={`Message ${call.name}`}
                    className="active:opacity-80"
                  >
                    <View
                      style={{
                        width: RECENT_ROW_METRICS.actionButtonSize,
                        height: RECENT_ROW_METRICS.actionButtonSize,
                        borderRadius: RECENT_ROW_METRICS.actionButtonSize / 2,
                        backgroundColor: '#0EA5E9',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <MessageCircle
                        size={RECENT_ROW_METRICS.callIconSize}
                        color="#FFFFFF"
                        strokeWidth={2.2}
                      />
                    </View>
                  </Pressable>

                  <Pressable
                    onPress={handleQuickCallPress}
                    hitSlop={4}
                    accessibilityRole="button"
                    accessibilityLabel={`Call ${call.name}`}
                    className="active:opacity-80"
                  >
                    <View
                      style={{
                        width: RECENT_ROW_METRICS.actionButtonSize,
                        height: RECENT_ROW_METRICS.actionButtonSize,
                        borderRadius: RECENT_ROW_METRICS.actionButtonSize / 2,
                        backgroundColor: '#16A34A',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Phone
                        size={RECENT_ROW_METRICS.callIconSize}
                        color="#FFFFFF"
                        strokeWidth={2.2}
                      />
                    </View>
                  </Pressable>
                </View>
              </View>
            </Pressable>
          </Animated.View>
        </GestureDetector>
      </View>
    );
  },
  (prev, next) =>
    prev.isCardOpen === next.isCardOpen &&
    prev.call.id === next.call.id &&
    prev.call.contactId === next.call.contactId &&
    prev.call.name === next.call.name &&
    prev.call.number === next.call.number &&
    prev.call.type === next.call.type &&
    prev.call.time === next.call.time &&
    prev.call.duration === next.call.duration &&
    prev.call.sim === next.call.sim &&
    prev.call.isHd === next.call.isHd &&
    prev.call.avatarUri === next.call.avatarUri &&
    prev.call.avatarSource === next.call.avatarSource &&
    prev.call.avatar === next.call.avatar
);

export default CallLogRow;
