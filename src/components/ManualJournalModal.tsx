import React, { useState, useMemo, useEffect } from 'react';
import { X, Plus, Trash2, AlertTriangle, CheckCircle2, FilePlus2 } from 'lucide-react';
import { Account, AccountCategory, ERPData, JournalConfirmationPreview } from '../types/erp';
import { erpService } from '../services/erpStore';
import { useApp } from '../context/AppContext';
import { TransactionConfirmationModal } from './TransactionConfirmationModal';

interface ManualJournalModalProps {
  isOpen: boolean;
  data: ERPData;
  onClose: () => void;
  onSuccess: () => void;
}

interface JournalDraftLine {
  id: string;
  accountCode: string;
  debit: string;
  credit: string;
}

export const ManualJournalModal: React.FC<ManualJournalModalProps> = ({
  isOpen,
  data,
  onClose,
  onSuccess,
}) => {
  const { formatCurrency, language } = useApp();
  const isId = language === 'id';

  const [date, setDate] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [refNo, setRefNo] = useState<string>('');
  const [memo, setMemo] = useState<string>('');
  const [lines, setLines] = useState<JournalDraftLine[]>([]);
  const [formError, setFormError] = useState<string | null>(null);
  const [preview, setPreview] = useState<JournalConfirmationPreview | null>(null);
  const [pendingPayload, setPendingPayload] = useState<Parameters<typeof erpService.postManualJournal>[0] | null>(null);

  const activeAccounts = useMemo(() => {
    return [...data.chartOfAccounts]
      .filter((a) => a.isActive !== false)
      .sort((a, b) => a.code.localeCompare(b.code));
  }, [data.chartOfAccounts]);

  const categories = useMemo<AccountCategory[]>(() => {
    return data.accountCategories && data.accountCategories.length > 0
      ? data.accountCategories
      : erpService.getAccountCategories();
  }, [data.accountCategories]);

  const groupedActiveAccounts = useMemo(() => {
    const groups: { label: string; accounts: Account[] }[] = [];
    const used = new Set<string>();
    for (const cat of categories) {
      const matched = activeAccounts.filter((a) => a.categoryId === cat.id);
      if (matched.length > 0) {
        groups.push({ label: `${cat.prefix} · ${cat.name}`, accounts: matched });
        matched.forEach((m) => used.add(m.code));
      }
    }
    const rest = activeAccounts.filter((a) => !used.has(a.code));
    if (rest.length > 0) {
      groups.push({ label: isId ? 'Lainnya' : 'Others', accounts: rest });
    }
    return groups;
  }, [categories, activeAccounts, isId]);

  useEffect(() => {
    if (!isOpen) return;
    const today = new Date().toISOString().split('T')[0];
    const year = today.split('-')[0];
    const existingJuCount = data.journalEntries.filter((j) => j.refNo.startsWith(`JU-${year}`)).length;
    setDate(today);
    setRefNo(`JU-${year}-${String(existingJuCount + 1).padStart(3, '0')}`);
    setMemo('');
    setFormError(null);
    setPreview(null);
    setPendingPayload(null);
    const firstCode = activeAccounts[0]?.code || '1-1001';
    const secondCode = activeAccounts[1]?.code || activeAccounts[0]?.code || '3-1001';
    setLines([
      { id: 'L1', accountCode: firstCode, debit: '', credit: '' },
      { id: 'L2', accountCode: secondCode, debit: '', credit: '' },
    ]);
  }, [isOpen, data.journalEntries.length, activeAccounts]);

  const totals = useMemo(() => {
    let debit = 0;
    let credit = 0;
    for (const l of lines) {
      debit += Math.round(Number(l.debit) || 0);
      credit += Math.round(Number(l.credit) || 0);
    }
    const diff = debit - credit;
    const isBalanced = debit > 0 && Math.abs(diff) < 1;
    return { debit, credit, diff, isBalanced };
  }, [lines]);

  if (!isOpen) return null;

  const handleAddLine = () => {
    const defaultCode = activeAccounts[0]?.code || '1-1001';
    setLines((prev) => [
      ...prev,
      { id: `L-${Date.now()}-${prev.length}`, accountCode: defaultCode, debit: '', credit: '' },
    ]);
  };

  const handleRemoveLine = (id: string) => {
    if (lines.length <= 2) return;
    setLines((prev) => prev.filter((l) => l.id !== id));
  };

  const handleLineChange = (id: string, field: 'accountCode' | 'debit' | 'credit', value: string) => {
    setLines((prev) =>
      prev.map((l) => {
        if (l.id !== id) return l;
        if (field === 'debit') {
          return { ...l, debit: value, credit: value && Number(value) > 0 ? '' : l.credit };
        }
        if (field === 'credit') {
          return { ...l, credit: value, debit: value && Number(value) > 0 ? '' : l.debit };
        }
        return { ...l, accountCode: value };
      })
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const payload: Parameters<typeof erpService.postManualJournal>[0] = {
      date,
      refNo: refNo.trim() || undefined,
      memo: memo.trim(),
      lines: lines.map((l) => ({
        accountCode: l.accountCode,
        debit: Math.round(Number(l.debit) || 0),
        credit: Math.round(Number(l.credit) || 0),
      })),
    };

    try {
      const generatedPreview = erpService.previewManualJournal(payload);
      setPendingPayload(payload);
      setPreview(generatedPreview);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Jurnal belum valid.');
    }
  };

  const handleConfirmPost = () => {
    if (!pendingPayload) return;
    try {
      erpService.postManualJournal(pendingPayload);
      setPreview(null);
      setPendingPayload(null);
      onSuccess();
      onClose();
    } catch (err) {
      setPreview(null);
      setFormError(err instanceof Error ? err.message : 'Gagal memposting jurnal umum.');
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs overflow-y-auto"
        role="dialog"
        aria-modal="true"
      >
        <div className="w-full max-w-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden my-6">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
                <FilePlus2 className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {isId ? 'Catat Jurnal Umum Manual (JU)' : 'New Manual General Journal Entry'}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {isId
                    ? 'Pilih seluruh akun aktif dari Bagan Akun (termasuk obligasi, dividen, bunga, upah, dan akun kustom baru).'
                    : 'Pick any active account from the Chart of Accounts with balanced Debit and Credit lines.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[78vh] overflow-y-auto">
            {formError && (
              <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
                <span>{formError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isId ? 'Tanggal Transaksi *' : 'Transaction Date *'}
                </label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isId ? 'No. Referensi (Tp JU)' : 'Reference No.'}
                </label>
                <input
                  type="text"
                  value={refNo}
                  onChange={(e) => setRefNo(e.target.value)}
                  placeholder="JU-2026-001"
                  className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isId ? 'Keterangan / Memo *' : 'Description / Memo *'}
                </label>
                <input
                  type="text"
                  required
                  value={memo}
                  onChange={(e) => setMemo(e.target.value)}
                  placeholder={isId ? 'Misal: Pembayaran bunga pinjaman / dividen' : 'Journal memo...'}
                  className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-blue-500"
                />
              </div>
            </div>

            {/* Journal Lines Table */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700 text-[11px] uppercase">
                    <th className="py-2.5 px-3">{isId ? 'Akun (COA Aktif)' : 'Account (Active COA)'}</th>
                    <th className="py-2.5 px-3 text-right w-36">Debit (Rp)</th>
                    <th className="py-2.5 px-3 text-right w-36">{isId ? 'Kredit (Rp)' : 'Credit (Rp)'}</th>
                    <th className="py-2.5 px-2 text-center w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {lines.map((line) => (
                    <tr key={line.id}>
                      <td className="p-2.5">
                        <select
                          value={line.accountCode}
                          onChange={(e) => handleLineChange(line.id, 'accountCode', e.target.value)}
                          className="w-full px-2.5 py-2 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-blue-500"
                        >
                          {groupedActiveAccounts.map((grp) => (
                            <optgroup key={grp.label} label={grp.label}>
                              {grp.accounts.map((acc) => (
                                <option key={acc.code} value={acc.code}>
                                  {acc.code} &middot; {acc.name}
                                </option>
                              ))}
                            </optgroup>
                          ))}
                        </select>
                      </td>
                      <td className="p-2.5">
                        <input
                          type="number"
                          min={0}
                          step="1"
                          value={line.debit}
                          onChange={(e) => handleLineChange(line.id, 'debit', e.target.value)}
                          placeholder="0"
                          className="w-full px-2.5 py-2 text-xs text-right font-mono tabular-nums bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-blue-500"
                        />
                      </td>
                      <td className="p-2.5">
                        <input
                          type="number"
                          min={0}
                          step="1"
                          value={line.credit}
                          onChange={(e) => handleLineChange(line.id, 'credit', e.target.value)}
                          placeholder="0"
                          className="w-full px-2.5 py-2 text-xs text-right font-mono tabular-nums bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-blue-500"
                        />
                      </td>
                      <td className="p-2 text-center">
                        <button
                          type="button"
                          onClick={() => handleRemoveLine(line.id)}
                          disabled={lines.length <= 2}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 disabled:opacity-30 cursor-pointer"
                          title={isId ? 'Hapus baris' : 'Remove line'}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-slate-50 dark:bg-slate-800/60 border-t border-slate-200 dark:border-slate-700 font-bold text-slate-900 dark:text-white">
                  <tr>
                    <td className="px-3 py-2.5">
                      <button
                        type="button"
                        onClick={handleAddLine}
                        className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{isId ? 'Tambah Baris Akun' : 'Add Account Line'}</span>
                      </button>
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                      {formatCurrency(totals.debit)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                      {formatCurrency(totals.credit)}
                    </td>
                    <td></td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Balance Status Strip */}
            <div
              className={`flex items-center justify-between px-4 py-2.5 rounded-xl border text-xs font-semibold ${
                totals.isBalanced
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/70 text-emerald-800 dark:text-emerald-300'
                  : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/70 text-amber-800 dark:text-amber-300'
              }`}
            >
              <div className="flex items-center gap-2">
                {totals.isBalanced ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                )}
                <span>
                  {totals.isBalanced
                    ? isId
                      ? 'Jurnal Seimbang (Debit = Kredit)'
                      : 'Balanced (Debit = Credit)'
                    : totals.debit === 0 && totals.credit === 0
                    ? isId
                      ? 'Masukkan nominal Debit dan Kredit minimal 2 baris akun.'
                      : 'Enter Debit and Credit amounts for at least 2 rows.'
                    : isId
                    ? `Belum Seimbang · Selisih ${formatCurrency(Math.abs(totals.diff))}`
                    : `Out of balance by ${formatCurrency(Math.abs(totals.diff))}`}
                </span>
              </div>
              <span className="font-mono tabular-nums">
                {formatCurrency(totals.debit)} / {formatCurrency(totals.credit)}
              </span>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
              >
                {isId ? 'Batal' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={!totals.isBalanced}
                className="px-4 py-2 text-xs font-bold text-white bg-[#ED1C24] hover:bg-[#C81018] disabled:opacity-50 rounded-lg cursor-pointer"
              >
                {isId ? 'Tinjau & Posting Jurnal' : 'Review & Post Journal'}
              </button>
            </div>
          </form>
        </div>
      </div>

      <TransactionConfirmationModal
        isOpen={Boolean(preview)}
        preview={preview}
        onCancel={() => {
          setPreview(null);
          setPendingPayload(null);
        }}
        onConfirm={handleConfirmPost}
        confirmLabel={isId ? 'Konfirmasi & Posting Jurnal Umum' : 'Confirm & Post Journal'}
      />
    </>
  );
};
