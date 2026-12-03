import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import * as Contacts from 'expo-contacts';
import Loading from '../components/loadingscreen/Loading';
import { resolveLoadingLogoForIcon } from '../constants/appIcons';
import { useAppInit } from '../context/AppInitContext';
import { DARK_THEME, useAppPreferences } from '../context/AppPreferencesContext';
import { loadAvatarLibraryState } from '../utils/avatarLibraryStorage';
import { loadAllRecentCalls } from '../utils/callHistoryHelper';
import { fetchDeviceContacts } from '../utils/contactsHelper';
import { loadFavoriteState } from '../utils/favoritesStorage';
import { safeReplace } from '../utils/navigation';
import { isNativeCallLogAvailable } from '../../modules/zyro-sim-manager';

/**
 * Single owner of ZYRO's startup splash/loading lifecycle:
 * - Keeps the native splash screen visible until preferences & first React layout are ready
 * - Plays the animated ZYRO logo once while pre-warming contacts, avatars, favorites, and calls
 * - Transitions straight into /(tabs) without blank screens or duplicate redirects
 */
export default function LoadingScreen() {
  const { isInitialized, completeInitialization } = useAppInit();
  const { preferences, theme, loaded } = useAppPreferences();

  const [startupError, setStartupError] = useState(null);
  const [retryToken, setRetryToken] = useState(0);

  const startedRef = useRef(false);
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
    if (isInitialized && !startedRef.current) {
      SplashScreen.hideAsync().catch(() => {});
      safeReplace('/(tabs)');
      return undefined;
    }

    if (!loaded || startedRef.current) {
      return undefined;
    }

    startedRef.current = true;
    let active = true;
    const isDemoMode = !isNativeCallLogAvailable();

    async function runStartupTasks() {
      try {
        await Promise.all([
          Contacts.getPermissionsAsync().catch(() => {}),
          loadAvatarLibraryState(),
          loadFavoriteState(),
          fetchDeviceContacts(false).catch(() => null),
          loadAllRecentCalls({ demoMode: isDemoMode }),
        ]);

        if (active) {
          initDoneRef.current = true;
          maybeNavigateToApp();
        }
      } catch (err) {
        if (active) {
          setStartupError(
            err?.message || 'Unable to initialize ZYRO data. Please retry.'
          );
          SplashScreen.hideAsync().catch(() => {});
        }
      }
    }

    runStartupTasks();

    return () => {
      active = false;
      if (!initDoneRef.current) {
        startedRef.current = false;
      }
    };
  }, [isInitialized, loaded, retryToken, maybeNavigateToApp]);

  const handleReady = useCallback(() => {
    if (splashHiddenRef.current) return;
    splashHiddenRef.current = true;
    SplashScreen.hideAsync().catch(() => {});
  }, []);

  const handleAnimationComplete = useCallback(() => {
    animDoneRef.current = true;
    maybeNavigateToApp();
  }, [maybeNavigateToApp]);

  const handleRetry = useCallback(() => {
    startedRef.current = false;
    initDoneRef.current = false;
    setStartupError(null);
    setRetryToken((prev) => prev + 1);
  }, []);

  // Wait for persisted theme before hiding native splash so no wrong-theme flash occurs.
  if (!loaded) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: DARK_THEME.background,
        }}
      />
    );
  }

  if (startupError) {
    return (
      <View
        onLayout={handleReady}
        style={{
          flex: 1,
          backgroundColor: theme.background,
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: 28,
        }}
      >
        <Text
          style={{ color: theme.textPrimary }}
          className="text-center text-lg font-bold"
        >
          Unable to Start ZYRO
        </Text>
        <Text
          style={{ color: theme.textSecondary }}
          className="mt-2 text-center text-sm leading-5"
        >
          {startupError}
        </Text>
        <Pressable
          onPress={handleRetry}
          style={{ backgroundColor: theme.accent }}
          className="mt-5 rounded-full px-6 py-3 active:opacity-85"
        >
          <Text className="text-sm font-bold text-white">Try Again</Text>
        </Pressable>
      </View>
    );
  }

  // Keep Loading mounted smoothly until safeReplace('/(tabs)') completes the transition.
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
