import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Path,
  Polygon,
  Rect,
  Stop,
} from 'react-native-svg';

/**
 * Mandatory upper-right photo + camera combination icon matching the reference hero control.
 */
export function ImageCameraBadgeIcon({ size = 22, color = '#E0F2FE', accent = '#38BDF8' }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {/* Main landscape photo frame */}
      <Path
        d="M11.5 18H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v4.5"
        stroke={color}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx="8" cy="8.5" r="1.4" fill={accent} />
      <Path
        d="m3.8 15.2 3.7-3.8a1.2 1.2 0 0 1 1.7 0l2.1 2.2 1.7-1.7a1.2 1.2 0 0 1 1.5-.1"
        stroke={color}
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Corner camera silhouette badge */}
      <Path
        d="M13.5 14.2a1.2 1.2 0 0 1 1.2-1.2h.9l.7-1a.9.9 0 0 1 .75-.4h2a.9.9 0 0 1 .75.4l.7 1h.9a1.2 1.2 0 0 1 1.2 1.2v4.1a1.2 1.2 0 0 1-1.2 1.2h-6.7a1.2 1.2 0 0 1-1.2-1.2v-4.1Z"
        fill="#0F172A"
        stroke={accent}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <Circle cx="18" cy="16.3" r="1.45" stroke={color} strokeWidth="1.35" />
    </Svg>
  );
}

/**
 * Compact SIM chip outline icon matching the Contact Profile SIM selector pill.
 */
export function SimCardIcon({ size = 15, color = '#93C5FD' }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M6 2h9l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z"
        stroke={color}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <Rect
        x="8"
        y="11"
        width="8"
        height="7"
        rx="1.2"
        stroke={color}
        strokeWidth="1.5"
      />
      <Path
        d="M12 11v7M8 14.5h8"
        stroke={color}
        strokeWidth="1.3"
        strokeLinecap="round"
      />
    </Svg>
  );
}

/**
 * Shared WhatsApp vector mark reused across Contact Profile and SidebarFooter.
 */
export function WhatsAppIcon({ size = 22, color = '#22C55E' }) {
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
 * Default atmospheric alpine night backdrop shown when a contact has no custom image/video background.
 */
export function DefaultHeroScenicBackdrop() {
  return (
    <Svg
      width="100%"
      height="100%"
      viewBox="0 0 400 320"
      preserveAspectRatio="xMidYMid slice"
      style={StyleSheet.absoluteFillObject}
    >
      <Defs>
        <LinearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor="#132235" />
          <Stop offset="55%" stopColor="#1A2C40" />
          <Stop offset="100%" stopColor="#0A1018" />
        </LinearGradient>
        <LinearGradient id="ridgeBack" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor="#263B52" stopOpacity="0.9" />
          <Stop offset="100%" stopColor="#0D1722" stopOpacity="0.98" />
        </LinearGradient>
        <LinearGradient id="ridgeFront" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor="#112030" />
          <Stop offset="100%" stopColor="#091018" />
        </LinearGradient>
      </Defs>
      <Rect width="400" height="320" fill="url(#skyGrad)" />
      {/* Subtle misty moonlit horizon glow */}
      <Circle cx="200" cy="110" r="140" fill="#38BDF8" fillOpacity="0.08" />
      {/* Far mountain ridge */}
      <Polygon
        points="-10,235 65,125 145,175 215,75 295,165 355,118 415,235"
        fill="url(#ridgeBack)"
      />
      {/* Mid dark ridge */}
      <Polygon
        points="-10,260 50,168 125,210 205,135 280,205 348,162 415,260"
        fill="url(#ridgeFront)"
      />
      {/* Subtle alpine treeline silhouette */}
      <Path
        d="M0 320V220l14-30 14 30 12-26 12 26 16-36 16 36 14-24 14 24h176l14-24 14 24 16-34 16 34 12-28 12 28 14-30 14 30v100H0Z"
        fill="#081018"
        fillOpacity="0.88"
      />
    </Svg>
  );
}

/**
 * Pure native translucent overlay blending any image or video background cleanly
 * into the lower charcoal surface without SVG gradient ID collisions or video occlusion.
 */
export function HeroBottomFadeOverlay() {
  return (
    <View style={StyleSheet.absoluteFillObject} pointerEvents="none">
      <View
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: '28%',
          backgroundColor: 'rgba(8, 14, 22, 0.34)',
        }}
      />
      <View
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: '38%',
          backgroundColor: 'rgba(9, 16, 24, 0.35)',
        }}
      />
      <View
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: '20%',
          backgroundColor: 'rgba(9, 16, 24, 0.72)',
        }}
      />
      <View
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: 18,
          backgroundColor: '#091018',
        }}
      />
    </View>
  );
}
