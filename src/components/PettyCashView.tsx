import React, { useState, useMemo } from 'react';
import {
  Wallet,
  PlusCircle,
  Receipt,
  RefreshCw,
  BookOpen,
  Download,
  Printer,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  Lock,
  Clock,
  XCircle,
  Ban,
  ShieldCheck,
} from 'lucide-react';
import {
  ERPData,
  JournalConfirmationPreview,
  PettyCashFundingRequest,
  PettyCashMethod,
} from '../types/erp';
import { erpService, formatDate, formatRupiah, formatUserRoleLabel } from '../services/erpStore';
import { useApp } from '../context/AppContext';
import { TransactionConfirmationModal } from './TransactionConfirmationModal';

interface PettyCashViewProps {
  data: ERPData;
  onRefreshData: () => void;
}

type MainWorkspaceTab = 'INPUT' | 'APPROVALS' | 'REPORT';
type InputFlowMode = 'EXPENSE' | 'REPLENISH' | 'ESTABLISH';
type ApprovalFilter = 'PENDING' | 'APPROVED' | 'REJECTED_CANCELLED' | 'ALL';

export const PettyCashView: React.FC<PettyCashViewProps> = ({ data, onRefreshData }) => {
  const { formatCurrency, language, hasPermission, currentUser } = useApp();
  const isId = language === 'id';
  const canApprovePettyCash = hasPermission('APPROVE_PETTY_CASH');

  const config = data.pettyCashConfig || {
    isEstablished: false,
    method: 'IMPREST' as PettyCashMethod,
    ceilingAmount: 0,
    bookBalance: 0,
    physicalCashBalance: 0,
    custodianName: 'Admin Kasir',
    fundingAccountCode: '1-1002' as const,
    establishedDate: new Date().toISOString().split('T')[0],
  };

  const transactions = useMemo(
    () => data.pettyCashTransactions || [],
    [data.pettyCashTransactions]
  );

  const pendingVouchers = useMemo(
    () =>
      transactions.filter(
        (t) => t.type === 'EXPENSE' && t.status === 'PENDING_REPLENISHMENT'
      ),
    [transactions]
  );
  const pendingTotal = useMemo(
    () => pendingVouchers.reduce((s, v) => s + v.amount, 0),
    [pendingVouchers]
  );

  const fundingRequests = useMemo(
    () => data.pettyCashFundingRequests || [],
    [data.pettyCashFundingRequests]
  );

  const pendingApprovalRequests = useMemo(
    () => fundingRequests.filter((r) => r.status === 'PENDING_APPROVAL'),
    [fundingRequests]
  );

  const hasPendingImprestReplenish = useMemo(
    () =>
      config.method === 'IMPREST' &&
      pendingApprovalRequests.some(
        (r) => r.requestType === 'REPLENISH' && r.methodAtRequest === 'IMPREST'
      ),
    [config.method, pendingApprovalRequests]
  );

  const [workspaceTab, setWorkspaceTab] = useState<MainWorkspaceTab>('INPUT');
  const [inputMode, setInputMode] = useState<InputFlowMode>('EXPENSE');
  const [approvalFilter, setApprovalFilter] = useState<ApprovalFilter>('PENDING');
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState<string>('');
  const [showGuide, setShowGuide] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [successNotice, setSuccessNotice] = useState<string>('');

  // Form states: Establish / Adjust / Switch Method
  const today = new Date().toISOString().split('T')[0];
  const [estSubMode, setEstSubMode] = useState<'ADD_CEILING' | 'SWITCH_METHOD'>('ADD_CEILING');
  const [estMethod, setEstMethod] = useState<PettyCashMethod>(config.method);
  const [estAmount, setEstAmount] = useState<string>('1000000');
  const [estFunding, setEstFunding] = useState<string>('1-1002');
  const [estCustodian, setEstCustodian] = useState<string>(config.custodianName);
  const [estDate, setEstDate] = useState<string>(today);
  const [estNotes, setEstNotes] = useState<string>('');

  // Form states: Use / Expense Petty Cash
  const [expDate, setExpDate] = useState<string>(today);
  const [expPreset, setExpPreset] = useState<string>('Ongkos Kurir / Pengiriman Sepatu');
  const [expAccountCode, setExpAccountCode] = useState<string>('6-1004');
  const [expReceiptRef, setExpReceiptRef] = useState<string>('NOTA-' + Date.now().toString().slice(-4));
  const [expDescription, setExpDescription] = useState<string>('');
  const [expAmount, setExpAmount] = useState<string>('75000');

  // Form states: Replenish Petty Cash
  const [repDate, setRepDate] = useState<string>(today);
  const [repFunding, setRepFunding] = useState<string>('1-1002');
  const [repActualPhysical, setRepActualPhysical] = useState<string>(
    String(config.physicalCashBalance)
  );
  const [repCustomTopUp, setRepCustomTopUp] = useState<string>(
    String(Math.max(0, config.ceilingAmount - config.bookBalance))
  );
  const [repNotes, setRepNotes] = useState<string>('');

  // Confirmation modal state
  const [confirmPreview, setConfirmPreview] = useState<JournalConfirmationPreview | null>(null);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);

  // Report filter
  const [reportFilterType, setReportFilterType] = useState<string>('ALL');

  const expenseAccounts = useMemo(
    () =>
      data.chartOfAccounts.filter(
        (a) => a.isActive !== false && a.type === 'EXPENSE'
      ),
    [data.chartOfAccounts]
  );

  const cashBankAccounts = useMemo(
    () =>
      data.chartOfAccounts.filter(
        (a) =>
          a.isActive !== false &&
          a.type === 'ASSET' &&
          a.normal === 'DEBIT' &&
          a.code.startsWith('1-1') &&
          !['1-1003', '1-1004', '1-1005', '1-1006', '1-1007', '1-1008'].includes(a.code)
      ),
    [data.chartOfAccounts]
  );

  const presetOptions = [
    {
      label: isId ? 'Ongkos Kurir / Pengiriman Sepatu' : 'Shoe Courier & Delivery Fee',
      accountCode: '6-1004',
    },
    {
      label: isId ? 'Lem Sol, Tali & Printilan Darurat' : 'Emergency Shoe Glue, Laces & Parts',
      accountCode: '6-1004',
    },
    {
      label: isId ? 'Bahan Cuci, Sabun Suede & Sikat' : 'Shoe Cleaner, Suede Brush & Soap',
      accountCode: '6-1004',
    },
    {
      label: isId ? 'Konsumsi & Kebutuhan Harian Toko' : 'Store Pantry & Daily Supplies',
      accountCode: '6-1003',
    },
    {
      label: isId ? 'Listrik / Token Air Workshop Darurat' : 'Workshop Utility Top-Up',
      accountCode: '6-1002',
    },
  ];

  const handleOpenExpenseConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessNotice('');
    try {
      const amountNum = Number(expAmount) || 0;
      const preview = erpService.previewPettyCashExpense({
        date: expDate,
        expenseAccountCode: expAccountCode,
        expenseLabel: expPreset,
        receiptRef: expReceiptRef,
        description: expDescription.trim() || expPreset,
        amount: amountNum,
      });
      setConfirmPreview(preview);
      setPendingAction(() => () => {
        const res = erpService.recordPettyCashExpense({
          date: expDate,
          expenseAccountCode: expAccountCode,
          expenseLabel: expPreset,
          receiptRef: expReceiptRef,
          description: expDescription.trim() || expPreset,
          amount: amountNum,
        });
        onRefreshData();
        setExpDescription('');
        setExpReceiptRef('NOTA-' + Date.now().toString().slice(-4));
        setRepActualPhysical(String(erpService.getData().pettyCashConfig?.physicalCashBalance || 0));
        setSuccessNotice(
          isId
            ? `Pengeluaran kas kecil (${res.transaction.refNo}) berhasil dicatat${
                res.journalEntry ? ` & dijurnal (${res.journalEntry.refNo})` : ' sebagai voucher Imprest'
              }.`
            : `Petty cash expense (${res.transaction.refNo}) recorded successfully.`
        );
      });
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memvalidasi pengeluaran kas kecil.');
    }
  };

  const handleOpenReplenishConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessNotice('');

    if (!canApprovePettyCash) {
      try {
        const req = erpService.submitPettyCashFundingRequest({
          requestType: 'REPLENISH',
          date: repDate,
          fundingAccountCode: repFunding,
          actualPhysicalCount:
            config.method === 'IMPREST' ? Number(repActualPhysical) : undefined,
          customTopUpAmount:
            config.method === 'FLUCTUATING' ? Number(repCustomTopUp) : undefined,
          notes: repNotes,
        });
        onRefreshData();
        setRepNotes('');
        setSuccessNotice(
          isId
            ? `Pengajuan pengisian kembali (${req.refNo}) senilai ${formatCurrency(
                req.amount
              )} masuk ke Antrean Persetujuan. Saldo Kas/Bank dan Jurnal Umum akan diposting setelah disetujui Pemilik atau Bendahara.`
            : `Replenishment request (${req.refNo}) for ${formatCurrency(
                req.amount
              )} submitted for Owner/Treasurer approval.`
        );
      } catch (err: unknown) {
        setErrorMsg(err instanceof Error ? err.message : 'Gagal mengirim pengajuan pengisian kembali.');
      }
      return;
    }

    try {
      const preview = erpService.previewReplenishPettyCash({
        date: repDate,
        fundingAccountCode: repFunding,
        actualPhysicalCount:
          config.method === 'IMPREST' ? Number(repActualPhysical) : undefined,
        customTopUpAmount:
          config.method === 'FLUCTUATING' ? Number(repCustomTopUp) : undefined,
        notes: repNotes,
      });
      setConfirmPreview(preview);
      setPendingAction(() => () => {
        const res = erpService.replenishPettyCash({
          date: repDate,
          fundingAccountCode: repFunding,
          actualPhysicalCount:
            config.method === 'IMPREST' ? Number(repActualPhysical) : undefined,
          customTopUpAmount:
            config.method === 'FLUCTUATING' ? Number(repCustomTopUp) : undefined,
          notes: repNotes,
        });
        onRefreshData();
        setRepNotes('');
        setRepActualPhysical(String(erpService.getData().pettyCashConfig?.physicalCashBalance || 0));
        setSuccessNotice(
          isId
            ? `Pengisian kembali kas kecil (${res.journalEntry.refNo}) senilai ${formatCurrency(
                res.transaction.amount
              )} berhasil diposting ke Jurnal Umum.`
            : `Petty cash replenishment (${res.journalEntry.refNo}) posted.`
        );
      });
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memvalidasi pengisian kembali.');
    }
  };

  const handleOpenEstablishConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessNotice('');

    if (!canApprovePettyCash) {
      if (estSubMode === 'SWITCH_METHOD') {
        setErrorMsg(
          isId
            ? 'Pengubahan metode akuntansi kas kecil (Imprest / Fluktuatif) hanya dapat dilakukan oleh Pemilik atau Bendahara.'
            : 'Switching petty cash method is restricted to Owner or Treasurer.'
        );
        return;
      }
      try {
        const req = erpService.submitPettyCashFundingRequest({
          requestType: config.isEstablished ? 'ADD_CEILING' : 'ESTABLISH',
          date: estDate,
          fundingAccountCode: estFunding,
          amount: Number(estAmount) || 0,
          custodianName: estCustodian,
          notes: estNotes,
        });
        onRefreshData();
        setEstNotes('');
        setSuccessNotice(
          isId
            ? `Pengajuan ${
                req.requestType === 'ESTABLISH' ? 'pembentukan dana' : 'penambahan plafon'
              } kas kecil (${req.refNo}) senilai ${formatCurrency(
                req.amount
              )} berhasil dikirim ke Antrean Persetujuan Pemilik / Bendahara.`
            : `Ceiling funding request (${req.refNo}) for ${formatCurrency(
                req.amount
              )} submitted for approval.`
        );
      } catch (err: unknown) {
        setErrorMsg(err instanceof Error ? err.message : 'Gagal mengirim pengajuan plafon kas kecil.');
      }
      return;
    }

    try {
      const preview = erpService.previewEstablishOrAdjustPettyCash({
        mode: estSubMode,
        method: estMethod,
        amount: Number(estAmount) || 0,
        fundingAccountCode: estFunding,
        custodianName: estCustodian,
        date: estDate,
        notes: estNotes,
      });
      setConfirmPreview(preview);
      setPendingAction(() => () => {
        const res = erpService.establishOrAdjustPettyCash({
          mode: estSubMode,
          method: estMethod,
          amount: Number(estAmount) || 0,
          fundingAccountCode: estFunding,
          custodianName: estCustodian,
          date: estDate,
          notes: estNotes,
        });
        onRefreshData();
        setEstNotes('');
        setRepActualPhysical(String(erpService.getData().pettyCashConfig?.physicalCashBalance || 0));
        setSuccessNotice(
          res.journalEntry
            ? isId
              ? `Pembentukan/penambahan plafon kas kecil (${res.journalEntry.refNo}) berhasil diposting.`
              : `Petty cash fund updated (${res.journalEntry.refNo}).`
            : isId
            ? `Metode kas kecil berhasil diperbarui menjadi ${
                estMethod === 'IMPREST' ? 'Dana Tetap (Imprest)' : 'Dana Fluktuatif'
              }.`
            : `Petty cash method updated to ${estMethod}.`
        );
      });
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memproses pengaturan kas kecil.');
    }
  };

  const handleOpenApproveRequest = (req: PettyCashFundingRequest) => {
    setErrorMsg('');
    setSuccessNotice('');
    try {
      const preview = erpService.previewApprovePettyCashFundingRequest(req.id);
      setConfirmPreview(preview);
      setPendingAction(() => () => {
        const res = erpService.approvePettyCashFundingRequest(req.id);
        onRefreshData();
        setRejectingId(null);
        setRejectReason('');
        setRepActualPhysical(String(erpService.getData().pettyCashConfig?.physicalCashBalance || 0));
        setSuccessNotice(
          isId
            ? `Pengajuan ${res.request.refNo} disetujui & jurnal ${res.journalEntry.refNo} senilai ${formatCurrency(
                res.transaction.amount
              )} berhasil diposting.`
            : `Request ${res.request.refNo} approved & journal ${res.journalEntry.refNo} posted.`
        );
      });
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal meninjau pengajuan kas kecil.');
    }
  };

  const handleConfirmRejectRequest = (req: PettyCashFundingRequest) => {
    setErrorMsg('');
    setSuccessNotice('');
    try {
      const updated = erpService.rejectPettyCashFundingRequest(req.id, rejectReason);
      onRefreshData();
      setRejectingId(null);
      setRejectReason('');
      setSuccessNotice(
        isId
          ? `Pengajuan ${updated.refNo} telah ditolak. Saldo Kas/Bank dan Jurnal Umum tidak berubah.`
          : `Request ${updated.refNo} rejected with no ledger changes.`
      );
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menolak pengajuan kas kecil.');
    }
  };

  const handleCancelRequest = (req: PettyCashFundingRequest) => {
    setErrorMsg('');
    setSuccessNotice('');
    try {
      const updated = erpService.cancelPettyCashFundingRequest(req.id);
      onRefreshData();
      setSuccessNotice(
        isId
          ? `Pengajuan ${updated.refNo} berhasil dibatalkan.`
          : `Request ${updated.refNo} cancelled.`
      );
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal membatalkan pengajuan.');
    }
  };

  const filteredRequests = useMemo(() => {
    if (approvalFilter === 'PENDING') {
      return fundingRequests.filter((r) => r.status === 'PENDING_APPROVAL');
    }
    if (approvalFilter === 'APPROVED') {
      return fundingRequests.filter((r) => r.status === 'APPROVED');
    }
    if (approvalFilter === 'REJECTED_CANCELLED') {
      return fundingRequests.filter(
        (r) => r.status === 'REJECTED' || r.status === 'CANCELLED'
      );
    }
    return fundingRequests;
  }, [fundingRequests, approvalFilter]);

  const filteredReportTxs = useMemo(() => {
    if (reportFilterType === 'ALL') return transactions;
    if (reportFilterType === 'PENDING') {
      return transactions.filter((t) => t.status === 'PENDING_REPLENISHMENT');
    }
    return transactions.filter((t) => t.type === reportFilterType);
  }, [transactions, reportFilterType]);

  const handleExportCSV = () => {
    const rows = [
      ['Ref', 'Tanggal', 'Jenis', 'Metode', 'Keterangan', 'Nota', 'Status', 'Nominal (Rp)'],
      ...filteredReportTxs.map((t) => [
        t.refNo,
        t.date,
        t.type,
        t.methodAtTx,
        `"${t.description.replace(/"/g, '""')}"`,
        t.receiptRef || '-',
        t.status,
        String(t.amount),
      ]),
    ];
    const csv = 'data:text/csv;charset=utf-8,' + rows.map((r) => r.join(',')).join('\n');
    const link = document.createElement('a');
    link.href = encodeURI(csv);
    link.download = `Buku_Kas_Kecil_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const utilizationPct =
    config.ceilingAmount > 0
      ? Math.min(100, Math.round(((config.ceilingAmount - config.physicalCashBalance) / config.ceilingAmount) * 100))
      : 0;

  return (
    <div className="space-y-6">
      {/* Header Strip & Workspace View Switch */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-slate-200 dark:border-slate-800 no-print">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <Wallet className="w-5 h-5 text-amber-600 dark:text-amber-400" />
            <span>{isId ? 'Manajemen Kas Kecil (Petty Cash)' : 'Petty Cash Management'}</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {isId
              ? 'Mendukung sistem Dana Tetap (Imprest) & Fluktuatif untuk pengeluaran operasional harian toko sepatu dan workshop'
              : 'Supports both Imprest & Fluctuating petty cash systems for daily footwear & care operations'}
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg shrink-0 overflow-x-auto">
          <button
            type="button"
            onClick={() => setWorkspaceTab('INPUT')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              workspaceTab === 'INPUT'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {isId ? 'Form Input & Transaksi' : 'Input & Transactions'}
          </button>
          <button
            type="button"
            onClick={() => setWorkspaceTab('APPROVALS')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              workspaceTab === 'APPROVALS'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <span>{isId ? 'Persetujuan' : 'Approvals'}</span>
            <span
              className={`font-mono tabular-nums text-[11px] px-1.5 py-0.5 rounded ${
                pendingApprovalRequests.length > 0
                  ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                  : 'bg-slate-200/80 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
              }`}
            >
              {pendingApprovalRequests.length}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setWorkspaceTab('REPORT')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              workspaceTab === 'REPORT'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {isId ? 'Laporan & Buku Kas Kecil' : 'Petty Cash Report'}
          </button>
        </div>
      </div>

      {/* Collapsible Quick Guide (Panduan Pemakaian Singkat) */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden no-print">
        <button
          type="button"
          onClick={() => setShowGuide((v) => !v)}
          className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-100">
            <BookOpen className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
            <span>{isId ? 'Panduan Pemakaian Singkat — Kas Kecil' : 'Quick Usage Guide — Petty Cash'}</span>
          </div>
          {showGuide ? (
            <ChevronUp className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          )}
        </button>
        {showGuide && (
          <div className="px-4 pb-4 pt-1 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 md:grid-cols-4 gap-3 text-xs text-slate-600 dark:text-slate-300">
            <div className="space-y-1">
              <div className="font-bold text-slate-900 dark:text-white">
                {isId ? '01. Pembentukan & Metode' : '01. Establish & Method'}
              </div>
              <p>
                {isId
                  ? 'Pilih metode Imprest (dana tetap) atau Fluktuatif, tentukan plafon awal & sumber dana Kas/Bank.'
                  : 'Choose Imprest or Fluctuating method, set ceiling fund, and pick Cash/Bank source.'}
              </p>
            </div>
            <div className="space-y-1">
              <div className="font-bold text-slate-900 dark:text-white">
                {isId ? '02. Catat Penggunaan' : '02. Log Disbursement'}
              </div>
              <p>
                {isId
                  ? 'Input pengeluaran kecil (kurir sepatu, lem/tali darurat, sabun cuci) + no. nota. Sistem otomatis memvalidasi sisa kas fisik.'
                  : 'Log daily small expenses with receipt ref. Physical balance is validated automatically.'}
              </p>
            </div>
            <div className="space-y-1">
              <div className="font-bold text-slate-900 dark:text-white">
                {isId ? '03. Konfirmasi & Replenish' : '03. Confirm & Replenish'}
              </div>
              <p>
                {isId
                  ? 'Setiap form membuka Form Konfirmasi pratinjau rumus & jurnal. Pada Imprest, semua voucher dijurnal saat Pengisian Kembali.'
                  : 'Every submit opens a Confirmation Form preview. In Imprest mode, vouchers post collectively upon replenishment.'}
              </p>
            </div>
            <div className="space-y-1">
              <div className="font-bold text-slate-900 dark:text-white">
                {isId ? '04. Baca Buku Laporan' : '04. Review Report'}
              </div>
              <p>
                {isId
                  ? 'Buka tab Laporan & Buku Kas Kecil untuk memeriksa mutasi voucher, selisih fisik kas, cetak, atau unduh CSV.'
                  : 'Switch to Petty Cash Report to audit voucher trails, physical variance, print, or export CSV.'}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-1">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {isId ? 'Saldo Buku Kas Kecil (1-1007)' : 'Petty Cash Book Balance'}
          </div>
          <div className="text-xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
            {formatCurrency(config.bookBalance)}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            {isId ? 'Metode Aktif' : 'Active Method'} ·{' '}
            <span className="font-semibold text-amber-700 dark:text-amber-400">
              {config.method === 'IMPREST' ? 'Dana Tetap (Imprest)' : 'Fluktuatif'}
            </span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-1">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {isId ? 'Sisa Tunai Fisik Brankas' : 'Physical Cash On Hand'}
          </div>
          <div className="text-xl font-extrabold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
            {formatCurrency(config.physicalCashBalance)}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            {isId ? 'Pemegang' : 'Custodian'} · {config.custodianName}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-1">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {isId ? 'Plafon Dana Kas Kecil' : 'Petty Cash Ceiling'}
          </div>
          <div className="text-xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
            {formatCurrency(config.ceilingAmount)}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            {isId ? 'Terpakai' : 'Utilized'} · <span className="font-mono tabular-nums">{utilizationPct}%</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-1">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {isId ? 'Voucher Belum Diisi Kembali' : 'Pending Replenishment Vouchers'}
          </div>
          <div className="text-xl font-extrabold font-mono tabular-nums text-amber-700 dark:text-amber-400">
            {formatCurrency(pendingTotal)}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            {pendingVouchers.length} {isId ? 'bukti pengeluaran tertunda' : 'pending receipts'}
          </div>
        </div>
      </div>

      {/* Pending Approval Banner */}
      {pendingApprovalRequests.length > 0 && workspaceTab !== 'APPROVALS' && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-xs no-print">
          <div className="flex items-start sm:items-center gap-2.5 text-amber-900 dark:text-amber-200">
            <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5 sm:mt-0" />
            <span>
              {canApprovePettyCash
                ? isId
                  ? `Terdapat ${pendingApprovalRequests.length} pengajuan pengisian/plafon kas kecil menunggu persetujuan Pemilik atau Bendahara.`
                  : `${pendingApprovalRequests.length} petty cash funding request(s) awaiting Owner/Treasurer approval.`
                : isId
                ? `Anda memiliki ${pendingApprovalRequests.length} pengajuan pengisian kas kecil yang sedang menunggu persetujuan Pemilik atau Bendahara.`
                : `${pendingApprovalRequests.length} petty cash request(s) awaiting Owner/Treasurer approval.`}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setWorkspaceTab('APPROVALS');
              setApprovalFilter('PENDING');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-600 hover:bg-amber-700 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>{canApprovePettyCash ? (isId ? 'Tinjau Persetujuan' : 'Review Queue') : isId ? 'Lihat Antrean' : 'View Queue'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Feedback Alerts */}
      {errorMsg && (
        <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-xs text-rose-800 dark:text-rose-200">
          <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}
      {successNotice && (
        <div className="flex items-start justify-between gap-2.5 p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-xs text-emerald-800 dark:text-emerald-200">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <span>{successNotice}</span>
          </div>
          {!canApprovePettyCash && workspaceTab === 'INPUT' && pendingApprovalRequests.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setWorkspaceTab('APPROVALS');
                setApprovalFilter('PENDING');
              }}
              className="text-xs font-bold text-emerald-700 dark:text-emerald-300 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isId ? 'Lihat Antrean' : 'View Queue'}
            </button>
          )}
        </div>
      )}

      {/* WORKSPACE TAB 1: FORM INPUT */}
      {workspaceTab === 'INPUT' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Form Input Selector & Active Form */}
          <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-5">
            {/* Segmented Mode Picker */}
            <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
              <button
                type="button"
                onClick={() => {
                  setInputMode('EXPENSE');
                  setErrorMsg('');
                }}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  inputMode === 'EXPENSE'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Receipt className="w-3.5 h-3.5" />
                <span>{isId ? 'Catat Pengeluaran' : 'Use Petty Cash'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setInputMode('REPLENISH');
                  setRepActualPhysical(String(config.physicalCashBalance));
                  setRepCustomTopUp(String(Math.max(0, config.ceilingAmount - config.bookBalance)));
                  setErrorMsg('');
                }}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  inputMode === 'REPLENISH'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{isId ? 'Pengisian Kembali' : 'Replenishment'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setInputMode('ESTABLISH');
                  setEstMethod(config.method);
                  setErrorMsg('');
                }}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  inputMode === 'ESTABLISH'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>{isId ? 'Plafon / Metode' : 'Ceiling / Method'}</span>
              </button>
            </div>

            {/* SUB-FORM A: PENGGUNAAN KAS KECIL */}
            {inputMode === 'EXPENSE' && (
              <form onSubmit={handleOpenExpenseConfirm} className="space-y-4">
                <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-100 dark:border-slate-800">
                  <span className="font-bold text-slate-900 dark:text-white">
                    {isId ? 'Form Pengeluaran Kas Kecil Harian' : 'Daily Petty Cash Disbursement Form'}
                  </span>
                  <span className="font-mono text-slate-500 dark:text-slate-400">
                    {isId ? 'Tersedia:' : 'Available:'} {formatCurrency(config.physicalCashBalance)}
                  </span>
                </div>

                {/* Quick Presets */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {isId ? 'Keperluan Cepat Toko Sepatu' : 'Quick Expense Presets'}
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {presetOptions.map((p) => (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => {
                          setExpPreset(p.label);
                          setExpAccountCode(p.accountCode);
                        }}
                        className={`px-2.5 py-1.5 text-[11px] font-medium rounded-lg border transition-colors cursor-pointer ${
                          expPreset === p.label
                            ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 border-slate-900 dark:border-amber-500'
                            : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {isId ? 'Tanggal Pengeluaran' : 'Expense Date'}
                    </label>
                    <input
                      type="date"
                      value={expDate}
                      onChange={(e) => setExpDate(e.target.value)}
                      required
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {isId ? 'Nomor Nota / Bukti Fisik' : 'Receipt / Voucher Ref'}
                    </label>
                    <input
                      type="text"
                      value={expReceiptRef}
                      onChange={(e) => setExpReceiptRef(e.target.value)}
                      placeholder="NOTA-KRR-105"
                      required
                      className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {isId ? 'Akun Beban Tujuan' : 'Target Expense Account'}
                    </label>
                    <select
                      value={expAccountCode}
                      onChange={(e) => setExpAccountCode(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                    >
                      {expenseAccounts.map((acc) => (
                        <option key={acc.code} value={acc.code}>
                          {acc.code} · {acc.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {isId ? 'Nominal Pengeluaran (Rp)' : 'Amount (IDR)'}
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={Math.max(1, config.physicalCashBalance)}
                      value={expAmount}
                      onChange={(e) => setExpAmount(e.target.value)}
                      required
                      className="w-full px-3 py-2 text-xs font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isId ? 'Keterangan Detail Transaksi' : 'Detailed Description'}
                  </label>
                  <textarea
                    rows={2}
                    value={expDescription}
                    onChange={(e) => setExpDescription(e.target.value)}
                    placeholder={
                      isId
                        ? 'Contoh: Ongkos kirim kurir antar 2 pasang Sneakers ke Komunitas Lari Senayan'
                        : 'Example: Same-day courier for shoe delivery'
                    }
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>

                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-300">
                  {config.method === 'IMPREST'
                    ? isId
                      ? 'Mode Imprest Aktif: Pengeluaran ini akan disimpan sebagai voucher tertunda (fisik kas berkurang, namun saldo buku 1-1007 tetap hingga Pengisian Kembali).'
                      : 'Imprest Mode Active: Saved as pending voucher until replenishment.'
                    : isId
                    ? 'Mode Fluktuatif Aktif: Pengeluaran ini langsung menjurnal Debit Beban / Kredit 1-1007 Kas Kecil.'
                    : 'Fluctuating Mode Active: Immediately posts Debit Expense / Credit 1-1007 Petty Cash.'}
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#ED1C24] hover:bg-[#C81018] rounded-lg transition-colors cursor-pointer"
                  >
                    <span>{isId ? 'Lanjut ke Form Konfirmasi' : 'Proceed to Confirmation'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </form>
            )}

            {/* SUB-FORM B: PENGISIAN KEMBALI (REPLENISHMENT) */}
            {inputMode === 'REPLENISH' && (
              <form onSubmit={handleOpenReplenishConfirm} className="space-y-4">
                <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-100 dark:border-slate-800">
                  <span className="font-bold text-slate-900 dark:text-white">
                    {config.method === 'IMPREST'
                      ? isId
                        ? 'Pengisian Kembali Dana Tetap (Imprest Replenishment)'
                        : 'Imprest Fund Replenishment'
                      : isId
                      ? 'Pengisian Kembali Kas Kecil (Metode Fluktuatif)'
                      : 'Fluctuating Fund Top-Up'}
                  </span>
                  <span className="font-mono text-amber-700 dark:text-amber-400 font-semibold">
                    {config.method}
                  </span>
                </div>

                {!canApprovePettyCash && (
                  <div className="flex items-start gap-2.5 p-3 rounded-xl bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800/60 text-xs text-sky-900 dark:text-sky-200">
                    <ShieldCheck className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
                    <span>
                      {isId
                        ? 'Pengajuan pengisian kembali oleh Karyawan/Kasir masuk ke Antrean Persetujuan dan baru memotong saldo Kas/Bank setelah disetujui Pemilik atau Bendahara.'
                        : 'Replenishment requests submitted by Staff enter the Approval Queue and post to Cash/Bank only after Owner or Treasurer approval.'}
                    </span>
                  </div>
                )}

                {!canApprovePettyCash && hasPendingImprestReplenish && (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-900 dark:text-amber-200">
                    <span>
                      {isId
                        ? 'Sudah ada pengajuan Pengisian Kembali Imprest yang masih menunggu persetujuan.'
                        : 'An Imprest replenishment request is already pending approval.'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setWorkspaceTab('APPROVALS');
                        setApprovalFilter('PENDING');
                      }}
                      className="font-bold text-amber-700 dark:text-amber-300 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {isId ? 'Buka Antrean' : 'Open Queue'}
                    </button>
                  </div>
                )}

                {config.method === 'IMPREST' ? (
                  <>
                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                      <div className="px-3.5 py-2 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 flex justify-between text-xs font-semibold text-slate-700 dark:text-slate-200">
                        <span>
                          {isId ? 'Rekap Bukti / Voucher Tertunda' : 'Pending Vouchers Summary'} (
                          {pendingVouchers.length})
                        </span>
                        <span className="font-mono tabular-nums">{formatCurrency(pendingTotal)}</span>
                      </div>
                      {pendingVouchers.length === 0 ? (
                        <div className="p-4 text-xs text-slate-500 dark:text-slate-400 text-center">
                          {isId
                            ? 'Seluruh voucher sudah diisi kembali. Saldo kas kecil penuh sesuai plafon.'
                            : 'All vouchers have been replenished.'}
                        </div>
                      ) : (
                        <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-48 overflow-y-auto">
                          {pendingVouchers.map((v) => (
                            <div
                              key={v.id}
                              className="px-3.5 py-2 flex items-center justify-between gap-3 text-xs"
                            >
                              <div className="min-w-0">
                                <div className="font-medium text-slate-800 dark:text-slate-200 truncate">
                                  {v.description}
                                </div>
                                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                  {formatDate(v.date)} · {v.receiptRef} · {v.categoryAccountCode}
                                </div>
                              </div>
                              <div className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white shrink-0">
                                {formatCurrency(v.amount)}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isId ? 'Tanggal Pengisian Kembali' : 'Replenishment Date'}
                        </label>
                        <input
                          type="date"
                          value={repDate}
                          onChange={(e) => setRepDate(e.target.value)}
                          required
                          className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isId ? 'Sumber Dana Pengisian' : 'Funding Source'}
                        </label>
                        <select
                          value={repFunding}
                          onChange={(e) => setRepFunding(e.target.value)}
                          className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                        >
                          {cashBankAccounts.map((acc) => (
                            <option key={acc.code} value={acc.code}>
                              {acc.code} · {acc.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isId
                          ? 'Hasil Opname Fisik Kas di Brankas (Rp)'
                          : 'Actual Physical Cash Count (IDR)'}
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={config.ceilingAmount}
                        value={repActualPhysical}
                        onChange={(e) => setRepActualPhysical(e.target.value)}
                        required
                        className="w-full px-3 py-2 text-xs font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                      />
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                        {isId
                          ? `Catatan sistem saat ini: ${formatCurrency(
                              config.physicalCashBalance
                            )}. Jika fisik berbeda, selisih otomatis dibukukan ke akun 6-1013 Selisih Kas Kecil.`
                          : `System expects ${formatCurrency(
                              config.physicalCashBalance
                            )}. Any variance is booked to Cash Short/Over (6-1013).`}
                      </p>
                    </div>
                  </>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isId ? 'Tanggal Top-Up' : 'Top-Up Date'}
                      </label>
                      <input
                        type="date"
                        value={repDate}
                        onChange={(e) => setRepDate(e.target.value)}
                        required
                        className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isId ? 'Sumber Dana' : 'Funding Account'}
                      </label>
                      <select
                        value={repFunding}
                        onChange={(e) => setRepFunding(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                      >
                        {cashBankAccounts.map((acc) => (
                          <option key={acc.code} value={acc.code}>
                            {acc.code} · {acc.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isId ? 'Nominal Top-Up (Rp)' : 'Top-Up Amount (IDR)'}
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={repCustomTopUp}
                        onChange={(e) => setRepCustomTopUp(e.target.value)}
                        required
                        className="w-full px-3 py-2 text-xs font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isId ? 'Catatan Pengisian Kembali (Opsional)' : 'Notes (Optional)'}
                  </label>
                  <input
                    type="text"
                    value={repNotes}
                    onChange={(e) => setRepNotes(e.target.value)}
                    placeholder={
                      isId ? 'Misal: Pengisian kembali kas kecil minggu pertama Desember' : 'Weekly replenishment'
                    }
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={
                      (config.method === 'IMPREST' && pendingVouchers.length === 0) ||
                      (!canApprovePettyCash && hasPendingImprestReplenish)
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#ED1C24] hover:bg-[#C81018] disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
                  >
                    <span>
                      {canApprovePettyCash
                        ? isId
                          ? 'Review & Konfirmasi Replenishment'
                          : 'Review & Confirm'
                        : isId
                        ? 'Ajukan Pengisian Kembali (Menunggu Persetujuan)'
                        : 'Submit Replenishment Request'}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </form>
            )}

            {/* SUB-FORM C: PEMBENTUKAN / PENGATURAN METODE KAS KECIL */}
            {inputMode === 'ESTABLISH' && (
              <form onSubmit={handleOpenEstablishConfirm} className="space-y-4">
                <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-100 dark:border-slate-800">
                  <span className="font-bold text-slate-900 dark:text-white">
                    {isId ? 'Pembentukan Plafon & Pengaturan Metode Kas Kecil' : 'Establish / Configure Petty Cash'}
                  </span>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEstSubMode('ADD_CEILING');
                      setErrorMsg('');
                    }}
                    className={`flex-1 py-2 px-3 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                      estSubMode === 'ADD_CEILING'
                        ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 border-slate-900 dark:border-amber-500'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {isId ? 'Bentuk / Tambah Plafon Kas Kecil' : 'Establish / Increase Ceiling'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEstSubMode('SWITCH_METHOD');
                      setErrorMsg('');
                    }}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                      estSubMode === 'SWITCH_METHOD'
                        ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 border-slate-900 dark:border-amber-500'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <span>{isId ? 'Ganti Metode (Imprest / Fluktuatif)' : 'Switch Method'}</span>
                    {!canApprovePettyCash && <Lock className="w-3 h-3 opacity-70" />}
                  </button>
                </div>

                {estSubMode === 'SWITCH_METHOD' && !canApprovePettyCash ? (
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2 text-xs">
                    <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
                      <Lock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                      <span>{isId ? 'Perubahan Kebijakan Metode Terkunci' : 'Accounting Policy Switch Locked'}</span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                      {isId
                        ? 'Berpindah metode Dana Tetap (Imprest) dan Dana Fluktuatif hanya dapat dilakukan oleh Pemilik atau Bendahara. Karyawan/Kasir tetap dapat mengajukan penambahan plafon kas kecil melalui tab "Bentuk / Tambah Plafon Kas Kecil".'
                        : 'Switching between Imprest and Fluctuating methods is restricted to Owner or Treasurer.'}
                    </p>
                  </div>
                ) : (
                  <>
                    {!canApprovePettyCash && estSubMode === 'ADD_CEILING' && (
                      <div className="flex items-start gap-2.5 p-3 rounded-xl bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800/60 text-xs text-sky-900 dark:text-sky-200">
                        <ShieldCheck className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
                        <span>
                          {isId
                            ? 'Pengajuan penambahan plafon kas kecil oleh Karyawan/Kasir akan masuk ke Antrean Persetujuan sebelum memotong saldo Kas/Bank.'
                            : 'Ceiling increase requests by Staff enter the Approval Queue before posting to Cash/Bank.'}
                        </span>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isId ? 'Metode Akuntansi Kas Kecil' : 'Petty Cash Accounting Method'}
                        </label>
                        <select
                          value={canApprovePettyCash ? estMethod : config.method}
                          disabled={!canApprovePettyCash}
                          onChange={(e) => setEstMethod(e.target.value as PettyCashMethod)}
                          className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white disabled:opacity-70"
                        >
                          <option value="IMPREST">Dana Tetap (Imprest Fund System)</option>
                          <option value="FLUCTUATING">Dana Fluktuatif (Fluctuating Fund System)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isId ? 'Penanggung Jawab / Pemegang Kas' : 'Custodian Name'}
                        </label>
                        <input
                          type="text"
                          value={estCustodian}
                          onChange={(e) => setEstCustodian(e.target.value)}
                          required
                          className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>

                    {estSubMode === 'ADD_CEILING' && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            {isId ? 'Tanggal' : 'Date'}
                          </label>
                          <input
                            type="date"
                            value={estDate}
                            onChange={(e) => setEstDate(e.target.value)}
                            required
                            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            {isId ? 'Sumber Dana' : 'Funding Source'}
                          </label>
                          <select
                            value={estFunding}
                            onChange={(e) => setEstFunding(e.target.value)}
                            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                          >
                            {cashBankAccounts.map((acc) => (
                              <option key={acc.code} value={acc.code}>
                                {acc.code} · {acc.name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            {isId ? 'Nominal Dana Masuk (Rp)' : 'Fund Amount (IDR)'}
                          </label>
                          <input
                            type="number"
                            min={1000}
                            value={estAmount}
                            onChange={(e) => setEstAmount(e.target.value)}
                            required
                            className="w-full px-3 py-2 text-xs font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                          />
                        </div>
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isId ? 'Keterangan / Memo' : 'Memo'}
                      </label>
                      <input
                        type="text"
                        value={estNotes}
                        onChange={(e) => setEstNotes(e.target.value)}
                        placeholder={
                          isId ? 'Penambahan plafon kas kecil untuk kebutuhan operasional toko' : 'Fund adjustment memo'
                        }
                        className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                      />
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#ED1C24] hover:bg-[#C81018] rounded-lg transition-colors cursor-pointer"
                      >
                        <span>
                          {canApprovePettyCash
                            ? isId
                              ? 'Lanjut ke Form Konfirmasi'
                              : 'Review & Confirm'
                            : isId
                            ? 'Ajukan Penambahan Plafon (Menunggu Persetujuan)'
                            : 'Submit Ceiling Request'}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </>
                )}
              </form>
            )}
          </div>

          {/* Right: Live Comparison Card & Recent Vouchers */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {isId ? 'Perbedaan Perlakuan Jurnal Kas Kecil' : 'Imprest vs Fluctuating Journal Rules'}
              </h3>
              <div className="space-y-2.5 text-xs">
                <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-1">
                  <div className="font-bold text-slate-900 dark:text-white">
                    1. Sistem Dana Tetap (Imprest)
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                    {isId
                      ? 'Saldo buku 1-1007 tetap sebesar plafon. Pengeluaran harian dikumpulkan sebagai voucher tanpa jurnal; jurnal beban baru dicatat saat Pengisian Kembali.'
                      : 'Book balance stays fixed at ceiling. Vouchers accumulate and post collectively upon replenishment.'}
                  </p>
                </div>
                <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-1">
                  <div className="font-bold text-slate-900 dark:text-white">
                    2. Sistem Dana Fluktuatif (Fluctuating)
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                    {isId
                      ? 'Setiap pengeluaran langsung menjurnal Debit Beban / Kredit 1-1007 Kas Kecil sehingga saldo buku dan fisik selalu sama secara real-time.'
                      : 'Every expense immediately debits Expense and credits 1-1007 Petty Cash.'}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {isId ? 'Mutasi Kas Kecil Terbaru' : 'Recent Petty Cash Entries'}
                </h3>
                <button
                  type="button"
                  onClick={() => setWorkspaceTab('REPORT')}
                  className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                >
                  {isId ? 'Lihat Laporan' : 'View Report'}
                </button>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {transactions.slice(0, 5).map((tx) => (
                  <div key={tx.id} className="py-2.5 flex items-start justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                        {tx.description}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {formatDate(tx.date)} · {tx.refNo} · {tx.methodAtTx} ·{' '}
                        <span
                          className={
                            tx.status === 'PENDING_REPLENISHMENT'
                              ? 'text-amber-700 dark:text-amber-400 font-semibold'
                              : 'text-emerald-700 dark:text-emerald-400 font-semibold'
                          }
                        >
                          {tx.status === 'PENDING_REPLENISHMENT'
                            ? isId
                              ? 'Voucher Tertunda'
                              : 'Pending'
                            : tx.status === 'REPLENISHED'
                            ? isId
                              ? 'Sudah Diisi Kembali'
                              : 'Replenished'
                            : isId
                            ? 'Terjurnal'
                            : 'Posted'}
                        </span>
                      </div>
                      {(tx.requestedByName || tx.approvedByName) && (
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {tx.requestedByName &&
                            `${isId ? 'Pengaju' : 'By'}: ${tx.requestedByName} (${formatUserRoleLabel(
                              tx.requestedByRole,
                              language
                            )})`}
                          {tx.requestedByName && tx.approvedByName ? ' · ' : ''}
                          {tx.approvedByName &&
                            `${isId ? 'Disetujui' : 'Approved'}: ${tx.approvedByName} (${formatUserRoleLabel(
                              tx.approvedByRole,
                              language
                            )})`}
                        </div>
                      )}
                    </div>
                    <div className="font-mono tabular-nums font-bold text-slate-900 dark:text-white shrink-0">
                      {tx.type === 'EXPENSE' ? `-${formatRupiah(tx.amount)}` : `+${formatRupiah(tx.amount)}`}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* WORKSPACE TAB 2: ANTREAN PERSETUJUAN PENGISIAN KAS KECIL */}
      {workspaceTab === 'APPROVALS' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>
                  {isId
                    ? 'Antrean Persetujuan Pengisian & Plafon Kas Kecil'
                    : 'Petty Cash Funding Approval Queue'}
                </span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {canApprovePettyCash
                  ? isId
                    ? 'Tinjau pengajuan dari Karyawan/Kasir. Saldo Bank/Kas dan Buku Besar baru diperbarui setelah Anda menyetujui.'
                    : 'Review Staff funding requests. Bank/Cash and General Ledger post only upon your approval.'
                  : isId
                  ? 'Daftar pengajuan pengisian kembali dan penambahan plafon yang menunggu persetujuan Pemilik atau Bendahara.'
                  : 'Track replenishment and ceiling requests awaiting Owner or Treasurer approval.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg shrink-0">
              {(
                [
                  {
                    id: 'PENDING',
                    label: isId
                      ? `Menunggu (${pendingApprovalRequests.length})`
                      : `Pending (${pendingApprovalRequests.length})`,
                  },
                  {
                    id: 'APPROVED',
                    label: isId ? 'Disetujui' : 'Approved',
                  },
                  {
                    id: 'REJECTED_CANCELLED',
                    label: isId ? 'Ditolak / Batal' : 'Rejected / Cancelled',
                  },
                  {
                    id: 'ALL',
                    label: isId ? `Semua (${fundingRequests.length})` : `All (${fundingRequests.length})`,
                  },
                ] as { id: ApprovalFilter; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setApprovalFilter(tab.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    approvalFilter === tab.id
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {filteredRequests.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-400">
                <Clock className="w-5 h-5" />
              </div>
              <div className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                {isId ? 'Belum ada data pengajuan di kategori ini' : 'No requests in this category'}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                {isId
                  ? 'Pengajuan Pengisian Kembali maupun Penambahan Plafon yang diajukan oleh Karyawan/Kasir akan muncul di sini.'
                  : 'Replenishment and ceiling requests submitted by Staff will appear here.'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              {filteredRequests.map((req) => {
                const reqTypeLabel =
                  req.requestType === 'REPLENISH'
                    ? isId
                      ? 'Pengisian Kembali Kas Kecil'
                      : 'Petty Cash Replenishment'
                    : req.requestType === 'ESTABLISH'
                    ? isId
                      ? 'Pembentukan Dana Kas Kecil'
                      : 'Establish Petty Cash'
                    : isId
                    ? 'Penambahan Plafon Kas Kecil'
                    : 'Increase Ceiling';

                const isPending = req.status === 'PENDING_APPROVAL';
                const canCancel =
                  isPending &&
                  (canApprovePettyCash || req.requestedByUserId === currentUser?.id);

                return (
                  <div
                    key={req.id}
                    className="p-4 sm:p-5 bg-white dark:bg-slate-900 space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono font-bold text-slate-900 dark:text-white">
                          {req.refNo}
                        </span>
                        <span className="text-slate-300 dark:text-slate-700">·</span>
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {reqTypeLabel}
                        </span>
                        <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                          {req.methodAtRequest}
                        </span>
                      </div>

                      <div className="flex items-center gap-3">
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-semibold ${
                            req.status === 'PENDING_APPROVAL'
                              ? 'text-amber-700 dark:text-amber-400'
                              : req.status === 'APPROVED'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : req.status === 'REJECTED'
                              ? 'text-rose-700 dark:text-rose-400'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {req.status === 'PENDING_APPROVAL' ? (
                            <>
                              <Clock className="w-3.5 h-3.5" />
                              <span>{isId ? 'Menunggu Persetujuan' : 'Pending Approval'}</span>
                            </>
                          ) : req.status === 'APPROVED' ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>{isId ? 'Disetujui & Terposting' : 'Approved & Posted'}</span>
                            </>
                          ) : req.status === 'REJECTED' ? (
                            <>
                              <XCircle className="w-3.5 h-3.5" />
                              <span>{isId ? 'Ditolak' : 'Rejected'}</span>
                            </>
                          ) : (
                            <>
                              <Ban className="w-3.5 h-3.5" />
                              <span>{isId ? 'Dibatalkan' : 'Cancelled'}</span>
                            </>
                          )}
                        </span>

                        <span className="text-base font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
                          {formatCurrency(req.amount)}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs text-slate-600 dark:text-slate-300">
                      <div>
                        <span className="text-slate-400 dark:text-slate-500">
                          {isId ? 'Tanggal:' : 'Date:'}
                        </span>{' '}
                        <span className="font-mono text-slate-800 dark:text-slate-200">
                          {formatDate(req.date)}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 dark:text-slate-500">
                          {isId ? 'Sumber Dana:' : 'Funding:'}
                        </span>{' '}
                        <span className="font-medium text-slate-800 dark:text-slate-200">
                          {req.fundingAccountCode} · {req.fundingAccountName}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 dark:text-slate-500">
                          {isId ? 'Pengaju:' : 'Requester:'}
                        </span>{' '}
                        <span className="font-medium text-slate-800 dark:text-slate-200">
                          {req.requestedByName} ({formatUserRoleLabel(req.requestedByRole, language)})
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 dark:text-slate-500">
                          {isId ? 'Pemegang Kas:' : 'Custodian:'}
                        </span>{' '}
                        <span className="font-medium text-slate-800 dark:text-slate-200">
                          {req.custodianName || config.custodianName}
                        </span>
                      </div>
                    </div>

                    {(req.notes ||
                      (req.requestType === 'REPLENISH' &&
                        req.methodAtRequest === 'IMPREST' &&
                        req.actualPhysicalCount !== undefined)) && (
                      <div className="text-xs text-slate-600 dark:text-slate-300 flex flex-wrap gap-x-4 gap-y-1">
                        {req.requestType === 'REPLENISH' &&
                          req.methodAtRequest === 'IMPREST' &&
                          req.actualPhysicalCount !== undefined && (
                            <span>
                              {isId ? 'Opname Fisik Diajukan:' : 'Submitted Physical Count:'}{' '}
                              <span className="font-mono font-semibold text-slate-900 dark:text-white">
                                {formatCurrency(req.actualPhysicalCount)}
                              </span>
                            </span>
                          )}
                        {req.notes && (
                          <span>
                            {isId ? 'Catatan:' : 'Notes:'} {req.notes}
                          </span>
                        )}
                      </div>
                    )}

                    {req.status !== 'PENDING_APPROVAL' && req.reviewedByName && (
                      <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center justify-between gap-2">
                        <span>
                          {req.status === 'APPROVED'
                            ? isId
                              ? 'Disetujui oleh'
                              : 'Approved by'
                            : req.status === 'REJECTED'
                            ? isId
                              ? 'Ditolak oleh'
                              : 'Rejected by'
                            : isId
                            ? 'Dibatalkan oleh'
                            : 'Cancelled by'}{' '}
                          <strong className="text-slate-700 dark:text-slate-200">
                            {req.reviewedByName} ({formatUserRoleLabel(req.reviewedByRole, language)})
                          </strong>
                        </span>
                        {req.status === 'APPROVED' && req.postedJournalEntryId && (
                          <span className="font-mono text-emerald-700 dark:text-emerald-400 font-semibold">
                            Jurnal: {req.postedJournalEntryId}
                          </span>
                        )}
                        {req.status === 'REJECTED' && req.rejectionReason && (
                          <span className="text-rose-700 dark:text-rose-300 font-medium">
                            {isId ? 'Alasan:' : 'Reason:'} {req.rejectionReason}
                          </span>
                        )}
                      </div>
                    )}

                    {isPending && (
                      <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-3">
                        <div className="flex flex-wrap items-center justify-end gap-2">
                          {canCancel && (
                            <button
                              type="button"
                              onClick={() => handleCancelRequest(req)}
                              className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                            >
                              {isId ? 'Batalkan Ajuan' : 'Cancel Request'}
                            </button>
                          )}

                          {canApprovePettyCash && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setRejectingId(rejectingId === req.id ? null : req.id);
                                  setRejectReason('');
                                }}
                                className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-rose-200 dark:border-rose-800/70 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                              >
                                {isId ? 'Tolak' : 'Reject'}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleOpenApproveRequest(req)}
                                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-lg bg-[#ED1C24] hover:bg-[#C81018] text-white transition-colors cursor-pointer"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>{isId ? 'Setujui & Posting Jurnal' : 'Approve & Post'}</span>
                              </button>
                            </>
                          )}
                        </div>

                        {canApprovePettyCash && rejectingId === req.id && (
                          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-3 rounded-xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/60">
                            <input
                              type="text"
                              value={rejectReason}
                              onChange={(e) => setRejectReason(e.target.value)}
                              placeholder={
                                isId
                                  ? 'Masukkan alasan penolakan (misal: Lampiran nota belum lengkap)...'
                                  : 'Enter rejection reason...'
                              }
                              className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-rose-200 dark:border-rose-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                            />
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setRejectingId(null);
                                  setRejectReason('');
                                }}
                                className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
                              >
                                {isId ? 'Batal' : 'Cancel'}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleConfirmRejectRequest(req)}
                                className="px-3 py-1.5 text-xs font-bold rounded-lg bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
                              >
                                {isId ? 'Konfirmasi Tolak' : 'Confirm Reject'}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* WORKSPACE TAB 2: FORM LAPORAN / REPORT BUKU KAS KECIL */}
      {workspaceTab === 'REPORT' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {isId ? 'Laporan Buku Kas Kecil & Rekapitulasi Voucher' : 'Petty Cash Ledger & Voucher Report'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {isId ? 'Plafon' : 'Ceiling'}: {formatCurrency(config.ceilingAmount)} ·{' '}
                {isId ? 'Saldo Buku' : 'Book Balance'}: {formatCurrency(config.bookBalance)} ·{' '}
                {isId ? 'Tunai Fisik' : 'Physical Cash'}: {formatCurrency(config.physicalCashBalance)}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 no-print">
              <select
                value={reportFilterType}
                onChange={(e) => setReportFilterType(e.target.value)}
                className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
              >
                <option value="ALL">{isId ? 'Semua Mutasi' : 'All Transactions'}</option>
                <option value="PENDING">{isId ? 'Voucher Belum Replenish' : 'Pending Vouchers'}</option>
                <option value="EXPENSE">{isId ? 'Semua Pengeluaran' : 'All Expenses'}</option>
                <option value="REPLENISH">{isId ? 'Pengisian Kembali' : 'Replenishments'}</option>
                <option value="ESTABLISH">{isId ? 'Pembentukan Dana' : 'Establishments'}</option>
              </select>

              <button
                type="button"
                onClick={handleExportCSV}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>CSV</span>
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-amber-400 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{isId ? 'Cetak' : 'Print'}</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="text-left px-3 py-2.5 font-semibold">{isId ? 'Tanggal' : 'Date'}</th>
                  <th className="text-left px-3 py-2.5 font-semibold">{isId ? 'No. Bukti' : 'Ref No'}</th>
                  <th className="text-left px-3 py-2.5 font-semibold">{isId ? 'Jenis / Metode' : 'Type / Method'}</th>
                  <th className="text-left px-3 py-2.5 font-semibold">{isId ? 'Keterangan & Nota' : 'Description & Receipt'}</th>
                  <th className="text-left px-3 py-2.5 font-semibold">{isId ? 'Akun Beban' : 'Account'}</th>
                  <th className="text-left px-3 py-2.5 font-semibold">Status</th>
                  <th className="text-right px-3 py-2.5 font-semibold">{isId ? 'Masuk (+)' : 'In (+)'}</th>
                  <th className="text-right px-3 py-2.5 font-semibold">{isId ? 'Keluar (-)' : 'Out (-)'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredReportTxs.map((tx) => {
                  const isOut = tx.type === 'EXPENSE';
                  return (
                    <tr
                      key={tx.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 text-slate-700 dark:text-slate-200"
                    >
                      <td className="px-3 py-2.5 whitespace-nowrap font-mono">{formatDate(tx.date)}</td>
                      <td className="px-3 py-2.5 whitespace-nowrap font-mono text-slate-500 dark:text-slate-400">
                        {tx.refNo}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <span className="font-semibold">{tx.type}</span> · {tx.methodAtTx}
                      </td>
                      <td className="px-3 py-2.5 min-w-[220px]">
                        <div className="font-medium text-slate-900 dark:text-white">{tx.description}</div>
                        {(tx.receiptRef || tx.requestedByName || tx.approvedByName) && (
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            {tx.receiptRef ? `Nota: ${tx.receiptRef}` : ''}
                            {tx.replenishedByRef ? ` · Replenish: ${tx.replenishedByRef}` : ''}
                            {(tx.requestedByName || tx.approvedByName) && (
                              <>
                                {tx.receiptRef ? ' · ' : ''}
                                {tx.requestedByName ? `Pengaju: ${tx.requestedByName}` : ''}
                                {tx.requestedByName && tx.approvedByName ? ' · ' : ''}
                                {tx.approvedByName ? `Disetujui: ${tx.approvedByName}` : ''}
                              </>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap font-mono text-[11px] text-slate-500 dark:text-slate-400">
                        {tx.categoryAccountCode || '1-1007'}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <span
                          className={`font-semibold ${
                            tx.status === 'PENDING_REPLENISHMENT'
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-emerald-700 dark:text-emerald-400'
                          }`}
                        >
                          {tx.status === 'PENDING_REPLENISHMENT'
                            ? isId
                              ? 'Menunggu Replenish'
                              : 'Pending'
                            : tx.status === 'REPLENISHED'
                            ? isId
                              ? 'Diisi Kembali'
                              : 'Replenished'
                            : isId
                            ? 'Terposting'
                            : 'Posted'}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400 font-semibold">
                        {!isOut && tx.amount > 0 ? formatCurrency(tx.amount) : '-'}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums text-rose-700 dark:text-rose-400 font-semibold">
                        {isOut ? formatCurrency(tx.amount) : '-'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      <TransactionConfirmationModal
        isOpen={Boolean(confirmPreview)}
        preview={confirmPreview}
        onCancel={() => {
          setConfirmPreview(null);
          setPendingAction(null);
        }}
        onConfirm={() => {
          if (pendingAction) pendingAction();
          setConfirmPreview(null);
          setPendingAction(null);
        }}
      />
    </div>
  );
};
