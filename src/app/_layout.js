import '../../global.css';
import React from 'react';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppInitProvider } from '../context/AppInitContext';
import {
  AppPreferencesProvider,
  useAppPreferences,
} from '../context/AppPreferencesContext';

SplashScreen.preventAutoHideAsync().catch(() => {});

function RootNavigator() {
  const { theme } = useAppPreferences();

  return (
    <>
      <StatusBar
        style={theme.isDark ? 'light' : 'dark'}
        backgroundColor={theme.background}
      />
      <Stack screenOptions={{ headerShown: false, animation: 'fade' }}>
        <Stack.Screen name="index" options={{ animation: 'none' }} />
        <Stack.Screen
          name="loading"
          options={{ animation: 'none', gestureEnabled: false }}
        />
        <Stack.Screen
          name="(tabs)"
          options={{ animation: 'fade', gestureEnabled: false }}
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
          options={{ animation: 'slide_from_right' }}
        />
      </Stack>
    </>
  );
}

/**
 * Root Expo Router layout wrapping the app in SafeAreaProvider, preferences, and startup state.
 */
export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AppPreferencesProvider>
        <AppInitProvider>
          <RootNavigator />
        </AppInitProvider>
      </AppPreferencesProvider>
    </SafeAreaProvider>
  );
}
