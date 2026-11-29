/**
 * Centralized ZYRO asset configuration mapping every selectable app icon
 * to its display metadata, shape metadata, square/circular shape variants,
 * proportional visual scaling, theme-aware loading logo, and Android launcher alias.
 *
 * Asset inventory verified in assets/logo/:
 * - Main icons: Logo.png .. Logo7.png (7 rounded-square designs)
 * - Shape variants: assets/logo/shep icon/circle_logo.png .. circle_logo7.png (7 circle designs)
 * - Loading logos: assets/logo/loadings/loadingLogo.png .. loadingLogo6.png (6 standalone transparent Z logos)
 *   Note: Logo4.png (Midnight / Blue Phone) has no standalone transparent file in assets/logo/loadings/,
 *   so it safely falls back to its transparent shape-matched Blue Phone asset.
 */
export const DEFAULT_APP_ICON_ID = 'classic';

export const APP_ICON_VARIANTS = [
  {
    id: 'classic',
    name: 'Classic ZYRO',
    label: 'Classic ZYRO',
    fileName: 'Logo.png',
    shape: 'rounded-square',
    aliasClass: '.LauncherAliasClassic',
    resourceName: 'ic_launcher_classic',
    roundResourceName: 'ic_launcher_classic_round',
    bgColor: '#111827',
    ringColor: '#22C55E',
    visualScale: 1.06,
    appIcon: require('../../assets/logo/Logo.png'),
    source: require('../../assets/logo/Logo.png'),
    shapeVariants: {
      'rounded-square': require('../../assets/logo/Logo.png'),
      square: require('../../assets/logo/Logo.png'),
      circle: require('../../assets/logo/shep icon/circle_logo.png'),
    },
    loadingLogo: {
      id: 'loading-classic',
      fileName: 'loadings/loadingLogo.png',
      dark: require('../../assets/logo/loadings/loadingLogo.png'),
      light: require('../../assets/logo/loadings/loadingLogo.png'),
      hasStandaloneTransparent: true,
      displaySize: { width: 186, height: 124 },
    },
  },
  {
    id: 'pure-white',
    name: 'Pure White',
    label: 'Pure White',
    fileName: 'Logo2.png',
    shape: 'rounded-square',
    aliasClass: '.LauncherAliasPureWhite',
    resourceName: 'ic_launcher_pure_white',
    roundResourceName: 'ic_launcher_pure_white_round',
    bgColor: '#FFFFFF',
    ringColor: '#F43F5E',
    visualScale: 0.94,
    appIcon: require('../../assets/logo/Logo2.png'),
    source: require('../../assets/logo/Logo2.png'),
    shapeVariants: {
      'rounded-square': require('../../assets/logo/Logo2.png'),
      square: require('../../assets/logo/Logo2.png'),
      circle: require('../../assets/logo/shep icon/circle_logo2.png'),
    },
    loadingLogo: {
      id: 'loading-pink-red',
      fileName: 'loadings/loadingLogo2.png',
      dark: require('../../assets/logo/loadings/loadingLogo2.png'),
      light: require('../../assets/logo/loadings/loadingLogo2.png'),
      hasStandaloneTransparent: true,
      displaySize: { width: 132, height: 132 },
    },
  },
  {
    id: 'mint-glow',
    name: 'Mint Glow',
    label: 'Mint Glow',
    fileName: 'Logo3.png',
    shape: 'rounded-square',
    aliasClass: '.LauncherAliasMintGlow',
    resourceName: 'ic_launcher_mint_glow',
    roundResourceName: 'ic_launcher_mint_glow_round',
    bgColor: '#ECFDF5',
    ringColor: '#EAB308',
    visualScale: 0.98,
    appIcon: require('../../assets/logo/Logo3.png'),
    source: require('../../assets/logo/Logo3.png'),
    shapeVariants: {
      'rounded-square': require('../../assets/logo/Logo3.png'),
      square: require('../../assets/logo/Logo3.png'),
      circle: require('../../assets/logo/shep icon/circle_logo3.png'),
    },
    loadingLogo: {
      id: 'loading-golden',
      fileName: 'loadings/loadingLogo3.png',
      dark: require('../../assets/logo/loadings/loadingLogo3.png'),
      light: require('../../assets/logo/loadings/loadingLogo3.png'),
      hasStandaloneTransparent: true,
      displaySize: { width: 126, height: 126 },
    },
  },
  {
    id: 'midnight',
    name: 'Midnight',
    label: 'Midnight',
    fileName: 'Logo4.png',
    shape: 'rounded-square',
    aliasClass: '.LauncherAliasMidnight',
    resourceName: 'ic_launcher_midnight',
    roundResourceName: 'ic_launcher_midnight_round',
    bgColor: '#090D16',
    ringColor: '#38BDF8',
    visualScale: 1.03,
    appIcon: require('../../assets/logo/Logo4.png'),
    source: require('../../assets/logo/Logo4.png'),
    shapeVariants: {
      'rounded-square': require('../../assets/logo/Logo4.png'),
      square: require('../../assets/logo/Logo4.png'),
      circle: require('../../assets/logo/shep icon/circle_logo4.png'),
    },
    loadingLogo: {
      id: 'loading-blue-phone-fallback',
      fileName: null,
      dark: null,
      light: null,
      hasStandaloneTransparent: false,
      displaySize: { width: 108, height: 108 },
    },
  },
  {
    id: 'emerald',
    name: 'Emerald',
    label: 'Emerald',
    fileName: 'Logo5.png',
    shape: 'rounded-square',
    aliasClass: '.LauncherAliasEmerald',
    resourceName: 'ic_launcher_emerald',
    roundResourceName: 'ic_launcher_emerald_round',
    bgColor: '#064E3B',
    ringColor: '#F97316',
    visualScale: 1.02,
    appIcon: require('../../assets/logo/Logo5.png'),
    source: require('../../assets/logo/Logo5.png'),
    shapeVariants: {
      'rounded-square': require('../../assets/logo/Logo5.png'),
      square: require('../../assets/logo/Logo5.png'),
      circle: require('../../assets/logo/shep icon/circle_logo5.png'),
    },
    loadingLogo: {
      id: 'loading-orange',
      fileName: 'loadings/loadingLogo4.png',
      dark: require('../../assets/logo/loadings/loadingLogo4.png'),
      light: require('../../assets/logo/loadings/loadingLogo4.png'),
      hasStandaloneTransparent: true,
      displaySize: { width: 192, height: 192 },
    },
  },
  {
    id: 'slate',
    name: 'Slate Minimal',
    label: 'Slate Minimal',
    fileName: 'Logo6.png',
    shape: 'rounded-square',
    aliasClass: '.LauncherAliasSlateMinimal',
    resourceName: 'ic_launcher_slate_minimal',
    roundResourceName: 'ic_launcher_slate_minimal_round',
    bgColor: '#334155',
    ringColor: '#D946EF',
    visualScale: 1.0,
    appIcon: require('../../assets/logo/Logo6.png'),
    source: require('../../assets/logo/Logo6.png'),
    shapeVariants: {
      'rounded-square': require('../../assets/logo/Logo6.png'),
      square: require('../../assets/logo/Logo6.png'),
      circle: require('../../assets/logo/shep icon/circle_logo6.png'),
    },
    loadingLogo: {
      id: 'loading-purple-pink',
      fileName: 'loadings/loadingLogo5.png',
      dark: require('../../assets/logo/loadings/loadingLogo5.png'),
      light: require('../../assets/logo/loadings/loadingLogo5.png'),
      hasStandaloneTransparent: true,
      displaySize: { width: 132, height: 132 },
    },
  },
  {
    id: 'carbon',
    name: 'Carbon Lime',
    label: 'Carbon Lime',
    fileName: 'Logo7.png',
    shape: 'rounded-square',
    aliasClass: '.LauncherAliasCarbonLime',
    resourceName: 'ic_launcher_carbon_lime',
    roundResourceName: 'ic_launcher_carbon_lime_round',
    bgColor: '#18181B',
    ringColor: '#EF4444',
    visualScale: 1.0,
    appIcon: require('../../assets/logo/Logo7.png'),
    source: require('../../assets/logo/Logo7.png'),
    shapeVariants: {
      'rounded-square': require('../../assets/logo/Logo7.png'),
      square: require('../../assets/logo/Logo7.png'),
      circle: require('../../assets/logo/shep icon/circle_logo7.png'),
    },
    loadingLogo: {
      id: 'loading-red-cyan',
      fileName: 'loadings/loadingLogo6.png',
      dark: require('../../assets/logo/loadings/loadingLogo6.png'),
      light: require('../../assets/logo/loadings/loadingLogo6.png'),
      hasStandaloneTransparent: true,
      displaySize: { width: 138, height: 138 },
    },
  },
];

export const ALL_LOADING_LOGO_SOURCES = APP_ICON_VARIANTS.flatMap((variant) => {
  const list = [];
  if (variant.loadingLogo?.dark) list.push(variant.loadingLogo.dark);
  if (
    variant.loadingLogo?.light &&
    variant.loadingLogo.light !== variant.loadingLogo.dark
  ) {
    list.push(variant.loadingLogo.light);
  }
  return list;
});

/**
 * Resolves any icon ID (or icon config object) to a valid catalog entry.
 */
export function getAppIconById(iconOrId) {
  if (iconOrId && typeof iconOrId === 'object' && iconOrId.id) {
    return (
      APP_ICON_VARIANTS.find((variant) => variant.id === iconOrId.id) ||
      APP_ICON_VARIANTS[0]
    );
  }
  return (
    APP_ICON_VARIANTS.find((variant) => variant.id === iconOrId) ||
    APP_ICON_VARIANTS[0]
  );
}

/**
 * Automatically selects the shape-specific asset matching the icon's metadata shape
 * (or an explicit container shape such as 'circle' vs 'rounded-square'/'square'),
 * falling back cleanly without stretching or distortion.
 */
export function resolveIconShapeAsset(iconOrId, preferredShape = null) {
  const variant = getAppIconById(iconOrId);
  const shape = preferredShape || variant.shape || 'rounded-square';

  if (shape === 'circle' && variant.shapeVariants?.circle) {
    return {
      shape: 'circle',
      source: variant.shapeVariants.circle,
      visualScale: 0.94,
    };
  }

  if (
    (shape === 'square' || shape === 'rounded-square') &&
    variant.shapeVariants?.[shape]
  ) {
    return {
      shape,
      source: variant.shapeVariants[shape],
      visualScale: variant.visualScale || 1.0,
    };
  }

  return {
    shape: variant.shape || 'rounded-square',
    source: variant.appIcon || variant.source,
    visualScale: variant.visualScale || 1.0,
  };
}

/**
 * Resolves the synchronized loading-screen logo for the selected app icon and active theme.
 */
export function resolveLoadingLogoForIcon(
  iconOrId,
  { isDark = false, preferredShape = null } = {}
) {
  const variant = getAppIconById(iconOrId);
  const loading = variant.loadingLogo;
  const themedSource = isDark ? loading?.dark : loading?.light;

  if (themedSource) {
    return {
      id: loading.id,
      iconId: variant.id,
      source: themedSource,
      width: loading.displaySize?.width || 132,
      height: loading.displaySize?.height || 132,
      hasStandaloneTransparent: Boolean(loading.hasStandaloneTransparent),
      shape: preferredShape || variant.shape,
    };
  }

  const shapeFallback = resolveIconShapeAsset(
    variant,
    preferredShape || variant.shape
  );
  return {
    id: loading?.id || `${variant.id}-fallback`,
    iconId: variant.id,
    source: shapeFallback.source,
    width: loading?.displaySize?.width || 108,
    height: loading?.displaySize?.height || 108,
    hasStandaloneTransparent: false,
    shape: shapeFallback.shape,
  };
}
