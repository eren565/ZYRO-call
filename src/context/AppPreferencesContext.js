import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'zyro_app_preferences_v1';

export const LIGHT_THEME = {
  isDark: false,
  background: '#FFFFFF',
  surface: '#F8FAFC',
  textPrimary: '#111827',
  textSecondary: '#64748B',
  pressed: '#F1F5F9',
  divider: '#E5E7EB',
  accent: '#22C55E',
};

export const DARK_THEME = {
  isDark: true,
  background: '#17181D',
  surface: '#1F2128',
  textPrimary: '#F9FAFB',
  textSecondary: '#9CA3AF',
  pressed: '#292B33',
  divider: '#343640',
  accent: '#22C55E',
};

const DEFAULT_PREFERENCES = {
  themeMode: 'system', // 'system' | 'light' | 'dark'
  accentColor: '#22C55E',
  selectedAppIcon: 'classic',
  dialerSoundEnabled: true,
  dialerHapticsEnabled: true,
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

const AppPreferencesContext = createContext({
  preferences: DEFAULT_PREFERENCES,
  theme: LIGHT_THEME,
  loaded: false,
  updatePreferences: () => {},
  updateCallScreenPref: () => {},
  updateAfterCallPref: () => {},
});

/**
 * Stores ZYRO theme, personalization, call-screen, and after-call preferences locally.
 */
export function AppPreferencesProvider({ children }) {
  const systemScheme = useColorScheme();
  const [preferences, setPreferences] = useState(DEFAULT_PREFERENCES);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!active || !raw) return;
        const parsed = JSON.parse(raw);
        setPreferences((prev) => ({
          ...prev,
          ...parsed,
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

  const theme = useMemo(() => {
    const resolvedDark =
      preferences.themeMode === 'dark' ||
      (preferences.themeMode === 'system' && systemScheme === 'dark');

    const base = resolvedDark ? DARK_THEME : LIGHT_THEME;
    return {
      ...base,
      accent: preferences.accentColor || '#22C55E',
    };
  }, [preferences.themeMode, preferences.accentColor, systemScheme]);

  return (
    <AppPreferencesContext.Provider
      value={{
        preferences,
        theme,
        loaded,
        updatePreferences,
        updateCallScreenPref,
        updateAfterCallPref,
      }}
    >
      {children}
    </AppPreferencesContext.Provider>
  );
}

export function useAppPreferences() {
  return useContext(AppPreferencesContext);
}
