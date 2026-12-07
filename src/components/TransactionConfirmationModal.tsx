import React from 'react';
import { X, CheckCircle2, AlertTriangle, Calculator, ArrowRight, FileCheck2 } from 'lucide-react';
import { JournalConfirmationPreview } from '../types/erp';
import { useApp } from '../context/AppContext';
import { formatUserRoleLabel } from '../services/erpStore';

interface TransactionConfirmationModalProps {
  isOpen: boolean;
  preview: JournalConfirmationPreview | null;
  onCancel: () => void;
  onConfirm: () => void;
  confirmLabel?: string;
}

export const TransactionConfirmationModal: React.FC<TransactionConfirmationModalProps> = ({
  isOpen,
  preview,
  onCancel,
  onConfirm,
  confirmLabel,
}) => {
  const { formatCurrency, language, currentUser } = useApp();

  if (!isOpen || !preview) return null;

  const creatorName = preview.createdByName || currentUser?.name || 'Sistem';
  const creatorRole = preview.createdByRole || currentUser?.role || 'OWNER';
  const creatorRoleLabel = formatUserRoleLabel(creatorRole, language);

  const totalDebit = preview.journalLines.reduce((s, l) => s + (l.debit || 0), 0);
  const totalCredit = preview.journalLines.reduce((s, l) => s + (l.credit || 0), 0);
  const isJournalBalanced = Math.abs(totalDebit - totalCredit) < 1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-journal-title"
    >
      <div className="w-full max-w-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl shadow-xl overflow-hidden my-6">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-neutral-200 dark:border-neutral-800 bg-neutral-950 text-white">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-semibold text-red-400">
              <span className="inline-flex items-center gap-1.5">
                <FileCheck2 className="w-4 h-4 shrink-0" />
                <span>{language === 'id' ? 'Form Konfirmasi Pra-Posting' : 'Pre-Posting Confirmation Form'}</span>
              </span>
              <span className="text-neutral-500">·</span>
              <span className="text-neutral-300 font-medium">
                {language === 'id' ? 'Penginput:' : 'Created by:'}{' '}
                <strong className="text-white">{creatorName}</strong> ({creatorRoleLabel})
              </span>
            </div>
            <h3
              id="confirm-journal-title"
              className="font-display text-lg sm:text-xl font-black uppercase tracking-tight text-white mt-0.5 leading-snug"
            >
              {preview.title}
            </h3>
            {preview.subtitle && (
              <p className="text-xs text-neutral-400 mt-0.5">{preview.subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label={language === 'id' ? 'Tutup' : 'Close'}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {preview.warningText && (
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-900 dark:text-amber-200">
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <span>{preview.warningText}</span>
            </div>
          )}

          {/* Summary Parameters */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
            {preview.summaryRows.map((row, idx) => (
              <div
                key={idx}
                className={`flex items-center justify-between gap-4 px-4 py-2.5 text-xs ${
                  row.highlight
                    ? 'bg-slate-50 dark:bg-slate-800/60 font-bold text-slate-900 dark:text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <span>{row.label}</span>
                <span className="font-mono tabular-nums text-right text-slate-900 dark:text-white">
                  {row.value}
                </span>
              </div>
            ))}
          </div>

          {/* Formula / Calculation Breakdown */}
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
              <Calculator className="w-3.5 h-3.5 text-slate-500" />
              <span>{language === 'id' ? 'Rincian Perhitungan & Mekanisme' : 'Calculation & Mechanism Detail'}</span>
            </div>
            <p className="text-xs font-mono text-slate-800 dark:text-slate-200 leading-relaxed">
              {preview.formulaText}
            </p>
          </div>

          {/* Before / After Impact */}
          {preview.impactBefore && preview.impactAfter && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2">
                <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  {language === 'id' ? 'Kondisi Sebelum Transaksi' : 'Before Transaction'}
                </div>
                {preview.impactBefore.map((item, i) => (
                  <div key={i} className="flex justify-between text-xs text-slate-600 dark:text-slate-300">
                    <span>{item.label}</span>
                    <span className="font-mono tabular-nums">{item.value}</span>
                  </div>
                ))}
              </div>
              <div className="p-3.5 rounded-xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/40 dark:bg-emerald-950/20 space-y-2">
                <div className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                  <ArrowRight className="w-3.5 h-3.5" />
                  <span>{language === 'id' ? 'Proyeksi Setelah Konfirmasi' : 'Projected After Confirmation'}</span>
                </div>
                {preview.impactAfter.map((item, i) => (
                  <div key={i} className="flex justify-between text-xs text-slate-800 dark:text-slate-100 font-semibold">
                    <span>{item.label}</span>
                    <span className="font-mono tabular-nums">{item.value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Automated Journal Entry Preview */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-200">
              <span>{language === 'id' ? 'Pratinjau Ayat Jurnal Otomatis' : 'Automated Journal Entry Preview'}</span>
              {preview.journalLines.length > 0 && (
                <span
                  className={`font-mono text-[11px] ${
                    isJournalBalanced
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {isJournalBalanced
                    ? language === 'id'
                      ? 'Debit = Kredit Seimbang'
                      : 'Debit = Credit Balanced'
                    : 'Unbalanced'}
                </span>
              )}
            </div>

            {preview.journalLines.length === 0 ? (
              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 bg-slate-50/60 dark:bg-slate-800/40">
                {language === 'id'
                  ? 'Tidak ada ayat jurnal langsung ke Buku Besar (transaksi dicatat sebagai memo/voucher internal dan dijurnal kolektif saat Pengisian Kembali).'
                  : 'No immediate General Ledger journal entry (recorded as an internal voucher/policy update and posted collectively on replenishment).'}
              </div>
            ) : (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="text-left px-3 py-2 font-semibold">{language === 'id' ? 'Kode' : 'Code'}</th>
                      <th className="text-left px-3 py-2 font-semibold">{language === 'id' ? 'Nama Akun' : 'Account Name'}</th>
                      <th className="text-right px-3 py-2 font-semibold">Debit</th>
                      <th className="text-right px-3 py-2 font-semibold">{language === 'id' ? 'Kredit' : 'Credit'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {preview.journalLines.map((line, i) => (
                      <tr key={i} className="text-slate-700 dark:text-slate-200">
                        <td className="px-3 py-2 font-mono text-slate-500 dark:text-slate-400">{line.accountCode}</td>
                        <td className={`px-3 py-2 ${line.credit > 0 ? 'pl-6' : 'font-medium'}`}>
                          {line.accountName}
                        </td>
                        <td className="px-3 py-2 text-right font-mono tabular-nums">
                          {line.debit > 0 ? formatCurrency(line.debit) : '-'}
                        </td>
                        <td className="px-3 py-2 text-right font-mono tabular-nums">
                          {line.credit > 0 ? formatCurrency(line.credit) : '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-700 font-bold text-slate-900 dark:text-white">
                    <tr>
                      <td colSpan={2} className="px-3 py-2">
                        {language === 'id' ? 'Total' : 'Total'}
                      </td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums">{formatCurrency(totalDebit)}</td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums">{formatCurrency(totalCredit)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-end gap-2.5 px-6 py-4 border-t border-neutral-200 dark:border-neutral-800 bg-[#F5F5F7] dark:bg-neutral-950">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-xs font-semibold text-neutral-700 dark:text-neutral-200 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-700 transition-colors cursor-pointer"
          >
            {language === 'id' ? 'Kembali Ubah' : 'Back & Edit'}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={!isJournalBalanced}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#ED1C24] hover:bg-[#C81018] disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>
              {confirmLabel ||
                (language === 'id' ? 'Konfirmasi & Posting Jurnal' : 'Confirm & Post Journal')}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
