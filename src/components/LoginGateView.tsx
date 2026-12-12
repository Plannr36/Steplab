import React, { useState, useRef, useEffect } from 'react';
import {
  Lock,
  UserCheck,
  ShieldCheck,
  Eye,
  EyeOff,
  LogIn,
  UserPlus,
  ShoppingBag,
  AlertCircle,
  Sun,
  Moon,
  Monitor,
  Check,
  Globe,
  BookOpen,
  ChevronDown,
  ChevronUp,
  ArrowRight,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { erpService, formatUserRoleLabel } from '../services/erpStore';
import { catalogImages } from '../assets/catalogImages';

export const LoginGateView: React.FC = () => {
  const {
    theme,
    themePreference,
    setThemePreference,
    language,
    setLanguage,
    t,
    login,
    registerBuyer,
    loginQuickDemo,
  } = useApp();

  const [authMode, setAuthMode] = useState<'LOGIN' | 'SIGNUP'>('LOGIN');

  // Login form state
  const [identifier, setIdentifier] = useState('pemilik@steplab.id');
  const [password, setPassword] = useState('owner123');
  const [showPassword, setShowPassword] = useState(false);

  // External Buyer Sign Up form state
  const [signupName, setSignupName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPhone, setSignupPhone] = useState('');
  const [signupAddress, setSignupAddress] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupConfirmPassword, setSignupConfirmPassword] = useState('');
  const [showSignupPassword, setShowSignupPassword] = useState(false);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showGuide, setShowGuide] = useState(false);
  const [isThemeMenuOpen, setIsThemeMenuOpen] = useState(false);
  const themeMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (themeMenuRef.current && !themeMenuRef.current.contains(event.target as Node)) {
        setIsThemeMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const users = erpService.getUsers();

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const res = login(identifier, password);
    if (!res.success) {
      setErrorMsg(
        res.message ||
          (language === 'id'
            ? 'Gagal masuk. Periksa kembali username/email dan password.'
            : 'Sign in failed. Please check your username/email and password.')
      );
    }
  };

  const handleSignupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const res = registerBuyer({
      name: signupName,
      username: signupEmail,
      password: signupPassword,
      confirmPassword: signupConfirmPassword,
      phone: signupPhone,
      address: signupAddress,
    });
    if (!res.success) {
      setErrorMsg(
        res.message ||
          (language === 'id'
            ? 'Pendaftaran pembeli gagal. Periksa kembali isian formulir.'
            : 'Sign up failed. Please check the form fields.')
      );
    }
  };

  const handleDemoLogin = (userId: string) => {
    setErrorMsg(null);
    try {
      loginQuickDemo(userId);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal masuk dengan akun demo.');
    }
  };

  return (
    <div
      className={`min-h-screen w-full overflow-x-clip bg-white dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100 flex flex-col transition-colors ${
        theme === 'dark' ? 'dark' : ''
      }`}
    >
      {/* Top Jet-Black Foot Locker Style Header */}
      <header className="w-full bg-neutral-950 text-white border-b-2 border-[#ED1C24]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              aria-hidden="true"
              className="w-2.5 h-8 bg-[#ED1C24] -skew-x-12 inline-block shrink-0"
            />
            <span className="font-display text-2xl sm:text-3xl font-black italic uppercase tracking-tight text-white leading-none whitespace-nowrap">
              {t.brand.name}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="relative shrink-0" ref={themeMenuRef}>
              <button
                type="button"
                onClick={() => setIsThemeMenuOpen(!isThemeMenuOpen)}
                aria-label={t.header.themeSelect}
                title={t.header.themeSelect}
                className="inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-neutral-200 bg-neutral-900 border border-neutral-800 rounded-md hover:bg-neutral-800 transition-colors cursor-pointer whitespace-nowrap"
              >
                {themePreference === 'system' ? (
                  <Monitor className="w-3.5 h-3.5 text-neutral-300 shrink-0" />
                ) : theme === 'dark' ? (
                  <Moon className="w-3.5 h-3.5 text-white shrink-0" />
                ) : (
                  <Sun className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                )}
                <span className="font-mono uppercase text-[10px] font-bold">
                  {themePreference === 'system'
                    ? 'Auto'
                    : themePreference === 'dark'
                    ? language === 'id'
                      ? 'Gelap'
                      : 'Dark'
                    : language === 'id'
                    ? 'Terang'
                    : 'Light'}
                </span>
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
            <button
              type="button"
              onClick={() => setLanguage(language === 'id' ? 'en' : 'id')}
              className="inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-neutral-200 bg-neutral-900 border border-neutral-800 rounded-md hover:bg-neutral-800 transition-colors cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5 text-neutral-400" />
              <span className="font-mono uppercase text-[11px] font-bold">{language}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Centered Auth Workspace */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Footwear Showcase, 4-Role Matrix & Guide */}
          <div className="lg:col-span-7 space-y-5">
            {/* Foot Locker Campaign Preview Card */}
            <div className="bg-neutral-950 text-white rounded-xl border border-neutral-800 overflow-hidden">
              <div className="h-1.5 w-full steplab-striper" aria-hidden="true" />
              <div className="grid grid-cols-1 sm:grid-cols-12 items-stretch">
                <div className="sm:col-span-7 p-6 space-y-3 flex flex-col justify-center">
                  <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[#ED1C24]">
                    <Lock className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {language === 'id'
                        ? 'Akses Gerbang Toko, Pembeli & Akuntansi'
                        : 'Storefront, Buyer & Accounting Gate'}
                    </span>
                  </div>

                  <h1 className="font-display text-3xl sm:text-4xl font-black italic uppercase tracking-tight text-white leading-[0.95] text-balance">
                    STEPLAB{' '}
                    <span className="text-[#ED1C24]">Footwear &amp; Care Hub</span>
                  </h1>

                  <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
                    {language === 'id'
                      ? 'Pembeli eksternal dapat mendaftar dan berbelanja langsung dengan stok real-time, sementara tim internal mengelola kasir, persediaan FIFO, dan pembukuan SAK EMKM.'
                      : 'External buyers can sign up and shop live stock directly, while internal staff manage POS, FIFO inventory, and SAK EMKM accounting.'}
                  </p>
                </div>

                <div className="sm:col-span-5 bg-neutral-900 relative min-h-[190px]">
                  <img
                    src={catalogImages.sneakers}
                    alt="STEPLAB Featured Sneakers"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>

            {/* Four Role Comparison Cards (Pemilik, Bendahara, Karyawan, Pembeli Eksternal) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-bold text-neutral-900 dark:text-white">
                  <ShoppingBag className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                  <span>{language === 'id' ? 'Pembeli Eksternal (Sign Up)' : 'External Buyer (Sign Up)'}</span>
                </div>
                <ul className="text-[11px] text-neutral-600 dark:text-neutral-300 space-y-1 leading-relaxed">
                  <li>· {language === 'id' ? 'Katalog Produk & Jasa, Asisten AI & Checkout Pesanan.' : 'Catalog, AI Assistant & Order Checkout.'}</li>
                  <li>· {language === 'id' ? 'Riwayat Pesanan Saya (akses akuntansi internal terkunci).' : 'My Order History (internal accounting strictly locked).'}</li>
                </ul>
              </div>

              <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-bold text-neutral-900 dark:text-white">
                  <ShieldCheck className="w-4 h-4 text-[#ED1C24] shrink-0" />
                  <span>{language === 'id' ? 'Pemilik (Admin)' : 'Owner (Admin)'}</span>
                </div>
                <ul className="text-[11px] text-neutral-600 dark:text-neutral-300 space-y-1 leading-relaxed">
                  <li>· {language === 'id' ? 'Kendali penuh COA, Ekuitas, Pengguna & Laporan.' : 'Full control of COA, Equity, Users & Reports.'}</li>
                  <li>· {language === 'id' ? 'Setujui / tolak pengisian Kas Kecil.' : 'Approve / reject Petty Cash funding.'}</li>
                </ul>
              </div>

              <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-bold text-neutral-900 dark:text-white">
                  <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                  <span>{language === 'id' ? 'Bendahara' : 'Treasurer'}</span>
                </div>
                <ul className="text-[11px] text-neutral-600 dark:text-neutral-300 space-y-1 leading-relaxed">
                  <li>· {language === 'id' ? 'Otorisasi & setujui pengisian Kas Kecil.' : 'Review & approve Petty Cash funding.'}</li>
                  <li>· {language === 'id' ? 'Akses Laporan, Excel, Piutang, Utang & Aset.' : 'Access Reports, Excel, AR, AP & Assets.'}</li>
                </ul>
              </div>

              <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-bold text-neutral-900 dark:text-white">
                  <UserCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>{language === 'id' ? 'Karyawan / Kasir' : 'Staff / Cashier'}</span>
                </div>
                <ul className="text-[11px] text-neutral-600 dark:text-neutral-300 space-y-1 leading-relaxed">
                  <li>· {language === 'id' ? 'POS, Jasa Cuci, Stok FIFO & Voucher Kas Kecil.' : 'POS, Shoe Care, FIFO & Petty Cash vouchers.'}</li>
                  <li>· {language === 'id' ? 'Ajukan isi ulang Kas Kecil ke Bendahara/Pemilik.' : 'Submit Petty Cash funding for approval.'}</li>
                </ul>
              </div>
            </div>

            {/* Collapsible Concise Usage Guide */}
            <div className="bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800 overflow-hidden">
              <button
                type="button"
                onClick={() => setShowGuide(!showGuide)}
                className="w-full px-5 py-3 flex items-center justify-between text-left hover:bg-neutral-50 dark:hover:bg-neutral-800/50 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2 text-xs font-bold text-neutral-900 dark:text-white">
                  <BookOpen className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />
                  <span>{language === 'id' ? 'Panduan Masuk & Daftar Pembeli Eksternal' : 'Sign In & External Buyer Sign Up Guide'}</span>
                </div>
                {showGuide ? (
                  <ChevronUp className="w-4 h-4 text-neutral-400" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-neutral-400" />
                )}
              </button>
              {showGuide && (
                <div className="px-5 pb-4 pt-2 border-t border-neutral-100 dark:border-neutral-800 text-xs text-neutral-600 dark:text-neutral-300 space-y-2 leading-relaxed">
                  <p>
                    <strong className="text-neutral-900 dark:text-white">1. {language === 'id' ? 'Daftar Sebagai Pembeli Eksternal:' : 'Sign Up as External Buyer:'}</strong>{' '}
                    {language === 'id'
                      ? 'Pilih tab "Daftar Pembeli" di kanan untuk membuat akun pembeli baru. Akun otomatis terhubung dengan portal belanja STEPLAB tanpa akses akuntansi internal.'
                      : 'Switch to the "Buyer Sign Up" tab on the right to register a new external customer account.'}
                  </p>
                  <p>
                    <strong className="text-neutral-900 dark:text-white">2. {language === 'id' ? 'Checkout Otomatis ke Stok FIFO & Jurnal:' : 'Auto FIFO & Journal Sync:'}</strong>{' '}
                    {language === 'id'
                      ? 'Pesanan yang diselesaikan pembeli di Keranjang langsung memotong stok FIFO, membuat faktur, dan mencatat jurnal penjualan di pembukuan toko.'
                      : 'Orders completed in the buyer cart automatically deduct FIFO inventory and post sales journals.'}
                  </p>
                  <p>
                    <strong className="text-neutral-900 dark:text-white">3. {language === 'id' ? 'Uji Cepat dengan Akun Demo:' : 'Quick Test with Demo Accounts:'}</strong>{' '}
                    {language === 'id'
                      ? 'Gunakan daftar akun demo 1-klik untuk membandingkan tampilan Pemilik, Bendahara, Kasir, dan Pembeli.'
                      : 'Use the 1-click demo accounts below to compare Owner, Treasurer, Staff, and Buyer portals.'}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Login / Buyer Sign Up Tabs + Demo Accounts */}
          <div className="lg:col-span-5 space-y-5">
            <div className="bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800 p-6 space-y-5">
              {/* Segmented Auth Mode Switcher: Masuk | Daftar Pembeli */}
              <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-neutral-100 dark:bg-neutral-800">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('LOGIN');
                    setErrorMsg(null);
                  }}
                  className={`py-2 px-3 rounded-md text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                    authMode === 'LOGIN'
                      ? 'bg-white dark:bg-neutral-950 text-neutral-950 dark:text-white shadow-xs'
                      : 'text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white'
                  }`}
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>{language === 'id' ? 'Masuk' : 'Sign In'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('SIGNUP');
                    setErrorMsg(null);
                  }}
                  className={`py-2 px-3 rounded-md text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                    authMode === 'SIGNUP'
                      ? 'bg-[#ED1C24] text-white shadow-xs'
                      : 'text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white'
                  }`}
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>{language === 'id' ? 'Daftar Pembeli' : 'Buyer Sign Up'}</span>
                </button>
              </div>

              {errorMsg && (
                <div className="flex items-start gap-2.5 p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 text-xs text-red-800 dark:text-red-200">
                  <AlertCircle className="w-4 h-4 text-[#ED1C24] shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {authMode === 'LOGIN' ? (
                <>
                  <div>
                    <h2 className="font-display text-2xl font-black italic uppercase tracking-tight text-neutral-900 dark:text-white">
                      {language === 'id' ? 'Masuk Akun STEPLAB' : 'Sign In to STEPLAB'}
                    </h2>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                      {language === 'id'
                        ? 'Masuk sebagai Pembeli Eksternal maupun Tim Toko (@steplab.id).'
                        : 'Sign in as an External Buyer or Store Team member.'}
                    </p>
                  </div>

                  <form onSubmit={handleLoginSubmit} className="space-y-4">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-200">
                        {language === 'id' ? 'Email atau Username' : 'Email or Username'}
                      </label>
                      <input
                        type="text"
                        value={identifier}
                        onChange={(e) => setIdentifier(e.target.value)}
                        placeholder="pembeli@steplab.id"
                        autoComplete="username"
                        className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-lg border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#ED1C24]/30 focus:border-[#ED1C24]"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-200">
                        {language === 'id' ? 'Password' : 'Password'}
                      </label>
                      <div className="relative">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="••••••"
                          autoComplete="current-password"
                          className="w-full px-3.5 py-2.5 pr-10 text-xs sm:text-sm rounded-lg border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#ED1C24]/30 focus:border-[#ED1C24]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 cursor-pointer"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold text-white bg-[#ED1C24] hover:bg-[#C8161D] rounded-lg transition-colors cursor-pointer"
                    >
                      <LogIn className="w-4 h-4" />
                      <span>{language === 'id' ? 'Masuk ke STEPLAB' : 'Sign In to STEPLAB'}</span>
                    </button>
                  </form>

                  <p className="text-[11px] text-center text-neutral-500 dark:text-neutral-400">
                    {language === 'id' ? 'Pembeli baru?' : 'New customer?'}{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode('SIGNUP');
                        setErrorMsg(null);
                      }}
                      className="font-bold text-[#ED1C24] hover:underline cursor-pointer"
                    >
                      {language === 'id' ? 'Daftar akun pembeli gratis' : 'Create a buyer account'}
                    </button>
                  </p>
                </>
              ) : (
                <>
                  <div>
                    <h2 className="font-display text-2xl font-black italic uppercase tracking-tight text-neutral-900 dark:text-white">
                      {language === 'id' ? 'Daftar Akun Pembeli' : 'External Buyer Sign Up'}
                    </h2>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                      {language === 'id'
                        ? 'Buat akun untuk menjelajah katalog, bertanya ke Asisten AI, checkout & pantau pesanan.'
                        : 'Register to browse the catalog, chat with AI assistant, checkout, and track orders.'}
                    </p>
                  </div>

                  <form onSubmit={handleSignupSubmit} className="space-y-3">
                    <div className="space-y-1">
                      <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-200">
                        {language === 'id' ? 'Nama Lengkap *' : 'Full Name *'}
                      </label>
                      <input
                        type="text"
                        required
                        value={signupName}
                        onChange={(e) => setSignupName(e.target.value)}
                        placeholder={language === 'id' ? 'cth. Dinda Maharani' : 'e.g. Dinda Maharani'}
                        autoComplete="name"
                        className="w-full px-3.5 py-2 text-xs sm:text-sm rounded-lg border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#ED1C24]/30 focus:border-[#ED1C24]"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-200">
                          {language === 'id' ? 'Email / Username *' : 'Email / Username *'}
                        </label>
                        <input
                          type="text"
                          required
                          value={signupEmail}
                          onChange={(e) => setSignupEmail(e.target.value)}
                          placeholder="dinda@email.com"
                          autoComplete="username"
                          className="w-full px-3.5 py-2 text-xs sm:text-sm rounded-lg border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#ED1C24]/30 focus:border-[#ED1C24]"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-200">
                          {language === 'id' ? 'No. WhatsApp / HP' : 'Phone / WhatsApp'}
                        </label>
                        <input
                          type="tel"
                          value={signupPhone}
                          onChange={(e) => setSignupPhone(e.target.value)}
                          placeholder="0812-xxxx-xxxx"
                          autoComplete="tel"
                          className="w-full px-3.5 py-2 text-xs sm:text-sm rounded-lg border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#ED1C24]/30 focus:border-[#ED1C24]"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-200">
                        {language === 'id' ? 'Alamat Pengiriman (Opsional)' : 'Delivery Address (Optional)'}
                      </label>
                      <input
                        type="text"
                        value={signupAddress}
                        onChange={(e) => setSignupAddress(e.target.value)}
                        placeholder={language === 'id' ? 'Jl. Sudirman No. 10, Jakarta' : 'Street & city'}
                        autoComplete="street-address"
                        className="w-full px-3.5 py-2 text-xs sm:text-sm rounded-lg border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#ED1C24]/30 focus:border-[#ED1C24]"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-200">
                          {language === 'id' ? 'Password (min. 6) *' : 'Password (min. 6) *'}
                        </label>
                        <div className="relative">
                          <input
                            type={showSignupPassword ? 'text' : 'password'}
                            required
                            minLength={6}
                            value={signupPassword}
                            onChange={(e) => setSignupPassword(e.target.value)}
                            placeholder="••••••"
                            autoComplete="new-password"
                            className="w-full px-3.5 py-2 pr-9 text-xs sm:text-sm rounded-lg border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#ED1C24]/30 focus:border-[#ED1C24]"
                          />
                          <button
                            type="button"
                            onClick={() => setShowSignupPassword(!showSignupPassword)}
                            aria-label={showSignupPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 cursor-pointer"
                          >
                            {showSignupPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-200">
                          {language === 'id' ? 'Ulangi Password *' : 'Confirm Password *'}
                        </label>
                        <input
                          type={showSignupPassword ? 'text' : 'password'}
                          required
                          minLength={6}
                          value={signupConfirmPassword}
                          onChange={(e) => setSignupConfirmPassword(e.target.value)}
                          placeholder="••••••"
                          autoComplete="new-password"
                          className="w-full px-3.5 py-2 text-xs sm:text-sm rounded-lg border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#ED1C24]/30 focus:border-[#ED1C24]"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold text-white bg-[#ED1C24] hover:bg-[#C8161D] rounded-lg transition-colors cursor-pointer"
                    >
                      <UserPlus className="w-4 h-4" />
                      <span>{language === 'id' ? 'Daftar & Mulai Belanja' : 'Sign Up & Start Shopping'}</span>
                    </button>
                  </form>

                  <p className="text-[11px] text-center text-neutral-500 dark:text-neutral-400">
                    {language === 'id' ? 'Sudah punya akun?' : 'Already have an account?'}{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode('LOGIN');
                        setErrorMsg(null);
                      }}
                      className="font-bold text-[#ED1C24] hover:underline cursor-pointer"
                    >
                      {language === 'id' ? 'Masuk di sini' : 'Sign in here'}
                    </button>
                  </p>
                </>
              )}

              {/* Quick Demo Login Cards */}
              <div className="pt-4 border-t border-neutral-200 dark:border-neutral-800 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-neutral-800 dark:text-neutral-200">
                    {language === 'id' ? 'Akun Demo Siap Uji (1-Klik)' : 'Quick Demo Accounts (1-Click)'}
                  </span>
                  <span className="text-[11px] text-neutral-500 dark:text-neutral-400 font-mono tabular-nums">
                    {users.filter((u) => u.isActive).length} {language === 'id' ? 'aktif' : 'active'}
                  </span>
                </div>

                <div className="space-y-2 max-h-[260px] overflow-y-auto pr-0.5">
                  {users.map((u) => {
                    const roleLabel = formatUserRoleLabel(u.role, language);
                    const isBuyer = u.role === 'BUYER';
                    return (
                      <div
                        key={u.id}
                        className={`flex items-center justify-between gap-3 p-3 rounded-lg border transition-colors ${
                          u.isActive
                            ? 'border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/40'
                            : 'border-neutral-200/60 dark:border-neutral-800/60 bg-neutral-100/50 dark:bg-neutral-900 opacity-60'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-neutral-900 dark:text-white truncate">
                            {u.name}
                            <span
                              className={`ml-1.5 font-semibold ${
                                u.role === 'OWNER'
                                  ? 'text-[#ED1C24]'
                                  : u.role === 'TREASURER'
                                  ? 'text-blue-700 dark:text-blue-400'
                                  : isBuyer
                                  ? 'text-amber-700 dark:text-amber-400'
                                  : 'text-emerald-700 dark:text-emerald-400'
                              }`}
                            >
                              · {roleLabel}
                            </span>
                            {!u.isActive && (
                              <span className="ml-1.5 text-red-600 dark:text-red-400">
                                · {language === 'id' ? 'Nonaktif' : 'Inactive'}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate mt-0.5">
                            {u.jobTitle} · <span className="font-mono">{u.username}</span>
                            {u.isSystemDefault && (
                              <>
                                {' / '}
                                <span className="font-mono">{u.password}</span>
                              </>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={!u.isActive}
                          onClick={() => handleDemoLogin(u.id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold rounded-md bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 hover:bg-[#ED1C24] dark:hover:bg-[#ED1C24] dark:hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors shrink-0 cursor-pointer"
                        >
                          <span>{language === 'id' ? 'Masuk' : 'Enter'}</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
