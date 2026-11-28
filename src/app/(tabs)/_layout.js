import React from 'react';
import { Pressable, View } from 'react-native';
import { Tabs, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Clock, FileText, Grip, Star, Users } from 'lucide-react-native';
import { COLORS, FAB_METRICS, TAB_BAR_METRICS } from '../../constants/layout';

/**
 * Main bottom tab navigation for ZYRO with a floating dial-pad button.
 */
export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const bottomPadding = Math.max(insets.bottom, 10);
  const tabBarHeight = TAB_BAR_METRICS.baseHeight + bottomPadding - 8;

  return (
    <View className="flex-1 bg-white">
      <Tabs
        initialRouteName="index"
        screenOptions={{
          headerShown: false,
          animation: 'fade',
          tabBarActiveTintColor: COLORS.accentDark,
          tabBarInactiveTintColor: COLORS.textSecondary,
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
            backgroundColor: COLORS.background,
            borderTopWidth: 1,
            borderTopColor: COLORS.border,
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
          elevation: 8,
        }}
        className="absolute items-center justify-center rounded-full bg-green-500 shadow-lg active:bg-green-600"
      >
        <Grip size={FAB_METRICS.iconSize} color="#FFFFFF" />
      </Pressable>
    </View>
  );
}
