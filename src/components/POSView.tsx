import React, { useState, useMemo, useEffect } from 'react';
import {
  ShoppingCart,
  Trash2,
  Plus,
  AlertTriangle,
  Layers,
  ArrowRight,
  Box,
  Check,
  Droplets,
  Percent,
  BookOpen,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Receipt,
  X,
  CheckCircle2,
  ShieldAlert,
} from 'lucide-react';
import {
  ERPData,
  SalesOrder,
  JournalEntry,
  FIFOAllocationResult,
  DiscountInputMode,
  JournalConfirmationPreview,
} from '../types/erp';
import { erpService, formatDate } from '../services/erpStore';
import { useApp } from '../context/AppContext';
import type { QueuedPOSItem } from '../App';
import { TransactionConfirmationModal } from './TransactionConfirmationModal';
import { getProductImage } from '../assets/catalogImages';

interface POSViewProps {
  data: ERPData;
  onCheckoutSuccess: (order: SalesOrder, journal: JournalEntry) => void;
  onRefreshData: () => void;
  queuedItem?: QueuedPOSItem | null;
  onClearQueuedItem?: () => void;
}

interface CartItem {
  productId: string;
  itemKind: 'PRODUCT' | 'SERVICE';
  qty: number;
  unitPrice: number;
  preferredBatchId?: string;
}

export const POSView: React.FC<POSViewProps> = ({
  data,
  onCheckoutSuccess,
  onRefreshData,
  queuedItem,
  onClearQueuedItem,
}) => {
  const { t, formatCurrency, language } = useApp();

  const [customerId, setCustomerId] = useState<string>(data.customers[0]?.id || 'C01');
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'BANK' | 'CREDIT'>('CASH');
  const [txDate, setTxDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [catalogMode, setCatalogMode] = useState<'PRODUCTS' | 'SERVICES'>('PRODUCTS');

  const servicesList = useMemo(() => data.services || [], [data.services]);

  const [cartItems, setCartItems] = useState<CartItem[]>(() => {
    if (data.products.length > 0) {
      return [
        {
          productId: data.products[0].id,
          itemKind: 'PRODUCT',
          qty: 1,
          unitPrice: data.products[0].defaultPrice,
        },
      ];
    }
    return [];
  });

  // Consume item queued from Storefront Catalog
  useEffect(() => {
    if (!queuedItem) return;

    if (queuedItem.kind === 'PRODUCT') {
      const product = data.products.find((p) => p.id === queuedItem.id);
      if (product) {
        setCatalogMode('PRODUCTS');
        setCartItems((prev) => {
          const existingIdx = prev.findIndex(
            (i) => i.productId === queuedItem.id && i.itemKind === 'PRODUCT'
          );
          if (existingIdx >= 0) {
            const next = [...prev];
            next[existingIdx] = { ...next[existingIdx], qty: next[existingIdx].qty + 1 };
            return next;
          }
          return [
            ...prev,
            { productId: product.id, itemKind: 'PRODUCT', qty: 1, unitPrice: product.defaultPrice },
          ];
        });
      }
    } else {
      const srv = servicesList.find((s) => s.id === queuedItem.id);
      if (srv) {
        setCatalogMode('SERVICES');
        setCartItems((prev) => {
          const existingIdx = prev.findIndex(
            (i) => i.productId === queuedItem.id && i.itemKind === 'SERVICE'
          );
          if (existingIdx >= 0) {
            const next = [...prev];
            next[existingIdx] = { ...next[existingIdx], qty: next[existingIdx].qty + 1 };
            return next;
          }
          return [
            ...prev,
            { productId: srv.id, itemKind: 'SERVICE', qty: 1, unitPrice: srv.price },
          ];
        });
      }
    }

    onClearQueuedItem?.();
  }, [queuedItem, data.products, servicesList, onClearQueuedItem]);

  // Clean up deleted products from cart
  useEffect(() => {
    setCartItems((prev) =>
      prev.filter(
        (item) =>
          item.itemKind === 'SERVICE' || data.products.some((p) => p.id === item.productId)
      )
    );
  }, [data.products]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showGuide, setShowGuide] = useState<boolean>(false);

  // Trade Discount (Diskon Dagang Langsung) & Credit Terms
  const [tradeDiscountMode, setTradeDiscountMode] = useState<'NONE' | DiscountInputMode>('NONE');
  const [tradeDiscountValue, setTradeDiscountValue] = useState<string>('0');
  const [tradeDiscountNote, setTradeDiscountNote] = useState<string>('');
  const [creditHasDiscountClause, setCreditHasDiscountClause] = useState<boolean>(false);
  const [creditDiscountPct, setCreditDiscountPct] = useState<string>('2');
  const [creditDiscountDays, setCreditDiscountDays] = useState<string>('10');
  const [creditNetDays, setCreditNetDays] = useState<string>('30');

  // Confirmation Modal State (Checkout)
  const [confirmPreview, setConfirmPreview] = useState<JournalConfirmationPreview | null>(null);
  const [pendingCheckoutPayload, setPendingCheckoutPayload] = useState<
    Parameters<typeof erpService.executeCheckout>[0] | null
  >(null);

  // Sales History & Sales Return State
  const [salesHistorySearch, setSalesHistorySearch] = useState('');
  const [salesReturnTarget, setSalesReturnTarget] = useState<{
    order: SalesOrder;
    item: SalesOrder['items'][number];
    returnableQty: number;
  } | null>(null);
  const [salesReturnQty, setSalesReturnQty] = useState<number>(1);
  const [salesReturnDate, setSalesReturnDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [salesReturnRefundMethod, setSalesReturnRefundMethod] = useState<
    'RECEIVABLE' | 'CASH' | 'BANK'
  >('CASH');
  const [salesReturnReason, setSalesReturnReason] = useState<string>(
    'Barang tidak sesuai ukuran / cacat produksi'
  );
  const [salesReturnError, setSalesReturnError] = useState<string | null>(null);
  const [salesReturnSuccessMsg, setSalesReturnSuccessMsg] = useState<string | null>(null);
  const [salesReturnConfirmPreview, setSalesReturnConfirmPreview] =
    useState<JournalConfirmationPreview | null>(null);
  const [pendingSalesReturnPayload, setPendingSalesReturnPayload] = useState<{
    invoiceNo: string;
    productId: string;
    qty: number;
    date: string;
    refundMethod: 'RECEIVABLE' | 'CASH' | 'BANK';
    reason: string;
  } | null>(null);

  const selectedCustomer = useMemo(
    () => data.customers.find((c) => c.id === customerId),
    [data.customers, customerId]
  );

  const openReceivablesForCustomer = useMemo(
    () =>
      (data.receivables || [])
        .filter((r) => r.customerId === customerId)
        .reduce((sum, r) => sum + erpService.getReceivableRemaining(r), 0),
    [data.receivables, customerId]
  );

  const productStockMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const p of data.products) {
      const activeBatches = data.inventoryBatches.filter(
        (b) => b.productId === p.id && b.qtyRemaining > 0
      );
      map[p.id] = activeBatches.reduce((sum, b) => sum + b.qtyRemaining, 0);
    }
    return map;
  }, [data.inventoryBatches, data.products]);

  const fifoInspection = useMemo(() => {
    let totalSale = 0;
    let totalCOGS = 0;
    let hasInsufficientStock = false;
    let errorDetail = '';

    const itemAudits = cartItems.map((item) => {
      const subtotal = item.qty * item.unitPrice;
      totalSale += subtotal;

      if (item.itemKind === 'SERVICE') {
        const service = servicesList.find((s) => s.id === item.productId);
        const serviceAllocation: FIFOAllocationResult = {
          success: true,
          allocations: [],
          totalCOGS: 0,
          averageUnitCost: 0,
        };
        return {
          product: undefined,
          service,
          item,
          subtotal,
          allocation: serviceAllocation,
        };
      }

      const product = data.products.find((p) => p.id === item.productId);
      const allocation = erpService.allocateFIFOLayers(
        item.productId,
        item.qty,
        false,
        { preferredBatchId: item.preferredBatchId }
      );

      if (!allocation.success) {
        hasInsufficientStock = true;
        errorDetail = `${product?.name || 'Item'}: ${allocation.error}`;
      } else {
        totalCOGS += allocation.totalCOGS;
      }

      return {
        product,
        service: undefined,
        item,
        subtotal,
        allocation,
      };
    });

    const tradeDiscountAmount = erpService.computeDiscountRupiah(
      totalSale,
      tradeDiscountMode,
      Number(tradeDiscountValue) || 0
    );
    const isDiscountExceeded = totalSale > 0 && tradeDiscountAmount >= totalSale;
    const netSale = Math.max(0, totalSale - tradeDiscountAmount);
    const grossProfit = netSale - totalCOGS;
    const marginPct = netSale > 0 ? (grossProfit / netSale) * 100 : 0;

    return {
      itemAudits,
      totalSale,
      tradeDiscountAmount,
      isDiscountExceeded,
      netSale,
      totalCOGS,
      grossProfit,
      marginPct,
      hasInsufficientStock,
      errorDetail,
    };
  }, [cartItems, data.inventoryBatches, data.products, servicesList, tradeDiscountMode, tradeDiscountValue]);

  const handleAddProduct = (productId: string) => {
    const product = data.products.find((p) => p.id === productId);
    if (!product) return;

    setCartItems((prev) => {
      const existingIdx = prev.findIndex(
        (i) => i.productId === productId && i.itemKind === 'PRODUCT'
      );
      if (existingIdx >= 0) {
        const next = [...prev];
        next[existingIdx] = { ...next[existingIdx], qty: next[existingIdx].qty + 1 };
        return next;
      }
      return [
        ...prev,
        { productId, itemKind: 'PRODUCT', qty: 1, unitPrice: product.defaultPrice },
      ];
    });
  };

  const handleAddService = (serviceId: string) => {
    const srv = servicesList.find((s) => s.id === serviceId);
    if (!srv) return;

    setCartItems((prev) => {
      const existingIdx = prev.findIndex(
        (i) => i.productId === serviceId && i.itemKind === 'SERVICE'
      );
      if (existingIdx >= 0) {
        const next = [...prev];
        next[existingIdx] = { ...next[existingIdx], qty: next[existingIdx].qty + 1 };
        return next;
      }
      return [
        ...prev,
        { productId: serviceId, itemKind: 'SERVICE', qty: 1, unitPrice: srv.price },
      ];
    });
  };

  const handleUpdateQty = (index: number, qty: number) => {
    setCartItems((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], qty: Math.max(1, qty) };
      return next;
    });
  };

  const handleUpdatePrice = (index: number, price: number) => {
    setCartItems((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], unitPrice: Math.max(0, price) };
      return next;
    });
  };

  const handleRemoveItem = (index: number) => {
    setCartItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleClearCart = () => {
    setCartItems([]);
  };

  const handleCheckout = () => {
    setErrorMessage(null);
    if (cartItems.length === 0) {
      setErrorMessage(
        language === 'id'
          ? 'Keranjang transaksi kosong! Silakan pilih minimal 1 produk atau layanan jasa.'
          : 'Order cart is empty! Please select at least 1 product or service.'
      );
      return;
    }
    if (fifoInspection.hasInsufficientStock) {
      setErrorMessage(fifoInspection.errorDetail);
      return;
    }
    if (fifoInspection.isDiscountExceeded) {
      setErrorMessage(
        language === 'id'
          ? 'Nominal diskon penjualan harus lebih kecil dari total penjualan bruto.'
          : 'Trade discount must be lower than gross sale total.'
      );
      return;
    }

    try {
      const itemsToPost = cartItems.map((i) => ({
        productId: i.productId,
        itemKind: i.itemKind,
        qty: i.qty,
        unitPrice: i.unitPrice,
        preferredBatchId: i.preferredBatchId,
      }));

      const payload: Parameters<typeof erpService.executeCheckout>[0] = {
        customerId,
        paymentMethod,
        date: txDate,
        items: itemsToPost,
        tradeDiscountMode,
        tradeDiscountValue: Number(tradeDiscountValue) || 0,
        tradeDiscountNote: tradeDiscountNote.trim() || undefined,
        creditHasDiscountClause: paymentMethod === 'CREDIT' ? creditHasDiscountClause : false,
        creditDiscountPct: Number(creditDiscountPct) || 0,
        creditDiscountDays: Number(creditDiscountDays) || 0,
        creditNetDays: Number(creditNetDays) || 30,
      };

      const { preview } = erpService.previewCheckout(payload);
      setPendingCheckoutPayload(payload);
      setConfirmPreview(preview);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : undefined;
      setErrorMessage(msg || (language === 'id' ? 'Gagal memvalidasi transaksi.' : 'Failed to validate transaction.'));
    }
  };

  const handleConfirmCheckout = () => {
    if (!pendingCheckoutPayload) return;
    try {
      setIsSubmitting(true);
      const result = erpService.executeCheckout(pendingCheckoutPayload);
      setConfirmPreview(null);
      setPendingCheckoutPayload(null);
      setTradeDiscountMode('NONE');
      setTradeDiscountValue('0');
      setTradeDiscountNote('');
      onRefreshData();
      onCheckoutSuccess(result.order, result.journalEntry);
      setCartItems([]);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : undefined;
      setErrorMessage(msg || (language === 'id' ? 'Gagal memproses transaksi.' : 'Failed to process transaction.'));
      setConfirmPreview(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  const openSalesReturnModal = (order: SalesOrder, item: SalesOrder['items'][number]) => {
    const returnableQty = item.qty - (item.returnedQty || 0);
    if (returnableQty <= 0) return;
    setSalesReturnTarget({ order, item, returnableQty });
    setSalesReturnQty(1);
    setSalesReturnDate(txDate || new Date().toISOString().split('T')[0]);
    setSalesReturnRefundMethod(order.paymentMethod === 'CREDIT' ? 'RECEIVABLE' : order.paymentMethod);
    setSalesReturnReason('Barang dikembalikan pelanggan / tukar ukuran');
    setSalesReturnError(null);
  };

  const handlePrepareSalesReturn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!salesReturnTarget) return;
    setSalesReturnError(null);
    try {
      const payload = {
        invoiceNo: salesReturnTarget.order.invoiceNo,
        productId: salesReturnTarget.item.productId,
        qty: Number(salesReturnQty) || 0,
        date: salesReturnDate,
        refundMethod: salesReturnRefundMethod,
        reason: salesReturnReason.trim(),
      };
      const { preview } = erpService.previewSalesReturn(payload);
      setPendingSalesReturnPayload(payload);
      setSalesReturnConfirmPreview(preview);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : undefined;
      setSalesReturnError(msg || 'Gagal memvalidasi retur penjualan.');
    }
  };

  const handleConfirmSalesReturn = () => {
    if (!pendingSalesReturnPayload) return;
    try {
      const res = erpService.recordSalesReturn(pendingSalesReturnPayload);
      setSalesReturnConfirmPreview(null);
      setPendingSalesReturnPayload(null);
      setSalesReturnTarget(null);
      setSalesReturnSuccessMsg(
        language === 'id'
          ? `Retur Penjualan ${res.record.refNo} (${res.record.qty} unit ${res.record.productName}) berhasil dicatat. Stok dikembalikan ke batch ${res.record.restoredBatchCode} & Jurnal ${res.journalEntry.refNo} diposting.`
          : `Sales Return ${res.record.refNo} posted & stock restored to batch ${res.record.restoredBatchCode}.`
      );
      onRefreshData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : undefined;
      setSalesReturnError(msg || 'Gagal memproses retur penjualan.');
      setSalesReturnConfirmPreview(null);
    }
  };

  const filteredSalesOrders = useMemo(() => {
    const q = salesHistorySearch.trim().toLowerCase();
    const list = [...(data.salesOrders || [])].sort(
      (a, b) => b.date.localeCompare(a.date) || b.invoiceNo.localeCompare(a.invoiceNo)
    );
    if (!q) return list;
    return list.filter(
      (o) =>
        o.invoiceNo.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.items.some((it) => it.productName.toLowerCase().includes(q))
    );
  }, [data.salesOrders, salesHistorySearch]);

  const filteredProducts = data.products.filter(
    (p) =>
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredServices = servicesList.filter(
    (s) =>
      s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.nameEn.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.code.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Page Title & Context */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-neutral-200 dark:border-neutral-800">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-black uppercase text-neutral-900 dark:text-white tracking-tight flex items-center gap-2">
            <ShoppingCart className="w-5 h-5 text-[#ED1C24]" />
            <span>{t.pos.title}</span>
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
            {t.pos.subtitle}
          </p>
        </div>

        <div className="text-xs text-neutral-700 dark:text-neutral-300 flex items-center gap-2 bg-[#F5F5F7] dark:bg-neutral-900 px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800">
          <Box className="w-3.5 h-3.5 text-[#ED1C24]" />
          <span>
            <b>{data.products.length}</b> {language === 'id' ? 'Produk' : 'Products'} &bull;{' '}
            <b>{servicesList.length}</b> {language === 'id' ? 'Jasa Cuci' : 'Services'}
          </span>
        </div>
      </div>

      {errorMessage && (
        <div className="p-3.5 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 rounded-xl text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Collapsible Quick Guide for POS Sales Discount */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden">
        <button
          type="button"
          onClick={() => setShowGuide((g) => !g)}
          className="w-full px-4 py-2.5 flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <BookOpen className="w-3.5 h-3.5 text-[#ED1C24]" />
            <span>
              {language === 'id'
                ? 'Panduan Singkat Diskon Penjualan POS & Termin Kredit'
                : 'Quick Guide: POS Trade Discounts & Credit Terms'}
            </span>
          </span>
          {showGuide ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
        </button>
        {showGuide && (
          <div className="px-4 pb-3.5 pt-1 text-[11px] text-slate-600 dark:text-slate-300 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <span className="font-bold text-slate-800 dark:text-slate-100 block">1. Diskon Dagang (% / Rp)</span>
              <span>Potongan promo/bundling langsung dicatat bruto di Pendapatan (4-1001/4-1002) dan didebit ke akun kontra 4-1003.</span>
            </div>
            <div>
              <span className="font-bold text-slate-800 dark:text-slate-100 block">2. Penjualan Kredit + Termin</span>
              <span>Pilih Piutang (1-1003) dan aktifkan termin (mis. 2/10, n/30) agar pelunasan di modul Piutang otomatis menghitung diskon termin.</span>
            </div>
            <div>
              <span className="font-bold text-slate-800 dark:text-slate-100 block">3. Konfirmasi Pra-Posting</span>
              <span>Klik Checkout untuk memeriksa rincian bruto, diskon, nilai bersih, HPP FIFO, dan keseimbangan Debit = Kredit sebelum diposting.</span>
            </div>
          </div>
        )}
      </div>

      {/* Grid Layout: Left POS Cart vs Right FIFO Live Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN (7 cols) */}
        <div className="lg:col-span-7 space-y-5">
          {/* Transaction Metadata & Trade Discount Card */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4 transition-colors">
            <h3 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
              {language === 'id' ? 'Informasi Faktur, Pembayaran & Diskon Dagang' : 'Invoice, Payment & Trade Discount'}
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  {t.pos.customerLabel}
                </label>
                <select
                  value={customerId}
                  onChange={(e) => setCustomerId(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 focus:outline-blue-500"
                >
                  {data.customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.type})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  {t.pos.paymentMethod}
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) =>
                    setPaymentMethod(e.target.value as 'CASH' | 'BANK' | 'CREDIT')
                  }
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 focus:outline-blue-500"
                >
                  <option value="CASH">{t.pos.cash} (1-1001)</option>
                  <option value="BANK">{t.pos.bank} (1-1002)</option>
                  <option value="CREDIT">{t.pos.credit} (1-1003)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  {language === 'id' ? 'Tanggal Transaksi' : 'Transaction Date'}
                </label>
                <input
                  type="date"
                  value={txDate}
                  onChange={(e) => setTxDate(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200 focus:outline-blue-500"
                />
              </div>
            </div>

            {selectedCustomer && (() => {
              const limit = selectedCustomer.creditLimit || 0;
              const remainingLimit = Math.max(0, limit - openReceivablesForCustomer);
              const isOverLimit =
                paymentMethod === 'CREDIT' &&
                limit > 0 &&
                openReceivablesForCustomer + fifoInspection.netSale > limit;
              return (
                <div
                  className={`px-3 py-2 rounded-xl border text-[11px] flex flex-wrap items-center justify-between gap-2 ${
                    isOverLimit
                      ? 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
                      : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    {selectedCustomer.code && (
                      <span className="font-mono font-bold text-slate-900 dark:text-white">
                        {selectedCustomer.code}
                      </span>
                    )}
                    <span className="font-semibold px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[10px]">
                      {selectedCustomer.customerTier || selectedCustomer.type}
                    </span>
                    <span>{selectedCustomer.phone}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums">
                    <span>
                      Limit Kredit: <b>{limit > 0 ? formatCurrency(limit) : 'Tunai (Rp 0)'}</b>
                    </span>
                    {limit > 0 && (
                      <>
                        <span>
                          Piutang Berjalan: <b>{formatCurrency(openReceivablesForCustomer)}</b>
                        </span>
                        <span className={isOverLimit ? 'text-rose-600 dark:text-rose-400 font-bold' : 'text-emerald-700 dark:text-emerald-400 font-bold'}>
                          Sisa Plafon: {formatCurrency(remainingLimit)}
                        </span>
                      </>
                    )}
                  </div>
                  {isOverLimit && (
                    <div className="w-full flex items-center gap-1.5 text-[11px] font-semibold text-rose-700 dark:text-rose-300 pt-1 border-t border-rose-200/70 dark:border-rose-800/60">
                      <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        Peringatan: Tagihan kredit ini ({formatCurrency(fifoInspection.netSale)}) melebihi sisa limit kredit pelanggan.
                      </span>
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Diskon Penjualan Dagang (Promo / Bundling / Qty) */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-[11px] font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                  <Percent className="w-3.5 h-3.5 text-[#ED1C24]" />
                  <span>{language === 'id' ? 'Diskon Penjualan Langsung (4-1003)' : 'Direct Trade Discount (4-1003)'}</span>
                </label>
                <div className="flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg text-[11px]">
                  <button
                    type="button"
                    onClick={() => setTradeDiscountMode('NONE')}
                    className={`px-2 py-1 rounded-md font-semibold cursor-pointer ${
                      tradeDiscountMode === 'NONE'
                        ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {language === 'id' ? 'Tanpa Diskon' : 'None'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setTradeDiscountMode('PERCENT')}
                    className={`px-2 py-1 rounded-md font-semibold cursor-pointer ${
                      tradeDiscountMode === 'PERCENT'
                        ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    Persen (%)
                  </button>
                  <button
                    type="button"
                    onClick={() => setTradeDiscountMode('AMOUNT')}
                    className={`px-2 py-1 rounded-md font-semibold cursor-pointer ${
                      tradeDiscountMode === 'AMOUNT'
                        ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    Nominal (Rp)
                  </button>
                </div>
              </div>

              {tradeDiscountMode !== 'NONE' && (
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                  <div className="sm:col-span-4">
                    <label className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                      {tradeDiscountMode === 'PERCENT'
                        ? (language === 'id' ? 'Persentase Diskon (%)' : 'Discount (%)')
                        : (language === 'id' ? 'Potongan Harga (Rp)' : 'Discount Amount (IDR)')}
                    </label>
                    <input
                      type="number"
                      min="0"
                      step={tradeDiscountMode === 'PERCENT' ? '0.5' : '1000'}
                      max={tradeDiscountMode === 'PERCENT' ? '99' : undefined}
                      value={tradeDiscountValue}
                      onChange={(e) => setTradeDiscountValue(e.target.value)}
                      className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono font-bold text-slate-900 dark:text-white focus:outline-blue-500"
                    />
                  </div>
                  <div className="sm:col-span-5">
                    <label className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                      {language === 'id' ? 'Catatan Promo / Bundling' : 'Promo / Bundling Note'}
                    </label>
                    <input
                      type="text"
                      placeholder={language === 'id' ? 'cth: Promo Bundling Sepatu + Cuci' : 'e.g., Bundle Promo'}
                      value={tradeDiscountNote}
                      onChange={(e) => setTradeDiscountNote(e.target.value)}
                      className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 dark:text-white focus:outline-blue-500"
                    />
                  </div>
                  <div className="sm:col-span-3 flex flex-col justify-end text-right">
                    <span className="text-[10px] text-slate-500 dark:text-slate-400">
                      {language === 'id' ? 'Potongan (4-1003)' : 'Discount'}
                    </span>
                    <span className="font-mono tabular-nums text-xs font-bold text-rose-600 dark:text-rose-400 py-1.5">
                      - {formatCurrency(fifoInspection.tradeDiscountAmount)}
                    </span>
                  </div>
                </div>
              )}

              {paymentMethod === 'CREDIT' && (
                <div className="p-3 rounded-xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/70 dark:border-amber-800/50 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-amber-900 dark:text-amber-300">
                      {language === 'id' ? 'Termin Piutang Pelanggan (1-1003)' : 'Customer Credit Terms (1-1003)'}
                    </span>
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={creditHasDiscountClause}
                        onChange={(e) => setCreditHasDiscountClause(e.target.checked)}
                        className="rounded border-slate-300"
                      />
                      <span>{language === 'id' ? 'Aktifkan Diskon Termin (mis. 2/10, n/30)' : 'Enable Term Discount'}</span>
                    </label>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {creditHasDiscountClause && (
                      <>
                        <div>
                          <label className="block text-[10px] text-slate-500 dark:text-slate-400 mb-0.5">Diskon (%)</label>
                          <input
                            type="number"
                            step="0.5"
                            min="0.5"
                            max="40"
                            value={creditDiscountPct}
                            onChange={(e) => setCreditDiscountPct(e.target.value)}
                            className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 text-xs font-mono text-slate-900 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-slate-500 dark:text-slate-400 mb-0.5">Batas Diskon (Hari)</label>
                          <input
                            type="number"
                            min="1"
                            value={creditDiscountDays}
                            onChange={(e) => setCreditDiscountDays(e.target.value)}
                            className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 text-xs font-mono text-slate-900 dark:text-white"
                          />
                        </div>
                      </>
                    )}
                    <div>
                      <label className="block text-[10px] text-slate-500 dark:text-slate-400 mb-0.5">Jatuh Tempo (n/Hari)</label>
                      <input
                        type="number"
                        min="1"
                        value={creditNetDays}
                        onChange={(e) => setCreditNetDays(e.target.value)}
                        className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 text-xs font-mono text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Quick Select: Products vs Shoe Care Services */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-3 transition-colors">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl w-fit">
                <button
                  type="button"
                  onClick={() => setCatalogMode('PRODUCTS')}
                  className={`px-3 py-1 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                    catalogMode === 'PRODUCTS'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {language === 'id' ? 'Sepatu & Printilan' : 'Footwear & Parts'} ({data.products.length})
                </button>
                <button
                  type="button"
                  onClick={() => setCatalogMode('SERVICES')}
                  className={`px-3 py-1 text-xs font-semibold rounded-lg transition-colors cursor-pointer inline-flex items-center gap-1 ${
                    catalogMode === 'SERVICES'
                      ? 'bg-white dark:bg-slate-700 text-amber-700 dark:text-amber-300 shadow-xs'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Droplets className="w-3 h-3" />
                  <span>{language === 'id' ? 'Jasa Cuci & Care' : 'Shoe Care Services'} ({servicesList.length})</span>
                </button>
              </div>

              <input
                type="text"
                placeholder={t.pos.searchPlaceholder}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="text-xs px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-blue-500 text-slate-900 dark:text-white sm:w-52"
              />
            </div>

            {catalogMode === 'PRODUCTS' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {filteredProducts.map((p) => {
                  const stock = productStockMap[p.id] || 0;
                  const isOutOfStock = stock <= 0;
                  const productPhoto = getProductImage(p.imageKey);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleAddProduct(p.id)}
                      disabled={isOutOfStock}
                      className={`p-2.5 text-left rounded-xl border text-xs transition-all flex items-center gap-3 ${
                        isOutOfStock
                          ? 'opacity-40 bg-neutral-50 dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800 cursor-not-allowed'
                          : 'bg-[#F5F5F7]/80 dark:bg-neutral-800/70 hover:bg-white dark:hover:bg-neutral-800 hover:border-neutral-950 dark:hover:border-red-500 border-neutral-200 dark:border-neutral-700 cursor-pointer'
                      }`}
                    >
                      <div className="w-14 h-11 rounded-lg bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 overflow-hidden shrink-0">
                        <img
                          src={productPhoto}
                          alt={p.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="font-bold text-neutral-900 dark:text-white truncate">
                          {p.name}
                        </div>
                        <div className="text-[10px] text-neutral-500 dark:text-neutral-400 mt-0.5 truncate">
                          {p.category} &bull; {p.sku}
                        </div>
                        <div className="flex items-center justify-between gap-2 mt-1 text-[11px] text-neutral-500 dark:text-neutral-400">
                          <span className="font-mono text-[#ED1C24] dark:text-red-400 font-bold">
                            {formatCurrency(p.defaultPrice)}
                          </span>
                          <span
                            className={`font-semibold ${
                              stock <= p.minStockAlert
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-emerald-600 dark:text-emerald-400'
                            }`}
                          >
                            {stock > 0 ? `${t.pos.stockAvailable}: ${stock}` : t.pos.stockEmpty}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {filteredServices.map((srv) => (
                  <button
                    key={srv.id}
                    type="button"
                    onClick={() => handleAddService(srv.id)}
                    className="px-3 py-2.5 text-left rounded-xl border text-xs bg-amber-50/40 dark:bg-amber-950/20 hover:bg-amber-50 dark:hover:bg-amber-950/40 border-amber-200/70 dark:border-amber-800/60 transition-all cursor-pointer"
                  >
                    <div className="font-bold text-slate-900 dark:text-white truncate">
                      {language === 'en' ? srv.nameEn : srv.name}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                      {language === 'en' ? srv.durationEstimateEn : srv.durationEstimate}
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-1.5 text-[11px]">
                      <span className="font-mono text-amber-700 dark:text-amber-400 font-bold">
                        {formatCurrency(srv.price)}
                      </span>
                      <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                        {language === 'id' ? 'Jasa Workshop' : 'Workshop Service'}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Cart Table */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden transition-colors">
            <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {t.pos.cartTitle}
              </h3>
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {cartItems.length} {language === 'id' ? 'item di keranjang' : 'items in cart'}
                </span>
                {cartItems.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearCart}
                    className="text-[11px] text-rose-600 dark:text-rose-400 hover:text-rose-800 font-semibold px-2 py-0.5 rounded bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 transition cursor-pointer"
                  >
                    {t.pos.clearCart}
                  </button>
                )}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 font-semibold border-b border-slate-200 dark:border-slate-700">
                    <th className="py-2.5 px-3">{language === 'id' ? 'Produk / Layanan Jasa' : 'Item / Service'}</th>
                    <th className="py-2.5 px-3 text-center w-20">{t.pos.qty}</th>
                    <th className="py-2.5 px-3 text-right w-32">{t.pos.unitPrice}</th>
                    <th className="py-2.5 px-3 text-right w-32">{t.pos.subtotal}</th>
                    <th className="py-2.5 px-2 text-center w-10">{language === 'id' ? 'Aksi' : 'Del'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {cartItems.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-400 dark:text-slate-500 bg-slate-50/40 dark:bg-slate-900">
                        <div className="flex flex-col items-center justify-center gap-1.5">
                          <ShoppingCart className="w-8 h-8 text-slate-300 dark:text-slate-600" />
                          <span className="font-semibold text-slate-600 dark:text-slate-300 text-xs">
                            {t.pos.cartEmpty}
                          </span>
                          <span className="text-[11px] text-slate-400 dark:text-slate-500">
                            {t.pos.cartEmptyDesc}
                          </span>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    cartItems.map((item, idx) => {
                      const isService = item.itemKind === 'SERVICE';
                      const prod = !isService ? data.products.find((p) => p.id === item.productId) : undefined;
                      const srv = isService ? servicesList.find((s) => s.id === item.productId) : undefined;
                      const subtotal = item.qty * item.unitPrice;

                      return (
                        <tr key={idx} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/50">
                          <td className="py-2.5 px-3">
                            {isService ? (
                              <div>
                                <div className="font-bold text-amber-700 dark:text-amber-400">
                                  {language === 'en' ? srv?.nameEn : srv?.name}
                                </div>
                                <div className="text-[10px] text-slate-400 mt-0.5">
                                  {srv?.code} &bull; {language === 'en' ? srv?.durationEstimateEn : srv?.durationEstimate}
                                </div>
                              </div>
                            ) : (
                              <>
                                <select
                                  value={item.productId}
                                  onChange={(e) => {
                                    const newProdId = e.target.value;
                                    const newProd = data.products.find(
                                      (p) => p.id === newProdId
                                    );
                                    setCartItems((prev) => {
                                      const next = [...prev];
                                      next[idx] = {
                                        ...next[idx],
                                        productId: newProdId,
                                        unitPrice: newProd?.defaultPrice || next[idx].unitPrice,
                                        preferredBatchId: undefined,
                                      };
                                      return next;
                                    });
                                  }}
                                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-1.5 text-xs font-medium text-slate-900 dark:text-white focus:outline-blue-500"
                                >
                                  {data.products.map((p) => (
                                    <option key={p.id} value={p.id}>
                                      {p.name} ({p.sku}) &bull; {language === 'id' ? 'Stok' : 'Stock'}: {productStockMap[p.id] || 0}
                                    </option>
                                  ))}
                                </select>
                                <div className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5 flex flex-wrap items-center gap-1.5">
                                  <span>{prod?.itemCode ? `${prod.itemCode} · ` : ''}{prod?.category} &bull; {prod?.unit}</span>
                                  {prod?.valuationMethod && (
                                    <span className="px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold">
                                      {prod.valuationMethod === 'MOVING_AVERAGE'
                                        ? 'Moving Avg'
                                        : prod.valuationMethod === 'SELECTIVE'
                                          ? 'Selective Batch'
                                          : 'FIFO'}
                                    </span>
                                  )}
                                </div>
                                {prod?.valuationMethod === 'SELECTIVE' && (
                                  <div className="mt-1.5">
                                    <select
                                      value={item.preferredBatchId || ''}
                                      onChange={(e) => {
                                        const val = e.target.value || undefined;
                                        setCartItems((prev) => {
                                          const next = [...prev];
                                          next[idx] = { ...next[idx], preferredBatchId: val };
                                          return next;
                                        });
                                      }}
                                      className="w-full bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-md px-2 py-1 text-[11px] font-mono text-amber-900 dark:text-amber-200"
                                    >
                                      <option value="">Batch Terawal Otomatis (Selective)</option>
                                      {data.inventoryBatches
                                        .filter((b) => b.productId === item.productId && b.qtyRemaining > 0)
                                        .map((b) => (
                                          <option key={b.id} value={b.id}>
                                            {b.batchCode} · Sisa {b.qtyRemaining} @ {formatCurrency(b.unitCost)}
                                          </option>
                                        ))}
                                    </select>
                                  </div>
                                )}
                              </>
                            )}
                          </td>

                          <td className="py-2.5 px-3 text-center">
                            <input
                              type="number"
                              min="1"
                              value={item.qty}
                              onChange={(e) =>
                                handleUpdateQty(idx, parseInt(e.target.value) || 1)
                              }
                              className="w-16 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-1.5 text-xs text-center font-bold text-slate-900 dark:text-white focus:outline-blue-500 font-mono"
                            />
                          </td>

                          <td className="py-2.5 px-3 text-right">
                            <input
                              type="number"
                              step="any"
                              min="0"
                              value={item.unitPrice}
                              onChange={(e) =>
                                handleUpdatePrice(idx, parseFloat(e.target.value) || 0)
                              }
                              className="w-28 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-1.5 text-xs text-right font-medium text-slate-900 dark:text-white focus:outline-blue-500 font-mono"
                            />
                          </td>

                          <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900 dark:text-white">
                            {formatCurrency(subtotal)}
                          </td>

                          <td className="py-2.5 px-2 text-center">
                            <button
                              type="button"
                              onClick={() => handleRemoveItem(idx)}
                              title="Hapus item"
                              className="p-1 text-slate-400 hover:text-rose-600 rounded transition cursor-pointer"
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

            <div className="p-3 bg-slate-50 dark:bg-slate-800/80 border-t border-slate-100 dark:border-slate-800 flex flex-wrap justify-between items-center gap-2">
              <button
                type="button"
                onClick={() => handleAddProduct(data.products[0]?.id || 'P01')}
                className="px-3 py-1.5 text-xs font-bold text-neutral-900 dark:text-white hover:border-[#ED1C24] bg-white dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 rounded-lg inline-flex items-center gap-1 transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-[#ED1C24]" />
                <span>{language === 'id' ? 'Tambah Baris Produk' : 'Add Product Line'}</span>
              </button>

              <div className="text-right text-xs">
                <span className="text-slate-500 dark:text-slate-400">{language === 'id' ? 'Subtotal Transaksi:' : 'Order Subtotal:'} </span>
                <span className="font-mono font-bold text-slate-900 dark:text-white text-sm">
                  {formatCurrency(fifoInspection.totalSale)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Realtime FIFO & Service Inspector (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-neutral-950 text-white rounded-2xl p-5 shadow-lg border border-neutral-800 border-t-4 border-t-[#ED1C24] space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-800">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-[#ED1C24]/20 text-red-400">
                  <Layers className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-display text-base font-black uppercase text-white tracking-tight">
                    FIFO &amp; Service Inspector
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    {t.pos.fifoAudit}
                  </p>
                </div>
              </div>

              <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-slate-800 text-emerald-400 border border-slate-700">
                Perpetual Active
              </span>
            </div>

            <div className="space-y-3 max-h-[360px] overflow-y-auto pr-1">
              {cartItems.length === 0 ? (
                <div className="p-6 rounded-xl bg-slate-800/50 border border-slate-700/60 text-center text-slate-400 space-y-2">
                  <Layers className="w-8 h-8 text-slate-500 mx-auto" />
                  <p className="font-semibold text-slate-200 text-xs">
                    {language === 'id' ? 'Menunggu Pilihan Item' : 'Awaiting Items'}
                  </p>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    {language === 'id'
                      ? 'Tambahkan sepatu, printilan, atau jasa cuci untuk melihat pemetaan stok FIFO dan estimasi laba kotor.'
                      : 'Add footwear, parts, or shoe care services to inspect FIFO stock allocation and profit.'}
                  </p>
                </div>
              ) : (
                fifoInspection.itemAudits.map((audit, i) => {
                  if (audit.item.itemKind === 'SERVICE') {
                    return (
                      <div
                        key={i}
                        className="p-3 rounded-xl bg-amber-950/30 border border-amber-700/50 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-amber-200">
                            {language === 'en' ? audit.service?.nameEn : audit.service?.name} ({audit.item.qty}x)
                          </span>
                          <span className="font-mono text-emerald-400 font-bold">
                            {formatCurrency(audit.subtotal)}
                          </span>
                        </div>
                        <p className="text-[11px] text-amber-300/80">
                          {language === 'id'
                            ? 'Layanan Jasa Cuci/Perawatan Sepatu (Pendapatan Jasa 4-1002 • Tanpa potong stok barang).'
                            : 'Shoe Care Service (Service Revenue 4-1002 • No physical FIFO deduction).'}
                        </p>
                      </div>
                    );
                  }

                  const isFail = !audit.allocation.success;
                  if (isFail) {
                    return (
                      <div
                        key={i}
                        className="p-3 rounded-xl bg-rose-950/40 border border-rose-500/50 text-rose-300 text-xs space-y-1"
                      >
                        <div className="font-bold flex items-center gap-1.5 text-rose-200">
                          <AlertTriangle className="w-4 h-4 text-rose-400" />
                          <span>{audit.product?.name}</span>
                        </div>
                        <p className="text-[11px] text-rose-300">
                          {audit.allocation.error}
                        </p>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={i}
                      className="p-3 rounded-xl bg-slate-800/90 border border-slate-700/80 text-xs space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-100">
                          {audit.product?.name} ({audit.item.qty} {audit.product?.unit})
                          {audit.product?.valuationMethod && audit.product.valuationMethod !== 'FIFO' && (
                            <span className="ml-1.5 text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-700 text-amber-300">
                              {audit.product.valuationMethod === 'MOVING_AVERAGE' ? 'Moving Avg' : 'Selective'}
                            </span>
                          )}
                        </span>
                        <span className="font-mono text-amber-400 font-bold shrink-0">
                          {t.pos.totalCOGS}: {formatCurrency(audit.allocation.totalCOGS)}
                        </span>
                      </div>

                      <div className="space-y-1 text-[11px]">
                        {audit.allocation.allocations.map((a, allocIdx) => (
                          <div
                            key={allocIdx}
                            className="flex items-center justify-between py-1 border-t border-slate-700/60 text-slate-300"
                          >
                            <div>
                              <span className="font-mono font-semibold text-slate-200">
                                {t.pos.batchTaken} {a.batchCode}
                              </span>
                              <span className="text-slate-400 text-[10px] ml-1">
                                ({formatDate(a.date)})
                              </span>
                            </div>
                            <div className="font-mono text-amber-300">
                              {a.qtyTaken} {audit.product?.unit} &times; {formatCurrency(a.unitCost)} ={' '}
                              <b>{formatCurrency(a.subtotalCost)}</b>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="pt-3 border-t border-slate-800 space-y-2 text-xs">
              <div className="flex justify-between text-slate-400">
                <span>{language === 'id' ? 'Penjualan Bruto:' : 'Gross Subtotal:'}</span>
                <span className="font-mono tabular-nums font-semibold text-slate-200">
                  {formatCurrency(fifoInspection.totalSale)}
                </span>
              </div>
              {fifoInspection.tradeDiscountAmount > 0 && (
                <div className="flex justify-between text-rose-300">
                  <span>{language === 'id' ? 'Diskon Dagang (4-1003):' : 'Trade Discount (4-1003):'}</span>
                  <span className="font-mono tabular-nums font-bold">
                    - {formatCurrency(fifoInspection.tradeDiscountAmount)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-slate-200">
                <span className="font-semibold">
                  {fifoInspection.tradeDiscountAmount > 0
                    ? (language === 'id' ? 'Total Penjualan Bersih:' : 'Net Sales Total:')
                    : `${t.pos.summaryTotal}:`}
                </span>
                <span className="font-mono tabular-nums font-bold text-white text-sm">
                  {formatCurrency(fifoInspection.netSale)}
                </span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>{t.pos.summaryCOGS}:</span>
                <span className="font-mono tabular-nums font-bold text-amber-400">
                  {formatCurrency(fifoInspection.totalCOGS)}
                </span>
              </div>
              <div className="flex justify-between text-slate-300 pt-2 border-t border-slate-800/80">
                <span className="font-semibold">{t.pos.summaryProfit}:</span>
                <span className="font-mono tabular-nums font-extrabold text-emerald-400 text-sm">
                  {formatCurrency(fifoInspection.grossProfit)}{' '}
                  <span className="text-[10px] text-emerald-300 font-normal">
                    ({fifoInspection.marginPct.toFixed(1)}%)
                  </span>
                </span>
              </div>
            </div>

            <div className="p-2.5 rounded-lg bg-neutral-900 border border-neutral-800 text-[11px] text-neutral-300 space-y-1">
              <div className="font-bold flex items-center gap-1 text-white">
                <Check className="w-3.5 h-3.5 text-[#ED1C24]" />
                <span>{language === 'id' ? 'Otomasi Jurnal SAK EMKM:' : 'SAK EMKM Double-Entry Automated:'}</span>
              </div>
              <p className="text-[10px] text-neutral-400 leading-tight">
                {language === 'id'
                  ? 'Sistem memposting penjualan bruto (4-1001/4-1002), akun kontra Diskon Penjualan (4-1003), serta HPP FIFO sebelum dikonfirmasi.'
                  : 'Posts gross revenue (4-1001/4-1002), contra Sales Discount (4-1003), and FIFO COGS via confirmation modal.'}
              </p>
            </div>

            <button
              type="button"
              onClick={handleCheckout}
              disabled={isSubmitting || cartItems.length === 0 || fifoInspection.hasInsufficientStock || fifoInspection.isDiscountExceeded}
              className={`w-full py-3 px-4 rounded-xl text-xs font-bold uppercase tracking-wider transition-all shadow-md flex items-center justify-center gap-2 ${
                isSubmitting || cartItems.length === 0 || fifoInspection.hasInsufficientStock || fifoInspection.isDiscountExceeded
                  ? 'bg-neutral-800 text-neutral-500 cursor-not-allowed'
                  : 'bg-[#ED1C24] hover:bg-[#C81018] text-white cursor-pointer'
              }`}
            >
              <span>
                {isSubmitting
                  ? (language === 'id' ? 'Memproses...' : 'Processing...')
                  : cartItems.length === 0
                  ? t.pos.cartEmpty
                  : (language === 'id' ? 'Tinjau & Konfirmasi Transaksi' : 'Review & Confirm Sale')}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Sales History & Sales Return Section */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Receipt className="w-4 h-4 text-[#ED1C24]" />
              <span>
                {language === 'id'
                  ? 'Riwayat Faktur Penjualan & Retur Barang (Sep – Nov 2026)'
                  : 'Sales Invoice History & Sales Returns'}
              </span>
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              {language === 'id'
                ? 'Retur penjualan otomatis mengembalikan stok ke batch asal, membalik HPP (5-1001), serta mendebit Retur Penjualan (4-1003).'
                : 'Sales returns restore stock layers, reverse COGS (5-1001), and debit Sales Returns (4-1003).'}
            </p>
          </div>
          <input
            type="text"
            placeholder={language === 'id' ? 'Cari no. faktur, pelanggan, item...' : 'Search invoice, customer, item...'}
            value={salesHistorySearch}
            onChange={(e) => setSalesHistorySearch(e.target.value)}
            className="text-xs px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-blue-500 text-slate-900 dark:text-white sm:w-64"
          />
        </div>

        {salesReturnSuccessMsg && (
          <div className="mx-4 mt-4 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>{salesReturnSuccessMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => setSalesReturnSuccessMsg(null)}
              className="p-0.5 text-emerald-600 hover:text-emerald-800 dark:text-emerald-400 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div className="overflow-x-auto max-h-[420px] overflow-y-auto">
          <table className="w-full text-left text-xs border-collapse min-w-[820px]">
            <thead className="sticky top-0 z-10 bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="py-2.5 px-4 font-semibold">Tanggal</th>
                <th className="py-2.5 px-4 font-semibold">No. Faktur</th>
                <th className="py-2.5 px-4 font-semibold">Pelanggan</th>
                <th className="py-2.5 px-4 font-semibold">Metode</th>
                <th className="py-2.5 px-4 font-semibold">Rincian Item &amp; Aksi Retur</th>
                <th className="py-2.5 px-4 font-semibold text-right">Penjualan Bersih</th>
                <th className="py-2.5 px-4 font-semibold text-right">HPP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredSalesOrders.map((order) => (
                <tr key={order.invoiceNo} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 align-top">
                  <td className="py-2.5 px-4 font-mono whitespace-nowrap text-slate-600 dark:text-slate-300">
                    {formatDate(order.date)}
                  </td>
                  <td className="py-2.5 px-4 font-mono font-bold text-slate-900 dark:text-white whitespace-nowrap">
                    <div>{order.invoiceNo}</div>
                    {(order.returnedAmount || 0) > 0 && (
                      <div className="text-[10px] font-normal text-rose-600 dark:text-rose-400 mt-0.5">
                        Retur: -{formatCurrency(order.returnedAmount || 0)}
                      </div>
                    )}
                  </td>
                  <td className="py-2.5 px-4 font-medium text-slate-800 dark:text-slate-200">
                    {order.customerName}
                  </td>
                  <td className="py-2.5 px-4 whitespace-nowrap">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                        order.paymentMethod === 'CREDIT'
                          ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                          : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                      }`}
                    >
                      {order.paymentMethod}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 space-y-1.5">
                    {order.items.map((it, itemIdx) => {
                      const isService = it.itemKind === 'SERVICE';
                      const returnableQty = it.qty - (it.returnedQty || 0);
                      return (
                        <div
                          key={itemIdx}
                          className="flex flex-wrap items-center justify-between gap-2 text-[11px] py-0.5"
                        >
                          <span className="text-slate-700 dark:text-slate-300">
                            <b>{it.productName}</b> ({it.qty}x @ {formatCurrency(it.unitPrice)})
                            {(it.returnedQty || 0) > 0 && (
                              <span className="ml-1.5 text-rose-600 dark:text-rose-400 font-semibold">
                                [Retur {it.returnedQty}]
                              </span>
                            )}
                          </span>
                          {!isService && returnableQty > 0 && (
                            <button
                              type="button"
                              onClick={() => openSalesReturnModal(order, it)}
                              className="px-2 py-0.5 rounded-md text-[10px] font-bold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 dark:hover:bg-rose-900/60 border border-rose-200 dark:border-rose-800 inline-flex items-center gap-1 cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>Retur</span>
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono font-bold text-slate-900 dark:text-white whitespace-nowrap">
                    {formatCurrency(order.totalSale)}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono text-amber-700 dark:text-amber-400 whitespace-nowrap">
                    {formatCurrency(order.totalCOGS)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {(data.salesReturns || []).length > 0 && (
          <div className="border-t border-slate-200 dark:border-slate-800 p-4 sm:p-5 bg-slate-50/50 dark:bg-slate-950/40 space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <RotateCcw className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
              <span>Riwayat Retur Penjualan ({(data.salesReturns || []).length})</span>
            </h4>
            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <table className="w-full text-left text-[11px] border-collapse min-w-[740px]">
                <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-700">
                  <tr>
                    <th className="py-2 px-3">Tanggal</th>
                    <th className="py-2 px-3">No. Retur</th>
                    <th className="py-2 px-3">Faktur Asal</th>
                    <th className="py-2 px-3">Pelanggan</th>
                    <th className="py-2 px-3">Produk</th>
                    <th className="py-2 px-3 text-right">Qty</th>
                    <th className="py-2 px-3">Batch Dipulihkan</th>
                    <th className="py-2 px-3 text-right">Nilai Retur</th>
                    <th className="py-2 px-3 text-right">HPP Pulih</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {(data.salesReturns || []).map((ret) => (
                    <tr key={ret.id}>
                      <td className="py-2 px-3 font-mono text-slate-600 dark:text-slate-300">{formatDate(ret.date)}</td>
                      <td className="py-2 px-3 font-mono font-bold text-rose-700 dark:text-rose-300">{ret.refNo}</td>
                      <td className="py-2 px-3 font-mono text-slate-700 dark:text-slate-200">{ret.invoiceNo}</td>
                      <td className="py-2 px-3 text-slate-800 dark:text-slate-200">{ret.customerName}</td>
                      <td className="py-2 px-3 font-medium text-slate-900 dark:text-white">{ret.productName}</td>
                      <td className="py-2 px-3 text-right font-mono font-bold">{ret.qty}</td>
                      <td className="py-2 px-3 font-mono text-emerald-700 dark:text-emerald-300">{ret.restoredBatchCode}</td>
                      <td className="py-2 px-3 text-right font-mono font-bold text-rose-600 dark:text-rose-400">
                        {formatCurrency(ret.totalRefundAmount)}
                      </td>
                      <td className="py-2 px-3 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                        {formatCurrency(ret.totalRestoredCogs)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Sales Return Input Modal */}
      {salesReturnTarget && (
        <div className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handlePrepareSalesReturn}
            className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <RotateCcw className="w-4 h-4 text-rose-600" />
                  <span>Retur Penjualan Barang</span>
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {salesReturnTarget.order.invoiceNo} &bull; {salesReturnTarget.order.customerName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSalesReturnTarget(null)}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3.5 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
                <div className="font-bold text-slate-900 dark:text-white">
                  {salesReturnTarget.item.productName}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Maksimal retur: <b>{salesReturnTarget.returnableQty}</b> unit &bull; Harga jual:{' '}
                  <b className="font-mono">{formatCurrency(salesReturnTarget.item.unitPrice)}</b>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Jumlah Retur
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={salesReturnTarget.returnableQty}
                    value={salesReturnQty}
                    onChange={(e) => setSalesReturnQty(Math.max(1, Number(e.target.value)))}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono font-bold text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Tanggal Retur
                  </label>
                  <input
                    type="date"
                    value={salesReturnDate}
                    onChange={(e) => setSalesReturnDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Metode Pengembalian Dana / Piutang
                </label>
                <select
                  value={salesReturnRefundMethod}
                  onChange={(e) =>
                    setSalesReturnRefundMethod(e.target.value as 'RECEIVABLE' | 'CASH' | 'BANK')
                  }
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                >
                  {salesReturnTarget.order.paymentMethod === 'CREDIT' && (
                    <option value="RECEIVABLE">Potong Piutang Usaha Pelanggan (1-1003)</option>
                  )}
                  <option value="CASH">Pengembalian Tunai Kas (1-1001)</option>
                  <option value="BANK">Transfer Bank BCA (1-1002)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Alasan Retur Penjualan
                </label>
                <input
                  type="text"
                  value={salesReturnReason}
                  onChange={(e) => setSalesReturnReason(e.target.value)}
                  placeholder="cth: Tukar size atau cacat lem"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              {salesReturnError && (
                <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-[11px]">
                  {salesReturnError}
                </div>
              )}
            </div>

            <div className="px-5 py-3.5 bg-slate-50 dark:bg-slate-800/70 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setSalesReturnTarget(null)}
                className="px-3.5 py-2 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg text-xs font-bold bg-[#ED1C24] hover:bg-[#C81018] text-white cursor-pointer"
              >
                Tinjau Jurnal Retur
              </button>
            </div>
          </form>
        </div>
      )}

      <TransactionConfirmationModal
        isOpen={!!confirmPreview}
        preview={confirmPreview}
        onCancel={() => {
          setConfirmPreview(null);
          setPendingCheckoutPayload(null);
        }}
        onConfirm={handleConfirmCheckout}
        confirmLabel={language === 'id' ? 'Konfirmasi & Cetak Struk' : 'Confirm & Post Sale'}
      />

      <TransactionConfirmationModal
        isOpen={!!salesReturnConfirmPreview}
        preview={salesReturnConfirmPreview}
        onCancel={() => {
          setSalesReturnConfirmPreview(null);
          setPendingSalesReturnPayload(null);
        }}
        onConfirm={handleConfirmSalesReturn}
        confirmLabel={language === 'id' ? 'Konfirmasi & Posting Retur' : 'Confirm & Post Return'}
      />
    </div>
  );
};
