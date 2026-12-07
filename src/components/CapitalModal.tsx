import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Landmark,
  Coins,
  Check,
  AlertTriangle,
  Calendar,
  Wallet,
  Sparkles,
  ArrowUpRight,
  Clock,
  Building2,
  FileText
} from 'lucide-react';
import { Account, CapitalRecord } from '../types/erp';
import { erpService } from '../services/erpStore';
import { useApp } from '../context/AppContext';

interface CapitalModalProps {
  isOpen: boolean;
  onClose: () => void;
  accounts: Account[];
  onSuccess: () => void;
  initialMode?: 'ADDITIONAL' | 'INITIAL';
}

export const CapitalModal: React.FC<CapitalModalProps> = ({
  isOpen,
  onClose,
  accounts,
  onSuccess,
  initialMode = 'ADDITIONAL',
}) => {
  const { t, formatCurrency, language } = useApp();

  const [capitalType, setCapitalType] = useState<'ADDITIONAL' | 'INITIAL'>(initialMode);
  const [targetAccountCode, setTargetAccountCode] = useState<string>('1-1001'); // Kas Kasir & Toko
  const [capitalAccountCode, setCapitalAccountCode] = useState<string>('3-1001'); // Modal Disetor Pemilik
  const [amount, setAmount] = useState<number>(10000000);
  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [memo, setMemo] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);
  const [historyList, setHistoryList] = useState<CapitalRecord[]>([]);
  const [activeTab, setActiveTab] = useState<'form' | 'history'>('form');

  // Filter active asset funding accounts (Kas, Bank)
  const receivingAccounts = useMemo(() => {
    return accounts.filter(
      (a) =>
        a.isActive !== false &&
        a.type === 'ASSET' &&
        a.normal === 'DEBIT' &&
        a.code.startsWith('1-1') &&
        !['1-1003', '1-1004', '1-1005', '1-1006', '1-1007', '1-1008'].includes(a.code)
    );
  }, [accounts]);

  // Filter active credit equity capital accounts
  const equityAccounts = useMemo(() => {
    return accounts.filter(
      (a) => a.isActive !== false && a.type === 'EQUITY' && a.normal === 'CREDIT'
    );
  }, [accounts]);

  // Next voucher number preview
  const nextRefNo = useMemo(() => {
    const year = date.split('-')[0] || new Date().getFullYear().toString();
    return erpService.getNextCapitalRefNo(year);
  }, [date, isOpen]);

  useEffect(() => {
    if (isOpen) {
      setFormError(null);
      setCapitalType(initialMode);
      setTargetAccountCode('1-1001');
      setCapitalAccountCode('3-1001');
      setAmount(10000000);
      setDate(new Date().toISOString().split('T')[0]);
      setMemo('');
      setActiveTab('form');
      setHistoryList(erpService.getCapitalRecords());
    }
  }, [isOpen, initialMode]);

  const selectedTargetAccount = accounts.find((a) => a.code === targetAccountCode);
  const selectedCapitalAccount = accounts.find((a) => a.code === capitalAccountCode);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (amount <= 0) {
      setFormError(
        language === 'id'
          ? 'Nominal setoran modal harus lebih besar dari 0!'
          : 'Capital deposit amount must be greater than 0!'
      );
      return;
    }

    try {
      erpService.addCapitalContribution({
        amount,
        date,
        targetAccountCode,
        capitalAccountCode,
        isInitialCapital: capitalType === 'INITIAL',
        memo: memo.trim() || undefined,
      });

      onSuccess();
      onClose();
    } catch (err: any) {
      setFormError(err.message || 'Gagal menyimpan setoran modal.');
    }
  };

  const quickPresets = [2000000, 5000000, 10000000, 25000000, 50000000];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 dark:bg-black/70 backdrop-blur-xs">
      <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 animate-in fade-in zoom-in-95 duration-150 transition-colors max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 rounded-xl">
              <Landmark className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {t.modals.capitalTitle}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.modals.capitalDesc}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* View Tabs: Form vs History */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl mt-4 transition-colors">
          <button
            type="button"
            onClick={() => setActiveTab('form')}
            className={`flex-1 py-1.5 px-3 text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'form'
                ? 'bg-white dark:bg-slate-700 text-emerald-700 dark:text-emerald-300 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Coins className="w-3.5 h-3.5" />
            <span>{language === 'id' ? 'Formulir Setor Modal' : 'Deposit Form'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('history');
              setHistoryList(erpService.getCapitalRecords());
            }}
            className={`flex-1 py-1.5 px-3 text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'history'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>{t.modals.capitalHistory} ({historyList.length})</span>
          </button>
        </div>

        {formError && (
          <div className="mt-3 p-3 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-200 text-xs rounded-xl font-medium flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        {activeTab === 'form' ? (
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            {/* Capital Deposit Type Selector */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                {t.modals.capitalType}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setCapitalType('ADDITIONAL')}
                  className={`p-2.5 rounded-xl border text-left text-xs transition-all cursor-pointer ${
                    capitalType === 'ADDITIONAL'
                      ? 'border-emerald-500 bg-emerald-50/80 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-100 ring-1 ring-emerald-500/30'
                      : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <div className="font-bold flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
                    <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                    <span>{t.modals.capitalTypeAdditional}</span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                    {language === 'id'
                      ? 'Suntikan dana segar untuk modal kerja, operasional, atau pembelian stok baru.'
                      : 'Fresh capital injection for store liquidity or inventory purchases.'}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setCapitalType('INITIAL')}
                  className={`p-2.5 rounded-xl border text-left text-xs transition-all cursor-pointer ${
                    capitalType === 'INITIAL'
                      ? 'border-emerald-500 bg-emerald-50/80 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-100 ring-1 ring-emerald-500/30'
                      : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <div className="font-bold flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
                    <Building2 className="w-3.5 h-3.5 shrink-0" />
                    <span>{t.modals.capitalTypeInitial}</span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                    {language === 'id'
                      ? 'Penambahan nilai modal awal pendirian usaha pemilik.'
                      : 'Adjustment / deposit for business initial start-up capital.'}
                  </p>
                </button>
              </div>
            </div>

            {/* Receiving Account (Debit) & Equity Account (Credit) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  {t.modals.capitalTargetAccount}
                </label>
                <select
                  value={targetAccountCode}
                  onChange={(e) => setTargetAccountCode(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-xs font-semibold text-slate-900 dark:text-white focus:outline-emerald-500"
                >
                  {receivingAccounts.map((a) => (
                    <option key={a.code} value={a.code}>
                      {a.code} - {a.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  {t.modals.capitalEquityAccount}
                </label>
                <select
                  value={capitalAccountCode}
                  onChange={(e) => setCapitalAccountCode(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-xs font-semibold text-slate-900 dark:text-white focus:outline-emerald-500"
                >
                  {equityAccounts.map((a) => (
                    <option key={a.code} value={a.code}>
                      {a.code} - {a.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Deposit Amount & Date */}
            <div className="space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    {t.modals.capitalAmount}
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="1"
                    value={amount}
                    onChange={(e) => setAmount(Math.max(0, parseFloat(e.target.value) || 0))}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-xs font-mono font-bold text-slate-900 dark:text-white focus:outline-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    {t.modals.capitalDate}
                  </label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-xs font-medium text-slate-900 dark:text-white focus:outline-emerald-500"
                  />
                </div>
              </div>

              {/* Quick Amount Presets */}
              <div className="flex items-center gap-1.5 flex-wrap pt-1">
                <span className="text-[10px] text-slate-400 font-semibold uppercase">
                  {language === 'id' ? 'Pilihan Cepat:' : 'Quick Presets:'}
                </span>
                {quickPresets.map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setAmount(val)}
                    className={`px-2 py-0.5 rounded text-[11px] font-mono transition-colors cursor-pointer ${
                      amount === val
                        ? 'bg-emerald-600 text-white font-bold'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    +{formatCurrency(val)}
                  </button>
                ))}
              </div>
            </div>

            {/* Memo / Notes */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                {t.modals.capitalMemo}
              </label>
              <input
                type="text"
                placeholder={
                  language === 'id'
                    ? 'cth: Setoran dana kas segar pemilik untuk tambahan modal operasional toko'
                    : 'e.g., Fresh cash deposit by store owner for operational liquidity'
                }
                value={memo}
                onChange={(e) => setMemo(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-xs text-slate-900 dark:text-white focus:outline-emerald-500"
              />
            </div>

            {/* Live Double-Entry Preview Box */}
            <div className="p-3 bg-emerald-50/70 dark:bg-emerald-950/40 rounded-xl border border-emerald-200/80 dark:border-emerald-900/60 text-xs space-y-2">
              <div className="flex items-center justify-between font-bold text-emerald-950 dark:text-emerald-100">
                <span className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>{t.modals.capitalPreviewTitle}</span>
                </span>
                <span className="font-mono text-[11px] text-emerald-700 dark:text-emerald-300">
                  {nextRefNo}
                </span>
              </div>

              <div className="bg-white/80 dark:bg-slate-900/80 p-2.5 rounded-lg border border-emerald-100 dark:border-emerald-900 font-mono text-[11px] space-y-1.5">
                <div className="flex justify-between text-emerald-800 dark:text-emerald-200 font-bold">
                  <span>(Debit) {selectedTargetAccount?.name || targetAccountCode}</span>
                  <span>{formatCurrency(amount)}</span>
                </div>
                <div className="flex justify-between pl-4 text-emerald-700 dark:text-emerald-300 font-bold">
                  <span>(Kredit) {selectedCapitalAccount?.name || capitalAccountCode}</span>
                  <span>{formatCurrency(amount)}</span>
                </div>
                <div className="pt-1 text-[10px] text-slate-400 dark:text-slate-500 font-sans border-t border-slate-100 dark:border-slate-800">
                  Memo: {memo.trim() ? memo.trim() : capitalType === 'INITIAL' ? 'Setoran Modal Awal Pemilik' : 'Penambahan Modal Disetor Pemilik'}
                </div>
              </div>

              <p className="text-[11px] text-emerald-700 dark:text-emerald-300/80 leading-relaxed bg-emerald-100/40 dark:bg-emerald-900/30 p-2 rounded-lg">
                {t.modals.capitalImpactNote}
              </p>
            </div>

            {/* Action Buttons */}
            <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              >
                {t.modals.cancel}
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm shadow-emerald-500/20 flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{t.modals.capitalConfirmBtn}</span>
              </button>
            </div>
          </form>
        ) : (
          /* History View */
          <div className="mt-4 space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>{language === 'id' ? 'Daftar transaksi setoran modal yang tercatat:' : 'Recorded owner capital transactions:'}</span>
              <span className="font-mono font-bold">{historyList.length} Transaksi</span>
            </div>

            {historyList.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400 dark:text-slate-500 italic">
                {t.modals.capitalNoHistory}
              </div>
            ) : (
              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {historyList.map((rec) => (
                  <div
                    key={rec.id}
                    className="p-3 bg-slate-50 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700 text-xs space-y-1.5 hover:border-emerald-400 transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                          {rec.refNo}
                        </span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded font-semibold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-200">
                          {rec.type === 'INITIAL'
                            ? language === 'id' ? 'Modal Awal' : 'Initial Capital'
                            : language === 'id' ? 'Modal Tambahan' : 'Additional Capital'}
                        </span>
                      </div>
                      <span className="font-mono font-bold text-slate-900 dark:text-white">
                        {formatCurrency(rec.amount)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                      <span>{rec.date}</span>
                      <span>Akun: {rec.targetAccountName}</span>
                    </div>

                    <p className="text-[11px] text-slate-600 dark:text-slate-300 italic">
                      {rec.memo}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <div className="pt-2 flex justify-end border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setActiveTab('form')}
                className="px-4 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 rounded-lg transition-colors cursor-pointer"
              >
                &larr; {language === 'id' ? 'Kembali ke Formulir Setoran' : 'Back to Deposit Form'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
