import AsyncStorage from '@react-native-async-storage/async-storage';

export const AVATAR_LIBRARY_STORAGE_KEY = 'zyro_avatar_library_v1';
export const SIMPLE_STYLE_ID = 'simple-style';
export const CHRONICLES_PACK_ID = 'chronicles-of-the-supernatural';
export const LITTLE_WEIRD_LEGENDS_PACK_ID = 'little-weird-legends';
export const ETERNAL_GALAXY_WONDERS_PACK_ID = 'eternal-galaxy-wonders';
export const CRAZY_ALPHABETS_PACK_ID = 'crazy-alphabets';

export const CHRONICLES_AVATARS = [
  {
    id: 'jatayu',
    collectionId: CHRONICLES_PACK_ID,
    name: 'Jatayu',
    subtitle: 'Legendary warrior bird',
    source: require('../../assets/zyro_avatar_library/Chronicles of the Supernatural/fiery_Griffin.png'),
  },
  {
    id: 'kappa',
    collectionId: CHRONICLES_PACK_ID,
    name: 'Kappa',
    subtitle: 'Japanese water yokai',
    source: require('../../assets/zyro_avatar_library/Chronicles of the Supernatural/water_fighter_kappa.png'),
  },
  {
    id: 'tanuki',
    collectionId: CHRONICLES_PACK_ID,
    name: 'Tanuki',
    subtitle: 'Mischievous spirit',
    source: require('../../assets/zyro_avatar_library/Chronicles of the Supernatural/tanuki_Trickster.png'),
  },
  {
    id: 'yurei',
    collectionId: CHRONICLES_PACK_ID,
    name: 'Yūrei',
    subtitle: 'Haunting spectral phantom',
    source: require('../../assets/zyro_avatar_library/Chronicles of the Supernatural/haunting_Yūrei.png'),
  },
  {
    id: 'jorogumo',
    collectionId: CHRONICLES_PACK_ID,
    name: 'Jorōgumo',
    subtitle: 'Mystic web-weaving yokai',
    source: require('../../assets/zyro_avatar_library/Chronicles of the Supernatural/Jorōgumo.png'),
  },
  {
    id: 'gashadokuro',
    collectionId: CHRONICLES_PACK_ID,
    name: 'Gashadokuro',
    subtitle: 'Colossal skeletal guardian',
    source: require('../../assets/zyro_avatar_library/Chronicles of the Supernatural/gashadokuro.png'),
  },
  {
    id: 'nekomata',
    collectionId: CHRONICLES_PACK_ID,
    name: 'Nekomata',
    subtitle: 'Twin-tailed mystical cat',
    source: require('../../assets/zyro_avatar_library/Chronicles of the Supernatural/nekomata.png'),
  },
];

export const LITTLE_WEIRD_LEGENDS_AVATARS = [
  {
    id: 'lwl-cool-teal-blob',
    collectionId: LITTLE_WEIRD_LEGENDS_PACK_ID,
    name: 'Cool Teal Blob',
    subtitle: 'Chill mascot creature',
    source: require('../../assets/zyro_avatar_library/LITTLE WEIRD LEGENDS/cool_Teal_Blob_ Mascot.png'),
  },
  {
    id: 'lwl-devilish',
    collectionId: LITTLE_WEIRD_LEGENDS_PACK_ID,
    name: 'Devilish',
    subtitle: 'Cheeky little troublemaker',
    source: require('../../assets/zyro_avatar_library/LITTLE WEIRD LEGENDS/devilish.png'),
  },
  {
    id: 'lwl-furious-orange',
    collectionId: LITTLE_WEIRD_LEGENDS_PACK_ID,
    name: 'Furious Orange',
    subtitle: 'Fiery tempered mini legend',
    source: require('../../assets/zyro_avatar_library/LITTLE WEIRD LEGENDS/furious_Orange.png'),
  },
  {
    id: 'lwl-glitchy',
    collectionId: LITTLE_WEIRD_LEGENDS_PACK_ID,
    name: 'Glitchy',
    subtitle: 'Pixel-warped cyber sprite',
    source: require('../../assets/zyro_avatar_library/LITTLE WEIRD LEGENDS/glitchy.png'),
  },
  {
    id: 'lwl-goofy-cyan',
    collectionId: LITTLE_WEIRD_LEGENDS_PACK_ID,
    name: 'Goofy Cyan',
    subtitle: 'Silly wide-eyed oddball',
    source: require('../../assets/zyro_avatar_library/LITTLE WEIRD LEGENDS/Goofy_Cyan.png'),
  },
  {
    id: 'lwl-laughing-orange',
    collectionId: LITTLE_WEIRD_LEGENDS_PACK_ID,
    name: 'Laughing Orange',
    subtitle: 'Hyper giggling spark',
    source: require('../../assets/zyro_avatar_library/LITTLE WEIRD LEGENDS/laughing_Orange.png'),
  },
  {
    id: 'lwl-lightning-emblem',
    collectionId: LITTLE_WEIRD_LEGENDS_PACK_ID,
    name: 'Lightning Emblem',
    subtitle: 'High-voltage electric spirit',
    source: require('../../assets/zyro_avatar_library/LITTLE WEIRD LEGENDS/lightning_Emblem.png'),
  },
  {
    id: 'lwl-melt-monster',
    collectionId: LITTLE_WEIRD_LEGENDS_PACK_ID,
    name: 'Melt Monster',
    subtitle: 'Gooey dripping phantom',
    source: require('../../assets/zyro_avatar_library/LITTLE WEIRD LEGENDS/mELT_MONSTER.png'),
  },
  {
    id: 'lwl-night-nibbler',
    collectionId: LITTLE_WEIRD_LEGENDS_PACK_ID,
    name: 'Night Nibbler',
    subtitle: 'Midnight snacking shadow',
    source: require('../../assets/zyro_avatar_library/LITTLE WEIRD LEGENDS/night_Nibbler.png'),
  },
  {
    id: 'lwl-odd-smile',
    collectionId: LITTLE_WEIRD_LEGENDS_PACK_ID,
    name: 'Odd Smile',
    subtitle: 'Eerie grinning trickster',
    source: require('../../assets/zyro_avatar_library/LITTLE WEIRD LEGENDS/oDD_SMILE.png'),
  },
  {
    id: 'lwl-queasy',
    collectionId: LITTLE_WEIRD_LEGENDS_PACK_ID,
    name: 'Queasy',
    subtitle: 'Dizzy green mischief',
    source: require('../../assets/zyro_avatar_library/LITTLE WEIRD LEGENDS/queasy.png'),
  },
  {
    id: 'lwl-shivering-blue',
    collectionId: LITTLE_WEIRD_LEGENDS_PACK_ID,
    name: 'Shivering Blue',
    subtitle: 'Frostbitten little legend',
    source: require('../../assets/zyro_avatar_library/LITTLE WEIRD LEGENDS/shivering_Blue.png'),
  },
  {
    id: 'lwl-shocker',
    collectionId: LITTLE_WEIRD_LEGENDS_PACK_ID,
    name: 'Shocker',
    subtitle: 'Zap-charged wildling',
    source: require('../../assets/zyro_avatar_library/LITTLE WEIRD LEGENDS/shocker.png'),
  },
];

function formatAvatarTitleFromFile(filename) {
  const base = String(filename || '')
    .replace(/^\.\//, '')
    .replace(/\.(png|webp)$/i, '');
  return base
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function buildGalaxyAvatarId(filename) {
  const slug = String(filename || '')
    .replace(/^\.\//, '')
    .replace(/\.(png|webp)$/i, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `egw-${slug}`;
}

function loadEternalGalaxyWondersAvatars() {
  try {
    // Auto-discover supported PNG and WebP images directly from ETERNAL GALAXY WONDERS.
    const ctx = require.context(
      '../../assets/zyro_avatar_library/ETERNAL GALAXY WONDERS',
      false,
      /\.(png|webp)$/i
    );

    const items = [];
    const seenIds = new Set();

    for (const key of ctx.keys()) {
      if (!/\.(png|webp)$/i.test(key)) continue;
      let source = null;
      try {
        source = ctx(key);
      } catch {
        source = null;
      }
      if (!source) continue;

      const id = buildGalaxyAvatarId(key);
      if (!id || seenIds.has(id)) continue;
      seenIds.add(id);

      const name = formatAvatarTitleFromFile(key);
      items.push({
        id,
        collectionId: ETERNAL_GALAXY_WONDERS_PACK_ID,
        name: name || id,
        filename: key.replace(/^\.\//, ''),
        subtitle: 'Cosmic wonder avatar',
        source,
      });
    }

    return items.sort((a, b) => a.name.localeCompare(b.name));
  } catch {
    return [];
  }
}

export const ETERNAL_GALAXY_WONDERS_AVATARS = loadEternalGalaxyWondersAvatars();

function buildCrazyAlphabetEntry({
  id,
  name,
  code,
  filename,
  subtitle,
  source,
  isCountryCodeBadge = false,
}) {
  if (!source) return null;
  return {
    id,
    collectionId: CRAZY_ALPHABETS_PACK_ID,
    name,
    code,
    filename,
    imagePath: `assets/zyro_avatar_library/Crazy Alphabets/${filename}`,
    subtitle,
    source,
    isCountryCodeBadge,
    // Treat +91 as an optional country-code badge for manual assignment only.
    excludeFromAutoAssign: isCountryCodeBadge,
  };
}

function safeRequireCrazyAsset(loader) {
  try {
    return loader();
  } catch {
    return null;
  }
}

export const CRAZY_ALPHABETS_AVATARS = [
  buildCrazyAlphabetEntry({
    id: 'ca-a-stair',
    name: 'a_stair',
    code: 'A',
    filename: 'a_stair.png',
    subtitle: 'Crazy Alphabet A',
    source: safeRequireCrazyAsset(() =>
      require('../../assets/zyro_avatar_library/Crazy Alphabets/a_stair.png')
    ),
  }),
  buildCrazyAlphabetEntry({
    id: 'ca-b-crazylough',
    name: 'B_crazyLough',
    code: 'B',
    filename: 'B_crazyLough.png',
    subtitle: 'Crazy Alphabet B',
    source: safeRequireCrazyAsset(() =>
      require('../../assets/zyro_avatar_library/Crazy Alphabets/B_crazyLough.png')
    ),
  }),
  buildCrazyAlphabetEntry({
    id: 'ca-c-crazycruncher',
    name: 'C_crazyCruncher',
    code: 'C',
    filename: 'C_crazyCruncher.png',
    subtitle: 'Crazy Alphabet C',
    source: safeRequireCrazyAsset(() =>
      require('../../assets/zyro_avatar_library/Crazy Alphabets/C_crazyCruncher.png')
    ),
  }),
  buildCrazyAlphabetEntry({
    id: 'ca-d-crazydoom',
    name: 'D_crazyDoom',
    code: 'D',
    filename: 'D_crazyDoom.png',
    subtitle: 'Crazy Alphabet D',
    source: safeRequireCrazyAsset(() =>
      require('../../assets/zyro_avatar_library/Crazy Alphabets/D_crazyDoom.png')
    ),
  }),
  buildCrazyAlphabetEntry({
    id: 'ca-e-crazyfreakeye',
    name: 'E_crazyFreakEye',
    code: 'E',
    filename: 'E_crazyFreakEye.png',
    subtitle: 'Crazy Alphabet E',
    source: safeRequireCrazyAsset(() =>
      require('../../assets/zyro_avatar_library/Crazy Alphabets/E_crazyFreakEye.png')
    ),
  }),
  buildCrazyAlphabetEntry({
    id: 'ca-f-crazyfizzy',
    name: 'F_crazyFizzy',
    code: 'F',
    filename: 'F_crazyFizzy.png',
    subtitle: 'Crazy Alphabet F',
    source: safeRequireCrazyAsset(() =>
      require('../../assets/zyro_avatar_library/Crazy Alphabets/F_crazyFizzy.png')
    ),
  }),
  buildCrazyAlphabetEntry({
    id: 'ca-g-crazzydizzy',
    name: 'G_crazzyDizzy',
    code: 'G',
    filename: 'G_crazzyDizzy.png',
    subtitle: 'Crazy Alphabet G',
    source: safeRequireCrazyAsset(() =>
      require('../../assets/zyro_avatar_library/Crazy Alphabets/G_crazzyDizzy.png')
    ),
  }),
  buildCrazyAlphabetEntry({
    id: 'ca-h-crazyhoopzy',
    name: 'H_crazyHoopzy',
    code: 'H',
    filename: 'H_crazyHoopzy.png',
    subtitle: 'Crazy Alphabet H',
    source: safeRequireCrazyAsset(() =>
      require('../../assets/zyro_avatar_library/Crazy Alphabets/H_crazyHoopzy.png')
    ),
  }),
  buildCrazyAlphabetEntry({
    id: 'ca-i-crazyitchy',
    name: 'I_crazyItchy',
    code: 'I',
    filename: 'I_crazyItchy.png',
    subtitle: 'Crazy Alphabet I',
    source: safeRequireCrazyAsset(() =>
      require('../../assets/zyro_avatar_library/Crazy Alphabets/I_crazyItchy.png')
    ),
  }),
  buildCrazyAlphabetEntry({
    id: 'ca-j-crazycreepyjuju',
    name: 'J_crazyCreepyJuju',
    code: 'J',
    filename: 'J_crazyCreepyJuju.png',
    subtitle: 'Crazy Alphabet J',
    source: safeRequireCrazyAsset(() =>
      require('../../assets/zyro_avatar_library/Crazy Alphabets/J_crazyCreepyJuju.png')
    ),
  }),
  buildCrazyAlphabetEntry({
    id: 'ca-k-crazykruxo',
    name: 'K_crazyKruxo',
    code: 'K',
    filename: 'K_crazyKruxo.png',
    subtitle: 'Crazy Alphabet K',
    source: safeRequireCrazyAsset(() =>
      require('../../assets/zyro_avatar_library/Crazy Alphabets/K_crazyKruxo.png')
    ),
  }),
  buildCrazyAlphabetEntry({
    id: 'ca-l-crazylumpy',
    name: 'L_crazyLumpy',
    code: 'L',
    filename: 'L_crazyLumpy.png',
    subtitle: 'Crazy Alphabet L',
    source: safeRequireCrazyAsset(() =>
      require('../../assets/zyro_avatar_library/Crazy Alphabets/L_crazyLumpy.png')
    ),
  }),
  buildCrazyAlphabetEntry({
    id: 'ca-m-crazymad',
    name: 'M_crazyMad',
    code: 'M',
    filename: 'M_crazyMad.png',
    subtitle: 'Crazy Alphabet M',
    source: safeRequireCrazyAsset(() =>
      require('../../assets/zyro_avatar_library/Crazy Alphabets/M_crazyMad.png')
    ),
  }),
  buildCrazyAlphabetEntry({
    id: 'ca-n-crazynonzy',
    name: 'N_crazyNonzy',
    code: 'N',
    filename: 'N_crazyNonzy.png',
    subtitle: 'Crazy Alphabet N',
    source: safeRequireCrazyAsset(() =>
      require('../../assets/zyro_avatar_library/Crazy Alphabets/N_crazyNonzy.png')
    ),
  }),
  buildCrazyAlphabetEntry({
    id: 'ca-o-crazyoopsy',
    name: 'O_crazyOopsy',
    code: 'O',
    filename: 'O_crazyOopsy.png',
    subtitle: 'Crazy Alphabet O',
    source: safeRequireCrazyAsset(() =>
      require('../../assets/zyro_avatar_library/Crazy Alphabets/O_crazyOopsy.png')
    ),
  }),
  buildCrazyAlphabetEntry({
    id: 'ca-p-crazypunk',
    name: 'P_crazyPunk',
    code: 'P',
    filename: 'P_crazyPunk.png',
    subtitle: 'Crazy Alphabet P',
    source: safeRequireCrazyAsset(() =>
      require('../../assets/zyro_avatar_library/Crazy Alphabets/P_crazyPunk.png')
    ),
  }),
  buildCrazyAlphabetEntry({
    id: 'ca-q-crazyqoo',
    name: 'Q_crazyQoo',
    code: 'Q',
    filename: 'Q_crazyQoo.png',
    subtitle: 'Crazy Alphabet Q',
    source: safeRequireCrazyAsset(() =>
      require('../../assets/zyro_avatar_library/Crazy Alphabets/Q_crazyQoo.png')
    ),
  }),
  buildCrazyAlphabetEntry({
    id: 'ca-r-crazyrascal',
    name: 'R_crazyRascal',
    code: 'R',
    filename: 'R_crazyRascal.png',
    subtitle: 'Crazy Alphabet R',
    source: safeRequireCrazyAsset(() =>
      require('../../assets/zyro_avatar_library/Crazy Alphabets/R_crazyRascal.png')
    ),
  }),
  buildCrazyAlphabetEntry({
    id: 'ca-s-crazysanaki',
    name: 'S_crazySanaki',
    code: 'S',
    filename: 'S_crazySanaki.png',
    subtitle: 'Crazy Alphabet S',
    source: safeRequireCrazyAsset(() =>
      require('../../assets/zyro_avatar_library/Crazy Alphabets/S_crazySanaki.png')
    ),
  }),
  buildCrazyAlphabetEntry({
    id: 'ca-t-crazytooangry',
    name: 'T_crazyTooangry',
    code: 'T',
    filename: 'T_crazyTooangry.png',
    subtitle: 'Crazy Alphabet T',
    source: safeRequireCrazyAsset(() =>
      require('../../assets/zyro_avatar_library/Crazy Alphabets/T_crazyTooangry.png')
    ),
  }),
  buildCrazyAlphabetEntry({
    id: 'ca-u-crazyupsy',
    name: 'U_crazyUpsy',
    code: 'U',
    filename: 'U_crazyUpsy.png',
    subtitle: 'Crazy Alphabet U',
    source: safeRequireCrazyAsset(() =>
      require('../../assets/zyro_avatar_library/Crazy Alphabets/U_crazyUpsy.png')
    ),
  }),
  buildCrazyAlphabetEntry({
    id: 'ca-v-crazyvizzle',
    name: 'V_crazyVizzle',
    code: 'V',
    filename: 'V_crazyVizzle.png',
    subtitle: 'Crazy Alphabet V',
    source: safeRequireCrazyAsset(() =>
      require('../../assets/zyro_avatar_library/Crazy Alphabets/V_crazyVizzle.png')
    ),
  }),
  buildCrazyAlphabetEntry({
    id: 'ca-w-crazywiggles',
    name: 'W_crazyWiggles',
    code: 'W',
    filename: 'W_crazyWiggles.png',
    subtitle: 'Crazy Alphabet W',
    source: safeRequireCrazyAsset(() =>
      require('../../assets/zyro_avatar_library/Crazy Alphabets/W_crazyWiggles.png')
    ),
  }),
  buildCrazyAlphabetEntry({
    id: 'ca-x-crazyxiggle',
    name: 'X_crazyXiggle',
    code: 'X',
    filename: 'X_crazyXiggle.png',
    subtitle: 'Crazy Alphabet X',
    source: safeRequireCrazyAsset(() =>
      require('../../assets/zyro_avatar_library/Crazy Alphabets/X_crazyXiggle.png')
    ),
  }),
  buildCrazyAlphabetEntry({
    id: 'ca-y-crazyyooshoky',
    name: 'Y_crazyYooshoky',
    code: 'Y',
    filename: 'Y_crazyYooshoky.png',
    subtitle: 'Crazy Alphabet Y',
    source: safeRequireCrazyAsset(() =>
      require('../../assets/zyro_avatar_library/Crazy Alphabets/Y_crazyYooshoky.png')
    ),
  }),
  buildCrazyAlphabetEntry({
    id: 'ca-z-crazyzooboo',
    name: 'Z_crazyZooboo',
    code: 'Z',
    filename: 'Z_crazyZooboo.png',
    subtitle: 'Crazy Alphabet Z',
    source: safeRequireCrazyAsset(() =>
      require('../../assets/zyro_avatar_library/Crazy Alphabets/Z_crazyZooboo.png')
    ),
  }),
  buildCrazyAlphabetEntry({
    id: 'ca-p91-crazyindizzy',
    name: 'P91_crazyIndizzy',
    code: '+91',
    filename: 'P91_crazyIndizzy.png',
    subtitle: 'Indian Calling Code (+91)',
    isCountryCodeBadge: true,
    source: safeRequireCrazyAsset(() =>
      require('../../assets/zyro_avatar_library/Crazy Alphabets/P91_crazyIndizzy.png')
    ),
  }),
].filter(Boolean);

const galaxyPreviewItem =
  ETERNAL_GALAXY_WONDERS_AVATARS.find((item) =>
    /hyperspace|pulsar|supernova|saturn/i.test(item.id)
  ) || ETERNAL_GALAXY_WONDERS_AVATARS[0];

const crazyPreviewItem =
  CRAZY_ALPHABETS_AVATARS.find((item) => item.id === 'ca-z-crazyzooboo') ||
  CRAZY_ALPHABETS_AVATARS[0];

// Order matters:
// 1. Chronicles of the Supernatural
// 2. LITTLE WEIRD LEGENDS
// 3. ETERNAL GALAXY WONDERS
// 4. CRAZY ALPHABETS
export const AVATAR_COLLECTIONS = [
  {
    id: CHRONICLES_PACK_ID,
    name: 'Chronicles of the Supernatural',
    description:
      'A mysterious collection of legendary spirits, mythical creatures and supernatural beings.',
    previewSource: CHRONICLES_AVATARS[0].source,
    avatars: CHRONICLES_AVATARS,
  },
  {
    id: LITTLE_WEIRD_LEGENDS_PACK_ID,
    name: 'LITTLE WEIRD LEGENDS',
    description:
      'Playful, expressive and quirky mini-creatures with bold personalities.',
    previewSource: LITTLE_WEIRD_LEGENDS_AVATARS[0].source,
    avatars: LITTLE_WEIRD_LEGENDS_AVATARS,
  },
  {
    id: ETERNAL_GALAXY_WONDERS_PACK_ID,
    name: 'ETERNAL GALAXY WONDERS',
    description:
      'Cosmic voyagers, glowing nebulae and celestial titans from beyond the stars.',
    previewSource: galaxyPreviewItem ? galaxyPreviewItem.source : null,
    avatars: ETERNAL_GALAXY_WONDERS_AVATARS,
  },
  {
    id: CRAZY_ALPHABETS_PACK_ID,
    name: 'CRAZY ALPHABETS',
    description:
      'Matches each contact by starting letter A–Z automatically, plus a manual +91 mascot.',
    previewSource: crazyPreviewItem ? crazyPreviewItem.source : null,
    avatars: CRAZY_ALPHABETS_AVATARS,
    hasTransparentPngs: true,
  },
];

export const CHRONICLES_PACK = AVATAR_COLLECTIONS[0];

const COLLECTION_BY_ID = Object.fromEntries(
  AVATAR_COLLECTIONS.map((col) => [col.id, col])
);

const ALL_AVATARS = AVATAR_COLLECTIONS.flatMap((col) => col.avatars);
const AVATAR_BY_ID = Object.fromEntries(ALL_AVATARS.map((item) => [item.id, item]));
const VALID_AVATAR_IDS = new Set(ALL_AVATARS.map((item) => item.id));
const CRAZY_ALPHA_BY_LETTER = Object.fromEntries(
  CRAZY_ALPHABETS_AVATARS.filter((item) => /^[A-Z]$/.test(item.code)).map((item) => [
    item.code,
    item,
  ])
);

/**
 * Resolves the deterministic Crazy Alphabet avatar matching the first A–Z letter in a contact name.
 * Never returns the +91 country-code mascot and returns null if that letter is deselected or absent.
 */
export function resolveCrazyAlphabetAvatarForName(contactName, selectedIdSet = null) {
  const match = String(contactName || '')
    .trim()
    .toUpperCase()
    .match(/[A-Z]/);
  if (!match) return null;
  const candidate = CRAZY_ALPHA_BY_LETTER[match[0]];
  if (!candidate) return null;
  if (selectedIdSet && !selectedIdSet.has(candidate.id)) {
    return null;
  }
  return candidate;
}

export function getAvatarCollectionById(collectionId) {
  return COLLECTION_BY_ID[collectionId] || AVATAR_COLLECTIONS[0];
}

export function getAvatarSourceById(avatarId) {
  return AVATAR_BY_ID[avatarId]?.source || null;
}

const listeners = new Set();

function notifyListeners(state) {
  for (const listener of listeners) {
    try {
      listener(state);
    } catch {
      // Ignore individual subscriber errors.
    }
  }
}

export function subscribeAvatarLibrary(listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function buildDefaultState() {
  const collections = {};
  for (const col of AVATAR_COLLECTIONS) {
    collections[col.id] = {
      enabled: false,
      selectedAvatarIds: col.avatars.map((a) => a.id),
    };
  }

  return {
    simpleStyleEnabled: true,
    autoAssignEnabled: false,
    collections,
    autoAssignments: {},
    manualAssignments: {},
    shuffleBag: [],
  };
}

function normalizeAssignmentMap(rawMap) {
  const out = {};
  if (!rawMap || typeof rawMap !== 'object') return out;
  for (const [contactId, value] of Object.entries(rawMap)) {
    if (!contactId) continue;
    const avatarId = typeof value === 'string' ? value : value?.avatarId;
    if (avatarId && VALID_AVATAR_IDS.has(avatarId)) {
      out[contactId] = {
        avatarId,
        collectionId: AVATAR_BY_ID[avatarId].collectionId,
      };
    }
  }
  return out;
}

function normalizeState(raw) {
  const base = buildDefaultState();
  if (!raw || typeof raw !== 'object') {
    return base;
  }

  // Migrate legacy single-pack v1 payload transparently if encountered.
  if (!raw.collections && ('packEnabled' in raw || 'assignments' in raw)) {
    const legacyIds = new Set(CHRONICLES_AVATARS.map((a) => a.id));
    const selected = Array.isArray(raw.selectedAvatarIds)
      ? Array.from(
          new Set(raw.selectedAvatarIds.filter((id) => legacyIds.has(id)))
        )
      : [...base.collections[CHRONICLES_PACK_ID].selectedAvatarIds];

    const legacyPackEnabled = Boolean(raw.packEnabled);
    return {
      simpleStyleEnabled: !legacyPackEnabled,
      autoAssignEnabled: legacyPackEnabled,
      collections: {
        ...base.collections,
        [CHRONICLES_PACK_ID]: {
          enabled: legacyPackEnabled,
          selectedAvatarIds: selected,
        },
      },
      autoAssignments: normalizeAssignmentMap(raw.assignments),
      manualAssignments: {},
      shuffleBag: [],
    };
  }

  const collections = {};
  for (const col of AVATAR_COLLECTIONS) {
    const validForCol = new Set(col.avatars.map((a) => a.id));
    const rawCol = raw.collections?.[col.id];
    const selectedAvatarIds = Array.isArray(rawCol?.selectedAvatarIds)
      ? Array.from(
          new Set(
            rawCol.selectedAvatarIds.filter((id) => validForCol.has(id))
          )
        )
      : [...base.collections[col.id].selectedAvatarIds];

    collections[col.id] = {
      enabled: Boolean(rawCol?.enabled),
      selectedAvatarIds,
    };
  }

  const anyCollectionEnabled = Object.values(collections).some(
    (col) => col.enabled
  );

  const autoAssignEnabled =
    typeof raw.autoAssignEnabled === 'boolean'
      ? raw.autoAssignEnabled
      : anyCollectionEnabled;

  const simpleStyleEnabled =
    typeof raw.simpleStyleEnabled === 'boolean'
      ? raw.simpleStyleEnabled
      : !autoAssignEnabled && !anyCollectionEnabled;

  const shuffleBag = Array.isArray(raw.shuffleBag)
    ? raw.shuffleBag.filter((id) => VALID_AVATAR_IDS.has(id))
    : [];

  return {
    simpleStyleEnabled,
    autoAssignEnabled,
    collections,
    autoAssignments: normalizeAssignmentMap(raw.autoAssignments),
    manualAssignments: normalizeAssignmentMap(raw.manualAssignments),
    shuffleBag,
  };
}

let cachedAvatarState = null;
let inFlightAvatarLoadPromise = null;

/**
 * Returns synchronously cached Avatar Library state if already loaded.
 */
export function getCachedAvatarLibraryState() {
  return cachedAvatarState;
}

/**
 * Loads persisted multi-collection Avatar Library state from memory cache or AsyncStorage.
 */
export async function loadAvatarLibraryState() {
  if (cachedAvatarState) {
    return cachedAvatarState;
  }
  if (inFlightAvatarLoadPromise) {
    return inFlightAvatarLoadPromise;
  }

  inFlightAvatarLoadPromise = AsyncStorage.getItem(AVATAR_LIBRARY_STORAGE_KEY)
    .then((raw) => {
      cachedAvatarState = raw
        ? normalizeState(JSON.parse(raw))
        : buildDefaultState();
      return cachedAvatarState;
    })
    .catch(() => {
      cachedAvatarState = buildDefaultState();
      return cachedAvatarState;
    })
    .finally(() => {
      inFlightAvatarLoadPromise = null;
    });

  return inFlightAvatarLoadPromise;
}

/**
 * Saves normalized Avatar Library state and notifies subscribers.
 */
export async function saveAvatarLibraryState(nextState) {
  const clean = normalizeState(nextState);
  cachedAvatarState = clean;
  await AsyncStorage.setItem(AVATAR_LIBRARY_STORAGE_KEY, JSON.stringify(clean));
  notifyListeners(clean);
  return clean;
}

/**
 * Activates or deactivates SIMPLE STYLE cleanly without deleting or modifying
 * any collectible avatar collections or manual/auto assignment data.
 */
export async function setSimpleStyleEnabled(enabled = true) {
  const current = await loadAvatarLibraryState();
  return saveAvatarLibraryState({
    ...current,
    simpleStyleEnabled: Boolean(enabled),
  });
}

/**
 * Toggles global automatic shuffled avatar assignment.
 */
export async function setAutoAssignEnabled(enabled) {
  const current = await loadAvatarLibraryState();
  const nextAuto = Boolean(enabled);
  return saveAvatarLibraryState({
    ...current,
    simpleStyleEnabled: nextAuto ? false : current.simpleStyleEnabled,
    autoAssignEnabled: nextAuto,
  });
}

/**
 * Enables or disables a specific collection without mixing other collections.
 * Enabling a collection automatically deactivates SIMPLE STYLE and activates auto-assignment.
 */
export async function setCollectionEnabled(collectionId, enabled) {
  const col = COLLECTION_BY_ID[collectionId];
  if (!col) return loadAvatarLibraryState();

  const current = await loadAvatarLibraryState();
  const nextCollections = {
    ...current.collections,
    [collectionId]: {
      ...current.collections[collectionId],
      enabled: Boolean(enabled),
    },
  };

  const nextAutoEnabled = enabled
    ? true
    : current.autoAssignEnabled &&
      Object.values(nextCollections).some((c) => c.enabled);

  return saveAvatarLibraryState({
    ...current,
    simpleStyleEnabled: enabled ? false : current.simpleStyleEnabled,
    autoAssignEnabled: nextAutoEnabled,
    collections: nextCollections,
    shuffleBag: [],
  });
}

/**
 * Legacy-compatible helper targeting Chronicles of the Supernatural.
 */
export async function setAvatarPackEnabled(enabled) {
  return setCollectionEnabled(CHRONICLES_PACK_ID, enabled);
}

/**
 * Persists selected avatar IDs for ONE collection only without modifying any other collection.
 */
export async function saveCollectionSelectedIds(collectionId, avatarIds) {
  const col = COLLECTION_BY_ID[collectionId];
  if (!col) return loadAvatarLibraryState();

  const current = await loadAvatarLibraryState();
  const validForCol = new Set(col.avatars.map((a) => a.id));
  const nextSelected = Array.from(
    new Set((avatarIds || []).filter((id) => validForCol.has(id)))
  );
  const nextColSelectedSet = new Set(nextSelected);

  // Prune autoAssignments that belonged to this collection if their avatar was deselected.
  // Never touch manualAssignments or other collections' assignments.
  const nextAutoAssignments = {};
  for (const [contactId, entry] of Object.entries(current.autoAssignments)) {
    if (
      entry.collectionId !== collectionId ||
      nextColSelectedSet.has(entry.avatarId)
    ) {
      nextAutoAssignments[contactId] = entry;
    }
  }

  return saveAvatarLibraryState({
    ...current,
    collections: {
      ...current.collections,
      [collectionId]: {
        ...current.collections[collectionId],
        selectedAvatarIds: nextSelected,
      },
    },
    autoAssignments: nextAutoAssignments,
    shuffleBag: [],
  });
}

export async function saveSelectedAvatarIds(avatarIds) {
  return saveCollectionSelectedIds(CHRONICLES_PACK_ID, avatarIds);
}

/**
 * Manually assigns specific avatar(s) to chosen photo-less contacts.
 * Manual assignments are independent from automatic shuffle and never affect real photos.
 */
export async function assignManualAvatarsToContacts(
  contactIds,
  avatarIds,
  protectContactsWithRealPhotos = new Set()
) {
  const pool = (avatarIds || []).filter((id) => VALID_AVATAR_IDS.has(id));
  if (!Array.isArray(contactIds) || contactIds.length === 0 || pool.length === 0) {
    return loadAvatarLibraryState();
  }

  const current = await loadAvatarLibraryState();
  const nextManual = { ...current.manualAssignments };

  contactIds.forEach((contactId, index) => {
    if (!contactId || protectContactsWithRealPhotos.has(contactId)) return;
    const chosenId = pool[index % pool.length];
    nextManual[contactId] = {
      avatarId: chosenId,
      collectionId: AVATAR_BY_ID[chosenId].collectionId,
    };
  });

  return saveAvatarLibraryState({
    ...current,
    manualAssignments: nextManual,
  });
}

/**
 * Clears a manual avatar assignment for a contact so it falls back to auto-shuffle or initial.
 */
export async function clearManualContactAvatar(contactId) {
  if (!contactId) return loadAvatarLibraryState();
  const current = await loadAvatarLibraryState();
  if (!current.manualAssignments[contactId]) return current;

  const nextManual = { ...current.manualAssignments };
  delete nextManual[contactId];
  return saveAvatarLibraryState({
    ...current,
    manualAssignments: nextManual,
  });
}

function fisherYatesShuffle(list) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function getEligibleRandomAutoPool(state) {
  if (!state.autoAssignEnabled) return [];
  const pool = [];
  for (const col of AVATAR_COLLECTIONS) {
    // Crazy Alphabets uses deterministic name-based A–Z matching, never random shuffle.
    if (col.id === CRAZY_ALPHABETS_PACK_ID) continue;
    const colState = state.collections[col.id];
    if (colState?.enabled && Array.isArray(colState.selectedAvatarIds)) {
      for (const id of colState.selectedAvatarIds) {
        const meta = AVATAR_BY_ID[id];
        if (meta && !meta.excludeFromAutoAssign) {
          pool.push(id);
        }
      }
    }
  }
  return pool;
}

function buildRefillShuffleBag(eligiblePool, existingAutoAssignments) {
  if (eligiblePool.length === 0) return [];

  const usageCounts = Object.fromEntries(eligiblePool.map((id) => [id, 0]));
  for (const entry of Object.values(existingAutoAssignments || {})) {
    if (entry?.avatarId && usageCounts[entry.avatarId] !== undefined) {
      usageCounts[entry.avatarId] += 1;
    }
  }

  // Prefer unused or least-used avatars first before repeating any avatar.
  const minCount = Math.min(...Object.values(usageCounts));
  const leastUsed = eligiblePool.filter((id) => usageCounts[id] === minCount);
  const remaining = eligiblePool.filter((id) => usageCounts[id] > minCount);

  return [...fisherYatesShuffle(leastUsed), ...fisherYatesShuffle(remaining)];
}

function resolveAutoEntryForContact({
  contactId,
  contactName,
  state,
  randomPool,
  randomSet,
  crazyEnabled,
  crazySelectedSet,
  nextAuto,
  getNextBag,
}) {
  let autoEntry = contactId ? nextAuto[contactId] : null;
  let dirty = false;

  // Rule 3A: CRAZY ALPHABETS matches deterministically by the contact's starting A–Z letter.
  if (crazyEnabled) {
    const letterAvatar = resolveCrazyAlphabetAvatarForName(
      contactName,
      crazySelectedSet
    );
    const hasPreservedOtherPack =
      Boolean(autoEntry) &&
      autoEntry.collectionId !== CRAZY_ALPHABETS_PACK_ID &&
      randomSet.has(autoEntry.avatarId);

    if (hasPreservedOtherPack) {
      return { autoEntry, dirty: false };
    }

    if (letterAvatar) {
      if (!autoEntry || autoEntry.avatarId !== letterAvatar.id) {
        autoEntry = {
          avatarId: letterAvatar.id,
          collectionId: CRAZY_ALPHABETS_PACK_ID,
        };
        if (contactId) {
          nextAuto[contactId] = autoEntry;
          dirty = true;
        }
      }
      return { autoEntry, dirty };
    }

    if (autoEntry?.collectionId === CRAZY_ALPHABETS_PACK_ID) {
      if (contactId) {
        delete nextAuto[contactId];
        dirty = true;
      }
      autoEntry = null;
    }
  }

  // Rule 3B: Creature/Galaxy packs use Fisher-Yates shuffle without reshuffling existing contacts.
  if (randomPool.length === 0) {
    return { autoEntry: null, dirty };
  }

  if (!autoEntry || !randomSet.has(autoEntry.avatarId)) {
    const bag = getNextBag();
    const pickedId = bag.shift();
    if (pickedId && AVATAR_BY_ID[pickedId]) {
      autoEntry = {
        avatarId: pickedId,
        collectionId: AVATAR_BY_ID[pickedId].collectionId,
      };
      if (contactId) {
        nextAuto[contactId] = autoEntry;
        dirty = true;
      }
    }
  }

  return { autoEntry, dirty };
}

/**
 * Resolves avatars for all contacts:
 * 1. Real Android contact photo (`imageUri`) ALWAYS takes top priority and is never overwritten.
 * 2. Manual user assignment (`manualAssignments`) stays locked to that contact.
 * 3. CRAZY ALPHABETS matches each contact deterministically by its starting A–Z letter;
 *    other enabled packs distribute avatars via persistent Fisher-Yates shuffle.
 */
export async function applyAvatarAssignmentsToContacts(contacts) {
  if (!Array.isArray(contacts) || contacts.length === 0) {
    return contacts || [];
  }

  const state = await loadAvatarLibraryState();

  // When SIMPLE STYLE is active, show real Android photos when present and
  // default initial placeholders otherwise (never showing collectible images).
  if (state.simpleStyleEnabled) {
    return contacts.map((contact) => {
      if (contact.imageUri) {
        return {
          ...contact,
          assignedAvatarId: null,
          assignedAvatarSource: null,
          avatarOrigin: 'real',
        };
      }
      return {
        ...contact,
        assignedAvatarId: null,
        assignedAvatarSource: null,
        avatarOrigin: 'simple',
      };
    });
  }

  const crazyColState = state.collections[CRAZY_ALPHABETS_PACK_ID];
  const crazyEnabled = Boolean(state.autoAssignEnabled && crazyColState?.enabled);
  const crazySelectedSet = new Set(crazyColState?.selectedAvatarIds || []);

  const randomPool = getEligibleRandomAutoPool(state);
  const randomSet = new Set(randomPool);

  const nextAuto = { ...state.autoAssignments };
  let nextBag = (state.shuffleBag || []).filter((id) => randomSet.has(id));
  let dirty = false;

  const getNextBag = () => {
    if (nextBag.length === 0) {
      nextBag = buildRefillShuffleBag(randomPool, nextAuto);
    }
    return nextBag;
  };

  const resolved = contacts.map((contact) => {
    // Rule 1: Existing real Android profile photo always wins and is never replaced.
    if (contact.imageUri) {
      return {
        ...contact,
        assignedAvatarId: null,
        assignedAvatarSource: null,
        avatarOrigin: 'real',
      };
    }

    // Rule 2: Manual assignment stays untouched by auto-shuffle and toggle states.
    const manualEntry = state.manualAssignments[contact.id];
    if (manualEntry && AVATAR_BY_ID[manualEntry.avatarId]) {
      return {
        ...contact,
        assignedAvatarId: manualEntry.avatarId,
        assignedAvatarSource: AVATAR_BY_ID[manualEntry.avatarId].source,
        avatarOrigin: 'manual',
      };
    }

    // Rule 3: Automatic name-matched Crazy Alphabets / shuffled creature packs.
    if (!state.autoAssignEnabled || (!crazyEnabled && randomPool.length === 0)) {
      return {
        ...contact,
        assignedAvatarId: null,
        assignedAvatarSource: null,
        avatarOrigin: null,
      };
    }

    const { autoEntry, dirty: entryDirty } = resolveAutoEntryForContact({
      contactId: contact.id,
      contactName: contact.name,
      state,
      randomPool,
      randomSet,
      crazyEnabled,
      crazySelectedSet,
      nextAuto,
      getNextBag,
    });
    if (entryDirty) dirty = true;

    const avatarMeta = autoEntry ? AVATAR_BY_ID[autoEntry.avatarId] : null;
    return {
      ...contact,
      assignedAvatarId: avatarMeta?.id || null,
      assignedAvatarSource: avatarMeta?.source || null,
      avatarOrigin: avatarMeta ? 'auto' : null,
    };
  });

  if (dirty) {
    await saveAvatarLibraryState({
      ...state,
      autoAssignments: nextAuto,
      shuffleBag: nextBag,
    });
  }

  return resolved;
}

/**
 * Resolves single contact profile avatar honoring Real Photo > Manual > Auto (name-matched A–Z / Shuffle).
 */
export async function resolveAvatarForContactProfile(
  contactId,
  realImageUri,
  contactName = ''
) {
  if (realImageUri) {
    return { isRealPhoto: true, origin: 'real', uri: realImageUri, source: null, avatarId: null };
  }

  const state = await loadAvatarLibraryState();

  if (state.simpleStyleEnabled) {
    return {
      isRealPhoto: false,
      origin: 'simple',
      uri: null,
      source: null,
      avatarId: null,
    };
  }

  const manualEntry = contactId ? state.manualAssignments[contactId] : null;
  if (manualEntry && AVATAR_BY_ID[manualEntry.avatarId]) {
    return {
      isRealPhoto: false,
      origin: 'manual',
      uri: null,
      source: AVATAR_BY_ID[manualEntry.avatarId].source,
      avatarId: manualEntry.avatarId,
    };
  }

  const crazyColState = state.collections[CRAZY_ALPHABETS_PACK_ID];
  const crazyEnabled = Boolean(state.autoAssignEnabled && crazyColState?.enabled);
  const crazySelectedSet = new Set(crazyColState?.selectedAvatarIds || []);
  const randomPool = getEligibleRandomAutoPool(state);
  const randomSet = new Set(randomPool);

  if (!state.autoAssignEnabled || (!crazyEnabled && randomPool.length === 0)) {
    return { isRealPhoto: false, origin: null, uri: null, source: null, avatarId: null };
  }

  const nextAuto = { ...state.autoAssignments };
  let nextBag = (state.shuffleBag || []).filter((id) => randomSet.has(id));
  const { autoEntry, dirty } = resolveAutoEntryForContact({
    contactId,
    contactName,
    state,
    randomPool,
    randomSet,
    crazyEnabled,
    crazySelectedSet,
    nextAuto,
    getNextBag: () => {
      if (nextBag.length === 0) {
        nextBag = buildRefillShuffleBag(randomPool, nextAuto);
      }
      return nextBag;
    },
  });

  if (dirty) {
    await saveAvatarLibraryState({
      ...state,
      autoAssignments: nextAuto,
      shuffleBag: nextBag,
    });
  }

  const avatarMeta = autoEntry ? AVATAR_BY_ID[autoEntry.avatarId] : null;
  return {
    isRealPhoto: false,
    origin: avatarMeta ? 'auto' : null,
    uri: null,
    source: avatarMeta?.source || null,
    avatarId: avatarMeta?.id || null,
  };
}
