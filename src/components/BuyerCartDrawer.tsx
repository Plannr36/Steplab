import React, { useState } from 'react';
import {
  X,
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  CreditCard,
  Banknote,
  CheckCircle2,
  AlertCircle,
  MapPin,
  Phone,
  ArrowRight,
  Receipt,
} from 'lucide-react';
import { BuyerCartItem, SalesOrder } from '../types/erp';
import { erpService, formatDate } from '../services/erpStore';
import { useApp } from '../context/AppContext';
import { getProductImage } from '../assets/catalogImages';

interface BuyerCartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  cartItems: BuyerCartItem[];
  stockMap: Record<string, number>;
  onUpdateQty: (productId: string, itemKind: 'PRODUCT' | 'SERVICE', nextQty: number) => void;
  onRemoveItem: (productId: string, itemKind: 'PRODUCT' | 'SERVICE') => void;
  onClearCart: () => void;
  onOrderConfirmed: (order: SalesOrder) => void;
  onViewOrderHistory: () => void;
}

export const BuyerCartDrawer: React.FC<BuyerCartDrawerProps> = ({
  isOpen,
  onClose,
  cartItems,
  stockMap,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onOrderConfirmed,
  onViewOrderHistory,
}) => {
  const { currentUser, formatCurrency, language } = useApp();
  const [paymentMethod, setPaymentMethod] = useState<'BANK' | 'CASH'>('BANK');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<SalesOrder | null>(null);

  if (!isOpen) return null;

  const totalQty = cartItems.reduce((sum, item) => sum + item.qty, 0);
  const grandTotal = cartItems.reduce((sum, item) => sum + item.unitPrice * item.qty, 0);

  const handleCheckout = () => {
    setErrorMsg(null);
    try {
      const { order } = erpService.executeBuyerCheckout({
        items: cartItems.map((c) => ({
          productId: c.productId,
          qty: c.qty,
          itemKind: c.itemKind,
        })),
        paymentMethod,
      });
      setConfirmedOrder(order);
      onClearCart();
      onOrderConfirmed(order);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : language === 'id'
          ? 'Gagal memproses pesanan.'
          : 'Failed to place order.'
      );
    }
  };

  const handleCloseDrawer = () => {
    setConfirmedOrder(null);
    setErrorMsg(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-neutral-950/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={language === 'id' ? 'Keranjang Belanja & Checkout' : 'Shopping Cart & Checkout'}
    >
      <div className="w-full max-w-md bg-white dark:bg-neutral-900 h-full flex flex-col border-l border-neutral-200 dark:border-neutral-800 shadow-2xl">
        {/* Drawer Header */}
        <div className="px-5 py-4 bg-neutral-950 text-white border-b-2 border-[#ED1C24] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-4 h-4 text-[#ED1C24]" />
            <div>
              <h2 className="font-display text-lg font-black italic uppercase tracking-tight text-white leading-none">
                {confirmedOrder
                  ? language === 'id'
                    ? 'Pesanan Dikonfirmasi'
                    : 'Order Confirmed'
                  : language === 'id'
                  ? 'Keranjang Belanja'
                  : 'Shopping Cart'}
              </h2>
              {!confirmedOrder && (
                <p className="text-[11px] text-neutral-400 font-mono tabular-nums mt-0.5">
                  {totalQty} {language === 'id' ? 'item dipilih' : 'items selected'}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={handleCloseDrawer}
            aria-label={language === 'id' ? 'Tutup keranjang' : 'Close cart'}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {confirmedOrder ? (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <div className="space-y-1 text-xs">
                  <div className="font-bold text-emerald-900 dark:text-emerald-200">
                    {language === 'id'
                      ? 'Terima kasih! Pesanan Anda telah dicatat oleh STEPLAB.'
                      : 'Thank you! Your order has been recorded by STEPLAB.'}
                  </div>
                  <div className="font-mono text-emerald-700 dark:text-emerald-300">
                    {confirmedOrder.invoiceNo} · {formatDate(confirmedOrder.date)}
                  </div>
                </div>
              </div>

              <div className="border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden">
                <div className="px-4 py-2.5 bg-neutral-50 dark:bg-neutral-800/70 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between text-xs font-bold">
                  <span className="inline-flex items-center gap-1.5 text-neutral-800 dark:text-white">
                    <Receipt className="w-3.5 h-3.5 text-[#ED1C24]" />
                    <span>{language === 'id' ? 'Rincian Nota Pembelian' : 'Order Receipt'}</span>
                  </span>
                  <span className="font-mono text-neutral-500 dark:text-neutral-400">
                    {confirmedOrder.paymentMethod === 'BANK'
                      ? 'Transfer / QRIS'
                      : language === 'id'
                      ? 'Tunai / COD'
                      : 'Cash / COD'}
                  </span>
                </div>
                <div className="divide-y divide-neutral-100 dark:divide-neutral-800 p-4 space-y-2.5">
                  {confirmedOrder.items.map((item, idx) => (
                    <div key={idx} className="pt-2 first:pt-0 flex items-start justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        <div className="font-semibold text-neutral-900 dark:text-white">
                          {item.productName}
                        </div>
                        <div className="text-[11px] font-mono text-neutral-500 dark:text-neutral-400">
                          {item.qty} × {formatCurrency(item.unitPrice)}
                        </div>
                      </div>
                      <span className="font-mono tabular-nums font-bold text-neutral-900 dark:text-white shrink-0">
                        {formatCurrency(item.subtotal)}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="px-4 py-3 bg-neutral-50 dark:bg-neutral-800/70 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between text-xs font-bold">
                  <span className="text-neutral-700 dark:text-neutral-200">
                    {language === 'id' ? 'Total Pembayaran' : 'Total Paid'}
                  </span>
                  <span className="font-mono tabular-nums text-base text-[#ED1C24]">
                    {formatCurrency(confirmedOrder.totalSale)}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    handleCloseDrawer();
                    onViewOrderHistory();
                  }}
                  className="w-full py-2.5 px-4 rounded-lg text-xs font-bold bg-[#ED1C24] hover:bg-[#C8161D] text-white inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <span>{language === 'id' ? 'Lihat Riwayat Pesanan Saya' : 'View My Orders'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleCloseDrawer}
                  className="w-full py-2.5 px-4 rounded-lg text-xs font-semibold border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                >
                  {language === 'id' ? 'Lanjut Belanja di Katalog' : 'Continue Shopping'}
                </button>
              </div>
            </div>
          ) : cartItems.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <div className="w-12 h-12 rounded-xl bg-neutral-100 dark:bg-neutral-800 mx-auto flex items-center justify-center text-neutral-400">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-bold text-neutral-900 dark:text-white">
                  {language === 'id' ? 'Keranjang Anda masih kosong' : 'Your cart is empty'}
                </p>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 max-w-xs mx-auto">
                  {language === 'id'
                    ? 'Pilih sneakers, sandal, aksesori, atau layanan cuci sepatu dari katalog untuk memulai pesanan.'
                    : 'Add sneakers, accessories, or shoe care services from the catalog to start an order.'}
                </p>
              </div>
              <button
                type="button"
                onClick={handleCloseDrawer}
                className="px-4 py-2 rounded-lg text-xs font-bold bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 hover:bg-[#ED1C24] dark:hover:bg-[#ED1C24] dark:hover:text-white transition-colors cursor-pointer"
              >
                {language === 'id' ? 'Jelajahi Katalog' : 'Browse Catalog'}
              </button>
            </div>
          ) : (
            <>
              {/* Buyer Shipping / Contact Summary */}
              {currentUser && (
                <div className="p-3.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/50 space-y-1 text-xs">
                  <div className="font-bold text-neutral-900 dark:text-white">
                    {currentUser.name}
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-neutral-600 dark:text-neutral-300">
                    <Phone className="w-3 h-3 text-neutral-400 shrink-0" />
                    <span>{currentUser.phone || '-'}</span>
                  </div>
                  <div className="flex items-start gap-1.5 text-[11px] text-neutral-600 dark:text-neutral-300">
                    <MapPin className="w-3 h-3 text-neutral-400 shrink-0 mt-0.5" />
                    <span>{currentUser.address || (language === 'id' ? 'Ambil di Toko / Alamat Terdaftar' : 'Store Pickup / Registered Address')}</span>
                  </div>
                </div>
              )}

              {errorMsg && (
                <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 text-xs text-red-800 dark:text-red-200 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-[#ED1C24] shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Cart Items List */}
              <div className="divide-y divide-neutral-200 dark:divide-neutral-800 border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden">
                {cartItems.map((item) => {
                  const maxStock = item.itemKind === 'PRODUCT' ? stockMap[item.productId] || 0 : 99;
                  return (
                    <div
                      key={`${item.itemKind}-${item.productId}`}
                      className="p-3.5 bg-white dark:bg-neutral-900 flex items-start gap-3"
                    >
                      <div className="w-14 h-14 rounded-lg overflow-hidden bg-neutral-100 dark:bg-neutral-800 shrink-0 border border-neutral-200 dark:border-neutral-700">
                        <img
                          src={getProductImage(item.imageKey || (item.itemKind === 'SERVICE' ? 'care' : 'sneakers'))}
                          alt={item.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>

                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-[10px] font-mono text-neutral-400">
                              {item.skuOrCode} · {item.itemKind === 'SERVICE' ? 'Jasa' : 'Produk'}
                            </div>
                            <h4 className="text-xs font-bold text-neutral-900 dark:text-white leading-snug">
                              {item.name}
                            </h4>
                          </div>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(item.productId, item.itemKind)}
                            aria-label={language === 'id' ? 'Hapus item' : 'Remove item'}
                            className="p-1 text-neutral-400 hover:text-[#ED1C24] cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="flex items-center justify-between pt-1">
                          <div className="inline-flex items-center border border-neutral-200 dark:border-neutral-700 rounded-md overflow-hidden">
                            <button
                              type="button"
                              onClick={() =>
                                item.qty > 1
                                  ? onUpdateQty(item.productId, item.itemKind, item.qty - 1)
                                  : onRemoveItem(item.productId, item.itemKind)
                              }
                              className="px-2 py-1 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="px-2.5 py-1 text-xs font-mono font-bold text-neutral-900 dark:text-white">
                              {item.qty}
                            </span>
                            <button
                              type="button"
                              disabled={item.itemKind === 'PRODUCT' && item.qty >= maxStock}
                              onClick={() => onUpdateQty(item.productId, item.itemKind, item.qty + 1)}
                              className="px-2 py-1 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>

                          <div className="text-right">
                            <div className="text-[10px] font-mono text-neutral-400">
                              @ {formatCurrency(item.unitPrice)}
                            </div>
                            <div className="text-xs font-mono tabular-nums font-bold text-neutral-900 dark:text-white">
                              {formatCurrency(item.unitPrice * item.qty)}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Payment Method */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-neutral-800 dark:text-neutral-200">
                  {language === 'id' ? 'Metode Pembayaran' : 'Payment Method'}
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('BANK')}
                    className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                      paymentMethod === 'BANK'
                        ? 'border-[#ED1C24] bg-red-50/50 dark:bg-red-950/30 text-neutral-900 dark:text-white'
                        : 'border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800/40 text-neutral-700 dark:text-neutral-300'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-bold">
                      <CreditCard className="w-3.5 h-3.5 text-[#ED1C24]" />
                      <span>Transfer / QRIS</span>
                    </div>
                    <p className="text-[10px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                      {language === 'id' ? 'Verifikasi instan via Bank' : 'Instant bank transfer'}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('CASH')}
                    className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                      paymentMethod === 'CASH'
                        ? 'border-[#ED1C24] bg-red-50/50 dark:bg-red-950/30 text-neutral-900 dark:text-white'
                        : 'border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800/40 text-neutral-700 dark:text-neutral-300'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-bold">
                      <Banknote className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span>{language === 'id' ? 'Tunai / COD' : 'Cash / COD'}</span>
                    </div>
                    <p className="text-[10px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                      {language === 'id' ? 'Bayar di kasir atau kurir' : 'Pay at store or on delivery'}
                    </p>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Sticky Footer Checkout CTA */}
        {!confirmedOrder && cartItems.length > 0 && (
          <div className="p-5 border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-neutral-600 dark:text-neutral-400 font-medium">
                {language === 'id' ? 'Total Belanja' : 'Order Total'} ({totalQty} item)
              </span>
              <span className="font-mono tabular-nums text-lg font-black text-[#ED1C24]">
                {formatCurrency(grandTotal)}
              </span>
            </div>
            <button
              type="button"
              onClick={handleCheckout}
              className="w-full py-3 px-4 rounded-lg text-xs sm:text-sm font-bold text-white bg-[#ED1C24] hover:bg-[#C8161D] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{language === 'id' ? 'Konfirmasi & Buat Pesanan' : 'Place Order Now'}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
