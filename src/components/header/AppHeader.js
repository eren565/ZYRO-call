import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Easing,
  Modal,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  EllipsisVertical,
  Info,
  Menu,
  PhoneCall,
  Search,
  Settings,
  X,
} from 'lucide-react-native';
import AppSidebar from '../sidebar/AppSidebar';
import { HEADER_METRICS } from '../../constants/layout';
import { useAppPreferences } from '../../context/AppPreferencesContext';
import { safePush } from '../../utils/navigation';

/**
 * Compact horizontal ZYRO header with:
 * - Left: Hamburger menu opening AppSidebar
 * - Center: Reusable Search TextInput
 * - Right: Three-dot dropdown menu (Settings, Call settings, Help)
 */
const AppHeader = React.memo(function AppHeader({
  searchQuery,
  onSearchChange,
  placeholder = 'Search contacts...',
  onCallSettingsPress,
  onHelpPress,
}) {
  const insets = useSafeAreaInsets();
  const { theme } = useAppPreferences();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarMounted, setSidebarMounted] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [dropdownMounted, setDropdownMounted] = useState(false);
  const [internalQuery, setInternalQuery] = useState('');

  const dropdownOpacity = useRef(new Animated.Value(0)).current;
  const dropdownScale = useRef(new Animated.Value(0.92)).current;
  const dropdownTranslateY = useRef(new Animated.Value(-6)).current;
  const dropdownAnimRef = useRef(null);

  const isControlled = typeof searchQuery === 'string';
  const currentQuery = isControlled ? searchQuery : internalQuery;

  const handleQueryChange = useCallback(
    (text) => {
      if (!isControlled) {
        setInternalQuery(text);
      }
      onSearchChange?.(text);
    },
    [isControlled, onSearchChange]
  );

  useEffect(() => {
    if (dropdownOpen) {
      setDropdownMounted(true);
      dropdownAnimRef.current?.stop();
      dropdownOpacity.setValue(0);
      dropdownScale.setValue(0.92);
      dropdownTranslateY.setValue(-6);

      dropdownAnimRef.current = Animated.parallel([
        Animated.timing(dropdownOpacity, {
          toValue: 1,
          duration: 150,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(dropdownScale, {
          toValue: 1,
          duration: 150,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(dropdownTranslateY, {
          toValue: 0,
          duration: 150,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]);
      dropdownAnimRef.current.start();
    } else if (dropdownMounted) {
      dropdownAnimRef.current?.stop();
      dropdownAnimRef.current = Animated.parallel([
        Animated.timing(dropdownOpacity, {
          toValue: 0,
          duration: 120,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(dropdownScale, {
          toValue: 0.92,
          duration: 120,
          useNativeDriver: true,
        }),
        Animated.timing(dropdownTranslateY, {
          toValue: -6,
          duration: 120,
          useNativeDriver: true,
        }),
      ]);
      dropdownAnimRef.current.start(({ finished }) => {
        if (finished) {
          setDropdownMounted(false);
        }
      });
    }
  }, [
    dropdownOpen,
    dropdownMounted,
    dropdownOpacity,
    dropdownScale,
    dropdownTranslateY,
  ]);

  const handleOpenSidebar = useCallback(() => {
    dropdownAnimRef.current?.stop();
    setDropdownOpen(false);
    setDropdownMounted(false);
    setSidebarMounted(true);
    setSidebarOpen(true);
  }, []);

  const handleCloseSidebar = useCallback(() => {
    setSidebarOpen(false);
  }, []);

  const handleSidebarCloseComplete = useCallback(() => {
    setSidebarMounted(false);
  }, []);

  const handleToggleDropdown = useCallback(() => {
    setSidebarOpen(false);
    setDropdownOpen((prev) => !prev);
  }, []);

  const handleSelectSettings = useCallback(() => {
    dropdownAnimRef.current?.stop();
    setDropdownOpen(false);
    setDropdownMounted(false);
    requestAnimationFrame(() => {
      safePush('/settings');
    });
  }, []);

  const handleSelectCallSettings = useCallback(() => {
    setDropdownOpen(false);
    if (onCallSettingsPress) {
      onCallSettingsPress();
    } else {
      Alert.alert(
        'Call Settings',
        'Manage caller ID, haptics, and post-call reminders inside Settings.'
      );
    }
  }, [onCallSettingsPress]);

  const handleSelectHelp = useCallback(() => {
    setDropdownOpen(false);
    if (onHelpPress) {
      onHelpPress();
    } else {
      Alert.alert(
        'ZYRO Help',
        'Use the tabs to browse Recent Calls, Contacts, Notes, and Favorites, or tap the green dial-pad button to place a call.'
      );
    }
  }, [onHelpPress]);

  const headerTotalHeight =
    Math.max(HEADER_METRICS.menuButtonSize, HEADER_METRICS.searchHeight) +
    HEADER_METRICS.paddingVertical * 2;

  return (
    <>
      <View
        style={{
          paddingHorizontal: HEADER_METRICS.paddingHorizontal,
          paddingVertical: HEADER_METRICS.paddingVertical,
          gap: HEADER_METRICS.gap,
          backgroundColor: theme.background,
          borderBottomColor: theme.divider,
        }}
        className="flex-row items-center border-b"
      >
        {/* LEFT: Hamburger menu */}
        <Pressable
          onPress={handleOpenSidebar}
          accessibilityRole="button"
          accessibilityLabel="Open navigation menu"
          style={({ pressed }) => ({
            width: HEADER_METRICS.menuButtonSize,
            height: HEADER_METRICS.menuButtonSize,
            backgroundColor: pressed ? theme.pressed : theme.surfaceSecondary,
          })}
          className="items-center justify-center rounded-full"
        >
          <Menu size={HEADER_METRICS.menuIconSize} color={theme.textPrimary} />
        </Pressable>

        {/* CENTER: Search input */}
        <View
          style={{
            height: HEADER_METRICS.searchHeight,
            backgroundColor: theme.surfaceSecondary,
          }}
          className="flex-1 flex-row items-center rounded-full px-4"
        >
          <Search
            size={HEADER_METRICS.searchIconSize}
            color={theme.textSecondary}
          />
          <TextInput
            value={currentQuery}
            onChangeText={handleQueryChange}
            placeholder={placeholder}
            placeholderTextColor={theme.textSecondary}
            returnKeyType="search"
            autoCorrect={false}
            accessibilityLabel={placeholder}
            style={{
              fontSize: HEADER_METRICS.searchFontSize,
              color: theme.textPrimary,
            }}
            className="ml-2.5 flex-1 py-0"
          />
          {currentQuery.length > 0 ? (
            <Pressable
              onPress={() => handleQueryChange('')}
              accessibilityRole="button"
              accessibilityLabel="Clear search"
              className="ml-1 h-8 w-8 items-center justify-center rounded-full"
            >
              <X size={18} color={theme.textSecondary} />
            </Pressable>
          ) : null}
        </View>

        {/* RIGHT: Three-dot menu */}
        <Pressable
          onPress={handleToggleDropdown}
          accessibilityRole="button"
          accessibilityLabel="More options"
          style={({ pressed }) => ({
            width: HEADER_METRICS.moreButtonSize,
            height: HEADER_METRICS.moreButtonSize,
            backgroundColor: pressed ? theme.pressed : theme.surfaceSecondary,
          })}
          className="items-center justify-center rounded-full"
        >
          <EllipsisVertical
            size={HEADER_METRICS.moreIconSize}
            color={theme.textPrimary}
          />
        </Pressable>
      </View>

      {/* Three-dot dropdown menu */}
      {dropdownMounted ? (
        <Modal
          visible={dropdownMounted}
          transparent
          animationType="none"
          statusBarTranslucent
          onRequestClose={() => setDropdownOpen(false)}
        >
          <View className="flex-1">
            <Pressable
              onPress={() => setDropdownOpen(false)}
              accessibilityRole="button"
              accessibilityLabel="Close options menu"
              className="absolute inset-0"
            />

            <Animated.View
              style={{
                position: 'absolute',
                top: insets.top + headerTotalHeight + 4,
                right: HEADER_METRICS.paddingHorizontal,
                width: 212,
                elevation: 12,
                backgroundColor: theme.isDark ? theme.surface : theme.background,
                borderColor: theme.divider,
                opacity: dropdownOpacity,
                transform: [
                  { scale: dropdownScale },
                  { translateY: dropdownTranslateY },
                ],
              }}
              className="overflow-hidden rounded-2xl border py-1.5 shadow-xl"
            >
              <Pressable
                onPress={handleSelectSettings}
                accessibilityRole="button"
                accessibilityLabel="Settings"
                style={({ pressed }) => ({
                  backgroundColor: pressed ? theme.pressed : 'transparent',
                })}
                className="min-h-[50px] flex-row items-center gap-3.5 px-4 py-3"
              >
                <Settings size={20} color={theme.textPrimary} />
                <Text
                  style={{ color: theme.textPrimary }}
                  className="text-[15px] font-medium"
                >
                  Settings
                </Text>
              </Pressable>

              <Pressable
                onPress={handleSelectCallSettings}
                accessibilityRole="button"
                accessibilityLabel="Call settings"
                style={({ pressed }) => ({
                  backgroundColor: pressed ? theme.pressed : 'transparent',
                })}
                className="min-h-[50px] flex-row items-center gap-3.5 px-4 py-3"
              >
                <PhoneCall size={20} color={theme.textPrimary} />
                <Text
                  style={{ color: theme.textPrimary }}
                  className="text-[15px] font-medium"
                >
                  Call settings
                </Text>
              </Pressable>

              <View
                style={{ backgroundColor: theme.divider }}
                className="mx-3.5 my-1 h-px"
              />

              <Pressable
                onPress={handleSelectHelp}
                accessibilityRole="button"
                accessibilityLabel="Help"
                style={({ pressed }) => ({
                  backgroundColor: pressed ? theme.pressed : 'transparent',
                })}
                className="min-h-[50px] flex-row items-center gap-3.5 px-4 py-3"
              >
                <Info size={20} color={theme.textSecondary} />
                <Text
                  style={{ color: theme.textPrimary }}
                  className="text-[15px] font-medium"
                >
                  Help
                </Text>
              </Pressable>
            </Animated.View>
          </View>
        </Modal>
      ) : null}

      {/* Left slide-in navigation sidebar - mounted only while open/animating closed */}
      {sidebarMounted ? (
        <AppSidebar
          visible={sidebarOpen}
          onClose={handleCloseSidebar}
          onCloseComplete={handleSidebarCloseComplete}
        />
      ) : null}
    </>
  );
});

export default AppHeader;
