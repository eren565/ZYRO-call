/**
 * Shared density-independent (dp/sp) design tokens and sizing constants for ZYRO.
 */
export const COLORS = {
  background: '#FFFFFF',
  surface: '#F1F5F9',
  card: '#F8FAFC',
  border: '#E2E8F0',
  textPrimary: '#111827',
  textSecondary: '#64748B',
  accent: '#39E75F',
  accentDark: '#16A34A',
  danger: '#EF4444',
};

export const HEADER_METRICS = {
  paddingHorizontal: 18,
  paddingVertical: 10,
  gap: 12,
  menuButtonSize: 52,
  menuIconSize: 26,
  searchHeight: 56,
  searchIconSize: 24,
  searchFontSize: 16,
  moreButtonSize: 50,
  moreIconSize: 24,
};

export const CARD_METRICS = {
  minHeight: 80,
  paddingHorizontal: 14,
  paddingVertical: 10,
  borderRadius: 18,
  gap: 9,
  avatarSize: 48,
  avatarFontSize: 17,
  titleSize: 16,
  subtitleSize: 13,
  directionIconSize: 20,
  callButtonSize: 44,
  callIconSize: 22,
};

export const FILTER_METRICS = {
  height: 34,
  paddingHorizontal: 15,
  fontSize: 13.5,
};

export const RECENT_ROW_METRICS = {
  minHeight: 78,
  listHorizontalMargin: 10,
  paddingHorizontal: 11,
  paddingVertical: 7,
  cardGap: 8,
  borderRadius: 18,
  avatarSize: 50,
  avatarFontSize: 19,
  titleSize: 15.5,
  statusTextSize: 11.5,
  metaSize: 11.5,
  statusIconSize: 13,
  badgeHeight: 19,
  actionButtonSize: 40,
  callIconSize: 20,
  actionGap: 7,
};

export const RECENT_SWIPE_CONFIG = {
  // Maximum swipe distance relative to card width, clamped across phone widths
  maxSwipeRatio: 0.8,
  minMaxSwipeDistance: 240,
  maxMaxSwipeDistance: 330,
  // Configurable activation threshold within 35%-44% of maximum allowed swipe distance (default 40%)
  activationRatio: 0.4,
  minActivationRatio: 0.35,
  maxActivationRatio: 0.44,
  panActiveOffsetX: [-14, 14],
  panFailOffsetY: [-10, 10],
  // 5-stop gesture-driven ramps strictly following RED -> GREEN and RED -> PURPLE -> BLUE
  progressStops: [0, 0.25, 0.5, 0.75, 1],
  callColors: ['#EF4444', '#D96A42', '#B59B3D', '#71B34A', '#16A34A'],
  messageColors: ['#EF4444', '#C34B79', '#8646A9', '#5556C5', '#0EA5E9'],
};

export const SIDEBAR_METRICS = {
  maxWidth: 312,
  logoBoxSize: 44,
  logoSize: 34,
  brandFontSize: 22,
  closeButtonSize: 44,
  closeIconSize: 22,
  avatarSize: 56,
  avatarIconSize: 26,
  profileNameSize: 18,
  profilePhoneSize: 14,
  navRowMinHeight: 56,
  navIconSize: 24,
  navFontSize: 16,
  groupSeparatorMargin: 16,
};

export const TAB_BAR_METRICS = {
  baseHeight: 70,
  iconSize: 27,
  labelFontSize: 14,
};

export const FAB_METRICS = {
  size: 68,
  iconSize: 28,
  marginRight: 20,
  marginBottomAboveTabs: 18,
};
