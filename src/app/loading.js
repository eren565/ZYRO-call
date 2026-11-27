import React, { useCallback, useEffect, useRef } from 'react';
import { router } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import * as Contacts from 'expo-contacts';
import Loading from '../components/loadingscreen/Loading';
import { useAppInit } from '../context/AppInitContext';

/**
 * Custom animated startup screen that runs initialization tasks once,
 * waits for the entrance animation to settle, and transitions to Recent Calls.
 */
export default function LoadingScreen() {
  const { isInitialized, completeInitialization } = useAppInit();
  const initDoneRef = useRef(false);
  const animDoneRef = useRef(false);
  const navigatedRef = useRef(false);
  const splashHiddenRef = useRef(false);

  const maybeNavigateToApp = useCallback(() => {
    if (navigatedRef.current) return;
    if (!initDoneRef.current || !animDoneRef.current) return;

    navigatedRef.current = true;
    completeInitialization();
    router.replace('/(tabs)');
  }, [completeInitialization]);

  useEffect(() => {
    if (isInitialized) {
      router.replace('/(tabs)');
      return;
    }

    let active = true;

    async function runStartupTasks() {
      try {
        await Promise.all([
          Contacts.getPermissionsAsync().catch(() => {}),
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
  }, [isInitialized, maybeNavigateToApp]);

  const handleReady = useCallback(() => {
    if (splashHiddenRef.current) return;
    splashHiddenRef.current = true;
    SplashScreen.hideAsync().catch(() => {});
  }, []);

  const handleAnimationComplete = useCallback(() => {
    animDoneRef.current = true;
    maybeNavigateToApp();
  }, [maybeNavigateToApp]);

  return (
    <Loading
      onReady={handleReady}
      onAnimationComplete={handleAnimationComplete}
    />
  );
}
