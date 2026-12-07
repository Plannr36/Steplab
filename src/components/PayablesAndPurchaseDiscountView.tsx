import React, { useState, useMemo } from 'react';
import {
  CreditCard,
  Calculator,
  History,
  BookOpen,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  PlusCircle,
  TrendingUp,
} from 'lucide-react';
import {
  ERPData,
  PayablePaymentType,
  JournalConfirmationPreview,
  DiscountAnalysisRecord,
} from '../types/erp';
import { erpService, formatDate, formatRupiah } from '../services/erpStore';
import { useApp } from '../context/AppContext';
import { TransactionConfirmationModal } from './TransactionConfirmationModal';

interface PayablesAndPurchaseDiscountViewProps {
  data: ERPData;
  onRefreshData: () => void;
  onOpenRestock: () => void;
}

type APSubTab = 'PAYABLES' | 'ANALYZER' | 'HISTORY';

export const PayablesAndPurchaseDiscountView: React.FC<PayablesAndPurchaseDiscountViewProps> = ({
  data,
  onRefreshData,
  onOpenRestock,
}) => {
  const { formatCurrency, language } = useApp();
  const isId = language === 'id';
  const today = new Date().toISOString().split('T')[0];

  const payables = useMemo(() => data.payables || [], [data.payables]);
  const purchaseOrders = useMemo(() => data.purchaseOrders || [], [data.purchaseOrders]);
  const discountAnalyses = useMemo(
    () => (data.discountAnalyses || []).filter((d) => d.scope === 'PURCHASE_PAYABLE'),
    [data.discountAnalyses]
  );

  const openPayables = useMemo(
    () => payables.filter((p) => erpService.getPayableRemaining(p) > 0),
    [payables]
  );
  const discountEligiblePayables = useMemo(
    () =>
      openPayables.filter(
        (p) => p.hasDiscountClause && (!p.discountDeadlineDate || today <= p.discountDeadlineDate)
      ),
    [openPayables, today]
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

  const [subTab, setSubTab] = useState<APSubTab>('PAYABLES');
  const [billFilter, setBillFilter] = useState<'OPEN' | 'ALL'>('OPEN');
  const [showGuide, setShowGuide] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [successNotice, setSuccessNotice] = useState<string>('');

  // Settlement Form State
  const [selectedPayableId, setSelectedPayableId] = useState<string>(openPayables[0]?.id || '');
  const selectedPayable = useMemo(
    () => openPayables.find((p) => p.id === selectedPayableId) || openPayables[0],
    [openPayables, selectedPayableId]
  );
  const [payDate, setPayDate] = useState<string>(today);
  const [payMode, setPayMode] = useState<PayablePaymentType>(
    selectedPayable?.hasDiscountClause &&
      (!selectedPayable.discountDeadlineDate || today <= selectedPayable.discountDeadlineDate)
      ? 'WITH_DISCOUNT'
      : selectedPayable?.hasDiscountClause
      ? 'FORFEITED_DISCOUNT'
      : 'NO_DISCOUNT_REGULAR'
  );
  const [payPrincipal, setPayPrincipal] = useState<string>(
    selectedPayable ? String(erpService.getPayableRemaining(selectedPayable)) : '0'
  );
  const [paySourceAccount, setPaySourceAccount] = useState<string>('1-1002');
  const [payNotes, setPayNotes] = useState<string>('');

  // Confirmation Modal State
  const [confirmPreview, setConfirmPreview] = useState<JournalConfirmationPreview | null>(null);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);

  // Opportunity Cost Analyzer State
  const [anaBillId, setAnaBillId] = useState<string>(openPayables[0]?.id || 'CUSTOM');
  const [anaAmount, setAnaAmount] = useState<string>(
    String(openPayables[0]?.originalAmount || 2150000)
  );
  const [anaDiscountPct, setAnaDiscountPct] = useState<string>(
    String(openPayables[0]?.discountPercent || 2)
  );
  const [anaDiscountDays, setAnaDiscountDays] = useState<string>(
    String(openPayables[0]?.discountDays || 10)
  );
  const [anaNetDays, setAnaNetDays] = useState<string>(
    String(openPayables[0]?.netDays || 30)
  );
  const [anaOppReturnPct, setAnaOppReturnPct] = useState<string>('24');
  const [anaOppDesc, setAnaOppDesc] = useState<string>(
    'Restock promo sneakers laris atau modal kerja workshop'
  );

  const liveAnalysis: DiscountAnalysisRecord = useMemo(
    () =>
      erpService.analyzeDiscountOpportunity({
        scope: 'PURCHASE_PAYABLE',
        invoiceId: anaBillId !== 'CUSTOM' ? anaBillId : undefined,
        invoiceAmount: Number(anaAmount) || 1000000,
        discountPercent: Number(anaDiscountPct) || 2,
        discountDays: Number(anaDiscountDays) || 10,
        netDays: Number(anaNetDays) || 30,
        opportunityReturnAnnualPct: Number(anaOppReturnPct) || 0,
        opportunityDescription: anaOppDesc,
        saveToHistory: false,
      }),
    [anaBillId, anaAmount, anaDiscountPct, anaDiscountDays, anaNetDays, anaOppReturnPct, anaOppDesc]
  );

  // KPI Metrics
  const totalOpenPayables = useMemo(
    () => openPayables.reduce((s, p) => s + erpService.getPayableRemaining(p), 0),
    [openPayables]
  );
  const potentialTermSavings = useMemo(
    () =>
      discountEligiblePayables.reduce(
        (s, p) => s + Math.round(erpService.getPayableRemaining(p) * (p.discountPercent / 100)),
        0
      ),
    [discountEligiblePayables]
  );
  const discountSummary = useMemo(() => erpService.getDiscountSummaryReport(), [data]);
  const overdueOrExpiredCount = useMemo(
    () =>
      openPayables.filter(
        (p) =>
          p.dueDate < today ||
          (p.hasDiscountClause && p.discountDeadlineDate && p.discountDeadlineDate < today)
      ).length,
    [openPayables, today]
  );

  const handleSelectBill = (billId: string) => {
    setSelectedPayableId(billId);
    const inv = openPayables.find((p) => p.id === billId);
    if (inv) {
      setPayPrincipal(String(erpService.getPayableRemaining(inv)));
      if (!inv.hasDiscountClause) {
        setPayMode('NO_DISCOUNT_REGULAR');
      } else if (inv.discountDeadlineDate && payDate <= inv.discountDeadlineDate) {
        setPayMode('WITH_DISCOUNT');
      } else {
        setPayMode('FORFEITED_DISCOUNT');
      }
    }
  };

  const handlePaySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessNotice('');
    if (!selectedPayable) {
      setErrorMsg(isId ? 'Tidak ada tagihan utang aktif.' : 'No open payable selected.');
      return;
    }
    try {
      const payload = {
        payableId: selectedPayable.id,
        date: payDate,
        paymentMode: payMode,
        principalToSettle: Number(payPrincipal) || 0,
        sourceAccountCode: paySourceAccount,
        notes: payNotes,
      };
      const preview = erpService.previewPayablePayment(payload);
      setConfirmPreview(preview);
      setPendingAction(() => () => {
        const res = erpService.recordPayablePayment(payload);
        onRefreshData();
        setPayNotes('');
        const nextOpen = (erpService.getData().payables || []).find(
          (p) => erpService.getPayableRemaining(p) > 0
        );
        if (nextOpen) {
          setSelectedPayableId(nextOpen.id);
          setPayPrincipal(String(erpService.getPayableRemaining(nextOpen)));
          setPayMode(
            nextOpen.hasDiscountClause &&
              (!nextOpen.discountDeadlineDate || payDate <= nextOpen.discountDeadlineDate)
              ? 'WITH_DISCOUNT'
              : nextOpen.hasDiscountClause
              ? 'FORFEITED_DISCOUNT'
              : 'NO_DISCOUNT_REGULAR'
          );
        }
        setSuccessNotice(
          isId
            ? `Pelunasan utang ${res.payable.billNo} (${res.journalEntry.refNo}) berhasil dicatat.`
            : `Payable settlement ${res.payable.billNo} posted.`
        );
      });
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memvalidasi pembayaran utang.');
    }
  };

  const handleSaveAnalysis = () => {
    setErrorMsg('');
    const bill = payables.find((p) => p.id === anaBillId);
    erpService.analyzeDiscountOpportunity({
      scope: 'PURCHASE_PAYABLE',
      invoiceId: anaBillId !== 'CUSTOM' ? anaBillId : undefined,
      billNo: bill?.billNo,
      counterpartyName: bill?.supplierName || 'Pemasok Simulasi',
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
        ? 'Hasil evaluasi diskon pembelian berhasil disimpan ke riwayat analisis.'
        : 'Purchase discount analysis saved to history.'
    );
  };

  const visibleBills = billFilter === 'OPEN' ? openPayables : payables;

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
            {isId ? 'Utang Pemasok & Diskon Pembelian' : 'Vendor Payables & Purchase Discounts'}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {isId
              ? 'Kelola utang pembelian stok (2-1001), pantau batas diskon termin (2/10, n/30), dan catat potongan pembelian (5-1002).'
              : 'Manage vendor bills (2-1001), track early-payment discount deadlines, and record purchase discounts (5-1002).'}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenRestock}
          className="px-3.5 py-2 text-xs font-bold bg-[#ED1C24] hover:bg-[#C81018] text-white rounded-xl transition-colors inline-flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <PlusCircle className="w-3.5 h-3.5" />
          <span>{isId ? 'Catat Pembelian & Diskon Faktur' : 'New Purchase / Restock'}</span>
        </button>
      </div>

      {/* Collapsible Quick Guide */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <button
          type="button"
          onClick={() => setShowGuide((g) => !g)}
          className="w-full px-4 py-2.5 flex items-center justify-between text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <span>{isId ? 'Panduan Pemakaian Singkat: Diskon Pembelian & Utang Pemasok' : 'Quick Usage Guide'}</span>
          </span>
          {showGuide ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
        </button>
        {showGuide && (
          <div className="px-4 pb-3.5 pt-2 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 md:grid-cols-4 gap-3 text-[11px] text-slate-600 dark:text-slate-300">
            <div>
              <span className="font-bold text-slate-900 dark:text-white block">1. Diskon Langsung Faktur</span>
              <span>Saat Restock barang, pilih potongan % atau Rp. Lapisan FIFO dicatat pada harga bruto dan potongan dikreditkan ke 5-1002 mengurangi HPP.</span>
            </div>
            <div>
              <span className="font-bold text-slate-900 dark:text-white block">2. Pembelian Kredit (2/10, n/30)</span>
              <span>Pilih sumber bayar Utang Usaha (2-1001) dan aktifkan termin diskon. Faktur otomatis muncul di daftar utang aktif di bawah.</span>
            </div>
            <div>
              <span className="font-bold text-slate-900 dark:text-white block">3. Pelunasan & Konfirmasi</span>
              <span>Pilih faktur dan skenario pelunasan (Ambil Diskon / Penuh). Cek pratinjau Debit = Kredit pada modal konfirmasi sebelum posting.</span>
            </div>
            <div>
              <span className="font-bold text-slate-900 dark:text-white block">4. Analisis Kelayakan Kas</span>
              <span>Gunakan tab Kalkulator Peluang Kas untuk membandingkan penghematan diskon vendor vs return restock atau investasi modal lain.</span>
            </div>
          </div>
        )}
      </div>

      {/* Feedback Notices */}
      {errorMsg && (
        <div className="p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-xl text-xs text-rose-800 dark:text-rose-200 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}
      {successNotice && (
        <div className="p-3 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>{successNotice}</span>
        </div>
      )}

      {/* 4-Card KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            {isId ? 'Total Utang Pemasok (2-1001)' : 'Open Vendor Payables'}
          </div>
          <div className="text-lg font-black font-mono tabular-nums text-slate-900 dark:text-white mt-1">
            {formatCurrency(totalOpenPayables)}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            {openPayables.length} {isId ? 'faktur belum lunas' : 'open bills'}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            {isId ? 'Faktur Dalam Masa Diskon' : 'In Discount Window'}
          </div>
          <div className="text-lg font-black font-mono tabular-nums text-emerald-700 dark:text-emerald-400 mt-1">
            {formatCurrency(potentialTermSavings)}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            {discountEligiblePayables.length} {isId ? 'faktur bisa hemat termin' : 'eligible bills'}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            {isId ? 'Diskon Pembelian Terkumpul (5-1002)' : 'Purchase Discounts (5-1002)'}
          </div>
          <div className="text-lg font-black font-mono tabular-nums text-blue-700 dark:text-blue-400 mt-1">
            {formatCurrency(discountSummary.purchaseDiscountTotal)}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            {isId
              ? `Faktur ${formatRupiah(discountSummary.purchaseDirectDiscountTotal)} · Termin ${formatRupiah(discountSummary.purchaseTermDiscountTotal)}`
              : `Direct + Term savings`}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            {isId ? 'Batas Diskon / Tempo Terlewat' : 'Expired Discount / Overdue'}
          </div>
          <div className="text-lg font-black font-mono tabular-nums text-amber-700 dark:text-amber-400 mt-1">
            {overdueOrExpiredCount} {isId ? 'Faktur' : 'Bills'}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            {isId ? 'Perlu pelunasan reguler sesuai tempo' : 'Settle on net due date'}
          </div>
        </div>
      </div>

      {/* Sub-Navigation */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl w-fit">
        <button
          type="button"
          onClick={() => setSubTab('PAYABLES')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
            subTab === 'PAYABLES'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <CreditCard className="w-3.5 h-3.5" />
          <span>{isId ? 'Daftar & Pelunasan Utang' : 'Bills & Settlement'}</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab('ANALYZER')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
            subTab === 'ANALYZER'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Calculator className="w-3.5 h-3.5" />
          <span>{isId ? 'Analisis Diskon vs Kas' : 'Discount Opportunity'}</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab('HISTORY')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
            subTab === 'HISTORY'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <History className="w-3.5 h-3.5" />
          <span>{isId ? 'Riwayat Pembelian & Diskon' : 'Purchase & Discount History'}</span>
        </button>
      </div>

      {/* VIEW 1: BILLS LEDGER + SETTLEMENT FORM */}
      {subTab === 'PAYABLES' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Vendor Bills List (7 cols) */}
          <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                {isId ? 'Daftar Tagihan Pemasok (2-1001)' : 'Vendor Payable Ledger'}
              </h4>
              <div className="flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg text-[11px]">
                <button
                  type="button"
                  onClick={() => setBillFilter('OPEN')}
                  className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                    billFilter === 'OPEN'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {isId ? `Aktif (${openPayables.length})` : `Open (${openPayables.length})`}
                </button>
                <button
                  type="button"
                  onClick={() => setBillFilter('ALL')}
                  className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                    billFilter === 'ALL'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {isId ? `Semua (${payables.length})` : `All (${payables.length})`}
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 font-semibold border-b border-slate-200 dark:border-slate-700 text-[11px]">
                    <th className="py-2.5 px-3">{isId ? 'Faktur & Pemasok' : 'Bill & Vendor'}</th>
                    <th className="py-2.5 px-3">{isId ? 'Termin & Batas Diskon' : 'Terms & Deadline'}</th>
                    <th className="py-2.5 px-3 text-right">{isId ? 'Sisa Utang' : 'Remaining'}</th>
                    <th className="py-2.5 px-3 text-right">{isId ? 'Aksi' : 'Action'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {visibleBills.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-slate-400 dark:text-slate-500">
                        {isId ? 'Tidak ada faktur utang pada filter ini.' : 'No vendor bills match this filter.'}
                      </td>
                    </tr>
                  ) : (
                    visibleBills.map((inv) => {
                      const remaining = erpService.getPayableRemaining(inv);
                      const isSelected = selectedPayable?.id === inv.id && remaining > 0;
                      const isWithinDiscount =
                        inv.hasDiscountClause &&
                        (!inv.discountDeadlineDate || today <= inv.discountDeadlineDate);
                      return (
                        <tr
                          key={inv.id}
                          className={`hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors ${
                            isSelected ? 'bg-blue-50/50 dark:bg-blue-950/20' : ''
                          }`}
                        >
                          <td className="py-3 px-3">
                            <div className="font-mono font-bold text-slate-900 dark:text-white">
                              {inv.billNo} · <span className="font-sans">{inv.supplierName}</span>
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                              {inv.description}
                            </div>
                            {inv.directDiscountAmount > 0 && (
                              <div className="text-[10px] text-emerald-700 dark:text-emerald-400 font-mono mt-0.5">
                                Bruto {formatCurrency(inv.grossAmount)} · Diskon Faktur {formatCurrency(inv.directDiscountAmount)}
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-3 text-[11px]">
                            <div className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                              {inv.termsLabel}
                            </div>
                            <div className="text-slate-500 dark:text-slate-400 mt-0.5">
                              {isId ? 'Tempo:' : 'Due:'} {formatDate(inv.dueDate)}
                              {inv.discountDeadlineDate && (
                                <>
                                  {' · '}
                                  <span
                                    className={
                                      isWithinDiscount
                                        ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                                        : 'text-amber-700 dark:text-amber-400'
                                    }
                                  >
                                    {isId ? 'Batas Diskon' : 'Disc. By'} {formatDate(inv.discountDeadlineDate)}
                                  </span>
                                </>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums">
                            <div className="font-bold text-slate-900 dark:text-white">
                              {formatCurrency(remaining)}
                            </div>
                            <div className="text-[10px] text-slate-500 dark:text-slate-400">
                              {inv.status}
                            </div>
                          </td>
                          <td className="py-3 px-3 text-right">
                            {remaining > 0 ? (
                              <button
                                type="button"
                                onClick={() => handleSelectBill(inv.id)}
                                className="px-2.5 py-1 text-[11px] font-semibold bg-slate-900 dark:bg-slate-800 text-white rounded-lg hover:bg-slate-800 dark:hover:bg-slate-700 cursor-pointer"
                              >
                                {isSelected ? (isId ? 'Dipilih' : 'Selected') : (isId ? 'Lunasi' : 'Pay')}
                              </button>
                            ) : (
                              <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                                {isId ? 'Lunas' : 'Paid'}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Right: Settlement Form (5 cols) */}
          <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
            <form onSubmit={handlePaySubmit} className="space-y-4">
              <div className="pb-2 border-b border-slate-100 dark:border-slate-800">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  {isId ? 'Form Pelunasan Utang Pemasok' : 'Vendor Payable Settlement'}
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {isId
                    ? 'Potongan pelunasan awal otomatis dikreditkan ke 5-1002 (Diskon Pembelian).'
                    : 'Early settlement discount automatically credits 5-1002.'}
                </p>
              </div>

              {openPayables.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-800 rounded-xl">
                  {isId ? 'Seluruh utang pemasok telah lunas.' : 'All vendor bills are paid.'}
                </div>
              ) : (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {isId ? 'Faktur Pemasok' : 'Vendor Bill'}
                    </label>
                    <select
                      value={selectedPayable?.id || ''}
                      onChange={(e) => handleSelectBill(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                    >
                      {openPayables.map((inv) => (
                        <option key={inv.id} value={inv.id}>
                          {inv.billNo} · {inv.supplierName} · Sisa {formatRupiah(erpService.getPayableRemaining(inv))}
                        </option>
                      ))}
                    </select>
                  </div>

                  {selectedPayable && (
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 text-xs space-y-1">
                      <div className="flex justify-between">
                        <span className="text-slate-500 dark:text-slate-400">Termin Pembelian:</span>
                        <span className="font-mono font-bold text-slate-900 dark:text-white">
                          {selectedPayable.termsLabel}
                        </span>
                      </div>
                      {selectedPayable.discountDeadlineDate && (
                        <div className="flex justify-between">
                          <span className="text-slate-500 dark:text-slate-400">Batas Masa Diskon:</span>
                          <span
                            className={`font-mono font-semibold ${
                              payDate <= selectedPayable.discountDeadlineDate
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-amber-700 dark:text-amber-400'
                            }`}
                          >
                            {formatDate(selectedPayable.discountDeadlineDate)} ·{' '}
                            {payDate <= selectedPayable.discountDeadlineDate ? 'Masih Berlaku' : 'Sudah Lewat'}
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Scenario Buttons */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      {isId ? 'Skenario Pelunasan' : 'Settlement Scenario'}
                    </label>
                    <div className="grid grid-cols-1 gap-2">
                      <button
                        type="button"
                        disabled={!selectedPayable?.hasDiscountClause}
                        onClick={() => setPayMode('WITH_DISCOUNT')}
                        className={`p-2.5 text-left text-xs rounded-xl border transition-colors cursor-pointer disabled:opacity-40 ${
                          payMode === 'WITH_DISCOUNT'
                            ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 border-slate-900 dark:border-amber-500 font-semibold'
                            : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        <div>{isId ? '1. Ambil Diskon Pelunasan Awal (5-1002)' : '1. Take Early Discount'}</div>
                        <div className="text-[10px] opacity-80 mt-0.5">
                          {selectedPayable?.hasDiscountClause
                            ? `Potongan ${selectedPayable.discountPercent}% mengurangi kas keluar & HPP`
                            : 'Faktur tanpa klausul diskon termin'}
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
                        <div>{isId ? '2. Lewat Diskon / Bayar Penuh' : '2. Full Payment (Forfeit Discount)'}</div>
                        <div className="text-[10px] opacity-80 mt-0.5">
                          {isId ? 'Melunasi 100% pokok utang tanpa potongan termin' : 'Pay full remaining principal'}
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setPayMode('NO_DISCOUNT_REGULAR')}
                        className={`p-2.5 text-left text-xs rounded-xl border transition-colors cursor-pointer ${
                          payMode === 'NO_DISCOUNT_REGULAR'
                            ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 border-slate-900 dark:border-amber-500 font-semibold'
                            : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        <div>{isId ? '3. Cicilan / Pelunasan Reguler (Tanpa Klausul)' : '3. Regular Installment'}</div>
                        <div className="text-[10px] opacity-80 mt-0.5">
                          {isId ? 'Pembayaran sebagian atau faktur n/30 reguler' : 'Regular non-discount installment'}
                        </div>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                        {isId ? 'Sumber Pembayaran' : 'Funding Account'}
                      </label>
                      <select
                        value={paySourceAccount}
                        onChange={(e) => setPaySourceAccount(e.target.value)}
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
                      {isId ? 'Pokok Utang Dilunasi (Rp)' : 'Principal to Settle (IDR)'}
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={selectedPayable ? erpService.getPayableRemaining(selectedPayable) : undefined}
                      value={payPrincipal}
                      onChange={(e) => setPayPrincipal(e.target.value)}
                      required
                      className="w-full px-3 py-2 text-xs font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {isId ? 'Catatan Pelunasan' : 'Payment Note'}
                    </label>
                    <input
                      type="text"
                      value={payNotes}
                      onChange={(e) => setPayNotes(e.target.value)}
                      placeholder={isId ? 'cth: Pelunasan transfer BCA dalam masa diskon' : 'Transfer settlement'}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-bold text-white bg-[#ED1C24] hover:bg-[#C81018] rounded-xl transition-colors cursor-pointer"
                  >
                    <span>{isId ? 'Tinjau & Konfirmasi Pelunasan Utang' : 'Review & Confirm Settlement'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
            </form>
          </div>
        </div>
      )}

      {/* VIEW 2: PURCHASE DISCOUNT OPPORTUNITY ANALYZER */}
      {subTab === 'ANALYZER' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
              <div className="pb-2 border-b border-slate-100 dark:border-slate-800">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  {isId ? 'Kalkulator Keputusan: Ambil Diskon Vendor vs Tahan Kas' : 'Vendor Discount vs Cash Opportunity Evaluator'}
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {isId
                    ? 'Hitung biaya bunga implisit tahunan dari syarat termin pemasok (mis. 2/10, n/30) dan bandingkan dengan imbal hasil peluang kas.'
                    : 'Compare annualized vendor discount savings against working capital opportunity return.'}
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isId ? 'Referensi Tagihan Pemasok' : 'Vendor Bill Reference'}
                </label>
                <select
                  value={anaBillId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setAnaBillId(id);
                    const b = payables.find((p) => p.id === id);
                    if (b) {
                      setAnaAmount(String(b.originalAmount));
                      setAnaDiscountPct(String(b.discountPercent || 2));
                      setAnaDiscountDays(String(b.discountDays || 10));
                      setAnaNetDays(String(b.netDays || 30));
                    }
                  }}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  {payables.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.billNo} · {p.supplierName} ({formatRupiah(p.originalAmount)} · {p.termsLabel})
                    </option>
                  ))}
                  <option value="CUSTOM">{isId ? 'Simulasi Manual' : 'Custom Simulation'}</option>
                </select>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">Nilai Utang (Rp)</label>
                  <input
                    type="number"
                    value={anaAmount}
                    onChange={(e) => setAnaAmount(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">Diskon (%)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={anaDiscountPct}
                    onChange={(e) => setAnaDiscountPct(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">Hari Diskon</label>
                  <input
                    type="number"
                    value={anaDiscountDays}
                    onChange={(e) => setAnaDiscountDays(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">Jatuh Tempo</label>
                  <input
                    type="number"
                    value={anaNetDays}
                    onChange={(e) => setAnaNetDays(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    {isId ? 'Estimasi Return Peluang Kas (%/thn)' : 'Cash Opportunity Return (%/yr)'}
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={anaOppReturnPct}
                    onChange={(e) => setAnaOppReturnPct(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    {isId ? 'Deskripsi Peluang Alternatif' : 'Alternative Opportunity'}
                  </label>
                  <input
                    type="text"
                    value={anaOppDesc}
                    onChange={(e) => setAnaOppDesc(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={handleSaveAnalysis}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#ED1C24] hover:bg-[#C81018] rounded-xl cursor-pointer"
              >
                <TrendingUp className="w-3.5 h-3.5" />
                <span>{isId ? 'Simpan ke Riwayat Analisis' : 'Save Analysis'}</span>
              </button>
            </div>

            <div className="lg:col-span-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  {isId ? 'Rekomendasi Keputusan Finansial' : 'Financial Recommendation'}
                </h4>
                <span
                  className={`text-xs font-bold ${
                    liveAnalysis.recommendation === 'TAKE_DISCOUNT'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-amber-700 dark:text-amber-400'
                  }`}
                >
                  {liveAnalysis.recommendation === 'TAKE_DISCOUNT'
                    ? isId ? 'Ambil Diskon Pemasok' : 'Take Discount'
                    : isId ? 'Tahan Kas (Lewati Diskon)' : 'Hold Cash'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Hemat Diskon Pemasok</div>
                  <div className="text-base font-black font-mono tabular-nums text-emerald-700 dark:text-emerald-400 mt-0.5">
                    {formatCurrency(liveAnalysis.discountRupiahValue)}
                  </div>
                  <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                    Implisit {liveAnalysis.impliedAnnualDiscountCostPct}% / thn
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Potensi Return Peluang Kas</div>
                  <div className="text-base font-black font-mono tabular-nums text-blue-700 dark:text-blue-400 mt-0.5">
                    {formatCurrency(liveAnalysis.opportunityRupiahValue)}
                  </div>
                  <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                    Asumsi {liveAnalysis.opportunityReturnAnnualPct}% / thn
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                {liveAnalysis.explanation}
              </div>
            </div>
          </div>

          {discountAnalyses.length > 0 && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
              <div className="p-4 border-b border-slate-100 dark:border-slate-800 text-xs font-bold text-slate-900 dark:text-white">
                {isId ? 'Riwayat Evaluasi Diskon Pemasok Tersimpan' : 'Saved Purchase Discount Evaluations'}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-700 text-[11px]">
                      <th className="py-2 px-3">Tanggal</th>
                      <th className="py-2 px-3">Faktur · Pemasok</th>
                      <th className="py-2 px-3 text-right">Hemat Diskon</th>
                      <th className="py-2 px-3 text-right">Implisit/Thn</th>
                      <th className="py-2 px-3">Rekomendasi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {discountAnalyses.map((item) => (
                      <tr key={item.id}>
                        <td className="py-2.5 px-3 text-slate-600 dark:text-slate-400">{formatDate(item.date)}</td>
                        <td className="py-2.5 px-3 font-medium text-slate-900 dark:text-white">
                          {item.invoiceNo || '-'} · {item.customerName || 'Simulasi'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                          {formatCurrency(item.discountRupiahValue)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                          {item.impliedAnnualDiscountCostPct}%
                        </td>
                        <td className="py-2.5 px-3 font-semibold text-emerald-700 dark:text-emerald-400">
                          {item.recommendation === 'TAKE_DISCOUNT' ? 'Ambil Diskon' : 'Tahan Kas'}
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

      {/* VIEW 3: PURCHASE ORDERS & DISCOUNT HISTORY */}
      {subTab === 'HISTORY' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">
              {isId ? 'Riwayat Pembelian Stok & Diskon Pembelian (5-1002)' : 'Purchase & Discount History'}
            </h4>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
              {purchaseOrders.length} {isId ? 'transaksi pembelian' : 'purchases'}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-700 text-[11px]">
                  <th className="py-2.5 px-3">Tanggal · Ref</th>
                  <th className="py-2.5 px-3">Pemasok · Item FIFO</th>
                  <th className="py-2.5 px-3">Sumber / Termin</th>
                  <th className="py-2.5 px-3 text-right">Bruto (1-1004)</th>
                  <th className="py-2.5 px-3 text-right">Diskon Faktur (5-1002)</th>
                  <th className="py-2.5 px-3 text-right">Bersih</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {purchaseOrders.map((po) => (
                  <tr key={po.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50">
                    <td className="py-2.5 px-3">
                      <div className="font-mono font-bold text-blue-700 dark:text-blue-400">{po.refNo}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">{formatDate(po.date)}</div>
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="font-semibold text-slate-900 dark:text-white">{po.supplierName}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {po.productName} ({po.qty}x @ {formatCurrency(po.unitCost)}) · Batch {po.batchCode}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-[11px] text-slate-600 dark:text-slate-300">
                      {po.paymentSource} · {po.termsLabel}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-900 dark:text-white">
                      {formatCurrency(po.grossTotal)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400 font-semibold">
                      {po.directDiscountAmount > 0 ? `- ${formatCurrency(po.directDiscountAmount)}` : '-'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                      {formatCurrency(po.netTotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <TransactionConfirmationModal
        isOpen={!!confirmPreview}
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
