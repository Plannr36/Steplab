import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calculator,
  CheckCircle2,
  Database,
  Download,
  FileSpreadsheet,
  Layers,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { erpService, formatDate } from '../services/erpStore';
import { ERPData, FIFOCardEvent } from '../types/erp';
import { downloadFifoCardCsv, downloadFifoCardExcel } from '../utils/excelExporter';

interface FifoCalculatorViewProps {
  data: ERPData;
  selectedProductId: string;
  onSelectProduct: (productId: string) => void;
  onRefreshData: () => void;
}

export const FifoCalculatorView: React.FC<FifoCalculatorViewProps> = ({
  data,
  selectedProductId,
  onSelectProduct,
  onRefreshData,
}) => {
  const { formatCurrency, language } = useApp();

  const activeProductId = useMemo(() => {
    if (selectedProductId && data.products.some((p) => p.id === selectedProductId)) {
      return selectedProductId;
    }
    return data.products[0]?.id || '';
  }, [data.products, selectedProductId]);

  const activeProduct = useMemo(
    () => data.products.find((p) => p.id === activeProductId),
    [data.products, activeProductId]
  );

  // Local event list seeded from real ERP ledger movements, plus optional sandbox simulations
  const [events, setEvents] = useState<FIFOCardEvent[]>(() =>
    activeProductId ? erpService.getErpFifoEventsForProduct(activeProductId) : []
  );
  const [isSandboxBlank, setIsSandboxBlank] = useState(false);

  // Date filter range
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Calculator Input Form states
  const todayStr = new Date().toISOString().split('T')[0];
  const [txType, setTxType] = useState<'PURCHASE' | 'SALE'>('SALE');
  const [txDate, setTxDate] = useState(todayStr);
  const [txRefNo, setTxRefNo] = useState('');
  const [txNote, setTxNote] = useState('');
  const [txQty, setTxQty] = useState<number>(1);
  const [txUnitCost, setTxUnitCost] = useState<number>(activeProduct ? Math.round(activeProduct.defaultPrice * 0.6) : 250000);
  const [txSellingPrice, setTxSellingPrice] = useState<number>(activeProduct?.defaultPrice || 450000);
  const [erpPaymentMethod, setErpPaymentMethod] = useState<'CASH' | 'BANK' | 'CREDIT'>('CASH');
  const [erpCustomerId, setErpCustomerId] = useState<string>(data.customers[0]?.id || 'C01');

  // UI feedback states
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [exportStatus, setExportStatus] = useState<{
    filename: string;
    rowCount: number;
    format: 'XLSX' | 'CSV';
  } | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  // Keep events synced with ERP whenever selected product or ERP movements change (unless user explicitly cleared sandbox)
  const erpMovementCount = data.inventoryMovements.length;
  const erpBatchCount = data.inventoryBatches.length;

  useEffect(() => {
    if (!activeProductId) {
      setEvents([]);
      return;
    }
    if (!isSandboxBlank) {
      setEvents((prev) => {
        const simulatedOnly = prev.filter((e) => e.isSimulated);
        const erpEvents = erpService.getErpFifoEventsForProduct(activeProductId);
        // Only preserve simulated events if staying on the same product
        return [...erpEvents, ...simulatedOnly.filter((s) => s.id.startsWith(`${activeProductId}::`))];
      });
    }
  }, [activeProductId, erpMovementCount, erpBatchCount, isSandboxBlank]);

  // Reset simulated items and update default pricing when product switches
  const handleProductChange = (newProdId: string) => {
    onSelectProduct(newProdId);
    setIsSandboxBlank(false);
    setFormError(null);
    setFormSuccess(null);
    const prod = data.products.find((p) => p.id === newProdId);
    if (prod) {
      setTxSellingPrice(prod.defaultPrice);
      setTxUnitCost(Math.round(prod.defaultPrice * 0.6));
    }
    setEvents(erpService.getErpFifoEventsForProduct(newProdId));
  };

  const handleResetToErp = () => {
    setIsSandboxBlank(false);
    setFormError(null);
    setFormSuccess(
      language === 'id'
        ? 'Data kartu FIFO dikembalikan ke riwayat transaksi ERP aktual.'
        : 'FIFO card reset to live ERP inventory movements.'
    );
    if (activeProductId) {
      setEvents(erpService.getErpFifoEventsForProduct(activeProductId));
    }
  };

  const handleStartBlankSandbox = () => {
    setIsSandboxBlank(true);
    setEvents([]);
    setFormError(null);
    setFormSuccess(
      language === 'id'
        ? 'Mode latihan kosong aktif: Anda dapat memasukkan urutan pembelian & penjualan simulasi dari nol.'
        : 'Blank sandbox mode active: enter sequential simulated purchases & sales from zero.'
    );
  };

  const handleRemoveSimulatedEvent = (eventId: string) => {
    setEvents((prev) => prev.filter((e) => e.id !== eventId));
    setFormError(null);
  };

  // Compute full FIFO card
  const fifoResult = useMemo(() => {
    if (!activeProductId) return null;
    return erpService.computeFifoCard({
      productId: activeProductId,
      events,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
    });
  }, [activeProductId, events, startDate, endDate]);

  // Pre-validate SALE against available stock up to txDate inside current timeline
  const salePreviewAtDate = useMemo(() => {
    if (txType !== 'SALE' || !activeProductId) return null;
    const cardUpToDate = erpService.computeFifoCard({
      productId: activeProductId,
      events,
      endDate: txDate || '2999-12-31',
    });
    const avail = cardUpToDate.endingQty;
    const layers = cardUpToDate.endingLayers;
    const requested = Number(txQty) || 0;

    // Preview multi-layer COGS consumption
    let need = requested;
    const previewLayers: { qty: number; unitCost: number; totalCost: number; batchRef: string }[] = [];
    for (const l of layers) {
      if (need <= 0) break;
      const take = Math.min(l.qty, need);
      previewLayers.push({
        qty: take,
        unitCost: l.unitCost,
        totalCost: Math.round(take * l.unitCost),
        batchRef: l.batchRef,
      });
      need -= take;
    }
    const previewCogsTotal = previewLayers.reduce((s, x) => s + x.totalCost, 0);

    return {
      availableQty: avail,
      shortfallQty: need > 0 ? need : 0,
      previewLayers,
      previewCogsTotal,
    };
  }, [txType, activeProductId, events, txDate, txQty]);

  const simulatedCount = useMemo(
    () => events.filter((e) => e.isSimulated).length,
    [events]
  );

  const validateFormInputs = (): string | null => {
    if (!activeProductId) {
      return language === 'id' ? 'Pilih barang inventory terlebih dahulu.' : 'Please select an inventory product.';
    }
    if (!txDate) {
      return language === 'id' ? 'Tanggal transaksi wajib diisi.' : 'Transaction date is required.';
    }
    if (!Number.isFinite(txQty) || txQty <= 0) {
      return language === 'id' ? 'Jumlah unit harus lebih dari 0.' : 'Unit quantity must be greater than 0.';
    }
    if (txType === 'PURCHASE' && (!Number.isFinite(txUnitCost) || txUnitCost <= 0)) {
      return language === 'id' ? 'Harga beli per unit harus lebih dari 0.' : 'Purchase unit cost must be greater than 0.';
    }
    if (txType === 'SALE' && salePreviewAtDate && txQty > salePreviewAtDate.availableQty) {
      const shortage = txQty - salePreviewAtDate.availableQty;
      return language === 'id'
        ? `Stok FIFO tidak mencukupi pada ${formatDate(txDate)}! Diminta ${txQty} ${activeProduct?.unit || 'unit'}, tersedia ${salePreviewAtDate.availableQty} ${activeProduct?.unit || 'unit'} (kurang ${shortage} unit).`
        : `Insufficient FIFO stock on ${formatDate(txDate)}! Requested ${txQty}, available ${salePreviewAtDate.availableQty} (short by ${shortage}).`;
    }
    return null;
  };

  const handleSimulateTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    const err = validateFormInputs();
    if (err) {
      setFormError(err);
      return;
    }

    const defaultRef =
      txRefNo.trim() ||
      (txType === 'PURCHASE'
        ? `SIM-BELI-${String(events.length + 1).padStart(2, '0')}`
        : `SIM-JUAL-${String(events.length + 1).padStart(2, '0')}`);

    const newSimEvent: FIFOCardEvent = {
      id: `${activeProductId}::SIM-${Date.now()}`,
      date: txDate,
      type: txType,
      refNo: defaultRef,
      qty: Math.round(txQty),
      unitCost: txType === 'PURCHASE' ? Math.round(txUnitCost) : 0,
      sellingUnitPrice: txType === 'SALE' ? Math.round(txSellingPrice) : undefined,
      note:
        txNote.trim() ||
        (txType === 'PURCHASE'
          ? language === 'id'
            ? 'Pembelian Simulasi FIFO'
            : 'Simulated Purchase'
          : language === 'id'
            ? 'Penjualan Simulasi FIFO'
            : 'Simulated Sale'),
      isSimulated: true,
    };

    // Also ensure downstream historical sales in the timeline stay valid if inserting an earlier sale
    const candidateTimeline = [...events, newSimEvent];
    const checkCard = erpService.computeFifoCard({
      productId: activeProductId,
      events: candidateTimeline,
    });
    if (checkCard.validationErrors.length > 0) {
      setFormError(checkCard.validationErrors[0]);
      return;
    }

    setEvents(candidateTimeline);
    setTxRefNo('');
    setTxNote('');
    setFormSuccess(
      language === 'id'
        ? `Simulasi ${txType === 'PURCHASE' ? 'Pembelian' : 'Penjualan'} (${defaultRef}, ${txQty} ${activeProduct?.unit || 'unit'}) berhasil ditambahkan ke tabel FIFO.`
        : `Simulated ${txType} (${defaultRef}) added to FIFO schedule.`
    );
  };

  const handlePostToErp = () => {
    setFormError(null);
    setFormSuccess(null);

    const err = validateFormInputs();
    if (err) {
      setFormError(err);
      return;
    }

    if (txType === 'SALE' && (!Number.isFinite(txSellingPrice) || txSellingPrice <= 0)) {
      setFormError(
        language === 'id'
          ? 'Harga jual per unit wajib diisi (> 0) untuk mencatat faktur penjualan ke ERP.'
          : 'Selling price per unit (> 0) is required when posting a sale to ERP.'
      );
      return;
    }

    try {
      if (txType === 'PURCHASE') {
        const res = erpService.addRestockBatch({
          productId: activeProductId,
          batchCode: txRefNo.trim() || undefined,
          date: txDate,
          qty: Math.round(txQty),
          unitCost: Math.round(txUnitCost),
          paymentSource: erpPaymentMethod,
          supplier: txNote.trim() || 'Pemasok Reguler Toko',
        });
        setIsSandboxBlank(false);
        onRefreshData();
        setTxRefNo('');
        setTxNote('');
        setFormSuccess(
          language === 'id'
            ? `Pembelian batch ${res.batch.batchCode} (${txQty} ${activeProduct?.unit || 'unit'}) disimpan ke Persediaan & Jurnal ERP (${res.journalEntry.refNo}).`
            : `Purchase batch ${res.batch.batchCode} saved to Inventory & ERP Journal (${res.journalEntry.refNo}).`
        );
      } else {
        const res = erpService.executeCheckout({
          customerId: erpCustomerId || data.customers[0]?.id || 'C01',
          paymentMethod: erpPaymentMethod,
          date: txDate,
          items: [
            {
              productId: activeProductId,
              qty: Math.round(txQty),
              unitPrice: Math.round(txSellingPrice),
              itemKind: 'PRODUCT',
            },
          ],
        });
        setIsSandboxBlank(false);
        onRefreshData();
        setTxRefNo('');
        setTxNote('');
        setFormSuccess(
          language === 'id'
            ? `Penjualan ${res.order.invoiceNo} (${txQty} ${activeProduct?.unit || 'unit'}) disimpan ke ERP dengan HPP FIFO ${formatCurrency(res.order.totalCOGS)} & Jurnal ${res.journalEntry.refNo}.`
            : `Sale ${res.order.invoiceNo} saved to ERP with FIFO COGS ${formatCurrency(res.order.totalCOGS)}.`
        );
      }
    } catch (errObj) {
      setFormError(
        errObj instanceof Error
          ? errObj.message
          : language === 'id'
            ? 'Gagal menyimpan transaksi ke ERP.'
            : 'Failed to save transaction to ERP.'
      );
    }
  };

  const handleExtractExcel = async () => {
    if (!fifoResult) return;
    setIsExporting(true);
    try {
      const result = await downloadFifoCardExcel(fifoResult, language);
      setExportStatus({ ...result, format: 'XLSX' });
    } finally {
      setIsExporting(false);
    }
  };

  const handleExtractCsv = () => {
    if (!fifoResult) return;
    const result = downloadFifoCardCsv(fifoResult, language);
    setExportStatus({ ...result, format: 'CSV' });
  };

  if (data.products.length === 0) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-8 border border-slate-200 dark:border-slate-800 text-center text-slate-500 dark:text-slate-400">
        {language === 'id'
          ? 'Belum ada produk barang terdaftar untuk dihitung dengan kartu FIFO.'
          : 'No products registered yet for FIFO card calculation.'}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Top Toolbar: Product Picker, Date Range Filter, Sandbox Controls & Extract Buttons */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Calculator className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <span>
                {language === 'id'
                  ? 'Kartu & Kalkulator Persediaan Metode FIFO (First-In, First-Out)'
                  : 'FIFO Inventory Card & Calculator (First-In, First-Out)'}
              </span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {language === 'id'
                ? 'Hitung lapisan biaya masuk-pertama keluar-pertama secara transparan, simulasikan transaksi, atau simpan langsung ke stok & jurnal HPP ERP.'
                : 'Calculate multi-layer FIFO cost flows transparently, simulate transactions, or post directly to ERP stock & COGS journals.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExtractExcel}
              disabled={!fifoResult || isExporting}
              className="px-3.5 py-2 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>{language === 'id' ? 'Extract FIFO ke Excel (.xlsx)' : 'Extract FIFO to Excel (.xlsx)'}</span>
            </button>
            <button
              type="button"
              onClick={handleExtractCsv}
              disabled={!fifoResult}
              className="px-3 py-2 text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{language === 'id' ? 'Unduh CSV' : 'Download CSV'}</span>
            </button>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 pt-3 border-t border-slate-100 dark:border-slate-800 items-end">
          <div className="lg:col-span-4">
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
              {language === 'id' ? 'Pilih Item Persediaan' : 'Select Inventory Item'}
            </label>
            <select
              value={activeProductId}
              onChange={(e) => handleProductChange(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-medium focus:outline-blue-500"
            >
              {data.products.map((p) => (
                <option key={p.id} value={p.id}>
                  [{p.sku}] {p.name} ({p.unit})
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
              {language === 'id' ? 'Dari Tanggal' : 'From Date'}
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-2.5 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-blue-500"
            />
          </div>

          <div className="lg:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
              {language === 'id' ? 'Sampai Tanggal' : 'To Date'}
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-2.5 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-blue-500"
            />
          </div>

          <div className="lg:col-span-4 flex flex-wrap items-center gap-2 lg:justify-end">
            {(startDate || endDate) && (
              <button
                type="button"
                onClick={() => {
                  setStartDate('');
                  setEndDate('');
                }}
                className="px-2.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition whitespace-nowrap shrink-0 cursor-pointer"
              >
                {language === 'id' ? 'Semua Periode' : 'All Dates'}
              </button>
            )}
            <button
              type="button"
              onClick={handleStartBlankSandbox}
              className="px-2.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-xl transition whitespace-nowrap shrink-0 cursor-pointer"
            >
              {language === 'id' ? 'Mulai Dari Nol (Simulasi)' : 'Start Blank (Sandbox)'}
            </button>
            <button
              type="button"
              onClick={handleResetToErp}
              className="px-2.5 py-2 text-xs font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100 dark:hover:bg-blue-900/60 border border-blue-200 dark:border-blue-800 rounded-xl transition inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{language === 'id' ? 'Sinkron Data ERP' : 'Sync ERP Data'}</span>
            </button>
          </div>
        </div>

        {/* Export confirmation banner */}
        {exportStatus && (
          <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>
                {language === 'id' ? 'File berhasil di-extract:' : 'Exported successfully:'}{' '}
                <strong className="font-mono">{exportStatus.filename}</strong> ({exportStatus.format}) &bull;{' '}
                <strong>{exportStatus.rowCount}</strong> {language === 'id' ? 'baris data termasuk baris Total.' : 'rows including Total row.'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setExportStatus(null)}
              className="p-0.5 text-emerald-600 hover:text-emerald-800 dark:text-emerald-400 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* KPI Summary Strip */}
      {fifoResult && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-white dark:bg-slate-900 rounded-xl p-3.5 border border-slate-200 dark:border-slate-800">
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {language === 'id' ? 'Saldo Awal Periode' : 'Opening Balance'}
            </div>
            <div className="mt-1 flex items-baseline justify-between gap-2">
              <span className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                {fifoResult.openingQty} <span className="text-xs font-normal text-slate-500">{fifoResult.productUnit}</span>
              </span>
              <span className="text-xs font-semibold font-mono tabular-nums text-slate-600 dark:text-slate-300">
                {formatCurrency(fifoResult.openingValue)}
              </span>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-xl p-3.5 border border-slate-200 dark:border-slate-800">
            <div className="text-[11px] font-medium text-blue-700 dark:text-blue-400">
              {language === 'id' ? 'Total Pembelian (Masuk)' : 'Total Purchases (In)'}
            </div>
            <div className="mt-1 flex items-baseline justify-between gap-2">
              <span className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                {fifoResult.totalPurchaseQty} <span className="text-xs font-normal text-slate-500">{fifoResult.productUnit}</span>
              </span>
              <span className="text-xs font-semibold font-mono tabular-nums text-blue-700 dark:text-blue-400">
                {formatCurrency(fifoResult.totalPurchaseValue)}
              </span>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-xl p-3.5 border border-slate-200 dark:border-slate-800">
            <div className="text-[11px] font-medium text-amber-700 dark:text-amber-400">
              {language === 'id' ? 'Total HPP FIFO (Keluar)' : 'Total FIFO COGS (Out)'}
            </div>
            <div className="mt-1 flex items-baseline justify-between gap-2">
              <span className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                {fifoResult.totalCogsQty} <span className="text-xs font-normal text-slate-500">{fifoResult.productUnit}</span>
              </span>
              <span className="text-xs font-semibold font-mono tabular-nums text-amber-700 dark:text-amber-400">
                {formatCurrency(fifoResult.totalCogsValue)}
              </span>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-xl p-3.5 border border-slate-200 dark:border-slate-800">
            <div className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
              {language === 'id' ? 'Saldo Akhir Persediaan' : 'Ending Inventory'}
            </div>
            <div className="mt-1 flex items-baseline justify-between gap-2">
              <span className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                {fifoResult.endingQty} <span className="text-xs font-normal text-slate-500">{fifoResult.productUnit}</span>
              </span>
              <span className="text-xs font-semibold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                {formatCurrency(fifoResult.endingValue)}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Main Layout: Input Calculator + Multi-Layer FIFO Ledger Table */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Input Form Panel (4 cols on xl) */}
        <form
          onSubmit={handleSimulateTransaction}
          className="xl:col-span-4 bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4"
        >
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <span>{language === 'id' ? 'Input Mutasi FIFO' : 'Add FIFO Transaction'}</span>
            </h4>
            {(isSandboxBlank || simulatedCount > 0) && (
              <span className="text-[11px] font-semibold text-blue-700 dark:text-blue-300">
                {isSandboxBlank
                  ? language === 'id'
                    ? 'Mode Sandbox'
                    : 'Sandbox Mode'
                  : `${simulatedCount} ${language === 'id' ? 'Simulasi' : 'Simulated'}`}
              </span>
            )}
          </div>

          {/* Transaction Type Segmented Control */}
          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
            <button
              type="button"
              onClick={() => {
                setTxType('PURCHASE');
                setFormError(null);
              }}
              className={`py-1.5 px-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                txType === 'PURCHASE'
                  ? 'bg-white dark:bg-slate-700 text-blue-700 dark:text-blue-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {language === 'id' ? 'Pembelian (Masuk)' : 'Purchase (In)'}
            </button>
            <button
              type="button"
              onClick={() => {
                setTxType('SALE');
                setFormError(null);
              }}
              className={`py-1.5 px-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                txType === 'SALE'
                  ? 'bg-white dark:bg-slate-700 text-amber-700 dark:text-amber-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {language === 'id' ? 'Penjualan (HPP)' : 'Sale (COGS)'}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                {language === 'id' ? 'Tanggal' : 'Date'}
              </label>
              <input
                type="date"
                value={txDate}
                onChange={(e) => {
                  setTxDate(e.target.value);
                  setFormError(null);
                }}
                className="w-full px-2.5 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-blue-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                {language === 'id' ? 'Jumlah Unit' : 'Units'} ({activeProduct?.unit || 'Unit'})
              </label>
              <input
                type="number"
                min={1}
                step={1}
                value={txQty}
                onChange={(e) => {
                  setTxQty(Math.max(0, Number(e.target.value)));
                  setFormError(null);
                }}
                className="w-full px-2.5 py-2 text-xs font-mono tabular-nums bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-blue-500"
              />
            </div>
          </div>

          {txType === 'PURCHASE' ? (
            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  {language === 'id' ? 'Harga Beli / Unit (Rp)' : 'Unit Purchase Cost (Rp)'}
                </label>
                <input
                  type="number"
                  min={0}
                  step={500}
                  value={txUnitCost}
                  onChange={(e) => {
                    setTxUnitCost(Math.max(0, Number(e.target.value)));
                    setFormError(null);
                  }}
                  className="w-full px-3 py-2 text-xs font-mono tabular-nums bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-blue-500"
                />
                <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                  <span>{language === 'id' ? 'Total Nilai Pembelian:' : 'Total Purchase Value:'}</span>
                  <span className="font-mono font-bold text-blue-700 dark:text-blue-400">
                    {formatCurrency((Number(txQty) || 0) * (Number(txUnitCost) || 0))}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {/* Live Stock & FIFO Layer Preview */}
              {salePreviewAtDate && (
                <div
                  className={`p-3 rounded-xl border text-xs space-y-1.5 ${
                    salePreviewAtDate.shortfallQty > 0
                      ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
                      : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between font-semibold">
                    <span>{language === 'id' ? 'Stok FIFO Tersedia:' : 'Available FIFO Stock:'}</span>
                    <span className="font-mono tabular-nums">
                      {salePreviewAtDate.availableQty} {activeProduct?.unit || 'unit'}
                    </span>
                  </div>
                  {salePreviewAtDate.shortfallQty > 0 ? (
                    <div className="flex items-start gap-1.5 text-[11px] font-medium">
                      <AlertTriangle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                      <span>
                        {language === 'id'
                          ? `Unit jual (${txQty}) melebihi stok tersedia! Kurang ${salePreviewAtDate.shortfallQty} ${activeProduct?.unit || 'unit'}.`
                          : `Sale qty (${txQty}) exceeds available stock by ${salePreviewAtDate.shortfallQty} units.`}
                      </span>
                    </div>
                  ) : (
                    salePreviewAtDate.previewLayers.length > 0 && (
                      <div className="pt-1 border-t border-slate-200 dark:border-slate-700 space-y-1">
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {language === 'id' ? 'Rincian Lapisan HPP FIFO:' : 'FIFO Cost Layer Allocation:'}
                        </div>
                        {salePreviewAtDate.previewLayers.map((l, idx) => (
                          <div key={idx} className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                            <span>
                              {l.qty} &times; {formatCurrency(l.unitCost)}
                            </span>
                            <span className="font-semibold">{formatCurrency(l.totalCost)}</span>
                          </div>
                        ))}
                        <div className="flex items-center justify-between text-[11px] font-bold pt-1 border-t border-slate-200 dark:border-slate-700">
                          <span>{language === 'id' ? 'Total Estimasi HPP:' : 'Estimated Total COGS:'}</span>
                          <span className="font-mono tabular-nums text-amber-700 dark:text-amber-400">
                            {formatCurrency(salePreviewAtDate.previewCogsTotal)}
                          </span>
                        </div>
                      </div>
                    )
                  )}
                </div>
              )}

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  {language === 'id' ? 'Harga Jual / Unit (untuk Simpan ERP)' : 'Selling Price / Unit (for ERP Save)'}
                </label>
                <input
                  type="number"
                  min={0}
                  step={1000}
                  value={txSellingPrice}
                  onChange={(e) => setTxSellingPrice(Math.max(0, Number(e.target.value)))}
                  className="w-full px-3 py-2 text-xs font-mono tabular-nums bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-blue-500"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                {language === 'id' ? 'No. Ref / Batch' : 'Ref / Batch No.'}
              </label>
              <input
                type="text"
                value={txRefNo}
                onChange={(e) => setTxRefNo(e.target.value)}
                placeholder={txType === 'PURCHASE' ? 'Opsional (Otomatis)' : 'Opsional (Otomatis)'}
                className="w-full px-2.5 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-blue-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                {language === 'id' ? 'Pembayaran ERP' : 'ERP Payment'}
              </label>
              <select
                value={erpPaymentMethod}
                onChange={(e) => setErpPaymentMethod(e.target.value as 'CASH' | 'BANK' | 'CREDIT')}
                className="w-full px-2.5 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-blue-500"
              >
                <option value="CASH">{language === 'id' ? 'Kas Tunai' : 'Cash'}</option>
                <option value="BANK">{language === 'id' ? 'Transfer Bank' : 'Bank Transfer'}</option>
                <option value="CREDIT">{txType === 'PURCHASE' ? (language === 'id' ? 'Utang Pemasok' : 'Payable') : (language === 'id' ? 'Piutang Kredit' : 'Receivable')}</option>
              </select>
            </div>
          </div>

          {txType === 'SALE' && data.customers.length > 0 && (
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                {language === 'id' ? 'Pelanggan (untuk Simpan ERP)' : 'Customer (for ERP Save)'}
              </label>
              <select
                value={erpCustomerId}
                onChange={(e) => setErpCustomerId(e.target.value)}
                className="w-full px-2.5 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-blue-500"
              >
                {data.customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
              {txType === 'PURCHASE'
                ? language === 'id'
                  ? 'Supplier / Keterangan'
                  : 'Supplier / Note'
                : language === 'id'
                  ? 'Keterangan Transaksi'
                  : 'Transaction Note'}
            </label>
            <input
              type="text"
              value={txNote}
              onChange={(e) => setTxNote(e.target.value)}
              placeholder={
                txType === 'PURCHASE'
                  ? 'misal: Restock Batch Baru'
                  : 'misal: Penjualan Grosir / Eceran'
              }
              className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-blue-500"
            />
          </div>

          {formError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              <span>{formError}</span>
            </div>
          )}

          {formSuccess && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <span>{formSuccess}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-2 pt-1">
            <button
              type="submit"
              className="w-full py-2.5 px-3 text-xs font-semibold bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-900 rounded-xl transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{language === 'id' ? 'Simulasikan di Kartu FIFO' : 'Simulate in FIFO Card'}</span>
            </button>
            <button
              type="button"
              onClick={handlePostToErp}
              className="w-full py-2.5 px-3 text-xs font-bold bg-[#ED1C24] hover:bg-[#C81018] text-white rounded-xl transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Database className="w-4 h-4" />
              <span>{language === 'id' ? 'Simpan ke Stok & Jurnal ERP' : 'Post to ERP Stock & Journal'}</span>
            </button>
          </div>
        </form>

        {/* Multi-Layer FIFO Table Panel (8 cols on xl) */}
        <div className="xl:col-span-8 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  {activeProduct ? `[${activeProduct.sku}] ${activeProduct.name}` : 'Kartu Persediaan FIFO'}
                </h4>
                {activeProduct?.valuationMethod && (
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                    {activeProduct.valuationMethod === 'MOVING_AVERAGE'
                      ? 'Moving Average'
                      : activeProduct.valuationMethod === 'SELECTIVE'
                        ? 'Selective'
                        : 'FIFO'}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {language === 'id'
                  ? `Menampilkan ${fifoResult?.flatRows.length || 0} baris lapisan mutasi secara kronologis.`
                  : `Showing ${fifoResult?.flatRows.length || 0} chronological FIFO layer rows.`}
              </p>
            </div>
            {simulatedCount > 0 && (
              <button
                type="button"
                onClick={handleResetToErp}
                className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
              >
                {language === 'id' ? 'Bersihkan Simulasi & Kembali ke ERP' : 'Clear Simulations'}
              </button>
            )}
          </div>

          {fifoResult && fifoResult.validationErrors.length > 0 && (
            <div className="m-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200 space-y-1">
              <div className="font-bold flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                <span>{language === 'id' ? 'Peringatan Validasi Stok FIFO:' : 'FIFO Stock Validation Warning:'}</span>
              </div>
              {fifoResult.validationErrors.map((msg, i) => (
                <div key={i} className="pl-5 text-[11px]">
                  &bull; {msg}
                </div>
              ))}
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse min-w-[920px]">
              <thead>
                {/* Tier 1 Grouped Headers */}
                <tr className="border-b border-slate-200 dark:border-slate-700 text-[11px] font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">
                  <th
                    colSpan={2}
                    className="py-2 px-3 text-left bg-slate-100 dark:bg-slate-800 border-r border-slate-200 dark:border-slate-700"
                  >
                    {language === 'id' ? 'Tanggal & Referensi' : 'Date & Reference'}
                  </th>
                  <th
                    colSpan={3}
                    className="py-2 px-3 text-center bg-blue-50 dark:bg-blue-950/60 text-blue-900 dark:text-blue-200 border-r border-slate-200 dark:border-slate-700"
                  >
                    {language === 'id' ? 'Pembelian' : 'Purchases'}
                  </th>
                  <th
                    colSpan={3}
                    className="py-2 px-3 text-center bg-amber-50 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 border-r border-slate-200 dark:border-slate-700"
                  >
                    {language === 'id' ? 'Harga Pokok Penjualan (HPP)' : 'Cost of Goods Sold (COGS)'}
                  </th>
                  <th
                    colSpan={3}
                    className="py-2 px-3 text-center bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200"
                  >
                    {language === 'id' ? 'Persediaan' : 'Inventory'}
                  </th>
                </tr>

                {/* Tier 2 Column Headers */}
                <tr className="bg-slate-50 dark:bg-slate-800/70 text-[11px] font-semibold text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                  <th className="py-2 px-3 text-left whitespace-nowrap">{language === 'id' ? 'Tanggal' : 'Date'}</th>
                  <th className="py-2 px-3 text-left border-r border-slate-200 dark:border-slate-700">
                    {language === 'id' ? 'No. Ref / Keterangan' : 'Ref / Note'}
                  </th>

                  <th className="py-2 px-2.5 text-right whitespace-nowrap">Unit</th>
                  <th className="py-2 px-2.5 text-right whitespace-nowrap">Harga/Unit (Rp)</th>
                  <th className="py-2 px-2.5 text-right whitespace-nowrap border-r border-slate-200 dark:border-slate-700">
                    Total Harga (Rp)
                  </th>

                  <th className="py-2 px-2.5 text-right whitespace-nowrap">Unit</th>
                  <th className="py-2 px-2.5 text-right whitespace-nowrap">Harga/Unit (Rp)</th>
                  <th className="py-2 px-2.5 text-right whitespace-nowrap border-r border-slate-200 dark:border-slate-700">
                    Total Harga (Rp)
                  </th>

                  <th className="py-2 px-2.5 text-right whitespace-nowrap">Unit</th>
                  <th className="py-2 px-2.5 text-right whitespace-nowrap">Harga/Unit (Rp)</th>
                  <th className="py-2 px-2.5 text-right whitespace-nowrap">Total Harga (Rp)</th>
                </tr>
              </thead>

              <tbody className="text-slate-700 dark:text-slate-300">
                {!fifoResult || fifoResult.flatRows.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="py-10 px-4 text-center text-slate-500 dark:text-slate-400">
                      {language === 'id'
                        ? 'Belum ada mutasi transaksi pada rentang tanggal yang dipilih. Tambahkan Pembelian atau Penjualan di formulir sebelah kiri.'
                        : 'No transactions in selected date range. Add a Purchase or Sale on the left form.'}
                    </td>
                  </tr>
                ) : (
                  fifoResult.flatRows.map((row) => {
                    const rowBorder = row.isFirstSubRow
                      ? 'border-t border-slate-300 dark:border-slate-700'
                      : 'border-t border-dashed border-slate-100 dark:border-slate-800';
                    const isReturnRow = row.refNo.startsWith('RET-');
                    const rowBg = row.hasShortfall
                      ? 'bg-rose-50/70 dark:bg-rose-950/30'
                      : row.rowType === 'OPENING'
                        ? 'bg-slate-50/80 dark:bg-slate-800/40 italic'
                        : isReturnRow
                          ? 'bg-amber-50/40 dark:bg-amber-950/20'
                          : row.isSimulated
                            ? 'bg-blue-50/40 dark:bg-blue-950/20'
                            : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/40';

                    return (
                      <tr key={row.rowKey} className={`${rowBorder} ${rowBg} transition-colors`}>
                        <td className="py-2 px-3 whitespace-nowrap font-medium text-slate-800 dark:text-slate-200">
                          {row.date ? formatDate(row.date) : ''}
                        </td>
                        <td className="py-2 px-3 border-r border-slate-200 dark:border-slate-700">
                          {row.isFirstSubRow && (
                            <div className="flex items-center justify-between gap-2">
                              <div className="min-w-0">
                                <span className="font-mono font-semibold text-slate-900 dark:text-white">
                                  {row.refNo}
                                </span>
                                {row.note && (
                                  <span className="text-slate-500 dark:text-slate-400 ml-1.5">
                                    &mdash; {row.note}
                                  </span>
                                )}
                                {row.isSimulated && (
                                  <span className="ml-1.5 text-[10px] font-semibold uppercase tracking-wide text-blue-700 dark:text-blue-400">
                                    [Simulasi]
                                  </span>
                                )}
                              </div>
                              {row.isSimulated && (
                                <button
                                  type="button"
                                  onClick={() => handleRemoveSimulatedEvent(row.eventId)}
                                  title={language === 'id' ? 'Hapus simulasi ini' : 'Remove simulation'}
                                  className="p-1 text-slate-400 hover:text-rose-600 rounded transition shrink-0 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          )}
                        </td>

                        {/* Pembelian */}
                        <td className="py-2 px-2.5 text-right font-mono tabular-nums text-blue-700 dark:text-blue-300 font-semibold">
                          {row.purchaseUnit !== null ? row.purchaseUnit : ''}
                        </td>
                        <td className="py-2 px-2.5 text-right font-mono tabular-nums">
                          {row.purchaseUnitCost !== null ? formatCurrency(row.purchaseUnitCost) : ''}
                        </td>
                        <td className="py-2 px-2.5 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-white border-r border-slate-200 dark:border-slate-700">
                          {row.purchaseTotalCost !== null ? formatCurrency(row.purchaseTotalCost) : ''}
                        </td>

                        {/* HPP */}
                        <td className="py-2 px-2.5 text-right font-mono tabular-nums text-amber-700 dark:text-amber-300 font-semibold">
                          {row.cogsUnit !== null ? row.cogsUnit : ''}
                        </td>
                        <td className="py-2 px-2.5 text-right font-mono tabular-nums">
                          {row.cogsUnitCost !== null ? formatCurrency(row.cogsUnitCost) : ''}
                        </td>
                        <td className="py-2 px-2.5 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-white border-r border-slate-200 dark:border-slate-700">
                          {row.cogsTotalCost !== null ? formatCurrency(row.cogsTotalCost) : ''}
                        </td>

                        {/* Persediaan */}
                        <td className="py-2 px-2.5 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-300 font-semibold">
                          {row.stockUnit !== null ? row.stockUnit : ''}
                        </td>
                        <td className="py-2 px-2.5 text-right font-mono tabular-nums">
                          {row.stockUnitCost !== null ? formatCurrency(row.stockUnitCost) : ''}
                        </td>
                        <td className="py-2 px-2.5 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                          {row.stockTotalCost !== null ? formatCurrency(row.stockTotalCost) : ''}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>

              {/* Bottom Summary Total Row */}
              {fifoResult && fifoResult.flatRows.length > 0 && (
                <tfoot>
                  <tr className="bg-slate-100 dark:bg-slate-800/90 border-t-2 border-slate-300 dark:border-slate-600 font-bold text-slate-900 dark:text-white">
                    <td colSpan={2} className="py-2.5 px-3 text-right border-r border-slate-200 dark:border-slate-700">
                      Total
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-blue-700 dark:text-blue-300">
                      {fifoResult.totalPurchaseQty}
                    </td>
                    <td className="py-2.5 px-2.5 text-right text-slate-400">&mdash;</td>
                    <td className="py-2.5 px-2.5 text-right font-mono tabular-nums border-r border-slate-200 dark:border-slate-700">
                      {formatCurrency(fifoResult.totalPurchaseValue)}
                    </td>

                    <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-amber-700 dark:text-amber-300">
                      {fifoResult.totalCogsQty}
                    </td>
                    <td className="py-2.5 px-2.5 text-right text-slate-400">&mdash;</td>
                    <td className="py-2.5 px-2.5 text-right font-mono tabular-nums border-r border-slate-200 dark:border-slate-700">
                      {formatCurrency(fifoResult.totalCogsValue)}
                    </td>

                    <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-300">
                      {fifoResult.endingQty}
                    </td>
                    <td className="py-2.5 px-2.5 text-right text-slate-400">&mdash;</td>
                    <td className="py-2.5 px-2.5 text-right font-mono tabular-nums">
                      {formatCurrency(fifoResult.endingValue)}
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
