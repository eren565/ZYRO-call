import React from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import Constants from 'expo-constants';
import {
  Grid2x2Plus,
  OctagonExclamationPoint,
  Phone,
} from 'lucide-react-native';
import Svg, { Path } from 'react-native-svg';

function FacebookIcon({ size = 28, color }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5Z"
        fill={color}
      />
    </Svg>
  );
}

function InstagramIcon({ size = 28, color }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M7.5 2h9A5.5 5.5 0 0 1 22 7.5v9a5.5 5.5 0 0 1-5.5 5.5h-9A5.5 5.5 0 0 1 2 16.5v-9A5.5 5.5 0 0 1 7.5 2Zm0 2A3.5 3.5 0 0 0 4 7.5v9A3.5 3.5 0 0 0 7.5 20h9a3.5 3.5 0 0 0 3.5-3.5v-9A3.5 3.5 0 0 0 16.5 4h-9Zm9.75 1.5a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5ZM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z"
        fill={color}
      />
    </Svg>
  );
}

function WhatsAppIcon({ size = 28, color }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 2a9.93 9.93 0 0 0-8.48 15.12L2 22l5.02-1.47A9.95 9.95 0 1 0 12 2Zm0 18a7.95 7.95 0 0 1-4.06-1.12l-.29-.17-2.98.87.89-2.9-.19-.3A7.96 7.96 0 1 1 12 20Zm4.37-5.97c-.24-.12-1.42-.7-1.64-.78-.22-.08-.38-.12-.54.12-.16.24-.62.78-.76.94-.14.16-.28.18-.52.06a6.56 6.56 0 0 1-1.93-1.19 7.26 7.26 0 0 1-1.34-1.67c-.14-.24-.01-.37.11-.49.11-.11.24-.28.36-.42.12-.14.16-.24.24-.4.08-.16.04-.3-.02-.42-.06-.12-.54-1.3-.74-1.78-.2-.47-.4-.4-.54-.41h-.46c-.16 0-.42.06-.64.3-.22.24-.84.82-.84 2s.86 2.32.98 2.48c.12.16 1.69 2.58 4.1 3.62.57.25 1.02.4 1.37.51.58.18 1.1.16 1.52.1.46-.07 1.42-.58 1.62-1.14.2-.56.2-1.04.14-1.14-.06-.1-.22-.16-.46-.28Z"
        fill={color}
      />
    </Svg>
  );
}

/**
 * Sidebar footer containing troubleshooting CTA, app version info, Made by Us, and social links.
 */
export default function SidebarFooter({
  theme,
  onPressTroubleshooting,
  onPressMadeByUs,
}) {
  const isDark = theme.isDark;
  const version = Constants.expoConfig?.version || '1.0.0';
  const buildNumber =
    Constants.expoConfig?.android?.versionCode ??
    Constants.expoConfig?.ios?.buildNumber ??
    null;

  const configuredSocials = Constants.expoConfig?.extra?.socialLinks || {};

  const socialItems = [
    {
      key: 'facebook',
      label: 'Facebook',
      url: configuredSocials.facebook || null,
      render: (color) => <FacebookIcon size={28} color={color} />,
    },
    {
      key: 'instagram',
      label: 'Instagram',
      url: configuredSocials.instagram || null,
      render: (color) => <InstagramIcon size={28} color={color} />,
    },
    {
      key: 'whatsapp',
      label: 'WhatsApp',
      url: configuredSocials.whatsapp || null,
      render: (color) => <WhatsAppIcon size={28} color={color} />,
    },
    {
      key: 'contact',
      label: 'Phone Contact',
      url: configuredSocials.contact || null,
      render: (color) => <Phone size={26} color={color} />,
    },
  ];

  const handleOpenLink = (url) => {
    if (!url) return;
    Linking.openURL(url).catch(() => {});
  };

  return (
    <View className="pb-4 pt-3">
      {/* Troubleshooting button */}
      <View className="px-4">
        <Pressable
          onPress={onPressTroubleshooting}
          accessibilityRole="button"
          accessibilityLabel="Having trouble or issue?"
          className={`min-h-[50px] flex-row items-center gap-3 rounded-2xl border px-4 py-3 ${
            isDark
              ? 'border-orange-500/30 bg-orange-500/15 active:bg-[#292B33]'
              : 'border-orange-100 bg-orange-50 active:bg-[#F1F5F9]'
          }`}
        >
          <OctagonExclamationPoint size={22} color="#F97316" />
          <Text
            className={`flex-1 text-[14.5px] font-semibold ${
              isDark ? 'text-[#F9FAFB]' : 'text-[#111827]'
            }`}
          >
            Having trouble or issue?
          </Text>
        </Pressable>
      </View>

      {/* App information */}
      <View className="px-5 pt-4">
        <Text
          className={`text-xs font-medium ${
            isDark ? 'text-[#9CA3AF]' : 'text-[#64748B]'
          }`}
        >
          ZYRO v{version}
          {buildNumber ? ` (Build ${buildNumber})` : ''}
        </Text>
      </View>

      <View
        className={`mx-5 my-4 h-px ${
          isDark ? 'bg-[#343640]' : 'bg-[#E5E7EB]'
        }`}
      />

      {/* Made by Us */}
      <Pressable
        onPress={onPressMadeByUs}
        accessibilityRole="button"
        accessibilityLabel="Made by Us - More useful apps from our team"
        className={`mx-2 flex-row items-center gap-3.5 rounded-xl px-3 py-3 ${
          isDark ? 'active:bg-[#292B33]' : 'active:bg-[#F1F5F9]'
        }`}
      >
        <View className="h-10 w-10 items-center justify-center rounded-xl bg-[#22C55E]/15">
          <Grid2x2Plus size={21} color={theme.accent} />
        </View>
        <View className="flex-1">
          <Text
            className={`text-[15px] font-semibold ${
              isDark ? 'text-[#F9FAFB]' : 'text-[#111827]'
            }`}
          >
            Made by Us
          </Text>
          <Text
            className={`mt-0.5 text-xs ${
              isDark ? 'text-[#9CA3AF]' : 'text-[#64748B]'
            }`}
          >
            More useful apps from our team
          </Text>
        </View>
      </Pressable>

      {/* Social media section */}
      <View className="px-5 pt-4">
        <Text
          className={`text-xs font-semibold uppercase tracking-wider ${
            isDark ? 'text-[#9CA3AF]' : 'text-[#64748B]'
          }`}
        >
          Connect with us on
        </Text>

        <View className="mt-3 flex-row items-center gap-3">
          {socialItems.map((item) => {
            const isEnabled = Boolean(item.url);
            return (
              <Pressable
                key={item.key}
                disabled={!isEnabled}
                onPress={() => handleOpenLink(item.url)}
                accessibilityRole="button"
                accessibilityLabel={
                  isEnabled
                    ? item.label
                    : `${item.label} link not configured yet`
                }
                accessibilityState={{ disabled: !isEnabled }}
                className={`h-11 w-11 items-center justify-center rounded-full ${
                  isDark
                    ? 'bg-[#1F2128] active:bg-[#292B33]'
                    : 'bg-[#F8FAFC] active:bg-[#F1F5F9]'
                } ${isEnabled ? 'opacity-100' : 'opacity-45'}`}
              >
                {item.render(
                  isEnabled ? theme.textPrimary : theme.textSecondary
                )}
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}
