import '../../global.css';
import React from 'react';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppInitProvider } from '../context/AppInitContext';

SplashScreen.preventAutoHideAsync().catch(() => {});

/**
 * Root Expo Router layout wrapping the app in SafeAreaProvider and startup state.
 */
export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AppInitProvider>
        <StatusBar style="dark" backgroundColor="#FFFFFF" />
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
            options={{
              animation: 'slide_from_right',
            }}
          />
        </Stack>
      </AppInitProvider>
    </SafeAreaProvider>
  );
}
