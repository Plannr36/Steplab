import React from 'react';
import {
  FileText,
  Printer,
  Download,
  CheckCircle2,
  AlertTriangle,
  Landmark,
  FileSpreadsheet,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Percent,
  Lock,
  UserCheck,
  ScrollText,
  Pencil,
  RotateCcw,
  Plus,
  Trash2,
  Save,
  X,
} from 'lucide-react';
import { CalkNoteSection, ERPData, FinancialStatements } from '../types/erp';
import { erpService, formatDate, formatUserRoleLabel } from '../services/erpStore';
import { downloadFinancialStatementsExcel } from '../utils/excelExporter';
import { useApp } from '../context/AppContext';
import { ExtractExcelWorkspace } from './ExtractExcelWorkspace';
import { EmkmBusinessProcessReportView } from './EmkmBusinessProcessReportView';
import { AccessRestrictedView } from './AccessRestrictedView';

interface ReportsViewProps {
  data?: ERPData;
  finStatements: FinancialStatements;
  onOpenCapital?: () => void;
  onRefreshData?: () => void;
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  data,
  finStatements,
  onOpenCapital,
  onRefreshData,
}) => {
  const { t, formatCurrency, language, hasPermission, currentUser } = useApp();
  const canExportExcel = hasPermission('EXPORT_EXCEL');
  const canManageCapital = hasPermission('MANAGE_CAPITAL_EQUITY');
  const canEditCalk =
    currentUser?.role === 'OWNER' ||
    currentUser?.role === 'TREASURER' ||
    hasPermission('MANAGE_MANUAL_JOURNAL_VOID');

  const [reportMode, setReportMode] = React.useState<'STATEMENTS' | 'EMKM_DOCUMENT' | 'EXCEL_EXTRACT'>('STATEMENTS');
  const [showDiscountGuide, setShowDiscountGuide] = React.useState<boolean>(false);
  const [isExportingStatements, setIsExportingStatements] = React.useState<boolean>(false);
  const [exportFeedback, setExportFeedback] = React.useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const [editingNoteKey, setEditingNoteKey] = React.useState<string | null>(null);
  const [draftTitle, setDraftTitle] = React.useState<string>('');
  const [draftNarrative, setDraftNarrative] = React.useState<string>('');
  const [showAddCustomNote, setShowAddCustomNote] = React.useState<boolean>(false);
  const [newCustomTitle, setNewCustomTitle] = React.useState<string>('');
  const [newCustomContent, setNewCustomContent] = React.useState<string>('');
  const [confirmDeleteCustomId, setConfirmDeleteCustomId] = React.useState<string | null>(null);
  const [calkFeedback, setCalkFeedback] = React.useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const resolvedData = data || erpService.getData();
  const { incomeStatement, equityStatement, balanceSheet } = finStatements;
  const discountReport = React.useMemo(
    () => erpService.getDiscountSummaryReport(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [resolvedData.journalEntries, resolvedData.salesOrders, resolvedData.receivables, resolvedData.payables, resolvedData.purchaseOrders]
  );

  const calkDataset = React.useMemo(
    () => erpService.buildFinancialStatementsCalkDataset(language),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      language,
      resolvedData.journalEntries,
      resolvedData.chartOfAccounts,
      resolvedData.receivables,
      resolvedData.payables,
      resolvedData.fixedAssets,
      resolvedData.prepaidInsurances,
      resolvedData.products,
      resolvedData.inventoryBatches,
      resolvedData.calkSectionOverrides,
      resolvedData.calkCustomNotes,
      resolvedData.pettyCashConfig,
    ]
  );

  const emkmReportDataset = React.useMemo(
    () => erpService.buildEmkmBusinessProcessReportDataset(language),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      language,
      resolvedData.journalEntries,
      resolvedData.chartOfAccounts,
      resolvedData.products,
      resolvedData.services,
      resolvedData.vendors,
      resolvedData.customers,
      resolvedData.purchaseOrders,
      resolvedData.purchaseReturns,
      resolvedData.salesOrders,
      resolvedData.salesReturns,
      resolvedData.receivables,
      resolvedData.payables,
      resolvedData.fixedAssets,
      resolvedData.prepaidInsurances,
      resolvedData.users,
      resolvedData.calkSectionOverrides,
      resolvedData.calkCustomNotes,
      resolvedData.pettyCashConfig,
    ]
  );

  const auditTrailSummary = React.useMemo(() => {
    const entries = resolvedData.journalEntries || [];
    let ownerCount = 0;
    let staffCount = 0;
    for (const je of entries) {
      if (je.createdByRole === 'STAFF') staffCount += 1;
      else ownerCount += 1;
    }
    const recentEntries = [...entries].reverse().slice(0, 10);
    return { total: entries.length, ownerCount, staffCount, recentEntries };
  }, [resolvedData.journalEntries]);

  const hasActivity = (a: { balance: number; debit: number; credit: number }) =>
    a.balance !== 0 || a.debit !== 0 || a.credit !== 0;

  const activeRevenueAccounts = incomeStatement.revenueAccounts.filter(hasActivity);
  const activeCogsAccounts = incomeStatement.cogsAccounts.filter(hasActivity);
  const activeExpenseAccounts = incomeStatement.expenseAccounts.filter(hasActivity);
  const activeCurrentAssets = balanceSheet.assetAccounts.filter(
    (a) => a.code.startsWith('1-1') && hasActivity(a)
  );
  const activeNonCurrentAssets = balanceSheet.assetAccounts.filter(
    (a) => a.code.startsWith('1-2') && hasActivity(a)
  );
  const activeLiabilityAccounts = balanceSheet.liabilityAccounts.filter(hasActivity);
  const totalCurrentAssets = activeCurrentAssets.reduce((sum, a) => sum + a.balance, 0);
  const totalNonCurrentAssets = activeNonCurrentAssets.reduce((sum, a) => sum + a.balance, 0);

  const handlePrint = () => {
    window.print();
  };

  const handleExportStatementsExcel = async () => {
    if (!canExportExcel) {
      setExportFeedback({
        type: 'error',
        text:
          language === 'id'
            ? 'Izin Extract Excel belum aktif untuk akun ini. Hubungi Pemilik untuk mengaktifkan izin Extract Excel.'
            : 'Excel export permission is not enabled for this account.',
      });
      return;
    }
    try {
      setIsExportingStatements(true);
      setExportFeedback(null);
      const res = await downloadFinancialStatementsExcel(calkDataset, language);
      setExportFeedback({
        type: 'success',
        text:
          language === 'id'
            ? `Laporan Keuangan & CALK "${res.filename}" berhasil diekspor (${res.sheetCount} sheet terpisah: Laba Rugi, Perubahan Ekuitas, Posisi Keuangan, dan ${res.noteCount} Catatan CALK).`
            : `Financial Statements & CALK "${res.filename}" exported (${res.sheetCount} sheets, ${res.noteCount} notes).`,
      });
    } catch (err) {
      setExportFeedback({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : language === 'id'
            ? 'Gagal mengekspor Laporan Keuangan & CALK ke Excel.'
            : 'Failed to export Financial Statements & CALK to Excel.',
      });
    } finally {
      setIsExportingStatements(false);
    }
  };

  const handleStartEditNote = (note: CalkNoteSection) => {
    setEditingNoteKey(note.key);
    setDraftTitle(note.title);
    setDraftNarrative(note.effectiveNarrative);
    setCalkFeedback(null);
  };

  const handleCancelEditNote = () => {
    setEditingNoteKey(null);
    setDraftTitle('');
    setDraftNarrative('');
  };

  const handleSaveEditNote = (note: CalkNoteSection) => {
    try {
      if (note.isCustom && note.customNoteId) {
        erpService.updateCalkCustomNote(note.customNoteId, draftTitle, draftNarrative);
      } else {
        erpService.saveCalkNarrativeOverride(note.key, draftNarrative);
      }
      setEditingNoteKey(null);
      setCalkFeedback({
        type: 'success',
        text:
          language === 'id'
            ? `Catatan ${note.noteNumber} berhasil disimpan ke pembukuan.`
            : `Note ${note.noteNumber} saved.`,
      });
      onRefreshData?.();
    } catch (err) {
      setCalkFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal menyimpan catatan CALK.',
      });
    }
  };

  const handleResetStandardNote = (note: CalkNoteSection) => {
    try {
      erpService.resetCalkNarrativeOverride(note.key);
      if (editingNoteKey === note.key) {
        setEditingNoteKey(null);
      }
      setCalkFeedback({
        type: 'success',
        text:
          language === 'id'
            ? `Narasi Catatan ${note.noteNumber} dikembalikan ke narasi otomatis SAK EMKM.`
            : `Note ${note.noteNumber} reset to default SAK EMKM narrative.`,
      });
      onRefreshData?.();
    } catch (err) {
      setCalkFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal mereset narasi CALK.',
      });
    }
  };

  const handleCreateCustomNote = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      erpService.addCalkCustomNote(newCustomTitle, newCustomContent);
      setNewCustomTitle('');
      setNewCustomContent('');
      setShowAddCustomNote(false);
      setCalkFeedback({
        type: 'success',
        text:
          language === 'id'
            ? 'Catatan kustom manajemen berhasil ditambahkan ke CALK.'
            : 'Custom management note added to CALK.',
      });
      onRefreshData?.();
    } catch (err) {
      setCalkFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal menambah catatan CALK.',
      });
    }
  };

  const handleDeleteCustomNote = (customNoteId: string) => {
    try {
      erpService.deleteCalkCustomNote(customNoteId);
      setConfirmDeleteCustomId(null);
      if (editingNoteKey === `CUSTOM_${customNoteId}`) {
        setEditingNoteKey(null);
      }
      setCalkFeedback({
        type: 'success',
        text:
          language === 'id'
            ? 'Catatan kustom CALK berhasil dihapus.'
            : 'Custom CALK note deleted.',
      });
      onRefreshData?.();
    } catch (err) {
      setCalkFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal menghapus catatan CALK.',
      });
    }
  };

  const handleExportCSV = () => {
    const csvEscape = (v: string | number) => {
      const s = String(v);
      if (s.includes(',') || s.includes('"') || s.includes('\n')) {
        return `"${s.replace(/"/g, '""')}"`;
      }
      return s;
    };

    const rows: (string | number)[][] = [
      [language === 'id' ? 'LAPORAN LABA RUGI SAK EMKM' : 'SAK EMKM INCOME STATEMENT'],
      [language === 'id' ? 'Pos Akun' : 'Account Item', language === 'id' ? 'Nominal (Rp)' : 'Amount (IDR)'],
      [t.reports.revenueSection, incomeStatement.totalRevenue],
      [t.reports.cogsSection, incomeStatement.totalCOGS],
      [t.reports.grossProfitSection, incomeStatement.grossProfit],
      [t.reports.operatingExpensesSection, incomeStatement.totalExpenses],
      [t.reports.netIncomeSection, incomeStatement.netIncome],
      [],
      [language === 'id' ? 'LAPORAN PERUBAHAN EKUITAS SAK EMKM' : 'STATEMENT OF CHANGES IN EQUITY'],
      [language === 'id' ? 'Modal Disetor Awal' : 'Beginning Capital', equityStatement.initialCapital],
      [language === 'id' ? 'Penambahan Modal Disetor' : 'Additional Capital', equityStatement.additionalCapital || 0],
      [language === 'id' ? 'Laba Ditahan Awal' : 'Beginning Retained Earnings', equityStatement.initialRetained],
      [language === 'id' ? 'Laba Bersih Periode Berjalan' : 'Net Income', equityStatement.netIncome],
      [language === 'id' ? 'Prive Pemilik' : 'Drawings', equityStatement.prive],
      [language === 'id' ? 'Total Ekuitas Akhir' : 'Ending Equity', equityStatement.totalEquity],
      [],
      [language === 'id' ? 'LAPORAN POSISI KEUANGAN (NERACA) SAK EMKM' : 'BALANCE SHEET (STATEMENT OF FINANCIAL POSITION)'],
      [t.reports.totalAssets, balanceSheet.totalAssets],
      [t.reports.totalLiabilities, balanceSheet.totalLiabilities],
      [t.reports.totalEquity, balanceSheet.equity],
      [t.reports.totalLiabilitiesEquity, balanceSheet.totalLiabAndEquity],
      [t.reports.balanceStatus, balanceSheet.isBalanced ? 'SEIMBANG' : 'SELISIH'],
      [],
      [language === 'id' ? 'CATATAN ATAS LAPORAN KEUANGAN (CALK) — SAK EMKM' : 'NOTES TO FINANCIAL STATEMENTS (CALK) — SAK EMKM'],
    ];

    for (const note of calkDataset.notes) {
      rows.push([`${language === 'id' ? 'Catatan' : 'Note'} ${note.noteNumber}. ${note.title}`]);
      rows.push([note.effectiveNarrative]);
      for (const tbl of note.tables) {
        rows.push([tbl.title]);
        rows.push(tbl.headers);
        for (const r of tbl.rows) {
          rows.push(r);
        }
        if (tbl.totalRow) {
          rows.push(tbl.totalRow);
        }
      }
      rows.push([]);
    }

    rows.push(
      [language === 'id' ? 'JEJAK PENGINPUT TRANSAKSI (PEMILIK VS KARYAWAN)' : 'TRANSACTION CREATOR AUDIT TRAIL'],
      [
        language === 'id' ? 'Tanggal' : 'Date',
        language === 'id' ? 'No. Ref' : 'Ref No.',
        language === 'id' ? 'Memo / Keterangan' : 'Memo / Description',
        language === 'id' ? 'Nominal (Rp)' : 'Amount (IDR)',
        language === 'id' ? 'Penginput' : 'Creator',
        language === 'id' ? 'Peran' : 'Role',
      ],
      ...auditTrailSummary.recentEntries.map((je) => {
        const nominal = je.lines.reduce((s, l) => s + (l.debit || 0), 0);
        const roleLabel = formatUserRoleLabel(je.createdByRole, language);
        return [
          formatDate(je.date),
          je.refNo,
          je.memo || '-',
          nominal,
          je.createdByName || 'Pemilik Usaha',
          roleLabel,
        ];
      })
    );

    const csvContent = '\uFEFF' + rows.map((row) => row.map(csvEscape).join(',')).join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Laporan_Keuangan_CALK_SAK_EMKM_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Title & Action Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-neutral-200 dark:border-neutral-800 no-print">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-black uppercase text-neutral-900 dark:text-white tracking-tight flex items-center gap-2">
            <FileText className="w-5 h-5 text-[#ED1C24]" />
            <span>{t.reports.title}</span>
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
            {t.reports.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-[#111827] border border-transparent dark:border-[#334155] rounded-lg">
            <button
              type="button"
              onClick={() => setReportMode('STATEMENTS')}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                reportMode === 'STATEMENTS'
                  ? 'bg-white dark:bg-[#0F172A] text-slate-900 dark:text-[#F1F5F9] shadow-xs'
                  : 'text-slate-600 dark:text-[#E2E8F0] hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {language === 'id' ? 'Laporan SAK EMKM & CALK' : 'SAK EMKM & CALK'}
            </button>
            <button
              type="button"
              onClick={() => setReportMode('EMKM_DOCUMENT')}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors inline-flex items-center gap-1 whitespace-nowrap cursor-pointer ${
                reportMode === 'EMKM_DOCUMENT'
                  ? 'bg-[#1E3A8A] text-white shadow-xs'
                  : 'text-[#1E3A8A] dark:text-[#93C5FD] hover:text-blue-950 dark:hover:text-white'
              }`}
            >
              <ScrollText className="w-3.5 h-3.5" />
              <span>
                {language === 'id' ? 'Dokumen Proses Bisnis EMKM' : 'EMKM Business Process Doc'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setReportMode('EXCEL_EXTRACT')}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors inline-flex items-center gap-1 whitespace-nowrap cursor-pointer ${
                reportMode === 'EXCEL_EXTRACT'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-emerald-700 dark:text-[#34D399] hover:text-emerald-900 dark:hover:text-emerald-200'
              }`}
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>{language === 'id' ? 'Workspace Extract Excel' : 'Extract Excel Workspace'}</span>
              {!canExportExcel && <Lock className="w-3 h-3 text-slate-400" />}
            </button>
          </div>

          {reportMode === 'STATEMENTS' && (
            <>
              <button
                type="button"
                onClick={handleExportStatementsExcel}
                disabled={isExportingStatements}
                className="px-3 py-1.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg inline-flex items-center gap-1.5 transition shadow-xs cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>
                  {isExportingStatements
                    ? language === 'id'
                      ? 'Menyiapkan Excel...'
                      : 'Exporting...'
                    : language === 'id'
                    ? 'Ekspor Excel (.xlsx)'
                    : 'Export Excel (.xlsx)'}
                </span>
                {!canExportExcel && <Lock className="w-3 h-3 text-emerald-100" />}
              </button>
              <button
                type="button"
                onClick={handleExportCSV}
                className="px-3 py-1.5 text-xs font-semibold bg-white dark:bg-[#111827] text-slate-700 dark:text-[#E2E8F0] border border-slate-200 dark:border-[#334155] rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 transition shadow-xs cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-slate-500 dark:text-[#E2E8F0]" />
                <span>{language === 'id' ? 'Unduh CSV' : 'Export CSV'}</span>
              </button>
              <button
                type="button"
                onClick={handlePrint}
                className="px-3.5 py-1.5 text-xs font-bold bg-[#ED1C24] hover:bg-[#C81018] text-white rounded-lg inline-flex items-center gap-1.5 transition shadow-xs cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{t.reports.printBtn}</span>
              </button>
            </>
          )}
        </div>
      </div>

      {reportMode === 'STATEMENTS' && exportFeedback && (
        <div
          className={`p-3 rounded-xl border text-xs font-semibold flex items-center justify-between gap-3 no-print ${
            exportFeedback.type === 'success'
              ? 'bg-emerald-50 dark:bg-[#0F172A] border-emerald-200 dark:border-[#334155] text-emerald-800 dark:text-[#34D399]'
              : 'bg-rose-50 dark:bg-[#0F172A] border-rose-200 dark:border-[#334155] text-rose-800 dark:text-[#F87171]'
          }`}
        >
          <div className="flex items-center gap-2">
            {exportFeedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-[#34D399]" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600 dark:text-[#F87171]" />
            )}
            <span>{exportFeedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setExportFeedback(null)}
            className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
            aria-label="Tutup notifikasi"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {reportMode === 'EXCEL_EXTRACT' ? (
        canExportExcel ? (
          <ExtractExcelWorkspace
            data={resolvedData}
            contextTitle={language === 'id' ? 'Panel Laporan Keuangan' : 'Financial Reports Panel'}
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
        )
      ) : reportMode === 'EMKM_DOCUMENT' ? (
        <EmkmBusinessProcessReportView
          dataset={emkmReportDataset}
          language={language}
          formatCurrency={formatCurrency}
        />
      ) : (
      <div className="bg-white dark:bg-[#0F172A] rounded-2xl p-6 sm:p-8 border border-slate-200/90 dark:border-[#334155] shadow-sm space-y-8 transition-colors">
        {/* Document Header for Print / Official Display */}
        <div className="text-center pb-6 border-b border-slate-200 dark:border-[#334155]">
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-[#F1F5F9] tracking-tight">
            {t.brand.name.toUpperCase()}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-[#E2E8F0] font-semibold mt-1">
            {language === 'id'
              ? 'LAPORAN KEUANGAN ENTITAS MIKRO, KECIL, DAN MENENGAH (SAK EMKM)'
              : 'FINANCIAL STATEMENTS FOR MICRO, SMALL AND MEDIUM ENTITIES (SAK EMKM)'}
          </p>
          <p className="text-xs text-slate-500 dark:text-[#CBD5E1] font-mono mt-1">
            {t.reports.period} &bull; SAK EMKM IAI &bull; {language === 'id' ? 'Metode Persediaan Perpetual FIFO' : 'Perpetual FIFO Valuation'}
          </p>
        </div>

        {/* 3 Columns/Sections of Financial Statements */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* LAPORAN 1: LABA RUGI */}
          <div className="rounded-xl border border-slate-200 dark:border-[#334155] p-5 sm:p-6 bg-slate-50/40 dark:bg-[#111827] flex flex-col justify-between space-y-5">
            <div>
              <div className="flex items-center justify-between gap-4 pb-2.5 border-b border-slate-300 dark:border-[#334155]">
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-[#F1F5F9]">
                  1. {t.reports.tabIncome}
                </h3>
                <span className="text-[10px] text-slate-500 dark:text-[#CBD5E1] font-mono whitespace-nowrap shrink-0">
                  SAK EMKM Par 5
                </span>
              </div>

              {/* Pendapatan Usaha */}
              <div className="mt-4 space-y-2 text-xs">
                <div className="font-bold text-slate-700 dark:text-[#F1F5F9] text-[11px] uppercase tracking-wide">
                  {t.reports.revenueSection}
                </div>
                {activeRevenueAccounts.map((a) => (
                  <div
                    key={a.code}
                    className="flex items-start justify-between gap-4 pl-2 text-slate-700 dark:text-[#E2E8F0]"
                  >
                    <span className="min-w-0 flex-1 leading-relaxed break-words">{a.name}</span>
                    <span
                      className={`font-mono tabular-nums whitespace-nowrap shrink-0 text-right ${
                        a.balance < 0
                          ? 'text-rose-600 dark:text-[#F87171]'
                          : 'text-slate-900 dark:text-[#F1F5F9]'
                      }`}
                    >
                      {a.balance < 0 ? `(${formatCurrency(Math.abs(a.balance))})` : formatCurrency(a.balance)}
                    </span>
                  </div>
                ))}
                <div className="flex items-start justify-between gap-4 font-bold pt-2 border-t border-slate-200 dark:border-[#334155] text-slate-900 dark:text-[#F1F5F9]">
                  <span className="min-w-0 flex-1 leading-relaxed">
                    {language === 'id' ? 'Jumlah Pendapatan' : 'Total Revenue'}
                  </span>
                  <span className="font-mono tabular-nums whitespace-nowrap shrink-0 text-right text-blue-700 dark:text-[#34D399]">
                    {formatCurrency(incomeStatement.totalRevenue)}
                  </span>
                </div>
              </div>

              {/* Beban Pokok Penjualan */}
              <div className="mt-5 space-y-2 text-xs">
                <div className="font-bold text-slate-700 dark:text-[#F1F5F9] text-[11px] uppercase tracking-wide">
                  {t.reports.cogsSection}
                </div>
                {activeCogsAccounts.map((a) => {
                  const isContraCogs = a.normal === 'CREDIT' && a.balance > 0;
                  return (
                    <div
                      key={a.code}
                      className="flex items-start justify-between gap-4 pl-2 text-slate-700 dark:text-[#E2E8F0]"
                    >
                      <span className="min-w-0 flex-1 leading-relaxed break-words">{a.name}</span>
                      <span
                        className={`font-mono tabular-nums whitespace-nowrap shrink-0 text-right ${
                          isContraCogs
                            ? 'text-emerald-700 dark:text-[#34D399] font-semibold'
                            : 'text-amber-800 dark:text-[#F87171]'
                        }`}
                      >
                        {isContraCogs ? `(${formatCurrency(a.balance)})` : formatCurrency(a.balance)}
                      </span>
                    </div>
                  );
                })}
                <div className="flex items-start justify-between gap-4 font-bold pt-2 border-t border-slate-200 dark:border-[#334155] text-slate-900 dark:text-[#F1F5F9]">
                  <span className="min-w-0 flex-1 leading-relaxed">
                    {language === 'id' ? 'Jumlah Beban Pokok Bersih' : 'Net COGS'}
                  </span>
                  <span className="font-mono tabular-nums whitespace-nowrap shrink-0 text-right text-amber-800 dark:text-[#F87171]">
                    ({formatCurrency(incomeStatement.totalCOGS)})
                  </span>
                </div>
              </div>

              {/* Laba Kotor */}
              <div className="mt-4 px-3 py-2.5 rounded-lg bg-slate-100/80 dark:bg-[#0F172A] border border-slate-200/80 dark:border-[#334155] flex items-center justify-between gap-4 font-extrabold text-xs text-slate-900 dark:text-[#F1F5F9]">
                <span className="min-w-0 flex-1 leading-relaxed">{t.reports.grossProfitSection}</span>
                <span
                  className={`font-mono tabular-nums whitespace-nowrap shrink-0 text-right ${
                    incomeStatement.grossProfit >= 0
                      ? 'text-emerald-700 dark:text-[#34D399]'
                      : 'text-rose-700 dark:text-[#F87171]'
                  }`}
                >
                  {formatCurrency(incomeStatement.grossProfit)}
                </span>
              </div>

              {/* Beban Operasional */}
              <div className="mt-5 space-y-2 text-xs">
                <div className="font-bold text-slate-700 dark:text-[#F1F5F9] text-[11px] uppercase tracking-wide">
                  {t.reports.operatingExpensesSection}
                </div>
                {activeExpenseAccounts.map((a) => (
                  <div
                    key={a.code}
                    className="flex items-start justify-between gap-4 pl-2 text-slate-700 dark:text-[#E2E8F0]"
                  >
                    <span className="min-w-0 flex-1 leading-relaxed break-words">{a.name}</span>
                    <span className="font-mono tabular-nums whitespace-nowrap shrink-0 text-right text-rose-700 dark:text-[#F87171]">
                      {formatCurrency(a.balance)}
                    </span>
                  </div>
                ))}
                <div className="flex items-start justify-between gap-4 font-bold pt-2 border-t border-slate-200 dark:border-[#334155] text-slate-900 dark:text-[#F1F5F9]">
                  <span className="min-w-0 flex-1 leading-relaxed">
                    {language === 'id' ? 'Jumlah Beban Usaha' : 'Total Expenses'}
                  </span>
                  <span className="font-mono tabular-nums whitespace-nowrap shrink-0 text-right text-rose-700 dark:text-[#F87171]">
                    ({formatCurrency(incomeStatement.totalExpenses)})
                  </span>
                </div>
              </div>
            </div>

            {/* Bottom Net Income Card */}
            <div className="pt-3.5 border-t-2 border-slate-900 dark:border-[#334155] flex items-center justify-between gap-4 text-xs font-black">
              <span className="uppercase text-slate-900 dark:text-[#F1F5F9] min-w-0 flex-1 leading-relaxed">
                {t.reports.netIncomeSection}
              </span>
              <span
                className={`font-mono tabular-nums text-sm whitespace-nowrap shrink-0 text-right ${
                  incomeStatement.netIncome >= 0
                    ? 'text-emerald-700 dark:text-[#34D399]'
                    : 'text-rose-700 dark:text-[#F87171]'
                }`}
              >
                {formatCurrency(incomeStatement.netIncome)}
              </span>
            </div>
          </div>

          {/* LAPORAN 2: PERUBAHAN EKUITAS */}
          <div className="rounded-xl border border-slate-200 dark:border-[#334155] p-5 sm:p-6 bg-slate-50/40 dark:bg-[#111827] flex flex-col justify-between space-y-5">
            <div>
              <div className="flex items-center justify-between gap-4 pb-2.5 border-b border-slate-300 dark:border-[#334155]">
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-[#F1F5F9]">
                  2. {language === 'id' ? 'Laporan Perubahan Ekuitas' : 'Statement of Changes in Equity'}
                </h3>
                <span className="text-[10px] text-slate-500 dark:text-[#CBD5E1] font-mono whitespace-nowrap shrink-0">
                  SAK EMKM Par 6
                </span>
              </div>

              <div className="mt-4 space-y-2.5 text-xs">
                <div className="flex items-start justify-between gap-4 text-slate-700 dark:text-[#E2E8F0]">
                  <span className="min-w-0 flex-1 leading-relaxed break-words">
                    {language === 'id' ? 'Modal Disetor Awal Usaha' : 'Initial Paid-in Capital'}
                  </span>
                  <span className="font-mono tabular-nums font-semibold whitespace-nowrap shrink-0 text-right text-slate-900 dark:text-[#F1F5F9]">
                    {formatCurrency(equityStatement.initialCapital)}
                  </span>
                </div>

                {Boolean(equityStatement.additionalCapital && equityStatement.additionalCapital > 0) && (
                  <>
                    <div className="flex items-start justify-between gap-4 text-emerald-700 dark:text-[#34D399] font-semibold pl-2">
                      <span className="min-w-0 flex-1 leading-relaxed break-words">
                        (+) {language === 'id' ? 'Penambahan Modal Disetor' : 'Additional Capital Contributed'}
                      </span>
                      <span className="font-mono tabular-nums whitespace-nowrap shrink-0 text-right">
                        {formatCurrency(equityStatement.additionalCapital!)}
                      </span>
                    </div>
                    <div className="flex items-start justify-between gap-4 text-slate-900 dark:text-[#F1F5F9] font-bold pt-1.5 border-t border-dashed border-slate-200 dark:border-[#334155]">
                      <span className="min-w-0 flex-1 leading-relaxed">
                        {language === 'id' ? 'Total Modal Disetor' : 'Total Paid-in Capital'}
                      </span>
                      <span className="font-mono tabular-nums whitespace-nowrap shrink-0 text-right">
                        {formatCurrency(
                          equityStatement.totalPaidInCapital ||
                            equityStatement.initialCapital + equityStatement.additionalCapital!
                        )}
                      </span>
                    </div>
                  </>
                )}

                <div className="flex items-start justify-between gap-4 text-slate-700 dark:text-[#E2E8F0]">
                  <span className="min-w-0 flex-1 leading-relaxed break-words">
                    {language === 'id' ? 'Saldo Laba Ditahan Awal' : 'Beginning Retained Earnings'}
                  </span>
                  <span className="font-mono tabular-nums whitespace-nowrap shrink-0 text-right text-slate-900 dark:text-[#F1F5F9]">
                    {formatCurrency(equityStatement.initialRetained)}
                  </span>
                </div>

                <div
                  className={`flex items-start justify-between gap-4 font-semibold ${
                    equityStatement.netIncome >= 0
                      ? 'text-emerald-700 dark:text-[#34D399]'
                      : 'text-rose-700 dark:text-[#F87171]'
                  }`}
                >
                  <span className="min-w-0 flex-1 leading-relaxed break-words">
                    (+) {language === 'id' ? 'Laba Bersih Periode Berjalan' : 'Net Income for Period'}
                  </span>
                  <span className="font-mono tabular-nums whitespace-nowrap shrink-0 text-right">
                    {formatCurrency(equityStatement.netIncome)}
                  </span>
                </div>

                <div className="flex items-start justify-between gap-4 text-rose-700 dark:text-[#F87171]">
                  <span className="min-w-0 flex-1 leading-relaxed break-words">
                    (-) {language === 'id' ? 'Prive / Penarikan Pemilik' : 'Owner Drawings / Prive'}
                  </span>
                  <span className="font-mono tabular-nums whitespace-nowrap shrink-0 text-right">
                    ({formatCurrency(equityStatement.prive)})
                  </span>
                </div>

                <div className="flex items-start justify-between gap-4 pt-2 border-t border-slate-200 dark:border-[#334155] text-slate-900 dark:text-[#F1F5F9] font-bold">
                  <span className="min-w-0 flex-1 leading-relaxed">
                    {language === 'id' ? 'Saldo Laba Ditahan Akhir' : 'Ending Retained Earnings'}
                  </span>
                  <span className="font-mono tabular-nums whitespace-nowrap shrink-0 text-right">
                    {formatCurrency(equityStatement.endingRetained)}
                  </span>
                </div>
              </div>

              {onOpenCapital && (
                <button
                  onClick={onOpenCapital}
                  className="mt-5 w-full py-2 px-3 text-xs font-bold text-emerald-700 dark:text-[#34D399] bg-emerald-50 dark:bg-[#0F172A] hover:bg-emerald-100 dark:hover:bg-slate-800 border border-emerald-200 dark:border-[#334155] rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Landmark className="w-3.5 h-3.5 text-emerald-600 dark:text-[#34D399] shrink-0" />
                  <span>{t.accounting.addCapitalBtn}</span>
                  {!canManageCapital && <Lock className="w-3 h-3 text-slate-400 shrink-0" />}
                </button>
              )}
            </div>

            {/* Total Ekuitas Akhir */}
            <div className="pt-3.5 border-t-2 border-slate-900 dark:border-[#334155] flex items-center justify-between gap-4 text-xs font-black">
              <span className="uppercase text-slate-900 dark:text-[#F1F5F9] min-w-0 flex-1 leading-relaxed">
                {t.reports.totalEquity}
              </span>
              <span className="font-mono tabular-nums text-sm whitespace-nowrap shrink-0 text-right text-blue-700 dark:text-[#34D399]">
                {formatCurrency(equityStatement.totalEquity)}
              </span>
            </div>
          </div>

          {/* LAPORAN 3: POSISI KEUANGAN (NERACA) */}
          <div className="rounded-xl border border-slate-200 dark:border-[#334155] p-5 sm:p-6 bg-slate-50/40 dark:bg-[#111827] flex flex-col justify-between space-y-5">
            <div>
              <div className="flex items-center justify-between gap-4 pb-2.5 border-b border-slate-300 dark:border-[#334155]">
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-[#F1F5F9]">
                  3. {t.reports.tabBalance}
                </h3>
                <span className="text-[10px] text-slate-500 dark:text-[#CBD5E1] font-mono whitespace-nowrap shrink-0">
                  SAK EMKM Par 4
                </span>
              </div>

              {/* Aset Lancar */}
              <div className="mt-4 space-y-2 text-xs">
                <div className="font-bold text-slate-700 dark:text-[#F1F5F9] text-[11px] uppercase tracking-wide">
                  {t.reports.currentAssets}
                </div>
                {activeCurrentAssets.map((a) => (
                  <div
                    key={a.code}
                    className="flex items-start justify-between gap-4 pl-2 text-slate-700 dark:text-[#E2E8F0]"
                  >
                    <span className="min-w-0 flex-1 leading-relaxed break-words">{a.name}</span>
                    <span
                      className={`font-mono tabular-nums font-medium whitespace-nowrap shrink-0 text-right ${
                        a.balance < 0
                          ? 'text-rose-600 dark:text-[#F87171]'
                          : 'text-slate-900 dark:text-[#F1F5F9]'
                      }`}
                    >
                      {a.balance < 0 ? `(${formatCurrency(Math.abs(a.balance))})` : formatCurrency(a.balance)}
                    </span>
                  </div>
                ))}
                <div className="flex items-start justify-between gap-4 font-semibold pt-1.5 border-t border-slate-200 dark:border-[#334155] text-slate-800 dark:text-[#F1F5F9]">
                  <span className="min-w-0 flex-1 leading-relaxed">
                    {language === 'id' ? 'Jumlah Aset Lancar' : 'Total Current Assets'}
                  </span>
                  <span className="font-mono tabular-nums whitespace-nowrap shrink-0 text-right">
                    {formatCurrency(totalCurrentAssets)}
                  </span>
                </div>

                {/* Aset Tetap, SDA & Tak Berwujud */}
                {activeNonCurrentAssets.length > 0 && (
                  <div className="pt-3 space-y-2">
                    <div className="font-bold text-slate-700 dark:text-[#F1F5F9] text-[11px] uppercase tracking-wide">
                      {language === 'id' ? 'Aset Tetap, SDA & Tak Berwujud' : 'Fixed, Natural & Intangible Assets'}
                    </div>
                    {activeNonCurrentAssets.map((a) => (
                      <div
                        key={a.code}
                        className="flex items-start justify-between gap-4 pl-2 text-slate-700 dark:text-[#E2E8F0]"
                      >
                        <span className="min-w-0 flex-1 leading-relaxed break-words">{a.name}</span>
                        <span
                          className={`font-mono tabular-nums font-medium whitespace-nowrap shrink-0 text-right ${
                            a.balance < 0
                              ? 'text-rose-600 dark:text-[#F87171]'
                              : 'text-slate-900 dark:text-[#F1F5F9]'
                          }`}
                        >
                          {a.balance < 0 ? `(${formatCurrency(Math.abs(a.balance))})` : formatCurrency(a.balance)}
                        </span>
                      </div>
                    ))}
                    <div className="flex items-start justify-between gap-4 font-semibold pt-1.5 border-t border-slate-200 dark:border-[#334155] text-slate-800 dark:text-[#F1F5F9]">
                      <span className="min-w-0 flex-1 leading-relaxed">
                        {language === 'id' ? 'Nilai Buku Aset Tetap & SDA' : 'Net Non-Current Assets'}
                      </span>
                      <span className="font-mono tabular-nums whitespace-nowrap shrink-0 text-right">
                        {formatCurrency(totalNonCurrentAssets)}
                      </span>
                    </div>
                  </div>
                )}

                <div className="flex items-start justify-between gap-4 font-extrabold pt-2 border-t border-slate-300 dark:border-[#334155] text-slate-900 dark:text-[#F1F5F9]">
                  <span className="min-w-0 flex-1 leading-relaxed">{t.reports.totalAssets.toUpperCase()}</span>
                  <span className="font-mono tabular-nums whitespace-nowrap shrink-0 text-right text-blue-700 dark:text-[#34D399]">
                    {formatCurrency(balanceSheet.totalAssets)}
                  </span>
                </div>
              </div>

              {/* Liabilitas */}
              <div className="mt-5 space-y-2 text-xs">
                <div className="font-bold text-slate-700 dark:text-[#F1F5F9] text-[11px] uppercase tracking-wide">
                  {t.reports.liabilitiesSection}
                </div>
                {activeLiabilityAccounts.map((a) => (
                  <div
                    key={a.code}
                    className="flex items-start justify-between gap-4 pl-2 text-slate-700 dark:text-[#E2E8F0]"
                  >
                    <span className="min-w-0 flex-1 leading-relaxed break-words">{a.name}</span>
                    <span className="font-mono tabular-nums font-medium whitespace-nowrap shrink-0 text-right text-slate-900 dark:text-[#F1F5F9]">
                      {formatCurrency(a.balance)}
                    </span>
                  </div>
                ))}
                <div className="flex items-start justify-between gap-4 font-bold pt-1.5 border-t border-slate-200 dark:border-[#334155] text-slate-900 dark:text-[#F1F5F9]">
                  <span className="min-w-0 flex-1 leading-relaxed">{t.reports.totalLiabilities}</span>
                  <span className="font-mono tabular-nums whitespace-nowrap shrink-0 text-right">
                    {formatCurrency(balanceSheet.totalLiabilities)}
                  </span>
                </div>
              </div>

              {/* Ekuitas */}
              <div className="mt-4 space-y-2 text-xs">
                <div className="font-bold text-slate-700 dark:text-[#F1F5F9] text-[11px] uppercase tracking-wide">
                  {t.reports.equitySection}
                </div>
                <div className="flex items-start justify-between gap-4 pl-2 text-slate-700 dark:text-[#E2E8F0]">
                  <span className="min-w-0 flex-1 leading-relaxed break-words">
                    {language === 'id' ? 'Modal & Saldo Laba Akhir' : 'Capital & Ending Retained Earnings'}
                  </span>
                  <span className="font-mono tabular-nums font-medium whitespace-nowrap shrink-0 text-right text-slate-900 dark:text-[#F1F5F9]">
                    {formatCurrency(balanceSheet.equity)}
                  </span>
                </div>
                <div className="flex items-start justify-between gap-4 font-bold pt-1.5 border-t border-slate-200 dark:border-[#334155] text-slate-900 dark:text-[#F1F5F9]">
                  <span className="min-w-0 flex-1 leading-relaxed">{t.reports.totalEquity}</span>
                  <span className="font-mono tabular-nums whitespace-nowrap shrink-0 text-right">
                    {formatCurrency(balanceSheet.equity)}
                  </span>
                </div>
              </div>
            </div>

            {/* Total Liabilitas & Ekuitas */}
            <div className="pt-3.5 border-t-2 border-slate-900 dark:border-[#334155] space-y-2.5">
              <div className="flex items-center justify-between gap-4 text-xs font-black">
                <span className="uppercase text-slate-900 dark:text-[#F1F5F9] min-w-0 flex-1 leading-relaxed">
                  {t.reports.totalLiabilitiesEquity}
                </span>
                <span className="font-mono tabular-nums text-sm whitespace-nowrap shrink-0 text-right text-blue-700 dark:text-[#34D399]">
                  {formatCurrency(balanceSheet.totalLiabAndEquity)}
                </span>
              </div>

              {/* Balance Badge Indicator */}
              <div
                className={`p-2.5 rounded-lg text-center text-[11px] font-bold border ${
                  balanceSheet.isBalanced
                    ? 'bg-emerald-50 dark:bg-[#0F172A] text-emerald-800 dark:text-[#34D399] border-emerald-200 dark:border-[#334155]'
                    : 'bg-rose-50 dark:bg-[#0F172A] text-rose-800 dark:text-[#F87171] border-rose-200 dark:border-[#334155]'
                }`}
              >
                {balanceSheet.isBalanced ? (
                  <span className="flex items-center justify-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-[#34D399] shrink-0" />
                    <span>{t.reports.balancedYes}</span>
                  </span>
                ) : (
                  <span className="flex items-center justify-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-600 dark:text-[#F87171] shrink-0" />
                    <span>
                      {t.reports.balancedNo}: {formatCurrency(balanceSheet.balanceDifference)}
                    </span>
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* SECTION 4: CATATAN ATAS LAPORAN KEUANGAN (CALK) — SAK EMKM */}
        <div className="rounded-xl border border-slate-200 dark:border-[#334155] p-5 sm:p-6 bg-slate-50/40 dark:bg-[#111827] space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-[#334155]">
            <div className="flex items-start gap-2.5">
              <ScrollText className="w-4 h-4 text-[#ED1C24] shrink-0 mt-0.5" />
              <div>
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-[#F1F5F9]">
                  4.{' '}
                  {language === 'id'
                    ? 'Catatan Atas Laporan Keuangan (CALK) — SAK EMKM'
                    : 'Notes to Financial Statements (CALK) — SAK EMKM'}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-[#CBD5E1] mt-0.5">
                  {language === 'id'
                    ? `${calkDataset.notes.length} catatan pengungkapan kebijakan akuntansi, rincian pos neraca/laba rugi, dan catatan manajemen (${calkDataset.periodLabel}).`
                    : `${calkDataset.notes.length} accounting policy and line-item disclosure notes (${calkDataset.periodLabel}).`}
                </p>
              </div>
            </div>

            {canEditCalk && (
              <div className="flex items-center gap-2 no-print">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddCustomNote((v) => !v);
                    setCalkFeedback(null);
                  }}
                  className="px-3 py-1.5 text-xs font-bold bg-[#0F172A] hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white rounded-lg inline-flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>
                    {language === 'id' ? 'Tambah Catatan Kustom' : 'Add Custom Note'}
                  </span>
                </button>
              </div>
            )}
          </div>

          {calkFeedback && (
            <div
              className={`p-3 rounded-lg border text-xs font-semibold flex items-center justify-between gap-2 no-print ${
                calkFeedback.type === 'success'
                  ? 'bg-emerald-50 dark:bg-[#0F172A] border-emerald-200 dark:border-[#334155] text-emerald-800 dark:text-[#34D399]'
                  : 'bg-rose-50 dark:bg-[#0F172A] border-rose-200 dark:border-[#334155] text-rose-800 dark:text-[#F87171]'
              }`}
            >
              <span>{calkFeedback.text}</span>
              <button
                type="button"
                onClick={() => setCalkFeedback(null)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {showAddCustomNote && canEditCalk && (
            <form
              onSubmit={handleCreateCustomNote}
              className="rounded-xl border border-slate-300 dark:border-[#334155] bg-white dark:bg-[#0F172A] p-4 space-y-3 no-print"
            >
              <div className="text-xs font-bold text-slate-900 dark:text-[#F1F5F9]">
                {language === 'id'
                  ? 'Tambah Catatan Tambahan Manajemen (CALK)'
                  : 'Add Custom Management Note'}
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-[#E2E8F0] mb-1">
                  {language === 'id' ? 'Judul Catatan' : 'Note Title'}
                </label>
                <input
                  type="text"
                  value={newCustomTitle}
                  onChange={(e) => setNewCustomTitle(e.target.value)}
                  placeholder={
                    language === 'id'
                      ? 'Misal: Peristiwa Setelah Tanggal Neraca / Komitmen Pemilik'
                      : 'e.g., Subsequent Events / Owner Commitments'
                  }
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-[#334155] bg-white dark:bg-[#111827] text-slate-900 dark:text-[#F1F5F9]"
                  required
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-[#E2E8F0] mb-1">
                  {language === 'id' ? 'Isi Pengungkapan' : 'Disclosure Content'}
                </label>
                <textarea
                  rows={3}
                  value={newCustomContent}
                  onChange={(e) => setNewCustomContent(e.target.value)}
                  placeholder={
                    language === 'id'
                      ? 'Tuliskan pengungkapan atau catatan tambahan untuk laporan keuangan periode berjalan...'
                      : 'Write disclosure notes for the current reporting period...'
                  }
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-[#334155] bg-white dark:bg-[#111827] text-slate-900 dark:text-[#F1F5F9]"
                  required
                />
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddCustomNote(false);
                    setNewCustomTitle('');
                    setNewCustomContent('');
                  }}
                  className="px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-[#E2E8F0] hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
                >
                  {language === 'id' ? 'Batal' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{language === 'id' ? 'Simpan Catatan' : 'Save Note'}</span>
                </button>
              </div>
            </form>
          )}

          <div className="space-y-4">
            {calkDataset.notes.map((note) => {
              const isEditingThis = editingNoteKey === note.key;
              return (
                <div
                  key={note.key}
                  className="rounded-xl border border-slate-200 dark:border-[#334155] bg-white dark:bg-[#0F172A] p-4 sm:p-5 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-[#334155]">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">
                        <span className="font-mono text-[#ED1C24] mr-1.5">
                          {language === 'id' ? `Catatan ${note.noteNumber}.` : `Note ${note.noteNumber}.`}
                        </span>
                        {note.title}
                      </h4>
                      {note.isEdited && !note.isCustom && (
                        <span className="text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                          · {language === 'id' ? 'Narasi Disesuaikan' : 'Custom Narrative'}
                        </span>
                      )}
                      {note.isCustom && (
                        <span className="text-[10px] font-semibold text-blue-700 dark:text-sky-300">
                          · {language === 'id' ? 'Catatan Tambahan' : 'Custom Note'}
                        </span>
                      )}
                    </div>

                    {canEditCalk && !isEditingThis && (
                      <div className="flex items-center gap-2 no-print shrink-0">
                        <button
                          type="button"
                          onClick={() => handleStartEditNote(note)}
                          className="px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:text-[#E2E8F0] bg-slate-100 dark:bg-[#111827] hover:bg-slate-200 dark:hover:bg-slate-800 border border-slate-200 dark:border-[#334155] rounded-md inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Pencil className="w-3 h-3" />
                          <span>{language === 'id' ? 'Edit' : 'Edit'}</span>
                        </button>

                        {!note.isCustom && note.isEdited && (
                          <button
                            type="button"
                            onClick={() => handleResetStandardNote(note)}
                            className="px-2.5 py-1 text-[11px] font-semibold text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-[#111827] hover:bg-amber-100 dark:hover:bg-slate-800 border border-amber-200 dark:border-[#334155] rounded-md inline-flex items-center gap-1 cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>{language === 'id' ? 'Reset Default' : 'Reset'}</span>
                          </button>
                        )}

                        {note.isCustom && note.customNoteId && (
                          confirmDeleteCustomId === note.customNoteId ? (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleDeleteCustomNote(note.customNoteId!)}
                                className="px-2 py-1 text-[11px] font-bold bg-rose-600 hover:bg-rose-700 text-white rounded-md cursor-pointer"
                              >
                                {language === 'id' ? 'Konfirmasi Hapus' : 'Confirm'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteCustomId(null)}
                                className="px-2 py-1 text-[11px] font-semibold text-slate-600 dark:text-[#E2E8F0] hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md cursor-pointer"
                              >
                                {language === 'id' ? 'Batal' : 'Cancel'}
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteCustomId(note.customNoteId!)}
                              className="px-2.5 py-1 text-[11px] font-semibold text-rose-700 dark:text-[#F87171] bg-rose-50 dark:bg-[#111827] hover:bg-rose-100 dark:hover:bg-slate-800 border border-rose-200 dark:border-[#334155] rounded-md inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>{language === 'id' ? 'Hapus' : 'Delete'}</span>
                            </button>
                          )
                        )}
                      </div>
                    )}
                  </div>

                  {isEditingThis ? (
                    <div className="space-y-2.5 no-print">
                      {note.isCustom && (
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 dark:text-[#E2E8F0] mb-1">
                            {language === 'id' ? 'Judul Catatan' : 'Note Title'}
                          </label>
                          <input
                            type="text"
                            value={draftTitle}
                            onChange={(e) => setDraftTitle(e.target.value)}
                            className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-[#334155] bg-white dark:bg-[#111827] text-slate-900 dark:text-[#F1F5F9]"
                          />
                        </div>
                      )}
                      <textarea
                        rows={4}
                        value={draftNarrative}
                        onChange={(e) => setDraftNarrative(e.target.value)}
                        className="w-full px-3 py-2 text-xs leading-relaxed rounded-lg border border-slate-300 dark:border-[#334155] bg-white dark:bg-[#111827] text-slate-900 dark:text-[#F1F5F9]"
                      />
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={handleCancelEditNote}
                          className="px-3 py-1 text-xs font-semibold text-slate-600 dark:text-[#E2E8F0] hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md cursor-pointer"
                        >
                          {language === 'id' ? 'Batal' : 'Cancel'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSaveEditNote(note)}
                          className="px-3 py-1 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-md inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>{language === 'id' ? 'Simpan' : 'Save'}</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs leading-relaxed text-slate-700 dark:text-[#E2E8F0] whitespace-pre-line">
                      {note.effectiveNarrative}
                    </p>
                  )}

                  {note.tables.length > 0 && (
                    <div className="space-y-3 pt-1">
                      {note.tables.map((tbl, tIdx) => {
                        const numSet = new Set(tbl.numericColIndices || []);
                        const intSet = new Set(tbl.integerColIndices || []);
                        return (
                          <div
                            key={`${note.key}-tbl-${tIdx}`}
                            className="rounded-lg border border-slate-200 dark:border-[#334155] overflow-hidden"
                          >
                            <div className="px-3.5 py-2 bg-slate-100/80 dark:bg-[#111827] border-b border-slate-200 dark:border-[#334155] text-[11px] font-bold text-slate-800 dark:text-[#F1F5F9]">
                              {tbl.title}
                            </div>
                            <div className="overflow-x-auto">
                              <table className="w-full text-left text-xs border-collapse">
                                <thead>
                                  <tr className="bg-slate-50 dark:bg-[#0F172A] text-slate-600 dark:text-[#CBD5E1] border-b border-slate-200 dark:border-[#334155] text-[11px] font-bold">
                                    {tbl.headers.map((h, hIdx) => (
                                      <th
                                        key={hIdx}
                                        className={`py-2 px-3 whitespace-nowrap ${
                                          numSet.has(hIdx) || intSet.has(hIdx) ? 'text-right' : 'text-left'
                                        }`}
                                      >
                                        {h}
                                      </th>
                                    ))}
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-[#334155] text-slate-700 dark:text-[#E2E8F0]">
                                  {tbl.rows.map((r, rIdx) => (
                                    <tr key={rIdx}>
                                      {r.map((cellVal, cIdx) => {
                                        const isNum = typeof cellVal === 'number';
                                        const isCurrencyCol = numSet.has(cIdx);
                                        const isIntCol = intSet.has(cIdx);
                                        return (
                                          <td
                                            key={cIdx}
                                            className={`py-2 px-3 ${
                                              isNum
                                                ? `text-right font-mono tabular-nums whitespace-nowrap ${
                                                    cellVal < 0
                                                      ? 'text-rose-600 dark:text-[#F87171]'
                                                      : 'text-slate-900 dark:text-[#F1F5F9]'
                                                  }`
                                                : 'text-left leading-relaxed'
                                            }`}
                                          >
                                            {isNum
                                              ? isCurrencyCol
                                                ? cellVal < 0
                                                  ? `(${formatCurrency(Math.abs(cellVal))})`
                                                  : formatCurrency(cellVal)
                                                : isIntCol
                                                ? cellVal.toLocaleString('id-ID')
                                                : cellVal
                                              : cellVal}
                                          </td>
                                        );
                                      })}
                                    </tr>
                                  ))}
                                  {tbl.totalRow && tbl.totalRow.length > 0 && (
                                    <tr className="bg-slate-50 dark:bg-[#111827] border-t border-slate-300 dark:border-[#334155] font-bold text-slate-900 dark:text-[#F1F5F9]">
                                      {tbl.totalRow.map((totVal, cIdx) => {
                                        const isNum = typeof totVal === 'number';
                                        const isCurrencyCol = numSet.has(cIdx);
                                        const isIntCol = intSet.has(cIdx);
                                        return (
                                          <td
                                            key={cIdx}
                                            className={`py-2 px-3 ${
                                              isNum
                                                ? 'text-right font-mono tabular-nums whitespace-nowrap'
                                                : 'text-left'
                                            }`}
                                          >
                                            {isNum
                                              ? isCurrencyCol
                                                ? totVal < 0
                                                  ? `(${formatCurrency(Math.abs(totVal))})`
                                                  : formatCurrency(totVal)
                                                : isIntCol
                                                ? totVal.toLocaleString('id-ID')
                                                : totVal
                                              : totVal}
                                          </td>
                                        );
                                      })}
                                    </tr>
                                  )}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Rekapitulasi Diskon Penjualan & Diskon Pembelian */}
        <div className="rounded-xl border border-slate-200 dark:border-[#334155] p-5 sm:p-6 bg-slate-50/40 dark:bg-[#111827] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-slate-200 dark:border-[#334155]">
            <div className="flex items-center gap-2">
              <Percent className="w-4 h-4 text-blue-600 dark:text-[#34D399] shrink-0" />
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-[#F1F5F9]">
                {language === 'id'
                  ? 'Rekapitulasi Diskon Penjualan (4-1003) & Diskon Pembelian (5-1002)'
                  : 'Sales Discount (4-1003) & Purchase Discount (5-1002) Recap'}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setShowDiscountGuide((g) => !g)}
              className="text-[11px] font-semibold text-blue-700 dark:text-[#E2E8F0] hover:underline inline-flex items-center gap-1 cursor-pointer no-print"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>{language === 'id' ? 'Panduan Diskon' : 'Discount Guide'}</span>
              {showDiscountGuide ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>

          {showDiscountGuide && (
            <div className="p-3.5 rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#334155] text-[11px] text-slate-600 dark:text-[#E2E8F0] grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <span className="font-bold text-slate-900 dark:text-[#F1F5F9] block mb-0.5">
                  {language === 'id' ? 'Akun Kontra Pendapatan (4-1003)' : 'Contra-Revenue (4-1003)'}
                </span>
                <span className="leading-relaxed">
                  {language === 'id'
                    ? 'Menampung diskon dagang langsung di kasir POS dan potongan pelunasan awal piutang (2/10, n/30). Mengurangi Pendapatan Bruto untuk mendapatkan Pendapatan Bersih.'
                    : 'Captures POS trade discounts and early receivable discounts (2/10, n/30), reducing Gross Sales to Net Revenue.'}
                </span>
              </div>
              <div>
                <span className="font-bold text-slate-900 dark:text-[#F1F5F9] block mb-0.5">
                  {language === 'id' ? 'Akun Kontra HPP (5-1002)' : 'Contra-COGS (5-1002)'}
                </span>
                <span className="leading-relaxed">
                  {language === 'id'
                    ? 'Menampung potongan faktur langsung dari vendor saat restock maupun diskon pelunasan utang pemasok. Mengurangi total Beban Pokok Penjualan (HPP) pada Laba Rugi.'
                    : 'Captures direct vendor invoice discounts and early AP settlement discounts, reducing Total COGS in the Income Statement.'}
                </span>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div className="p-3.5 rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#334155]">
              <div className="text-[11px] text-slate-500 dark:text-[#E2E8F0]">
                {language === 'id' ? 'Total Diskon Penjualan (4-1003)' : 'Sales Discounts (4-1003)'}
              </div>
              <div className="font-mono tabular-nums text-sm font-bold text-rose-700 dark:text-[#F87171] mt-1">
                ({formatCurrency(discountReport.glSalesDiscountBalance)})
              </div>
              <div className="text-[10px] text-slate-500 dark:text-[#CBD5E1] mt-1">
                {language === 'id'
                  ? `Dagang ${formatCurrency(discountReport.salesTradeDiscountTotal)} · Termin ${formatCurrency(discountReport.salesTermDiscountTotal)}`
                  : `Trade + Term`}
              </div>
            </div>

            <div className="p-3.5 rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#334155]">
              <div className="text-[11px] text-slate-500 dark:text-[#E2E8F0]">
                {language === 'id' ? 'Total Diskon Pembelian (5-1002)' : 'Purchase Discounts (5-1002)'}
              </div>
              <div className="font-mono tabular-nums text-sm font-bold text-emerald-700 dark:text-[#34D399] mt-1">
                {formatCurrency(discountReport.glPurchaseDiscountBalance)}
              </div>
              <div className="text-[10px] text-slate-500 dark:text-[#CBD5E1] mt-1">
                {language === 'id'
                  ? `Faktur ${formatCurrency(discountReport.purchaseDirectDiscountTotal)} · Termin ${formatCurrency(discountReport.purchaseTermDiscountTotal)}`
                  : `Invoice + Term`}
              </div>
            </div>

            <div className="p-3.5 rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#334155]">
              <div className="text-[11px] text-slate-500 dark:text-[#E2E8F0]">
                {language === 'id' ? 'Penjualan Bersih vs Bruto' : 'Net vs Gross Sales'}
              </div>
              <div className="font-mono tabular-nums text-sm font-bold text-slate-900 dark:text-[#F1F5F9] mt-1">
                {formatCurrency(discountReport.netSalesAfterDiscount)}
              </div>
              <div className="text-[10px] text-slate-500 dark:text-[#CBD5E1] mt-1 font-mono tabular-nums">
                Bruto: {formatCurrency(discountReport.grossSalesBeforeDiscount)}
              </div>
            </div>

            <div className="p-3.5 rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#334155]">
              <div className="text-[11px] text-slate-500 dark:text-[#E2E8F0]">
                {language === 'id' ? 'Dampak Bersih Diskon ke Laba' : 'Net Discount Profit Impact'}
              </div>
              <div
                className={`font-mono tabular-nums text-sm font-bold mt-1 ${
                  discountReport.netDiscountImpactOnProfit >= 0
                    ? 'text-emerald-700 dark:text-[#34D399]'
                    : 'text-rose-700 dark:text-[#F87171]'
                }`}
              >
                {discountReport.netDiscountImpactOnProfit >= 0 ? '+' : ''}
                {formatCurrency(discountReport.netDiscountImpactOnProfit)}
              </div>
              <div className="text-[10px] text-slate-500 dark:text-[#CBD5E1] mt-1">
                {language === 'id' ? 'Penghematan Beli - Potongan Jual' : 'Purchase Savings - Sales Discounts'}
              </div>
            </div>
          </div>

          {discountReport.recentDiscountEvents.length > 0 && (
            <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-[#334155] bg-white dark:bg-[#0F172A]">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-[#111827] text-slate-600 dark:text-[#F1F5F9] border-b border-slate-200 dark:border-[#334155] text-[11px] font-bold">
                    <th className="py-2.5 px-4 whitespace-nowrap">Tanggal · Ref</th>
                    <th className="py-2.5 px-4 whitespace-nowrap">Jenis Diskon</th>
                    <th className="py-2.5 px-4 min-w-[220px]">Pelanggan / Pemasok</th>
                    <th className="py-2.5 px-4 text-right whitespace-nowrap">Nilai Bruto</th>
                    <th className="py-2.5 px-4 text-right whitespace-nowrap">Diskon</th>
                    <th className="py-2.5 px-4 text-right whitespace-nowrap">Nilai Bersih</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#334155] text-slate-700 dark:text-[#E2E8F0]">
                  {discountReport.recentDiscountEvents.slice(0, 8).map((ev) => {
                    const isPurchase = ev.category === 'PURCHASE_DIRECT' || ev.category === 'PURCHASE_TERM';
                    const catLabel =
                      ev.category === 'SALES_TRADE'
                        ? 'Diskon Dagang Jual'
                        : ev.category === 'SALES_TERM'
                        ? 'Diskon Termin Piutang'
                        : ev.category === 'PURCHASE_DIRECT'
                        ? 'Diskon Faktur Beli'
                        : 'Diskon Termin Utang';
                    return (
                      <tr key={ev.id}>
                        <td className="py-2.5 px-4 font-mono text-[11px] text-slate-600 dark:text-[#E2E8F0] whitespace-nowrap">
                          {ev.date} · <span className="text-slate-900 dark:text-[#F1F5F9] font-semibold">{ev.refNo}</span>
                        </td>
                        <td className="py-2.5 px-4 font-semibold text-slate-800 dark:text-[#F1F5F9] whitespace-nowrap">
                          {catLabel}
                        </td>
                        <td className="py-2.5 px-4 text-slate-700 dark:text-[#E2E8F0]">
                          {ev.partyName} · <span className="text-[11px] text-slate-500 dark:text-[#CBD5E1]">{ev.description}</span>
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                          {formatCurrency(ev.grossAmount)}
                        </td>
                        <td
                          className={`py-2.5 px-4 text-right font-mono tabular-nums font-semibold whitespace-nowrap ${
                            isPurchase ? 'text-emerald-700 dark:text-[#34D399]' : 'text-rose-700 dark:text-[#F87171]'
                          }`}
                        >
                          {formatCurrency(ev.discountAmount)}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums font-bold text-slate-900 dark:text-[#F1F5F9] whitespace-nowrap">
                          {formatCurrency(ev.netAmount)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Jejak Penginput Transaksi (Audit Trail Pemilik vs Karyawan) */}
        <div className="rounded-xl border border-slate-200 dark:border-[#334155] p-5 sm:p-6 bg-slate-50/40 dark:bg-[#111827] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-slate-200 dark:border-[#334155]">
            <div className="flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-emerald-600 dark:text-[#34D399] shrink-0" />
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-[#F1F5F9]">
                {language === 'id'
                  ? 'Jejak Penginput Transaksi (Pemilik vs Karyawan)'
                  : 'Transaction Creator Audit Trail (Owner vs Staff)'}
              </h3>
            </div>
            <div className="text-[11px] font-mono tabular-nums text-slate-600 dark:text-[#E2E8F0] flex items-center gap-2">
              <span>
                {language === 'id' ? 'Pemilik:' : 'Owner:'}{' '}
                <strong className="text-slate-900 dark:text-[#F1F5F9]">{auditTrailSummary.ownerCount}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {language === 'id' ? 'Karyawan:' : 'Staff:'}{' '}
                <strong className="text-slate-900 dark:text-[#F1F5F9]">{auditTrailSummary.staffCount}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {language === 'id' ? 'Total Jurnal:' : 'Total:'}{' '}
                <strong className="text-slate-900 dark:text-[#F1F5F9]">{auditTrailSummary.total}</strong>
              </span>
            </div>
          </div>

          <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-[#334155] bg-white dark:bg-[#0F172A]">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-[#111827] text-slate-600 dark:text-[#F1F5F9] border-b border-slate-200 dark:border-[#334155] text-[11px] font-bold">
                  <th className="py-2.5 px-4 whitespace-nowrap">{language === 'id' ? 'Tanggal · Ref' : 'Date · Ref'}</th>
                  <th className="py-2.5 px-4 min-w-[240px]">{language === 'id' ? 'Keterangan / Memo' : 'Description / Memo'}</th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">{language === 'id' ? 'Nominal Jurnal' : 'Journal Amount'}</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">{language === 'id' ? 'Penginput · Peran' : 'Recorded By · Role'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#334155]">
                {auditTrailSummary.recentEntries.map((je) => {
                  const nominal = je.lines.reduce((sum, l) => sum + (l.debit || 0), 0);
                  const isStaff = je.createdByRole === 'STAFF';
                  return (
                    <tr key={je.id}>
                      <td className="py-2.5 px-4 font-mono text-[11px] text-slate-600 dark:text-[#E2E8F0] whitespace-nowrap">
                        {formatDate(je.date)} ·{' '}
                        <span className="text-slate-900 dark:text-[#F1F5F9] font-semibold">{je.refNo}</span>
                      </td>
                      <td className="py-2.5 px-4 text-slate-700 dark:text-[#E2E8F0] leading-relaxed">
                        {je.memo || '-'}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-[#F1F5F9] whitespace-nowrap">
                        {formatCurrency(nominal)}
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <span className="font-semibold text-slate-900 dark:text-[#F1F5F9]">
                          {je.createdByName || (language === 'id' ? 'Pemilik Usaha' : 'Store Owner')}
                        </span>{' '}
                        <span className="text-slate-400" aria-hidden="true">
                          ·
                        </span>{' '}
                        <span
                          className={`font-semibold ${
                            isStaff
                              ? 'text-blue-700 dark:text-[#E2E8F0]'
                              : je.createdByRole === 'TREASURER'
                              ? 'text-indigo-700 dark:text-indigo-300'
                              : je.createdByRole === 'BUYER'
                              ? 'text-amber-700 dark:text-amber-300'
                              : 'text-emerald-700 dark:text-[#34D399]'
                          }`}
                        >
                          {formatUserRoleLabel(je.createdByRole, language)}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Print Signatures Block */}
        <div className="pt-8 border-t border-slate-200 dark:border-[#334155] grid grid-cols-2 text-center text-xs text-slate-600 dark:text-[#E2E8F0]">
          <div>
            <p>{language === 'id' ? 'Disusun / Dicetak oleh,' : 'Prepared / Printed by,'}</p>
            <div className="h-16"></div>
            <p className="font-bold text-slate-900 dark:text-[#F1F5F9] underline">
              {currentUser?.name || (language === 'id' ? 'Bagian Keuangan & Kasir' : 'Finance & Cashier')}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-[#CBD5E1] mt-0.5">
              {language === 'id' ? 'Peran:' : 'Role:'}{' '}
              {formatUserRoleLabel(currentUser?.role, language)}
            </p>
          </div>
          <div>
            <p>{language === 'id' ? 'Disetujui oleh,' : 'Approved by,'}</p>
            <div className="h-16"></div>
            <p className="font-bold text-slate-900 dark:text-[#F1F5F9] underline">
              {language === 'id' ? 'Pemilik Usaha UMKM' : 'Store Owner'}
            </p>
          </div>
        </div>
      </div>
      )}
    </div>
  );
};
