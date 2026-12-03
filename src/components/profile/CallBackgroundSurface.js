import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import ProfileHeroVideo from './ProfileHeroVideo';
import { DefaultHeroScenicBackdrop, HeroBottomFadeOverlay } from './ProfileIcons';

function FullscreenScrimOverlay() {
  return (
    <View style={StyleSheet.absoluteFillObject} pointerEvents="none">
      <View
        style={{
          ...StyleSheet.absoluteFillObject,
          backgroundColor: 'rgba(6, 12, 20, 0.42)',
        }}
      />
      <View
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: '45%',
          backgroundColor: 'rgba(5, 11, 20, 0.56)',
        }}
      />
    </View>
  );
}

/**
 * Shared dynamic background renderer for Contact Profile, Incoming Call, Outgoing Call,
 * Active Call, and Settings/Customize previews. Supports images, muted looping videos,
 * and the default ZYRO alpine night backdrop with graceful broken-URI fallback.
 */
export default function CallBackgroundSurface({
  background,
  isFocused = true,
  onMediaError,
  variant = 'hero',
  style = StyleSheet.absoluteFillObject,
}) {
  const hasMedia =
    Boolean(background?.uri) &&
    (background?.type === 'image' || background?.type === 'video');

  return (
    <View
      style={[{ backgroundColor: '#091018', overflow: 'hidden', zIndex: 0 }, style]}
      pointerEvents="none"
    >
      {hasMedia ? (
        background.type === 'video' ? (
          <ProfileHeroVideo
            key={`${background.uri}_${background.updatedAt || ''}`}
            uri={background.uri}
            isFocused={isFocused}
            onMediaError={onMediaError}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              width: '100%',
              height: '100%',
            }}
          />
        ) : (
          <Image
            key={`${background.uri}_${background.updatedAt || ''}`}
            source={{ uri: background.uri }}
            contentFit="cover"
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              width: '100%',
              height: '100%',
            }}
            onError={onMediaError}
          />
        )
      ) : (
        <DefaultHeroScenicBackdrop />
      )}

      {variant === 'fullscreen' ? <FullscreenScrimOverlay /> : <HeroBottomFadeOverlay />}
    </View>
  );
}
