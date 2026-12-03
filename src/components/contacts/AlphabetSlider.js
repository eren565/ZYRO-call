import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { CONTACT_ALPHABET_INDEX } from '../../utils/contactsHelper';

export const ALPHABET_BAR_WIDTH = 28;
const BUBBLE_SIZE = 46;

const LETTER_SPRING = {
  damping: 18,
  stiffness: 320,
  mass: 0.65,
};

const BUBBLE_SPRING = {
  damping: 20,
  stiffness: 340,
  mass: 0.7,
};

const AlphabetLetterItem = React.memo(function AlphabetLetterItem({
  letter,
  index,
  enabled,
  activeIndexSV,
  accentColor,
  inactiveTextColor,
}) {
  const pillStyle = useAnimatedStyle(() => {
    const isActive = activeIndexSV.value === index;
    return {
      opacity: withTiming(isActive ? 1 : 0, {
        duration: isActive ? 90 : 140,
        easing: Easing.out(Easing.quad),
      }),
      transform: [
        {
          scale: withSpring(isActive ? 1 : 0.65, LETTER_SPRING),
        },
      ],
    };
  });

  const labelTransformStyle = useAnimatedStyle(() => {
    const isActive = activeIndexSV.value === index;
    return {
      transform: [
        {
          scale: withSpring(isActive ? 1.18 : 1, LETTER_SPRING),
        },
      ],
    };
  });

  const activeTextStyle = useAnimatedStyle(() => {
    const isActive = activeIndexSV.value === index;
    return {
      opacity: withTiming(isActive ? 1 : 0, { duration: 80 }),
    };
  });

  const inactiveTextStyle = useAnimatedStyle(() => {
    const isActive = activeIndexSV.value === index;
    return {
      opacity: withTiming(isActive ? 0 : enabled ? 0.92 : 0.25, {
        duration: 80,
      }),
    };
  });

  return (
    <View
      accessible
      accessibilityRole="button"
      accessibilityLabel={`Jump to section ${letter}`}
      accessibilityState={{ disabled: !enabled }}
      style={{
        flex: 1,
        width: '100%',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Animated.View
        style={[
          labelTransformStyle,
          {
            width: 20,
            height: 20,
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative',
          },
        ]}
      >
        <Animated.View
          style={[
            pillStyle,
            {
              position: 'absolute',
              width: 20,
              height: 20,
              borderRadius: 10,
              backgroundColor: accentColor,
            },
          ]}
        />
        <Animated.Text
          style={[
            inactiveTextStyle,
            {
              fontSize: 10,
              lineHeight: 12,
              fontWeight: '700',
              color: inactiveTextColor,
            },
          ]}
        >
          {letter}
        </Animated.Text>
        <Animated.Text
          style={[
            activeTextStyle,
            {
              position: 'absolute',
              fontSize: 10.5,
              lineHeight: 12,
              fontWeight: '800',
              color: '#FFFFFF',
            },
          ]}
        >
          {letter}
        </Animated.Text>
      </Animated.View>
    </View>
  );
});

/**
 * Interactive A-Z + '#' alphabet slider with continuous finger-drag tracking,
 * smooth Reanimated per-letter scale/pill highlights, and a floating active-letter indicator.
 */
export default function AlphabetSlider({
  activeLetter,
  availableLetters,
  theme,
  bottomOffset = 94,
  hapticsEnabled = true,
  onSelectLetter,
}) {
  const availableMask = useMemo(
    () =>
      CONTACT_ALPHABET_INDEX.map((letter) =>
        Boolean(availableLetters && availableLetters.has(letter))
      ),
    [availableLetters]
  );

  const initialIdx = useMemo(() => {
    const idx = CONTACT_ALPHABET_INDEX.indexOf(activeLetter);
    return idx >= 0 ? idx : 0;
  }, []);

  const [bubbleLetter, setBubbleLetter] = useState(activeLetter || 'A');
  const activeIndexSV = useSharedValue(initialIdx);
  const lastDispatchedIndexSV = useSharedValue(-1);
  const trackHeightSV = useSharedValue(1);
  const isDraggingSV = useSharedValue(0);
  const bubbleYSV = useSharedValue(0);

  // Sync list scroll highlight into slider without overriding an active finger drag
  useEffect(() => {
    if (isDraggingSV.value === 1) return;
    const idx = CONTACT_ALPHABET_INDEX.indexOf(activeLetter);
    if (idx >= 0) {
      activeIndexSV.value = idx;
      setBubbleLetter(activeLetter);
    }
  }, [activeLetter, activeIndexSV, isDraggingSV]);

  const emitSelection = useCallback(
    (resolvedIdx, animatedScroll) => {
      const letter = CONTACT_ALPHABET_INDEX[resolvedIdx];
      if (!letter) return;
      setBubbleLetter(letter);
      if (hapticsEnabled) {
        Haptics.selectionAsync().catch(() => {});
      }
      onSelectLetter?.(letter, { animated: animatedScroll });
    },
    [hapticsEnabled, onSelectLetter]
  );

  const dragGesture = useMemo(
    () =>
      Gesture.Pan()
        .minDistance(0)
        .onBegin((event) => {
          'worklet';
          const h = trackHeightSV.value;
          if (h <= 1) return;

          const count = availableMask.length;
          const clampedY = Math.max(0, Math.min(h - 0.01, event.y));
          const rawIdx = Math.max(
            0,
            Math.min(count - 1, Math.floor((clampedY / h) * count))
          );

          let resolved = -1;
          if (availableMask[rawIdx]) {
            resolved = rawIdx;
          } else {
            for (let delta = 1; delta < count; delta++) {
              const down = rawIdx + delta;
              if (down < count && availableMask[down]) {
                resolved = down;
                break;
              }
              const up = rawIdx - delta;
              if (up >= 0 && availableMask[up]) {
                resolved = up;
                break;
              }
            }
          }
          if (resolved < 0) return;

          isDraggingSV.value = 1;
          bubbleYSV.value = Math.max(
            4,
            Math.min(Math.max(4, h - BUBBLE_SIZE - 4), clampedY - BUBBLE_SIZE / 2)
          );
          activeIndexSV.value = resolved;
          lastDispatchedIndexSV.value = resolved;
          runOnJS(emitSelection)(resolved, true);
        })
        .onUpdate((event) => {
          'worklet';
          const h = trackHeightSV.value;
          if (h <= 1) return;

          const count = availableMask.length;
          const clampedY = Math.max(0, Math.min(h - 0.01, event.y));
          const rawIdx = Math.max(
            0,
            Math.min(count - 1, Math.floor((clampedY / h) * count))
          );

          let resolved = -1;
          if (availableMask[rawIdx]) {
            resolved = rawIdx;
          } else {
            for (let delta = 1; delta < count; delta++) {
              const down = rawIdx + delta;
              if (down < count && availableMask[down]) {
                resolved = down;
                break;
              }
              const up = rawIdx - delta;
              if (up >= 0 && availableMask[up]) {
                resolved = up;
                break;
              }
            }
          }
          if (resolved < 0) return;

          bubbleYSV.value = Math.max(
            4,
            Math.min(Math.max(4, h - BUBBLE_SIZE - 4), clampedY - BUBBLE_SIZE / 2)
          );

          if (resolved !== lastDispatchedIndexSV.value) {
            activeIndexSV.value = resolved;
            lastDispatchedIndexSV.value = resolved;
            runOnJS(emitSelection)(resolved, false);
          }
        })
        .onFinalize(() => {
          'worklet';
          isDraggingSV.value = 0;
          lastDispatchedIndexSV.value = -1;
        }),
    [
      availableMask,
      activeIndexSV,
      bubbleYSV,
      emitSelection,
      isDraggingSV,
      lastDispatchedIndexSV,
      trackHeightSV,
    ]
  );

  const bubbleAnimatedStyle = useAnimatedStyle(() => {
    const visible = isDraggingSV.value === 1;
    return {
      opacity: withTiming(visible ? 1 : 0, {
        duration: visible ? 90 : 150,
        easing: Easing.out(Easing.quad),
      }),
      transform: [
        { translateY: bubbleYSV.value },
        { scale: withSpring(visible ? 1 : 0.72, BUBBLE_SPRING) },
      ],
    };
  });

  const handleTrackLayout = useCallback(
    (event) => {
      const measuredHeight = event?.nativeEvent?.layout?.height;
      if (measuredHeight && measuredHeight > 0) {
        trackHeightSV.value = measuredHeight;
      }
    },
    [trackHeightSV]
  );

  return (
    <View
      style={{
        width: ALPHABET_BAR_WIDTH,
        paddingTop: 6,
        paddingBottom: bottomOffset,
        paddingRight: 2,
        position: 'relative',
      }}
    >
      {/* Floating Drag Indicator Bubble */}
      <Animated.View
        pointerEvents="none"
        style={[
          bubbleAnimatedStyle,
          {
            position: 'absolute',
            top: 6,
            right: ALPHABET_BAR_WIDTH + 10,
            width: BUBBLE_SIZE,
            height: BUBBLE_SIZE,
            borderRadius: BUBBLE_SIZE / 2,
            backgroundColor: theme.accent,
            borderWidth: 1.5,
            borderColor: '#22D3EE',
            alignItems: 'center',
            justifyContent: 'center',
            elevation: 8,
            shadowColor: '#22D3EE',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.35,
            shadowRadius: 8,
            zIndex: 20,
          },
        ]}
      >
        <Text
          style={{
            color: '#FFFFFF',
            fontSize: 20,
            fontWeight: '800',
          }}
        >
          {bubbleLetter}
        </Text>
      </Animated.View>

      {/* Interactive Vertical Letter Track */}
      <GestureDetector gesture={dragGesture}>
        <View
          onLayout={handleTrackLayout}
          style={{
            flex: 1,
            width: '100%',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          {CONTACT_ALPHABET_INDEX.map((letter, index) => (
            <AlphabetLetterItem
              key={letter}
              letter={letter}
              index={index}
              enabled={availableMask[index]}
              activeIndexSV={activeIndexSV}
              accentColor={theme.accent}
              inactiveTextColor={theme.textSecondary}
            />
          ))}
        </View>
      </GestureDetector>
    </View>
  );
}
