import React, { useEffect } from 'react';
import { AppState, StyleSheet } from 'react-native';
import { useEventListener } from 'expo';
import { VideoView, useVideoPlayer } from 'expo-video';

/**
 * Isolated muted, looping video background for Contact Profile hero.
 * Pauses automatically on screen blur or app backgrounding and surfaces invalid media errors cleanly.
 */
export default function ProfileHeroVideo({
  uri,
  isFocused = true,
  onMediaError,
  style = StyleSheet.absoluteFillObject,
}) {
  const player = useVideoPlayer(uri, (instance) => {
    instance.loop = true;
    instance.muted = true;
    if (isFocused) {
      instance.play();
    }
  });

  useEventListener(player, 'statusChange', ({ status, error }) => {
    if (status === 'error' || error) {
      onMediaError?.(error?.message || 'Unable to play video background.');
    }
  });

  useEffect(() => {
    try {
      if (isFocused) {
        player.muted = true;
        player.loop = true;
        player.play();
      } else {
        player.pause();
      }
    } catch {
      // Ignore native player teardown race
    }
  }, [isFocused, player]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      try {
        if (nextState === 'active' && isFocused) {
          player.play();
        } else if (nextState !== 'active') {
          player.pause();
        }
      } catch {
        // Ignore player state update if already released
      }
    });
    return () => {
      sub.remove();
    };
  }, [isFocused, player]);

  return (
    <VideoView
      player={player}
      style={[{ width: '100%', height: '100%' }, style]}
      contentFit="cover"
      surfaceType="textureView"
      nativeControls={false}
      allowsPictureInPicture={false}
      pointerEvents="none"
    />
  );
}
