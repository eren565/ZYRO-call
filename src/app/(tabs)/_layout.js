import React from 'react';
import { Pressable, View } from 'react-native';
import { Tabs, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Clock, FileText, Grip, Star, Users } from 'lucide-react-native';
import { FAB_METRICS, TAB_BAR_METRICS } from '../../constants/layout';
import { useAppPreferences } from '../../context/AppPreferencesContext';

/**
 * Main bottom tab navigation for ZYRO wired to active theme & accent colors.
 */
export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const { theme } = useAppPreferences();
  const bottomPadding = Math.max(insets.bottom, 10);
  const tabBarHeight = TAB_BAR_METRICS.baseHeight + bottomPadding - 8;

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }} className="flex-1">
      <Tabs
        initialRouteName="index"
        screenOptions={{
          headerShown: false,
          animation: 'fade',
          tabBarActiveTintColor: theme.accent,
          tabBarInactiveTintColor: theme.textSecondary,
          tabBarItemStyle: {
            paddingVertical: 4,
            justifyContent: 'center',
            alignItems: 'center',
          },
          tabBarLabelStyle: {
            fontSize: TAB_BAR_METRICS.labelFontSize,
            fontWeight: '600',
            marginTop: 4,
          },
          tabBarStyle: {
            height: tabBarHeight,
            paddingTop: 8,
            paddingBottom: bottomPadding,
            backgroundColor: theme.background,
            borderTopWidth: 1,
            borderTopColor: theme.divider,
            elevation: 8,
          },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: 'Recent',
            tabBarIcon: ({ color }) => (
              <Clock size={TAB_BAR_METRICS.iconSize} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="contacts"
          options={{
            title: 'Contacts',
            tabBarIcon: ({ color }) => (
              <Users size={TAB_BAR_METRICS.iconSize} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="notes"
          options={{
            title: 'Notes',
            tabBarIcon: ({ color }) => (
              <FileText size={TAB_BAR_METRICS.iconSize} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="favorites"
          options={{
            title: 'Favorites',
            tabBarIcon: ({ color }) => (
              <Star size={TAB_BAR_METRICS.iconSize} color={color} />
            ),
          }}
        />
      </Tabs>

      <Pressable
        onPress={() => router.push('/dialer')}
        accessibilityRole="button"
        accessibilityLabel="Open Dialer"
        style={{
          width: FAB_METRICS.size,
          height: FAB_METRICS.size,
          bottom: tabBarHeight + FAB_METRICS.marginBottomAboveTabs,
          right: FAB_METRICS.marginRight,
          backgroundColor: theme.accent,
          elevation: 8,
        }}
        className="absolute items-center justify-center rounded-full shadow-lg active:opacity-90"
      >
        <Grip size={FAB_METRICS.iconSize} color="#FFFFFF" />
      </Pressable>
    </View>
  );
}
