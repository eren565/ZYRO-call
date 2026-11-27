import React from 'react';
import { Redirect } from 'expo-router';
import { useAppInit } from '../context/AppInitContext';

/**
 * Entry route: directs cold starts to /loading and initialized sessions straight to /(tabs).
 */
export default function IndexRoute() {
  const { isInitialized } = useAppInit();

  if (isInitialized) {
    return <Redirect href="/(tabs)" />;
  }

  return <Redirect href="/loading" />;
}
