import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Receipt,
  Check,
  AlertTriangle,
  SlidersHorizontal,
  PlusCircle,
  ArrowRight,
  Sparkles,
  Calendar,
  Wallet,
  FileCheck2,
  FileText,
  Repeat
} from 'lucide-react';
import { Account, ExpenseRecord } from '../types/erp';
import {
  erpService,
  resolveExpenseCreditMapping,
  classifyExpensePaymentSource,
} from '../services/erpStore';
import { useApp } from '../context/AppContext';
import { ConfirmDialog } from './ConfirmDialog';

interface ExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  accounts: Account[];
  onSuccess: () => void;
  initialMode?: 'NEW' | 'ADJUST';
  initialExpenseId?: string;
}

export const ExpenseModal: React.FC<ExpenseModalProps> = ({
  isOpen,
  onClose,
  accounts,
  onSuccess,
  initialMode = 'NEW',
  initialExpenseId,
}) => {
  const { t, formatCurrency, language, hasPermission } = useApp();
  const canPayroll = hasPermission('MANAGE_ASSETS_AND_PAYROLL');
  const canBonds = hasPermission('MANAGE_PAYABLES_AND_BONDS');
  const canAdjust = hasPermission('MANAGE_MANUAL_JOURNAL_VOID');

  const expenseAccounts = useMemo(
    () =>
      accounts.filter((a) => {
        if (a.isActive === false || a.type !== 'EXPENSE') return false;
        if (!canPayroll && a.code === '6-1001') return false;
        if (!canBonds && (a.code === '6-1010' || a.code === '6-1011')) return false;
        return true;
      }),
    [accounts, canPayroll, canBonds]
  );

  const [mode, setMode] = useState<'NEW' | 'ADJUST'>(initialMode);
  const [adjustmentType, setAdjustmentType] = useState<'RECLASSIFY' | 'AMOUNT'>('RECLASSIFY');
  const [adjustmentMethod, setAdjustmentMethod] = useState<'AJP' | 'DIRECT'>('AJP');
  const [expenseList, setExpenseList] = useState<ExpenseRecord[]>([]);
  const [selectedExpenseId, setSelectedExpenseId] = useState<string>('');

  // Form states for New / Adjustment
  const [accountCode, setAccountCode] = useState<string>('6-1002');
  const [amount, setAmount] = useState<number>(350000);
  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [creditAccountCode, setCreditAccountCode] = useState<string>('1-1001');
  const [showAllCoaCredits, setShowAllCoaCredits] = useState<boolean>(false);
  const [memo, setMemo] = useState<string>('');
  const [adjustmentReason, setAdjustmentReason] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);

  // Void confirmation dialog
  const [isVoidDialogOpen, setIsVoidDialogOpen] = useState<boolean>(false);

  const creditMapping = useMemo(
    () => resolveExpenseCreditMapping(accountCode, accounts),
    [accountCode, accounts]
  );

  const allActiveCoaCreditAccounts = useMemo(
    () => accounts.filter((a) => a.isActive !== false && a.code !== accountCode),
    [accounts, accountCode]
  );

  const creditAccountOptions = useMemo(() => {
    const baseList = showAllCoaCredits
      ? allActiveCoaCreditAccounts
      : creditMapping.recommendedAccounts;

    if (
      creditAccountCode &&
      creditAccountCode !== accountCode &&
      !baseList.some((a) => a.code === creditAccountCode)
    ) {
      const currentAcc = accounts.find((a) => a.code === creditAccountCode);
      if (currentAcc) {
        return [currentAcc, ...baseList];
      }
    }
    return baseList;
  }, [
    showAllCoaCredits,
    allActiveCoaCreditAccounts,
    creditMapping,
    creditAccountCode,
    accountCode,
    accounts,
  ]);

  const handleExpenseAccountChange = (newExpCode: string) => {
    setAccountCode(newExpCode);
    const nextMapping = resolveExpenseCreditMapping(newExpCode, accounts);
    const isStillValid = nextMapping.recommendedAccounts.some(
      (a) => a.code === creditAccountCode
    );
    if (
      nextMapping.categoryKind !== 'OPERATIONAL' ||
      !isStillValid ||
      creditAccountCode === newExpCode
    ) {
      setCreditAccountCode(nextMapping.defaultCreditCode);
    }
  };

  // When selected expense in ADJUST mode changes
  const handleSelectExpense = (
    id: string,
    recordsList?: ExpenseRecord[],
    adjType: 'RECLASSIFY' | 'AMOUNT' = adjustmentType
  ) => {
    setSelectedExpenseId(id);
    const list = recordsList || expenseList;
    const found = list.find((r) => r.id === id || r.refNo === id);
    if (found) {
      setAmount(found.amount);
      setDate(found.date);
      setShowAllCoaCredits(false);

      const fallbackCredit = resolveExpenseCreditMapping(found.expenseAccountCode, accounts).defaultCreditCode;
      setCreditAccountCode(found.paymentAccountCode || fallbackCredit);

      setMemo(
        found.memo
          .replace(/\s*\[Penyesuaian.*?\]/g, '')
          .replace(/\s*\[Telah Disesuaikan.*?\]/g, '')
      );

      if (adjType === 'RECLASSIFY') {
        const altAccount = expenseAccounts.find((a) => a.code !== found.expenseAccountCode);
        setAccountCode(altAccount?.code || found.expenseAccountCode);
        setAdjustmentReason(
          language === 'id'
            ? `Koreksi salah akun beban: seharusnya ${altAccount?.name || 'akun lain'} bukan ${found.expenseAccountName}`
            : `Correction of wrong expense account: should be ${altAccount?.name || 'other account'} instead of ${found.expenseAccountName}`
        );
      } else {
        setAccountCode(found.expenseAccountCode);
        setAdjustmentReason(
          language === 'id' ? 'Koreksi kesalahan pencatatan nominal beban' : 'Correction of expense amount error'
        );
      }
      setFormError(null);
    }
  };

  // Refresh expense list whenever modal opens
  useEffect(() => {
    if (isOpen) {
      const records = erpService.getExpenseRecords();
      setExpenseList(records);
      setFormError(null);
      setMode(initialMode);
      setAdjustmentType('RECLASSIFY');
      setAdjustmentMethod('AJP');
      setShowAllCoaCredits(false);

      const targetId = initialExpenseId || (records.length > 0 ? records[0].id : '');

      if (initialMode === 'ADJUST' && targetId) {
        handleSelectExpense(targetId, records, 'RECLASSIFY');
      } else {
        const defaultExp = expenseAccounts[0]?.code || '6-1002';
        const initialMapping = resolveExpenseCreditMapping(defaultExp, accounts);
        setSelectedExpenseId(targetId);
        setAccountCode(defaultExp);
        setAmount(350000);
        setDate(new Date().toISOString().split('T')[0]);
        setCreditAccountCode(initialMapping.defaultCreditCode);
        setMemo(
          language === 'id'
            ? 'Pembayaran tagihan operasional toko'
            : 'Store operational expense payment'
        );
        setAdjustmentReason('');
      }
    }
  }, [isOpen, initialMode, initialExpenseId, expenseAccounts, accounts, language]);

  const selectedExpense = useMemo(() => {
    return expenseList.find((r) => r.id === selectedExpenseId || r.refNo === selectedExpenseId);
  }, [expenseList, selectedExpenseId]);

  const selectedTargetAccount = accounts.find((a) => a.code === accountCode);
  const selectedCreditAccount = accounts.find((a) => a.code === creditAccountCode);
  const originalAccount = selectedExpense
    ? accounts.find((a) => a.code === selectedExpense.expenseAccountCode)
    : null;

  const isReclassification = Boolean(
    mode === 'ADJUST' &&
      selectedExpense &&
      (adjustmentType === 'RECLASSIFY' || selectedExpense.expenseAccountCode !== accountCode)
  );

  const diffAmount = useMemo(() => {
    if (mode !== 'ADJUST' || !selectedExpense) return 0;
    return amount - selectedExpense.amount;
  }, [mode, selectedExpense, amount]);

  // Next official AJP voucher number preview
  const nextAJPRefNo = useMemo(() => {
    const year = date.split('-')[0] || new Date().getFullYear().toString();
    return erpService.getNextAJPRefNo(year);
  }, [date, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (amount <= 0) {
      setFormError(
        language === 'id'
          ? 'Nominal beban harus lebih besar dari 0!'
          : 'Expense amount must be greater than 0!'
      );
      return;
    }

    if (!creditAccountCode || creditAccountCode === accountCode) {
      setFormError(
        language === 'id'
          ? 'Pilih akun kredit / lawan transaksi yang valid dan berbeda dari akun beban!'
          : 'Select a valid credit counterpart account different from the expense account!'
      );
      return;
    }

    const derivedPaymentSource = classifyExpensePaymentSource(creditAccountCode);

    try {
      if (mode === 'NEW') {
        erpService.addExpense({
          accountCode,
          amount,
          date,
          paymentSource: derivedPaymentSource,
          creditAccountCode,
          memo: memo.trim() || undefined,
        });
      } else {
        // Mode ADJUST
        if (!selectedExpenseId || !selectedExpense) {
          setFormError(
            language === 'id'
              ? 'Pilih transaksi beban yang ingin disesuaikan!'
              : 'Select an expense transaction to adjust!'
          );
          return;
        }

        if (adjustmentType === 'RECLASSIFY' && accountCode === selectedExpense.expenseAccountCode) {
          setFormError(
            language === 'id'
              ? 'Pilih akun beban pengganti yang berbeda untuk reklasifikasi!'
              : 'Choose a different replacement expense account to reclassify!'
          );
          return;
        }

        if (adjustmentMethod === 'AJP') {
          erpService.createExpenseAdjustmentJournal({
            originalRefNo: selectedExpense.refNo,
            expenseAccountCode: selectedExpense.expenseAccountCode,
            targetAccountCode: accountCode,
            originalAmount: selectedExpense.amount,
            newAmount: amount,
            paymentSource: derivedPaymentSource,
            creditAccountCode,
            date,
            adjustmentReason: adjustmentReason.trim() || undefined,
            memo: memo.trim() || undefined,
            updateOriginalInPlace: false,
          });
        } else {
          erpService.adjustExpense({
            id: selectedExpenseId,
            accountCode,
            amount,
            date,
            paymentSource: derivedPaymentSource,
            creditAccountCode,
            memo: memo.trim() || undefined,
            adjustmentReason: adjustmentReason.trim() || undefined,
          });
        }
      }

      onSuccess();
      onClose();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan transaksi beban.');
    }
  };

  const handleConfirmVoid = () => {
    if (selectedExpenseId) {
      try {
        erpService.deleteExpense(selectedExpenseId);
        setIsVoidDialogOpen(false);
        onSuccess();
        onClose();
      } catch (err) {
        setIsVoidDialogOpen(false);
        setFormError(err instanceof Error ? err.message : 'Gagal membatalkan transaksi beban.');
      }
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 dark:bg-black/70 backdrop-blur-xs">
        <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 animate-in fade-in zoom-in-95 duration-150 transition-colors max-h-[92vh] overflow-y-auto">
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 rounded-lg">
                <Receipt className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {t.modals.expenseTitle}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {t.modals.expenseDesc}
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

          {/* Mode Switcher Tabs */}
          <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl mt-4 transition-colors">
            <button
              type="button"
              onClick={() => {
                setMode('NEW');
                setFormError(null);
              }}
              className={`flex-1 py-1.5 px-3 text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                mode === 'NEW'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>{t.modals.expenseModeNew}</span>
            </button>
            {canAdjust && (
              <button
                type="button"
                onClick={() => {
                  setMode('ADJUST');
                  setFormError(null);
                  const records = erpService.getExpenseRecords();
                  setExpenseList(records);
                  const target = records.find((r) => r.id === selectedExpenseId) || records[0];
                  if (target) {
                    handleSelectExpense(target.id, records, adjustmentType);
                  }
                }}
                className={`flex-1 py-1.5 px-3 text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  mode === 'ADJUST'
                    ? 'bg-white dark:bg-slate-700 text-amber-700 dark:text-amber-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>{t.modals.expenseModeAdjust}</span>
              </button>
            )}
          </div>

          {formError && (
            <div className="mt-3 p-3 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-200 text-xs rounded-xl font-medium flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            {/* If in ADJUST Mode: Expense Selector & Adjustment Type */}
            {mode === 'ADJUST' && (
              <div className="space-y-3">
                {/* 1. Transaction to Adjust */}
                <div className="p-3 bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/60 rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-bold text-amber-900 dark:text-amber-300">
                      {t.modals.selectExpenseToAdjust}:
                    </label>
                    <span className="text-[11px] font-mono text-amber-700 dark:text-amber-400">
                      {expenseList.length} {language === 'id' ? 'Tercatat' : 'Recorded'}
                    </span>
                  </div>

                  {expenseList.length === 0 ? (
                    <p className="text-xs text-amber-800 dark:text-amber-400">
                      {language === 'id'
                        ? 'Belum ada transaksi beban yang tercatat untuk disesuaikan.'
                        : 'No recorded expense entries available to adjust.'}
                    </p>
                  ) : (
                    <select
                      value={selectedExpenseId}
                      onChange={(e) => handleSelectExpense(e.target.value)}
                      className="w-full bg-white dark:bg-slate-800 border border-amber-300 dark:border-amber-700 rounded-lg p-2 text-xs font-medium text-slate-900 dark:text-white focus:outline-blue-500"
                    >
                      {expenseList.map((rec) => (
                        <option key={rec.id} value={rec.id}>
                          {rec.refNo} &bull; {rec.date} &bull; {rec.expenseAccountName} &bull;{' '}
                          {formatCurrency(rec.amount)} (Cr: {rec.paymentAccountCode} {rec.paymentAccountName})
                        </option>
                      ))}
                    </select>
                  )}

                  {selectedExpense && (
                    <div className="pt-2 border-t border-amber-200/60 dark:border-amber-800/50 flex items-center justify-between text-xs">
                      <span className="text-slate-600 dark:text-slate-400">
                        {t.modals.originalAmount}:{' '}
                        <b className="font-mono text-slate-900 dark:text-white">
                          {formatCurrency(selectedExpense.amount)}
                        </b>
                      </span>
                      <span
                        className={`font-semibold font-mono px-2 py-0.5 rounded text-[11px] ${
                          diffAmount > 0
                            ? 'bg-rose-100 dark:bg-rose-900/60 text-rose-800 dark:text-rose-200'
                            : diffAmount < 0
                            ? 'bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {t.modals.adjustmentDiff}: {diffAmount > 0 ? '+' : ''}
                        {formatCurrency(diffAmount)}
                      </span>
                    </div>
                  )}
                </div>

                {/* 2. Adjustment Type: Reklasifikasi (Salah Akun) vs Koreksi Nominal */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                    {t.modals.adjType}
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setAdjustmentType('RECLASSIFY');
                        if (selectedExpense) {
                          const alt = expenseAccounts.find((a) => a.code !== selectedExpense.expenseAccountCode);
                          if (alt) setAccountCode(alt.code);
                          setAdjustmentReason(
                            language === 'id'
                              ? `Koreksi salah akun beban: seharusnya ${alt?.name || 'Gaji'} bukan ${selectedExpense.expenseAccountName}`
                              : `Correction of wrong expense account: should be ${alt?.name || 'Salary'} instead of ${selectedExpense.expenseAccountName}`
                          );
                        }
                      }}
                      className={`p-2.5 rounded-xl border text-left text-xs transition-all cursor-pointer ${
                        adjustmentType === 'RECLASSIFY'
                          ? 'border-indigo-500 bg-indigo-50/80 dark:bg-indigo-950/40 text-indigo-950 dark:text-indigo-100 ring-1 ring-indigo-500/30'
                          : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <div className="font-bold flex items-center gap-1.5 text-indigo-700 dark:text-indigo-400">
                        <Repeat className="w-3.5 h-3.5 shrink-0" />
                        <span>{t.modals.adjTypeReclassify}</span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                        {language === 'id'
                          ? 'Debet Akun Sebenarnya, Kredit Akun Keliru (Kas tidak berubah)'
                          : 'Debit Correct Account, Credit Wrong Account (Cash unchanged)'}
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setAdjustmentType('AMOUNT');
                        if (selectedExpense) {
                          setAccountCode(selectedExpense.expenseAccountCode);
                          const fallbackCredit = resolveExpenseCreditMapping(
                            selectedExpense.expenseAccountCode,
                            accounts
                          ).defaultCreditCode;
                          setCreditAccountCode(selectedExpense.paymentAccountCode || fallbackCredit);
                          setAdjustmentReason(
                            language === 'id'
                              ? 'Koreksi penyesuaian nominal beban operasional'
                              : 'Expense nominal amount adjustment correction'
                          );
                        }
                      }}
                      className={`p-2.5 rounded-xl border text-left text-xs transition-all cursor-pointer ${
                        adjustmentType === 'AMOUNT'
                          ? 'border-indigo-500 bg-indigo-50/80 dark:bg-indigo-950/40 text-indigo-950 dark:text-indigo-100 ring-1 ring-indigo-500/30'
                          : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <div className="font-bold flex items-center gap-1.5 text-indigo-700 dark:text-indigo-400">
                        <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
                        <span>{t.modals.adjTypeAmount}</span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                        {language === 'id'
                          ? 'Koreksi selisih nilai nominal (Posting selisih ke Kas/Bank)'
                          : 'Adjust difference in amount (Post difference to Cash/Bank)'}
                      </p>
                    </button>
                  </div>
                </div>

                {/* 3. Accounting Method Chooser (AJP SAK EMKM vs Direct) */}
                <div className="p-3 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl space-y-2">
                  <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                    {t.modals.ajpMethod}
                  </label>
                  <div className="space-y-2">
                    <label
                      onClick={() => setAdjustmentMethod('AJP')}
                      className={`p-2.5 rounded-lg border text-xs flex items-start gap-2.5 cursor-pointer transition-colors ${
                        adjustmentMethod === 'AJP'
                          ? 'border-blue-500 bg-blue-50/70 dark:bg-blue-950/40 text-blue-900 dark:text-blue-100'
                          : 'border-slate-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800'
                      }`}
                    >
                      <input
                        type="radio"
                        name="adjMethod"
                        checked={adjustmentMethod === 'AJP'}
                        onChange={() => setAdjustmentMethod('AJP')}
                        className="mt-0.5 text-blue-600 focus:ring-blue-500"
                      />
                      <div className="flex-1">
                        <div className="font-bold flex items-center gap-1.5">
                          <FileCheck2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                          <span>{t.modals.ajpMethodNewJournal}</span>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {t.modals.ajpMethodNewJournalDesc}
                        </p>
                        {adjustmentMethod === 'AJP' && (
                          <div className="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 bg-blue-100 dark:bg-blue-900/60 text-blue-800 dark:text-blue-200 text-[10px] font-mono font-bold rounded">
                            {t.modals.ajpVoucherNumber}: {nextAJPRefNo}
                          </div>
                        )}
                      </div>
                    </label>

                    <label
                      onClick={() => setAdjustmentMethod('DIRECT')}
                      className={`p-2.5 rounded-lg border text-xs flex items-start gap-2.5 cursor-pointer transition-colors ${
                        adjustmentMethod === 'DIRECT'
                          ? 'border-blue-500 bg-blue-50/70 dark:bg-blue-950/40 text-blue-900 dark:text-blue-100'
                          : 'border-slate-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800'
                      }`}
                    >
                      <input
                        type="radio"
                        name="adjMethod"
                        checked={adjustmentMethod === 'DIRECT'}
                        onChange={() => setAdjustmentMethod('DIRECT')}
                        className="mt-0.5 text-blue-600 focus:ring-blue-500"
                      />
                      <div className="flex-1">
                        <div className="font-bold flex items-center gap-1.5">
                          <FileText className="w-3.5 h-3.5 text-slate-600 dark:text-slate-400" />
                          <span>{t.modals.ajpMethodDirect}</span>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {t.modals.ajpMethodDirectDesc}
                        </p>
                      </div>
                    </label>
                  </div>
                </div>
              </div>
            )}

            {/* Reklasifikasi Visual: Original vs Correct Account */}
            {mode === 'ADJUST' && adjustmentType === 'RECLASSIFY' && selectedExpense && (
              <div className="p-3 bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/60 rounded-xl space-y-3">
                <div className="text-xs font-bold text-indigo-900 dark:text-indigo-300 flex items-center gap-1.5">
                  <Repeat className="w-3.5 h-3.5" />
                  <span>
                    {language === 'id'
                      ? 'Koreksi Salah Akun Beban (Reklasifikasi)'
                      : 'Expense Account Reclassification'}
                  </span>
                </div>

                {/* Original Account Banner */}
                <div className="p-2.5 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    {t.modals.originalExpenseAccount}
                  </div>
                  <div className="text-xs font-bold text-rose-700 dark:text-rose-400 mt-0.5 flex items-center justify-between">
                    <span>
                      {selectedExpense.expenseAccountCode} &bull; {selectedExpense.expenseAccountName}
                    </span>
                    <span className="font-mono text-slate-500 dark:text-slate-400 line-through">
                      (Kredit AJP)
                    </span>
                  </div>
                </div>

                <div className="flex justify-center -my-1 text-indigo-600 dark:text-indigo-400">
                  <ArrowRight className="w-4 h-4 rotate-90" />
                </div>

                {/* Target Account Selector */}
                <div>
                  <label className="block text-xs font-bold text-indigo-950 dark:text-indigo-200 mb-1">
                    {t.modals.targetExpenseAccount}
                  </label>
                  <select
                    value={accountCode}
                    onChange={(e) => {
                      const newCode = e.target.value;
                      setAccountCode(newCode);
                      const targetAcc = expenseAccounts.find((a) => a.code === newCode);
                      if (selectedExpense) {
                        setAdjustmentReason(
                          language === 'id'
                            ? `Koreksi salah akun beban: seharusnya ${targetAcc?.name || newCode} bukan ${selectedExpense.expenseAccountName}`
                            : `Correction of wrong expense account: should be ${targetAcc?.name || newCode} instead of ${selectedExpense.expenseAccountName}`
                        );
                      }
                    }}
                    className="w-full bg-white dark:bg-slate-800 border-2 border-indigo-300 dark:border-indigo-700 rounded-lg p-2 text-xs font-bold text-indigo-900 dark:text-indigo-200 focus:outline-indigo-500"
                  >
                    {expenseAccounts.map((a) => (
                      <option key={a.code} value={a.code}>
                        {a.code} - {a.name} {a.code === selectedExpense.expenseAccountCode ? '(Akun Semula)' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <p className="text-[11px] text-indigo-700 dark:text-indigo-300/80 leading-relaxed bg-indigo-100/50 dark:bg-indigo-900/30 p-2 rounded-lg">
                  {t.modals.reclassifyExpl}
                </p>
              </div>
            )}

            {/* Standard Account Selector (if NEW or ADJUST amount only) */}
            {!(mode === 'ADJUST' && adjustmentType === 'RECLASSIFY') && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  {t.modals.expenseAccount}
                </label>
                <select
                  value={accountCode}
                  onChange={(e) => handleExpenseAccountChange(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-xs font-medium text-slate-900 dark:text-white focus:outline-blue-500"
                >
                  {expenseAccounts.map((a) => (
                    <option key={a.code} value={a.code}>
                      {a.code} - {a.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Amount & Date */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  {mode === 'ADJUST' ? t.modals.newAmount : t.modals.expenseAmount}
                </label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={amount}
                  onChange={(e) => setAmount(Math.max(0, parseFloat(e.target.value) || 0))}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-xs font-mono font-bold text-slate-900 dark:text-white focus:outline-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  {language === 'id' ? 'Tanggal Transaksi' : 'Transaction Date'}
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-xs font-medium text-slate-900 dark:text-white focus:outline-blue-500"
                />
              </div>
            </div>

            {/* Smart Credit / Funding Account Selector */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {language === 'id'
                    ? 'Akun Kredit / Sumber Dana (Lawan)'
                    : 'Credit / Funding Account'}
                </label>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold ${
                    creditMapping.categoryKind !== 'OPERATIONAL'
                      ? 'bg-indigo-100 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Sparkles className="w-2.5 h-2.5" />
                  <span>
                    {showAllCoaCredits
                      ? language === 'id'
                        ? 'Semua Akun CoA'
                        : 'All CoA Accounts'
                      : creditMapping.categoryKind !== 'OPERATIONAL'
                      ? language === 'id'
                        ? 'Otomatis Sesuai Beban'
                        : 'Auto-Paired'
                      : language === 'id'
                      ? 'Filter Otomatis'
                      : 'Smart Filter'}
                  </span>
                </span>
              </div>

              <select
                value={creditAccountCode}
                onChange={(e) => setCreditAccountCode(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-xs font-medium text-slate-900 dark:text-white focus:outline-blue-500"
              >
                {creditAccountOptions.map((acc) => (
                  <option key={acc.code} value={acc.code}>
                    {acc.code} - {acc.name}
                    {acc.code === creditMapping.defaultCreditCode &&
                    creditMapping.categoryKind !== 'OPERATIONAL'
                      ? language === 'id'
                        ? ' (Rekomendasi)'
                        : ' (Recommended)'
                      : ''}
                  </option>
                ))}
              </select>

              <div className="flex items-start justify-between gap-2 text-[11px]">
                <p className="text-slate-500 dark:text-slate-400 leading-snug">
                  {language === 'id' ? creditMapping.helperTextId : creditMapping.helperTextEn}
                </p>
                <button
                  type="button"
                  onClick={() => setShowAllCoaCredits((prev) => !prev)}
                  className="shrink-0 text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                >
                  {showAllCoaCredits
                    ? language === 'id'
                      ? 'Kembali ke filter'
                      : 'Use smart filter'
                    : language === 'id'
                    ? `Semua CoA (${allActiveCoaCreditAccounts.length})`
                    : `All CoA (${allActiveCoaCreditAccounts.length})`}
                </button>
              </div>
            </div>

            {/* If in ADJUST Mode: Audit Trail Reason */}
            {mode === 'ADJUST' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  {t.modals.adjustmentReason}
                </label>
                <input
                  type="text"
                  placeholder={t.modals.adjustmentReasonPlaceholder}
                  value={adjustmentReason}
                  onChange={(e) => setAdjustmentReason(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-xs text-slate-900 dark:text-white focus:outline-blue-500"
                />
              </div>
            )}

            {/* Memo */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                {t.modals.expenseMemo}
              </label>
              <input
                type="text"
                placeholder={
                  language === 'id'
                    ? 'cth: Tagihan Listrik PLN & Kuota Internet Wi-Fi'
                    : 'e.g., Electricity Bill & Store Internet'
                }
                value={memo}
                onChange={(e) => setMemo(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-xs text-slate-900 dark:text-white focus:outline-blue-500"
              />
            </div>

            {/* Live Double-Entry Preview for New Expense */}
            {mode === 'NEW' && (
              <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 text-xs space-y-2">
                <div className="flex items-center justify-between font-bold text-slate-800 dark:text-slate-200">
                  <span className="flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                    <span>
                      {language === 'id'
                        ? 'Pratinjau Jurnal Double-Entry Otomatis:'
                        : 'Automatic Double-Entry Preview:'}
                    </span>
                  </span>
                </div>
                <div className="bg-white dark:bg-slate-900/80 p-2.5 rounded-lg border border-slate-200/80 dark:border-slate-800 font-mono text-[11px] space-y-1.5">
                  <div className="flex justify-between gap-2 text-slate-800 dark:text-slate-100 font-bold">
                    <span className="truncate">
                      (Debit) {accountCode} · {selectedTargetAccount?.name || accountCode}
                    </span>
                    <span className="shrink-0">{formatCurrency(amount)}</span>
                  </div>
                  <div className="flex justify-between gap-2 pl-4 text-slate-600 dark:text-slate-300 font-semibold">
                    <span className="truncate">
                      (Kredit) {creditAccountCode} · {selectedCreditAccount?.name || creditAccountCode}
                    </span>
                    <span className="shrink-0">{formatCurrency(amount)}</span>
                  </div>
                </div>
              </div>
            )}

            {/* AJP Simulation Live Preview Box */}
            {mode === 'ADJUST' && adjustmentMethod === 'AJP' && selectedExpense && (
              <div className="p-3 bg-blue-50/70 dark:bg-blue-950/40 rounded-xl border border-blue-200/80 dark:border-blue-900/60 text-xs space-y-2">
                <div className="flex items-center justify-between font-bold text-blue-950 dark:text-blue-100">
                  <span className="flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    <span>{t.modals.ajpPreviewTitle}</span>
                  </span>
                  <span className="font-mono text-[11px] text-blue-700 dark:text-blue-300">
                    {nextAJPRefNo}
                  </span>
                </div>

                <div className="bg-white/80 dark:bg-slate-900/80 p-2.5 rounded-lg border border-blue-100 dark:border-blue-900 font-mono text-[11px] space-y-1.5">
                  {/* Case A: Reclassification (Different Accounts, e.g. Gaji vs Listrik) */}
                  {isReclassification && (
                    <>
                      <div className="flex justify-between text-indigo-700 dark:text-indigo-300 font-bold">
                        <span>(Debit) {selectedTargetAccount?.name || accountCode}</span>
                        <span>{formatCurrency(amount)}</span>
                      </div>
                      <div className="flex justify-between pl-4 text-rose-700 dark:text-rose-400 font-bold">
                        <span>(Kredit) {originalAccount?.name || selectedExpense.expenseAccountCode}</span>
                        <span>{formatCurrency(selectedExpense.amount)}</span>
                      </div>

                      {diffAmount > 0 && (
                        <div className="flex justify-between pl-4 text-slate-600 dark:text-slate-400">
                          <span>
                            (Kredit) {selectedCreditAccount?.code || creditAccountCode} · {selectedCreditAccount?.name || creditAccountCode}
                          </span>
                          <span className="font-bold">{formatCurrency(diffAmount)}</span>
                        </div>
                      )}

                      {diffAmount < 0 && (
                        <div className="flex justify-between text-emerald-700 dark:text-emerald-400 font-bold">
                          <span>
                            (Debit) {selectedCreditAccount?.code || creditAccountCode} · {selectedCreditAccount?.name || creditAccountCode}
                          </span>
                          <span>{formatCurrency(Math.abs(diffAmount))}</span>
                        </div>
                      )}
                    </>
                  )}

                  {/* Case B: Pure Nominal Adjustment (Same Account) */}
                  {!isReclassification && diffAmount > 0 && (
                    <>
                      <div className="flex justify-between text-slate-800 dark:text-slate-200">
                        <span>(Debit) {selectedTargetAccount?.name || accountCode}</span>
                        <span className="font-bold">{formatCurrency(diffAmount)}</span>
                      </div>
                      <div className="flex justify-between pl-4 text-slate-600 dark:text-slate-400">
                        <span>
                          (Kredit) {selectedCreditAccount?.code || creditAccountCode} · {selectedCreditAccount?.name || creditAccountCode}
                        </span>
                        <span className="font-bold">{formatCurrency(diffAmount)}</span>
                      </div>
                    </>
                  )}

                  {!isReclassification && diffAmount < 0 && (
                    <>
                      <div className="flex justify-between text-slate-800 dark:text-slate-200">
                        <span>
                          (Debit) {selectedCreditAccount?.code || creditAccountCode} · {selectedCreditAccount?.name || creditAccountCode}
                        </span>
                        <span className="font-bold">{formatCurrency(Math.abs(diffAmount))}</span>
                      </div>
                      <div className="flex justify-between pl-4 text-slate-600 dark:text-slate-400">
                        <span>(Kredit) {selectedTargetAccount?.name || accountCode}</span>
                        <span className="font-bold">{formatCurrency(Math.abs(diffAmount))}</span>
                      </div>
                    </>
                  )}

                  {!isReclassification && diffAmount === 0 && (
                    <div className="text-slate-500 italic text-[11px]">
                      {language === 'id'
                        ? 'Nominal dan akun sama. AJP akan mencatat konfirmasi pembaruan catatan/memo.'
                        : 'Amounts and accounts are identical.'}
                    </div>
                  )}

                  <div className="pt-1 text-[10px] text-slate-400 dark:text-slate-500 font-sans border-t border-slate-100 dark:border-slate-800">
                    Memo: [AJP] Penyesuaian Beban ref {selectedExpense.refNo} ({diffAmount > 0 ? '+' : ''}
                    {formatCurrency(diffAmount)})
                  </div>
                </div>
              </div>
            )}

            {/* Financial Impact Preview */}
            <div className="p-3 bg-slate-50 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700 text-xs space-y-1">
              <div className="flex justify-between font-bold text-slate-800 dark:text-slate-100">
                <span>
                  {mode === 'ADJUST'
                    ? language === 'id'
                      ? 'Nilai Beban Pasca Penyesuaian:'
                      : 'Expense Value After Adjustment:'
                    : language === 'id'
                    ? 'Total Beban Dibukukan:'
                    : 'Total Expense Posted:'}
                </span>
                <span className="font-mono text-rose-700 dark:text-rose-400">
                  {formatCurrency(amount)}
                </span>
              </div>
              <div className="flex justify-between text-[11px] text-slate-500 dark:text-slate-400">
                <span>{language === 'id' ? 'Status Pembukuan:' : 'Posting Method:'}</span>
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  {mode === 'NEW'
                    ? language === 'id' ? 'Jurnal Beban Baru (BBN-)' : 'New Expense Voucher'
                    : adjustmentMethod === 'AJP'
                    ? language === 'id' ? `Ayat Jurnal Penyesuaian (${nextAJPRefNo})` : `Adjusting Journal Entry (${nextAJPRefNo})`
                    : language === 'id' ? 'Koreksi Langsung di Tempat' : 'Direct In-Place Edit'}
                </span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="pt-2 flex items-center justify-between gap-3 border-t border-slate-100 dark:border-slate-800">
              {mode === 'ADJUST' && selectedExpenseId ? (
                <button
                  type="button"
                  onClick={() => setIsVoidDialogOpen(true)}
                  className="px-3 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>{t.modals.voidExpenseBtn}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                >
                  {t.modals.cancel}
                </button>
              )}

              <div className="flex items-center gap-2 ml-auto">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3.5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                >
                  {t.modals.cancel}
                </button>
                <button
                  type="submit"
                  className={`px-4 py-2 text-xs font-bold text-white rounded-lg shadow-sm flex items-center gap-1.5 cursor-pointer transition-colors ${
                    mode === 'ADJUST'
                      ? 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-500/20'
                      : 'bg-amber-600 hover:bg-amber-700 shadow-amber-500/20'
                  }`}
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>
                    {mode === 'ADJUST'
                      ? adjustmentMethod === 'AJP'
                        ? t.modals.postAJPBtn
                        : t.modals.confirmAdjustment
                      : t.modals.confirmExpense}
                  </span>
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>

      {/* Void / Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={isVoidDialogOpen}
        title={t.modals.voidConfirmTitle}
        message={
          selectedExpense
            ? t.modals.voidConfirmMsg
                .replace('{refNo}', selectedExpense.refNo)
                .replace('{amount}', formatCurrency(selectedExpense.amount))
            : ''
        }
        confirmLabel={language === 'id' ? 'Ya, Batalkan Beban' : 'Yes, Void Expense'}
        cancelLabel={t.modals.cancel}
        variant="danger"
        onConfirm={handleConfirmVoid}
        onCancel={() => setIsVoidDialogOpen(false)}
      />
    </>
  );
};
