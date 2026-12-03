import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  Pressable,
  ScrollView,
  Share,
  View,
  useWindowDimensions,
} from 'react-native';
import Constants from 'expo-constants';
import { usePathname } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Activity,
  CircleQuestionMark,
  Heart,
  NotepadText,
  Palette,
  PhoneCall,
  PhoneOutgoing,
  Settings,
  Share2,
  ShieldCheck,
  Smartphone,
} from 'lucide-react-native';
import SidebarHeader from './SidebarHeader';
import SidebarMenuItem from './SidebarMenuItem';
import SidebarFooter from './SidebarFooter';
import { useAppPreferences } from '../../context/AppPreferencesContext';
import { safeNavigate, safePush } from '../../utils/navigation';

function CustomizeCallIcon({ size, color, isDark }) {
  return (
    <View className="relative items-center justify-center">
      <Smartphone size={size} color={color} />
      <View
        className={`absolute -bottom-0.5 -right-1 rounded-full p-[1px] ${
          isDark ? 'bg-[#17181D]' : 'bg-white'
        }`}
      >
        <Settings size={10} color={color} />
      </View>
    </View>
  );
}

/**
 * Feature-rich left-to-right slide-in navigation drawer for ZYRO styled with NativeWind.
 */
export default React.memo(function AppSidebar({ visible, onClose, onCloseComplete }) {
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();
  const sidebarWidth = Math.min(320, Math.round(screenWidth * 0.78));

  const pathname = usePathname();
  const { theme } = useAppPreferences();
  const isDark = theme.isDark;
  const [modalVisible, setModalVisible] = useState(false);

  const translateX = useRef(new Animated.Value(-sidebarWidth)).current;
  const backdropOpacity = useRef(new Animated.Value(0)).current;
  const activeAnimRef = useRef(null);
  const skipCloseAnimRef = useRef(false);

  useEffect(() => {
    if (visible) {
      skipCloseAnimRef.current = false;
      setModalVisible(true);
      activeAnimRef.current?.stop();
      translateX.setValue(-sidebarWidth);
      backdropOpacity.setValue(0);

      activeAnimRef.current = Animated.parallel([
        Animated.timing(translateX, {
          toValue: 0,
          duration: 210,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(backdropOpacity, {
          toValue: 1,
          duration: 210,
          useNativeDriver: true,
        }),
      ]);
      activeAnimRef.current.start();
    } else if (modalVisible) {
      activeAnimRef.current?.stop();
      if (skipCloseAnimRef.current) {
        skipCloseAnimRef.current = false;
        setModalVisible(false);
        onCloseComplete?.();
        return;
      }

      activeAnimRef.current = Animated.parallel([
        Animated.timing(translateX, {
          toValue: -sidebarWidth,
          duration: 180,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(backdropOpacity, {
          toValue: 0,
          duration: 180,
          useNativeDriver: true,
        }),
      ]);
      activeAnimRef.current.start(({ finished }) => {
        if (finished) {
          setModalVisible(false);
          onCloseComplete?.();
        }
      });
    }
  }, [visible, modalVisible, sidebarWidth, translateX, backdropOpacity, onCloseComplete]);

  const navigateAndClose = useCallback(
    (route, options = {}) => {
      const isCurrent = options.matchPaths?.includes(pathname);
      if (isCurrent) {
        onClose?.();
        return;
      }

      // Immediately close the Modal overlay so its fade-out never stalls the Stack push transition.
      skipCloseAnimRef.current = true;
      activeAnimRef.current?.stop();
      setModalVisible(false);
      onCloseComplete?.();
      onClose?.();

      requestAnimationFrame(() => {
        if (options.useNavigate) {
          safeNavigate(route);
        } else {
          safePush(route);
        }
      });
    },
    [pathname, onClose]
  );

  const handleTellAFriend = useCallback(async () => {
    skipCloseAnimRef.current = true;
    activeAnimRef.current?.stop();
    setModalVisible(false);
    onClose?.();
    const downloadUrl = Constants.expoConfig?.extra?.downloadUrl;
    const message = downloadUrl
      ? `Try ZYRO — a clean, customizable calling app: ${downloadUrl}`
      : 'Try ZYRO — Your calls. Your style. A modern, customizable Android calling app.';

    try {
      await Share.share({
        title: 'ZYRO Calling App',
        message,
      });
    } catch {
      // User dismissed share sheet
    }
  }, [onClose]);

  const mainMenuItems = useMemo(
    () => [
      {
        key: 'customize-call',
        label: 'Customize Call Screen',
        route: '/customize-call',
        matchPaths: ['/customize-call'],
        renderIcon: ({ size, color }) => (
          <CustomizeCallIcon size={size} color={color} isDark={isDark} />
        ),
      },
      {
        key: 'personalization',
        label: 'Personalize ZYRO',
        route: '/personalization',
        matchPaths: ['/personalization'],
        renderIcon: ({ size, color }) => <Palette size={size} color={color} />,
      },
      {
        key: 'call-status',
        label: 'Call Status',
        route: '/call-status',
        matchPaths: ['/call-status'],
        renderIcon: ({ size, color }) => <Activity size={size} color={color} />,
      },
      {
        key: 'notes',
        label: 'Notes',
        route: '/(tabs)/notes',
        matchPaths: ['/notes'],
        useNavigate: true,
        renderIcon: ({ size, color }) => (
          <NotepadText size={size} color={color} />
        ),
      },
      {
        key: 'manage-calls',
        label: 'Manage Calls',
        route: '/manage-calls',
        matchPaths: ['/manage-calls'],
        renderIcon: ({ size, color }) => (
          <PhoneCall size={size} color={color} />
        ),
      },
      {
        key: 'after-call',
        label: 'After Call Options',
        route: '/after-call',
        matchPaths: ['/after-call'],
        renderIcon: ({ size, color }) => (
          <PhoneOutgoing size={size} color={color} />
        ),
      },
      {
        key: 'settings',
        label: 'Settings',
        route: '/settings',
        matchPaths: ['/settings'],
        renderIcon: ({ size, color }) => <Settings size={size} color={color} />,
      },
    ],
    [isDark]
  );

  const supportMenuItems = useMemo(
    () => [
      {
        key: 'support',
        label: 'Contact Support',
        route: '/support',
        matchPaths: ['/support'],
        renderIcon: ({ size, color }) => (
          <CircleQuestionMark size={size} color={color} />
        ),
      },
      {
        key: 'share',
        label: 'Tell a Friend About ZYRO',
        onPress: handleTellAFriend,
        renderIcon: ({ size, color }) => <Share2 size={size} color={color} />,
      },
      {
        key: 'feedback',
        label: 'Give Us Feedback!',
        route: '/feedback',
        matchPaths: ['/feedback'],
        renderIcon: ({ size, color }) => <Heart size={size} color={color} />,
      },
      {
        key: 'privacy-policy',
        label: 'Privacy Policy',
        route: '/privacy-policy',
        matchPaths: ['/privacy-policy'],
        renderIcon: ({ size, color }) => (
          <ShieldCheck size={size} color={color} />
        ),
      },
    ],
    [handleTellAFriend]
  );

  if (!modalVisible && !visible) {
    return null;
  }

  return (
    <Modal
      visible={modalVisible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View className="flex-1 flex-row">
        <Animated.View
          style={{ opacity: backdropOpacity }}
          className="absolute inset-0 bg-black/50"
        >
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Close sidebar overlay"
            className="flex-1"
          />
        </Animated.View>

        <Animated.View
          style={{
            width: sidebarWidth,
            transform: [{ translateX }],
            paddingTop: Math.max(insets.top, 14),
            paddingBottom: Math.max(insets.bottom, 10),
            elevation: 18,
          }}
          className={`h-full overflow-hidden rounded-r-3xl shadow-2xl ${
            isDark ? 'bg-[#17181D]' : 'bg-white'
          }`}
        >
          <SidebarHeader theme={theme} onClose={onClose} />

          <View
            className={`mx-5 mb-2 h-px ${
              isDark ? 'bg-[#343640]' : 'bg-[#E5E7EB]'
            }`}
          />

          <ScrollView
            className="flex-1"
            contentContainerClassName="pb-3"
            showsVerticalScrollIndicator={false}
          >
            {/* Main menu */}
            <View className="gap-0.5 py-1">
              {mainMenuItems.map((item) => (
                <SidebarMenuItem
                  key={item.key}
                  label={item.label}
                  active={Boolean(item.matchPaths?.includes(pathname))}
                  theme={theme}
                  renderIcon={item.renderIcon}
                  onPress={() =>
                    navigateAndClose(item.route, {
                      matchPaths: item.matchPaths,
                      useNavigate: item.useNavigate,
                    })
                  }
                />
              ))}
            </View>

            {/* Thin divider after Settings */}
            <View
              className={`mx-5 my-2.5 h-px ${
                isDark ? 'bg-[#343640]' : 'bg-[#E5E7EB]'
              }`}
            />

            {/* Support & information */}
            <View className="gap-0.5 py-1">
              {supportMenuItems.map((item) => (
                <SidebarMenuItem
                  key={item.key}
                  label={item.label}
                  active={Boolean(item.matchPaths?.includes(pathname))}
                  theme={theme}
                  renderIcon={item.renderIcon}
                  onPress={
                    item.onPress
                      ? item.onPress
                      : () =>
                          navigateAndClose(item.route, {
                            matchPaths: item.matchPaths,
                          })
                  }
                />
              ))}
            </View>

            <SidebarFooter
              theme={theme}
              onPressTroubleshooting={() =>
                navigateAndClose('/troubleshooting', {
                  matchPaths: ['/troubleshooting'],
                })
              }
              onPressMadeByUs={() =>
                navigateAndClose('/apps-by-us', {
                  matchPaths: ['/apps-by-us'],
                })
              }
            />
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
});
