import React, { useState, useMemo } from 'react';
import {
  FileSpreadsheet,
  PlusCircle,
  CreditCard,
  ShieldAlert,
  RotateCcw,
  Calculator,
  Clock,
  BookOpen,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  Download,
  Printer,
  TrendingUp,
  Lock,
} from 'lucide-react';
import {
  ERPData,
  JournalConfirmationPreview,
  AgingBucketKey,
  WriteOffMethod,
  DiscountAnalysisRecord,
  DiscountInputMode,
} from '../types/erp';
import { erpService, formatDate, formatRupiah } from '../services/erpStore';
import { useApp } from '../context/AppContext';
import { TransactionConfirmationModal } from './TransactionConfirmationModal';
import { AccessRestrictedView } from './AccessRestrictedView';

interface AccountsReceivableViewProps {
  data: ERPData;
  onRefreshData: () => void;
}

type MainARTab = 'INPUT' | 'ANALYZER' | 'AGING' | 'REPORT';
type ARInputFlow = 'CREDIT_SALE' | 'PAYMENT' | 'CKP_WRITEOFF' | 'RECOVERY';
type ReportSubTab = 'CUSTOMER_CARD' | 'AGING_REPORT' | 'DISCOUNT_REPORT';

export const AccountsReceivableView: React.FC<AccountsReceivableViewProps> = ({
  data,
  onRefreshData,
}) => {
  const { formatCurrency, language, hasPermission } = useApp();
  const isId = language === 'id';
  const canSensitiveAR = hasPermission('MANAGE_RECEIVABLES_SENSITIVE');
  const today = new Date().toISOString().split('T')[0];

  const receivables = useMemo(() => data.receivables || [], [data.receivables]);
  const allowanceRecords = useMemo(() => data.allowanceRecords || [], [data.allowanceRecords]);
  const discountAnalyses = useMemo(() => data.discountAnalyses || [], [data.discountAnalyses]);

  const activeInvoices = useMemo(
    () => receivables.filter((r) => erpService.getReceivableRemaining(r) > 0),
    [receivables]
  );
  const discountClauseInvoices = useMemo(
    () => activeInvoices.filter((r) => r.hasDiscountClause),
    [activeInvoices]
  );
  const writtenOffInvoices = useMemo(
    () => receivables.filter((r) => r.status === 'WRITTEN_OFF'),
    [receivables]
  );

  // Navigation & Guide States
  const [activeTab, setActiveTab] = useState<MainARTab>('INPUT');
  const [inputFlow, setInputFlow] = useState<ARInputFlow>('CREDIT_SALE');
  const [reportTab, setReportTab] = useState<ReportSubTab>('CUSTOMER_CARD');
  const [showGuide, setShowGuide] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [successNotice, setSuccessNotice] = useState<string>('');

  // Confirmation Modal State
  const [confirmPreview, setConfirmPreview] = useState<JournalConfirmationPreview | null>(null);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);

  const revenueAccounts = useMemo(
    () =>
      data.chartOfAccounts.filter(
        (a) => a.isActive !== false && a.type === 'REVENUE' && a.normal === 'CREDIT'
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

  // --- SUB-FORM 1: PENJUALAN KREDIT (± KLAUSUL DISKON) ---
  const [saleCustomerMode, setSaleCustomerMode] = useState<'EXISTING' | 'NEW'>('EXISTING');
  const [saleCustomerId, setSaleCustomerId] = useState<string>(data.customers[1]?.id || data.customers[0]?.id || 'C02');
  const [saleNewCustomerName, setSaleNewCustomerName] = useState<string>('');
  const [saleNewCustomerPhone, setSaleNewCustomerPhone] = useState<string>('');
  const [saleDate, setSaleDate] = useState<string>(today);
  const [saleRevAccount, setSaleRevAccount] = useState<string>('4-1001');
  const [saleAmount, setSaleAmount] = useState<string>('4500000');
  const [saleDesc, setSaleDesc] = useState<string>(
    'Paket 8 psg Sneakers Urban Low + Insole & Tali Sepatu'
  );
  const [saleHasDiscount, setSaleHasDiscount] = useState<boolean>(true);
  const [saleDiscountPct, setSaleDiscountPct] = useState<string>('2');
  const [saleDiscountDays, setSaleDiscountDays] = useState<string>('10');
  const [saleNetDays, setSaleNetDays] = useState<string>('30');
  const [saleTradeDiscMode, setSaleTradeDiscMode] = useState<'NONE' | DiscountInputMode>('NONE');
  const [saleTradeDiscValue, setSaleTradeDiscValue] = useState<string>('0');
  const [saleTradeDiscNote, setSaleTradeDiscNote] = useState<string>('');

  // --- SUB-FORM 2: PELUNASAN PIUTANG (TANPA DISKON / AMBIL DISKON / LEWAT DISKON) ---
  const [payInvoiceId, setPayInvoiceId] = useState<string>(activeInvoices[0]?.id || '');
  const selectedPayInv = useMemo(
    () => activeInvoices.find((i) => i.id === payInvoiceId) || activeInvoices[0],
    [activeInvoices, payInvoiceId]
  );
  const [payDate, setPayDate] = useState<string>(today);
  const [payMode, setPayMode] = useState<'NO_DISCOUNT_REGULAR' | 'WITH_DISCOUNT' | 'FORFEITED_DISCOUNT'>(
    selectedPayInv?.hasDiscountClause ? 'WITH_DISCOUNT' : 'NO_DISCOUNT_REGULAR'
  );
  const [payPrincipal, setPayPrincipal] = useState<string>(
    selectedPayInv ? String(erpService.getReceivableRemaining(selectedPayInv)) : '0'
  );
  const [payTargetAccount, setPayTargetAccount] = useState<string>('1-1002');
  const [payNotes, setPayNotes] = useState<string>('');

  const handleSelectPayInvoice = (invId: string) => {
    setPayInvoiceId(invId);
    const inv = activeInvoices.find((i) => i.id === invId);
    if (inv) {
      const rem = erpService.getReceivableRemaining(inv);
      setPayPrincipal(String(rem));
      if (!inv.hasDiscountClause) {
        setPayMode('NO_DISCOUNT_REGULAR');
      } else if (inv.discountDeadlineDate && payDate <= inv.discountDeadlineDate) {
        setPayMode('WITH_DISCOUNT');
      } else {
        setPayMode('FORFEITED_DISCOUNT');
      }
    }
  };

  // --- SUB-FORM 3: CKP & PENGHAPUSAN PIUTANG ---
  const [ckpBasis, setCkpBasis] = useState<'AGING_SCHEDULE' | 'RECEIVABLES_PCT' | 'CREDIT_SALES_PCT'>(
    'AGING_SCHEDULE'
  );
  const [ckpRatePct, setCkpRatePct] = useState<string>('5');
  const [ckpDate, setCkpDate] = useState<string>(today);

  const [woInvoiceId, setWoInvoiceId] = useState<string>(
    activeInvoices[activeInvoices.length - 1]?.id || activeInvoices[0]?.id || ''
  );
  const [woDate, setWoDate] = useState<string>(today);
  const [woMethod, setWoMethod] = useState<WriteOffMethod>('ALLOWANCE');
  const [woReason, setWoReason] = useState<string>(
    'Pelanggan gagal bayar dan melewati masa penagihan > 90 hari'
  );

  // --- SUB-FORM 4: PEMULIHAN PIUTANG TERHAPUS ---
  const [recInvoiceId, setRecInvoiceId] = useState<string>(writtenOffInvoices[0]?.id || '');
  const selectedRecInv = useMemo(
    () => writtenOffInvoices.find((i) => i.id === recInvoiceId) || writtenOffInvoices[0],
    [writtenOffInvoices, recInvoiceId]
  );
  const [recDate, setRecDate] = useState<string>(today);
  const [recAmount, setRecAmount] = useState<string>(
    selectedRecInv ? String(selectedRecInv.writtenOffAmount) : '0'
  );
  const [recTargetAccount, setRecTargetAccount] = useState<string>('1-1002');
  const [recNotes, setRecNotes] = useState<string>(
    'Pelanggan melunasi kembali tagihan yang sempat dihapuskan'
  );

  // --- AGING SCHEDULE STATE ---
  const [agingAsOfDate, setAgingAsOfDate] = useState<string>(today);
  const [agingRates, setAgingRates] = useState<Record<AgingBucketKey, number>>({
    CURRENT: 1,
    DAYS_1_30: 3,
    DAYS_31_60: 10,
    DAYS_61_90: 25,
    OVER_90: 50,
  });

  const agingResult = useMemo(
    () => erpService.computeAgingSchedule(agingAsOfDate, agingRates),
    [agingAsOfDate, agingRates, receivables]
  );

  // --- DISCOUNT VS OPPORTUNITY ANALYZER STATE ---
  const [anaInvoiceId, setAnaInvoiceId] = useState<string>(discountClauseInvoices[0]?.id || 'CUSTOM');
  const [anaAmount, setAnaAmount] = useState<string>(
    String(discountClauseInvoices[0]?.originalAmount || 4650000)
  );
  const [anaDiscountPct, setAnaDiscountPct] = useState<string>(
    String(discountClauseInvoices[0]?.discountPercent || 2)
  );
  const [anaDiscountDays, setAnaDiscountDays] = useState<string>(
    String(discountClauseInvoices[0]?.discountDays || 10)
  );
  const [anaNetDays, setAnaNetDays] = useState<string>(
    String(discountClauseInvoices[0]?.netDays || 30)
  );
  const [anaOppReturnPct, setAnaOppReturnPct] = useState<string>('24');
  const [anaOppDesc, setAnaOppDesc] = useState<string>(
    'Peluang restock promo Sneakers Fast-Moving atau investasi modal kerja lain'
  );

  const liveDiscountAnalysis: DiscountAnalysisRecord = useMemo(
    () =>
      erpService.analyzeDiscountOpportunity({
        invoiceId: anaInvoiceId !== 'CUSTOM' ? anaInvoiceId : undefined,
        invoiceAmount: Number(anaAmount) || 1000000,
        discountPercent: Number(anaDiscountPct) || 2,
        discountDays: Number(anaDiscountDays) || 10,
        netDays: Number(anaNetDays) || 30,
        opportunityReturnAnnualPct: Number(anaOppReturnPct) || 0,
        opportunityDescription: anaOppDesc,
        saveToHistory: false,
      }),
    [anaInvoiceId, anaAmount, anaDiscountPct, anaDiscountDays, anaNetDays, anaOppReturnPct, anaOppDesc]
  );

  // --- CUSTOMER CARD FILTER ---
  const [reportCustomerFilter, setReportCustomerFilter] = useState<string>('ALL');

  // --- KPI METRICS ---
  const totalGrossReceivables = useMemo(
    () => activeInvoices.reduce((s, r) => s + erpService.getReceivableRemaining(r), 0),
    [activeInvoices]
  );
  const currentAllowance = erpService.getCurrentAllowanceBalance();
  const netRealizableReceivables = totalGrossReceivables - currentAllowance;
  const totalDiscountsTaken = useMemo(
    () => receivables.reduce((s, r) => s + r.discountTakenAmount, 0),
    [receivables]
  );
  const overdueCount = useMemo(
    () => agingResult.invoiceDetails.filter((d) => d.daysPastDue > 0).length,
    [agingResult]
  );

  // --- FORM HANDLERS (ALL ROUTE TO CONFIRMATION MODAL FIRST) ---
  const handleCreditSaleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessNotice('');
    try {
      const payload = {
        customerId: saleCustomerMode === 'EXISTING' ? saleCustomerId : undefined,
        newCustomerName: saleCustomerMode === 'NEW' ? saleNewCustomerName : undefined,
        newCustomerPhone: saleCustomerMode === 'NEW' ? saleNewCustomerPhone : undefined,
        date: saleDate,
        description: saleDesc,
        revenueAccountCode: saleRevAccount,
        amount: Number(saleAmount) || 0,
        tradeDiscountMode: saleTradeDiscMode,
        tradeDiscountValue: Number(saleTradeDiscValue) || 0,
        tradeDiscountNote: saleTradeDiscNote.trim() || undefined,
        hasDiscountClause: saleHasDiscount,
        discountPercent: Number(saleDiscountPct) || 0,
        discountDays: Number(saleDiscountDays) || 0,
        netDays: Number(saleNetDays) || 30,
      };
      const preview = erpService.previewCreditSale(payload);
      setConfirmPreview(preview);
      setPendingAction(() => () => {
        const res = erpService.recordCreditSale(payload);
        onRefreshData();
        setSaleNewCustomerName('');
        setSaleNewCustomerPhone('');
        setSaleTradeDiscMode('NONE');
        setSaleTradeDiscValue('0');
        setSaleTradeDiscNote('');
        setPayInvoiceId(res.receivable.id);
        setPayPrincipal(String(res.receivable.originalAmount));
        setSuccessNotice(
          isId
            ? `Faktur penjualan kredit ${res.receivable.invoiceNo} (${res.receivable.termsLabel}) berhasil dicatat & dijurnal.`
            : `Credit invoice ${res.receivable.invoiceNo} posted.`
        );
      });
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memvalidasi penjualan kredit.');
    }
  };

  const handlePaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessNotice('');
    if (!selectedPayInv) {
      setErrorMsg(isId ? 'Tidak ada faktur piutang aktif.' : 'No open receivable selected.');
      return;
    }
    try {
      const payload = {
        invoiceId: selectedPayInv.id,
        date: payDate,
        paymentMode: payMode,
        principalToSettle: Number(payPrincipal) || 0,
        targetAccountCode: payTargetAccount,
        notes: payNotes,
      };
      const preview = erpService.previewReceivablePayment(payload);
      setConfirmPreview(preview);
      setPendingAction(() => () => {
        const res = erpService.recordReceivablePayment(payload);
        onRefreshData();
        setPayNotes('');
        const nextOpen = (erpService.getData().receivables || []).find(
          (r) => erpService.getReceivableRemaining(r) > 0
        );
        if (nextOpen) {
          setPayInvoiceId(nextOpen.id);
          setPayPrincipal(String(erpService.getReceivableRemaining(nextOpen)));
        }
        setSuccessNotice(
          isId
            ? `Pelunasan piutang ${res.receivable.invoiceNo} (${res.journalEntry.refNo}) berhasil diposting.`
            : `Receivable payment ${res.journalEntry.refNo} posted.`
        );
      });
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memvalidasi pelunasan.');
    }
  };

  const handleAllowanceSubmit = (
    overrideBasis?: 'AGING_SCHEDULE' | 'RECEIVABLES_PCT' | 'CREDIT_SALES_PCT'
  ) => {
    setErrorMsg('');
    setSuccessNotice('');
    const chosenBasis = overrideBasis || ckpBasis;
    try {
      const payload = {
        date: overrideBasis ? agingAsOfDate : ckpDate,
        basis: chosenBasis,
        ratePct: Number(ckpRatePct) || 5,
        agingEstimatedLoss: agingResult.totalEstimatedLoss,
      };
      const preview = erpService.previewAllowanceProvision(payload);
      setConfirmPreview(preview);
      setPendingAction(() => () => {
        const res = erpService.recordAllowanceProvision(payload);
        onRefreshData();
        setSuccessNotice(
          isId
            ? `Penyesuaian Cadangan Kerugian Piutang (${res.journalEntry.refNo}) berhasil diposting. Saldo CKP baru: ${formatCurrency(
                res.record.targetAllowanceBalance
              )}.`
            : `Bad debt allowance (${res.journalEntry.refNo}) posted.`
        );
      });
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memproses CKP.');
    }
  };

  const handleWriteOffSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessNotice('');
    try {
      const payload = {
        invoiceId: woInvoiceId,
        date: woDate,
        method: woMethod,
        reason: woReason,
      };
      const preview = erpService.previewWriteOffReceivable(payload);
      setConfirmPreview(preview);
      setPendingAction(() => () => {
        const res = erpService.writeOffReceivable(payload);
        onRefreshData();
        setRecInvoiceId(res.receivable.id);
        setRecAmount(String(res.receivable.writtenOffAmount));
        setSuccessNotice(
          isId
            ? `Penghapusan piutang ${res.receivable.invoiceNo} (${res.journalEntry.refNo}) berhasil diposting. Anda dapat memulihkannya di menu Pemulihan jika pelanggan membayar kembali.`
            : `Invoice ${res.receivable.invoiceNo} written off.`
        );
      });
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menghapus piutang.');
    }
  };

  const handleRecoverySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessNotice('');
    if (!selectedRecInv) {
      setErrorMsg(isId ? 'Tidak ada piutang berstatus dihapuskan.' : 'No written-off invoice selected.');
      return;
    }
    try {
      const payload = {
        invoiceId: selectedRecInv.id,
        date: recDate,
        recoverAmount: Number(recAmount) || 0,
        targetAccountCode: recTargetAccount,
        notes: recNotes,
      };
      const preview = erpService.previewRecoverWrittenOffReceivable(payload);
      setConfirmPreview(preview);
      setPendingAction(() => () => {
        const res = erpService.recoverWrittenOffReceivable(payload);
        onRefreshData();
        setSuccessNotice(
          isId
            ? `Pemulihan & pelunasan piutang ${res.receivable.invoiceNo} (${res.journalEntry.refNo}) berhasil diposting.`
            : `Bad debt recovery ${res.journalEntry.refNo} posted.`
        );
      });
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memulihkan piutang.');
    }
  };

  const handleSaveDiscountAnalysis = () => {
    erpService.analyzeDiscountOpportunity({
      invoiceId: anaInvoiceId !== 'CUSTOM' ? anaInvoiceId : undefined,
      invoiceAmount: Number(anaAmount) || 1000000,
      discountPercent: Number(anaDiscountPct) || 2,
      discountDays: Number(anaDiscountDays) || 10,
      netDays: Number(anaNetDays) || 30,
      opportunityReturnAnnualPct: Number(anaOppReturnPct) || 0,
      opportunityDescription: anaOppDesc,
      saveToHistory: true,
    });
    onRefreshData();
    setSuccessNotice(
      isId
        ? 'Hasil analisis keputusan diskon berhasil disimpan ke Laporan Analisis Keputusan Diskon.'
        : 'Discount decision analysis saved to Report.'
    );
  };

  const filteredReportInvoices = useMemo(() => {
    if (reportCustomerFilter === 'ALL') return receivables;
    return receivables.filter((r) => r.customerId === reportCustomerFilter);
  }, [receivables, reportCustomerFilter]);

  const handleExportReceivablesCSV = () => {
    const rows = [
      ['No Faktur', 'Tanggal', 'Jatuh Tempo', 'Pelanggan', 'Termin', 'Tagihan Awal', 'Terbayar', 'Diskon', 'Dihapuskan', 'Sisa Piutang', 'Status'],
      ...filteredReportInvoices.map((r) => [
        r.invoiceNo,
        r.issueDate,
        r.dueDate,
        `"${r.customerName.replace(/"/g, '""')}"`,
        `"${r.termsLabel}"`,
        String(r.originalAmount),
        String(r.paidAmount),
        String(r.discountTakenAmount),
        String(r.writtenOffAmount),
        String(erpService.getReceivableRemaining(r)),
        r.status,
      ]),
    ];
    const csv = 'data:text/csv;charset=utf-8,' + rows.map((x) => x.join(',')).join('\n');
    const link = document.createElement('a');
    link.href = encodeURI(csv);
    link.download = `Kartu_Piutang_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Header & Workspace Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-3 border-b border-slate-200 dark:border-slate-800 no-print">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <span>{isId ? 'Manajemen Piutang Dagang & Analisis Kredit' : 'Accounts Receivable & Credit Analysis'}</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {isId
              ? 'Penjualan kredit (± termin diskon), pelunasan, analisis peluang kas, aging schedule, CKP, penghapusan, dan pemulihan piutang'
              : 'Credit sales (± discount terms), settlements, opportunity analyzer, aging schedule, allowance, write-off & recovery'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg shrink-0">
          {[
            { id: 'INPUT' as const, label: isId ? 'Form Input' : 'Input Forms', locked: false },
            { id: 'ANALYZER' as const, label: isId ? 'Analisis Diskon' : 'Discount Analyzer', locked: !canSensitiveAR },
            { id: 'AGING' as const, label: 'Aging Schedule', locked: false },
            { id: 'REPORT' as const, label: isId ? 'Laporan & Kartu' : 'Reports & Ledger', locked: false },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <span>{tab.label}</span>
              {tab.locked && <Lock className="w-3 h-3 text-slate-400" />}
            </button>
          ))}
        </div>
      </div>

      {/* Collapsible Quick Usage Guide (Panduan Pemakaian Singkat) */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden no-print">
        <button
          type="button"
          onClick={() => setShowGuide((v) => !v)}
          className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-100">
            <BookOpen className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
            <span>{isId ? 'Panduan Pemakaian Singkat — Piutang Dagang' : 'Quick Usage Guide — Accounts Receivable'}</span>
          </div>
          {showGuide ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
        </button>
        {showGuide && (
          <div className="px-4 pb-4 pt-1 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 md:grid-cols-4 gap-3 text-xs text-slate-600 dark:text-slate-300">
            <div className="space-y-1">
              <div className="font-bold text-slate-900 dark:text-white">
                {isId ? '01. Input Kredit & Pelunasan' : '01. Credit Sales & Settlement'}
              </div>
              <p>
                {isId
                  ? 'Catat penjualan kredit dengan atau tanpa termin diskon (mis. 2/10, n/30), lalu proses pelunasan normal, dengan diskon, atau lewat diskon.'
                  : 'Create credit invoices with/without discount terms and settle with or without early payment discount.'}
              </p>
            </div>
            <div className="space-y-1">
              <div className="font-bold text-slate-900 dark:text-white">
                {isId ? '02. Analisis Diskon vs Oportunitas' : '02. Discount Opportunity Analysis'}
              </div>
              <p>
                {isId
                  ? 'Buka tab Analisis Diskon untuk membandingkan biaya implisit diskon terhadap peluang investasi/restock lain sebelum memutuskan bayar cepat.'
                  : 'Compare annualized discount yield against alternative cash opportunities before deciding.'}
              </p>
            </div>
            <div className="space-y-1">
              <div className="font-bold text-slate-900 dark:text-white">
                {isId ? '03. Aging, CKP, Hapus & Pulihkan' : '03. Aging, Allowance, Write-off & Recovery'}
              </div>
              <p>
                {isId
                  ? 'Cek kelompok umur piutang di Aging Schedule, bentuk CKP (1-1008), hapus piutang macet (Cadangan/Langsung), dan pulihkan bila tertagih kembali.'
                  : 'Review overdue buckets, adjust allowance, write off uncollectible accounts, or recover paid write-offs.'}
              </p>
            </div>
            <div className="space-y-1">
              <div className="font-bold text-slate-900 dark:text-white">
                {isId ? '04. Konfirmasi & Baca Laporan' : '04. Confirm & Read Reports'}
              </div>
              <p>
                {isId
                  ? 'Setiap aksi menampilkan Form Konfirmasi pratinjau jurnal. Pantau Kartu Piutang, Aging, dan Keputusan Diskon di tab Laporan.'
                  : 'Every submit previews balanced Debit/Credit journals before posting. View ledgers in Reports.'}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-1">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {isId ? 'Piutang Usaha Bruto (1-1003)' : 'Gross Accounts Receivable'}
          </div>
          <div className="text-xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
            {formatCurrency(totalGrossReceivables)}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            {activeInvoices.length} {isId ? 'faktur aktif' : 'open invoices'} · {overdueCount}{' '}
            {isId ? 'lewat jatuh tempo' : 'overdue'}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-1">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {isId ? 'Cadangan Kerugian Piutang (1-1008)' : 'Allowance for Doubtful Accounts'}
          </div>
          <div className="text-xl font-extrabold font-mono tabular-nums text-amber-700 dark:text-amber-400">
            {formatCurrency(currentAllowance)}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            {isId ? 'Nilai Bersih (NRV):' : 'Net Realizable:'}{' '}
            <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
              {formatCurrency(netRealizableReceivables)}
            </span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-1">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {isId ? 'Taksiran Kerugian Aging Saat Ini' : 'Aging Schedule Est. Loss'}
          </div>
          <div className="text-xl font-extrabold font-mono tabular-nums text-rose-700 dark:text-rose-400">
            {formatCurrency(agingResult.totalEstimatedLoss)}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            {isId ? 'Selisih vs CKP:' : 'Delta vs Allowance:'}{' '}
            <span className="font-mono font-semibold">
              {formatCurrency(agingResult.totalEstimatedLoss - currentAllowance)}
            </span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-1">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {isId ? 'Potongan Diskon & Dihapuskan' : 'Sales Discounts & Written-Off'}
          </div>
          <div className="text-xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
            {formatCurrency(totalDiscountsTaken)}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            {writtenOffInvoices.length} {isId ? 'faktur dihapuskan (siap pulih)' : 'written-off invoices'}
          </div>
        </div>
      </div>

      {/* Feedback Alerts */}
      {errorMsg && (
        <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-xs text-rose-800 dark:text-rose-200">
          <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}
      {successNotice && (
        <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-xs text-emerald-800 dark:text-emerald-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
          <span>{successNotice}</span>
        </div>
      )}

      {/* TAB 1: FORM INPUT TRANSAKSI PIUTANG */}
      {activeTab === 'INPUT' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 7 cols: Interactive Forms */}
          <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-5">
            {/* Input Flow Selector */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
              <button
                type="button"
                onClick={() => {
                  setInputFlow('CREDIT_SALE');
                  setErrorMsg('');
                }}
                className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  inputFlow === 'CREDIT_SALE'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <PlusCircle className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{isId ? 'Jual Kredit' : 'Credit Sale'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setInputFlow('PAYMENT');
                  if (selectedPayInv) handleSelectPayInvoice(selectedPayInv.id);
                  setErrorMsg('');
                }}
                className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  inputFlow === 'PAYMENT'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <CreditCard className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{isId ? 'Pelunasan' : 'Settlement'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setInputFlow('CKP_WRITEOFF');
                  setErrorMsg('');
                }}
                className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  inputFlow === 'CKP_WRITEOFF'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{isId ? 'CKP & Hapus' : 'CKP & Write-Off'}</span>
                {!canSensitiveAR && <Lock className="w-3 h-3 text-slate-400 shrink-0" />}
              </button>

              <button
                type="button"
                onClick={() => {
                  setInputFlow('RECOVERY');
                  if (writtenOffInvoices[0]) {
                    setRecInvoiceId(writtenOffInvoices[0].id);
                    setRecAmount(String(writtenOffInvoices[0].writtenOffAmount));
                  }
                  setErrorMsg('');
                }}
                className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  inputFlow === 'RECOVERY'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{isId ? 'Pemulihan' : 'Recovery'}</span>
                {!canSensitiveAR && <Lock className="w-3 h-3 text-slate-400 shrink-0" />}
              </button>
            </div>

            {/* FLOW A: PENJUALAN KREDIT (± KLAUSUL DISKON) */}
            {inputFlow === 'CREDIT_SALE' && (
              <form onSubmit={handleCreditSaleSubmit} className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-xs font-bold text-slate-900 dark:text-white">
                    {isId ? 'Input Penjualan Kredit Baru' : 'New Credit Sale Invoice'}
                  </span>
                  <div className="flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg text-[11px]">
                    <button
                      type="button"
                      onClick={() => setSaleHasDiscount(true)}
                      className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                        saleHasDiscount
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {isId ? 'Dengan Klausul Diskon' : 'With Discount Terms'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSaleHasDiscount(false)}
                      className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                        !saleHasDiscount
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {isId ? 'Tanpa Klausul Diskon' : 'No Discount Terms'}
                    </button>
                  </div>
                </div>

                {/* Customer Selector */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <label className="font-semibold text-slate-700 dark:text-slate-300">
                      {isId ? 'Pelanggan / Komunitas Pembeli' : 'Customer'}
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setSaleCustomerMode((m) => (m === 'EXISTING' ? 'NEW' : 'EXISTING'))
                      }
                      className="text-blue-600 dark:text-blue-400 font-semibold hover:underline cursor-pointer"
                    >
                      {saleCustomerMode === 'EXISTING'
                        ? isId
                          ? '+ Tambah Pelanggan Baru'
                          : '+ New Customer'
                        : isId
                        ? 'Pilih Pelanggan Tersedia'
                        : 'Select Existing'}
                    </button>
                  </div>

                  {saleCustomerMode === 'EXISTING' ? (
                    <select
                      value={saleCustomerId}
                      onChange={(e) => setSaleCustomerId(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                    >
                      {data.customers.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.phone})
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        value={saleNewCustomerName}
                        onChange={(e) => setSaleNewCustomerName(e.target.value)}
                        placeholder={isId ? 'Nama toko / komunitas / klien' : 'Customer name'}
                        required
                        className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                      />
                      <input
                        type="text"
                        value={saleNewCustomerPhone}
                        onChange={(e) => setSaleNewCustomerPhone(e.target.value)}
                        placeholder={isId ? 'No. HP / WhatsApp' : 'Phone number'}
                        className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                      />
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {isId ? 'Tanggal Faktur' : 'Invoice Date'}
                    </label>
                    <input
                      type="date"
                      value={saleDate}
                      onChange={(e) => setSaleDate(e.target.value)}
                      required
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {isId ? 'Kategori Pendapatan' : 'Revenue Category'}
                    </label>
                    <select
                      value={saleRevAccount}
                      onChange={(e) => setSaleRevAccount(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                    >
                      {revenueAccounts.map((acc) => (
                        <option key={acc.code} value={acc.code}>
                          {acc.code} · {acc.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {isId ? 'Nilai Penjualan Bruto (Rp)' : 'Gross Credit Amount (IDR)'}
                    </label>
                    <input
                      type="number"
                      min={1000}
                      value={saleAmount}
                      onChange={(e) => setSaleAmount(e.target.value)}
                      required
                      className="w-full px-3 py-2 text-xs font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                {/* Diskon Langsung Faktur Kredit (Opsional) */}
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      {isId ? 'Potongan Langsung Faktur (4-1003, Opsional)' : 'Direct Invoice Trade Discount (Optional)'}
                    </span>
                    <div className="flex items-center gap-1 p-0.5 bg-slate-200/70 dark:bg-slate-700/60 rounded-lg text-[11px]">
                      <button
                        type="button"
                        onClick={() => setSaleTradeDiscMode('NONE')}
                        className={`px-2 py-0.5 rounded-md font-semibold cursor-pointer ${
                          saleTradeDiscMode === 'NONE'
                            ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {isId ? 'Tidak Ada' : 'None'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setSaleTradeDiscMode('PERCENT')}
                        className={`px-2 py-0.5 rounded-md font-semibold cursor-pointer ${
                          saleTradeDiscMode === 'PERCENT'
                            ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        %
                      </button>
                      <button
                        type="button"
                        onClick={() => setSaleTradeDiscMode('AMOUNT')}
                        className={`px-2 py-0.5 rounded-md font-semibold cursor-pointer ${
                          saleTradeDiscMode === 'AMOUNT'
                            ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        Rp
                      </button>
                    </div>
                  </div>
                  {saleTradeDiscMode !== 'NONE' && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                          {saleTradeDiscMode === 'PERCENT' ? 'Persen (%)' : 'Nominal (Rp)'}
                        </label>
                        <input
                          type="number"
                          min="0"
                          step={saleTradeDiscMode === 'PERCENT' ? '0.5' : '1000'}
                          value={saleTradeDiscValue}
                          onChange={(e) => setSaleTradeDiscValue(e.target.value)}
                          className="w-full px-3 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                          {isId ? 'Catatan Diskon Faktur' : 'Discount Note'}
                        </label>
                        <input
                          type="text"
                          placeholder={isId ? 'cth: Diskon grosir komunitas' : 'e.g., Bulk discount'}
                          value={saleTradeDiscNote}
                          onChange={(e) => setSaleTradeDiscNote(e.target.value)}
                          className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                        />
                      </div>
                      <div className="flex flex-col justify-end text-right text-xs">
                        <span className="text-[10px] text-slate-500 dark:text-slate-400">
                          {isId ? 'Piutang Bersih (1-1003)' : 'Net Receivable'}
                        </span>
                        <span className="font-mono font-bold text-blue-700 dark:text-blue-400 py-1.5">
                          {formatCurrency(
                            Math.max(
                              0,
                              (Number(saleAmount) || 0) -
                                erpService.computeDiscountRupiah(
                                  Number(saleAmount) || 0,
                                  saleTradeDiscMode,
                                  Number(saleTradeDiscValue) || 0
                                )
                            )
                          )}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Payment Terms */}
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    {saleHasDiscount
                      ? isId
                        ? `Termin Syarat Diskon: ${saleDiscountPct}/${saleDiscountDays}, n/${saleNetDays}`
                        : `Discount Terms: ${saleDiscountPct}/${saleDiscountDays}, n/${saleNetDays}`
                      : isId
                      ? `Termin Kredit Reguler: n/${saleNetDays} (Tanpa Diskon)`
                      : `Regular Credit Terms: n/${saleNetDays} (No Discount)`}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {saleHasDiscount && (
                      <>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                            {isId ? 'Diskon (%)' : 'Discount (%)'}
                          </label>
                          <input
                            type="number"
                            step="0.5"
                            min={0.5}
                            max={40}
                            value={saleDiscountPct}
                            onChange={(e) => setSaleDiscountPct(e.target.value)}
                            required
                            className="w-full px-3 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                            {isId ? 'Batas Hari Diskon' : 'Discount Period (Days)'}
                          </label>
                          <input
                            type="number"
                            min={1}
                            value={saleDiscountDays}
                            onChange={(e) => setSaleDiscountDays(e.target.value)}
                            required
                            className="w-full px-3 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                          />
                        </div>
                      </>
                    )}
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                        {isId ? 'Jatuh Tempo Kredit (n/Hari)' : 'Net Credit Period (Days)'}
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={saleNetDays}
                        onChange={(e) => setSaleNetDays(e.target.value)}
                        required
                        className="w-full px-3 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isId ? 'Rincian Produk Sepatu / Jasa Cuci' : 'Items / Service Description'}
                  </label>
                  <input
                    type="text"
                    value={saleDesc}
                    onChange={(e) => setSaleDesc(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-slate-900 dark:bg-amber-500 dark:text-slate-950 rounded-lg hover:bg-slate-800 dark:hover:bg-amber-400 transition-colors cursor-pointer"
                  >
                    <span>{isId ? 'Lanjut ke Form Konfirmasi' : 'Proceed to Confirmation'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </form>
            )}

            {/* FLOW B: PELUNASAN PIUTANG (3 SKENARIO LENGKAP) */}
            {inputFlow === 'PAYMENT' && (
              <form onSubmit={handlePaymentSubmit} className="space-y-4">
                <div className="pb-2 border-b border-slate-100 dark:border-slate-800 text-xs font-bold text-slate-900 dark:text-white">
                  {isId ? 'Form Pelunasan Piutang Pelanggan' : 'Customer Receivable Settlement Form'}
                </div>

                {activeInvoices.length === 0 ? (
                  <div className="p-4 text-xs text-slate-500 dark:text-slate-400 text-center border border-slate-200 dark:border-slate-800 rounded-xl">
                    {isId ? 'Semua faktur piutang sudah lunas.' : 'All receivable invoices are paid.'}
                  </div>
                ) : (
                  <>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isId ? 'Pilih Faktur Piutang Aktif' : 'Select Open Invoice'}
                      </label>
                      <select
                        value={selectedPayInv?.id || ''}
                        onChange={(e) => handleSelectPayInvoice(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                      >
                        {activeInvoices.map((inv) => (
                          <option key={inv.id} value={inv.id}>
                            {inv.invoiceNo} · {inv.customerName} · {inv.termsLabel} · Sisa{' '}
                            {formatRupiah(erpService.getReceivableRemaining(inv))}
                          </option>
                        ))}
                      </select>
                    </div>

                    {selectedPayInv && (
                      <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 text-xs space-y-1">
                        <div className="flex justify-between">
                          <span className="text-slate-500 dark:text-slate-400">
                            {isId ? 'Syarat Kredit:' : 'Credit Terms:'}
                          </span>
                          <span className="font-mono font-bold text-slate-900 dark:text-white">
                            {selectedPayInv.termsLabel}
                          </span>
                        </div>
                        {selectedPayInv.discountDeadlineDate && (
                          <div className="flex justify-between">
                            <span className="text-slate-500 dark:text-slate-400">
                              {isId ? 'Batas Diskon:' : 'Discount Deadline:'}
                            </span>
                            <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                              {formatDate(selectedPayInv.discountDeadlineDate)} (
                              {payDate <= selectedPayInv.discountDeadlineDate
                                ? isId
                                  ? 'Masih Berlaku'
                                  : 'Eligible'
                                : isId
                                ? 'Sudah Lewat'
                                : 'Expired'}
                              )
                            </span>
                          </div>
                        )}
                      </div>
                    )}

                    {/* 3 Explicit Payment Scenarios */}
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                        {isId ? 'Skenario Pelunasan Piutang' : 'Settlement Scenario'}
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <button
                          type="button"
                          onClick={() => setPayMode('NO_DISCOUNT_REGULAR')}
                          className={`p-2.5 text-left text-xs rounded-xl border transition-colors cursor-pointer ${
                            payMode === 'NO_DISCOUNT_REGULAR'
                              ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 border-slate-900 dark:border-amber-500 font-semibold'
                              : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          <div>{isId ? '1. Tanpa Klausul Diskon' : '1. Regular (No Clause)'}</div>
                          <div className="text-[10px] opacity-80 mt-0.5">
                            {isId ? 'Penuh / cicilan reguler' : 'Full or partial installment'}
                          </div>
                        </button>

                        <button
                          type="button"
                          disabled={!selectedPayInv?.hasDiscountClause}
                          onClick={() => setPayMode('WITH_DISCOUNT')}
                          className={`p-2.5 text-left text-xs rounded-xl border transition-colors cursor-pointer disabled:opacity-40 ${
                            payMode === 'WITH_DISCOUNT'
                              ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 border-slate-900 dark:border-amber-500 font-semibold'
                              : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          <div>{isId ? '2. Mengambil Diskon' : '2. Taking Discount'}</div>
                          <div className="text-[10px] opacity-80 mt-0.5">
                            {selectedPayInv?.hasDiscountClause
                              ? `Potongan ${selectedPayInv.discountPercent}% (4-1003)`
                              : isId
                              ? 'Faktur tanpa diskon'
                              : 'Not applicable'}
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => setPayMode('FORFEITED_DISCOUNT')}
                          className={`p-2.5 text-left text-xs rounded-xl border transition-colors cursor-pointer ${
                            payMode === 'FORFEITED_DISCOUNT'
                              ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 border-slate-900 dark:border-amber-500 font-semibold'
                              : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          <div>{isId ? '3. Tanpa Ambil Diskon' : '3. Forgoing Discount'}</div>
                          <div className="text-[10px] opacity-80 mt-0.5">
                            {isId ? 'Bayar penuh / lewat termin' : 'Full payment after discount'}
                          </div>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isId ? 'Tanggal Bayar' : 'Payment Date'}
                        </label>
                        <input
                          type="date"
                          value={payDate}
                          onChange={(e) => setPayDate(e.target.value)}
                          required
                          className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isId ? 'Masuk ke Akun' : 'Deposit Account'}
                        </label>
                        <select
                          value={payTargetAccount}
                          onChange={(e) => setPayTargetAccount(e.target.value)}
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
                          {isId ? 'Pokok Piutang Dilunasi (Rp)' : 'Principal Settled (IDR)'}
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={selectedPayInv ? erpService.getReceivableRemaining(selectedPayInv) : undefined}
                          value={payPrincipal}
                          onChange={(e) => setPayPrincipal(e.target.value)}
                          required
                          className="w-full px-3 py-2 text-xs font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isId ? 'Catatan Pelunasan' : 'Payment Notes'}
                      </label>
                      <input
                        type="text"
                        value={payNotes}
                        onChange={(e) => setPayNotes(e.target.value)}
                        placeholder={isId ? 'Transfer pelunasan / cicilan piutang' : 'Transfer settlement'}
                        className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                      />
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-slate-900 dark:bg-amber-500 dark:text-slate-950 rounded-lg hover:bg-slate-800 dark:hover:bg-amber-400 transition-colors cursor-pointer"
                      >
                        <span>{isId ? 'Lanjut ke Form Konfirmasi' : 'Proceed to Confirmation'}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </>
                )}
              </form>
            )}

            {/* FLOW C: PEMBENTUKAN CKP & PENGHAPUSAN PIUTANG */}
            {inputFlow === 'CKP_WRITEOFF' && !canSensitiveAR && (
              <AccessRestrictedView
                featureTitle={isId ? 'Pembentukan CKP & Penghapusan Piutang Terkunci' : 'Allowance (CKP) & Write-Off Locked'}
                description={
                  isId
                    ? 'Membentuk Cadangan Kerugian Piutang (CKP) maupun menghapuskan piutang tak tertagih hanya diizinkan untuk Pemilik.'
                    : 'Creating Allowance for Doubtful Accounts or writing off receivables is restricted to the Owner.'
                }
                toggleHint={
                  isId
                    ? 'Pemilik dapat membuka akses ini melalui Toggle "Kelola CKP, Penghapusan & Pemulihan Piutang".'
                    : 'Owner can enable "Manage Allowance (CKP), Write-offs & Recovery".'
                }
                onGoOperational={() => setInputFlow('PAYMENT')}
              />
            )}
            {inputFlow === 'CKP_WRITEOFF' && canSensitiveAR && (
              <div className="space-y-6">
                {/* Part 1: Pembentukan Cadangan Kerugian Piutang (CKP) */}
                <div className="space-y-3 pb-5 border-b border-slate-200 dark:border-slate-800">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                      {isId
                        ? 'A. Pembentukan / Penyesuaian Cadangan Kerugian Piutang (1-1008)'
                        : 'A. Allowance for Doubtful Accounts Provision (1-1008)'}
                    </h4>
                    <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                      CKP Saat Ini: {formatCurrency(currentAllowance)}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isId ? 'Metode Dasar CKP' : 'Provision Basis'}
                      </label>
                      <select
                        value={ckpBasis}
                        onChange={(e) =>
                          setCkpBasis(
                            e.target.value as 'AGING_SCHEDULE' | 'RECEIVABLES_PCT' | 'CREDIT_SALES_PCT'
                          )
                        }
                        className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                      >
                        <option value="AGING_SCHEDULE">
                          {isId
                            ? `Umur Piutang / Aging (${formatRupiah(agingResult.totalEstimatedLoss)})`
                            : 'Aging Schedule'}
                        </option>
                        <option value="RECEIVABLES_PCT">
                          {isId ? '% dari Saldo Piutang Akhir' : '% of Ending Receivables'}
                        </option>
                        <option value="CREDIT_SALES_PCT">
                          {isId ? '% dari Total Penjualan Kredit' : '% of Total Credit Sales'}
                        </option>
                      </select>
                    </div>

                    {ckpBasis !== 'AGING_SCHEDULE' && (
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isId ? 'Persentase Taksiran (%)' : 'Estimated Loss Rate (%)'}
                        </label>
                        <input
                          type="number"
                          step="0.5"
                          min={0.5}
                          max={50}
                          value={ckpRatePct}
                          onChange={(e) => setCkpRatePct(e.target.value)}
                          className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                        />
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isId ? 'Tanggal Penyesuaian' : 'Adjustment Date'}
                      </label>
                      <input
                        type="date"
                        value={ckpDate}
                        onChange={(e) => setCkpDate(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => handleAllowanceSubmit()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-slate-900 dark:bg-amber-500 dark:text-slate-950 rounded-lg hover:bg-slate-800 dark:hover:bg-amber-400 transition-colors cursor-pointer"
                    >
                      <span>{isId ? 'Konfirmasi Pembentukan CKP' : 'Confirm Allowance Provision'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Part 2: Penghapusan Piutang Tak Tertagih (Allowance & Direct Write-Off) */}
                <form onSubmit={handleWriteOffSubmit} className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                    {isId
                      ? 'B. Penghapusan Piutang Tak Tertagih (Metode Cadangan / Penghapusan Langsung)'
                      : 'B. Receivable Write-Off (Allowance / Direct Method)'}
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isId ? 'Pilih Faktur Macet / Tak Tertagih' : 'Select Uncollectible Invoice'}
                      </label>
                      <select
                        value={woInvoiceId}
                        onChange={(e) => setWoInvoiceId(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                      >
                        {activeInvoices.map((inv) => (
                          <option key={inv.id} value={inv.id}>
                            {inv.invoiceNo} · {inv.customerName} · Sisa{' '}
                            {formatRupiah(erpService.getReceivableRemaining(inv))}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isId ? 'Tanggal Penghapusan' : 'Write-Off Date'}
                      </label>
                      <input
                        type="date"
                        value={woDate}
                        onChange={(e) => setWoDate(e.target.value)}
                        required
                        className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setWoMethod('ALLOWANCE')}
                      className={`p-3 text-left text-xs rounded-xl border transition-colors cursor-pointer ${
                        woMethod === 'ALLOWANCE'
                          ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 border-slate-900 dark:border-amber-500 font-semibold'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <div>{isId ? 'Metode Cadangan (Allowance)' : 'Allowance Method'}</div>
                      <div className="text-[10px] opacity-80 mt-0.5">
                        Debit 1-1008 CKP / Kredit 1-1003 Piutang
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setWoMethod('DIRECT')}
                      className={`p-3 text-left text-xs rounded-xl border transition-colors cursor-pointer ${
                        woMethod === 'DIRECT'
                          ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 border-slate-900 dark:border-amber-500 font-semibold'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <div>{isId ? 'Penghapusan Langsung (Direct Write-Off)' : 'Direct Write-Off Method'}</div>
                      <div className="text-[10px] opacity-80 mt-0.5">
                        Debit 6-1012 Beban Kerugian / Kredit 1-1003 Piutang
                      </div>
                    </button>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {isId ? 'Alasan Penghapusan' : 'Write-Off Reason'}
                    </label>
                    <input
                      type="text"
                      value={woReason}
                      onChange={(e) => setWoReason(e.target.value)}
                      required
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                    />
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={activeInvoices.length === 0}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-rose-700 hover:bg-rose-800 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
                    >
                      <span>{isId ? 'Konfirmasi Penghapusan Piutang' : 'Confirm Write-Off'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* FLOW D: PEMULIHAN & PELUNASAN PIUTANG YANG PERNAH DIHAPUS */}
            {inputFlow === 'RECOVERY' && !canSensitiveAR && (
              <AccessRestrictedView
                featureTitle={isId ? 'Pemulihan Piutang Dihapuskan Terkunci' : 'Bad Debt Recovery Locked'}
                description={
                  isId
                    ? 'Memulihkan kembali piutang yang pernah dihapuskan membutuhkan persetujuan Pemilik.'
                    : 'Recovering previously written-off receivables requires Owner authorization.'
                }
                toggleHint={
                  isId
                    ? 'Pemilik dapat membuka akses ini melalui Toggle "Kelola CKP, Penghapusan & Pemulihan Piutang".'
                    : 'Owner can enable "Manage Allowance (CKP), Write-offs & Recovery".'
                }
                onGoOperational={() => setInputFlow('PAYMENT')}
              />
            )}
            {inputFlow === 'RECOVERY' && canSensitiveAR && (
              <form onSubmit={handleRecoverySubmit} className="space-y-4">
                <div className="pb-2 border-b border-slate-100 dark:border-slate-800 text-xs font-bold text-slate-900 dark:text-white">
                  {isId
                    ? 'Pemulihan & Pelunasan Piutang yang Semula Telah Dihapuskan'
                    : 'Recovery & Collection of Previously Written-Off Receivable'}
                </div>

                {writtenOffInvoices.length === 0 ? (
                  <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 space-y-2 text-center">
                    <p>
                      {isId
                        ? 'Belum ada faktur berstatus Dihapuskan (WRITTEN_OFF). Hapuskan salah satu piutang macet di tab CKP & Hapus terlebih dahulu untuk menyimulasikan pemulihan.'
                        : 'No written-off invoices found. Write off an invoice first to simulate recovery.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => setInputFlow('CKP_WRITEOFF')}
                      className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 cursor-pointer"
                    >
                      {isId ? 'Buka Form Penghapusan Piutang' : 'Go to Write-Off Form'}
                    </button>
                  </div>
                ) : (
                  <>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isId ? 'Pilih Faktur Dihapuskan' : 'Select Written-Off Invoice'}
                      </label>
                      <select
                        value={selectedRecInv?.id || ''}
                        onChange={(e) => {
                          setRecInvoiceId(e.target.value);
                          const found = writtenOffInvoices.find((i) => i.id === e.target.value);
                          if (found) setRecAmount(String(found.writtenOffAmount));
                        }}
                        className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                      >
                        {writtenOffInvoices.map((inv) => (
                          <option key={inv.id} value={inv.id}>
                            {inv.invoiceNo} · {inv.customerName} · Dihapuskan{' '}
                            {formatRupiah(inv.writtenOffAmount)} ({inv.writeOffMethod})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isId ? 'Tanggal Pelunasan' : 'Collection Date'}
                        </label>
                        <input
                          type="date"
                          value={recDate}
                          onChange={(e) => setRecDate(e.target.value)}
                          required
                          className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isId ? 'Masuk ke Akun' : 'Deposit Account'}
                        </label>
                        <select
                          value={recTargetAccount}
                          onChange={(e) => setRecTargetAccount(e.target.value)}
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
                          {isId ? 'Nominal Pelunasan (Rp)' : 'Recovered Amount (IDR)'}
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={selectedRecInv?.writtenOffAmount || undefined}
                          value={recAmount}
                          onChange={(e) => setRecAmount(e.target.value)}
                          required
                          className="w-full px-3 py-2 text-xs font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isId ? 'Keterangan Pemulihan' : 'Recovery Notes'}
                      </label>
                      <input
                        type="text"
                        value={recNotes}
                        onChange={(e) => setRecNotes(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                      />
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-300">
                      {selectedRecInv?.writeOffMethod === 'DIRECT'
                        ? isId
                          ? 'Metode penghapusan awal: Langsung. Jurnal 2 tahap: (1) Debit 1-1003 Piutang / Kredit 4-2002 Pendapatan Pemulihan Piutang; (2) Debit Kas-Bank / Kredit 1-1003 Piutang.'
                          : 'Direct recovery: Reinstates AR to 4-2002 Recovery Revenue, then debits Cash/Bank.'
                        : isId
                        ? 'Metode penghapusan awal: Cadangan. Jurnal 2 tahap: (1) Debit 1-1003 Piutang / Kredit 1-1008 CKP; (2) Debit Kas-Bank / Kredit 1-1003 Piutang.'
                        : 'Allowance recovery: Reinstates AR & 1-1008 Allowance, then debits Cash/Bank.'}
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors cursor-pointer"
                      >
                        <span>{isId ? 'Konfirmasi Pemulihan & Pelunasan' : 'Confirm Recovery & Payment'}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </>
                )}
              </form>
            )}
          </div>

          {/* Right 5 cols: Active Invoices Quick Monitor */}
          <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {isId ? 'Daftar Faktur Piutang Pelanggan' : 'Customer Invoices Snapshot'}
              </h3>
              <button
                type="button"
                onClick={() => setActiveTab('REPORT')}
                className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
              >
                {isId ? 'Buka Kartu Piutang' : 'Open Ledger'}
              </button>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[470px] overflow-y-auto">
              {receivables.map((inv) => {
                const rem = erpService.getReceivableRemaining(inv);
                return (
                  <div key={inv.id} className="py-3 flex items-start justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 dark:text-white truncate">
                        {inv.invoiceNo} · {inv.customerName}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {inv.termsLabel} · J.Tempo {formatDate(inv.dueDate)} ·{' '}
                        <span
                          className={`font-semibold ${
                            inv.status === 'PAID' || inv.status === 'RECOVERED'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : inv.status === 'WRITTEN_OFF'
                              ? 'text-rose-700 dark:text-rose-400'
                              : 'text-amber-700 dark:text-amber-400'
                          }`}
                        >
                          {inv.status}
                        </span>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                        {formatCurrency(rem)}
                      </div>
                      <div className="text-[10px] font-mono text-slate-400">
                        / {formatCurrency(inv.originalAmount)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: ANALISIS KEPUTUSAN DISKON VS OPORTUNITAS LAIN */}
      {activeTab === 'ANALYZER' && !canSensitiveAR && (
        <AccessRestrictedView
          featureTitle={isId ? 'Analisis Keputusan Diskon Terkunci' : 'Discount Opportunity Analyzer Locked'}
          description={
            isId
              ? 'Kalkulator keputusan kas/diskon dan penyimpanan rekomendasi finansial dikhususkan untuk Pemilik.'
              : 'The cash/discount decision analyzer is restricted to the Owner.'
          }
          toggleHint={
            isId
              ? 'Pemilik dapat membuka akses ini melalui Toggle "Kelola CKP, Penghapusan & Pemulihan Piutang".'
              : 'Owner can enable "Manage Allowance (CKP), Write-offs & Recovery".'
          }
          onGoOperational={() => setActiveTab('INPUT')}
        />
      )}
      {activeTab === 'ANALYZER' && canSensitiveAR && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="pb-2 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Calculator className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>
                  {isId
                    ? 'Kalkulator Analisis Diskon vs Oportunitas Penggunaan Kas Lain'
                    : 'Discount vs Opportunity Cost Analyzer'}
                </span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {isId
                  ? 'Bandingkan penghematan/biaya tahunan diskon termin terhadap peluang bisnis lain (mis. restock sneakers promo atau investasi modal kerja)'
                  : 'Compare annualized discount cost/yield against alternative cash deployment returns'}
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {isId ? 'Muat dari Faktur Klausul Diskon atau Simulasi Bebas' : 'Load from Invoice or Custom'}
              </label>
              <select
                value={anaInvoiceId}
                onChange={(e) => {
                  const val = e.target.value;
                  setAnaInvoiceId(val);
                  const found = discountClauseInvoices.find((i) => i.id === val);
                  if (found) {
                    setAnaAmount(String(found.originalAmount));
                    setAnaDiscountPct(String(found.discountPercent));
                    setAnaDiscountDays(String(found.discountDays));
                    setAnaNetDays(String(found.netDays));
                  }
                }}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                <option value="CUSTOM">{isId ? 'Simulasi Manual Kustom' : 'Custom Manual Simulation'}</option>
                {discountClauseInvoices.map((inv) => (
                  <option key={inv.id} value={inv.id}>
                    {inv.invoiceNo} · {inv.customerName} ({inv.termsLabel}) · {formatRupiah(inv.originalAmount)}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="col-span-2 sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isId ? 'Nilai Faktur (Rp)' : 'Invoice Amount (IDR)'}
                </label>
                <input
                  type="number"
                  min={1000}
                  value={anaAmount}
                  onChange={(e) => setAnaAmount(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isId ? 'Diskon (%)' : 'Discount %'}
                </label>
                <input
                  type="number"
                  step="0.5"
                  min={0.5}
                  max={45}
                  value={anaDiscountPct}
                  onChange={(e) => setAnaDiscountPct(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isId ? 'Hari Diskon / Net' : 'Disc / Net Days'}
                </label>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min={1}
                    value={anaDiscountDays}
                    onChange={(e) => setAnaDiscountDays(e.target.value)}
                    className="w-full px-2 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                  <span className="text-slate-400">/</span>
                  <input
                    type="number"
                    min={2}
                    value={anaNetDays}
                    onChange={(e) => setAnaNetDays(e.target.value)}
                    className="w-full px-2 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isId ? 'Return Oportunitas Kas Lain (%/Tahun)' : 'Alternative Opportunity Return (%/Yr)'}
                </label>
                <input
                  type="number"
                  step="0.5"
                  min={0}
                  max={200}
                  value={anaOppReturnPct}
                  onChange={(e) => setAnaOppReturnPct(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isId ? 'Deskripsi Peluang Lain' : 'Alternative Opportunity'}
                </label>
                <input
                  type="text"
                  value={anaOppDesc}
                  onChange={(e) => setAnaOppDesc(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={handleSaveDiscountAnalysis}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-slate-900 dark:bg-amber-500 dark:text-slate-950 rounded-lg hover:bg-slate-800 dark:hover:bg-amber-400 cursor-pointer"
              >
                <TrendingUp className="w-3.5 h-3.5" />
                <span>{isId ? 'Simpan ke Laporan Keputusan Diskon' : 'Save to Decision Report'}</span>
              </button>
            </div>
          </div>

          {/* Right: Live Comparison Output */}
          <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {isId ? 'Hasil Analisis & Rekomendasi Keputusan' : 'Decision Recommendation'}
              </h3>
              <span
                className={`text-xs font-bold ${
                  liveDiscountAnalysis.recommendation === 'TAKE_DISCOUNT'
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-amber-700 dark:text-amber-400'
                }`}
              >
                {liveDiscountAnalysis.recommendation === 'TAKE_DISCOUNT'
                  ? isId
                    ? 'AMBIL / BERIKAN DISKON'
                    : 'TAKE DISCOUNT'
                  : isId
                  ? 'TIDAK AMBIL DISKON (AMBIL OPORTUNITAS)'
                  : 'FORGO DISCOUNT'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-1">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {isId ? 'Implied Annualized Rate Diskon' : 'Implied Annual Discount Rate'}
                </div>
                <div className="text-xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
                  {liveDiscountAnalysis.impliedAnnualDiscountCostPct}%{' '}
                  <span className="text-xs font-normal text-slate-500">/ thn</span>
                </div>
                <div className="text-xs font-mono text-slate-700 dark:text-slate-300">
                  {isId ? 'Nilai Diskon:' : 'Discount Value:'}{' '}
                  {formatCurrency(liveDiscountAnalysis.discountRupiahValue)}
                </div>
              </div>

              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-1">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {isId ? 'Return Peluang Penggunaan Kas Lain' : 'Alternative Opportunity Return'}
                </div>
                <div className="text-xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
                  {liveDiscountAnalysis.opportunityReturnAnnualPct}%{' '}
                  <span className="text-xs font-normal text-slate-500">/ thn</span>
                </div>
                <div className="text-xs font-mono text-slate-700 dark:text-slate-300">
                  {isId ? 'Potensi Oportunitas:' : 'Opportunity Yield:'}{' '}
                  {formatCurrency(liveDiscountAnalysis.opportunityRupiahValue)}
                </div>
              </div>
            </div>

            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 space-y-1.5 text-xs">
              <div className="font-bold text-slate-900 dark:text-white">
                {isId ? 'Rumus Biaya/Imbal Hasil Diskon Tahunan:' : 'Annualized Discount Formula:'}
              </div>
              <div className="font-mono text-slate-700 dark:text-slate-300">
                ({liveDiscountAnalysis.discountPercent}% / (100% - {liveDiscountAnalysis.discountPercent}%)) × (365 / (
                {liveDiscountAnalysis.netDays} - {liveDiscountAnalysis.discountDays})) ={' '}
                {liveDiscountAnalysis.impliedAnnualDiscountCostPct}%
              </div>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed pt-1">
                {liveDiscountAnalysis.explanation}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: ANALISIS UMUR PIUTANG (AGING SCHEDULE) */}
      {activeTab === 'AGING' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>{isId ? 'Analisis Umur Piutang (Aging Schedule)' : 'Accounts Receivable Aging Schedule'}</span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {isId
                  ? 'Sesuaikan tanggal evaluasi dan % taksiran kerugian per kelompok umur untuk menghitung target Cadangan Kerugian Piutang (CKP).'
                  : 'Adjust cutoff date and loss rates per aging bucket to calculate Allowance for Doubtful Accounts.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-semibold text-slate-600 dark:text-slate-300">
                  {isId ? 'Per Tanggal:' : 'As of:'}
                </span>
                <input
                  type="date"
                  value={agingAsOfDate}
                  onChange={(e) => setAgingAsOfDate(e.target.value)}
                  className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <button
                type="button"
                onClick={() => handleAllowanceSubmit('AGING_SCHEDULE')}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-white bg-slate-900 dark:bg-amber-500 dark:text-slate-950 rounded-lg hover:bg-slate-800 dark:hover:bg-amber-400 cursor-pointer"
              >
                <span>{isId ? 'Bentuk CKP dari Aging Ini' : 'Post Allowance from Aging'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="text-left px-3 py-2.5 font-semibold">{isId ? 'Kelompok Umur Piutang' : 'Aging Bucket'}</th>
                  <th className="text-right px-3 py-2.5 font-semibold">{isId ? 'Jml Faktur' : 'Invoices'}</th>
                  <th className="text-right px-3 py-2.5 font-semibold">{isId ? 'Total Saldo Piutang' : 'Total Balance'}</th>
                  <th className="text-right px-3 py-2.5 font-semibold">{isId ? 'Estimasi Rugi (%)' : 'Est. Loss (%)'}</th>
                  <th className="text-right px-3 py-2.5 font-semibold">{isId ? 'Taksiran Kerugian (Rp)' : 'Est. Uncollectible'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {agingResult.rows.map((row) => (
                  <tr key={row.bucket} className="text-slate-700 dark:text-slate-200">
                    <td className="px-3 py-2.5 font-medium">{isId ? row.label : row.labelEn}</td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums">{row.invoiceCount}</td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums font-semibold">
                      {formatCurrency(row.totalBalance)}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        step="0.5"
                        value={agingRates[row.bucket]}
                        onChange={(e) =>
                          setAgingRates((prev) => ({
                            ...prev,
                            [row.bucket]: Math.max(0, Math.min(100, Number(e.target.value) || 0)),
                          }))
                        }
                        className="w-20 px-2 py-1 text-right text-xs font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                      />
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-rose-700 dark:text-rose-400 font-semibold">
                      {formatCurrency(row.estimatedUncollectible)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-slate-50 dark:bg-slate-800/50 border-t-2 border-slate-200 dark:border-slate-700 font-bold text-slate-900 dark:text-white">
                <tr>
                  <td className="px-3 py-2.5">{isId ? 'Total Piutang Aktif & Taksiran CKP' : 'Total Active AR & Target CKP'}</td>
                  <td className="px-3 py-2.5 text-right font-mono">{agingResult.invoiceDetails.length}</td>
                  <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                    {formatCurrency(agingResult.totalReceivables)}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono">
                    {agingResult.totalReceivables > 0
                      ? ((agingResult.totalEstimatedLoss / agingResult.totalReceivables) * 100).toFixed(2)
                      : '0.00'}
                    %
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono tabular-nums text-rose-700 dark:text-rose-400">
                    {formatCurrency(agingResult.totalEstimatedLoss)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Detail per Invoice */}
          <div className="pt-2 space-y-2">
            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
              {isId ? 'Rincian Umur per Faktur Pelanggan' : 'Invoice Aging Breakdown'}
            </h4>
            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="text-left px-3 py-2 font-semibold">No. Faktur</th>
                    <th className="text-left px-3 py-2 font-semibold">{isId ? 'Pelanggan' : 'Customer'}</th>
                    <th className="text-left px-3 py-2 font-semibold">{isId ? 'Tgl Faktur / J.Tempo' : 'Issue / Due'}</th>
                    <th className="text-right px-3 py-2 font-semibold">{isId ? 'Lewat Hari' : 'Days Past Due'}</th>
                    <th className="text-right px-3 py-2 font-semibold">{isId ? 'Sisa Tagihan' : 'Open Balance'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {agingResult.invoiceDetails.map((d) => (
                    <tr key={d.invoice.id} className="text-slate-700 dark:text-slate-200">
                      <td className="px-3 py-2 font-mono font-semibold">{d.invoice.invoiceNo}</td>
                      <td className="px-3 py-2">{d.invoice.customerName}</td>
                      <td className="px-3 py-2 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                        {formatDate(d.invoice.issueDate)} · {formatDate(d.invoice.dueDate)}
                      </td>
                      <td
                        className={`px-3 py-2 text-right font-mono font-bold ${
                          d.daysPastDue > 60
                            ? 'text-rose-700 dark:text-rose-400'
                            : d.daysPastDue > 0
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {d.daysPastDue > 0 ? `+${d.daysPastDue} hr` : isId ? 'Belum J.Tempo' : 'Current'}
                      </td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums font-bold">
                        {formatCurrency(d.remainingBalance)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: FORM LAPORAN / REPORT (KARTU PIUTANG, AGING REPORT, LAPORAN DISKON) */}
      {activeTab === 'REPORT' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              <button
                type="button"
                onClick={() => setReportTab('CUSTOMER_CARD')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                  reportTab === 'CUSTOMER_CARD'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {isId ? 'Kartu Piutang per Customer' : 'Customer Receivables Ledger'}
              </button>
              <button
                type="button"
                onClick={() => setReportTab('AGING_REPORT')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                  reportTab === 'AGING_REPORT'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {isId ? 'Laporan Umur Piutang & CKP' : 'Aging & Allowance Report'}
              </button>
              <button
                type="button"
                onClick={() => setReportTab('DISCOUNT_REPORT')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                  reportTab === 'DISCOUNT_REPORT'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {isId ? 'Laporan Keputusan Diskon' : 'Discount Decision Report'}
              </button>
            </div>

            <div className="flex items-center gap-2 no-print">
              <button
                type="button"
                onClick={handleExportReceivablesCSV}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>CSV</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{isId ? 'Cetak' : 'Print'}</span>
              </button>
            </div>
          </div>

          {reportTab === 'CUSTOMER_CARD' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  {isId ? 'Kartu Piutang Pelanggan' : 'Customer Receivables Card'}
                </h4>
                <select
                  value={reportCustomerFilter}
                  onChange={(e) => setReportCustomerFilter(e.target.value)}
                  className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  <option value="ALL">{isId ? 'Semua Pelanggan' : 'All Customers'}</option>
                  {data.customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="text-left px-3 py-2.5 font-semibold">Faktur & Tgl</th>
                      <th className="text-left px-3 py-2.5 font-semibold">{isId ? 'Pelanggan & Termin' : 'Customer & Terms'}</th>
                      <th className="text-right px-3 py-2.5 font-semibold">{isId ? 'Tagihan Awal' : 'Original'}</th>
                      <th className="text-right px-3 py-2.5 font-semibold">{isId ? 'Pelunasan' : 'Paid'}</th>
                      <th className="text-right px-3 py-2.5 font-semibold">{isId ? 'Diskon' : 'Discount'}</th>
                      <th className="text-right px-3 py-2.5 font-semibold">{isId ? 'Dihapus' : 'Written Off'}</th>
                      <th className="text-right px-3 py-2.5 font-semibold">{isId ? 'Sisa Piutang' : 'Balance'}</th>
                      <th className="text-left px-3 py-2.5 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredReportInvoices.map((inv) => (
                      <tr key={inv.id} className="text-slate-700 dark:text-slate-200">
                        <td className="px-3 py-2.5 whitespace-nowrap">
                          <div className="font-mono font-bold text-slate-900 dark:text-white">
                            {inv.invoiceNo}
                          </div>
                          <div className="text-[11px] font-mono text-slate-500">
                            {formatDate(inv.issueDate)}
                          </div>
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="font-semibold text-slate-900 dark:text-white">{inv.customerName}</div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            {inv.termsLabel} · {inv.description}
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                          {formatCurrency(inv.originalAmount)}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                          {formatCurrency(inv.paidAmount)}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                          {formatCurrency(inv.discountTakenAmount)}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums text-rose-700 dark:text-rose-400">
                          {formatCurrency(inv.writtenOffAmount)}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                          {formatCurrency(erpService.getReceivableRemaining(inv))}
                        </td>
                        <td className="px-3 py-2.5 whitespace-nowrap font-semibold text-[11px]">
                          {inv.status}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {reportTab === 'AGING_REPORT' && (
            <div className="space-y-4">
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="text-left px-3 py-2.5 font-semibold">{isId ? 'Kelompok Umur' : 'Bucket'}</th>
                      <th className="text-right px-3 py-2.5 font-semibold">{isId ? 'Jml Faktur' : 'Count'}</th>
                      <th className="text-right px-3 py-2.5 font-semibold">{isId ? 'Saldo Piutang' : 'Balance'}</th>
                      <th className="text-right px-3 py-2.5 font-semibold">%</th>
                      <th className="text-right px-3 py-2.5 font-semibold">{isId ? 'Taksiran CKP' : 'Allowance Est.'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {agingResult.rows.map((r) => (
                      <tr key={r.bucket}>
                        <td className="px-3 py-2.5 font-medium">{isId ? r.label : r.labelEn}</td>
                        <td className="px-3 py-2.5 text-right font-mono">{r.invoiceCount}</td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums">{formatCurrency(r.totalBalance)}</td>
                        <td className="px-3 py-2.5 text-right font-mono">{r.estimatedLossPct}%</td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums text-rose-700 dark:text-rose-400">
                          {formatCurrency(r.estimatedUncollectible)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="pt-2 space-y-2">
                <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                  {isId ? 'Riwayat Penyesuaian CKP (1-1008)' : 'Allowance Provision History'}
                </h4>
                <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl">
                  {allowanceRecords.map((rec) => (
                    <div key={rec.id} className="px-3.5 py-2.5 flex justify-between text-xs">
                      <div>
                        <span className="font-mono font-bold">{rec.refNo}</span> · {formatDate(rec.date)} ·{' '}
                        <span className="text-slate-600 dark:text-slate-300">{rec.basisDetail}</span>
                      </div>
                      <div className="font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                        Target: {formatCurrency(rec.targetAllowanceBalance)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {reportTab === 'DISCOUNT_REPORT' && (
            <div className="space-y-3">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                {isId ? 'Laporan Analisis Keputusan Diskon vs Oportunitas Kas' : 'Discount vs Opportunity Cost Decisions Report'}
              </h4>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl">
                {discountAnalyses.map((item) => (
                  <div key={item.id} className="p-4 space-y-1.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="font-bold text-slate-900 dark:text-white">
                        {item.invoiceNo ? `${item.invoiceNo} · ${item.customerName}` : isId ? 'Simulasi Keputusan Diskon' : 'Discount Simulation'}{' '}
                        <span className="font-mono text-slate-500 font-normal">
                          ({item.discountPercent}/{item.discountDays}, n/{item.netDays}) · {formatDate(item.date)}
                        </span>
                      </div>
                      <span
                        className={`font-bold ${
                          item.recommendation === 'TAKE_DISCOUNT'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {item.recommendation === 'TAKE_DISCOUNT'
                          ? isId
                            ? 'REKOMENDASI: AMBIL DISKON'
                            : 'TAKE DISCOUNT'
                          : isId
                          ? 'REKOMENDASI: TIDAK AMBIL DISKON'
                          : 'FORGO DISCOUNT'}
                      </span>
                    </div>
                    <div className="font-mono text-[11px] text-slate-600 dark:text-slate-300">
                      Faktur {formatCurrency(item.invoiceAmount)} · Diskon {formatCurrency(item.discountRupiahValue)} (
                      {item.impliedAnnualDiscountCostPct}%/thn) vs Oportunitas{' '}
                      {formatCurrency(item.opportunityRupiahValue)} ({item.opportunityReturnAnnualPct}%/thn) · Selisih{' '}
                      {formatCurrency(Math.abs(item.netBenefitTakingDiscount))}
                    </div>
                    <p className="text-slate-600 dark:text-slate-400">{item.explanation}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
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
