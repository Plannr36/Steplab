import React, { useState, useMemo } from 'react';
import {
  FileSpreadsheet,
  Download,
  BookOpen,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Layers,
} from 'lucide-react';
import {
  ChartOfAccountsExportScope,
  ERPData,
  ExcelExportFilterOptions,
  ExcelSheetLayoutMode,
  ExcelTxTypeFilter,
} from '../types/erp';
import { erpService, formatDate } from '../services/erpStore';
import {
  downloadChartOfAccountsExcel,
  downloadCsvExport,
  downloadExcelWorkbook,
  downloadFinancialStatementsExcel,
} from '../utils/excelExporter';
import { useApp } from '../context/AppContext';

interface ExtractExcelWorkspaceProps {
  data: ERPData;
  contextTitle?: string;
}

function formatDecimal2(val: number): string {
  const safe = Number.isFinite(val) ? val : 0;
  return safe.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatUnit(val: number): string {
  const safe = Number.isFinite(val) ? val : 0;
  return safe.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

export const ExtractExcelWorkspace: React.FC<ExtractExcelWorkspaceProps> = ({
  data,
  contextTitle,
}) => {
  const { language } = useApp();
  const isId = language === 'id';

  const bounds = useMemo(
    () => erpService.getExportDateBounds(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data.journalEntries.length, data.inventoryMovements.length]
  );

  const [startDate, setStartDate] = useState<string>(bounds.minDate);
  const [endDate, setEndDate] = useState<string>(bounds.maxDate);
  const [accountScope, setAccountScope] = useState<string>('ACTIVE');
  const [txType, setTxType] = useState<ExcelTxTypeFilter>('ALL');
  const [includeInventorySection, setIncludeInventorySection] = useState<boolean>(true);
  const [productId, setProductId] = useState<string>('ALL');
  const [sheetLayout, setSheetLayout] = useState<ExcelSheetLayoutMode>('COMBINED_SINGLE_SHEET');
  const [coaScope, setCoaScope] = useState<Exclude<ChartOfAccountsExportScope, 'FILTERED'>>('ALL');
  const [coaCategoryId, setCoaCategoryId] = useState<string>('ALL');
  const [includeCoaSheet, setIncludeCoaSheet] = useState<boolean>(true);

  const [showGuide, setShowGuide] = useState<boolean>(true);
  const [previewMode, setPreviewMode] = useState<'ALL' | 'LEDGER' | 'INVENTORY' | 'COA' | 'STATEMENTS_CALK'>('ALL');
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [isExportingCoa, setIsExportingCoa] = useState<boolean>(false);
  const [isExportingStatements, setIsExportingStatements] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const isDateRangeInvalid = Boolean(startDate && endDate && startDate > endDate);

  const filterOptions: ExcelExportFilterOptions = useMemo(
    () => ({
      startDate,
      endDate,
      accountScope,
      txType,
      includeInventorySection,
      productId,
      sheetLayout,
    }),
    [
      startDate,
      endDate,
      accountScope,
      txType,
      includeInventorySection,
      productId,
      sheetLayout,
    ]
  );

  const ledgerDataset = useMemo(
    () => erpService.buildGeneralLedgerExportDataset(filterOptions, language),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [filterOptions, language, data.journalEntries, data.chartOfAccounts]
  );

  const inventoryDataset = useMemo(
    () => erpService.buildInventoryCogsExportDataset(filterOptions, language),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [filterOptions, language, data.inventoryMovements, data.inventoryBatches, data.products]
  );

  const discountSummary = useMemo(
    () => erpService.getDiscountSummaryReport(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data.journalEntries, data.salesOrders, data.receivables, data.payables, data.purchaseOrders]
  );

  const coaCategories = useMemo(
    () =>
      data.accountCategories && data.accountCategories.length > 0
        ? data.accountCategories
        : erpService.getAccountCategories(),
    [data.accountCategories]
  );

  const coaDataset = useMemo(
    () =>
      erpService.buildChartOfAccountsExportDataset(
        {
          scope: coaScope,
          categoryId: coaCategoryId,
        },
        language
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [coaScope, coaCategoryId, language, data.chartOfAccounts, data.accountCategories, data.journalEntries]
  );

  const calkDataset = useMemo(
    () => erpService.buildFinancialStatementsCalkDataset(language),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      language,
      data.journalEntries,
      data.chartOfAccounts,
      data.receivables,
      data.payables,
      data.fixedAssets,
      data.prepaidInsurances,
      data.products,
      data.inventoryBatches,
      data.calkSectionOverrides,
      data.calkCustomNotes,
      data.pettyCashConfig,
    ]
  );

  const handleResetFilters = () => {
    const fresh = erpService.getExportDateBounds();
    setStartDate(fresh.minDate);
    setEndDate(fresh.maxDate);
    setAccountScope('ACTIVE');
    setTxType('ALL');
    setIncludeInventorySection(true);
    setProductId('ALL');
    setSheetLayout('COMBINED_SINGLE_SHEET');
    setCoaScope('ALL');
    setCoaCategoryId('ALL');
    setIncludeCoaSheet(true);
    setFeedback(null);
  };

  const handleDownloadXlsx = async () => {
    if (isDateRangeInvalid) {
      setFeedback({
        type: 'error',
        text: isId
          ? 'Tanggal mulai tidak boleh melebihi tanggal akhir.'
          : 'Start date cannot be after end date.',
      });
      return;
    }
    try {
      setIsExporting(true);
      setFeedback(null);
      const filename = await downloadExcelWorkbook(
        ledgerDataset,
        inventoryDataset,
        filterOptions,
        language,
        discountSummary,
        includeCoaSheet ? coaDataset : undefined
      );
      setFeedback({
        type: 'success',
        text: isId
          ? `File Excel "${filename}" berhasil diextract${
              includeCoaSheet ? ' (termasuk sheet Bagan Akun COA)' : ''
            } dengan format desimal 0.00.`
          : `Excel file "${filename}" extracted successfully${
              includeCoaSheet ? ' (including COA sheet)' : ''
            } in 0.00 decimal format.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal membuat file Excel.',
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadCoaXlsx = async () => {
    if (coaDataset.totalAccounts === 0) {
      setFeedback({
        type: 'error',
        text: isId
          ? 'Tidak ada akun pada Bagan Akun yang cocok dengan filter cakupan.'
          : 'No Chart of Accounts entries match the selected scope.',
      });
      return;
    }
    try {
      setIsExportingCoa(true);
      setFeedback(null);
      const res = await downloadChartOfAccountsExcel(coaDataset, language);
      setFeedback({
        type: 'success',
        text: isId
          ? `File Excel Bagan Akun "${res.filename}" berhasil diextract (${res.accountCount} akun dalam ${res.groupCount} kategori beserta subtotal & saldo terkini).`
          : `Chart of Accounts Excel "${res.filename}" extracted (${res.accountCount} accounts across ${res.groupCount} categories).`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal membuat file Excel Bagan Akun.',
      });
    } finally {
      setIsExportingCoa(false);
    }
  };

  const handleDownloadStatementsXlsx = async () => {
    try {
      setIsExportingStatements(true);
      setFeedback(null);
      const res = await downloadFinancialStatementsExcel(calkDataset, language);
      setFeedback({
        type: 'success',
        text: isId
          ? `File Excel Laporan Keuangan & CALK "${res.filename}" berhasil diextract (${res.sheetCount} sheet terpisah: Laba Rugi, Perubahan Ekuitas, Posisi Keuangan, dan ${res.noteCount} Catatan CALK).`
          : `Financial Statements & CALK Excel "${res.filename}" extracted (${res.sheetCount} sheets, ${res.noteCount} notes).`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal membuat file Excel Laporan Keuangan & CALK.',
      });
    } finally {
      setIsExportingStatements(false);
    }
  };

  const handleDownloadCsv = () => {
    if (isDateRangeInvalid) {
      setFeedback({
        type: 'error',
        text: isId
          ? 'Tanggal mulai tidak boleh melebihi tanggal akhir.'
          : 'Start date cannot be after end date.',
      });
      return;
    }
    try {
      const filename = downloadCsvExport(
        ledgerDataset,
        inventoryDataset,
        filterOptions,
        language,
        discountSummary
      );
      setFeedback({
        type: 'success',
        text: isId
          ? `File CSV "${filename}" berhasil diunduh dan siap dibuka di Excel.`
          : `CSV file "${filename}" downloaded and ready for Excel.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal membuat file CSV.',
      });
    }
  };

  const txTypeOptions: { value: ExcelTxTypeFilter; label: string }[] = [
    { value: 'ALL', label: isId ? 'Semua Tipe (Tp)' : 'All Types (Tp)' },
    { value: 'PJ', label: isId ? 'PJ — Penjualan' : 'PJ — Sales' },
    { value: 'PB', label: isId ? 'PB — Pembelian / Restok' : 'PB — Purchases / Restock' },
    { value: 'JU', label: isId ? 'JU — Jurnal Umum / Saldo Awal' : 'JU — General Journal' },
    { value: 'BB', label: isId ? 'BB — Beban Operasional' : 'BB — Operating Expenses' },
    { value: 'AJP', label: isId ? 'AJP — Jurnal Penyesuaian / CKP' : 'AJP — Adjustments' },
    { value: 'KK', label: isId ? 'KK — Kas Kecil' : 'KK — Petty Cash' },
    { value: 'AR', label: isId ? 'AR — Piutang Dagang' : 'AR — Accounts Receivable' },
    { value: 'AP', label: isId ? 'AP — Utang Pemasok & Diskon Beli' : 'AP — Vendor Payables' },
    { value: 'AST', label: isId ? 'AST — Aset Tetap & SDA' : 'AST — Plant Assets' },
    { value: 'MD', label: isId ? 'MD — Modal Pemilik' : 'MD — Owner Capital' },
  ];

  const totalTxCount = useMemo(
    () => ledgerDataset.blocks.reduce((sum, b) => sum + b.rows.length, 0),
    [ledgerDataset.blocks]
  );

  return (
    <div className="space-y-5">
      {/* Header & Download Actions */}
      <div className="bg-white dark:bg-[#111827] rounded-2xl p-5 border border-slate-200 dark:border-[#334155] space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-[#CBD5E1] mb-1">
              <span>{contextTitle || (isId ? 'Ekstraksi Buku Besar & Stok' : 'Ledger & Stock Extraction')}</span>
              <span aria-hidden="true">·</span>
              <span>{isId ? 'Format Akuntansi Standar (0.00)' : 'Standard Accounting Format (0.00)'}</span>
            </div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-[#F1F5F9] tracking-tight flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-emerald-600 dark:text-[#34D399] shrink-0" />
              <span>
                {isId
                  ? 'Extract ke Excel — Buku Besar per Akun & Mutasi Persediaan/HPP'
                  : 'Extract to Excel — General Ledger & Inventory/COGS Movements'}
              </span>
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleDownloadCsv}
              disabled={isDateRangeInvalid || isExporting || isExportingCoa || isExportingStatements}
              className="px-3.5 py-2 text-xs font-semibold bg-white dark:bg-[#0F172A] text-slate-700 dark:text-[#E2E8F0] border border-slate-200 dark:border-[#334155] rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-slate-500 dark:text-[#E2E8F0]" />
              <span>{isId ? 'Unduh CSV (.csv)' : 'Download CSV (.csv)'}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadCoaXlsx}
              disabled={isExporting || isExportingCoa || isExportingStatements}
              className="px-3.5 py-2 text-xs font-bold bg-[#0F172A] hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white border border-slate-700 rounded-lg disabled:opacity-50 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
              <span>
                {isExportingCoa
                  ? isId
                    ? 'Memproses COA...'
                    : 'Exporting COA...'
                  : isId
                  ? 'Extract Bagan Akun (.xlsx)'
                  : 'Extract COA (.xlsx)'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleDownloadStatementsXlsx}
              disabled={isExporting || isExportingCoa || isExportingStatements}
              className="px-3.5 py-2 text-xs font-bold bg-[#ED1C24] hover:bg-[#C81018] text-white rounded-lg disabled:opacity-50 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>
                {isExportingStatements
                  ? isId
                    ? 'Memproses Laporan...'
                    : 'Exporting Statements...'
                  : isId
                  ? 'Extract Laporan & CALK (.xlsx)'
                  : 'Extract Statements & CALK (.xlsx)'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleDownloadXlsx}
              disabled={isDateRangeInvalid || isExporting || isExportingCoa || isExportingStatements}
              className="px-4 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg disabled:opacity-50 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>
                {isExporting
                  ? isId
                    ? 'Memproses Excel...'
                    : 'Generating Excel...'
                  : 'Extract Excel (.xlsx)'}
              </span>
            </button>
          </div>
        </div>

        {/* Collapsible Panduan Pemakaian Singkat */}
        <div className="rounded-xl border border-slate-200 dark:border-[#334155] bg-slate-50 dark:bg-[#0F172A]">
          <button
            type="button"
            onClick={() => setShowGuide(!showGuide)}
            className="w-full px-4 py-2.5 flex items-center justify-between text-left cursor-pointer"
          >
            <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-[#F1F5F9]">
              <BookOpen className="w-4 h-4 text-blue-600 dark:text-[#34D399] shrink-0" />
              <span>
                {isId
                  ? 'Panduan Pemakaian Singkat — Cara Extract & Periksa Buku Besar + Mutasi Stok'
                  : 'Quick User Guide — How to Extract & Audit General Ledger + Inventory/COGS'}
              </span>
            </div>
            {showGuide ? (
              <ChevronUp className="w-4 h-4 text-slate-400 dark:text-[#CBD5E1] shrink-0" />
            ) : (
              <ChevronDown className="w-4 h-4 text-slate-400 dark:text-[#CBD5E1] shrink-0" />
            )}
          </button>

          {showGuide && (
            <div className="px-4 pb-3.5 pt-2 border-t border-slate-200 dark:border-[#334155] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs text-slate-600 dark:text-[#E2E8F0]">
              <div>
                <div className="font-bold text-slate-900 dark:text-[#F1F5F9] mb-0.5">
                  {isId ? '01. Atur Filter Periode & Akun' : '01. Set Period & Account Filters'}
                </div>
                <p className="leading-relaxed">
                  {isId
                    ? 'Pilih rentang tanggal transaksi, cakupan akun, dan tipe dokumen (Tp: PJ, PB, JU, BB, KK, AR). Transaksi sebelum tanggal mulai otomatis dirangkum ke Saldo Awal.'
                    : 'Choose date range, account scope, and document type (Tp). Earlier entries automatically roll into Opening Balance.'}
                </p>
              </div>
              <div>
                <div className="font-bold text-slate-900 dark:text-[#F1F5F9] mb-0.5">
                  {isId ? '02. Periksa Blok Buku Besar' : '02. Review Ledger Account Blocks'}
                </div>
                <p className="leading-relaxed">
                  {isId
                    ? 'Tiap akun menampilkan Saldo Awal, baris mutasi urut tanggal, serta ringkasan Total Debet/Kredit, Saldo Akhir, dan Mutasi (negatif jika Kredit > Debet).'
                    : 'Each account lists Opening Balance, dated mutations, and summary rows: Totals, Ending Balance, and Net Mutation.'}
                </p>
              </div>
              <div>
                <div className="font-bold text-slate-900 dark:text-[#F1F5F9] mb-0.5">
                  {isId ? '03. Cek Mutasi Stok & HPP' : '03. Verify Inventory & COGS Table'}
                </div>
                <p className="leading-relaxed">
                  {isId
                    ? 'Bagian kedua menyajikan Pembelian, HPP, dan Saldo Persediaan (Unit, Harga/Unit, Total) yang selaras dengan akun 1-1004 dan 5-1001.'
                    : 'Section 2 tracks Purchases, COGS, and Running Stock (Units, Unit Cost, Total) matching ledger accounts 1-1004 and 5-1001.'}
                </p>
              </div>
              <div>
                <div className="font-bold text-slate-900 dark:text-[#F1F5F9] mb-0.5">
                  {isId ? '04. Extract ke .xlsx atau .csv' : '04. Extract to .xlsx or .csv'}
                </div>
                <p className="leading-relaxed">
                  {isId
                    ? 'Secara default kedua tabel digabung berurutan dalam satu sheet (bisa diubah ke 2 sheet). Seluruh nominal memakai presisi numerik 0.00 siap hitung di Excel.'
                    : 'Default exports both tables sequentially in one sheet (with 2-sheet option). All amounts keep numeric 0.00 precision.'}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Filter Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 pt-1">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-[#E2E8F0] mb-1">
              {isId ? 'Dari Tanggal' : 'Start Date'}
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#334155] rounded-lg text-slate-900 dark:text-[#F1F5F9] font-mono"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-[#E2E8F0] mb-1">
              {isId ? 'Sampai Tanggal' : 'End Date'}
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#334155] rounded-lg text-slate-900 dark:text-[#F1F5F9] font-mono"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-[#E2E8F0] mb-1">
              {isId ? 'Filter Akun' : 'Account Scope'}
            </label>
            <select
              value={accountScope}
              onChange={(e) => setAccountScope(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#334155] rounded-lg text-slate-900 dark:text-[#F1F5F9] font-medium"
            >
              <option value="ACTIVE">
                {isId ? 'Akun Aktif Bermutasi' : 'Active Accounts Only'}
              </option>
              <option value="ALL">{isId ? 'Semua Akun (COA)' : 'All Accounts (COA)'}</option>
              {data.chartOfAccounts.map((a) => (
                <option key={a.code} value={a.code}>
                  {a.code} · {a.name}{a.isActive === false ? (isId ? ' [Nonaktif]' : ' [Inactive]') : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-[#E2E8F0] mb-1">
              {isId ? 'Tipe Transaksi (Tp)' : 'Transaction Type (Tp)'}
            </label>
            <select
              value={txType}
              onChange={(e) => setTxType(e.target.value as ExcelTxTypeFilter)}
              className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#334155] rounded-lg text-slate-900 dark:text-[#F1F5F9] font-medium"
            >
              {txTypeOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-[#E2E8F0] mb-1">
              {isId ? 'Produk (Mutasi Stok & HPP)' : 'Product (Stock & COGS)'}
            </label>
            <select
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              disabled={!includeInventorySection}
              className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#334155] rounded-lg text-slate-900 dark:text-[#F1F5F9] font-medium disabled:opacity-50"
            >
              <option value="ALL">
                {isId ? 'Semua Sepatu, Sendal & Sol' : 'All Products & Accessories'}
              </option>
              {data.products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.sku} · {p.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-[#E2E8F0] mb-1">
              {isId ? 'Susunan Lembar Kerja' : 'Worksheet Layout'}
            </label>
            <select
              value={sheetLayout}
              onChange={(e) => setSheetLayout(e.target.value as ExcelSheetLayoutMode)}
              className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#334155] rounded-lg text-slate-900 dark:text-[#F1F5F9] font-medium"
            >
              <option value="COMBINED_SINGLE_SHEET">
                {isId ? 'Gabung 1 Sheet Berurutan' : 'Combined Sequential Sheet'}
              </option>
              <option value="SPLIT_TWO_SHEETS">
                {isId ? 'Pisah 2 Sheet (.xlsx)' : 'Split 2 Sheets (.xlsx)'}
              </option>
            </select>
          </div>
        </div>

        {/* Bagan Akun (COA) Filter Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2.5 border-t border-slate-100 dark:border-[#334155]">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-[#E2E8F0] mb-1">
              {isId ? 'Cakupan Bagan Akun (COA)' : 'Chart of Accounts Scope'}
            </label>
            <select
              value={coaScope}
              onChange={(e) =>
                setCoaScope(e.target.value as Exclude<ChartOfAccountsExportScope, 'FILTERED'>)
              }
              className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#334155] rounded-lg text-slate-900 dark:text-[#F1F5F9] font-medium"
            >
              <option value="ALL">
                {isId ? 'Semua Akun Terdaftar' : 'All Registered Accounts'}
              </option>
              <option value="ACTIVE_ONLY">
                {isId ? 'Akun Berstatus Aktif Saja' : 'Active Accounts Only'}
              </option>
              <option value="WITH_ACTIVITY">
                {isId ? 'Akun Bermutasi / Memiliki Saldo' : 'Accounts with Activity'}
              </option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-[#E2E8F0] mb-1">
              {isId ? 'Filter Kategori Bagan Akun' : 'COA Category Filter'}
            </label>
            <select
              value={coaCategoryId}
              onChange={(e) => setCoaCategoryId(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#334155] rounded-lg text-slate-900 dark:text-[#F1F5F9] font-medium"
            >
              <option value="ALL">{isId ? 'Semua Kategori COA' : 'All COA Categories'}</option>
              {coaCategories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.prefix} · {isId ? cat.name : cat.nameEn || cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2 flex flex-wrap items-end justify-between gap-2 pb-1">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-[#E2E8F0] cursor-pointer">
              <input
                type="checkbox"
                checked={includeCoaSheet}
                onChange={(e) => setIncludeCoaSheet(e.target.checked)}
                className="rounded border-slate-300 dark:border-[#334155] text-emerald-600 focus:ring-emerald-500"
              />
              <span>
                {isId
                  ? 'Sertakan Sheet Bagan Akun (COA) di Workbook Utama'
                  : 'Include Chart of Accounts Sheet in Main Workbook'}
              </span>
            </label>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-[#CBD5E1]">
              {coaDataset.totalAccounts} {isId ? 'akun COA' : 'COA accounts'} · {coaDataset.groups.length}{' '}
              {isId ? 'kategori' : 'categories'}
            </span>
          </div>
        </div>

        {/* Secondary Toggle & Metrics Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2.5 border-t border-slate-100 dark:border-[#334155]">
          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-[#E2E8F0] cursor-pointer">
              <input
                type="checkbox"
                checked={includeInventorySection}
                onChange={(e) => setIncludeInventorySection(e.target.checked)}
                className="rounded border-slate-300 dark:border-[#334155] text-emerald-600 focus:ring-emerald-500"
              />
              <span>
                {isId
                  ? 'Sertakan Rincian Mutasi Persediaan & HPP'
                  : 'Include Inventory & COGS Movement Table'}
              </span>
            </label>

            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-[#E2E8F0] hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{isId ? 'Reset Filter' : 'Reset Filters'}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-[#CBD5E1] font-mono tabular-nums">
            <span>
              {ledgerDataset.blocks.length} {isId ? 'akun' : 'accounts'}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {totalTxCount} {isId ? 'baris jurnal' : 'ledger rows'}
            </span>
            {includeInventorySection && (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  {inventoryDataset.rows.length} {isId ? 'mutasi stok' : 'stock movements'}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Validation / Export Feedback Banner */}
        {isDateRangeInvalid && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-[#0F172A] border border-rose-200 dark:border-[#334155] text-rose-800 dark:text-[#F87171] text-xs font-semibold flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              {isId
                ? 'Rentang tanggal tidak valid: "Dari Tanggal" harus lebih kecil atau sama dengan "Sampai Tanggal".'
                : 'Invalid date range: Start Date must be before or equal to End Date.'}
            </span>
          </div>
        )}

        {feedback && !isDateRangeInvalid && (
          <div
            className={`p-3 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
              feedback.type === 'success'
                ? 'bg-emerald-50 dark:bg-[#0F172A] border-emerald-200 dark:border-[#334155] text-emerald-800 dark:text-[#34D399]'
                : 'bg-rose-50 dark:bg-[#0F172A] border-rose-200 dark:border-[#334155] text-rose-800 dark:text-[#F87171]'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-[#34D399]" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600 dark:text-[#F87171]" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}
      </div>

      {/* Live Pratinjau Container */}
      <div className="bg-white dark:bg-[#0F172A] rounded-2xl border border-slate-200 dark:border-[#334155] overflow-hidden">
        {/* Preview Bar */}
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-[#334155] flex flex-wrap items-center justify-between gap-3 bg-slate-50/70 dark:bg-[#111827]">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-[#F1F5F9]">
            <Layers className="w-4 h-4 text-slate-500 dark:text-[#CBD5E1]" />
            <span>
              {isId
                ? 'Pratinjau Hasil Extract Excel (Format Angka 0.00)'
                : 'Live Excel Extract Preview (0.00 Format)'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 dark:bg-[#0F172A] border border-transparent dark:border-[#334155] rounded-lg">
            <button
              type="button"
              onClick={() => setPreviewMode('ALL')}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                previewMode === 'ALL'
                  ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-[#F1F5F9]'
                  : 'text-slate-600 dark:text-[#E2E8F0] hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {isId ? 'Gabungan Berurutan' : 'Combined Sequential'}
            </button>
            <button
              type="button"
              onClick={() => setPreviewMode('LEDGER')}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                previewMode === 'LEDGER'
                  ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-[#F1F5F9]'
                  : 'text-slate-600 dark:text-[#E2E8F0] hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {isId ? 'Buku Besar Saja' : 'Ledger Only'}
            </button>
            {includeInventorySection && (
              <button
                type="button"
                onClick={() => setPreviewMode('INVENTORY')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  previewMode === 'INVENTORY'
                    ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-[#F1F5F9]'
                    : 'text-slate-600 dark:text-[#E2E8F0] hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {isId ? 'Mutasi Stok & HPP Saja' : 'Stock & COGS Only'}
              </button>
            )}
            <button
              type="button"
              onClick={() => setPreviewMode('COA')}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                previewMode === 'COA'
                  ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-[#F1F5F9]'
                  : 'text-slate-600 dark:text-[#E2E8F0] hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {isId ? 'Bagan Akun (COA)' : 'Chart of Accounts'}
            </button>
            <button
              type="button"
              onClick={() => setPreviewMode('STATEMENTS_CALK')}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                previewMode === 'STATEMENTS_CALK'
                  ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-[#F1F5F9]'
                  : 'text-slate-600 dark:text-[#E2E8F0] hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {isId ? 'Laporan & CALK' : 'Statements & CALK'}
            </button>
          </div>
        </div>

        <div className="p-5 sm:p-6 space-y-8">
          {/* BAGIAN 1: BUKU BESAR PER AKUN */}
          {(previewMode === 'ALL' || previewMode === 'LEDGER') && (
            <div className="space-y-5">
              {/* Document Header */}
              <div className="pb-3 border-b border-slate-200 dark:border-[#334155] flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                <div>
                  <h4 className="text-base font-extrabold text-slate-900 dark:text-[#F1F5F9]">
                    {ledgerDataset.title}
                  </h4>
                  <p className="text-xs font-semibold text-slate-600 dark:text-[#E2E8F0] mt-0.5">
                    {ledgerDataset.entityName}
                  </p>
                </div>
                <div className="text-xs text-slate-500 dark:text-[#CBD5E1] font-mono sm:text-right">
                  <div>
                    {isId ? 'Periode' : 'Period'}: {ledgerDataset.periodLabel}
                  </div>
                  <div>
                    {isId ? 'Waktu Extract' : 'Extracted'}: {ledgerDataset.extractedAt}
                  </div>
                </div>
              </div>

              {ledgerDataset.blocks.length === 0 ? (
                <div className="py-10 text-center space-y-3 border border-dashed border-slate-200 dark:border-[#334155] rounded-xl bg-slate-50/40 dark:bg-[#111827]">
                  <p className="text-xs text-slate-500 dark:text-[#E2E8F0]">
                    {isId
                      ? 'Tidak ada mutasi akun yang cocok dengan filter saat ini.'
                      : 'No ledger entries match the current filters.'}
                  </p>
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="px-3 py-1.5 text-xs font-semibold bg-slate-900 dark:bg-[#0F172A] border border-transparent dark:border-[#334155] text-white rounded-lg cursor-pointer"
                  >
                    {isId ? 'Tampilkan Semua Periode' : 'Reset Filters'}
                  </button>
                </div>
              ) : (
                <div className="space-y-6">
                  {ledgerDataset.blocks.map((block) => (
                    <div
                      key={block.accountCode}
                      className="border border-slate-200 dark:border-[#334155] rounded-xl overflow-hidden bg-white dark:bg-[#111827]"
                    >
                      {/* Account Header Banner */}
                      <div className="px-4 py-3 bg-slate-100 dark:bg-[#111827] border-b border-slate-200 dark:border-[#334155] flex flex-wrap items-center justify-between gap-4">
                        <div className="flex items-center gap-3 text-xs font-bold text-slate-900 dark:text-[#F1F5F9]">
                          <span className="font-mono">{block.accountCode}</span>
                          <span>{block.accountName}</span>
                        </div>
                        <span className="text-[11px] font-mono text-slate-500 dark:text-[#CBD5E1] whitespace-nowrap">
                          Normal: {block.normal}
                        </span>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="bg-slate-50 dark:bg-[#0F172A] text-slate-600 dark:text-[#F1F5F9] border-b border-slate-200 dark:border-[#334155] text-[11px] font-bold">
                              <th className="py-2.5 px-3.5 whitespace-nowrap">{isId ? 'Tanggal' : 'Date'}</th>
                              <th className="py-2.5 px-2.5 text-center whitespace-nowrap">Tp</th>
                              <th className="py-2.5 px-3.5 whitespace-nowrap">{isId ? 'No. Ref.' : 'Ref. No.'}</th>
                              <th className="py-2.5 px-3.5 min-w-[240px]">{isId ? 'Keterangan' : 'Description'}</th>
                              <th className="py-2.5 px-2.5 text-center whitespace-nowrap">{isId ? 'No. Dept.' : 'Dept.'}</th>
                              <th className="py-2.5 px-3.5 text-right whitespace-nowrap">{isId ? 'Debet' : 'Debit'}</th>
                              <th className="py-2.5 px-3.5 text-right whitespace-nowrap">{isId ? 'Kredit' : 'Credit'}</th>
                              <th className="py-2.5 px-2.5 text-center whitespace-nowrap">{isId ? 'No. Proyek' : 'Project'}</th>
                              <th className="py-2.5 px-3.5 whitespace-nowrap">{isId ? 'Penginput / Peran' : 'Creator / Role'}</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-[#334155] text-slate-700 dark:text-[#E2E8F0]">
                            {/* Saldo Awal Row */}
                            <tr className="bg-slate-50/50 dark:bg-[#0F172A]/60 italic text-slate-600 dark:text-[#E2E8F0]">
                              <td className="py-2 px-3.5 font-mono whitespace-nowrap">
                                {formatDate(ledgerDataset.startDate)}
                              </td>
                              <td className="py-2 px-2.5 text-center font-mono">SA</td>
                              <td className="py-2 px-3.5 font-mono">-</td>
                              <td className="py-2 px-3.5">{isId ? 'Saldo Awal' : 'Opening Balance'}</td>
                              <td className="py-2 px-2.5 text-center font-mono">-</td>
                              <td className="py-2 px-3.5 text-right font-mono tabular-nums whitespace-nowrap">
                                {formatDecimal2(block.openingDebit)}
                              </td>
                              <td className="py-2 px-3.5 text-right font-mono tabular-nums whitespace-nowrap">
                                {formatDecimal2(block.openingCredit)}
                              </td>
                              <td className="py-2 px-2.5 text-center font-mono">-</td>
                              <td className="py-2 px-3.5 font-mono">-</td>
                            </tr>

                            {/* Transaction Rows */}
                            {block.rows.map((tx, idx) => (
                              <tr
                                key={`${block.accountCode}-${tx.refNo}-${idx}`}
                                className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                              >
                                <td className="py-2 px-3.5 font-mono whitespace-nowrap text-slate-600 dark:text-[#E2E8F0]">
                                  {formatDate(tx.date)}
                                </td>
                                <td className="py-2 px-2.5 text-center font-mono font-semibold text-slate-700 dark:text-[#E2E8F0]">
                                  {tx.tp}
                                </td>
                                <td className="py-2 px-3.5 font-mono text-blue-700 dark:text-[#E2E8F0] whitespace-nowrap">
                                  {tx.refNo}
                                </td>
                                <td className="py-2 px-3.5 text-slate-800 dark:text-[#E2E8F0] leading-relaxed">
                                  {tx.description}
                                </td>
                                <td className="py-2 px-2.5 text-center font-mono text-[11px]">
                                  {tx.deptNo}
                                </td>
                                <td className="py-2 px-3.5 text-right font-mono tabular-nums whitespace-nowrap text-slate-900 dark:text-[#F1F5F9]">
                                  {formatDecimal2(tx.debit)}
                                </td>
                                <td className="py-2 px-3.5 text-right font-mono tabular-nums whitespace-nowrap text-slate-900 dark:text-[#F1F5F9]">
                                  {formatDecimal2(tx.credit)}
                                </td>
                                <td className="py-2 px-2.5 text-center font-mono text-[11px] text-slate-500 dark:text-[#CBD5E1]">
                                  {tx.projectNo}
                                </td>
                                <td className="py-2 px-3.5 text-[11px] text-slate-600 dark:text-[#E2E8F0] whitespace-nowrap">
                                  {tx.createdBy || '-'}
                                </td>
                              </tr>
                            ))}

                            {/* Summary Rows */}
                            <tr className="bg-slate-50 dark:bg-[#0F172A] border-t border-slate-300 dark:border-[#334155] font-semibold">
                              <td colSpan={5} className="py-2 px-3.5 text-right text-slate-700 dark:text-[#E2E8F0]">
                                {isId ? 'Saldo Awal:' : 'Opening Balance:'}
                              </td>
                              <td className="py-2 px-3.5 text-right font-mono tabular-nums whitespace-nowrap dark:text-[#F1F5F9]">
                                {formatDecimal2(block.openingDebit)}
                              </td>
                              <td className="py-2 px-3.5 text-right font-mono tabular-nums whitespace-nowrap dark:text-[#F1F5F9]">
                                {formatDecimal2(block.openingCredit)}
                              </td>
                              <td />
                              <td />
                            </tr>
                            <tr className="bg-slate-50 dark:bg-[#0F172A] font-semibold">
                              <td colSpan={5} className="py-2 px-3.5 text-right text-slate-700 dark:text-[#E2E8F0]">
                                Total:
                              </td>
                              <td className="py-2 px-3.5 text-right font-mono tabular-nums whitespace-nowrap dark:text-[#F1F5F9]">
                                {formatDecimal2(block.totalMutationDebit)}
                              </td>
                              <td className="py-2 px-3.5 text-right font-mono tabular-nums whitespace-nowrap dark:text-[#F1F5F9]">
                                {formatDecimal2(block.totalMutationCredit)}
                              </td>
                              <td />
                              <td />
                            </tr>
                            <tr className="bg-slate-50 dark:bg-[#0F172A] font-bold text-slate-900 dark:text-[#F1F5F9]">
                              <td colSpan={5} className="py-2 px-3.5 text-right">
                                {isId ? 'Saldo Akhir:' : 'Ending Balance:'}
                              </td>
                              <td className="py-2 px-3.5 text-right font-mono tabular-nums whitespace-nowrap">
                                {formatDecimal2(block.endingDebit)}
                              </td>
                              <td className="py-2 px-3.5 text-right font-mono tabular-nums whitespace-nowrap">
                                {formatDecimal2(block.endingCredit)}
                              </td>
                              <td />
                              <td />
                            </tr>
                            <tr className="bg-slate-100/80 dark:bg-[#111827] border-t border-slate-200 dark:border-[#334155] font-bold">
                              <td colSpan={5} className="py-2 px-3.5 text-right text-slate-800 dark:text-[#F1F5F9]">
                                {isId ? 'Mutasi:' : 'Net Mutation:'}
                              </td>
                              <td
                                className={`py-2 px-3.5 text-right font-mono tabular-nums whitespace-nowrap ${
                                  block.netMutation < 0
                                    ? 'text-rose-700 dark:text-[#F87171]'
                                    : 'text-emerald-700 dark:text-[#34D399]'
                                }`}
                              >
                                {formatDecimal2(block.netMutation)}
                              </td>
                              <td className="py-2 px-3.5 text-[11px] font-normal italic text-slate-500 dark:text-[#CBD5E1] whitespace-nowrap">
                                {block.netMutation < 0
                                  ? isId
                                    ? '(Kredit > Debet)'
                                    : '(Credit > Debit)'
                                  : block.netMutation > 0
                                  ? isId
                                    ? '(Debet > Kredit)'
                                    : '(Debit > Credit)'
                                  : '-'}
                              </td>
                              <td />
                              <td />
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* BAGIAN 2: RINCIAN MUTASI PERSEDIAAN & HPP */}
          {includeInventorySection && (previewMode === 'ALL' || previewMode === 'INVENTORY') && (
            <div className="space-y-4 pt-4 border-t-2 border-slate-200 dark:border-[#334155]">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                <div>
                  <h4 className="text-base font-extrabold text-slate-900 dark:text-[#F1F5F9]">
                    {inventoryDataset.title}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-[#E2E8F0] mt-0.5">
                    {inventoryDataset.productScopeLabel}
                  </p>
                </div>
                <div className="text-xs font-mono text-slate-500 dark:text-[#CBD5E1]">
                  {isId ? 'Periode' : 'Period'}: {inventoryDataset.periodLabel}
                </div>
              </div>

              <div className="border border-slate-200 dark:border-[#334155] rounded-xl overflow-hidden bg-white dark:bg-[#111827]">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="text-[11px] font-bold text-slate-900 dark:text-[#F1F5F9] border-b border-slate-200 dark:border-[#334155]">
                        <th
                          colSpan={4}
                          className="py-2.5 px-3.5 text-center bg-slate-100 dark:bg-[#0F172A] border-r border-slate-200 dark:border-[#334155]"
                        >
                          {isId ? 'INFORMASI TRANSAKSI' : 'TRANSACTION INFO'}
                        </th>
                        <th
                          colSpan={3}
                          className="py-2.5 px-3.5 text-center bg-blue-50 dark:bg-[#0F172A] border-r border-slate-200 dark:border-[#334155]"
                        >
                          {isId ? 'PEMBELIAN' : 'PURCHASES'}
                        </th>
                        <th
                          colSpan={3}
                          className="py-2.5 px-3.5 text-center bg-amber-50 dark:bg-[#0F172A] border-r border-slate-200 dark:border-[#334155] dark:text-[#F87171]"
                        >
                          {isId ? 'HARGA POKOK PENJUALAN (HPP)' : 'COGS'}
                        </th>
                        <th
                          colSpan={3}
                          className="py-2.5 px-3.5 text-center bg-emerald-50 dark:bg-[#0F172A] dark:text-[#34D399]"
                        >
                          {isId ? 'PERSEDIAAN / SALDO STOK' : 'INVENTORY BALANCE'}
                        </th>
                      </tr>
                      <tr className="bg-slate-50 dark:bg-[#111827] text-slate-600 dark:text-[#F1F5F9] border-b border-slate-200 dark:border-[#334155] text-[11px] font-bold">
                        <th className="py-2 px-3 whitespace-nowrap">{isId ? 'Tanggal' : 'Date'}</th>
                        <th className="py-2 px-2.5 text-center">Tp</th>
                        <th className="py-2 px-3 whitespace-nowrap">{isId ? 'No. Ref.' : 'Ref. No.'}</th>
                        <th className="py-2 px-3 min-w-[200px] border-r border-slate-200 dark:border-[#334155]">
                          {isId ? 'Barang / Keterangan' : 'Item / Description'}
                        </th>
                        <th className="py-2 px-2.5 text-right">Unit</th>
                        <th className="py-2 px-3 text-right whitespace-nowrap">{isId ? 'Harga/Unit' : 'Unit Cost'}</th>
                        <th className="py-2 px-3 text-right whitespace-nowrap border-r border-slate-200 dark:border-[#334155]">
                          {isId ? 'Total Harga' : 'Total Cost'}
                        </th>
                        <th className="py-2 px-2.5 text-right">Unit</th>
                        <th className="py-2 px-3 text-right whitespace-nowrap">{isId ? 'Harga/Unit' : 'Unit Cost'}</th>
                        <th className="py-2 px-3 text-right whitespace-nowrap border-r border-slate-200 dark:border-[#334155]">
                          {isId ? 'Total Harga' : 'Total Cost'}
                        </th>
                        <th className="py-2 px-2.5 text-right">Unit</th>
                        <th className="py-2 px-3 text-right whitespace-nowrap">{isId ? 'Harga/Unit' : 'Unit Cost'}</th>
                        <th className="py-2 px-3 text-right whitespace-nowrap">{isId ? 'Total Harga' : 'Total Cost'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-[#334155] text-slate-700 dark:text-[#E2E8F0]">
                      {/* Opening Stock Row */}
                      <tr className="bg-slate-50/50 dark:bg-[#0F172A]/60 italic text-slate-600 dark:text-[#E2E8F0]">
                        <td className="py-2 px-3 font-mono whitespace-nowrap">
                          {formatDate(ledgerDataset.startDate)}
                        </td>
                        <td className="py-2 px-2.5 text-center font-mono">SA</td>
                        <td className="py-2 px-3 font-mono whitespace-nowrap">SALDO-AWAL</td>
                        <td className="py-2 px-3 border-r border-slate-200 dark:border-[#334155]">
                          {isId ? 'Saldo Awal Persediaan' : 'Opening Inventory Balance'}
                        </td>
                        <td className="py-2 px-2.5 text-right font-mono tabular-nums">0</td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums">0.00</td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums border-r border-slate-200 dark:border-[#334155]">
                          0.00
                        </td>
                        <td className="py-2 px-2.5 text-right font-mono tabular-nums">0</td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums">0.00</td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums border-r border-slate-200 dark:border-[#334155]">
                          0.00
                        </td>
                        <td className="py-2 px-2.5 text-right font-mono tabular-nums">
                          {formatUnit(inventoryDataset.openingQty)}
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums">
                          {formatDecimal2(inventoryDataset.openingUnitCost)}
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums">
                          {formatDecimal2(inventoryDataset.openingTotalCost)}
                        </td>
                      </tr>

                      {inventoryDataset.rows.map((r, idx) => (
                        <tr
                          key={`${r.refNo}-${r.productId}-${idx}`}
                          className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                        >
                          <td className="py-2 px-3 font-mono whitespace-nowrap text-slate-600 dark:text-[#E2E8F0]">
                            {formatDate(r.date)}
                          </td>
                          <td className="py-2 px-2.5 text-center font-mono font-semibold">{r.tp}</td>
                          <td className="py-2 px-3 font-mono text-blue-700 dark:text-[#E2E8F0] whitespace-nowrap">
                            {r.refNo}
                          </td>
                          <td className="py-2 px-3 border-r border-slate-200 dark:border-[#334155] text-slate-800 dark:text-[#E2E8F0]">
                            {r.productName} ({r.batchCode})
                          </td>
                          <td className="py-2 px-2.5 text-right font-mono tabular-nums">
                            {formatUnit(r.purchaseQty)}
                          </td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums">
                            {formatDecimal2(r.purchaseUnitCost)}
                          </td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums border-r border-slate-200 dark:border-[#334155] text-blue-700 dark:text-[#34D399]">
                            {formatDecimal2(r.purchaseTotalCost)}
                          </td>
                          <td className="py-2 px-2.5 text-right font-mono tabular-nums">
                            {formatUnit(r.cogsQty)}
                          </td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums">
                            {formatDecimal2(r.cogsUnitCost)}
                          </td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums border-r border-slate-200 dark:border-[#334155] text-amber-700 dark:text-[#F87171]">
                            {formatDecimal2(r.cogsTotalCost)}
                          </td>
                          <td className="py-2 px-2.5 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-[#F1F5F9]">
                            {formatUnit(r.stockQty)}
                          </td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums">
                            {formatDecimal2(r.stockUnitCost)}
                          </td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums font-bold text-emerald-700 dark:text-[#34D399]">
                            {formatDecimal2(r.stockTotalCost)}
                          </td>
                        </tr>
                      ))}

                      {/* Total Row */}
                      <tr className="bg-slate-100 dark:bg-[#0F172A] font-bold text-slate-900 dark:text-[#F1F5F9] border-t-2 border-slate-300 dark:border-[#334155]">
                        <td
                          colSpan={4}
                          className="py-2.5 px-3 text-right border-r border-slate-200 dark:border-[#334155]"
                        >
                          {isId
                            ? 'TOTAL MUTASI & SALDO AKHIR PERSEDIAAN:'
                            : 'TOTAL MOVEMENTS & ENDING INVENTORY:'}
                        </td>
                        <td className="py-2.5 px-2.5 text-right font-mono tabular-nums">
                          {formatUnit(inventoryDataset.totalPurchaseQty)}
                        </td>
                        <td className="py-2.5 px-3 text-center font-mono">-</td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums border-r border-slate-200 dark:border-[#334155] text-blue-700 dark:text-[#34D399]">
                          {formatDecimal2(inventoryDataset.totalPurchaseCost)}
                        </td>
                        <td className="py-2.5 px-2.5 text-right font-mono tabular-nums">
                          {formatUnit(inventoryDataset.totalCogsQty)}
                        </td>
                        <td className="py-2.5 px-3 text-center font-mono">-</td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums border-r border-slate-200 dark:border-[#334155] text-amber-700 dark:text-[#F87171]">
                          {formatDecimal2(inventoryDataset.totalCogsCost)}
                        </td>
                        <td className="py-2.5 px-2.5 text-right font-mono tabular-nums">
                          {formatUnit(inventoryDataset.endingQty)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                          {formatDecimal2(inventoryDataset.endingUnitCost)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-emerald-700 dark:text-[#34D399]">
                          {formatDecimal2(inventoryDataset.endingTotalCost)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* BAGIAN 3: REKAPITULASI DISKON PENJUALAN & DISKON PEMBELIAN */}
          {previewMode === 'ALL' && (
            <div className="space-y-3 pt-4 border-t-2 border-slate-200 dark:border-[#334155]">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                <div>
                  <h4 className="text-sm font-extrabold text-slate-900 dark:text-[#F1F5F9]">
                    {isId
                      ? 'REKAPITULASI DISKON PENJUALAN (4-1003) & DISKON PEMBELIAN (5-1002)'
                      : 'SALES DISCOUNT (4-1003) & PURCHASE DISCOUNT (5-1002) RECAP'}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-[#E2E8F0] mt-0.5">
                    {isId
                      ? 'Otomatis disertakan di akhir workbook Excel (.xlsx) & CSV.'
                      : 'Automatically appended to Excel (.xlsx) and CSV exports.'}
                  </p>
                </div>
                <div className="text-xs font-mono text-slate-500 dark:text-[#CBD5E1]">
                  {discountSummary.recentDiscountEvents.length} {isId ? 'event diskon' : 'discount events'}
                </div>
              </div>

              <div className="border border-slate-200 dark:border-[#334155] rounded-xl overflow-x-auto bg-white dark:bg-[#111827]">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-[#0F172A] text-slate-600 dark:text-[#F1F5F9] border-b border-slate-200 dark:border-[#334155] text-[11px] font-bold">
                      <th className="py-2.5 px-4 whitespace-nowrap">{isId ? 'Kategori' : 'Category'}</th>
                      <th className="py-2.5 px-4 whitespace-nowrap">{isId ? 'No. Ref' : 'Ref No.'}</th>
                      <th className="py-2.5 px-4 whitespace-nowrap">{isId ? 'Tanggal' : 'Date'}</th>
                      <th className="py-2.5 px-4 min-w-[220px]">{isId ? 'Pelanggan / Pemasok & Keterangan' : 'Party & Description'}</th>
                      <th className="py-2.5 px-4 text-right whitespace-nowrap">{isId ? 'Bruto' : 'Gross'}</th>
                      <th className="py-2.5 px-4 text-right whitespace-nowrap">{isId ? 'Diskon' : 'Discount'}</th>
                      <th className="py-2.5 px-4 text-right whitespace-nowrap">{isId ? 'Bersih' : 'Net'}</th>
                      <th className="py-2.5 px-4 text-center whitespace-nowrap">COA</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-[#334155] text-slate-700 dark:text-[#E2E8F0]">
                    <tr className="bg-slate-50/70 dark:bg-[#0F172A]/80 font-bold text-slate-900 dark:text-[#F1F5F9]">
                      <td className="py-2.5 px-4 whitespace-nowrap">{isId ? 'RINGKASAN' : 'SUMMARY'}</td>
                      <td className="py-2.5 px-4 font-mono">-</td>
                      <td className="py-2.5 px-4 font-mono">-</td>
                      <td className="py-2.5 px-4">{isId ? 'Total Diskon Penjualan (Dagang + Termin)' : 'Total Sales Discounts'}</td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums whitespace-nowrap">{formatDecimal2(discountSummary.grossSalesBeforeDiscount)}</td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums whitespace-nowrap text-rose-700 dark:text-[#F87171]">{formatDecimal2(discountSummary.glSalesDiscountBalance)}</td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums whitespace-nowrap">{formatDecimal2(discountSummary.netSalesAfterDiscount)}</td>
                      <td className="py-2.5 px-4 text-center font-mono">4-1003</td>
                    </tr>
                    <tr className="bg-slate-50/70 dark:bg-[#0F172A]/80 font-bold text-slate-900 dark:text-[#F1F5F9]">
                      <td className="py-2.5 px-4 whitespace-nowrap">{isId ? 'RINGKASAN' : 'SUMMARY'}</td>
                      <td className="py-2.5 px-4 font-mono">-</td>
                      <td className="py-2.5 px-4 font-mono">-</td>
                      <td className="py-2.5 px-4">{isId ? 'Total Diskon Pembelian (Faktur + Termin)' : 'Total Purchase Discounts'}</td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums whitespace-nowrap">{formatDecimal2(discountSummary.grossPurchasesBeforeDiscount)}</td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums whitespace-nowrap text-emerald-700 dark:text-[#34D399]">{formatDecimal2(discountSummary.glPurchaseDiscountBalance)}</td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums whitespace-nowrap">{formatDecimal2(discountSummary.netPurchasesAfterDiscount)}</td>
                      <td className="py-2.5 px-4 text-center font-mono">5-1002</td>
                    </tr>
                    {discountSummary.recentDiscountEvents.map((ev) => (
                      <tr key={ev.id}>
                        <td className="py-2 px-4 font-semibold text-slate-700 dark:text-[#E2E8F0] whitespace-nowrap">{ev.category}</td>
                        <td className="py-2 px-4 font-mono text-blue-700 dark:text-[#E2E8F0] whitespace-nowrap">{ev.refNo}</td>
                        <td className="py-2 px-4 font-mono text-slate-600 dark:text-[#CBD5E1] whitespace-nowrap">{formatDate(ev.date)}</td>
                        <td className="py-2 px-4 text-slate-800 dark:text-[#E2E8F0]">{ev.partyName} — {ev.description}</td>
                        <td className="py-2 px-4 text-right font-mono tabular-nums whitespace-nowrap">{formatDecimal2(ev.grossAmount)}</td>
                        <td className="py-2 px-4 text-right font-mono tabular-nums whitespace-nowrap">{formatDecimal2(ev.discountAmount)}</td>
                        <td className="py-2 px-4 text-right font-mono tabular-nums whitespace-nowrap">{formatDecimal2(ev.netAmount)}</td>
                        <td className="py-2 px-4 text-center font-mono">{ev.category.startsWith('SALES') ? '4-1003' : '5-1002'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* BAGIAN 4: BAGAN AKUN (CHART OF ACCOUNTS) PER KATEGORI */}
          {(previewMode === 'COA' || (previewMode === 'ALL' && includeCoaSheet)) && (
            <div
              className={`space-y-4 ${
                previewMode === 'ALL' ? 'pt-4 border-t-2 border-slate-200 dark:border-[#334155]' : ''
              }`}
            >
              <div className="pb-3 border-b border-slate-200 dark:border-[#334155] flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                <div>
                  <h4 className="text-base font-extrabold text-slate-900 dark:text-[#F1F5F9]">
                    {coaDataset.title}
                  </h4>
                  <p className="text-xs font-semibold text-slate-600 dark:text-[#E2E8F0] mt-0.5">
                    {coaDataset.entityName}
                  </p>
                </div>
                <div className="text-xs text-slate-500 dark:text-[#CBD5E1] font-mono sm:text-right">
                  <div>
                    {isId ? 'Cakupan' : 'Scope'}: {coaDataset.scopeLabel}
                  </div>
                  <div>
                    {coaDataset.totalAccounts} {isId ? 'akun' : 'accounts'} ·{' '}
                    {coaDataset.groups.length} {isId ? 'kategori' : 'categories'}
                  </div>
                </div>
              </div>

              {coaDataset.groups.length === 0 ? (
                <div className="py-10 text-center space-y-3 border border-dashed border-slate-200 dark:border-[#334155] rounded-xl bg-slate-50/40 dark:bg-[#111827]">
                  <p className="text-xs text-slate-500 dark:text-[#E2E8F0]">
                    {isId
                      ? 'Tidak ada akun pada Bagan Akun yang cocok dengan filter cakupan.'
                      : 'No Chart of Accounts entries match the selected scope.'}
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="border border-slate-200 dark:border-[#334155] rounded-xl overflow-hidden bg-white dark:bg-[#111827]">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="bg-slate-900 text-white border-b border-slate-700 text-[11px] font-bold">
                            <th className="py-2.5 px-3 whitespace-nowrap">{isId ? 'Kode Akun' : 'Code'}</th>
                            <th className="py-2.5 px-3 min-w-[200px]">{isId ? 'Nama Akun' : 'Account Name'}</th>
                            <th className="py-2.5 px-2.5 text-center whitespace-nowrap">{isId ? 'Tipe' : 'Type'}</th>
                            <th className="py-2.5 px-3 text-center whitespace-nowrap">{isId ? 'Saldo Normal' : 'Normal'}</th>
                            <th className="py-2.5 px-2.5 text-center whitespace-nowrap">{isId ? 'Status' : 'Status'}</th>
                            <th className="py-2.5 px-2.5 text-right whitespace-nowrap">{isId ? 'Jml Jurnal' : 'Entries'}</th>
                            <th className="py-2.5 px-3 text-right whitespace-nowrap">{isId ? 'Mutasi Debet' : 'Debit Mut.'}</th>
                            <th className="py-2.5 px-3 text-right whitespace-nowrap">{isId ? 'Mutasi Kredit' : 'Credit Mut.'}</th>
                            <th className="py-2.5 px-3 text-right whitespace-nowrap">{isId ? 'Saldo Terkini' : 'Balance'}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-[#334155] text-slate-700 dark:text-[#E2E8F0]">
                          {coaDataset.groups.map((grp) => (
                            <React.Fragment key={grp.categoryId}>
                              <tr className="bg-slate-100 dark:bg-[#0F172A] border-y border-slate-200 dark:border-[#334155]">
                                <td colSpan={9} className="py-2 px-3 font-bold text-slate-900 dark:text-[#F1F5F9]">
                                  <span className="font-mono">[{grp.categoryPrefix}]</span> {grp.categoryName}{' '}
                                  <span className="font-normal text-slate-500 dark:text-[#CBD5E1]">
                                    ·{' '}
                                    {grp.reportPosition === 'BALANCE_SHEET'
                                      ? isId
                                        ? 'Laporan Posisi Keuangan'
                                        : 'Balance Sheet'
                                      : isId
                                      ? 'Laporan Laba Rugi'
                                      : 'Income Statement'}{' '}
                                    · {grp.accountCount} {isId ? 'akun' : 'accounts'}
                                  </span>
                                </td>
                              </tr>

                              {grp.rows.map((row) => (
                                <tr
                                  key={row.code}
                                  className={`hover:bg-slate-50 dark:hover:bg-slate-800/40 ${
                                    !row.isActive ? 'opacity-65' : ''
                                  }`}
                                >
                                  <td className="py-2 px-3 font-mono font-bold text-slate-900 dark:text-[#F1F5F9] whitespace-nowrap">
                                    {row.code}
                                  </td>
                                  <td className="py-2 px-3 text-slate-800 dark:text-[#E2E8F0]">
                                    {row.name}
                                    {row.isContra && (
                                      <span className="ml-1.5 text-[10px] font-semibold text-amber-700 dark:text-amber-400">
                                        ({isId ? 'Kontra' : 'Contra'})
                                      </span>
                                    )}
                                  </td>
                                  <td className="py-2 px-2.5 text-center font-mono text-[11px]">{row.accountType}</td>
                                  <td className="py-2 px-3 text-center font-mono text-[11px] whitespace-nowrap">
                                    {row.normal === 'DEBIT' ? (isId ? 'Debet' : 'Debit') : isId ? 'Kredit' : 'Credit'}
                                  </td>
                                  <td className="py-2 px-2.5 text-center text-[11px] whitespace-nowrap">
                                    {row.isActive ? (isId ? 'Aktif' : 'Active') : isId ? 'Nonaktif' : 'Inactive'}
                                  </td>
                                  <td className="py-2 px-2.5 text-right font-mono tabular-nums whitespace-nowrap">
                                    {row.txCount}
                                  </td>
                                  <td className="py-2 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                                    {formatDecimal2(row.debitMutation)}
                                  </td>
                                  <td className="py-2 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                                    {formatDecimal2(row.creditMutation)}
                                  </td>
                                  <td className="py-2 px-3 text-right font-mono tabular-nums font-bold text-slate-900 dark:text-[#F1F5F9] whitespace-nowrap">
                                    {formatDecimal2(row.balance)}
                                  </td>
                                </tr>
                              ))}

                              <tr className="bg-slate-50 dark:bg-[#0F172A]/80 font-bold text-slate-900 dark:text-[#F1F5F9] border-t border-slate-200 dark:border-[#334155]">
                                <td colSpan={5} className="py-2 px-3 text-right">
                                  {isId ? `Subtotal [${grp.categoryPrefix}] ${grp.categoryName}` : `Subtotal [${grp.categoryPrefix}] ${grp.categoryName}`}
                                  {grp.hasContraAccounts && (
                                    <span className="ml-1 font-normal text-[11px] text-slate-500 dark:text-[#CBD5E1]">
                                      ({isId ? 'bersih setelah akun kontra' : 'net of contra'})
                                    </span>
                                  )}
                                </td>
                                <td className="py-2 px-2.5 text-right font-mono tabular-nums">{grp.totalTxCount}</td>
                                <td className="py-2 px-3 text-right font-mono tabular-nums">
                                  {formatDecimal2(grp.totalDebitMutation)}
                                </td>
                                <td className="py-2 px-3 text-right font-mono tabular-nums">
                                  {formatDecimal2(grp.totalCreditMutation)}
                                </td>
                                <td className="py-2 px-3 text-right font-mono tabular-nums text-emerald-700 dark:text-[#34D399]">
                                  {formatDecimal2(grp.netCategoryBalance)}
                                </td>
                              </tr>
                            </React.Fragment>
                          ))}

                          <tr className="bg-slate-900 text-white font-bold">
                            <td colSpan={5} className="py-2.5 px-3 text-right">
                              {isId
                                ? `GRAND TOTAL BAGAN AKUN (${coaDataset.totalAccounts} Akun)`
                                : `COA GRAND TOTAL (${coaDataset.totalAccounts} Accounts)`}
                            </td>
                            <td className="py-2.5 px-2.5 text-right font-mono tabular-nums">
                              {coaDataset.totalTxCount}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                              {formatDecimal2(coaDataset.grandTotalDebitMutation)}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                              {formatDecimal2(coaDataset.grandTotalCreditMutation)}
                            </td>
                            <td className="py-2.5 px-3 text-center font-mono text-[11px]">
                              {Math.abs(coaDataset.grandTotalDebitMutation - coaDataset.grandTotalCreditMutation) < 1
                                ? isId
                                  ? 'SEIMBANG (D = K)'
                                  : 'BALANCED (D = C)'
                                : isId
                                ? 'TERFILTER'
                                : 'FILTERED'}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Summary per Account Type */}
                  <div className="border border-slate-200 dark:border-[#334155] rounded-xl overflow-x-auto bg-white dark:bg-[#111827]">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-50 dark:bg-[#0F172A] text-slate-600 dark:text-[#F1F5F9] border-b border-slate-200 dark:border-[#334155] text-[11px] font-bold">
                          <th className="py-2 px-3">{isId ? 'Tipe Akun' : 'Type'}</th>
                          <th className="py-2 px-3">{isId ? 'Kelompok Akun Utama (SAK EMKM)' : 'Primary Group'}</th>
                          <th className="py-2 px-3 text-right">{isId ? 'Jumlah Akun' : 'Accounts'}</th>
                          <th className="py-2 px-3 text-right">{isId ? 'Total Mutasi Debet' : 'Total Debit'}</th>
                          <th className="py-2 px-3 text-right">{isId ? 'Total Mutasi Kredit' : 'Total Credit'}</th>
                          <th className="py-2 px-3 text-right">{isId ? 'Saldo Bersih Kelompok' : 'Net Balance'}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-[#334155] text-slate-700 dark:text-[#E2E8F0]">
                        {coaDataset.typeSummaries.map((ts) => (
                          <tr key={ts.accountType}>
                            <td className="py-2 px-3 font-mono font-bold text-slate-900 dark:text-[#F1F5F9]">
                              {ts.accountType}
                            </td>
                            <td className="py-2 px-3">{ts.label}</td>
                            <td className="py-2 px-3 text-right font-mono tabular-nums">{ts.accountCount}</td>
                            <td className="py-2 px-3 text-right font-mono tabular-nums">
                              {formatDecimal2(ts.totalDebitMutation)}
                            </td>
                            <td className="py-2 px-3 text-right font-mono tabular-nums">
                              {formatDecimal2(ts.totalCreditMutation)}
                            </td>
                            <td className="py-2 px-3 text-right font-mono tabular-nums font-bold text-slate-900 dark:text-[#F1F5F9]">
                              {formatDecimal2(ts.netTypeBalance)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* BAGIAN 5: LAPORAN KEUANGAN SAK EMKM & CALK (MULTI-SHEET PREVIEW) */}
          {previewMode === 'STATEMENTS_CALK' && (
            <div className="space-y-6">
              <div className="pb-3 border-b border-slate-200 dark:border-[#334155] flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                <div>
                  <h4 className="text-base font-extrabold text-slate-900 dark:text-[#F1F5F9]">
                    {calkDataset.reportTitle}
                  </h4>
                  <p className="text-xs font-semibold text-slate-600 dark:text-[#E2E8F0] mt-0.5">
                    {calkDataset.entityName} · {calkDataset.currencyLabel}
                  </p>
                </div>
                <div className="text-xs text-slate-500 dark:text-[#CBD5E1] font-mono sm:text-right">
                  <div>
                    {isId ? 'Periode' : 'Period'}: {calkDataset.periodLabel}
                  </div>
                  <div>
                    {isId ? 'Format Excel: 4 Sheet (Laba Rugi, Perubahan Ekuitas, Posisi Keuangan, CALK)' : 'Excel Format: 4 Sheets'} ·{' '}
                    {calkDataset.notes.length} {isId ? 'Catatan' : 'Notes'}
                  </div>
                </div>
              </div>

              {/* Ringkasan 3 Laporan Utama */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl border border-slate-200 dark:border-[#334155] bg-slate-50/40 dark:bg-[#111827] space-y-2 text-xs">
                  <div className="font-bold text-slate-900 dark:text-[#F1F5F9] pb-1.5 border-b border-slate-200 dark:border-[#334155]">
                    {isId ? 'Sheet 1: Laba Rugi' : 'Sheet 1: Income Statement'}
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-600 dark:text-[#E2E8F0]">{isId ? 'Pendapatan Bersih' : 'Net Revenue'}</span>
                    <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-[#F1F5F9]">
                      {formatDecimal2(calkDataset.statements.incomeStatement.totalRevenue)}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-600 dark:text-[#E2E8F0]">{isId ? 'Beban Pokok (HPP)' : 'COGS'}</span>
                    <span className="font-mono tabular-nums text-amber-700 dark:text-[#F87171]">
                      ({formatDecimal2(calkDataset.statements.incomeStatement.totalCOGS)})
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-600 dark:text-[#E2E8F0]">{isId ? 'Beban Operasional' : 'Operating Expenses'}</span>
                    <span className="font-mono tabular-nums text-rose-700 dark:text-[#F87171]">
                      ({formatDecimal2(calkDataset.statements.incomeStatement.totalExpenses)})
                    </span>
                  </div>
                  <div className="flex justify-between gap-2 pt-1.5 border-t border-slate-200 dark:border-[#334155] font-bold">
                    <span className="text-slate-900 dark:text-[#F1F5F9]">{isId ? 'Laba Bersih' : 'Net Income'}</span>
                    <span className="font-mono tabular-nums text-emerald-700 dark:text-[#34D399]">
                      {formatDecimal2(calkDataset.statements.incomeStatement.netIncome)}
                    </span>
                  </div>
                </div>

                <div className="p-4 rounded-xl border border-slate-200 dark:border-[#334155] bg-slate-50/40 dark:bg-[#111827] space-y-2 text-xs">
                  <div className="font-bold text-slate-900 dark:text-[#F1F5F9] pb-1.5 border-b border-slate-200 dark:border-[#334155]">
                    {isId ? 'Sheet 2: Perubahan Ekuitas' : 'Sheet 2: Changes in Equity'}
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-600 dark:text-[#E2E8F0]">{isId ? 'Total Modal Disetor' : 'Paid-in Capital'}</span>
                    <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-[#F1F5F9]">
                      {formatDecimal2(
                        calkDataset.statements.equityStatement.totalPaidInCapital ??
                          calkDataset.statements.equityStatement.initialCapital +
                            (calkDataset.statements.equityStatement.additionalCapital || 0)
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-600 dark:text-[#E2E8F0]">{isId ? 'Laba Ditahan Awal' : 'Beg. Retained'}</span>
                    <span className="font-mono tabular-nums text-slate-900 dark:text-[#F1F5F9]">
                      {formatDecimal2(calkDataset.statements.equityStatement.initialRetained)}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-600 dark:text-[#E2E8F0]">{isId ? 'Prive Pemilik' : 'Drawings'}</span>
                    <span className="font-mono tabular-nums text-rose-700 dark:text-[#F87171]">
                      ({formatDecimal2(calkDataset.statements.equityStatement.prive)})
                    </span>
                  </div>
                  <div className="flex justify-between gap-2 pt-1.5 border-t border-slate-200 dark:border-[#334155] font-bold">
                    <span className="text-slate-900 dark:text-[#F1F5F9]">{isId ? 'Total Ekuitas Akhir' : 'Ending Equity'}</span>
                    <span className="font-mono tabular-nums text-blue-700 dark:text-[#34D399]">
                      {formatDecimal2(calkDataset.statements.equityStatement.totalEquity)}
                    </span>
                  </div>
                </div>

                <div className="p-4 rounded-xl border border-slate-200 dark:border-[#334155] bg-slate-50/40 dark:bg-[#111827] space-y-2 text-xs">
                  <div className="font-bold text-slate-900 dark:text-[#F1F5F9] pb-1.5 border-b border-slate-200 dark:border-[#334155]">
                    {isId ? 'Sheet 3: Posisi Keuangan' : 'Sheet 3: Balance Sheet'}
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-600 dark:text-[#E2E8F0]">{isId ? 'Total Aset' : 'Total Assets'}</span>
                    <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-[#F1F5F9]">
                      {formatDecimal2(calkDataset.statements.balanceSheet.totalAssets)}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-600 dark:text-[#E2E8F0]">{isId ? 'Total Liabilitas' : 'Total Liabilities'}</span>
                    <span className="font-mono tabular-nums text-slate-900 dark:text-[#F1F5F9]">
                      {formatDecimal2(calkDataset.statements.balanceSheet.totalLiabilities)}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-600 dark:text-[#E2E8F0]">{isId ? 'Total Ekuitas' : 'Total Equity'}</span>
                    <span className="font-mono tabular-nums text-slate-900 dark:text-[#F1F5F9]">
                      {formatDecimal2(calkDataset.statements.balanceSheet.equity)}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2 pt-1.5 border-t border-slate-200 dark:border-[#334155] font-bold">
                    <span className="text-slate-900 dark:text-[#F1F5F9]">{isId ? 'Status Neraca' : 'Balance Status'}</span>
                    <span
                      className={`font-mono ${
                        calkDataset.statements.balanceSheet.isBalanced
                          ? 'text-emerald-700 dark:text-[#34D399]'
                          : 'text-rose-700 dark:text-[#F87171]'
                      }`}
                    >
                      {calkDataset.statements.balanceSheet.isBalanced
                        ? isId
                          ? 'SEIMBANG'
                          : 'BALANCED'
                        : isId
                        ? 'SELISIH'
                        : 'UNBALANCED'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Pratinjau Sheet 4: Catatan Atas Laporan Keuangan (CALK) */}
              <div className="space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-[#CBD5E1]">
                  {isId
                    ? `Sheet 4: Pratinjau Catatan Atas Laporan Keuangan (${calkDataset.notes.length} Catatan)`
                    : `Sheet 4: Notes to Financial Statements Preview (${calkDataset.notes.length} Notes)`}
                </div>
                <div className="space-y-3">
                  {calkDataset.notes.map((note) => (
                    <div
                      key={note.key}
                      className="rounded-xl border border-slate-200 dark:border-[#334155] bg-white dark:bg-[#111827] p-4 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-1.5 border-b border-slate-100 dark:border-[#334155]">
                        <h5 className="text-xs font-bold text-slate-900 dark:text-[#F1F5F9]">
                          <span className="font-mono text-[#ED1C24] mr-1.5">
                            {isId ? `Catatan ${note.noteNumber}.` : `Note ${note.noteNumber}.`}
                          </span>
                          {note.title}
                        </h5>
                        <span className="text-[11px] font-mono text-slate-500 dark:text-[#CBD5E1]">
                          {note.tables.length > 0
                            ? `${note.tables.length} ${isId ? 'tabel rincian' : 'tables'}`
                            : isId
                            ? 'Narasi pengungkapan'
                            : 'Narrative'}
                        </span>
                      </div>
                      <p className="text-xs leading-relaxed text-slate-700 dark:text-[#E2E8F0] whitespace-pre-line">
                        {note.effectiveNarrative}
                      </p>
                      {note.tables.map((tbl, tIdx) => {
                        const numSet = new Set(tbl.numericColIndices || []);
                        const intSet = new Set(tbl.integerColIndices || []);
                        return (
                          <div
                            key={`${note.key}-prev-${tIdx}`}
                            className="rounded-lg border border-slate-200 dark:border-[#334155] overflow-hidden"
                          >
                            <div className="px-3 py-1.5 bg-slate-100 dark:bg-[#0F172A] border-b border-slate-200 dark:border-[#334155] text-[11px] font-bold text-slate-800 dark:text-[#F1F5F9]">
                              {tbl.title}
                            </div>
                            <div className="overflow-x-auto">
                              <table className="w-full text-left text-xs border-collapse">
                                <thead>
                                  <tr className="bg-slate-50 dark:bg-[#0F172A] text-slate-600 dark:text-[#CBD5E1] border-b border-slate-200 dark:border-[#334155] text-[11px] font-bold">
                                    {tbl.headers.map((h, hIdx) => (
                                      <th
                                        key={hIdx}
                                        className={`py-1.5 px-3 whitespace-nowrap ${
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
                                      {r.map((val, cIdx) => {
                                        const isNum = typeof val === 'number';
                                        return (
                                          <td
                                            key={cIdx}
                                            className={`py-1.5 px-3 ${
                                              isNum
                                                ? 'text-right font-mono tabular-nums whitespace-nowrap'
                                                : 'text-left'
                                            }`}
                                          >
                                            {isNum
                                              ? intSet.has(cIdx)
                                                ? formatUnit(val)
                                                : formatDecimal2(val)
                                              : val}
                                          </td>
                                        );
                                      })}
                                    </tr>
                                  ))}
                                  {tbl.totalRow && tbl.totalRow.length > 0 && (
                                    <tr className="bg-slate-50 dark:bg-[#0F172A] font-bold text-slate-900 dark:text-[#F1F5F9]">
                                      {tbl.totalRow.map((totVal, cIdx) => {
                                        const isNum = typeof totVal === 'number';
                                        return (
                                          <td
                                            key={cIdx}
                                            className={`py-1.5 px-3 ${
                                              isNum
                                                ? 'text-right font-mono tabular-nums whitespace-nowrap'
                                                : 'text-left'
                                            }`}
                                          >
                                            {isNum
                                              ? intSet.has(cIdx)
                                                ? formatUnit(totVal)
                                                : formatDecimal2(totVal)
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
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
