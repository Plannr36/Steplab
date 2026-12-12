import React, { useState, useRef, useEffect } from 'react';
import {
  RotateCcw,
  Sun,
  Moon,
  Monitor,
  Globe,
  ChevronDown,
  Check,
  UserCheck,
  ShieldCheck,
  Users,
  BookOpen,
  LogOut,
  Lock,
  ShoppingBag,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatUserRoleLabel } from '../services/erpStore';

interface HeaderProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onResetData: () => void;
  onOpenUserAccess: (tab?: 'USERS' | 'PERMISSIONS' | 'GUIDE') => void;
  buyerCartCount?: number;
  onOpenBuyerCart?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  onResetData,
  onOpenUserAccess,
  buyerCartCount = 0,
  onOpenBuyerCart,
}) => {
  const {
    theme,
    themePreference,
    setThemePreference,
    language,
    setLanguage,
    t,
    currentUser,
    hasPermission,
    logout,
  } = useApp();
  const [isThemeMenuOpen, setIsThemeMenuOpen] = useState(false);
  const [isLangMenuOpen, setIsLangMenuOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const themeMenuRef = useRef<HTMLDivElement>(null);
  const langMenuRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (themeMenuRef.current && !themeMenuRef.current.contains(event.target as Node)) {
        setIsThemeMenuOpen(false);
      }
      if (langMenuRef.current && !langMenuRef.current.contains(event.target as Node)) {
        setIsLangMenuOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setIsUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const isOwner = currentUser?.role === 'OWNER';
  const isTreasurer = currentUser?.role === 'TREASURER';
  const isBuyer = currentUser?.role === 'BUYER';
  const roleLabel = formatUserRoleLabel(currentUser?.role, language);
  const canReset = hasPermission('MANAGE_MANUAL_JOURNAL_VOID');

  const navItems = isBuyer
    ? [
        {
          id: 'catalog',
          label: language === 'id' ? 'Katalog & Belanja' : 'Catalog & Shop',
          locked: false,
        },
        {
          id: 'buyerOrders',
          label: language === 'id' ? 'Riwayat Pesanan Saya' : 'My Orders',
          locked: false,
        },
      ]
    : [
        { id: 'catalog', label: t.nav.catalog, locked: false },
        { id: 'dashboard', label: t.nav.dashboard, locked: false },
        { id: 'pos', label: t.nav.pos, locked: false },
        { id: 'inventory', label: t.nav.inventory, locked: false },
        { id: 'masterData', label: t.nav.masterData, locked: false },
        { id: 'assets', label: t.nav.assets, locked: !hasPermission('MANAGE_ASSETS_AND_PAYROLL') },
        { id: 'pettyCash', label: t.nav.pettyCash, locked: false },
        { id: 'receivables', label: t.nav.receivables, locked: false },
        { id: 'accounting', label: t.nav.accounting, locked: false },
        { id: 'reports', label: t.nav.reports, locked: !hasPermission('VIEW_REPORTS') },
      ];

  return (
    <header className="sticky top-0 z-30 w-full bg-neutral-950 text-white border-b-2 border-[#ED1C24] transition-colors">
      <div className="max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-3 sm:gap-5 min-w-0">
          {/* Zone 1: Enlarged Foot Locker-style STEPLAB Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('catalog')}
            className="flex items-center gap-2.5 shrink-0 text-left cursor-pointer group"
          >
            <span
              aria-hidden="true"
              className="w-2.5 h-8 bg-[#ED1C24] -skew-x-12 inline-block shrink-0"
            />
            <span className="font-display text-2xl sm:text-3xl font-black italic uppercase tracking-tight text-white leading-none whitespace-nowrap">
              {t.brand.name}
            </span>
          </button>

          {/* Zone 2: Desktop Single-Line Navigation (xl+) */}
          <nav className="hidden xl:flex items-center justify-center gap-0.5 min-w-0">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`inline-flex items-center gap-1 px-2 py-1.5 text-[11px] 2xl:text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#ED1C24] text-white font-bold'
                      : item.locked
                      ? 'text-neutral-500 hover:text-neutral-300 hover:bg-neutral-900'
                      : 'text-neutral-300 hover:text-white hover:bg-neutral-900'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.locked && <Lock className="w-3 h-3 shrink-0 opacity-75" />}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Contained Right Utilities (Cart for Buyers, Theme, Language, Active User, Reset) */}
          <div className="flex items-center gap-1.5 shrink-0">
            {isBuyer && onOpenBuyerCart && (
              <button
                type="button"
                onClick={onOpenBuyerCart}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold text-white bg-[#ED1C24] hover:bg-[#C8161D] rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">
                  {language === 'id' ? 'Keranjang' : 'Cart'}
                </span>
                <span className="font-mono tabular-nums">({buyerCartCount})</span>
              </button>
            )}
            {/* Theme Mode Dropdown (System Auto / Light / Dark) */}
            <div className="relative shrink-0" ref={themeMenuRef}>
              <button
                type="button"
                onClick={() => setIsThemeMenuOpen(!isThemeMenuOpen)}
                aria-label={t.header.themeSelect}
                title={`${t.header.themeSelect}: ${
                  themePreference === 'system'
                    ? `${t.header.themeSystem} (${
                        theme === 'dark'
                          ? language === 'id'
                            ? 'Gelap'
                            : 'Dark'
                          : language === 'id'
                          ? 'Terang'
                          : 'Light'
                      })`
                    : themePreference === 'dark'
                    ? t.header.themeDark
                    : t.header.themeLight
                }`}
                className="flex items-center gap-1 px-2 py-2 text-xs font-semibold text-neutral-200 bg-neutral-900 border border-neutral-800 rounded-md hover:bg-neutral-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {themePreference === 'system' ? (
                  <Monitor className="w-3.5 h-3.5 text-neutral-300 shrink-0" />
                ) : theme === 'dark' ? (
                  <Moon className="w-3.5 h-3.5 text-white shrink-0" />
                ) : (
                  <Sun className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                )}
                {themePreference === 'system' && (
                  <span className="hidden sm:inline font-mono uppercase text-[10px] font-bold text-neutral-300">
                    Auto
                  </span>
                )}
                <ChevronDown className="w-3 h-3 text-neutral-400 shrink-0" />
              </button>

              {isThemeMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-[#111827] rounded-lg shadow-xl border border-neutral-200 dark:border-[#334155] py-1.5 z-50 text-xs">
                  <div className="px-3 py-1 text-[10px] font-bold text-neutral-500 dark:text-slate-400 uppercase tracking-wider">
                    {t.header.themeSelect}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setThemePreference('system');
                      setIsThemeMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 text-left transition-colors cursor-pointer ${
                      themePreference === 'system'
                        ? 'bg-neutral-100 dark:bg-slate-800 text-neutral-900 dark:text-[#F1F5F9] font-semibold'
                        : 'text-neutral-700 dark:text-[#E2E8F0] hover:bg-neutral-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Monitor className="w-3.5 h-3.5 text-neutral-500 dark:text-slate-300 shrink-0" />
                      <span className="truncate">{t.header.themeSystem}</span>
                    </span>
                    {themePreference === 'system' && <Check className="w-3.5 h-3.5 text-[#ED1C24] shrink-0" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setThemePreference('light');
                      setIsThemeMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 text-left transition-colors cursor-pointer ${
                      themePreference === 'light'
                        ? 'bg-neutral-100 dark:bg-slate-800 text-neutral-900 dark:text-[#F1F5F9] font-semibold'
                        : 'text-neutral-700 dark:text-[#E2E8F0] hover:bg-neutral-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Sun className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      <span>{t.header.themeLight}</span>
                    </span>
                    {themePreference === 'light' && <Check className="w-3.5 h-3.5 text-[#ED1C24] shrink-0" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setThemePreference('dark');
                      setIsThemeMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 text-left transition-colors cursor-pointer ${
                      themePreference === 'dark'
                        ? 'bg-neutral-100 dark:bg-slate-800 text-neutral-900 dark:text-[#F1F5F9] font-semibold'
                        : 'text-neutral-700 dark:text-[#E2E8F0] hover:bg-neutral-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Moon className="w-3.5 h-3.5 text-slate-500 dark:text-slate-300 shrink-0" />
                      <span>{t.header.themeDark}</span>
                    </span>
                    {themePreference === 'dark' && <Check className="w-3.5 h-3.5 text-[#ED1C24] shrink-0" />}
                  </button>
                </div>
              )}
            </div>

            {/* Language Dropdown Menu */}
            <div className="relative shrink-0" ref={langMenuRef}>
              <button
                type="button"
                onClick={() => setIsLangMenuOpen(!isLangMenuOpen)}
                aria-label={t.header.selectLanguage}
                title={t.header.selectLanguage}
                className="flex items-center gap-1 px-2 py-2 text-xs font-semibold text-neutral-200 bg-neutral-900 border border-neutral-800 rounded-md hover:bg-neutral-800 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Globe className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                <span className="font-mono uppercase text-[11px] font-bold">
                  {language}
                </span>
                <ChevronDown className="w-3 h-3 text-neutral-400 shrink-0" />
              </button>

              {isLangMenuOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-neutral-900 rounded-lg shadow-xl border border-neutral-200 dark:border-neutral-800 py-1.5 z-50 text-xs">
                  <div className="px-3 py-1 text-[10px] font-bold text-neutral-400 uppercase tracking-wider">
                    {t.header.selectLanguage}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setLanguage('id');
                      setIsLangMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 text-left transition-colors cursor-pointer ${
                      language === 'id'
                        ? 'bg-neutral-100 dark:bg-neutral-800 text-neutral-900 dark:text-white font-semibold'
                        : 'text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800/60'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span className="font-mono text-[11px] font-bold text-neutral-500 dark:text-neutral-400">ID</span>
                      <span>Bahasa Indonesia</span>
                    </span>
                    {language === 'id' && <Check className="w-3.5 h-3.5 text-[#ED1C24]" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setLanguage('en');
                      setIsLangMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 text-left transition-colors cursor-pointer ${
                      language === 'en'
                        ? 'bg-neutral-100 dark:bg-neutral-800 text-neutral-900 dark:text-white font-semibold'
                        : 'text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800/60'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span className="font-mono text-[11px] font-bold text-neutral-500 dark:text-neutral-400">EN</span>
                      <span>English (US)</span>
                    </span>
                    {language === 'en' && <Check className="w-3.5 h-3.5 text-[#ED1C24]" />}
                  </button>
                </div>
              )}
            </div>

            {/* Active User Identity & Account Switcher */}
            {currentUser && (
              <div className="relative shrink-0" ref={userMenuRef}>
                <button
                  type="button"
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-white bg-neutral-900 border border-neutral-800 rounded-md hover:bg-neutral-800 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {isOwner ? (
                    <ShieldCheck className="w-3.5 h-3.5 text-[#ED1C24] shrink-0" />
                  ) : isTreasurer ? (
                    <ShieldCheck className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                  ) : isBuyer ? (
                    <ShoppingBag className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  ) : (
                    <UserCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  )}
                  <span className="max-w-[95px] sm:max-w-[140px] truncate">
                    {currentUser.name.split(' ')[0]} · {roleLabel}
                  </span>
                  <ChevronDown className="w-3 h-3 text-neutral-400 shrink-0" />
                </button>

                {isUserMenuOpen && (
                  <div className="absolute right-0 mt-2 w-64 bg-white dark:bg-neutral-900 rounded-lg shadow-xl border border-neutral-200 dark:border-neutral-800 py-2 z-50 text-xs">
                    <div className="px-3.5 py-2 border-b border-neutral-100 dark:border-neutral-800 space-y-0.5">
                      <div className="font-bold text-neutral-900 dark:text-white truncate">
                        {currentUser.name}
                      </div>
                      <div className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                        {roleLabel} · {currentUser.jobTitle}
                      </div>
                      <div className="text-[10px] font-mono text-neutral-400 dark:text-neutral-500 truncate">
                        {currentUser.username}
                      </div>
                    </div>

                    <div className="py-1">
                      {isOwner && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setIsUserMenuOpen(false);
                              onOpenUserAccess('USERS');
                            }}
                            className="w-full flex items-center gap-2 px-3.5 py-2 text-left text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800/60 transition-colors cursor-pointer"
                          >
                            <Users className="w-3.5 h-3.5 text-[#ED1C24] shrink-0" />
                            <span>{language === 'id' ? 'Kelola Pengguna Sistem' : 'Manage System Users'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setIsUserMenuOpen(false);
                              onOpenUserAccess('PERMISSIONS');
                            }}
                            className="w-full flex items-center gap-2 px-3.5 py-2 text-left text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800/60 transition-colors cursor-pointer"
                          >
                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                            <span>{language === 'id' ? 'Toggle Hak Akses Karyawan' : 'Staff Permission Toggles'}</span>
                          </button>
                        </>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setIsUserMenuOpen(false);
                          onOpenUserAccess('GUIDE');
                        }}
                        className="w-full flex items-center gap-2 px-3.5 py-2 text-left text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800/60 transition-colors cursor-pointer"
                      >
                        <BookOpen className="w-3.5 h-3.5 text-neutral-700 dark:text-neutral-300 shrink-0" />
                        <span>{language === 'id' ? 'Panduan Peran & Pemakaian' : 'Role & Usage Guide'}</span>
                      </button>
                    </div>

                    <div className="pt-1 border-t border-neutral-100 dark:border-neutral-800">
                      <button
                        type="button"
                        onClick={() => {
                          setIsUserMenuOpen(false);
                          logout();
                        }}
                        className="w-full flex items-center gap-2 px-3.5 py-2 text-left font-semibold text-[#ED1C24] hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5 shrink-0" />
                        <span>{language === 'id' ? 'Logout / Ganti Akun' : 'Logout / Switch Account'}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Reset Data Button (Owner / Permitted Only) */}
            {canReset && (
              <button
                type="button"
                onClick={onResetData}
                title={t.header.resetTitle}
                aria-label={t.header.resetTitle}
                className="inline-flex items-center gap-1 px-2 py-2 text-xs font-semibold text-neutral-300 hover:text-white bg-neutral-900 border border-neutral-800 rounded-md hover:bg-neutral-800 transition-colors cursor-pointer shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden lg:inline">Reset</span>
              </button>
            )}
          </div>
        </div>

        {/* Tablet / Mobile Navigation Strip (< xl) */}
        <nav className="xl:hidden flex items-center gap-1.5 overflow-x-auto py-2 border-t border-neutral-800 no-scrollbar">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#ED1C24] text-white font-bold'
                    : item.locked
                    ? 'text-neutral-500 hover:bg-neutral-900'
                    : 'text-neutral-300 hover:text-white hover:bg-neutral-900'
                }`}
              >
                <span>{item.label}</span>
                {item.locked && <Lock className="w-3 h-3 shrink-0 opacity-75" />}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
};
