import '../../global.css';
import React, { useEffect, useMemo } from 'react';
import { isRunningInExpoGo } from 'expo';
import { Asset } from 'expo-asset';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ALL_LOADING_LOGO_SOURCES } from '../constants/appIcons';
import { AppInitProvider } from '../context/AppInitContext';
import {
  AppPreferencesProvider,
  DARK_THEME,
  useAppPreferences,
} from '../context/AppPreferencesContext';
import { preloadKeypadAudio } from '../utils/keypadAudio';

SplashScreen.preventAutoHideAsync().catch(() => {});
if (!isRunningInExpoGo()) {
  try {
    SplashScreen.setOptions({ duration: 150, fade: true });
  } catch {
    // Ignore on platforms/builds where setOptions is unavailable.
  }
}

function RootNavigator() {
  const { preferences, theme, loaded } = useAppPreferences();
  const rootBackground = loaded ? theme.background : DARK_THEME.background;
  const statusBarStyle = loaded && !theme.isDark ? 'dark' : 'light';

  useEffect(() => {
    Asset.loadAsync(ALL_LOADING_LOGO_SOURCES).catch(() => {});
  }, []);

  useEffect(() => {
    if (preferences.dialerSoundEnabled !== false) {
      preloadKeypadAudio(preferences.dialerSoundStyle);
    }
  }, [preferences.dialerSoundEnabled, preferences.dialerSoundStyle]);

  const stackScreenOptions = useMemo(
    () => ({
      headerShown: false,
      animation: 'slide_from_right',
      contentStyle: { backgroundColor: rootBackground },
    }),
    [rootBackground]
  );

  return (
    <View style={{ flex: 1, backgroundColor: rootBackground }}>
      <StatusBar style={statusBarStyle} backgroundColor={rootBackground} />
      <Stack screenOptions={stackScreenOptions}>
        <Stack.Screen name="index" options={{ animation: 'none' }} />
        <Stack.Screen
          name="loading"
          options={{ animation: 'none', gestureEnabled: false }}
        />
        <Stack.Screen
          name="(tabs)"
          options={{
            animation: 'fade',
            animationDuration: 160,
            gestureEnabled: false,
          }}
        />
        <Stack.Screen
          name="dialer"
          options={{
            presentation: 'modal',
            animation: 'slide_from_bottom',
          }}
        />
        <Stack.Screen
          name="settings"
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="customize-call"
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="personalization"
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="theme-colors"
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="app-icon"
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="avatar-library"
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="manage-avatars"
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="call-status"
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="manage-calls"
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="after-call"
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="support"
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="feedback"
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="privacy-policy"
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="troubleshooting"
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="apps-by-us"
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="add-contact"
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="contact-profile"
          options={{
            animation: 'none',
            contentStyle: { backgroundColor: '#091018' },
          }}
        />
        <Stack.Screen
          name="call-screen"
          options={{
            animation: 'fade',
            animationDuration: 150,
            gestureEnabled: false,
            contentStyle: { backgroundColor: '#07101A' },
          }}
        />
      </Stack>
    </View>
  );
}

/**
 * Root Expo Router layout wrapping the app in SafeAreaProvider, preferences, and startup state.
 */
export default function RootLayout() {
  return (
    <GestureHandlerRootView
      style={{ flex: 1, backgroundColor: DARK_THEME.background }}
    >
      <SafeAreaProvider>
        <AppPreferencesProvider>
          <AppInitProvider>
            <RootNavigator />
          </AppInitProvider>
        </AppPreferencesProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
