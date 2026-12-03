import React, { useCallback, useEffect, useRef } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  interpolate,
  interpolateColor,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import {
  ChevronDown,
  Clock,
  MessageCircle,
  Phone,
  PhoneIncoming,
  PhoneMissed,
  PhoneOutgoing,
  Star,
  User,
  UserPlus,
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

const ACTION_PANEL_HEIGHT = 94;
const EXPAND_TIMING_OPEN = {
  duration: 230,
  easing: Easing.out(Easing.cubic),
};
const EXPAND_TIMING_CLOSE = {
  duration: 185,
  easing: Easing.inOut(Easing.cubic),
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
      color="#38BDF8"
    />
  );
}

/**
 * Compact Recent Calls card that expands smoothly downward on tap to reveal
 * View Contact / Add Contact, Message, History, and Add/Remove Favorites actions,
 * while retaining optional horizontal swipe-to-Call / swipe-to-Message gestures when collapsed.
 */
const CallLogRow = React.memo(
  function CallLogRow({
    call,
    isExpanded = false,
    isFavorite = false,
    isCardOpen = false,
    onToggleExpand,
    onSwipeBegin,
    onOpenChange,
    onPressCall,
    onPressMessage,
    onPressViewContact,
    onPressAddContact,
    onPressHistory,
    onPressToggleFavorite,
  }) {
    const { theme, preferences } = useAppPreferences();
    const isDark = theme.isDark;
    const displayLabel = call.name || call.number || 'Unknown';
    const initial = displayLabel.trim().charAt(0).toUpperCase() || '?';
    const isMissed = call.type === 'missed';
    const hapticsEnabled = preferences?.dialerHapticsEnabled !== false;

    const lastActionAtRef = useRef(0);
    const guardAction = useCallback((fn) => {
      const now = Date.now();
      if (now - lastActionAtRef.current < 320) return;
      lastActionAtRef.current = now;
      fn?.();
    }, []);

    // Swipe shared values (used while collapsed)
    const translateX = useSharedValue(0);
    const dragStartX = useSharedValue(0);
    const thresholdX = useSharedValue(118);
    const maxDragX = useSharedValue(296);
    const crossedThreshold = useSharedValue(false);
    const hasFired = useSharedValue(false);

    // Expansion shared value (0 = collapsed, 1 = expanded)
    const expandProgress = useSharedValue(isExpanded ? 1 : 0);

    useEffect(() => {
      expandProgress.value = withTiming(
        isExpanded ? 1 : 0,
        isExpanded ? EXPAND_TIMING_OPEN : EXPAND_TIMING_CLOSE
      );
      if (isExpanded && translateX.value !== 0) {
        translateX.value = withSpring(0, SPRING_CONFIG);
      }
    }, [isExpanded, expandProgress, translateX]);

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
      .enabled(!isExpanded)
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

    const inactiveBorder = theme.divider;
    const activeBorder = '#22D3EE';
    const inactiveSurface = theme.surface;
    const expandedSurface = isDark ? '#151C26' : theme.surface;

    const cardContainerAnimatedStyle = useAnimatedStyle(() => ({
      transform: [{ translateX: translateX.value }],
      borderColor: interpolateColor(
        expandProgress.value,
        [0, 1],
        [inactiveBorder, activeBorder]
      ),
      backgroundColor: interpolateColor(
        expandProgress.value,
        [0, 1],
        [inactiveSurface, expandedSurface]
      ),
      shadowOpacity: interpolate(expandProgress.value, [0, 1], [0, 0.34]),
      elevation: interpolate(expandProgress.value, [0, 1], [0, 6]),
    }));

    const panelContainerAnimatedStyle = useAnimatedStyle(() => ({
      height: expandProgress.value * ACTION_PANEL_HEIGHT,
      opacity: interpolate(expandProgress.value, [0.1, 0.85], [0, 1], 'clamp'),
    }));

    const panelContentAnimatedStyle = useAnimatedStyle(() => ({
      opacity: interpolate(expandProgress.value, [0.22, 1], [0, 1], 'clamp'),
      transform: [
        {
          translateY: interpolate(
            expandProgress.value,
            [0, 1],
            [-10, 0],
            'clamp'
          ),
        },
      ],
    }));

    const chevronAnimatedStyle = useAnimatedStyle(() => ({
      transform: [
        {
          rotate: `${interpolate(expandProgress.value, [0, 1], [0, 180])}deg`,
        },
      ],
    }));

    // Left swipe underlay (Swipe Right -> Call)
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

    // Right swipe underlay (Swipe Left -> Message)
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

    const handleCardHeaderPress = useCallback(() => {
      if (isCardOpen) {
        translateX.value = withSpring(0, SPRING_CONFIG);
        onOpenChange?.(call.id, false);
        return;
      }
      guardAction(() => onToggleExpand?.(call.id));
    }, [isCardOpen, translateX, onOpenChange, call.id, guardAction, onToggleExpand]);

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
    const isSavedContact = Boolean(call.isSavedContact);

    const tileBg = isDark ? '#1A2432' : theme.surfaceSecondary;
    const tileBorder = isDark ? '#2B3B4E' : theme.divider;
    const tileTextColor = isDark ? '#F1F5F9' : theme.textPrimary;

    return (
      <View
        onLayout={handleCardLayout}
        style={{ borderRadius: RECENT_ROW_METRICS.borderRadius }}
        className="relative overflow-hidden"
      >
        {/* LEFT UNDERLAY: Swipe Right -> Call */}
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

        {/* RIGHT UNDERLAY: Swipe Left -> Message */}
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

        {/* FOREGROUND EXPANDABLE CARD */}
        <GestureDetector gesture={panGesture}>
          <Animated.View
            style={[
              cardContainerAnimatedStyle,
              {
                zIndex: 2,
                borderRadius: RECENT_ROW_METRICS.borderRadius,
                borderWidth: isExpanded ? 1.5 : 1,
                shadowColor: '#22D3EE',
                shadowOffset: { width: 0, height: 0 },
                shadowRadius: 10,
                overflow: 'hidden',
              },
            ]}
          >
            {/* COMPACT COLLAPSED / HEADER AREA */}
            <Pressable
              onPress={handleCardHeaderPress}
              accessibilityRole="button"
              accessibilityState={{ expanded: isExpanded }}
              accessibilityLabel={`${displayLabel}, ${typeLabel}. Tap to ${isExpanded ? 'collapse' : 'expand'} actions`}
              className="active:opacity-90"
            >
              <View
                style={{
                  minHeight: RECENT_ROW_METRICS.minHeight,
                  paddingHorizontal: RECENT_ROW_METRICS.paddingHorizontal,
                  paddingVertical: RECENT_ROW_METRICS.paddingVertical,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                {/* LEFT + MIDDLE: Circular Avatar & Compact Two-Line Info */}
                <View className="min-w-0 flex-1 flex-row items-center gap-3 pr-2">
                  <View
                    style={{
                      width: RECENT_ROW_METRICS.avatarSize,
                      height: RECENT_ROW_METRICS.avatarSize,
                      borderRadius: avatarRadius,
                      backgroundColor: theme.accentSoft,
                      borderColor: isExpanded
                        ? 'rgba(34, 211, 238, 0.55)'
                        : theme.divider,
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
                      {displayLabel}
                    </Text>

                    <View className="mt-1 min-w-0 flex-row items-center gap-1.5">
                      <CallStatusIcon
                        type={call.type}
                        accentColor={theme.accent}
                      />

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
                          className="shrink-0 items-center justify-center rounded border px-1.5"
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
                          className="shrink-0 items-center justify-center rounded px-1.5"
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

                {/* RIGHT: Subtle Expand/Collapse Indicator (No permanent Call/Message buttons) */}
                <Animated.View
                  style={[
                    chevronAnimatedStyle,
                    {
                      width: 28,
                      height: 28,
                      alignItems: 'center',
                      justifyContent: 'center',
                    },
                  ]}
                >
                  <ChevronDown
                    size={18}
                    color={isExpanded ? '#38BDF8' : theme.textSecondary}
                    strokeWidth={2.2}
                  />
                </Animated.View>
              </View>
            </Pressable>

            {/* EXPANDABLE IN-CARD ACTION PANEL (4 EQUAL-WIDTH BUTTONS) */}
            <Animated.View
              style={[panelContainerAnimatedStyle, { overflow: 'hidden' }]}
              pointerEvents={isExpanded ? 'auto' : 'none'}
            >
              <View
                style={{
                  height: 1,
                  marginHorizontal: RECENT_ROW_METRICS.paddingHorizontal,
                  backgroundColor: isDark
                    ? 'rgba(56, 189, 248, 0.16)'
                    : theme.divider,
                }}
              />

              <Animated.View
                style={[
                  panelContentAnimatedStyle,
                  {
                    flexDirection: 'row',
                    gap: 7,
                    paddingHorizontal: RECENT_ROW_METRICS.paddingHorizontal,
                    paddingTop: 10,
                    paddingBottom: 11,
                    height: ACTION_PANEL_HEIGHT - 1,
                  },
                ]}
              >
                {/* Option 1: View Contact (Saved) OR Add Contact (Unknown) */}
                <Pressable
                  onPress={(e) => {
                    e?.stopPropagation?.();
                    guardAction(() =>
                      isSavedContact
                        ? onPressViewContact?.(call)
                        : onPressAddContact?.(call)
                    );
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={
                    isSavedContact ? 'View Contact' : 'Add Contact'
                  }
                  style={{
                    flex: 1,
                    backgroundColor: tileBg,
                    borderWidth: 1,
                    borderColor: tileBorder,
                    borderRadius: 14,
                    alignItems: 'center',
                    justifyContent: 'center',
                    paddingHorizontal: 4,
                    gap: 5,
                  }}
                  className="active:opacity-80"
                >
                  {isSavedContact ? (
                    <User size={19} color="#38BDF8" strokeWidth={2.1} />
                  ) : (
                    <UserPlus size={19} color="#38BDF8" strokeWidth={2.1} />
                  )}
                  <Text
                    numberOfLines={2}
                    style={{ color: tileTextColor }}
                    className="text-center text-[10.5px] font-semibold leading-[13px]"
                  >
                    {isSavedContact ? 'View Contact' : 'Add Contact'}
                  </Text>
                </Pressable>

                {/* Option 2: Message */}
                <Pressable
                  onPress={(e) => {
                    e?.stopPropagation?.();
                    guardAction(() => onPressMessage?.(call));
                  }}
                  accessibilityRole="button"
                  accessibilityLabel="Message"
                  style={{
                    flex: 1,
                    backgroundColor: tileBg,
                    borderWidth: 1,
                    borderColor: tileBorder,
                    borderRadius: 14,
                    alignItems: 'center',
                    justifyContent: 'center',
                    paddingHorizontal: 4,
                    gap: 5,
                  }}
                  className="active:opacity-80"
                >
                  <MessageCircle size={19} color="#22D3EE" strokeWidth={2.1} />
                  <Text
                    numberOfLines={2}
                    style={{ color: tileTextColor }}
                    className="text-center text-[10.5px] font-semibold leading-[13px]"
                  >
                    Message
                  </Text>
                </Pressable>

                {/* Option 3: History */}
                <Pressable
                  onPress={(e) => {
                    e?.stopPropagation?.();
                    guardAction(() => onPressHistory?.(call));
                  }}
                  accessibilityRole="button"
                  accessibilityLabel="History"
                  style={{
                    flex: 1,
                    backgroundColor: tileBg,
                    borderWidth: 1,
                    borderColor: tileBorder,
                    borderRadius: 14,
                    alignItems: 'center',
                    justifyContent: 'center',
                    paddingHorizontal: 4,
                    gap: 5,
                  }}
                  className="active:opacity-80"
                >
                  <Clock size={19} color="#38BDF8" strokeWidth={2.1} />
                  <Text
                    numberOfLines={2}
                    style={{ color: tileTextColor }}
                    className="text-center text-[10.5px] font-semibold leading-[13px]"
                  >
                    History
                  </Text>
                </Pressable>

                {/* Option 4: Add to Favorites / Remove from Favorites */}
                <Pressable
                  onPress={(e) => {
                    e?.stopPropagation?.();
                    guardAction(() => onPressToggleFavorite?.(call));
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={
                    isFavorite ? 'Remove from Favorites' : 'Add to Favorites'
                  }
                  style={{
                    flex: 1,
                    backgroundColor: tileBg,
                    borderWidth: 1,
                    borderColor: isFavorite
                      ? 'rgba(245, 158, 11, 0.55)'
                      : tileBorder,
                    borderRadius: 14,
                    alignItems: 'center',
                    justifyContent: 'center',
                    paddingHorizontal: 4,
                    gap: 5,
                  }}
                  className="active:opacity-80"
                >
                  <Star
                    size={19}
                    color={isFavorite ? '#F59E0B' : '#38BDF8'}
                    fill={isFavorite ? '#F59E0B' : 'none'}
                    strokeWidth={2.1}
                  />
                  <Text
                    numberOfLines={2}
                    style={{ color: tileTextColor }}
                    className="text-center text-[10px] font-semibold leading-[12.5px]"
                  >
                    {isFavorite ? 'Remove from Favorites' : 'Add to Favorites'}
                  </Text>
                </Pressable>
              </Animated.View>
            </Animated.View>
          </Animated.View>
        </GestureDetector>
      </View>
    );
  },
  (prev, next) =>
    prev.isExpanded === next.isExpanded &&
    prev.isFavorite === next.isFavorite &&
    prev.isCardOpen === next.isCardOpen &&
    prev.call.id === next.call.id &&
    prev.call.contactId === next.call.contactId &&
    prev.call.isSavedContact === next.call.isSavedContact &&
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
