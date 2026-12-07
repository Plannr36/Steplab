import React, { useState } from 'react';
import {
  Package,
  Layers,
  ArrowDownLeft,
  ArrowUpRight,
  PlusCircle,
  Search,
  CheckCircle,
  AlertTriangle,
  Trash2,
  CheckCircle2,
  X,
  Calculator,
  CreditCard,
  Lock,
  ClipboardList,
  RotateCcw,
} from 'lucide-react';
import { ERPData, InventoryBatch, JournalConfirmationPreview } from '../types/erp';
import { erpService, formatDate } from '../services/erpStore';
import { ConfirmDialog } from './ConfirmDialog';
import { FifoCalculatorView } from './FifoCalculatorView';
import { PayablesAndPurchaseDiscountView } from './PayablesAndPurchaseDiscountView';
import { AccessRestrictedView } from './AccessRestrictedView';
import { TransactionConfirmationModal } from './TransactionConfirmationModal';
import { useApp } from '../context/AppContext';
import { getProductImage } from '../assets/catalogImages';

interface InventoryViewProps {
  data: ERPData;
  onOpenRestock: () => void;
  onRefreshData?: () => void;
}

export const InventoryView: React.FC<InventoryViewProps> = ({
  data,
  onOpenRestock,
  onRefreshData,
}) => {
  const { t, formatCurrency, language, hasPermission } = useApp();
  const canPayables = hasPermission('MANAGE_PAYABLES_AND_BONDS');
  const canDeleteInventory = hasPermission('MANAGE_MANUAL_JOURNAL_VOID');

  const [activeSubTab, setActiveSubTab] = useState<'summary' | 'batches' | 'movements' | 'unifiedLedger' | 'fifoCard' | 'payables'>('summary');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProductFilter, setSelectedProductFilter] = useState('ALL');
  const [ledgerMoveTypeFilter, setLedgerMoveTypeFilter] = useState('ALL');
  const [ledgerStartDate, setLedgerStartDate] = useState('');
  const [ledgerEndDate, setLedgerEndDate] = useState('');

  // Purchase Return state
  const [returnTargetBatch, setReturnTargetBatch] = useState<InventoryBatch | null>(null);
  const [returnQty, setReturnQty] = useState(1);
  const [returnDate, setReturnDate] = useState(new Date().toISOString().split('T')[0]);
  const [returnRefundTarget, setReturnRefundTarget] = useState<'PAYABLE' | 'CASH' | 'BANK'>('PAYABLE');
  const [returnReason, setReturnReason] = useState('Barang cacat pabrik / ukuran tidak sesuai PO');
  const [returnError, setReturnError] = useState<string | null>(null);
  const [returnConfirmPreview, setReturnConfirmPreview] = useState<JournalConfirmationPreview | null>(null);
  const [pendingReturnPayload, setPendingReturnPayload] = useState<
    Parameters<typeof erpService.recordPurchaseReturn>[0] | null
  >(null);

  // In-app deletion dialog states (no window.confirm or window.alert)
  const [deleteTargetProduct, setDeleteTargetProduct] = useState<{ id: string; name: string } | null>(null);
  const [deleteTargetBatch, setDeleteTargetBatch] = useState<{ id: string; batchCode: string; productName: string } | null>(null);
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const showToast = (text: string, type: 'success' | 'error') => {
    setToastMessage({ text, type });
    setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  };

  const handleDeleteProduct = (pId: string, pName: string) => {
    setDeleteTargetProduct({ id: pId, name: pName });
  };

  const handleConfirmDeleteProduct = () => {
    if (!deleteTargetProduct) return;
    const { id, name } = deleteTargetProduct;
    const result = erpService.deleteProduct(id);
    if (result.success) {
      onRefreshData?.();
      showToast(
        language === 'id'
          ? `Produk "${name}" berhasil dihapus dari katalog toko.`
          : `Product "${name}" removed from catalog successfully.`,
        'success'
      );
    } else {
      showToast(result.message || (language === 'id' ? 'Gagal menghapus produk.' : 'Failed to delete product.'), 'error');
    }
    setDeleteTargetProduct(null);
  };

  const handleDeleteBatch = (batchId: string, batchCode: string, productName: string) => {
    setDeleteTargetBatch({ id: batchId, batchCode, productName });
  };

  const handleConfirmDeleteBatch = () => {
    if (!deleteTargetBatch) return;
    const { id, batchCode } = deleteTargetBatch;
    const result = erpService.deleteBatch(id);
    if (result.success) {
      onRefreshData?.();
      showToast(
        language === 'id'
          ? `Lapisan batch "${batchCode}" berhasil dihapus dari persediaan.`
          : `Batch layer "${batchCode}" deleted successfully.`,
        'success'
      );
    } else {
      showToast(result.message || (language === 'id' ? 'Gagal menghapus batch.' : 'Failed to delete batch.'), 'error');
    }
    setDeleteTargetBatch(null);
  };

  const productSummaries = data.products.map((prod) => {
    const batches = data.inventoryBatches.filter(
      (b) => b.productId === prod.id && b.qtyRemaining > 0
    );
    const totalStock = batches.reduce((sum, b) => sum + b.qtyRemaining, 0);
    const totalBookValue = batches.reduce(
      (sum, b) => sum + b.qtyRemaining * b.unitCost,
      0
    );
    const avgCost = totalStock > 0 ? totalBookValue / totalStock : 0;
    const isLow = totalStock <= prod.minStockAlert;

    return {
      product: prod,
      totalStock,
      totalBookValue,
      avgCost,
      isLow,
      activeBatchesCount: batches.length,
    };
  });

  const totalInventoryValue = productSummaries.reduce(
    (acc, p) => acc + p.totalBookValue,
    0
  );

  const filteredBatches = data.inventoryBatches.filter((b) => {
    const prod = data.products.find((p) => p.id === b.productId);
    const matchesSearch =
      b.batchCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (prod?.name.toLowerCase().includes(searchTerm.toLowerCase()) ?? false);
    const matchesProduct =
      selectedProductFilter === 'ALL' || b.productId === selectedProductFilter;
    return matchesSearch && matchesProduct;
  });

  const handleOpenPurchaseReturn = (batch: InventoryBatch) => {
    setReturnTargetBatch(batch);
    setReturnQty(1);
    setReturnDate(new Date().toISOString().split('T')[0]);
    setReturnRefundTarget(batch.paymentSource === 'CREDIT' ? 'PAYABLE' : batch.paymentSource === 'CASH' ? 'CASH' : 'BANK');
    setReturnReason('Cacat produksi / ketidaksesuaian spesifikasi PO');
    setReturnError(null);
  };

  const handlePreviewPurchaseReturn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!returnTargetBatch) return;
    setReturnError(null);
    try {
      const payload: Parameters<typeof erpService.recordPurchaseReturn>[0] = {
        batchId: returnTargetBatch.id,
        qty: returnQty,
        date: returnDate,
        refundTarget: returnRefundTarget,
        reason: returnReason,
      };
      const { preview } = erpService.previewPurchaseReturn(payload);
      setPendingReturnPayload(payload);
      setReturnConfirmPreview(preview);
    } catch (err) {
      setReturnError(err instanceof Error ? err.message : 'Gagal memvalidasi retur pembelian.');
    }
  };

  const handleConfirmPurchaseReturn = () => {
    if (!pendingReturnPayload) return;
    try {
      const res = erpService.recordPurchaseReturn(pendingReturnPayload);
      setReturnConfirmPreview(null);
      setPendingReturnPayload(null);
      setReturnTargetBatch(null);
      onRefreshData?.();
      showToast(
        language === 'id'
          ? `Retur pembelian ${res.record.refNo} berhasil dibukukan.`
          : `Purchase return ${res.record.refNo} posted.`,
        'success'
      );
    } catch (err) {
      setReturnError(err instanceof Error ? err.message : 'Gagal memproses retur pembelian.');
      setReturnConfirmPreview(null);
    }
  };

  const unifiedLedgerRows = erpService.getUnifiedStockMutationLedger({
    productId: selectedProductFilter,
    startDate: ledgerStartDate || undefined,
    endDate: ledgerEndDate || undefined,
    moveType: ledgerMoveTypeFilter,
  }).filter((r) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      r.refNo.toLowerCase().includes(q) ||
      r.itemCode.toLowerCase().includes(q) ||
      r.productName.toLowerCase().includes(q) ||
      r.batchCode.toLowerCase().includes(q)
    );
  });

  const filteredMovements = data.inventoryMovements.filter((m) => {
    const prod = data.products.find((p) => p.id === m.productId);
    const matchesSearch =
      m.refNo.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (prod?.name.toLowerCase().includes(searchTerm.toLowerCase()) ?? false);
    const matchesProduct =
      selectedProductFilter === 'ALL' || m.productId === selectedProductFilter;
    return matchesSearch && matchesProduct;
  });

  return (
    <div className="space-y-6">
      {/* Title & Action Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-neutral-200 dark:border-neutral-800">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-black uppercase text-neutral-900 dark:text-white tracking-tight flex items-center gap-2">
            <Package className="w-5 h-5 text-[#ED1C24]" />
            <span>{t.inventory.title}</span>
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
            {language === 'id' ? 'Total Nilai Buku Persediaan:' : 'Total Book Value (FIFO):'}{' '}
            <span className="font-bold font-mono text-neutral-900 dark:text-neutral-100">
              {formatCurrency(totalInventoryValue)}
            </span>
          </p>
        </div>

        <button
          onClick={onOpenRestock}
          className="px-3.5 py-2 text-xs font-bold bg-[#ED1C24] hover:bg-[#C81018] text-white rounded-xl transition-colors inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
        >
          <PlusCircle className="w-4 h-4" />
          <span>{t.inventory.restockBtn}</span>
        </button>
      </div>

      {/* Sub Tabs navigation */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl transition-colors">
          <button
            onClick={() => setActiveSubTab('summary')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              activeSubTab === 'summary'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {t.inventory.tabProducts}
          </button>
          <button
            onClick={() => setActiveSubTab('batches')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              activeSubTab === 'batches'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {t.inventory.tabBatches} ({data.inventoryBatches.length})
          </button>
          <button
            onClick={() => setActiveSubTab('movements')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeSubTab === 'movements'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {t.inventory.tabMovements} ({data.inventoryMovements.length})
          </button>
          <button
            onClick={() => setActiveSubTab('unifiedLedger')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              activeSubTab === 'unifiedLedger'
                ? 'bg-white dark:bg-slate-700 text-[#ED1C24] dark:text-red-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <ClipboardList className="w-3.5 h-3.5" />
            <span>{language === 'id' ? 'Kartu Mutasi 11 Kolom' : '11-Col Stock Ledger'}</span>
          </button>
          <button
            onClick={() => setActiveSubTab('fifoCard')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              activeSubTab === 'fifoCard'
                ? 'bg-white dark:bg-slate-700 text-blue-700 dark:text-blue-300 shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Calculator className="w-3.5 h-3.5" />
            <span>{language === 'id' ? 'Kartu & Kalkulator FIFO' : 'FIFO Card & Calculator'}</span>
          </button>
          <button
            onClick={() => setActiveSubTab('payables')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              activeSubTab === 'payables'
                ? 'bg-white dark:bg-slate-700 text-emerald-700 dark:text-emerald-300 shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <CreditCard className="w-3.5 h-3.5" />
            <span>
              {language === 'id' ? 'Utang & Diskon Pembelian' : 'Payables & Purchase Disc.'} ({(data.payables || []).filter((p) => erpService.getPayableRemaining(p) > 0).length})
            </span>
            {!canPayables && <Lock className="w-3 h-3 text-slate-400" />}
          </button>
        </div>

        {/* Filters */}
        {activeSubTab !== 'fifoCard' && activeSubTab !== 'payables' && (
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              <input
                type="text"
                placeholder={t.inventory.searchProduct}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-blue-500 text-slate-900 dark:text-white w-48"
              />
            </div>

            <select
              value={selectedProductFilter}
              onChange={(e) => setSelectedProductFilter(e.target.value)}
              className="text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 focus:outline-blue-500 font-medium text-slate-700 dark:text-slate-200"
            >
              <option value="ALL">{language === 'id' ? 'Semua Produk' : 'All Products'}</option>
              {data.products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* VIEW 1: PRODUCT SUMMARY CARDS */}
      {activeSubTab === 'summary' && (
        productSummaries.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-8 border border-slate-200 dark:border-slate-800 text-center text-slate-500 dark:text-slate-400 space-y-2 transition-colors">
            <Package className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto" />
            <h4 className="font-bold text-slate-800 dark:text-slate-200 text-sm">
              {language === 'id' ? 'Belum Ada Produk Terdaftar' : 'No Products Registered'}
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              {language === 'id'
                ? 'Semua produk telah dihapus dari katalog. Silakan klik tombol di bawah untuk mendaftarkan barang baru ke toko.'
                : 'All products have been deleted from catalog. Click the button below to add new items.'}
            </p>
            <div className="pt-2">
              <button
                onClick={onOpenRestock}
                className="px-4 py-2 bg-[#ED1C24] hover:bg-[#C81018] text-white rounded-xl text-xs font-bold transition cursor-pointer"
              >
                + {t.inventory.addProductBtn}
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {productSummaries
              .filter(
                (p) =>
                  selectedProductFilter === 'ALL' ||
                  p.product.id === selectedProductFilter
              )
              .map(({ product, totalStock, totalBookValue, avgCost, isLow, activeBatchesCount }) => (
                <div
                  key={product.id}
                  className="bg-white dark:bg-neutral-900 rounded-2xl p-4 sm:p-5 border border-neutral-200 dark:border-neutral-800 shadow-xs flex flex-col justify-between hover:border-neutral-900 dark:hover:border-neutral-600 transition-colors"
                >
                  <div>
                    <div className="mb-3 aspect-[16/9] w-full rounded-xl overflow-hidden bg-[#F5F5F7] dark:bg-neutral-800 border border-neutral-200/80 dark:border-neutral-800">
                      <img
                        src={getProductImage(product.imageKey)}
                        alt={product.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-neutral-100 dark:bg-neutral-800 text-neutral-900 dark:text-neutral-200 font-bold border border-neutral-200 dark:border-neutral-700">
                          {product.itemCode || product.sku}
                        </span>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 font-semibold">
                          {product.valuationMethod === 'MOVING_AVERAGE'
                            ? 'Moving Avg'
                            : product.valuationMethod === 'SELECTIVE'
                            ? 'Selective'
                            : 'FIFO'}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`text-xs font-semibold flex items-center gap-1 ${
                            isLow ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'
                          }`}
                        >
                          {isLow ? (
                            <>
                              <AlertTriangle className="w-3.5 h-3.5" />
                              <span>{language === 'id' ? 'Stok Menipis' : 'Low Stock'}</span>
                            </>
                          ) : (
                            <>
                              <CheckCircle className="w-3.5 h-3.5" />
                              <span>{language === 'id' ? 'Stok Aman' : 'In Stock'}</span>
                            </>
                          )}
                        </span>
                        {canDeleteInventory && (
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(product.id, product.name)}
                            className="text-neutral-400 hover:text-rose-600 p-1 rounded-md hover:bg-rose-50 dark:hover:bg-rose-950/40 transition ml-1 cursor-pointer"
                            title={`${t.inventory.deleteProduct} "${product.name}"`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <h3 className="text-base font-bold text-neutral-900 dark:text-white mt-2">
                      {product.name}
                    </h3>
                    <div className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                      {language === 'id' ? 'Kategori' : 'Category'}: {product.category} &bull; {language === 'id' ? 'Batas Min.' : 'Min. Alert'}: {product.minStockAlert}{' '}
                      {product.unit}
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                      <div className="bg-slate-50 dark:bg-slate-800/80 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800">
                        <span className="text-[10px] text-slate-400 dark:text-slate-500 block font-medium">
                          {language === 'id' ? 'Sisa Stok Tersedia' : 'Available Stock'}
                        </span>
                        <span className="text-lg font-black text-slate-900 dark:text-white font-mono block mt-0.5">
                          {totalStock}{' '}
                          <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                            {product.unit}
                          </span>
                        </span>
                      </div>

                      <div className="bg-slate-50 dark:bg-slate-800/80 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800">
                        <span className="text-[10px] text-slate-400 dark:text-slate-500 block font-medium">
                          {language === 'id' ? 'Nilai Buku FIFO' : 'Book Value (FIFO)'}
                        </span>
                        <span className="text-xs font-bold text-blue-700 dark:text-blue-400 font-mono block mt-1">
                          {formatCurrency(totalBookValue)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>
                      {language === 'id' ? 'Rerata HPP:' : 'Avg Cost:'} <b className="font-mono text-slate-700 dark:text-slate-200">{formatCurrency(avgCost)}</b>
                    </span>
                    <span className="text-slate-600 dark:text-slate-400 font-medium">
                      {activeBatchesCount} {language === 'id' ? 'Lapisan Aktif' : 'Active Layers'}
                    </span>
                  </div>
                </div>
              ))}
          </div>
        )
      )}

      {/* VIEW 2: FIFO BATCH LAYERS TABLE */}
      {activeSubTab === 'batches' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden transition-colors">
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {t.inventory.tabBatches}
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {language === 'id'
                ? 'Penjualan selalu mengambil stok dari batch berurutan tanggal terlama lebih dulu.'
                : 'Sales always allocate from oldest batch layers first.'}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-700 text-[11px] uppercase tracking-wider">
                  <th className="py-2.5 px-4">{t.inventory.batchCode}</th>
                  <th className="py-2.5 px-4">{t.inventory.colProduct}</th>
                  <th className="py-2.5 px-4">{t.inventory.batchDate}</th>
                  <th className="py-2.5 px-4">{t.inventory.batchSupplier}</th>
                  <th className="py-2.5 px-4 text-right">{t.inventory.batchQtyIn}</th>
                  <th className="py-2.5 px-4 text-right">{t.inventory.batchQtyRemaining}</th>
                  <th className="py-2.5 px-4 text-right">{t.inventory.batchUnitCost}</th>
                  <th className="py-2.5 px-4 text-right">{t.inventory.batchTotalValue}</th>
                  <th className="py-2.5 px-4 text-center">{t.inventory.batchStatus}</th>
                  <th className="py-2.5 px-4 text-center">{t.inventory.colAction}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                {filteredBatches.map((batch) => {
                  const prod = data.products.find((p) => p.id === batch.productId);
                  const isDepleted = batch.qtyRemaining === 0;
                  const layerValue = batch.qtyRemaining * batch.unitCost;

                  return (
                    <tr
                      key={batch.id}
                      className={`hover:bg-slate-50/80 dark:hover:bg-slate-800/60 transition-colors ${
                        isDepleted ? 'bg-slate-50/50 dark:bg-slate-800/40 opacity-60' : ''
                      }`}
                    >
                      <td className="py-3 px-4 font-mono font-bold text-slate-900 dark:text-white">
                        {batch.batchCode}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-800 dark:text-slate-200">
                        {prod?.name}
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-400">
                        {formatDate(batch.date)}
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-400">
                        {batch.supplier || '-'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-slate-600 dark:text-slate-400">
                        {batch.qtyIn} {prod?.unit}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-blue-700 dark:text-blue-400">
                        {batch.qtyRemaining} {prod?.unit}
                      </td>
                      <td className="py-3 px-4 text-right font-mono">
                        {formatCurrency(batch.unitCost)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold text-slate-900 dark:text-white">
                        {formatCurrency(layerValue)}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`text-[11px] px-2 py-0.5 rounded-full font-semibold border ${
                            isDepleted
                              ? 'bg-slate-100 dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700'
                              : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                          }`}
                        >
                          {isDepleted ? (language === 'id' ? 'Habis (0)' : 'Depleted (0)') : (language === 'id' ? 'Aktif' : 'Active')}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <div className="inline-flex items-center gap-1">
                          {!isDepleted && (
                            <button
                              type="button"
                              onClick={() => handleOpenPurchaseReturn(batch)}
                              className="px-2 py-1 text-[11px] font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 rounded-md hover:bg-amber-100 inline-flex items-center gap-1 cursor-pointer"
                              title={language === 'id' ? 'Retur Pembelian ke Supplier' : 'Purchase Return'}
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>Retur</span>
                            </button>
                          )}
                          {canDeleteInventory ? (
                            <button
                              type="button"
                              onClick={() =>
                                handleDeleteBatch(
                                  batch.id,
                                  batch.batchCode,
                                  prod?.name || 'Produk'
                                )
                              }
                              className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-md transition cursor-pointer"
                              title={`${t.inventory.deleteBatch} ${batch.batchCode}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          ) : (
                            isDepleted && <span className="text-[11px] text-slate-400 dark:text-slate-500">·</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {(data.purchaseReturns || []).length > 0 && (
            <div className="border-t border-slate-200 dark:border-slate-800 p-4 bg-slate-50/70 dark:bg-slate-800/30 space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                {language === 'id' ? 'Riwayat Retur Pembelian ke Supplier' : 'Purchase Return History'} ({(data.purchaseReturns || []).length})
              </h4>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="text-[11px] text-slate-500 border-b border-slate-200 dark:border-slate-700">
                      <th className="py-1.5 pr-3">Tanggal</th>
                      <th className="py-1.5 pr-3">No. Retur</th>
                      <th className="py-1.5 pr-3">Batch</th>
                      <th className="py-1.5 pr-3">Item &amp; Supplier</th>
                      <th className="py-1.5 pr-3 text-right">Qty</th>
                      <th className="py-1.5 pr-3 text-right">Nilai Retur</th>
                      <th className="py-1.5">Alasan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800">
                    {(data.purchaseReturns || []).map((pr) => (
                      <tr key={pr.id}>
                        <td className="py-2 pr-3 whitespace-nowrap">{formatDate(pr.date)}</td>
                        <td className="py-2 pr-3 font-mono font-bold text-amber-700 dark:text-amber-400">{pr.refNo}</td>
                        <td className="py-2 pr-3 font-mono">{pr.batchCode}</td>
                        <td className="py-2 pr-3">
                          <span className="font-semibold text-slate-900 dark:text-white">{pr.productName}</span>
                          {' · '}
                          <span className="text-slate-500">{pr.supplierName}</span>
                        </td>
                        <td className="py-2 pr-3 text-right font-mono font-bold">-{pr.qty}</td>
                        <td className="py-2 pr-3 text-right font-mono font-bold text-slate-900 dark:text-white">
                          {formatCurrency(pr.totalReturnCost)}
                        </td>
                        <td className="py-2 text-slate-500 dark:text-slate-400">{pr.reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* VIEW 3: INVENTORY MOVEMENTS AUDIT LOG */}
      {activeSubTab === 'movements' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden transition-colors">
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {t.inventory.tabMovements}
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {language === 'id'
                ? 'Semua pergerakan barang terdokumentasi lengkap dengan harga pokoknya.'
                : 'All stock movement inflows and outflows recorded with cost layers.'}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-700 text-[11px] uppercase tracking-wider">
                  <th className="py-2.5 px-4">{t.inventory.movementDate}</th>
                  <th className="py-2.5 px-4">{t.inventory.movementType}</th>
                  <th className="py-2.5 px-4">{t.inventory.colProduct}</th>
                  <th className="py-2.5 px-4">{t.inventory.movementRef}</th>
                  <th className="py-2.5 px-4">{language === 'id' ? 'Batch Terkait' : 'Linked Batch'}</th>
                  <th className="py-2.5 px-4 text-right">{t.inventory.movementQty}</th>
                  <th className="py-2.5 px-4 text-right">{t.inventory.movementCost}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                {[...filteredMovements].reverse().map((mov) => {
                  const prod = data.products.find((p) => p.id === mov.productId);
                  const isOut = mov.type === 'OUT_SALE' || mov.type === 'OUT_RETURN_PURCHASE';
                  const badgeLabel =
                    mov.type === 'IN_PURCHASE'
                      ? t.inventory.movementIn
                      : mov.type === 'OUT_SALE'
                      ? t.inventory.movementOut
                      : mov.type === 'IN_RETURN_SALE'
                      ? language === 'id'
                        ? 'Masuk · Retur Jual'
                        : 'In · Sales Return'
                      : language === 'id'
                      ? 'Keluar · Retur Beli'
                      : 'Out · Purchase Return';

                  return (
                    <tr key={mov.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/60 transition-colors">
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-400">
                        {formatDate(mov.date)}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-md font-semibold border ${
                            mov.type === 'OUT_SALE'
                              ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                              : mov.type === 'OUT_RETURN_PURCHASE'
                              ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                              : mov.type === 'IN_RETURN_SALE'
                              ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                              : 'bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 border-blue-200 dark:border-blue-800'
                          }`}
                        >
                          {isOut ? (
                            <ArrowUpRight className="w-3 h-3 shrink-0" />
                          ) : (
                            <ArrowDownLeft className="w-3 h-3 shrink-0" />
                          )}
                          <span>{badgeLabel}</span>
                        </span>
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-900 dark:text-white">
                        {prod?.name}
                      </td>
                      <td className="py-3 px-4 font-mono font-semibold text-blue-600 dark:text-blue-400">
                        {mov.refNo}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-500 dark:text-slate-400">
                        {mov.batchCode || mov.batchId}
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-mono font-bold ${
                          isOut ? 'text-amber-700 dark:text-amber-400' : 'text-blue-700 dark:text-blue-400'
                        }`}
                      >
                        {isOut ? '-' : '+'}
                        {mov.qty} {prod?.unit}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold text-slate-900 dark:text-white">
                        {formatCurrency(mov.totalCost)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW 3B: UNIFIED 11-COLUMN STOCK MUTATION LEDGER */}
      {activeSubTab === 'unifiedLedger' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden transition-colors">
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {language === 'id'
                  ? 'Tabel Mutasi Kartu Stok Terpadu (11 Kolom — Barang Masuk, Keluar & Retur)'
                  : 'Unified 11-Column Stock Mutation Ledger'}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {language === 'id'
                  ? 'Menampilkan saldo kuantitas dan nilai persediaan berjalan setiap event pembelian, penjualan, dan retur secara kronologis.'
                  : 'Chronological stock layers with running quantity and inventory valuation per transaction.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <select
                value={ledgerMoveTypeFilter}
                onChange={(e) => setLedgerMoveTypeFilter(e.target.value)}
                className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200"
              >
                <option value="ALL">Semua Mutasi ({unifiedLedgerRows.length})</option>
                <option value="IN_PURCHASE">Pembelian Masuk (IN)</option>
                <option value="OUT_SALE">Penjualan Keluar (OUT)</option>
                <option value="IN_RETURN_SALE">Retur Penjualan (+)</option>
                <option value="OUT_RETURN_PURCHASE">Retur Pembelian (-)</option>
              </select>
              <input
                type="date"
                value={ledgerStartDate}
                onChange={(e) => setLedgerStartDate(e.target.value)}
                className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1.5 text-xs"
                title="Dari Tanggal"
              />
              <input
                type="date"
                value={ledgerEndDate}
                onChange={(e) => setLedgerEndDate(e.target.value)}
                className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1.5 text-xs"
                title="Sampai Tanggal"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse min-w-[1100px]">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-700 text-[11px] uppercase tracking-wider">
                  <th className="py-2.5 px-3 whitespace-nowrap">Tanggal</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">No. Bukti</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">Kode Item</th>
                  <th className="py-2.5 px-3">Nama Item</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">Batch/Layer Masuk</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap text-blue-700 dark:text-blue-400">Qty Masuk</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap text-blue-700 dark:text-blue-400">Harga Beli Masuk</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap text-amber-700 dark:text-amber-400">Qty Keluar</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap text-amber-700 dark:text-amber-400">HPP Keluar</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap text-emerald-700 dark:text-emerald-400">Saldo Qty</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap text-emerald-700 dark:text-emerald-400">Nilai Sisa Persediaan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                {unifiedLedgerRows.map((row) => (
                  <tr
                    key={row.id}
                    className={`hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors ${
                      row.mutationType === 'OUT_RETURN_PURCHASE'
                        ? 'bg-rose-50/30 dark:bg-rose-950/15'
                        : row.mutationType === 'IN_RETURN_SALE'
                        ? 'bg-emerald-50/30 dark:bg-emerald-950/15'
                        : ''
                    }`}
                  >
                    <td className="py-2.5 px-3 whitespace-nowrap font-mono">{formatDate(row.date)}</td>
                    <td className="py-2.5 px-3 whitespace-nowrap font-mono font-bold text-slate-900 dark:text-white">
                      {row.refNo}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap font-mono">{row.itemCode}</td>
                    <td className="py-2.5 px-3">
                      <div className="font-medium text-slate-900 dark:text-white">{row.productName}</div>
                      <div className="text-[10px] text-slate-400">
                        {row.valuationMethod === 'MOVING_AVERAGE'
                          ? 'Moving Average'
                          : row.valuationMethod === 'SELECTIVE'
                          ? 'Selective'
                          : 'FIFO'}
                        {row.note ? ` · ${row.note}` : ''}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap font-mono text-slate-600 dark:text-slate-300">
                      {row.batchCode}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-blue-700 dark:text-blue-400">
                      {row.qtyIn > 0 ? `+${row.qtyIn}` : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {row.qtyIn > 0 ? formatCurrency(row.unitCostIn) : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-amber-700 dark:text-amber-400">
                      {row.qtyOut > 0 ? `-${row.qtyOut}` : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold">
                      {row.qtyOut > 0 ? formatCurrency(row.cogsOut) : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-400">
                      {row.balanceQty}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                      {formatCurrency(row.balanceValue)}
                    </td>
                  </tr>
                ))}
                {unifiedLedgerRows.length === 0 && (
                  <tr>
                    <td colSpan={11} className="py-8 text-center text-slate-400">
                      {language === 'id' ? 'Tidak ada mutasi stok yang sesuai filter.' : 'No matching stock mutations.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW 4: FIFO CARD & CALCULATOR */}
      {activeSubTab === 'fifoCard' && (
        <FifoCalculatorView
          data={data}
          selectedProductId={
            selectedProductFilter === 'ALL'
              ? data.products[0]?.id || ''
              : selectedProductFilter
          }
          onSelectProduct={(id) => setSelectedProductFilter(id)}
          onRefreshData={() => onRefreshData?.()}
        />
      )}

      {/* VIEW 5: VENDOR PAYABLES & PURCHASE DISCOUNTS */}
      {activeSubTab === 'payables' &&
        (canPayables ? (
          <PayablesAndPurchaseDiscountView
            data={data}
            onRefreshData={() => onRefreshData?.()}
            onOpenRestock={onOpenRestock}
          />
        ) : (
          <AccessRestrictedView
            featureTitle={
              language === 'id'
                ? 'Utang Pemasok & Pelunasan Diskon Pembelian Terkunci'
                : 'Vendor Payables & Purchase Discount Settlement Locked'
            }
            description={
              language === 'id'
                ? 'Pelunasan faktur utang pemasok, klaim diskon termin pembelian, dan pengelolaan utang/obligasi memerlukan izin Pemilik.'
                : 'Settling supplier payables and claiming purchase term discounts requires Owner authorization.'
            }
            toggleHint={
              language === 'id'
                ? 'Pemilik dapat membuka akses ini melalui Toggle "Pelunasan Utang Pemasok & Beban Bunga/Obligasi".'
                : 'Owner can enable "Payable Settlement & Bonds/Interest Expenses" in Permission Toggles.'
            }
            onGoOperational={() => setActiveSubTab('summary')}
          />
        ))}

      {/* Toast Alert Feedback */}
      {toastMessage && (
        <div
          className={`fixed bottom-5 right-5 z-60 px-4 py-3 rounded-xl shadow-lg border flex items-center gap-2.5 text-xs font-semibold animate-in fade-in slide-in-from-bottom-3 ${
            toastMessage.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-200 border-emerald-200 dark:border-emerald-800'
              : 'bg-rose-50 dark:bg-rose-950/80 text-rose-800 dark:text-rose-200 border-rose-200 dark:border-rose-800'
          }`}
        >
          {toastMessage.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
          )}
          <span>{toastMessage.text}</span>
          <button
            onClick={() => setToastMessage(null)}
            className="ml-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5 rounded cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* In-app Confirmation Dialog for Deleting Product */}
      <ConfirmDialog
        isOpen={!!deleteTargetProduct}
        title={t.inventory.deleteProductTitle}
        message={
          language === 'id'
            ? `Apakah Anda yakin ingin menghapus produk "${deleteTargetProduct?.name || ''}" dari katalog toko?\n\nSemua lapisan batch persediaan terkait produk ini akan dibersihkan, dan sisa nilai buku (jika ada) akan dibukukan secara otomatis ke jurnal agar neraca SAK EMKM tetap seimbang sempurna.`
            : `Are you sure you want to delete product "${deleteTargetProduct?.name || ''}" from the store catalog?\n\nAll linked inventory batch layers will be removed, and any remaining book value will be adjusted to general ledger.`
        }
        confirmLabel={t.inventory.confirmDeleteBtn}
        cancelLabel={t.inventory.cancelBtn}
        variant="danger"
        onConfirm={handleConfirmDeleteProduct}
        onCancel={() => setDeleteTargetProduct(null)}
      />

      {/* Purchase Return Modal */}
      {returnTargetBatch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-5 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <RotateCcw className="w-4 h-4 text-amber-600" />
                  <span>{language === 'id' ? 'Retur Pembelian ke Supplier' : 'Purchase Return to Vendor'}</span>
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Batch {returnTargetBatch.batchCode} · Sisa {returnTargetBatch.qtyRemaining} unit @ {formatCurrency(Math.round(returnTargetBatch.unitCost))}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReturnTargetBatch(null)}
                className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {returnError && (
              <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-200 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{returnError}</span>
              </div>
            )}

            <form onSubmit={handlePreviewPurchaseReturn} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Tanggal Retur</label>
                  <input
                    type="date"
                    value={returnDate}
                    onChange={(e) => setReturnDate(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">
                    Qty Diretur (Maks {returnTargetBatch.qtyRemaining})
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={returnTargetBatch.qtyRemaining}
                    value={returnQty}
                    onChange={(e) => setReturnQty(Math.max(1, parseInt(e.target.value, 10) || 1))}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">Kompensasi Retur</label>
                <select
                  value={returnRefundTarget}
                  onChange={(e) => setReturnRefundTarget(e.target.value as typeof returnRefundTarget)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                >
                  <option value="PAYABLE">Potong Utang Usaha Pemasok (2-1001)</option>
                  <option value="BANK">Refund Transfer Bank BCA (1-1002)</option>
                  <option value="CASH">Refund Kas Tunai (1-1001)</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold mb-1">Alasan Retur *</label>
                <input
                  type="text"
                  required
                  value={returnReason}
                  onChange={(e) => setReturnReason(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                />
              </div>

              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 flex items-center justify-between font-semibold">
                <span>Nilai Pengurangan Persediaan (1-1004):</span>
                <span className="font-mono text-amber-700 dark:text-amber-400">
                  {formatCurrency(Math.round(returnQty * returnTargetBatch.unitCost))}
                </span>
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setReturnTargetBatch(null)}
                  className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold cursor-pointer"
                >
                  Tinjau &amp; Proses Retur
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <TransactionConfirmationModal
        isOpen={!!returnConfirmPreview}
        preview={returnConfirmPreview}
        onCancel={() => {
          setReturnConfirmPreview(null);
          setPendingReturnPayload(null);
        }}
        onConfirm={handleConfirmPurchaseReturn}
        confirmLabel={language === 'id' ? 'Konfirmasi Retur Pembelian' : 'Confirm Purchase Return'}
      />

      {/* In-app Confirmation Dialog for Deleting Batch */}
      <ConfirmDialog
        isOpen={!!deleteTargetBatch}
        title={t.inventory.deleteBatchTitle}
        message={
          language === 'id'
            ? `Apakah Anda yakin ingin menghapus lapisan batch "${deleteTargetBatch?.batchCode || ''}" (${deleteTargetBatch?.productName || ''}) dari persediaan?\n\nSisa kuantitas pada batch ini akan dikeluarkan dari persediaan aktif dan dicatat dalam audit mutasi.`
            : `Are you sure you want to delete batch layer "${deleteTargetBatch?.batchCode || ''}" (${deleteTargetBatch?.productName || ''})?\n\nThe remaining quantity will be written off from active inventory.`
        }
        confirmLabel={t.inventory.confirmDeleteBtn}
        cancelLabel={t.inventory.cancelBtn}
        variant="danger"
        onConfirm={handleConfirmDeleteBatch}
        onCancel={() => setDeleteTargetBatch(null)}
      />
    </div>
  );
};
