/**
 * Catalog of all 7 ZYRO app icon variants mapped to assets/logo files
 * and native Android activity-alias component suffixes.
 */
export const APP_ICON_VARIANTS = [
  {
    id: 'classic',
    label: 'Classic ZYRO',
    fileName: 'Logo.png',
    aliasClass: '.LauncherAliasClassic',
    resourceName: 'ic_launcher_classic',
    bgColor: '#111827',
    ringColor: '#22C55E',
    source: require('../../assets/logo/Logo.png'),
  },
  {
    id: 'pure-white',
    label: 'Pure White',
    fileName: 'Logo2.png',
    aliasClass: '.LauncherAliasPureWhite',
    resourceName: 'ic_launcher_pure_white',
    bgColor: '#FFFFFF',
    ringColor: '#CBD5E1',
    source: require('../../assets/logo/Logo2.png'),
  },
  {
    id: 'mint-glow',
    label: 'Mint Glow',
    fileName: 'Logo3.png',
    aliasClass: '.LauncherAliasMintGlow',
    resourceName: 'ic_launcher_mint_glow',
    bgColor: '#ECFDF5',
    ringColor: '#16A34A',
    source: require('../../assets/logo/Logo3.png'),
  },
  {
    id: 'midnight',
    label: 'Midnight',
    fileName: 'Logo4.png',
    aliasClass: '.LauncherAliasMidnight',
    resourceName: 'ic_launcher_midnight',
    bgColor: '#090D16',
    ringColor: '#39E75F',
    source: require('../../assets/logo/Logo4.png'),
  },
  {
    id: 'emerald',
    label: 'Emerald',
    fileName: 'Logo5.png',
    aliasClass: '.LauncherAliasEmerald',
    resourceName: 'ic_launcher_emerald',
    bgColor: '#064E3B',
    ringColor: '#34D399',
    source: require('../../assets/logo/Logo5.png'),
  },
  {
    id: 'slate',
    label: 'Slate Minimal',
    fileName: 'Logo6.png',
    aliasClass: '.LauncherAliasSlateMinimal',
    resourceName: 'ic_launcher_slate_minimal',
    bgColor: '#334155',
    ringColor: '#94A3B8',
    source: require('../../assets/logo/Logo6.png'),
  },
  {
    id: 'carbon',
    label: 'Carbon Lime',
    fileName: 'Logo7.png',
    aliasClass: '.LauncherAliasCarbonLime',
    resourceName: 'ic_launcher_carbon_lime',
    bgColor: '#18181B',
    ringColor: '#84CC16',
    source: require('../../assets/logo/Logo7.png'),
  },
];

export function getAppIconById(iconId) {
  return (
    APP_ICON_VARIANTS.find((variant) => variant.id === iconId) ||
    APP_ICON_VARIANTS[0]
  );
}
