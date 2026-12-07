import React, { useState, useMemo } from 'react';
import {
  Plus,
  Sparkles,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  Trash2,
  ArrowRightLeft,
  BookOpen,
  Scale,
  Wallet,
  Users,
  Code2,
  Copy,
  Check,
  UploadCloud,
  RotateCcw,
  Layers,
} from 'lucide-react';
import {
  ERPData,
  SingleEntryActivityType,
  SingleEntryPaymentAccount,
  SingleEntryTransaction,
} from '../types/erp';
import { erpService, formatDate } from '../services/erpStore';
import { useApp } from '../context/AppContext';
import {
  buildSimplifiedCoACatalog,
  computeSingleEntryAutoPosted,
  convertSingleEntryRowToDoubleEntry,
  getSimplifiedCoAForActivity,
  getSimulation15Transactions,
  getSingleEntryFormulaDocs,
  SINGLE_ENTRY_ACTIVITY_OPTIONS,
  SINGLE_ENTRY_PAYMENT_ACCOUNTS,
} from '../services/singleEntryEngine';
import { downloadSingleEntryExcelWorkbook } from '../utils/singleEntryExcelExporter';

interface SingleEntryWorkspaceProps {
  data: ERPData;
  onRefreshData?: () => void;
}

type WorkspaceTab =
  | 'buku_harian'
  | 'jurnal_double_entry'
  | 'neraca_saldo_ledger'
  | 'coa_sederhana'
  | 'piutang_utang_kas'
  | 'laporan_keuangan'
  | 'rumus_excel';

export const SingleEntryWorkspace: React.FC<SingleEntryWorkspaceProps> = ({
  data,
  onRefreshData,
}) => {
  const { formatCurrency, hasPermission } = useApp();
  const canSyncMainLedger = hasPermission('MANAGE_MANUAL_JOURNAL_VOID');

  const rows: SingleEntryTransaction[] = data.singleEntryTransactions || [];

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('buku_harian');
  const [selectedLedgerCode, setSelectedLedgerCode] = useState<string>('1-1002');
  const [copiedFormulaId, setCopiedFormulaId] = useState<string | null>(null);
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const [syncNotice, setSyncNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  // Quick 1-Row Single-Entry Form State
  const coaCatalog = useMemo(
    () => buildSimplifiedCoACatalog(data.chartOfAccounts),
    [data.chartOfAccounts]
  );

  const [activityType, setActivityType] = useState<SingleEntryActivityType>('Pemasukan');
  const filteredPosOptions = useMemo(
    () => getSimplifiedCoAForActivity(coaCatalog, activityType),
    [coaCatalog, activityType]
  );

  const [posAccountCode, setPosAccountCode] = useState<string>('4-1001');
  const [paymentAccount, setPaymentAccount] = useState<SingleEntryPaymentAccount>('Kas di Bank');
  const [targetCashAccount, setTargetCashAccount] =
    useState<Exclude<SingleEntryPaymentAccount, 'Non-Kas/Kredit'>>('Kas Kecil');
  const [date, setDate] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [partyName, setPartyName] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [amountInput, setAmountInput] = useState<string>('');
  const [discountInput, setDiscountInput] = useState<string>('');
  const [feeInput, setFeeInput] = useState<string>('');

  const autoPosted = useMemo(
    () => computeSingleEntryAutoPosted(rows, data.chartOfAccounts),
    [rows, data.chartOfAccounts]
  );

  const formulaDocs = useMemo(() => getSingleEntryFormulaDocs(), []);

  const nextRefNo = useMemo(() => {
    const num = rows.length + 1;
    return `SE-${String(num).padStart(3, '0')}`;
  }, [rows.length]);

  const activeActivityMeta = useMemo(
    () => SINGLE_ENTRY_ACTIVITY_OPTIONS.find((a) => a.value === activityType)!,
    [activityType]
  );

  const handleActivityChange = (nextAct: SingleEntryActivityType) => {
    setActivityType(nextAct);
    const meta = SINGLE_ENTRY_ACTIVITY_OPTIONS.find((a) => a.value === nextAct);
    if (meta) {
      setPaymentAccount(meta.defaultPayment);
    }
    const candidates = getSimplifiedCoAForActivity(coaCatalog, nextAct);
    if (candidates.length > 0 && !candidates.some((c) => c.accountCode === posAccountCode)) {
      setPosAccountCode(candidates[0].accountCode);
    }
  };

  // Live 1-line Double-Entry preview as user types
  const draftJournalPreview = useMemo(() => {
    const parsedAmt = Math.max(0, Math.round(Number(amountInput) || 0));
    if (parsedAmt <= 0) return null;
    const posItem = coaCatalog.find((c) => c.accountCode === posAccountCode);
    const draftRow: SingleEntryTransaction = {
      id: 'DRAFT',
      refNo: nextRefNo,
      date,
      activityType,
      posAccountCode,
      posAccountLabel: posItem?.label || posAccountCode,
      paymentAccount,
      targetCashAccount: activityType === 'Mutasi Kas/Bank' ? targetCashAccount : undefined,
      description: description || 'Pratinjau Transaksi',
      partyName: partyName || 'Umum',
      amountIn: activeActivityMeta.primarySide === 'IN' ? parsedAmt : 0,
      amountOut: activeActivityMeta.primarySide === 'OUT' ? parsedAmt : 0,
      discountAmount: Math.max(0, Math.round(Number(discountInput) || 0)),
      feeOrFreightAmount: Math.max(0, Math.round(Number(feeInput) || 0)),
    };
    return convertSingleEntryRowToDoubleEntry(draftRow, data.chartOfAccounts);
  }, [
    amountInput,
    discountInput,
    feeInput,
    coaCatalog,
    posAccountCode,
    nextRefNo,
    date,
    activityType,
    paymentAccount,
    targetCashAccount,
    description,
    partyName,
    activeActivityMeta.primarySide,
    data.chartOfAccounts,
  ]);

  const handleAddSingleEntryRow = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmt = Math.max(0, Math.round(Number(amountInput) || 0));
    if (parsedAmt <= 0) {
      setSyncNotice({ type: 'error', text: 'Nominal transaksi harus lebih besar dari Rp 0.' });
      return;
    }
    const posItem = coaCatalog.find((c) => c.accountCode === posAccountCode);
    const newRow: SingleEntryTransaction = {
      id: `SE-${Date.now()}`,
      refNo: nextRefNo,
      date,
      activityType,
      posAccountCode,
      posAccountLabel: posItem?.label || posAccountCode,
      paymentAccount,
      targetCashAccount: activityType === 'Mutasi Kas/Bank' ? targetCashAccount : undefined,
      description: description.trim() || `${activityType} · ${posItem?.label || posAccountCode}`,
      partyName: partyName.trim() || 'Umum / Internal',
      amountIn: activeActivityMeta.primarySide === 'IN' ? parsedAmt : 0,
      amountOut: activeActivityMeta.primarySide === 'OUT' ? parsedAmt : 0,
      discountAmount: Math.max(0, Math.round(Number(discountInput) || 0)),
      feeOrFreightAmount: Math.max(0, Math.round(Number(feeInput) || 0)),
      syncedToMainLedger: false,
    };
    erpService.saveSingleEntryTransactions([...rows, newRow]);
    setAmountInput('');
    setDiscountInput('');
    setFeeInput('');
    setDescription('');
    setSyncNotice({
      type: 'success',
      text: `Baris ${newRow.refNo} tersimpan & langsung dikonversi menjadi Jurnal Double-Entry seimbang.`,
    });
    onRefreshData?.();
  };

  const handleLoadSimulation15 = () => {
    const simRows = getSimulation15Transactions();
    erpService.saveSingleEntryTransactions(simRows);
    setSyncNotice({
      type: 'success',
      text: '15 transaksi simulasi lengkap (SE-001 s.d. SE-015) berhasil dimuat dengan Neraca Seimbang Rp 137.000.000 (Selisih Rp 0).',
    });
    onRefreshData?.();
  };

  const handleDeleteRow = (id: string) => {
    const next = rows.filter((r) => r.id !== id);
    erpService.saveSingleEntryTransactions(next);
    onRefreshData?.();
  };

  const handleClearRows = () => {
    erpService.saveSingleEntryTransactions([]);
    setSyncNotice(null);
    onRefreshData?.();
  };

  const handleSyncToMainLedger = () => {
    if (autoPosted.journals.length === 0) {
      setSyncNotice({ type: 'error', text: 'Belum ada transaksi Single-Entry untuk diposting.' });
      return;
    }
    try {
      const res = erpService.syncSingleEntryJournalsToMainLedger(autoPosted.journals);
      setSyncNotice({
        type: 'success',
        text: `Berhasil memposting jurnal Double-Entry ke Buku Besar utama ERP (${res.postedCount} baru, ${res.updatedCount} diperbarui).`,
      });
      onRefreshData?.();
    } catch (err) {
      setSyncNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal sinkronisasi ke Buku Besar utama.',
      });
    }
  };

  const handleRemoveSyncedFromMainLedger = () => {
    try {
      const removed = erpService.clearSyncedSingleEntryJournals();
      setSyncNotice({
        type: 'success',
        text: `${removed} jurnal hasil sinkronisasi Single-Entry dihapus dari Buku Besar utama.`,
      });
      onRefreshData?.();
    } catch (err) {
      setSyncNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal membersihkan jurnal sinkronisasi.',
      });
    }
  };

  const handleDownloadExcel = async () => {
    setIsExporting(true);
    setExportStatus(null);
    try {
      const targetRows = rows.length > 0 ? rows : getSimulation15Transactions();
      const res = await downloadSingleEntryExcelWorkbook(targetRows, data.chartOfAccounts);
      setExportStatus(`File "${res.filename}" (${res.rowCount} baris transaksi + 6 sheet rumus aktif) diunduh.`);
    } catch (err) {
      setSyncNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal membuat file Excel.',
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handleCopyFormula = async (id: string, formula: string) => {
    try {
      await navigator.clipboard.writeText(formula);
      setCopiedFormulaId(id);
      setTimeout(() => setCopiedFormulaId(null), 1800);
    } catch {
      setCopiedFormulaId(null);
    }
  };

  const selectedLedgerData =
    autoPosted.ledgerByAccount[selectedLedgerCode] ||
    Object.values(autoPosted.ledgerByAccount)[0];

  const groupedCoaCatalog = useMemo(() => {
    const map = new Map<string, typeof coaCatalog>();
    for (const item of coaCatalog) {
      if (!map.has(item.group)) map.set(item.group, []);
      map.get(item.group)!.push(item);
    }
    return Array.from(map.entries());
  }, [coaCatalog]);

  return (
    <div className="space-y-5">
      {/* Top Banner & Primary Controls */}
      <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#334155] rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-bold text-slate-900 dark:text-[#F1F5F9] tracking-tight">
                Mode Input Single-Entry &rarr; Output Double-Entry Penuh
              </h3>
              {rows.length > 0 && (
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-bold border whitespace-nowrap ${
                    autoPosted.balanceSheet.isBalanced && autoPosted.isJournalBalanced
                      ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-[#34D399] border-emerald-200 dark:border-emerald-800/70'
                      : 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-[#F87171] border-rose-200 dark:border-rose-800/70'
                  }`}
                >
                  {autoPosted.balanceSheet.isBalanced ? (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {autoPosted.balanceSheet.isBalanced
                      ? `Neraca Balance · Selisih ${formatCurrency(0)}`
                      : `Selisih ${formatCurrency(autoPosted.balanceSheet.difference)}`}
                  </span>
                </span>
              )}
            </div>
            <p className="text-xs text-slate-600 dark:text-[#E2E8F0] mt-1">
              Input harian cukup 1 baris tanpa memilih Debit/Kredit. Sistem otomatis membentuk Jurnal Double-Entry (Debit = Kredit), Neraca Saldo CoA, Buku Besar, Kartu Piutang/Utang, dan Laporan Keuangan Seimbang.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleLoadSimulation15}
              className="px-3 py-2 text-xs font-bold text-white bg-[#ED1C24] hover:bg-[#C81018] rounded-lg inline-flex items-center gap-1.5 shadow-xs cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Muat Simulasi 15 Transaksi</span>
            </button>
            <button
              type="button"
              disabled={isExporting}
              onClick={handleDownloadExcel}
              className="px-3 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 rounded-lg inline-flex items-center gap-1.5 shadow-xs cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>{isExporting ? 'Menyiapkan .xlsx...' : 'Unduh Excel (.xlsx) Berumus'}</span>
            </button>
            {canSyncMainLedger && rows.length > 0 && (
              <button
                type="button"
                onClick={handleSyncToMainLedger}
                className="px-3 py-2 text-xs font-bold text-slate-800 dark:text-[#F1F5F9] bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-[#334155] rounded-lg inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
              >
                <UploadCloud className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                <span>Posting ke Jurnal Utama ERP</span>
              </button>
            )}
            {rows.length > 0 && (
              <button
                type="button"
                onClick={handleClearRows}
                className="px-2.5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-[#F87171] hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                title="Kosongkan baris Single-Entry"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        {/* Feedback / Export Banner */}
        {(syncNotice || exportStatus) && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#111827] border border-slate-200 dark:border-[#334155] text-xs">
            <div className="flex items-center gap-2 text-slate-800 dark:text-[#E2E8F0]">
              {syncNotice?.type === 'error' ? (
                <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-[#F87171] shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-[#34D399] shrink-0" />
              )}
              <span>{syncNotice?.text || exportStatus}</span>
            </div>
            {canSyncMainLedger && rows.some((r) => r.syncedToMainLedger) && (
              <button
                type="button"
                onClick={handleRemoveSyncedFromMainLedger}
                className="text-[11px] font-semibold text-rose-600 dark:text-[#F87171] hover:underline cursor-pointer whitespace-nowrap shrink-0"
              >
                Cabut Sinkronisasi dari Jurnal Utama
              </button>
            )}
          </div>
        )}

        {/* Quick KPI Strip (4 core figures) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#111827] border border-slate-200 dark:border-[#334155]">
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Baris Input Single-Entry
            </div>
            <div className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-[#F1F5F9] mt-0.5">
              {rows.length} transaksi &rarr; {autoPosted.journals.reduce((s, j) => s + j.lines.length, 0)} baris jurnal
            </div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#111827] border border-slate-200 dark:border-[#334155]">
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Total Saldo Kas & Bank
            </div>
            <div className="text-base font-bold font-mono tabular-nums text-emerald-700 dark:text-[#34D399] mt-0.5">
              {formatCurrency(autoPosted.totalCashBalance)}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#111827] border border-slate-200 dark:border-[#334155]">
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Laba Bersih (Double-Entry)
            </div>
            <div
              className={`text-base font-bold font-mono tabular-nums mt-0.5 ${
                autoPosted.incomeStatement.netIncome >= 0
                  ? 'text-emerald-700 dark:text-[#34D399]'
                  : 'text-rose-700 dark:text-[#F87171]'
              }`}
            >
              {formatCurrency(autoPosted.incomeStatement.netIncome)}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#111827] border border-slate-200 dark:border-[#334155]">
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Total Aset = Liabilitas + Ekuitas
            </div>
            <div className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-[#F1F5F9] mt-0.5">
              {formatCurrency(autoPosted.balanceSheet.totalAssets)}
            </div>
          </div>
        </div>
      </div>

      {/* Quick 1-Row Input Form */}
      <form
        onSubmit={handleAddSingleEntryRow}
        className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#334155] rounded-2xl p-5 shadow-xs space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">
              Input Cepat 1 Baris ({nextRefNo})
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {activeActivityMeta.hint}
            </p>
          </div>
          <span className="font-mono text-xs font-semibold text-slate-600 dark:text-[#E2E8F0]">
            CoA Terhubung: {data.chartOfAccounts.filter((a) => a.isActive !== false).length} akun aktif
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-[#E2E8F0] mb-1">
              Tanggal
            </label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-2.5 py-2 text-xs bg-white dark:bg-[#111827] border border-slate-200 dark:border-[#334155] rounded-lg text-slate-900 dark:text-[#F1F5F9] focus:outline-blue-500"
            />
          </div>

          <div className="lg:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-[#E2E8F0] mb-1">
              Jenis Aktivitas / Tipe Transaksi
            </label>
            <select
              value={activityType}
              onChange={(e) => handleActivityChange(e.target.value as SingleEntryActivityType)}
              className="w-full px-2.5 py-2 text-xs font-semibold bg-white dark:bg-[#111827] border border-slate-200 dark:border-[#334155] rounded-lg text-slate-900 dark:text-[#F1F5F9] focus:outline-blue-500"
            >
              {SINGLE_ENTRY_ACTIVITY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-[#E2E8F0] mb-1">
              Pos Akun / Kategori Utama (Bagan Akun)
            </label>
            <select
              value={posAccountCode}
              onChange={(e) => setPosAccountCode(e.target.value)}
              className="w-full px-2.5 py-2 text-xs font-semibold bg-white dark:bg-[#111827] border border-slate-200 dark:border-[#334155] rounded-lg text-slate-900 dark:text-[#F1F5F9] focus:outline-blue-500"
            >
              {filteredPosOptions.map((item) => (
                <option key={item.id} value={item.accountCode}>
                  {item.accountCode} &middot; {item.label} ({item.group})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-[#E2E8F0] mb-1">
              {activityType === 'Mutasi Kas/Bank' ? 'Dari Akun Kas (Sumber)' : 'Akun Kas / Metode'}
            </label>
            <select
              value={paymentAccount}
              onChange={(e) => setPaymentAccount(e.target.value as SingleEntryPaymentAccount)}
              className="w-full px-2.5 py-2 text-xs font-semibold bg-white dark:bg-[#111827] border border-slate-200 dark:border-[#334155] rounded-lg text-slate-900 dark:text-[#F1F5F9] focus:outline-blue-500"
            >
              {SINGLE_ENTRY_PAYMENT_ACCOUNTS.map((acc) => (
                <option key={acc} value={acc}>
                  {acc}
                </option>
              ))}
            </select>
          </div>

          {activityType === 'Mutasi Kas/Bank' && (
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-[#E2E8F0] mb-1">
                Ke Akun Kas (Tujuan)
              </label>
              <select
                value={targetCashAccount}
                onChange={(e) =>
                  setTargetCashAccount(
                    e.target.value as Exclude<SingleEntryPaymentAccount, 'Non-Kas/Kredit'>
                  )
                }
                className="w-full px-2.5 py-2 text-xs font-semibold bg-white dark:bg-[#111827] border border-slate-200 dark:border-[#334155] rounded-lg text-slate-900 dark:text-[#F1F5F9] focus:outline-blue-500"
              >
                <option value="Kas Kecil">Kas Kecil (1-1007)</option>
                <option value="Kas di Bank">Kas di Bank (1-1002)</option>
                <option value="Kas di Tangan">Kas di Tangan (1-1001)</option>
              </select>
            </div>
          )}

          <div className={activityType === 'Mutasi Kas/Bank' ? 'lg:col-span-1' : 'lg:col-span-2'}>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-[#E2E8F0] mb-1">
              Nama Pihak Terkait (Customer / Vendor)
            </label>
            <input
              type="text"
              value={partyName}
              onChange={(e) => setPartyName(e.target.value)}
              placeholder="Misal: Komunitas Lari / PT Footgear"
              className="w-full px-2.5 py-2 text-xs bg-white dark:bg-[#111827] border border-slate-200 dark:border-[#334155] rounded-lg text-slate-900 dark:text-[#F1F5F9] focus:outline-blue-500"
            />
          </div>

          <div className="lg:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-[#E2E8F0] mb-1">
              Keterangan / Deskripsi Transaksi
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Misal: Pembelian stok sepatu atau pelunasan invoice"
              className="w-full px-2.5 py-2 text-xs bg-white dark:bg-[#111827] border border-slate-200 dark:border-[#334155] rounded-lg text-slate-900 dark:text-[#F1F5F9] focus:outline-blue-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-[#E2E8F0] mb-1">
              {activeActivityMeta.primarySide === 'IN' ? 'Nominal Masuk (Rp) *' : 'Nominal Keluar (Rp) *'}
            </label>
            <input
              type="number"
              min="1"
              required
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value)}
              placeholder="0"
              className="w-full px-2.5 py-2 text-xs font-mono tabular-nums font-bold bg-white dark:bg-[#111827] border border-slate-200 dark:border-[#334155] rounded-lg text-slate-900 dark:text-[#F1F5F9] focus:outline-blue-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-[#E2E8F0] mb-1">
                Diskon (-)
              </label>
              <input
                type="number"
                min="0"
                value={discountInput}
                onChange={(e) => setDiscountInput(e.target.value)}
                placeholder="0"
                className="w-full px-2 py-2 text-xs font-mono tabular-nums bg-white dark:bg-[#111827] border border-slate-200 dark:border-[#334155] rounded-lg text-slate-900 dark:text-[#F1F5F9] focus:outline-blue-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-[#E2E8F0] mb-1">
                Ongkir/Denda (+)
              </label>
              <input
                type="number"
                min="0"
                value={feeInput}
                onChange={(e) => setFeeInput(e.target.value)}
                placeholder="0"
                className="w-full px-2 py-2 text-xs font-mono tabular-nums bg-white dark:bg-[#111827] border border-slate-200 dark:border-[#334155] rounded-lg text-slate-900 dark:text-[#F1F5F9] focus:outline-blue-500"
              />
            </div>
          </div>
        </div>

        {/* Live Auto Double-Entry Preview + Submit */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-[#334155]">
          <div className="text-xs text-slate-600 dark:text-[#E2E8F0] flex flex-wrap items-center gap-2">
            <span className="font-bold text-slate-800 dark:text-[#F1F5F9]">
              Pratinjau Double-Entry Otomatis:
            </span>
            {draftJournalPreview ? (
              <div className="flex flex-wrap items-center gap-2">
                {draftJournalPreview.lines.map((l, idx) => (
                  <span
                    key={idx}
                    className={`px-2 py-0.5 rounded font-mono text-[11px] border ${
                      l.debit > 0
                        ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-[#34D399] border-emerald-200 dark:border-emerald-800/70'
                        : 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-[#F87171] border-rose-200 dark:border-rose-800/70'
                    }`}
                  >
                    {l.debit > 0 ? 'Dr' : 'Cr'} {l.accountCode} {formatCurrency(l.debit || l.credit)}
                  </span>
                ))}
              </div>
            ) : (
              <span className="text-slate-400 dark:text-slate-400">
                Masukkan nominal untuk melihat pasangan akun Debit &amp; Kredit CoA secara otomatis.
              </span>
            )}
          </div>

          <button
            type="submit"
            className="px-4 py-2 text-xs font-bold text-white bg-slate-900 dark:bg-[#ED1C24] hover:bg-slate-800 dark:hover:bg-[#C81018] rounded-lg inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Simpan Baris Single-Entry</span>
          </button>
        </div>
      </form>

      {/* Workspace Sub-Navigation */}
      <div className="flex flex-wrap items-center gap-1 p-1.5 bg-slate-100 dark:bg-[#0F172A] border border-slate-200 dark:border-[#334155] rounded-xl">
        {(
          [
            { id: 'buku_harian', label: `Buku Transaksi Harian (${rows.length})`, icon: BookOpen },
            { id: 'jurnal_double_entry', label: `Jurnal Double-Entry (${autoPosted.journals.length})`, icon: ArrowRightLeft },
            { id: 'neraca_saldo_ledger', label: 'Neraca Saldo & Buku Besar CoA', icon: Scale },
            { id: 'coa_sederhana', label: 'CoA Sederhana ↔ SAK EMKM', icon: Layers },
            { id: 'piutang_utang_kas', label: 'Kartu Piutang/Utang & Mutasi Kas', icon: Users },
            { id: 'laporan_keuangan', label: 'Laporan Keuangan Seimbang', icon: Wallet },
            { id: 'rumus_excel', label: 'Rumus Excel/Sheets (SUMIFS·IF·FILTER)', icon: Code2 },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-[#F1F5F9] shadow-xs'
                  : 'text-slate-600 dark:text-[#E2E8F0] hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: BUKU TRANSAKSI HARIAN (SINGLE-ENTRY TABLE) */}
      {activeTab === 'buku_harian' && (
        <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#334155] rounded-2xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-[#111827] text-slate-600 dark:text-[#E2E8F0] font-semibold border-b border-slate-200 dark:border-[#334155] text-[11px] uppercase tracking-wider">
                  <th className="py-3 px-3 whitespace-nowrap">No. Bukti</th>
                  <th className="py-3 px-3 whitespace-nowrap">Tanggal</th>
                  <th className="py-3 px-3 whitespace-nowrap">Jenis Aktivitas</th>
                  <th className="py-3 px-3">Pos Akun &amp; Keterangan</th>
                  <th className="py-3 px-3 whitespace-nowrap">Kas / Metode</th>
                  <th className="py-3 px-3">Pihak Terkait</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Masuk</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Keluar</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Diskon/Denda</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Saldo Kas Berjalan</th>
                  <th className="py-3 px-3 text-center whitespace-nowrap">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-[#E2E8F0]">
                {autoPosted.rowsWithRunningCash.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="py-12 text-center text-slate-500 dark:text-slate-400">
                      Belum ada baris transaksi Single-Entry. Klik{' '}
                      <strong className="text-slate-900 dark:text-[#F1F5F9]">Muat Simulasi 15 Transaksi</strong>{' '}
                      di atas atau tambahkan transaksi baru pada formulir 1 baris.
                    </td>
                  </tr>
                ) : (
                  autoPosted.rowsWithRunningCash.map((row) => {
                    const netAdj = (row.feeOrFreightAmount || 0) - (row.discountAmount || 0);
                    return (
                      <tr
                        key={row.id}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-2.5 px-3 font-mono font-bold text-slate-900 dark:text-[#F1F5F9] whitespace-nowrap">
                          {row.refNo}
                        </td>
                        <td className="py-2.5 px-3 font-mono whitespace-nowrap">
                          {formatDate(row.date)}
                        </td>
                        <td className="py-2.5 px-3 font-semibold whitespace-nowrap text-slate-800 dark:text-[#F1F5F9]">
                          {row.activityType}
                        </td>
                        <td className="py-2.5 px-3 min-w-[220px]">
                          <div className="font-semibold text-slate-900 dark:text-[#F1F5F9]">
                            <span className="font-mono text-slate-500 dark:text-slate-400 mr-1.5">
                              {row.posAccountCode}
                            </span>
                            {row.posAccountLabel}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            {row.description}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">{row.paymentAccount}</td>
                        <td className="py-2.5 px-3 min-w-[140px]">{row.partyName}</td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-emerald-700 dark:text-[#34D399] whitespace-nowrap">
                          {row.amountIn > 0 ? formatCurrency(row.amountIn) : '-'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-rose-700 dark:text-[#F87171] whitespace-nowrap">
                          {row.amountOut > 0 ? formatCurrency(row.amountOut) : '-'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[11px] whitespace-nowrap">
                          {row.discountAmount === 0 && row.feeOrFreightAmount === 0
                            ? '-'
                            : `${row.discountAmount > 0 ? `-${formatCurrency(row.discountAmount)}` : ''}${
                                row.discountAmount > 0 && row.feeOrFreightAmount > 0 ? ' / ' : ''
                              }${row.feeOrFreightAmount > 0 ? `+${formatCurrency(row.feeOrFreightAmount)}` : ''}${
                                netAdj !== 0 && row.discountAmount > 0 && row.feeOrFreightAmount > 0 ? '' : ''
                              }`}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-slate-900 dark:text-[#F1F5F9] whitespace-nowrap">
                          {formatCurrency(row.runningCashBalance)}
                        </td>
                        <td className="py-2.5 px-3 text-center whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => handleDeleteRow(row.id)}
                            className="p-1 text-slate-400 hover:text-rose-600 dark:hover:text-[#F87171] rounded cursor-pointer"
                            title="Hapus baris"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: JURNAL DOUBLE-ENTRY OTOMATIS */}
      {activeTab === 'jurnal_double_entry' && (
        <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#334155] rounded-2xl overflow-hidden shadow-xs">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-[#334155] flex flex-wrap items-center justify-between gap-2 bg-slate-50 dark:bg-[#111827]">
            <div className="text-xs font-bold text-slate-900 dark:text-[#F1F5F9]">
              Hasil Konversi Otomatis: Setiap 1 Baris Single-Entry &rarr; Jurnal Double-Entry (Debit = Kredit)
            </div>
            <div className="font-mono text-xs font-bold text-emerald-700 dark:text-[#34D399]">
              Total Debit: {formatCurrency(autoPosted.totalJournalDebit)} &middot; Total Kredit:{' '}
              {formatCurrency(autoPosted.totalJournalCredit)}
            </div>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-[#334155]">
            {autoPosted.journals.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
                Belum ada jurnal Double-Entry. Muat simulasi atau tambah transaksi Single-Entry terlebih dahulu.
              </div>
            ) : (
              autoPosted.journals.map((j) => (
                <div key={j.sourceId} className="p-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-slate-900 dark:text-[#F1F5F9]">
                        {j.refNo}
                      </span>
                      <span className="font-mono text-slate-500 dark:text-slate-400">
                        {formatDate(j.date)}
                      </span>
                      <span className="font-semibold text-slate-800 dark:text-[#E2E8F0]">
                        [{j.activityType}] {j.memo}
                      </span>
                    </div>
                    <span className="font-mono text-[11px] font-bold text-emerald-700 dark:text-[#34D399]">
                      {j.isBalanced ? `BALANCE ${formatCurrency(j.totalDebit)}` : 'UNBALANCED'}
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="text-[11px] text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800">
                          <th className="py-1.5 text-left w-28">Kode CoA</th>
                          <th className="py-1.5 text-left">Nama Akun (Bagan Akun)</th>
                          <th className="py-1.5 text-right w-40">Debit</th>
                          <th className="py-1.5 text-right w-40">Kredit</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                        {j.lines.map((line, idx) => (
                          <tr key={idx}>
                            <td className="py-1.5 font-mono text-slate-600 dark:text-slate-300">
                              {line.accountCode}
                            </td>
                            <td
                              className={`py-1.5 font-medium ${
                                line.credit > 0
                                  ? 'pl-6 text-slate-700 dark:text-[#E2E8F0]'
                                  : 'text-slate-900 dark:text-[#F1F5F9]'
                              }`}
                            >
                              {line.accountName}
                            </td>
                            <td className="py-1.5 text-right font-mono tabular-nums font-semibold text-emerald-700 dark:text-[#34D399]">
                              {line.debit > 0 ? formatCurrency(line.debit) : '-'}
                            </td>
                            <td className="py-1.5 text-right font-mono tabular-nums font-semibold text-rose-700 dark:text-[#F87171]">
                              {line.credit > 0 ? formatCurrency(line.credit) : '-'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 3: NERACA SALDO & BUKU BESAR PER KODE COA */}
      {activeTab === 'neraca_saldo_ledger' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <div className="xl:col-span-7 bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#334155] rounded-2xl overflow-hidden shadow-xs">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-[#334155] bg-slate-50 dark:bg-[#111827] flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-[#F1F5F9]">
                Neraca Saldo (Trial Balance) per Kode CoA
              </h4>
              <span className="text-[11px] font-mono text-emerald-700 dark:text-[#34D399] font-bold">
                {autoPosted.trialBalance.length} akun aktif
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-[11px] text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-[#334155] bg-slate-50/70 dark:bg-slate-900/50">
                    <th className="py-2.5 px-3 text-left">Kode</th>
                    <th className="py-2.5 px-3 text-left">Nama Akun CoA</th>
                    <th className="py-2.5 px-3 text-right">Saldo Debit</th>
                    <th className="py-2.5 px-3 text-right">Saldo Kredit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-800 dark:text-[#E2E8F0]">
                  {autoPosted.trialBalance.map((tb) => (
                    <tr
                      key={tb.code}
                      onClick={() => setSelectedLedgerCode(tb.code)}
                      className={`cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 ${
                        selectedLedgerCode === tb.code ? 'bg-slate-100/70 dark:bg-slate-800/60' : ''
                      }`}
                    >
                      <td className="py-2 px-3 font-mono font-bold whitespace-nowrap">{tb.code}</td>
                      <td className="py-2 px-3">{tb.name}</td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-emerald-700 dark:text-[#34D399] whitespace-nowrap">
                        {tb.endingDebit > 0 ? formatCurrency(tb.endingDebit) : '-'}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-rose-700 dark:text-[#F87171] whitespace-nowrap">
                        {tb.endingCredit > 0 ? formatCurrency(tb.endingCredit) : '-'}
                      </td>
                    </tr>
                  ))}
                  {autoPosted.trialBalance.length > 0 && (
                    <tr className="bg-slate-100 dark:bg-[#111827] font-bold text-slate-900 dark:text-[#F1F5F9]">
                      <td colSpan={2} className="py-2.5 px-3">
                        TOTAL NERACA SALDO
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                        {formatCurrency(
                          autoPosted.trialBalance.reduce((s, t) => s + t.endingDebit, 0)
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                        {formatCurrency(
                          autoPosted.trialBalance.reduce((s, t) => s + t.endingCredit, 0)
                        )}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="xl:col-span-5 bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#334155] rounded-2xl overflow-hidden shadow-xs">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-[#334155] bg-slate-50 dark:bg-[#111827] space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-[#F1F5F9]">
                Buku Besar (General Ledger) per Akun CoA
              </div>
              <select
                value={selectedLedgerData?.code || selectedLedgerCode}
                onChange={(e) => setSelectedLedgerCode(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs font-semibold bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#334155] rounded-lg text-slate-900 dark:text-[#F1F5F9]"
              >
                {coaCatalog.map((c) => (
                  <option key={c.accountCode} value={c.accountCode}>
                    {c.accountCode} &middot; {c.accountName}
                  </option>
                ))}
              </select>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-[11px] text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-[#334155]">
                    <th className="py-2 px-3 text-left">Bukti</th>
                    <th className="py-2 px-3 text-right">Debit</th>
                    <th className="py-2 px-3 text-right">Kredit</th>
                    <th className="py-2 px-3 text-right">Saldo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-800 dark:text-[#E2E8F0]">
                  {!selectedLedgerData || selectedLedgerData.rows.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-slate-400">
                        Belum ada mutasi pada akun ini.
                      </td>
                    </tr>
                  ) : (
                    selectedLedgerData.rows.map((lr, idx) => (
                      <tr key={idx}>
                        <td className="py-2 px-3">
                          <div className="font-mono font-bold text-slate-900 dark:text-[#F1F5F9]">
                            {lr.refNo}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            {lr.memo}
                          </div>
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                          {lr.debit > 0 ? formatCurrency(lr.debit) : '-'}
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                          {lr.credit > 0 ? formatCurrency(lr.credit) : '-'}
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums font-bold text-slate-900 dark:text-[#F1F5F9] whitespace-nowrap">
                          {formatCurrency(lr.runningBalance)}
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

      {/* TAB 4: BAGAN AKUN SEDERHANA <-> SAK EMKM */}
      {activeTab === 'coa_sederhana' && (
        <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#334155] rounded-2xl overflow-hidden shadow-xs">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-[#334155] bg-slate-50 dark:bg-[#111827]">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-[#F1F5F9]">
              Penyederhanaan Bagan Akun (CoA) untuk Mode Single-Entry &rarr; Double-Entry
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Terhubung dinamis dengan seluruh akun aktif di tab Bagan Akun (CoA). Akun kustom yang Anda buat di Bagan Akun otomatis muncul di sini dan di dropdown Single-Entry.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-[11px] text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-[#334155] bg-slate-50/70 dark:bg-slate-900/50">
                  <th className="py-2.5 px-4 text-left">Kelompok Sederhana</th>
                  <th className="py-2.5 px-4 text-left">Label Dropdown (User Awam)</th>
                  <th className="py-2.5 px-4 text-left">Kode &amp; Nama Akun SAK EMKM</th>
                  <th className="py-2.5 px-4 text-left">Akun Lawan Non-Kas</th>
                  <th className="py-2.5 px-4 text-left">Posisi Laporan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-800 dark:text-[#E2E8F0]">
                {groupedCoaCatalog.map(([groupName, items]) =>
                  items.map((item, idx) => (
                    <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-2.5 px-4 font-semibold text-slate-900 dark:text-[#F1F5F9]">
                        {idx === 0 ? groupName : ''}
                      </td>
                      <td className="py-2.5 px-4 font-semibold text-slate-800 dark:text-[#F1F5F9]">
                        {item.label}
                        {item.isCustom && (
                          <span className="ml-1.5 text-[10px] font-bold text-blue-600 dark:text-blue-400">
                            (Kustom CoA)
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-4">
                        <span className="font-mono font-bold mr-1.5">{item.accountCode}</span>
                        <span>{item.accountName}</span>
                      </td>
                      <td className="py-2.5 px-4 text-slate-500 dark:text-slate-400">
                        {item.contraAccountCode ? (
                          <span>
                            <span className="font-mono font-semibold">{item.contraAccountCode}</span>{' '}
                            {item.contraAccountName}
                          </span>
                        ) : (
                          'Sesuai Akun Kas / Piutang / Utang'
                        )}
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap">{item.reportTarget}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: KARTU PIUTANG, UTANG & REKAP MUTASI KAS */}
      {activeTab === 'piutang_utang_kas' && (
        <div className="space-y-5">
          {/* Rekap Mutasi Kas */}
          <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#334155] rounded-2xl overflow-hidden shadow-xs">
            <div className="px-5 py-3 border-b border-slate-200 dark:border-[#334155] bg-slate-50 dark:bg-[#111827] flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-[#F1F5F9]">
                A. Rekap Mutasi Kas (Kas di Bank, Kas di Tangan, Kas Kecil)
              </h4>
              <span className="font-mono text-xs font-bold text-emerald-700 dark:text-[#34D399]">
                Total: {formatCurrency(autoPosted.totalCashBalance)}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-[11px] text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-[#334155]">
                    <th className="py-2.5 px-4 text-left">Kode CoA</th>
                    <th className="py-2.5 px-4 text-left">Akun Kas / Bank</th>
                    <th className="py-2.5 px-4 text-right">Kas Masuk (Debit)</th>
                    <th className="py-2.5 px-4 text-right">Kas Keluar (Kredit)</th>
                    <th className="py-2.5 px-4 text-right">Saldo Akhir</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-800 dark:text-[#E2E8F0]">
                  {autoPosted.cashSummaries.map((c) => (
                    <tr key={c.accountCode}>
                      <td className="py-2.5 px-4 font-mono font-bold">{c.accountCode}</td>
                      <td className="py-2.5 px-4 font-semibold text-slate-900 dark:text-[#F1F5F9]">
                        {c.paymentAccount} ({c.accountName})
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-emerald-700 dark:text-[#34D399]">
                        {formatCurrency(c.totalIn)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-rose-700 dark:text-[#F87171]">
                        {formatCurrency(c.totalOut)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums font-bold text-slate-900 dark:text-[#F1F5F9]">
                        {formatCurrency(c.endingBalance)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Kartu Piutang & Utang */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#334155] rounded-2xl overflow-hidden shadow-xs">
              <div className="px-5 py-3 border-b border-slate-200 dark:border-[#334155] bg-slate-50 dark:bg-[#111827] flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-[#F1F5F9]">
                  B. Kartu Piutang Usaha per Pelanggan
                </h4>
                <span className="font-mono text-xs font-bold text-slate-900 dark:text-[#F1F5F9]">
                  Sisa: {formatCurrency(autoPosted.totalReceivables)}
                </span>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {autoPosted.arCards.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-400">
                    Belum ada transaksi Penjualan Kredit / Pelunasan Piutang.
                  </div>
                ) : (
                  autoPosted.arCards.map((card) => (
                    <div key={card.partyName} className="p-4 space-y-2 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-900 dark:text-[#F1F5F9]">
                          {card.partyName}
                        </span>
                        <span className="font-mono font-bold text-emerald-700 dark:text-[#34D399]">
                          Sisa: {formatCurrency(card.endingBalance)}
                        </span>
                      </div>
                      <div className="space-y-1">
                        {card.transactions.map((t, idx) => (
                          <div
                            key={idx}
                            className="flex items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-[#E2E8F0]"
                          >
                            <span>
                              <strong className="font-mono">{t.refNo}</strong> &middot; {t.activityType}
                              {t.discount > 0 ? ` (Diskon ${formatCurrency(t.discount)})` : ''}
                              {t.fee > 0 ? ` (Denda ${formatCurrency(t.fee)})` : ''}
                            </span>
                            <span className="font-mono tabular-nums whitespace-nowrap shrink-0">
                              {t.charged > 0
                                ? `+${formatCurrency(t.charged)}`
                                : `-${formatCurrency(t.settled)}`}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#334155] rounded-2xl overflow-hidden shadow-xs">
              <div className="px-5 py-3 border-b border-slate-200 dark:border-[#334155] bg-slate-50 dark:bg-[#111827] flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-[#F1F5F9]">
                  C. Kartu Utang Usaha per Pemasok
                </h4>
                <span className="font-mono text-xs font-bold text-rose-700 dark:text-[#F87171]">
                  Sisa: {formatCurrency(autoPosted.totalPayables)}
                </span>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {autoPosted.apCards.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-400">
                    Belum ada transaksi Pembelian Kredit / Pembayaran Utang.
                  </div>
                ) : (
                  autoPosted.apCards.map((card) => (
                    <div key={card.partyName} className="p-4 space-y-2 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-900 dark:text-[#F1F5F9]">
                          {card.partyName}
                        </span>
                        <span className="font-mono font-bold text-rose-700 dark:text-[#F87171]">
                          Sisa: {formatCurrency(card.endingBalance)}
                        </span>
                      </div>
                      <div className="space-y-1">
                        {card.transactions.map((t, idx) => (
                          <div
                            key={idx}
                            className="flex items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-[#E2E8F0]"
                          >
                            <span>
                              <strong className="font-mono">{t.refNo}</strong> &middot; {t.activityType}
                              {t.discount > 0 ? ` (Diskon ${formatCurrency(t.discount)})` : ''}
                              {t.fee > 0 ? ` (Ongkir/Denda ${formatCurrency(t.fee)})` : ''}
                            </span>
                            <span className="font-mono tabular-nums whitespace-nowrap shrink-0">
                              {t.charged > 0
                                ? `+${formatCurrency(t.charged)}`
                                : `-${formatCurrency(t.settled)}`}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: LAPORAN KEUANGAN LENGKAP (3 KOLOM KONTRAS TINGGI) */}
      {activeTab === 'laporan_keuangan' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* 1. Laba Rugi */}
          <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#334155] rounded-2xl overflow-hidden shadow-xs flex flex-col">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-[#334155] bg-slate-50 dark:bg-[#111827]">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-[#F1F5F9]">
                1. Laporan Laba Rugi
              </h4>
            </div>
            <div className="p-5 text-xs space-y-4 flex-1">
              <div className="space-y-2">
                <div className="font-bold text-slate-900 dark:text-[#F1F5F9]">Pendapatan Usaha</div>
                {autoPosted.incomeStatement.items
                  .filter((i) => i.section === 'REVENUE')
                  .map((i) => (
                    <div key={i.code} className="flex items-start justify-between gap-4">
                      <span className="text-slate-700 dark:text-[#E2E8F0] leading-snug">
                        {i.code} &middot; {i.name}
                      </span>
                      <span
                        className={`font-mono tabular-nums whitespace-nowrap shrink-0 ${
                          i.amount >= 0
                            ? 'text-emerald-700 dark:text-[#34D399]'
                            : 'text-rose-700 dark:text-[#F87171]'
                        }`}
                      >
                        {formatCurrency(i.amount)}
                      </span>
                    </div>
                  ))}
                <div className="flex items-start justify-between gap-4 pt-1 border-t border-slate-100 dark:border-[#334155] font-semibold text-slate-900 dark:text-[#F1F5F9]">
                  <span>Total Pendapatan Netto</span>
                  <span className="font-mono tabular-nums whitespace-nowrap shrink-0">
                    {formatCurrency(autoPosted.incomeStatement.totalRevenue)}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <div className="font-bold text-slate-900 dark:text-[#F1F5F9]">
                  Harga Pokok Penjualan (HPP)
                </div>
                {autoPosted.incomeStatement.items
                  .filter((i) => i.section === 'COGS')
                  .map((i) => (
                    <div key={i.code} className="flex items-start justify-between gap-4">
                      <span className="text-slate-700 dark:text-[#E2E8F0] leading-snug">
                        {i.code} &middot; {i.name}
                      </span>
                      <span className="font-mono tabular-nums text-rose-700 dark:text-[#F87171] whitespace-nowrap shrink-0">
                        {formatCurrency(i.amount)}
                      </span>
                    </div>
                  ))}
                <div className="flex items-start justify-between gap-4 pt-1 border-t border-slate-100 dark:border-[#334155] font-bold text-slate-900 dark:text-[#F1F5F9]">
                  <span>Laba Kotor (Gross Profit)</span>
                  <span className="font-mono tabular-nums text-emerald-700 dark:text-[#34D399] whitespace-nowrap shrink-0">
                    {formatCurrency(autoPosted.incomeStatement.grossProfit)}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <div className="font-bold text-slate-900 dark:text-[#F1F5F9]">
                  Beban Operasional &amp; Non-Kas
                </div>
                {autoPosted.incomeStatement.items
                  .filter((i) => i.section === 'EXPENSE')
                  .map((i) => (
                    <div key={i.code} className="flex items-start justify-between gap-4">
                      <span className="text-slate-700 dark:text-[#E2E8F0] leading-snug">
                        {i.code} &middot; {i.name}
                      </span>
                      <span className="font-mono tabular-nums text-rose-700 dark:text-[#F87171] whitespace-nowrap shrink-0">
                        {formatCurrency(i.amount)}
                      </span>
                    </div>
                  ))}
              </div>
            </div>
            <div className="px-5 py-3.5 border-t border-slate-200 dark:border-[#334155] bg-slate-50 dark:bg-[#111827] flex items-center justify-between gap-4 text-xs font-bold">
              <span className="text-slate-900 dark:text-[#F1F5F9]">Laba Bersih</span>
              <span
                className={`font-mono tabular-nums whitespace-nowrap shrink-0 ${
                  autoPosted.incomeStatement.netIncome >= 0
                    ? 'text-emerald-700 dark:text-[#34D399]'
                    : 'text-rose-700 dark:text-[#F87171]'
                }`}
              >
                {formatCurrency(autoPosted.incomeStatement.netIncome)}
              </span>
            </div>
          </div>

          {/* 2. Perubahan Ekuitas */}
          <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#334155] rounded-2xl overflow-hidden shadow-xs flex flex-col">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-[#334155] bg-slate-50 dark:bg-[#111827]">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-[#F1F5F9]">
                2. Laporan Perubahan Ekuitas
              </h4>
            </div>
            <div className="p-5 text-xs space-y-3 flex-1">
              <div className="flex items-start justify-between gap-4">
                <span className="text-slate-700 dark:text-[#E2E8F0]">Modal Disetor &amp; Awal</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-[#F1F5F9] whitespace-nowrap shrink-0">
                  {formatCurrency(autoPosted.equityStatement.paidInCapital)}
                </span>
              </div>
              <div className="flex items-start justify-between gap-4">
                <span className="text-slate-700 dark:text-[#E2E8F0]">Laba (Rugi) Periode Berjalan</span>
                <span
                  className={`font-mono tabular-nums font-semibold whitespace-nowrap shrink-0 ${
                    autoPosted.equityStatement.netIncome >= 0
                      ? 'text-emerald-700 dark:text-[#34D399]'
                      : 'text-rose-700 dark:text-[#F87171]'
                  }`}
                >
                  {formatCurrency(autoPosted.equityStatement.netIncome)}
                </span>
              </div>
              <div className="flex items-start justify-between gap-4">
                <span className="text-slate-700 dark:text-[#E2E8F0]">Prive &amp; Dividen Pemilik</span>
                <span className="font-mono tabular-nums font-semibold text-rose-700 dark:text-[#F87171] whitespace-nowrap shrink-0">
                  {formatCurrency(-autoPosted.equityStatement.drawingsAndDividends)}
                </span>
              </div>
            </div>
            <div className="px-5 py-3.5 border-t border-slate-200 dark:border-[#334155] bg-slate-50 dark:bg-[#111827] flex items-center justify-between gap-4 text-xs font-bold">
              <span className="text-slate-900 dark:text-[#F1F5F9]">Ekuitas Akhir Periode</span>
              <span className="font-mono tabular-nums text-emerald-700 dark:text-[#34D399] whitespace-nowrap shrink-0">
                {formatCurrency(autoPosted.equityStatement.endingEquity)}
              </span>
            </div>
          </div>

          {/* 3. Laporan Posisi Keuangan (Neraca) */}
          <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#334155] rounded-2xl overflow-hidden shadow-xs flex flex-col">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-[#334155] bg-slate-50 dark:bg-[#111827] flex items-center justify-between gap-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-[#F1F5F9]">
                3. Posisi Keuangan (Neraca)
              </h4>
              <span className="font-mono text-[11px] font-bold text-emerald-700 dark:text-[#34D399]">
                {autoPosted.balanceSheet.isBalanced ? 'SEIMBANG' : 'SELISIH'}
              </span>
            </div>
            <div className="p-5 text-xs space-y-4 flex-1">
              <div className="space-y-2">
                <div className="font-bold text-slate-900 dark:text-[#F1F5F9]">Aset Lancar &amp; Tetap</div>
                {[
                  ...autoPosted.balanceSheet.currentAssets,
                  ...autoPosted.balanceSheet.nonCurrentAssets,
                ].map((a) => (
                  <div key={a.code} className="flex items-start justify-between gap-4">
                    <span className="text-slate-700 dark:text-[#E2E8F0] leading-snug">
                      {a.code} &middot; {a.name}
                    </span>
                    <span
                      className={`font-mono tabular-nums whitespace-nowrap shrink-0 ${
                        a.amount < 0
                          ? 'text-rose-700 dark:text-[#F87171]'
                          : 'text-slate-900 dark:text-[#F1F5F9]'
                      }`}
                    >
                      {formatCurrency(a.amount)}
                    </span>
                  </div>
                ))}
                <div className="flex items-start justify-between gap-4 pt-1 border-t border-slate-100 dark:border-[#334155] font-bold text-slate-900 dark:text-[#F1F5F9]">
                  <span>Total Aset</span>
                  <span className="font-mono tabular-nums text-emerald-700 dark:text-[#34D399] whitespace-nowrap shrink-0">
                    {formatCurrency(autoPosted.balanceSheet.totalAssets)}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <div className="font-bold text-slate-900 dark:text-[#F1F5F9]">
                  Liabilitas &amp; Ekuitas
                </div>
                {[
                  ...autoPosted.balanceSheet.currentLiabilities,
                  ...autoPosted.balanceSheet.longTermLiabilities,
                ].map((l) => (
                  <div key={l.code} className="flex items-start justify-between gap-4">
                    <span className="text-slate-700 dark:text-[#E2E8F0] leading-snug">
                      {l.code} &middot; {l.name}
                    </span>
                    <span className="font-mono tabular-nums text-slate-900 dark:text-[#F1F5F9] whitespace-nowrap shrink-0">
                      {formatCurrency(l.amount)}
                    </span>
                  </div>
                ))}
                {autoPosted.balanceSheet.equityItems.map((eq, idx) => (
                  <div key={idx} className="flex items-start justify-between gap-4">
                    <span className="text-slate-700 dark:text-[#E2E8F0] leading-snug">
                      {eq.name}
                    </span>
                    <span className="font-mono tabular-nums text-slate-900 dark:text-[#F1F5F9] whitespace-nowrap shrink-0">
                      {formatCurrency(eq.amount)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
            <div className="px-5 py-3.5 border-t border-slate-200 dark:border-[#334155] bg-slate-50 dark:bg-[#111827] flex items-center justify-between gap-4 text-xs font-bold">
              <span className="text-slate-900 dark:text-[#F1F5F9]">Total Liabilitas + Ekuitas</span>
              <span className="font-mono tabular-nums text-emerald-700 dark:text-[#34D399] whitespace-nowrap shrink-0">
                {formatCurrency(autoPosted.balanceSheet.totalLiabilitiesAndEquity)}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* TAB 7: PANDUAN RUMUS EXCEL / GOOGLE SHEETS */}
      {activeTab === 'rumus_excel' && (
        <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#334155] rounded-2xl p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">
                Rumus Auto-Posting Excel &amp; Google Sheets (IF · SUMIFS · FILTER)
              </h4>
              <p className="text-xs text-slate-500 dark:text-[#E2E8F0] mt-0.5">
                Seluruh rumus ini sudah tertanam langsung pada workbook 6-sheet saat Anda menekan tombol Unduh Excel (.xlsx) Berumus.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {formulaDocs.map((doc) => (
              <div
                key={doc.id}
                className="p-4 rounded-xl bg-slate-50 dark:bg-[#111827] border border-slate-200 dark:border-[#334155] space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono text-[11px] font-bold text-[#ED1C24] mr-2">
                      Sheet: {doc.sheet}
                    </span>
                    <span className="text-xs font-bold text-slate-900 dark:text-[#F1F5F9]">
                      {doc.title}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyFormula(doc.id, doc.formula)}
                    className="px-2.5 py-1 text-[11px] font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-[#334155] rounded-lg text-slate-700 dark:text-[#E2E8F0] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {copiedFormulaId === doc.id ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-600 dark:text-[#34D399]" />
                        <span>Tersalin</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Salin Rumus</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">{doc.purpose}</p>
                <pre className="p-2.5 rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#334155] font-mono text-[11px] text-slate-900 dark:text-[#34D399] overflow-x-auto whitespace-pre-wrap break-all">
                  {doc.formula}
                </pre>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
