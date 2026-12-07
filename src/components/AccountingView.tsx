import React, { useState, useMemo } from 'react';
import {
  BookOpen,
  Search,
  CheckCircle2,
  AlertTriangle,
  SlidersHorizontal,
  Receipt,
  PlusCircle,
  Trash2,
  Sparkles,
  Landmark,
  FileSpreadsheet,
  FilePlus2,
  Lock,
  Copy,
  Download,
  CalendarRange,
} from 'lucide-react';
import {
  ERPData,
  AccountBalance,
  ExpenseRecord,
  JournalCategory,
} from '../types/erp';
import {
  erpService,
  formatDate,
  formatUserRoleLabel,
  JOURNAL_CATEGORY_META,
  classifyJournalCategory,
} from '../services/erpStore';
import { downloadSeparatedJournalsExcel } from '../utils/excelExporter';
import { useApp } from '../context/AppContext';
import { ConfirmDialog } from './ConfirmDialog';
import { ExtractExcelWorkspace } from './ExtractExcelWorkspace';
import { ChartOfAccountsView } from './ChartOfAccountsView';
import { ManualJournalModal } from './ManualJournalModal';
import { AccessRestrictedView } from './AccessRestrictedView';
import { SingleEntryWorkspace } from './SingleEntryWorkspace';

interface AccountingViewProps {
  data: ERPData;
  accountBalances: Record<string, AccountBalance>;
  onOpenExpense: () => void;
  onOpenExpenseAdjustment?: (expenseId?: string) => void;
  onOpenCapital?: () => void;
  onRefreshData?: () => void;
}

export const AccountingView: React.FC<AccountingViewProps> = ({
  data,
  accountBalances,
  onOpenExpense,
  onOpenExpenseAdjustment,
  onOpenCapital,
  onRefreshData,
}) => {
  const { t, formatCurrency, language, hasPermission } = useApp();

  const canViewCOA = hasPermission('VIEW_COA_READONLY');
  const canExtract = hasPermission('EXPORT_EXCEL');
  const canManualAndVoid = hasPermission('MANAGE_MANUAL_JOURNAL_VOID');
  const canCapital = hasPermission('MANAGE_CAPITAL_EQUITY');

  const [activeSubTab, setActiveSubTab] = useState<'singleEntry' | 'journal' | 'events' | 'ledger' | 'coa' | 'expenses' | 'extract'>('journal');
  const [selectedLedgerCode, setSelectedLedgerCode] = useState<string>('1-1001');
  const [journalSearch, setJournalSearch] = useState<string>('');
  const [journalCategoryFilter, setJournalCategoryFilter] = useState<'ALL' | JournalCategory>('ALL');
  const [expenseSearch, setExpenseSearch] = useState<string>('');

  // Kronologi Event tab state
  const [eventMonthFilter, setEventMonthFilter] = useState<'ALL' | '2026-09' | '2026-10' | '2026-11'>('ALL');
  const [eventCategoryFilter, setEventCategoryFilter] = useState<'ALL' | JournalCategory>('ALL');
  const [eventSearch, setEventSearch] = useState<string>('');
  const [includeAuditColumns, setIncludeAuditColumns] = useState<boolean>(false);
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);
  const [isExportingWorkbook, setIsExportingWorkbook] = useState<boolean>(false);

  // Void confirmation state
  const [voidingExpense, setVoidingExpense] = useState<ExpenseRecord | null>(null);
  const [voidError, setVoidError] = useState<string | null>(null);
  // Manual Journal Modal state
  const [isManualJournalOpen, setIsManualJournalOpen] = useState(false);

  // General ledger calculation for selected account
  const ledgerData = useMemo(() => {
    return erpService.getGeneralLedger(selectedLedgerCode);
  }, [selectedLedgerCode, data.journalEntries]);

  // Expenses records
  const expenseRecords = useMemo(() => {
    return erpService.getExpenseRecords();
  }, [data.journalEntries]);

  // Filtered expense records
  const filteredExpenses = useMemo(() => {
    if (!expenseSearch) return expenseRecords;
    const q = expenseSearch.toLowerCase();
    return expenseRecords.filter(
      (e) =>
        e.refNo.toLowerCase().includes(q) ||
        e.memo.toLowerCase().includes(q) ||
        e.expenseAccountName.toLowerCase().includes(q) ||
        e.expenseAccountCode.toLowerCase().includes(q) ||
        e.paymentAccountName.toLowerCase().includes(q) ||
        e.paymentAccountCode.toLowerCase().includes(q) ||
        e.paymentSource.toLowerCase().includes(q)
    );
  }, [expenseRecords, expenseSearch]);

  // Total debits and credits across all journals
  const journalTotals = useMemo(() => {
    let debit = 0;
    let credit = 0;
    for (const entry of data.journalEntries) {
      for (const line of entry.lines) {
        debit += line.debit || 0;
        credit += line.credit || 0;
      }
    }
    const isBalanced = Math.abs(debit - credit) < 1;
    return { debit, credit, isBalanced };
  }, [data.journalEntries]);

  // Total expenses calculation
  const totalExpensesAmount = useMemo(() => {
    return expenseRecords.reduce((sum, e) => sum + e.amount, 0);
  }, [expenseRecords]);

  const journalCategoryCounts = useMemo(() => {
    const counts: Record<JournalCategory, number> = {
      GENERAL: 0,
      SALES: 0,
      PURCHASE: 0,
      CASH_IN: 0,
      CASH_OUT: 0,
      CASH_BANK: 0,
      PAYROLL: 0,
      FIXED_ASSET: 0,
      LOAN_BOND: 0,
    };
    for (const je of data.journalEntries) {
      const cat = classifyJournalCategory(je);
      counts[cat] = (counts[cat] || 0) + 1;
    }
    return counts;
  }, [data.journalEntries]);

  const filteredJournals = useMemo(() => {
    const q = journalSearch.trim().toLowerCase();
    return [...data.journalEntries]
      .reverse()
      .filter((je) => {
        if (journalCategoryFilter !== 'ALL' && classifyJournalCategory(je) !== journalCategoryFilter) {
          return false;
        }
        if (!q) return true;
        return (
          je.refNo.toLowerCase().includes(q) ||
          je.memo.toLowerCase().includes(q) ||
          (je.eventTitle || '').toLowerCase().includes(q) ||
          je.lines.some(
            (l) =>
              l.accountName.toLowerCase().includes(q) ||
              l.accountCode.toLowerCase().includes(q)
          )
        );
      });
  }, [data.journalEntries, journalSearch, journalCategoryFilter]);

  const filteredJournalSummary = useMemo(() => {
    let debit = 0;
    let credit = 0;
    for (const je of filteredJournals) {
      for (const l of je.lines) {
        debit += l.debit || 0;
        credit += l.credit || 0;
      }
    }
    return { count: filteredJournals.length, debit, credit };
  }, [filteredJournals]);

  const allChronologicalEvents = useMemo(() => {
    return erpService.getChronologicalEvents(data.journalEntries);
  }, [data.journalEntries]);

  const filteredChronologicalEvents = useMemo(() => {
    const q = eventSearch.trim().toLowerCase();
    return allChronologicalEvents.filter((ev) => {
      if (eventMonthFilter !== 'ALL' && !ev.date.startsWith(eventMonthFilter)) return false;
      if (eventCategoryFilter !== 'ALL' && ev.category !== eventCategoryFilter) return false;
      if (!q) return true;
      return (
        ev.eventDescription.toLowerCase().includes(q) ||
        ev.refNo.toLowerCase().includes(q) ||
        ev.formattedDateIndo.toLowerCase().includes(q) ||
        ev.categoryLabel.toLowerCase().includes(q)
      );
    });
  }, [allChronologicalEvents, eventMonthFilter, eventCategoryFilter, eventSearch]);

  const copyTextToClipboard = async (text: string): Promise<boolean> => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // Fallback below
    }
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      return ok;
    } catch {
      return false;
    }
  };

  const handleCopyEventsToExcel = async () => {
    const sanitizeCell = (val: string | number) =>
      String(val).replace(/\t/g, ' ').replace(/\r?\n/g, ' ');

    const header = includeAuditColumns
      ? ['No.', 'Tanggal', 'Event/Kejadian', 'No. Bukti', 'Kategori Jurnal', 'Nominal (Rp)']
      : ['No.', 'Tanggal', 'Event/Kejadian'];

    const rows = filteredChronologicalEvents.map((ev, idx) =>
      includeAuditColumns
        ? [
            `${idx + 1}.`,
            ev.formattedDateIndo,
            ev.eventDescription,
            ev.refNo,
            ev.categoryLabel,
            ev.amount,
          ]
        : [`${idx + 1}.`, ev.formattedDateIndo, ev.eventDescription]
    );

    const tsv = [header, ...rows].map((r) => r.map(sanitizeCell).join('\t')).join('\r\n');
    const ok = await copyTextToClipboard(tsv);
    setCopyFeedback(
      ok
        ? language === 'id'
          ? `${filteredChronologicalEvents.length} baris kronologi event berhasil disalin ke clipboard — langsung Paste (Ctrl+V) ke Excel.`
          : `${filteredChronologicalEvents.length} event rows copied — paste directly (Ctrl+V) into Excel.`
        : language === 'id'
        ? 'Gagal menyalin otomatis. Gunakan tombol Unduh Workbook (.xlsx).'
        : 'Clipboard blocked. Please use Download Workbook (.xlsx).'
    );
    window.setTimeout(() => setCopyFeedback(null), 5000);
  };

  const handleDownloadSeparatedWorkbook = async () => {
    try {
      setIsExportingWorkbook(true);
      const res = await downloadSeparatedJournalsExcel(
        data.journalEntries,
        filteredChronologicalEvents,
        language
      );
      setCopyFeedback(
        language === 'id'
          ? `Berhasil mengunduh ${res.filename} (${res.sheetCount} sheet: Kronologi Event + 9 Jurnal Terpisah).`
          : `Downloaded ${res.filename} (${res.sheetCount} sheets).`
      );
      window.setTimeout(() => setCopyFeedback(null), 5000);
    } finally {
      setIsExportingWorkbook(false);
    }
  };

  const handleConfirmVoid = () => {
    if (voidingExpense) {
      try {
        setVoidError(null);
        erpService.deleteExpense(voidingExpense.id);
        setVoidingExpense(null);
        if (onRefreshData) onRefreshData();
      } catch (err) {
        setVoidError(err instanceof Error ? err.message : 'Gagal membatalkan beban.');
        setVoidingExpense(null);
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Title & Context */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <span>{t.accounting.title}</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {t.accounting.subtitle}
          </p>
        </div>

        {/* Global Journal Balance Checker */}
        <div
          className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold border ${
            journalTotals.isBalanced
              ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
              : 'bg-rose-50 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800'
          }`}
        >
          {journalTotals.isBalanced ? (
            <>
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>
                {language === 'id' ? 'Total Jurnal Berimbang:' : 'Balanced Dual Entries:'}{' '}
                {formatCurrency(journalTotals.debit)}
              </span>
            </>
          ) : (
            <>
              <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
              <span>{language === 'id' ? 'Jurnal Tidak Seimbang!' : 'Unbalanced Journal Warning!'}</span>
            </>
          )}
        </div>
      </div>

      {/* Navigation Sub-tabs */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl transition-colors flex-wrap">
          <button
            onClick={() => setActiveSubTab('singleEntry')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
              activeSubTab === 'singleEntry'
                ? 'bg-[#ED1C24] text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{language === 'id' ? 'Input Single-Entry' : 'Single-Entry Input'}</span>
            <span className="font-mono text-[10px] opacity-85">
              ({(data.singleEntryTransactions || []).length})
            </span>
          </button>
          <button
            onClick={() => setActiveSubTab('journal')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              activeSubTab === 'journal'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {t.accounting.tabJournal} ({data.journalEntries.length})
          </button>
          <button
            onClick={() => setActiveSubTab('events')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
              activeSubTab === 'events'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950/50'
            }`}
          >
            <CalendarRange className="w-3.5 h-3.5" />
            <span>{language === 'id' ? 'Kronologi Event' : 'Event Chronology'}</span>
            <span className="font-mono tabular-nums text-[10px] opacity-90">
              ({allChronologicalEvents.length})
            </span>
          </button>
          <button
            onClick={() => setActiveSubTab('ledger')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
              activeSubTab === 'ledger'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {t.accounting.tabLedger}
          </button>
          <button
            onClick={() => setActiveSubTab('coa')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer ${
              activeSubTab === 'coa'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <span>{t.accounting.tabCOA}</span>
            {!canViewCOA && <Lock className="w-3 h-3 text-slate-400" />}
          </button>
          <button
            onClick={() => setActiveSubTab('expenses')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer ${
              activeSubTab === 'expenses'
                ? 'bg-white dark:bg-slate-700 text-amber-700 dark:text-amber-300 shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>{t.accounting.tabExpenses}</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-200 font-bold">
              {expenseRecords.length}
            </span>
          </button>
          <button
            onClick={() => setActiveSubTab('extract')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeSubTab === 'extract'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/50'
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>{language === 'id' ? 'Extract Excel' : 'Extract Excel'}</span>
            {!canExtract && <Lock className="w-3 h-3 text-slate-400" />}
          </button>
        </div>

        {/* Tab specific top controls */}
        {activeSubTab === 'journal' && (
          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              <input
                type="text"
                placeholder={t.accounting.searchJournal}
                value={journalSearch}
                onChange={(e) => setJournalSearch(e.target.value)}
                className="pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-blue-500 text-slate-900 dark:text-white w-56"
              />
            </div>
            {canManualAndVoid && (
              <button
                onClick={() => setIsManualJournalOpen(true)}
                className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg flex items-center gap-1 shadow-xs cursor-pointer"
              >
                <FilePlus2 className="w-3.5 h-3.5" />
                <span>{language === 'id' ? 'Catat Jurnal Umum' : 'New Journal Entry'}</span>
              </button>
            )}
            <button
              onClick={onOpenExpense}
              className="px-3 py-1.5 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-lg flex items-center gap-1 shadow-xs cursor-pointer"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>{t.accounting.newExpenseBtn}</span>
            </button>
            {onOpenCapital && (
              <button
                onClick={onOpenCapital}
                className="px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg flex items-center gap-1 shadow-xs cursor-pointer"
              >
                <Landmark className="w-3.5 h-3.5" />
                <span>{t.accounting.addCapitalBtn}</span>
                {!canCapital && <Lock className="w-3 h-3 text-emerald-100" />}
              </button>
            )}
            <button
              onClick={() => setActiveSubTab('extract')}
              className="px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 rounded-lg flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Extract Excel</span>
              {!canExtract && <Lock className="w-3 h-3 text-slate-400" />}
            </button>
          </div>
        )}

        {activeSubTab === 'ledger' && (
          <div className="flex items-center gap-2 flex-wrap">
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              {t.accounting.ledgerSelectAccount}:
            </label>
            <select
              value={selectedLedgerCode}
              onChange={(e) => setSelectedLedgerCode(e.target.value)}
              className="text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 focus:outline-blue-500 font-semibold text-slate-800 dark:text-slate-200"
            >
              {data.chartOfAccounts.map((a) => (
                <option key={a.code} value={a.code}>
                  {a.code} &bull; {a.name} ({a.type}){a.isActive === false ? (language === 'id' ? ' [Nonaktif]' : ' [Inactive]') : ''}
                </option>
              ))}
            </select>
            <button
              onClick={() => setActiveSubTab('extract')}
              className="px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Extract Excel</span>
              {!canExtract && <Lock className="w-3 h-3 text-emerald-100" />}
            </button>
          </div>
        )}

        {activeSubTab === 'expenses' && (
          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              <input
                type="text"
                placeholder={language === 'id' ? 'Cari bukti atau memo beban...' : 'Search expense voucher or memo...'}
                value={expenseSearch}
                onChange={(e) => setExpenseSearch(e.target.value)}
                className="pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-blue-500 text-slate-900 dark:text-white w-56"
              />
            </div>
            {canManualAndVoid && (
              <button
                onClick={() => {
                  if (onOpenExpenseAdjustment) {
                    onOpenExpenseAdjustment();
                  } else {
                    onOpenExpense();
                  }
                }}
                className="px-3 py-1.5 text-xs font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 hover:bg-amber-100 rounded-lg flex items-center gap-1 shadow-xs cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>{t.modals.expenseModeAdjust}</span>
              </button>
            )}
            <button
              onClick={onOpenExpense}
              className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg flex items-center gap-1 shadow-xs cursor-pointer"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>{t.accounting.newExpenseBtn}</span>
            </button>
          </div>
        )}
      </div>

      {voidError && (
        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs font-semibold text-rose-700 dark:text-rose-300 flex items-center justify-between gap-2">
          <span>{voidError}</span>
          <button type="button" onClick={() => setVoidError(null)} className="underline cursor-pointer">
            {language === 'id' ? 'Tutup' : 'Dismiss'}
          </button>
        </div>
      )}

      {copyFeedback && (
        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-800 dark:text-emerald-200 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{copyFeedback}</span>
          </div>
          <button type="button" onClick={() => setCopyFeedback(null)} className="underline cursor-pointer shrink-0">
            {language === 'id' ? 'Tutup' : 'Dismiss'}
          </button>
        </div>
      )}

      {/* SUBTAB 1: JURNAL UMUM (DIPISAH 9 KATEGORI JURNAL) */}
      {activeSubTab === 'journal' && (
        <div className="space-y-4">
          {/* 10 Segmented Category Filter Tabs matching reference */}
          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-3 transition-colors">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setJournalCategoryFilter('ALL')}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                  journalCategoryFilter === 'ALL'
                    ? 'bg-[#0B1324] text-white border-[#0B1324] dark:bg-white dark:text-slate-900 dark:border-white shadow-xs'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <span>{language === 'id' ? 'Semua' : 'All'}</span>
                <span className="font-mono tabular-nums text-[11px] opacity-75">
                  ({data.journalEntries.length})
                </span>
              </button>

              {JOURNAL_CATEGORY_META.map((cat) => {
                const isActive = journalCategoryFilter === cat.key;
                const count = journalCategoryCounts[cat.key] || 0;
                return (
                  <button
                    key={cat.key}
                    type="button"
                    onClick={() => setJournalCategoryFilter(cat.key)}
                    className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                      isActive
                        ? 'bg-[#0B1324] text-white border-[#0B1324] dark:bg-white dark:text-slate-900 dark:border-white shadow-xs'
                        : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span>{language === 'id' ? cat.label : cat.labelEn}</span>
                    <span className="font-mono tabular-nums text-[11px] opacity-75">
                      ({count})
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Subtotal & Quick Export Strip */}
            <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex flex-wrap items-center gap-3 text-slate-600 dark:text-slate-400">
                <span>
                  {language === 'id' ? 'Menampilkan' : 'Showing'}:{' '}
                  <strong className="font-mono tabular-nums text-slate-900 dark:text-white">
                    {filteredJournalSummary.count}
                  </strong>{' '}
                  {language === 'id' ? 'jurnal' : 'entries'}
                </span>
                <span>·</span>
                <span>
                  {language === 'id' ? 'Subtotal Debit' : 'Debit Subtotal'}:{' '}
                  <strong className="font-mono tabular-nums text-slate-900 dark:text-white">
                    {formatCurrency(filteredJournalSummary.debit)}
                  </strong>
                </span>
                <span>·</span>
                <span>
                  {language === 'id' ? 'Subtotal Kredit' : 'Credit Subtotal'}:{' '}
                  <strong className="font-mono tabular-nums text-slate-900 dark:text-white">
                    {formatCurrency(filteredJournalSummary.credit)}
                  </strong>
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveSubTab('events')}
                  className="px-3 py-1.5 text-xs font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 hover:bg-blue-100 dark:hover:bg-blue-900/60 rounded-lg inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <CalendarRange className="w-3.5 h-3.5" />
                  <span>{language === 'id' ? 'Buka Kronologi Event (Excel)' : 'Open Event Log (Excel)'}</span>
                </button>
                <button
                  type="button"
                  disabled={isExportingWorkbook}
                  onClick={handleDownloadSeparatedWorkbook}
                  className="px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 rounded-lg inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>
                    {isExportingWorkbook
                      ? language === 'id'
                        ? 'Menyiapkan...'
                        : 'Preparing...'
                      : language === 'id'
                      ? 'Unduh 9 Jurnal + Event (.xlsx)'
                      : 'Download 9 Journals + Events (.xlsx)'}
                  </span>
                </button>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden transition-colors">
            <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between flex-wrap gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {journalCategoryFilter === 'ALL'
                  ? t.accounting.tabJournal
                  : `${t.accounting.tabJournal} — ${
                      JOURNAL_CATEGORY_META.find((m) => m.key === journalCategoryFilter)?.label || ''
                    }`}
              </h3>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {language === 'id'
                  ? 'Format debit di kiri dan kredit yang menjorok ke kanan. Transaksi beban dapat disesuaikan langsung.'
                  : 'Debits on left, credits indented on right. Expense entries can be adjusted directly.'}
              </span>
            </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-700 text-[11px] uppercase tracking-wider">
                  <th className="py-2.5 px-4 w-28">{t.accounting.journalDate}</th>
                  <th className="py-2.5 px-4 w-32">{t.accounting.journalRef}</th>
                  <th className="py-2.5 px-4">{t.accounting.journalAccount}</th>
                  <th className="py-2.5 px-4 text-center w-24">{t.accounting.coaCode}</th>
                  <th className="py-2.5 px-4 text-right w-36">{t.accounting.journalDebit}</th>
                  <th className="py-2.5 px-4 text-right w-36">{t.accounting.journalCredit}</th>
                  <th className="py-2.5 px-4 text-center w-28">{t.accounting.journalAction}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                {filteredJournals.map((je) => {
                  const isExpenseEntry =
                    je.refNo.startsWith('BBN-') ||
                    je.refNo.startsWith('AJP-') ||
                    je.lines.some((l) => l.accountCode.startsWith('6-'));

                  return (
                    <React.Fragment key={je.id}>
                      {je.lines.map((line, lineIdx) => {
                        const isFirst = lineIdx === 0;
                        const isCredit = (line.credit || 0) > 0;
                        const isLast = lineIdx === je.lines.length - 1;

                        return (
                          <tr
                            key={`${je.id}-${lineIdx}`}
                            className={`hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors ${
                              isLast ? 'border-b-2 border-slate-200/80 dark:border-slate-700/80' : ''
                            }`}
                          >
                            <td className="py-2 px-4 font-mono text-slate-600 dark:text-slate-400">
                              {isFirst ? formatDate(je.date) : ''}
                            </td>
                            <td className="py-2 px-4 font-mono font-semibold text-blue-600 dark:text-blue-400">
                              {isFirst ? (
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span>{je.refNo}</span>
                                  {je.refNo.startsWith('AJP-') && (
                                    <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-blue-100 dark:bg-blue-900/60 text-blue-800 dark:text-blue-200 border border-blue-200 dark:border-blue-800">
                                      AJP
                                    </span>
                                  )}
                                </div>
                              ) : (
                                ''
                              )}
                            </td>
                            <td className="py-2 px-4">
                              <div
                                className={`${
                                  isCredit
                                    ? 'pl-6 text-slate-600 dark:text-slate-400'
                                    : 'font-semibold text-slate-900 dark:text-white'
                                }`}
                              >
                                {line.accountName}
                              </div>
                              {isFirst && (
                                <div className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5 space-y-0.5">
                                  {je.eventTitle && je.eventTitle !== je.memo && (
                                    <div className="text-slate-600 dark:text-slate-300 font-medium">
                                      Event: {je.eventTitle}
                                    </div>
                                  )}
                                  {je.memo && <div className="italic">Memo: {je.memo}</div>}
                                  <div>
                                    <span>
                                      {JOURNAL_CATEGORY_META.find(
                                        (m) => m.key === classifyJournalCategory(je)
                                      )?.[language === 'id' ? 'label' : 'labelEn'] || 'Jurnal Umum'}
                                    </span>{' '}
                                    ·{' '}
                                    {language === 'id' ? 'Penginput:' : 'Recorded by:'}{' '}
                                    <span className="font-semibold text-slate-600 dark:text-slate-300">
                                      {je.createdByName || (language === 'id' ? 'Pemilik Usaha' : 'Store Owner')}
                                    </span>{' '}
                                    ·{' '}
                                    <span>
                                      {formatUserRoleLabel(je.createdByRole, language)}
                                    </span>
                                  </div>
                                </div>
                              )}
                            </td>
                            <td className="py-2 px-4 text-center font-mono text-[11px] text-slate-500 dark:text-slate-400">
                              {line.accountCode}
                            </td>
                            <td className="py-2 px-4 text-right font-mono font-medium text-slate-900 dark:text-white">
                              {line.debit > 0 ? formatCurrency(line.debit) : '-'}
                            </td>
                            <td className="py-2 px-4 text-right font-mono font-medium text-slate-900 dark:text-white">
                              {line.credit > 0 ? formatCurrency(line.credit) : '-'}
                            </td>
                            <td className="py-2 px-4 text-center">
                              {isFirst && isExpenseEntry && canManualAndVoid && (
                                <button
                                  onClick={() =>
                                    onOpenExpenseAdjustment
                                      ? onOpenExpenseAdjustment(je.id)
                                      : onOpenExpense()
                                  }
                                  className="px-2 py-0.8 text-[11px] font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 hover:bg-amber-100 dark:hover:bg-amber-900/60 rounded-md inline-flex items-center gap-1 border border-amber-200 dark:border-amber-800 transition-colors cursor-pointer"
                                  title={
                                    language === 'id'
                                      ? 'Sesuaikan / Koreksi Transaksi Beban Ini'
                                      : 'Adjust this expense entry'
                                  }
                                >
                                  <SlidersHorizontal className="w-3 h-3" />
                                  <span>{t.accounting.adjustBtn}</span>
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
        </div>
      )}

      {/* SUBTAB 1B: KRONOLOGI EVENT 3 BULAN (SIAP SALIN KE EXCEL) */}
      {activeSubTab === 'events' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-3 transition-colors">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <CalendarRange className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <span>
                    {language === 'id'
                      ? 'Kronologi Event Transaksi (September – November 2026)'
                      : 'Chronological Transaction Events (September – November 2026)'}
                  </span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {language === 'id'
                    ? 'Disusun urut kronologis dari 01 September hingga 30 November 2026 dengan format tabel siap tempel (Paste) langsung ke Excel.'
                    : 'Ordered chronologically from 01 September to 30 November 2026, formatted for instant copy-paste into Excel.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyEventsToExcel}
                  className="px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg inline-flex items-center gap-1.5 shadow-xs cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{language === 'id' ? 'Salin ke Excel (TSV)' : 'Copy for Excel (TSV)'}</span>
                </button>
                <button
                  type="button"
                  disabled={isExportingWorkbook}
                  onClick={handleDownloadSeparatedWorkbook}
                  className="px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg inline-flex items-center gap-1.5 shadow-xs cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>
                    {isExportingWorkbook
                      ? language === 'id'
                        ? 'Menyiapkan...'
                        : 'Exporting...'
                      : language === 'id'
                      ? 'Unduh Workbook (.xlsx)'
                      : 'Download Workbook (.xlsx)'}
                  </span>
                </button>
              </div>
            </div>

            {/* Filters Row */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    { key: 'ALL', label: language === 'id' ? 'Semua Bulan (3 Bln)' : 'All Months' },
                    { key: '2026-09', label: 'September 2026' },
                    { key: '2026-10', label: 'Oktober 2026' },
                    { key: '2026-11', label: 'November 2026' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => setEventMonthFilter(m.key)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      eventMonthFilter === m.key
                        ? 'bg-[#0B1324] text-white border-[#0B1324] dark:bg-white dark:text-slate-900 dark:border-white'
                        : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}

                <select
                  value={eventCategoryFilter}
                  onChange={(e) => setEventCategoryFilter(e.target.value as 'ALL' | JournalCategory)}
                  className="text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 font-semibold text-slate-800 dark:text-slate-200 focus:outline-blue-500"
                >
                  <option value="ALL">
                    {language === 'id' ? 'Semua Kategori Jurnal' : 'All Journal Categories'}
                  </option>
                  {JOURNAL_CATEGORY_META.map((cat) => (
                    <option key={cat.key} value={cat.key}>
                      {language === 'id' ? cat.label : cat.labelEn}
                    </option>
                  ))}
                </select>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
                  <input
                    type="text"
                    value={eventSearch}
                    onChange={(e) => setEventSearch(e.target.value)}
                    placeholder={language === 'id' ? 'Cari event / no. bukti...' : 'Search event / ref...'}
                    className="pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white w-52 focus:outline-blue-500"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={includeAuditColumns}
                  onChange={(e) => setIncludeAuditColumns(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span>
                  {language === 'id'
                    ? 'Sertakan No. Bukti, Kategori & Nominal'
                    : 'Include Ref No., Category & Amount'}
                </span>
              </label>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden transition-colors">
            <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>
                {language === 'id' ? 'Total Baris Siap Salin:' : 'Rows Ready to Copy:'}{' '}
                <strong className="font-mono tabular-nums text-slate-900 dark:text-white">
                  {filteredChronologicalEvents.length}
                </strong>{' '}
                event
              </span>
              <span>
                {includeAuditColumns
                  ? '6 Kolom (No. · Tanggal · Event/Kejadian · No. Bukti · Kategori · Nominal)'
                  : '3 Kolom Standar (No. · Tanggal · Event/Kejadian)'}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-[#3B6FD8] text-white font-semibold border-b border-blue-700 text-[12px]">
                    <th className="py-2.5 px-4 text-center w-16">No.</th>
                    <th className="py-2.5 px-4 w-44">Tanggal</th>
                    <th className="py-2.5 px-4">Event/Kejadian</th>
                    {includeAuditColumns && (
                      <>
                        <th className="py-2.5 px-4 w-32">No. Bukti</th>
                        <th className="py-2.5 px-4 w-40">Kategori Jurnal</th>
                        <th className="py-2.5 px-4 text-right w-36">Nominal (Rp)</th>
                      </>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800 text-slate-800 dark:text-slate-200">
                  {filteredChronologicalEvents.length === 0 ? (
                    <tr>
                      <td
                        colSpan={includeAuditColumns ? 6 : 3}
                        className="py-8 text-center text-slate-400 dark:text-slate-500"
                      >
                        {language === 'id'
                          ? 'Tidak ada event transaksi yang cocok dengan filter ini.'
                          : 'No matching chronological events.'}
                      </td>
                    </tr>
                  ) : (
                    filteredChronologicalEvents.map((ev, idx) => (
                      <tr
                        key={ev.id}
                        className={
                          idx % 2 === 0
                            ? 'bg-blue-50/60 dark:bg-slate-800/40 hover:bg-blue-50 dark:hover:bg-slate-800/70 transition-colors'
                            : 'bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors'
                        }
                      >
                        <td className="py-2 px-4 text-center font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                          {idx + 1}.
                        </td>
                        <td className="py-2 px-4 whitespace-nowrap font-medium text-slate-800 dark:text-slate-200">
                          {ev.formattedDateIndo}
                        </td>
                        <td className="py-2 px-4 text-slate-900 dark:text-slate-100">
                          {ev.eventDescription}
                        </td>
                        {includeAuditColumns && (
                          <>
                            <td className="py-2 px-4 font-mono font-semibold text-blue-700 dark:text-blue-400 whitespace-nowrap">
                              {ev.refNo}
                            </td>
                            <td className="py-2 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                              {ev.categoryLabel}
                            </td>
                            <td className="py-2 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                              {formatCurrency(ev.amount)}
                            </td>
                          </>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 2: BUKU BESAR (GENERAL LEDGER) */}
      {activeSubTab === 'ledger' && (
        <div className="space-y-4">
          {/* Account Summary Strip */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-colors">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono px-2 py-0.5 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-bold rounded">
                  {ledgerData.account?.code}
                </span>
                <span className="text-xs px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-medium rounded">
                  {language === 'id' ? 'Tipe' : 'Type'}: {ledgerData.account?.type}
                </span>
                <span className="text-xs px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-medium rounded">
                  {t.accounting.coaNormal}: {ledgerData.account?.normal}
                </span>
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white mt-1.5">
                {ledgerData.account?.name}
              </h3>
            </div>
            <div className="text-left sm:text-right">
              <span className="text-xs text-slate-500 dark:text-slate-400 block font-medium">
                {t.accounting.ledgerEndingBalance}
              </span>
              <span className="text-xl font-mono font-bold text-slate-900 dark:text-white">
                {formatCurrency(ledgerData.finalBalance)}
              </span>
            </div>
          </div>

          {/* Ledger Table */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden transition-colors">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-700 text-[11px] uppercase tracking-wider">
                    <th className="py-2.5 px-4 w-28">{t.accounting.journalDate}</th>
                    <th className="py-2.5 px-4 w-32">{t.accounting.journalRef}</th>
                    <th className="py-2.5 px-4">{t.accounting.journalDesc}</th>
                    <th className="py-2.5 px-4 text-right w-32">{t.accounting.journalDebit}</th>
                    <th className="py-2.5 px-4 text-right w-32">{t.accounting.journalCredit}</th>
                    <th className="py-2.5 px-4 text-right w-36">
                      {language === 'id' ? 'Saldo Berjalan' : 'Running Balance'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                  {ledgerData.entries.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-400 dark:text-slate-500">
                        {language === 'id'
                          ? 'Belum ada mutasi jurnal untuk akun ini.'
                          : 'No journal mutations recorded for this account.'}
                      </td>
                    </tr>
                  ) : (
                    ledgerData.entries.map((entry, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50">
                        <td className="py-2.5 px-4 font-mono text-slate-600 dark:text-slate-400">
                          {formatDate(entry.date)}
                        </td>
                        <td className="py-2.5 px-4 font-mono font-medium text-blue-600 dark:text-blue-400">
                          {entry.refNo}
                        </td>
                        <td className="py-2.5 px-4">{entry.memo}</td>
                        <td className="py-2.5 px-4 text-right font-mono">
                          {entry.debit > 0 ? formatCurrency(entry.debit) : '-'}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono">
                          {entry.credit > 0 ? formatCurrency(entry.credit) : '-'}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono font-bold text-slate-900 dark:text-white">
                          {formatCurrency(entry.runningBalance)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 3: BAGAN AKUN STANDAR (CHART OF ACCOUNTS) */}
      {activeSubTab === 'coa' &&
        (canViewCOA ? (
          <ChartOfAccountsView
            data={data}
            accountBalances={accountBalances}
            onNavigateToLedger={(accountCode) => {
              setSelectedLedgerCode(accountCode);
              setActiveSubTab('ledger');
            }}
            onRefreshData={() => onRefreshData?.()}
          />
        ) : (
          <AccessRestrictedView
            featureTitle={language === 'id' ? 'Bagan Akun (Chart of Accounts)' : 'Chart of Accounts'}
            description={
              language === 'id'
                ? 'Daftar Bagan Akun (COA), penambahan akun baru, serta pengelolaan kategori akun dikelola oleh Pemilik Usaha.'
                : 'Chart of Accounts and category management is restricted to the Store Owner.'
            }
            toggleHint={
              language === 'id'
                ? 'Pemilik dapat membuka akses lihat Bagan Akun (Read-Only) melalui menu Pengguna & Hak Akses.'
                : 'Owner can enable read-only COA access via User & Access settings.'
            }
          />
        ))}

      {/* SUBTAB 4: KELOLA BEBAN & ADJUSTMENT */}
      {activeSubTab === 'expenses' && (
        <div className="space-y-4">
          {/* Summary KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {language === 'id' ? 'Total Beban Operasional' : 'Total Operating Expenses'}
                </span>
                <div className="p-2 bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 rounded-xl">
                  <Receipt className="w-4 h-4" />
                </div>
              </div>
              <div className="text-xl font-bold font-mono text-rose-600 dark:text-rose-400 mt-2">
                {formatCurrency(totalExpensesAmount)}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                {language === 'id'
                  ? 'Beban mengurangi laba kotor toko pada Laporan Laba Rugi SAK EMKM.'
                  : 'Reduces operating gross profit on SAK EMKM income statement.'}
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {language === 'id' ? 'Jumlah Transaksi Beban' : 'Total Expense Entries'}
                </span>
                <div className="p-2 bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 rounded-xl">
                  <SlidersHorizontal className="w-4 h-4" />
                </div>
              </div>
              <div className="text-xl font-bold font-mono text-slate-900 dark:text-white mt-2">
                {expenseRecords.length}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                {language === 'id'
                  ? `${expenseRecords.filter((e) => e.isAdjusted).length} transaksi telah melalui penyesuaian (koreksi).`
                  : `${expenseRecords.filter((e) => e.isAdjusted).length} transactions have undergone adjustments.`}
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {language === 'id' ? 'Fitur Adjustment Beban' : 'Expense Adjustment Status'}
                </span>
                <div className="p-2 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 rounded-xl">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
              </div>
              <div className="text-sm font-bold text-emerald-600 dark:text-emerald-400 mt-2">
                {language === 'id' ? 'Aktif & Terintegrasi' : 'Active & Synchronized'}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                {language === 'id'
                  ? 'Koreksi nominal atau akun beban otomatis memperbarui kas & jurnal seimbang.'
                  : 'Direct adjustments sync cash, bank balances, and double-entry journals.'}
              </p>
            </div>
          </div>

          {/* Expenses List & Actions Table */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden transition-colors">
            <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {t.accounting.expenseListTitle}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {t.accounting.expenseListDesc}
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-700 text-[11px] uppercase tracking-wider">
                    <th className="py-3 px-4 w-28">{t.accounting.colExpenseDate}</th>
                    <th className="py-3 px-4 w-32">{t.accounting.colExpenseRef}</th>
                    <th className="py-3 px-4">{t.accounting.colExpenseAccount}</th>
                    <th className="py-3 px-4 w-28">{t.accounting.colExpenseSource}</th>
                    <th className="py-3 px-4 text-right w-36">{t.accounting.colExpenseAmount}</th>
                    <th className="py-3 px-4">{t.accounting.colExpenseMemo}</th>
                    <th className="py-3 px-4 text-center w-28">{t.accounting.colExpenseStatus}</th>
                    <th className="py-3 px-4 text-center w-36">{t.accounting.journalAction}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                  {filteredExpenses.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-slate-400 dark:text-slate-500">
                        {t.accounting.emptyExpenses}
                      </td>
                    </tr>
                  ) : (
                    filteredExpenses.map((expense) => (
                      <tr
                        key={expense.id}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors"
                      >
                        <td className="py-3 px-4 font-mono text-slate-600 dark:text-slate-400">
                          {formatDate(expense.date)}
                        </td>
                        <td className="py-3 px-4 font-mono font-semibold text-blue-600 dark:text-blue-400">
                          {expense.refNo}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-900 dark:text-white">
                            {expense.expenseAccountName}
                          </div>
                          <div className="text-[11px] font-mono text-slate-400 dark:text-slate-500">
                            {expense.expenseAccountCode}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex flex-col items-start gap-0.5">
                            <span
                              className={`px-2 py-0.5 rounded text-[11px] font-semibold border ${
                                expense.paymentSource === 'NON_CASH'
                                  ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800/70'
                                  : expense.paymentSource === 'CREDIT'
                                  ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800/70'
                                  : expense.paymentSource === 'PETTY_CASH'
                                  ? 'bg-cyan-50 dark:bg-cyan-950/60 text-cyan-700 dark:text-cyan-300 border-cyan-200 dark:border-cyan-800/70'
                                  : expense.paymentSource === 'BANK'
                                  ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800/70'
                                  : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/70'
                              }`}
                            >
                              {expense.paymentAccountName ||
                                (expense.paymentSource === 'CASH'
                                  ? t.pos.cash
                                  : expense.paymentSource === 'BANK'
                                  ? t.pos.bank
                                  : language === 'id'
                                  ? 'Utang Akrual'
                                  : 'Accrual')}
                            </span>
                            <span className="text-[10px] font-mono text-slate-400 dark:text-slate-500 pl-0.5">
                              Cr: {expense.paymentAccountCode}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-rose-600 dark:text-rose-400">
                          {formatCurrency(expense.amount)}
                        </td>
                        <td className="py-3 px-4 text-slate-600 dark:text-slate-400 text-xs">
                          <div>{expense.memo}</div>
                          <div className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                            {language === 'id' ? 'Penginput:' : 'Recorded by:'}{' '}
                            <span className="font-semibold text-slate-600 dark:text-slate-300">
                              {expense.createdByName || (language === 'id' ? 'Pemilik Usaha' : 'Store Owner')}
                            </span>{' '}
                            ·{' '}
                            <span>
                              {formatUserRoleLabel(expense.createdByRole, language)}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-center">
                          {expense.isAdjustmentEntry ? (
                            <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-blue-100 dark:bg-blue-950/80 text-blue-800 dark:text-blue-300 border border-blue-200 dark:border-blue-800 inline-flex items-center gap-1">
                              <Sparkles className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                              <span>AJP SAK EMKM</span>
                            </span>
                          ) : expense.isAdjusted ? (
                            <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 inline-flex items-center gap-1">
                              <Sparkles className="w-3 h-3" />
                              <span>{t.accounting.statusAdjusted}</span>
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                              {t.accounting.statusNormal}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-center">
                          {canManualAndVoid ? (
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                onClick={() => {
                                  if (onOpenExpenseAdjustment) {
                                    onOpenExpenseAdjustment(expense.id);
                                  } else {
                                    onOpenExpense();
                                  }
                                }}
                                className="px-2.5 py-1 text-xs font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 hover:bg-amber-100 dark:hover:bg-amber-900/60 rounded-lg inline-flex items-center gap-1 border border-amber-200 dark:border-amber-800 transition-colors cursor-pointer"
                                title={
                                  language === 'id'
                                    ? 'Koreksi / Sesuaikan Beban Ini'
                                    : 'Adjust this expense'
                                }
                              >
                                <SlidersHorizontal className="w-3 h-3" />
                                <span>{t.accounting.adjustBtn}</span>
                              </button>
                              <button
                                onClick={() => setVoidingExpense(expense)}
                                className="p-1 text-rose-500 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/60 rounded-lg transition-colors cursor-pointer"
                                title={
                                  language === 'id'
                                    ? 'Batalkan / Hapus Beban Ini'
                                    : 'Void / Delete this expense'
                                }
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                              <Lock className="w-3 h-3" />
                              <span>{language === 'id' ? 'Terkunci' : 'Locked'}</span>
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 0: INPUT SINGLE-ENTRY -> OUTPUT DOUBLE-ENTRY */}
      {activeSubTab === 'singleEntry' && (
        <SingleEntryWorkspace data={data} onRefreshData={onRefreshData} />
      )}

      {/* SUBTAB 5: EXTRACT KE EXCEL (BUKU BESAR & MUTASI PERSEDIAAN/HPP) */}
      {activeSubTab === 'extract' &&
        (canExtract ? (
          <ExtractExcelWorkspace
            data={data}
            contextTitle={
              language === 'id'
                ? 'Panel Akuntansi & Jurnal Umum'
                : 'Accounting & General Journal Panel'
            }
          />
        ) : (
          <AccessRestrictedView
            featureTitle="Extract ke Excel (.xlsx / .csv)"
            description={
              language === 'id'
                ? 'Ekspor Buku Besar penuh dan Mutasi Persediaan/HPP ke Excel hanya dapat diakses oleh Pemilik atau Karyawan yang diberi izin.'
                : 'Full Ledger and Inventory Excel export is restricted to the Owner or authorized Staff.'
            }
            toggleHint={
              language === 'id'
                ? 'Pemilik dapat mengaktifkan izin Extract Excel untuk Karyawan melalui menu Pengguna & Hak Akses.'
                : 'Owner can enable Excel export for Staff in User & Access settings.'
            }
          />
        ))}

      {/* Confirmation Dialog for Voiding Expense */}
      <ConfirmDialog
        isOpen={Boolean(voidingExpense)}
        title={t.modals.voidConfirmTitle}
        message={
          voidingExpense
            ? t.modals.voidConfirmMsg
                .replace('{refNo}', voidingExpense.refNo)
                .replace('{amount}', formatCurrency(voidingExpense.amount))
            : ''
        }
        confirmLabel={language === 'id' ? 'Ya, Batalkan Beban' : 'Yes, Void Expense'}
        cancelLabel={t.modals.cancel}
        variant="danger"
        onConfirm={handleConfirmVoid}
        onCancel={() => setVoidingExpense(null)}
      />
      {/* Manual General Journal Modal */}
      <ManualJournalModal
        isOpen={isManualJournalOpen}
        data={data}
        onClose={() => setIsManualJournalOpen(false)}
        onSuccess={() => onRefreshData?.()}
      />
    </div>
  );
};
