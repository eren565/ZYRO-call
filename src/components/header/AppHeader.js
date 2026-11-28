import React, { useEffect, useRef, useState } from 'react';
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
import { router } from 'expo-router';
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
import { COLORS, HEADER_METRICS } from '../../constants/layout';

/**
 * Compact horizontal ZYRO header with:
 * - Left: Hamburger menu opening AppSidebar
 * - Center: Reusable Search TextInput
 * - Right: Three-dot dropdown menu (Settings, Call settings, Help)
 */
export default function AppHeader({
  searchQuery,
  onSearchChange,
  placeholder = 'Search contacts...',
  onCallSettingsPress,
  onHelpPress,
}) {
  const insets = useSafeAreaInsets();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [dropdownMounted, setDropdownMounted] = useState(false);
  const [internalQuery, setInternalQuery] = useState('');

  const dropdownOpacity = useRef(new Animated.Value(0)).current;
  const dropdownScale = useRef(new Animated.Value(0.92)).current;
  const dropdownTranslateY = useRef(new Animated.Value(-6)).current;
  const dropdownAnimRef = useRef(null);

  const isControlled = typeof searchQuery === 'string';
  const currentQuery = isControlled ? searchQuery : internalQuery;

  const handleQueryChange = (text) => {
    if (!isControlled) {
      setInternalQuery(text);
    }
    onSearchChange?.(text);
  };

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
          duration: 160,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(dropdownScale, {
          toValue: 1,
          duration: 160,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(dropdownTranslateY, {
          toValue: 0,
          duration: 160,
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
          duration: 130,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(dropdownScale, {
          toValue: 0.92,
          duration: 130,
          useNativeDriver: true,
        }),
        Animated.timing(dropdownTranslateY, {
          toValue: -6,
          duration: 130,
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

  const handleOpenSidebar = () => {
    setDropdownOpen(false);
    setSidebarOpen(true);
  };

  const handleToggleDropdown = () => {
    setSidebarOpen(false);
    setDropdownOpen((prev) => !prev);
  };

  const handleSelectSettings = () => {
    setDropdownOpen(false);
    router.push('/settings');
  };

  const handleSelectCallSettings = () => {
    setDropdownOpen(false);
    if (onCallSettingsPress) {
      onCallSettingsPress();
    } else {
      Alert.alert(
        'Call Settings',
        'Manage caller ID, haptics, and post-call reminders inside Settings.'
      );
    }
  };

  const handleSelectHelp = () => {
    setDropdownOpen(false);
    if (onHelpPress) {
      onHelpPress();
    } else {
      Alert.alert(
        'ZYRO Help',
        'Use the tabs to browse Recent Calls, Contacts, Notes, and Favorites, or tap the green dial-pad button to place a call.'
      );
    }
  };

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
        }}
        className="flex-row items-center border-b border-slate-100 bg-white"
      >
        {/* LEFT: Hamburger menu */}
        <Pressable
          onPress={handleOpenSidebar}
          accessibilityRole="button"
          accessibilityLabel="Open navigation menu"
          style={{
            width: HEADER_METRICS.menuButtonSize,
            height: HEADER_METRICS.menuButtonSize,
          }}
          className="items-center justify-center rounded-full bg-[#F1F5F9] active:bg-slate-200"
        >
          <Menu size={HEADER_METRICS.menuIconSize} color={COLORS.textPrimary} />
        </Pressable>

        {/* CENTER: Search input */}
        <View
          style={{ height: HEADER_METRICS.searchHeight }}
          className="flex-1 flex-row items-center rounded-full bg-[#F1F5F9] px-4"
        >
          <Search
            size={HEADER_METRICS.searchIconSize}
            color={COLORS.textSecondary}
          />
          <TextInput
            value={currentQuery}
            onChangeText={handleQueryChange}
            placeholder={placeholder}
            placeholderTextColor={COLORS.textSecondary}
            returnKeyType="search"
            autoCorrect={false}
            accessibilityLabel={placeholder}
            style={{ fontSize: HEADER_METRICS.searchFontSize }}
            className="ml-2.5 flex-1 py-0 text-[#111827]"
          />
          {currentQuery.length > 0 ? (
            <Pressable
              onPress={() => handleQueryChange('')}
              accessibilityRole="button"
              accessibilityLabel="Clear search"
              className="ml-1 h-8 w-8 items-center justify-center rounded-full active:bg-slate-200"
            >
              <X size={18} color={COLORS.textSecondary} />
            </Pressable>
          ) : null}
        </View>

        {/* RIGHT: Three-dot menu */}
        <Pressable
          onPress={handleToggleDropdown}
          accessibilityRole="button"
          accessibilityLabel="More options"
          style={{
            width: HEADER_METRICS.moreButtonSize,
            height: HEADER_METRICS.moreButtonSize,
          }}
          className="items-center justify-center rounded-full bg-[#F1F5F9] active:bg-slate-200"
        >
          <EllipsisVertical
            size={HEADER_METRICS.moreIconSize}
            color={COLORS.textPrimary}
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
                opacity: dropdownOpacity,
                transform: [
                  { scale: dropdownScale },
                  { translateY: dropdownTranslateY },
                ],
              }}
              className="overflow-hidden rounded-2xl border border-slate-100 bg-white py-1.5 shadow-xl"
            >
              <Pressable
                onPress={handleSelectSettings}
                accessibilityRole="button"
                accessibilityLabel="Settings"
                className="min-h-[50px] flex-row items-center gap-3.5 px-4 py-3 active:bg-[#F1F5F9]"
              >
                <Settings size={20} color={COLORS.textPrimary} />
                <Text className="text-[15px] font-medium text-[#111827]">
                  Settings
                </Text>
              </Pressable>

              <Pressable
                onPress={handleSelectCallSettings}
                accessibilityRole="button"
                accessibilityLabel="Call settings"
                className="min-h-[50px] flex-row items-center gap-3.5 px-4 py-3 active:bg-[#F1F5F9]"
              >
                <PhoneCall size={20} color={COLORS.textPrimary} />
                <Text className="text-[15px] font-medium text-[#111827]">
                  Call settings
                </Text>
              </Pressable>

              <View className="mx-3.5 my-1 h-px bg-slate-100" />

              <Pressable
                onPress={handleSelectHelp}
                accessibilityRole="button"
                accessibilityLabel="Help"
                className="min-h-[50px] flex-row items-center gap-3.5 px-4 py-3 active:bg-[#F1F5F9]"
              >
                <Info size={20} color={COLORS.textSecondary} />
                <Text className="text-[15px] font-medium text-[#111827]">
                  Help
                </Text>
              </Pressable>
            </Animated.View>
          </View>
        </Modal>
      ) : null}

      {/* Left slide-in navigation sidebar */}
      <AppSidebar
        visible={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />
    </>
  );
}
