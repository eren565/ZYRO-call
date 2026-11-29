import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { View } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import * as Contacts from 'expo-contacts';
import Loading from '../components/loadingscreen/Loading';
import { resolveLoadingLogoForIcon } from '../constants/appIcons';
import { useAppInit } from '../context/AppInitContext';
import { useAppPreferences } from '../context/AppPreferencesContext';
import { loadAvatarLibraryState } from '../utils/avatarLibraryStorage';
import { fetchDeviceContacts } from '../utils/contactsHelper';
import { loadFavoriteState } from '../utils/favoritesStorage';
import { safeReplace } from '../utils/navigation';

/**
 * Custom animated startup screen that waits for persisted theme/icon preferences
 * so the correct theme background and matched loading logo appear without flicker,
 * runs startup initialization once, and transitions to Recent Calls.
 */
export default function LoadingScreen() {
  const { isInitialized, completeInitialization } = useAppInit();
  const { preferences, theme, loaded } = useAppPreferences();
  const initDoneRef = useRef(false);
  const animDoneRef = useRef(false);
  const navigatedRef = useRef(false);
  const splashHiddenRef = useRef(false);

  const loadingLogo = useMemo(
    () =>
      resolveLoadingLogoForIcon(preferences.selectedAppIcon, {
        isDark: theme.isDark,
        preferredShape: preferences.selectedIconShape,
      }),
    [preferences.selectedAppIcon, preferences.selectedIconShape, theme.isDark]
  );

  const maybeNavigateToApp = useCallback(() => {
    if (navigatedRef.current) return;
    if (!initDoneRef.current || !animDoneRef.current) return;

    navigatedRef.current = true;
    completeInitialization();
    safeReplace('/(tabs)');
  }, [completeInitialization]);

  useEffect(() => {
    if (isInitialized) {
      safeReplace('/(tabs)');
      return;
    }

    if (!loaded) {
      return;
    }

    let active = true;

    async function runStartupTasks() {
      try {
        await Promise.all([
          Contacts.getPermissionsAsync().catch(() => {}),
          loadAvatarLibraryState().catch(() => {}),
          loadFavoriteState().catch(() => {}),
          fetchDeviceContacts(false).catch(() => {}),
          new Promise((resolve) => setTimeout(resolve, 450)),
        ]);
      } finally {
        if (active) {
          initDoneRef.current = true;
          maybeNavigateToApp();
        }
      }
    }

    runStartupTasks();

    return () => {
      active = false;
    };
  }, [isInitialized, loaded, maybeNavigateToApp]);

  const handleReady = useCallback(() => {
    if (splashHiddenRef.current) return;
    splashHiddenRef.current = true;
    SplashScreen.hideAsync().catch(() => {});
  }, []);

  const handleAnimationComplete = useCallback(() => {
    animDoneRef.current = true;
    maybeNavigateToApp();
  }, [maybeNavigateToApp]);

  if (!loaded || isInitialized) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: theme.background,
        }}
      />
    );
  }

  return (
    <Loading
      logoSource={loadingLogo.source}
      logoWidth={loadingLogo.width}
      logoHeight={loadingLogo.height}
      backgroundColor={theme.background}
      onReady={handleReady}
      onAnimationComplete={handleAnimationComplete}
    />
  );
}
