import React, { useCallback, useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { MessageCircle, Phone } from 'lucide-react-native';
import { RECENT_ROW_METRICS } from '../../constants/layout';

const SWIPE_ACTIONS_WIDTH = 144;
const SWIPE_MAX_LEFT = 160;
const SWIPE_OPEN_THRESHOLD = 52;
const SWIPE_VELOCITY_THRESHOLD = 320;

const SPRING_CONFIG = {
  damping: 22,
  stiffness: 250,
  mass: 0.78,
  overshootClamping: true,
};

/**
 * Contact list card matching ZYRO Recent Calls card metrics, supporting smooth left-swipe
 * to reveal Call and Message actions while keeping normal taps routed to Contact Profile.
 */
const SwipeableContactRow = React.memo(
  function SwipeableContactRow({
    contact,
    theme,
    isOpen = false,
    hapticsEnabled = true,
    onSwipeBegin,
    onOpenChange,
    onPressProfile,
    onPressCall,
    onPressMessage,
  }) {
    const primaryNumber = contact.phones?.[0]?.number || '';
    const avatarSource = contact.imageUri
      ? { uri: contact.imageUri }
      : contact.assignedAvatarSource || null;
    const initial = (contact.name?.charAt(0) || '?').toUpperCase();
    const avatarRadius = RECENT_ROW_METRICS.avatarSize / 2;
    const isDark = theme.isDark;

    const translateX = useSharedValue(isOpen ? -SWIPE_ACTIONS_WIDTH : 0);
    const dragStartX = useSharedValue(0);
    const crossedThreshold = useSharedValue(false);

    useEffect(() => {
      const target = isOpen ? -SWIPE_ACTIONS_WIDTH : 0;
      if (Math.abs(translateX.value - target) > 0.5) {
        translateX.value = withSpring(target, SPRING_CONFIG);
      }
    }, [isOpen, translateX]);

    const triggerHapticTick = useCallback(() => {
      if (!hapticsEnabled) return;
      Haptics.selectionAsync().catch(() => {});
    }, [hapticsEnabled]);

    const notifySwipeBegin = useCallback(() => {
      onSwipeBegin?.(contact.id);
    }, [contact.id, onSwipeBegin]);

    const notifyOpenState = useCallback(
      (open) => {
        onOpenChange?.(contact.id, open);
      },
      [contact.id, onOpenChange]
    );

    const panGesture = Gesture.Pan()
      .activeOffsetX(isOpen ? [-10, 10] : [-14, 9999])
      .failOffsetY([-10, 10])
      .onStart(() => {
        dragStartX.value = translateX.value;
        crossedThreshold.value = Math.abs(translateX.value) >= SWIPE_OPEN_THRESHOLD;
        runOnJS(notifySwipeBegin)();
      })
      .onUpdate((event) => {
        const raw = dragStartX.value + event.translationX;
        let next = raw;
        if (raw < -SWIPE_ACTIONS_WIDTH) {
          next = -SWIPE_ACTIONS_WIDTH + (raw + SWIPE_ACTIONS_WIDTH) * 0.25;
        }
        translateX.value = Math.max(-SWIPE_MAX_LEFT, Math.min(0, next));

        const past = -translateX.value >= SWIPE_OPEN_THRESHOLD;
        if (past && !crossedThreshold.value) {
          crossedThreshold.value = true;
          runOnJS(triggerHapticTick)();
        } else if (!past && crossedThreshold.value) {
          crossedThreshold.value = false;
        }
      })
      .onEnd((event) => {
        const current = translateX.value;
        const vx = event.velocityX;
        const shouldOpen =
          vx < -SWIPE_VELOCITY_THRESHOLD ||
          (vx <= SWIPE_VELOCITY_THRESHOLD && -current >= SWIPE_OPEN_THRESHOLD);

        if (shouldOpen) {
          translateX.value = withSpring(-SWIPE_ACTIONS_WIDTH, SPRING_CONFIG);
          runOnJS(notifyOpenState)(true);
        } else {
          translateX.value = withSpring(0, SPRING_CONFIG);
          runOnJS(notifyOpenState)(false);
        }
      })
      .onFinalize((_event, success) => {
        if (!success) {
          const snapOpen = -translateX.value >= SWIPE_ACTIONS_WIDTH * 0.5;
          translateX.value = withSpring(
            snapOpen ? -SWIPE_ACTIONS_WIDTH : 0,
            SPRING_CONFIG
          );
          runOnJS(notifyOpenState)(snapOpen);
        }
      });

    const cardAnimatedStyle = useAnimatedStyle(() => ({
      transform: [{ translateX: translateX.value }],
    }));

    const actionsTrayAnimatedStyle = useAnimatedStyle(() => {
      const opened = Math.max(0, -translateX.value);
      return {
        opacity: interpolate(opened, [10, 56], [0, 1], 'clamp'),
        transform: [
          {
            scale: interpolate(opened, [10, SWIPE_ACTIONS_WIDTH], [0.9, 1], 'clamp'),
          },
        ],
      };
    });

    const handleCardPress = useCallback(() => {
      if (isOpen || Math.abs(translateX.value) > 8) {
        translateX.value = withSpring(0, SPRING_CONFIG);
        onOpenChange?.(contact.id, false);
        return;
      }
      onPressProfile?.(contact);
    }, [contact, isOpen, onOpenChange, onPressProfile, translateX]);

    return (
      <View
        style={{
          height: RECENT_ROW_METRICS.minHeight,
          borderRadius: RECENT_ROW_METRICS.borderRadius,
          backgroundColor: isDark ? '#111923' : theme.surfaceSecondary,
          overflow: 'hidden',
          position: 'relative',
        }}
      >
        {/* RIGHT UNDERLAY: Revealed Call & Message Actions */}
        <Animated.View
          pointerEvents={isOpen ? 'auto' : 'none'}
          style={[
            actionsTrayAnimatedStyle,
            {
              position: 'absolute',
              top: 0,
              bottom: 0,
              right: 0,
              width: SWIPE_ACTIONS_WIDTH,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'flex-end',
              gap: 6,
              paddingLeft: 4,
              paddingRight: 8,
              paddingVertical: 7,
              zIndex: 1,
            },
          ]}
        >
          <Pressable
            onPress={(e) => {
              e?.stopPropagation?.();
              onOpenChange?.(contact.id, false);
              onPressCall?.(contact);
            }}
            accessibilityRole="button"
            accessibilityLabel={`Call ${contact.name}`}
            style={{
              flex: 1,
              height: '100%',
              borderRadius: 14,
              backgroundColor: theme.accent,
              alignItems: 'center',
              justifyContent: 'center',
              gap: 3,
            }}
            className="active:opacity-85"
          >
            <Phone size={18} color="#FFFFFF" strokeWidth={2.2} />
            <Text
              numberOfLines={1}
              style={{
                color: '#FFFFFF',
                fontSize: 10.5,
                fontWeight: '700',
              }}
            >
              Call
            </Text>
          </Pressable>

          <Pressable
            onPress={(e) => {
              e?.stopPropagation?.();
              onOpenChange?.(contact.id, false);
              onPressMessage?.(contact);
            }}
            accessibilityRole="button"
            accessibilityLabel={`Message ${contact.name}`}
            style={{
              flex: 1,
              height: '100%',
              borderRadius: 14,
              backgroundColor: isDark ? '#152736' : theme.accentSoft,
              borderWidth: 1,
              borderColor: isDark ? '#22D3EE' : theme.accentBorder,
              alignItems: 'center',
              justifyContent: 'center',
              gap: 3,
            }}
            className="active:opacity-85"
          >
            <MessageCircle
              size={18}
              color={isDark ? '#22D3EE' : theme.accent}
              strokeWidth={2.2}
            />
            <Text
              numberOfLines={1}
              style={{
                color: isDark ? '#E0F2FE' : theme.textPrimary,
                fontSize: 10.5,
                fontWeight: '700',
              }}
            >
              Message
            </Text>
          </Pressable>
        </Animated.View>

        {/* FOREGROUND CONTACT CARD */}
        <GestureDetector gesture={panGesture}>
          <Animated.View
            style={[
              cardAnimatedStyle,
              {
                height: RECENT_ROW_METRICS.minHeight,
                borderRadius: RECENT_ROW_METRICS.borderRadius,
                borderWidth: 1,
                borderColor: theme.divider,
                backgroundColor: theme.surface,
                overflow: 'hidden',
                zIndex: 2,
              },
            ]}
          >
            <Pressable
              onPress={handleCardPress}
              accessibilityRole="button"
              accessibilityLabel={`Open ${contact.name} profile`}
              android_ripple={{ color: theme.pressed }}
              className="active:opacity-90"
            >
              <View
                style={{
                  height: RECENT_ROW_METRICS.minHeight - 2,
                  paddingHorizontal: RECENT_ROW_METRICS.paddingHorizontal,
                  paddingVertical: RECENT_ROW_METRICS.paddingVertical,
                  flexDirection: 'row',
                  alignItems: 'center',
                }}
              >
                <View
                  style={{
                    flex: 1,
                    minWidth: 0,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 12,
                  }}
                >
                  <View
                    style={{
                      width: RECENT_ROW_METRICS.avatarSize,
                      height: RECENT_ROW_METRICS.avatarSize,
                      borderRadius: avatarRadius,
                      backgroundColor: theme.accentSoft,
                      borderColor: theme.divider,
                      borderWidth: 1,
                      overflow: 'hidden',
                      flexShrink: 0,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {avatarSource ? (
                      <Image
                        source={avatarSource}
                        recyclingKey={String(contact.id)}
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
                          fontWeight: '700',
                          color: theme.accent,
                        }}
                      >
                        {initial}
                      </Text>
                    )}
                  </View>

                  <View
                    style={{
                      flex: 1,
                      minWidth: 0,
                      justifyContent: 'center',
                    }}
                  >
                    <Text
                      numberOfLines={1}
                      ellipsizeMode="tail"
                      style={{
                        fontSize: RECENT_ROW_METRICS.titleSize,
                        lineHeight: 20,
                        fontWeight: '700',
                        color: theme.textPrimary,
                      }}
                    >
                      {contact.name}
                    </Text>
                    <Text
                      numberOfLines={1}
                      ellipsizeMode="tail"
                      style={{
                        fontSize: RECENT_ROW_METRICS.metaSize,
                        lineHeight: 16,
                        color: theme.textSecondary,
                        marginTop: 4,
                      }}
                    >
                      {primaryNumber}
                      {contact.phones?.length > 1
                        ? ` (+${contact.phones.length - 1})`
                        : ''}
                    </Text>
                  </View>
                </View>
              </View>
            </Pressable>
          </Animated.View>
        </GestureDetector>
      </View>
    );
  },
  (prev, next) =>
    prev.isOpen === next.isOpen &&
    prev.hapticsEnabled === next.hapticsEnabled &&
    prev.contact.id === next.contact.id &&
    prev.contact.name === next.contact.name &&
    prev.contact.imageUri === next.contact.imageUri &&
    prev.contact.assignedAvatarId === next.contact.assignedAvatarId &&
    prev.contact.phones?.[0]?.number === next.contact.phones?.[0]?.number &&
    prev.contact.phones?.length === next.contact.phones?.length &&
    prev.theme === next.theme
);

export default SwipeableContactRow;
