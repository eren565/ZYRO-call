import React, { useEffect, useRef } from 'react';
import { Animated, Image, View, useWindowDimensions } from 'react-native';

/**
 * Full-screen ZYRO loading screen preserving the pop-front spring animation
 * while synchronizing its background with the active theme (Light / Dark / System Default)
 * and displaying the selected app icon's transparent loading logo proportionally centered.
 */
export default function Loading({
  logoSource,
  logoWidth = 132,
  logoHeight = 132,
  backgroundColor = '#FFFFFF',
  onReady,
  onAnimationComplete,
}) {
  const { width: viewportWidth } = useWindowDimensions();
  const scale = useRef(new Animated.Value(0.5)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const hasCalledComplete = useRef(false);
  const onAnimationCompleteRef = useRef(onAnimationComplete);
  onAnimationCompleteRef.current = onAnimationComplete;

  // Keep padding on narrow screens while preserving exact aspect ratio
  const maxWidth = Math.max(viewportWidth - 64, 140);
  const fitRatio = logoWidth > maxWidth ? maxWidth / logoWidth : 1;
  const fittedWidth = Math.round(logoWidth * fitRatio);
  const fittedHeight = Math.round(logoHeight * fitRatio);

  useEffect(() => {
    const anim = Animated.parallel([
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
    ]);

    anim.start(({ finished }) => {
      if (finished && !hasCalledComplete.current) {
        hasCalledComplete.current = true;
        onAnimationCompleteRef.current?.();
      }
    });

    return () => {
      anim.stop();
    };
  }, [opacity, scale]);

  return (
    <View
      onLayout={onReady}
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor,
        paddingHorizontal: 32,
      }}
    >
      <Animated.View
        style={{
          opacity,
          transform: [{ scale }],
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: 'transparent',
        }}
      >
        <Image
          source={logoSource}
          fadeDuration={0}
          style={{
            width: fittedWidth,
            height: fittedHeight,
            backgroundColor: 'transparent',
          }}
          resizeMode="contain"
        />
      </Animated.View>
    </View>
  );
}
