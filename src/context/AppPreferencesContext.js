import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Appearance, useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  DEFAULT_APP_ICON_ID,
  getAppIconById,
} from '../constants/appIcons';
import {
  DEFAULT_DIALER_SOUND_ID,
  getDialerSoundById,
} from '../constants/dialerSounds';

export const APP_PREFERENCES_STORAGE_KEY = 'zyro_app_preferences_v1';
const STORAGE_KEY = APP_PREFERENCES_STORAGE_KEY;

export const ACCENT_COLORS = [
  { id: '#22C55E', label: 'ZYRO Green' },
  { id: '#16A34A', label: 'Forest' },
  { id: '#10B981', label: 'Emerald' },
  { id: '#0EA5E9', label: 'Sky' },
];

export const THEME_MODES = [
  {
    id: 'system',
    label: 'System Default',
    description: "Follow the Android device's current appearance.",
  },
  {
    id: 'light',
    label: 'Light',
    description: 'Use a clean, bright interface.',
  },
  {
    id: 'dark',
    label: 'Dark',
    description: 'Use a comfortable dark interface.',
  },
];

export const LIGHT_THEME = {
  isDark: false,
  background: '#FFFFFF',
  surface: '#F8FAFC',
  surfaceSecondary: '#F1F5F9',
  textPrimary: '#111827',
  textSecondary: '#64748B',
  pressed: '#F1F5F9',
  divider: '#E5E7EB',
  accent: '#22C55E',
  onAccent: '#FFFFFF',
  danger: '#EF4444',
};

export const DARK_THEME = {
  isDark: true,
  background: '#17181D',
  surface: '#1F2128',
  surfaceSecondary: '#292B33',
  textPrimary: '#F9FAFB',
  textSecondary: '#9CA3AF',
  pressed: '#292B33',
  divider: '#343640',
  accent: '#22C55E',
  onAccent: '#FFFFFF',
  danger: '#EF4444',
};

function hexToRgba(hex, alpha) {
  const clean = (hex || '#22C55E').replace('#', '');
  if (clean.length !== 6) return `rgba(34, 197, 94, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if ([r, g, b].some((n) => Number.isNaN(n))) {
    return `rgba(34, 197, 94, ${alpha})`;
  }
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

const DEFAULT_PREFERENCES = {
  themeMode: 'system', // 'system' | 'light' | 'dark'
  accentColor: '#22C55E',
  selectedAppIcon: DEFAULT_APP_ICON_ID,
  selectedIconShape: 'rounded-square',
  selectedLoadingLogoId: getAppIconById(DEFAULT_APP_ICON_ID).loadingLogo.id,
  dialerSoundEnabled: true,
  dialerSoundStyle: DEFAULT_DIALER_SOUND_ID,
  dialerHapticsEnabled: true,
  globalCallBackground: null, // { uri: string, type: 'image' | 'video', updatedAt: number }
  callScreen: {
    backgroundStyle: 'clean-white',
    callerPhotoStyle: 'large-circle',
    buttonLayout: 'standard-grid',
    animationStyle: 'smooth-spring',
    callTheme: 'zyro-green',
  },
  afterCall: {
    showCallSummary: true,
    promptQuickNote: true,
    showQuickCallback: true,
    autoReminderSuggestion: false,
  },
};

export function normalizeGlobalCallBackground(raw) {
  if (
    raw &&
    typeof raw === 'object' &&
    typeof raw.uri === 'string' &&
    raw.uri.trim().length > 0 &&
    (raw.type === 'image' || raw.type === 'video')
  ) {
    return {
      uri: raw.uri.trim(),
      type: raw.type,
      updatedAt: Number(raw.updatedAt) || Date.now(),
    };
  }
  return null;
}

let cachedGlobalCallBackground = null;
const globalBgListeners = new Set();

function syncCachedGlobalCallBackground(nextBg) {
  cachedGlobalCallBackground = nextBg || null;
  for (const listener of globalBgListeners) {
    try {
      listener(cachedGlobalCallBackground);
    } catch {
      // Ignore individual subscriber errors.
    }
  }
}

/**
 * Returns the cached global call/profile background synchronously.
 */
export function getCachedGlobalCallBackground() {
  return cachedGlobalCallBackground;
}

/**
 * Subscribes to global call/profile background updates outside React Context.
 */
export function subscribeGlobalCallBackground(listener) {
  globalBgListeners.add(listener);
  return () => {
    globalBgListeners.delete(listener);
  };
}

const AppPreferencesContext = createContext({
  preferences: DEFAULT_PREFERENCES,
  theme: {
    ...LIGHT_THEME,
    accentSoft: 'rgba(34, 197, 94, 0.15)',
    accentBorder: 'rgba(34, 197, 94, 0.45)',
  },
  loaded: false,
  updatePreferences: () => {},
  updateCallScreenPref: () => {},
  updateAfterCallPref: () => {},
  resetPreferences: async () => {},
});

/**
 * Stores ZYRO theme, accent color, selected app icon, call-screen, and after-call preferences locally,
 * and responds live to Android system light/dark appearance changes.
 */
export function AppPreferencesProvider({ children }) {
  const hookScheme = useColorScheme();
  const [appearanceScheme, setAppearanceScheme] = useState(() =>
    Appearance.getColorScheme()
  );
  const [preferences, setPreferences] = useState(DEFAULT_PREFERENCES);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const sub = Appearance.addChangeListener(({ colorScheme }) => {
      setAppearanceScheme(colorScheme);
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!active || !raw) return;
        const parsed = JSON.parse(raw);
        const resolvedIcon = getAppIconById(parsed.selectedAppIcon);
        const validShapes = ['rounded-square', 'square', 'circle'];
        const resolvedShape = validShapes.includes(parsed.selectedIconShape)
          ? parsed.selectedIconShape
          : resolvedIcon.shape;
        const resolvedGlobalBg = normalizeGlobalCallBackground(
          parsed.globalCallBackground
        );
        syncCachedGlobalCallBackground(resolvedGlobalBg);

        setPreferences((prev) => ({
          ...prev,
          ...parsed,
          selectedAppIcon: resolvedIcon.id,
          selectedIconShape: resolvedShape,
          selectedLoadingLogoId: resolvedIcon.loadingLogo.id,
          dialerSoundStyle: getDialerSoundById(parsed.dialerSoundStyle).id,
          globalCallBackground: resolvedGlobalBg,
          callScreen: {
            ...prev.callScreen,
            ...(parsed.callScreen || {}),
          },
          afterCall: {
            ...prev.afterCall,
            ...(parsed.afterCall || {}),
          },
        }));
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoaded(true);
      });

    return () => {
      active = false;
    };
  }, []);

  const persist = useCallback((nextPrefs) => {
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(nextPrefs)).catch(
      () => {}
    );
  }, []);

  const updatePreferences = useCallback(
    (partial) => {
      setPreferences((prev) => {
        const next = { ...prev, ...partial };
        if (partial && 'selectedAppIcon' in partial) {
          const resolvedIcon = getAppIconById(partial.selectedAppIcon);
          next.selectedAppIcon = resolvedIcon.id;
          next.selectedIconShape =
            partial.selectedIconShape || resolvedIcon.shape;
          next.selectedLoadingLogoId = resolvedIcon.loadingLogo.id;
        }
        if (partial && 'globalCallBackground' in partial) {
          next.globalCallBackground = normalizeGlobalCallBackground(
            partial.globalCallBackground
          );
          syncCachedGlobalCallBackground(next.globalCallBackground);
        }
        persist(next);
        return next;
      });
    },
    [persist]
  );

  const updateCallScreenPref = useCallback(
    (key, value) => {
      setPreferences((prev) => {
        const next = {
          ...prev,
          callScreen: {
            ...prev.callScreen,
            [key]: value,
          },
        };
        persist(next);
        return next;
      });
    },
    [persist]
  );

  const updateAfterCallPref = useCallback(
    (key, value) => {
      setPreferences((prev) => {
        const next = {
          ...prev,
          afterCall: {
            ...prev.afterCall,
            [key]: value,
          },
        };
        persist(next);
        return next;
      });
    },
    [persist]
  );

  const resetPreferences = useCallback(async () => {
    const fresh = {
      ...DEFAULT_PREFERENCES,
      callScreen: { ...DEFAULT_PREFERENCES.callScreen },
      afterCall: { ...DEFAULT_PREFERENCES.afterCall },
    };
    syncCachedGlobalCallBackground(null);
    setPreferences(fresh);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(fresh)).catch(
      () => {}
    );
    return fresh;
  }, []);

  const effectiveSystemScheme = hookScheme || appearanceScheme || 'light';

  const theme = useMemo(() => {
    const resolvedDark =
      preferences.themeMode === 'dark' ||
      (preferences.themeMode === 'system' && effectiveSystemScheme === 'dark');

    const base = resolvedDark ? DARK_THEME : LIGHT_THEME;
    const accent = preferences.accentColor || '#22C55E';

    return {
      ...base,
      accent,
      accentSoft: hexToRgba(accent, resolvedDark ? 0.2 : 0.14),
      accentBorder: hexToRgba(accent, 0.5),
    };
  }, [preferences.themeMode, preferences.accentColor, effectiveSystemScheme]);

  const contextValue = useMemo(
    () => ({
      preferences,
      theme,
      loaded,
      updatePreferences,
      updateCallScreenPref,
      updateAfterCallPref,
      resetPreferences,
    }),
    [
      preferences,
      theme,
      loaded,
      updatePreferences,
      updateCallScreenPref,
      updateAfterCallPref,
      resetPreferences,
    ]
  );

  return (
    <AppPreferencesContext.Provider value={contextValue}>
      {children}
    </AppPreferencesContext.Provider>
  );
}

export function useAppPreferences() {
  return useContext(AppPreferencesContext);
}
