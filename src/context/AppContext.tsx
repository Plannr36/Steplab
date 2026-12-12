import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { translations, Language, Translations } from '../i18n/translations';
import { erpService } from '../services/erpStore';
import { PermissionKey, StaffPermissionPolicy, UserAccount } from '../types/erp';

export type Theme = 'light' | 'dark';
export type ThemePreference = 'system' | 'light' | 'dark';

interface AppContextType {
  theme: Theme;
  themePreference: ThemePreference;
  systemTheme: Theme;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
  setThemePreference: (pref: ThemePreference) => void;
  language: Language;
  setLanguage: (lang: Language) => void;
  t: Translations;
  formatCurrency: (amount: number) => string;
  currentUser: UserAccount | null;
  staffPermissions: StaffPermissionPolicy;
  hasPermission: (key: PermissionKey) => boolean;
  login: (identifier: string, password: string) => { success: boolean; user?: UserAccount; message?: string };
  registerBuyer: (params: {
    name: string;
    username: string;
    password: string;
    confirmPassword: string;
    phone?: string;
    address?: string;
  }) => { success: boolean; user?: UserAccount; message?: string };
  loginQuickDemo: (userId: string) => UserAccount;
  logout: () => void;
  refreshAuth: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const THEME_PREF_KEY = 'steplab_theme_preference';
const LANG_KEY = 'sol_langkah_lang';

const getSystemTheme = (): Theme => {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return 'light';
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [themePreference, setThemePreferenceState] = useState<ThemePreference>(() => {
    const saved = localStorage.getItem(THEME_PREF_KEY);
    if (saved === 'system' || saved === 'light' || saved === 'dark') return saved;
    return 'system';
  });

  const [systemTheme, setSystemTheme] = useState<Theme>(() => getSystemTheme());

  const theme: Theme = themePreference === 'system' ? systemTheme : themePreference;

  const [language, setLanguageState] = useState<Language>(() => {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === 'id' || saved === 'en') return saved;
    return 'id';
  });

  const [currentUser, setCurrentUser] = useState<UserAccount | null>(() => erpService.getCurrentUser());
  const [staffPermissions, setStaffPermissions] = useState<StaffPermissionPolicy>(() =>
    erpService.getStaffPermissions()
  );

  const refreshAuth = useCallback(() => {
    setCurrentUser(erpService.getCurrentUser());
    setStaffPermissions(erpService.getStaffPermissions());
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (event: MediaQueryListEvent) => {
      setSystemTheme(event.matches ? 'dark' : 'light');
    };
    setSystemTheme(mediaQuery.matches ? 'dark' : 'light');
    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', handleChange);
      return () => mediaQuery.removeEventListener('change', handleChange);
    }
    mediaQuery.addListener(handleChange);
    return () => mediaQuery.removeListener(handleChange);
  }, []);

  useEffect(() => {
    localStorage.setItem(THEME_PREF_KEY, themePreference);
  }, [themePreference]);

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
      document.documentElement.style.colorScheme = 'dark';
    } else {
      document.documentElement.classList.remove('dark');
      document.documentElement.style.colorScheme = 'light';
    }
  }, [theme]);

  useEffect(() => {
    localStorage.setItem(LANG_KEY, language);
  }, [language]);

  const toggleTheme = () => {
    setThemePreferenceState((prev) => {
      if (prev === 'system') return 'light';
      if (prev === 'light') return 'dark';
      return 'system';
    });
  };

  const setTheme = (newTheme: Theme) => {
    setThemePreferenceState(newTheme);
  };

  const setThemePreference = (pref: ThemePreference) => {
    setThemePreferenceState(pref);
  };

  const setLanguage = (newLang: Language) => {
    setLanguageState(newLang);
  };

  const login = useCallback((identifier: string, password: string) => {
    const res = erpService.login(identifier, password);
    refreshAuth();
    return res;
  }, [refreshAuth]);

  const registerBuyer = useCallback(
    (params: {
      name: string;
      username: string;
      password: string;
      confirmPassword: string;
      phone?: string;
      address?: string;
    }) => {
      const res = erpService.registerBuyer(params);
      if (res.success) {
        refreshAuth();
      }
      return res;
    },
    [refreshAuth]
  );

  const loginQuickDemo = useCallback((userId: string) => {
    const u = erpService.loginQuickDemo(userId);
    refreshAuth();
    return u;
  }, [refreshAuth]);

  const logout = useCallback(() => {
    erpService.logout();
    refreshAuth();
  }, [refreshAuth]);

  const hasPermission = useCallback(
    (key: PermissionKey) => erpService.hasPermission(key, currentUser),
    [currentUser, staffPermissions]
  );

  const t = translations[language];

  const formatCurrency = (amount: number): string => {
    if (isNaN(amount) || amount === null || amount === undefined) return 'Rp 0';
    const rounded = Math.round(amount);
    return `Rp ${rounded.toLocaleString('id-ID')}`;
  };

  return (
    <AppContext.Provider
      value={{
        theme,
        themePreference,
        systemTheme,
        toggleTheme,
        setTheme,
        setThemePreference,
        language,
        setLanguage,
        t,
        formatCurrency,
        currentUser,
        staffPermissions,
        hasPermission,
        login,
        registerBuyer,
        loginQuickDemo,
        logout,
        refreshAuth,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = (): AppContextType => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
