import React from 'react';
import { View } from 'react-native';
import { Redirect } from 'expo-router';
import { useAppInit } from '../context/AppInitContext';
import { DARK_THEME, useAppPreferences } from '../context/AppPreferencesContext';

/**
 * Entry route: directs cold starts to /loading and initialized sessions straight to /(tabs),
 * maintaining a consistent background color so no white flash occurs during redirect.
 */
export default function IndexRoute() {
  const { isInitialized } = useAppInit();
  const { theme, loaded } = useAppPreferences();
  const bgColor = loaded ? theme.background : DARK_THEME.background;

  return (
    <View style={{ flex: 1, backgroundColor: bgColor }}>
      <Redirect href={isInitialized ? '/(tabs)' : '/loading'} />
    </View>
  );
}
