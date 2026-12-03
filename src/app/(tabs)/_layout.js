import React, { useCallback, useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { Tabs, usePathname, useSegments } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Clock,
  FileText,
  Grip,
  Star,
  UserRoundPlus,
  Users,
} from 'lucide-react-native';
import { FAB_METRICS, TAB_BAR_METRICS } from '../../constants/layout';
import { useAppPreferences } from '../../context/AppPreferencesContext';
import { safePush } from '../../utils/navigation';

/**
 * Main bottom tab navigation for ZYRO wired to active theme & accent colors.
 */
export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const { theme } = useAppPreferences();
  const pathname = usePathname();
  const segments = useSegments();
  const isContactsTab =
    pathname === '/contacts' || segments[segments.length - 1] === 'contacts';

  const bottomPadding = Math.max(insets.bottom, 10);
  const tabBarHeight = TAB_BAR_METRICS.baseHeight + bottomPadding - 8;

  const screenOptions = useMemo(
    () => ({
      headerShown: false,
      animation: 'none',
      lazy: false,
      freezeOnBlur: true,
      sceneStyle: { backgroundColor: theme.background },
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
    }),
    [theme.background, theme.accent, theme.textSecondary, theme.divider, tabBarHeight, bottomPadding]
  );

  const handleOpenDialer = useCallback(() => {
    safePush('/dialer');
  }, []);

  const handleOpenAddContact = useCallback(() => {
    safePush('/add-contact');
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }} className="flex-1">
      <Tabs initialRouteName="index" screenOptions={screenOptions}>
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
        onPress={isContactsTab ? handleOpenAddContact : handleOpenDialer}
        accessibilityRole="button"
        accessibilityLabel={isContactsTab ? 'Add Contact' : 'Open Dialer'}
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
        {isContactsTab ? (
          <UserRoundPlus size={FAB_METRICS.iconSize} color="#FFFFFF" />
        ) : (
          <Grip size={FAB_METRICS.iconSize} color="#FFFFFF" />
        )}
      </Pressable>
    </View>
  );
}
