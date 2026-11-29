const fs = require('fs');
const path = require('path');
const { withAndroidManifest, withDangerousMod } = require('expo/config-plugins');

const LAUNCHER_ALIASES = [
  {
    name: '.LauncherAliasClassic',
    sourceFile: 'Logo.png',
    roundSourceFile: path.join('shep icon', 'circle_logo.png'),
    resourceName: 'ic_launcher_classic',
    roundResourceName: 'ic_launcher_classic_round',
    defaultEnabled: true,
  },
  {
    name: '.LauncherAliasPureWhite',
    sourceFile: 'Logo2.png',
    roundSourceFile: path.join('shep icon', 'circle_logo2.png'),
    resourceName: 'ic_launcher_pure_white',
    roundResourceName: 'ic_launcher_pure_white_round',
    defaultEnabled: false,
  },
  {
    name: '.LauncherAliasMintGlow',
    sourceFile: 'Logo3.png',
    roundSourceFile: path.join('shep icon', 'circle_logo3.png'),
    resourceName: 'ic_launcher_mint_glow',
    roundResourceName: 'ic_launcher_mint_glow_round',
    defaultEnabled: false,
  },
  {
    name: '.LauncherAliasMidnight',
    sourceFile: 'Logo4.png',
    roundSourceFile: path.join('shep icon', 'circle_logo4.png'),
    resourceName: 'ic_launcher_midnight',
    roundResourceName: 'ic_launcher_midnight_round',
    defaultEnabled: false,
  },
  {
    name: '.LauncherAliasEmerald',
    sourceFile: 'Logo5.png',
    roundSourceFile: path.join('shep icon', 'circle_logo5.png'),
    resourceName: 'ic_launcher_emerald',
    roundResourceName: 'ic_launcher_emerald_round',
    defaultEnabled: false,
  },
  {
    name: '.LauncherAliasSlateMinimal',
    sourceFile: 'Logo6.png',
    roundSourceFile: path.join('shep icon', 'circle_logo6.png'),
    resourceName: 'ic_launcher_slate_minimal',
    roundResourceName: 'ic_launcher_slate_minimal_round',
    defaultEnabled: false,
  },
  {
    name: '.LauncherAliasCarbonLime',
    sourceFile: 'Logo7.png',
    roundSourceFile: path.join('shep icon', 'circle_logo7.png'),
    resourceName: 'ic_launcher_carbon_lime',
    roundResourceName: 'ic_launcher_carbon_lime_round',
    defaultEnabled: false,
  },
];

/**
 * Copies the 7 ZYRO rounded-square icons AND 7 circular shape-variant icons
 * into Android mipmap-xxxhdpi resources, then declares 7 mutually exclusive
 * <activity-alias> launcher entries on MainActivity.
 */
function withZyroLauncherIcons(config) {
  config = withDangerousMod(config, [
    'android',
    async (modConfig) => {
      const projectRoot = modConfig.modRequest.projectRoot;
      const platformProjectRoot = modConfig.modRequest.platformProjectRoot;
      const mipmapDir = path.join(
        platformProjectRoot,
        'app',
        'src',
        'main',
        'res',
        'mipmap-xxxhdpi'
      );

      fs.mkdirSync(mipmapDir, { recursive: true });

      for (const alias of LAUNCHER_ALIASES) {
        const srcPath = path.join(projectRoot, 'assets', 'logo', alias.sourceFile);
        const destPath = path.join(mipmapDir, `${alias.resourceName}.png`);
        if (fs.existsSync(srcPath)) {
          fs.copyFileSync(srcPath, destPath);
        }

        const roundSrcPath = path.join(
          projectRoot,
          'assets',
          'logo',
          alias.roundSourceFile
        );
        const roundDestPath = path.join(
          mipmapDir,
          `${alias.roundResourceName}.png`
        );
        if (fs.existsSync(roundSrcPath)) {
          fs.copyFileSync(roundSrcPath, roundDestPath);
        }
      }

      return modConfig;
    },
  ]);

  config = withAndroidManifest(config, (modConfig) => {
    const manifest = modConfig.modResults;
    const application = manifest.manifest.application?.[0];
    if (!application) return modConfig;

    const activities = application.activity || [];
    const mainActivity =
      activities.find((act) => act.$?.['android:name'] === '.MainActivity') ||
      activities[0];

    if (mainActivity && Array.isArray(mainActivity['intent-filter'])) {
      // Remove android.intent.category.LAUNCHER from MainActivity so only the active
      // <activity-alias> appears in the launcher (prevents duplicate app drawer icons).
      for (const filter of mainActivity['intent-filter']) {
        if (Array.isArray(filter.category)) {
          filter.category = filter.category.filter(
            (cat) => cat.$?.['android:name'] !== 'android.intent.category.LAUNCHER'
          );
        }
      }
      mainActivity['intent-filter'] = mainActivity['intent-filter'].filter(
        (filter) =>
          filter.action &&
          filter.action.length > 0 &&
          (filter.category?.length > 0 || filter.data?.length > 0)
      );
    }

    const aliasNames = new Set(LAUNCHER_ALIASES.map((a) => a.name));
    const existingAliases = (application['activity-alias'] || []).filter(
      (item) => !aliasNames.has(item.$?.['android:name'])
    );

    const targetActivity = mainActivity?.$?.['android:name'] || '.MainActivity';

    const generatedAliases = LAUNCHER_ALIASES.map((alias) => ({
      $: {
        'android:name': alias.name,
        'android:enabled': alias.defaultEnabled ? 'true' : 'false',
        'android:exported': 'true',
        'android:icon': `@mipmap/${alias.resourceName}`,
        'android:roundIcon': `@mipmap/${alias.roundResourceName}`,
        'android:label': '@string/app_name',
        'android:targetActivity': targetActivity,
      },
      'intent-filter': [
        {
          action: [{ $: { 'android:name': 'android.intent.action.MAIN' } }],
          category: [{ $: { 'android:name': 'android.intent.category.LAUNCHER' } }],
        },
      ],
    }));

    application['activity-alias'] = [...existingAliases, ...generatedAliases];
    return modConfig;
  });

  return config;
}

module.exports = withZyroLauncherIcons;
