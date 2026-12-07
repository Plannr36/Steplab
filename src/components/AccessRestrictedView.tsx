import React from 'react';
import { Lock, ArrowLeft, LogOut } from 'lucide-react';
import { useApp } from '../context/AppContext';

interface AccessRestrictedViewProps {
  featureTitle: string;
  description: string;
  toggleHint?: string;
  onGoOperational?: () => void;
  onSwitchAccount?: () => void;
}

export const AccessRestrictedView: React.FC<AccessRestrictedViewProps> = ({
  featureTitle,
  description,
  toggleHint,
  onGoOperational,
  onSwitchAccount,
}) => {
  const { language, currentUser, logout } = useApp();

  const handleSwitch = () => {
    if (onSwitchAccount) {
      onSwitchAccount();
    } else {
      logout();
    }
  };

  return (
    <div className="max-w-xl mx-auto my-6 bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-6 sm:p-8 text-center space-y-5">
      <div className="w-12 h-12 rounded-2xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800/60 flex items-center justify-center mx-auto text-[#ED1C24] dark:text-red-400">
        <Lock className="w-5 h-5" />
      </div>

      <div className="space-y-2">
        <div className="text-xs font-bold uppercase tracking-wider text-[#ED1C24] dark:text-red-400">
          {language === 'id' ? 'Akses Terbatas Peran Karyawan' : 'Staff Role Access Restricted'}
        </div>
        <h2 className="font-display text-xl font-black uppercase text-neutral-900 dark:text-white">{featureTitle}</h2>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          {description}
        </p>
      </div>

      <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 space-y-1 text-left">
        <div>
          <span className="font-semibold text-slate-800 dark:text-slate-100">
            {language === 'id' ? 'Sesi Aktif:' : 'Active Session:'}
          </span>{' '}
          {currentUser?.name} ·{' '}
          <span className="font-semibold text-emerald-700 dark:text-emerald-400">
            {currentUser?.role === 'OWNER'
              ? language === 'id'
                ? 'Pemilik'
                : 'Owner'
              : language === 'id'
              ? 'Karyawan'
              : 'Staff'}
          </span>
        </div>
        {toggleHint && (
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            {language === 'id' ? 'Opsi Pemilik: ' : 'Owner Option: '}
            {toggleHint}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
        {onGoOperational && (
          <button
            type="button"
            onClick={onGoOperational}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-200/80 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{language === 'id' ? 'Kembali ke Kasir POS' : 'Back to POS Cashier'}</span>
          </button>
        )}

        <button
          type="button"
          onClick={handleSwitch}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#ED1C24] hover:bg-[#C81018] rounded-xl transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>{language === 'id' ? 'Logout / Masuk sebagai Pemilik' : 'Logout / Sign In as Owner'}</span>
        </button>
      </div>
    </div>
  );
};
