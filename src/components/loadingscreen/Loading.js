import React, { useEffect, useRef } from 'react';
import { Animated, Image, View } from 'react-native';

/**
 * Minimal full-screen ZYRO loading screen with a smooth pop-front spring animation.
 */
export default function Loading({ onReady, onAnimationComplete }) {
  const scale = useRef(new Animated.Value(0.5)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const hasCalledComplete = useRef(false);

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scale, {
        toValue: 1,
        damping: 14,
        stiffness: 140,
        mass: 0.9,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 240,
        useNativeDriver: true,
      }),
    ]).start(() => {
      if (!hasCalledComplete.current) {
        hasCalledComplete.current = true;
        onAnimationComplete?.();
      }
    });
  }, [opacity, scale, onAnimationComplete]);

  return (
    <View
      onLayout={onReady}
      className="flex-1 items-center justify-center bg-green-100"
    >
      <Animated.View style={{ opacity, transform: [{ scale }] }}>
        <Image
          source={require('../../../assets/logo/loadingLogo.png')}
          className="h-[120px] w-[120px]"
          resizeMode="contain"
        />
      </Animated.View>
    </View>
  );
}
