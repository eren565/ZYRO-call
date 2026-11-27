import React from 'react';
import { Pressable, View } from 'react-native';
import { Tabs, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Clock, FileText, Grip, Star, Users } from 'lucide-react-native';

/**
 * Main bottom tab navigation for ZYRO with a floating dial-pad button.
 */
export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const tabBarHeight = 62 + insets.bottom;

  return (
    <View className="flex-1 bg-white">
      <Tabs
        initialRouteName="index"
        screenOptions={{
          headerShown: false,
          animation: 'fade',
          tabBarActiveTintColor: '#16A34A',
          tabBarInactiveTintColor: '#64748B',
          tabBarLabelStyle: {
            fontSize: 12,
            fontWeight: '600',
            marginTop: 2,
          },
          tabBarStyle: {
            height: tabBarHeight,
            paddingTop: 6,
            paddingBottom: Math.max(insets.bottom, 8),
            backgroundColor: '#FFFFFF',
            borderTopWidth: 1,
            borderTopColor: '#E2E8F0',
            elevation: 8,
          },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: 'Recent',
            tabBarIcon: ({ color, size }) => (
              <Clock size={size ?? 22} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="contacts"
          options={{
            title: 'Contacts',
            tabBarIcon: ({ color, size }) => (
              <Users size={size ?? 22} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="notes"
          options={{
            title: 'Notes',
            tabBarIcon: ({ color, size }) => (
              <FileText size={size ?? 22} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="favorites"
          options={{
            title: 'Favorites',
            tabBarIcon: ({ color, size }) => (
              <Star size={size ?? 22} color={color} />
            ),
          }}
        />
      </Tabs>

      <Pressable
        onPress={() => router.push('/dialer')}
        accessibilityRole="button"
        accessibilityLabel="Open Dialer"
        style={{
          bottom: tabBarHeight + 16,
          right: 20,
          elevation: 6,
        }}
        className="absolute h-14 w-14 items-center justify-center rounded-full bg-green-500 shadow-lg active:bg-green-600"
      >
        <Grip size={26} color="#FFFFFF" />
      </Pressable>
    </View>
  );
}
