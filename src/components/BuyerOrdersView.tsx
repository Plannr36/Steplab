import React, { useMemo, useState } from 'react';
import {
  ShoppingBag,
  Receipt,
  Search,
  Printer,
  ArrowRight,
  CreditCard,
  Banknote,
} from 'lucide-react';
import { ERPData, SalesOrder } from '../types/erp';
import { erpService, formatDate } from '../services/erpStore';
import { useApp } from '../context/AppContext';

interface BuyerOrdersViewProps {
  data: ERPData;
  onGoToCatalog: () => void;
}

export const BuyerOrdersView: React.FC<BuyerOrdersViewProps> = ({ data, onGoToCatalog }) => {
  const { currentUser, formatCurrency, language } = useApp();
  const [searchQuery, setSearchQuery] = useState('');

  const orders: SalesOrder[] = useMemo(() => {
    const list = erpService.getBuyerOrders(currentUser);
    const q = searchQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (o) =>
        o.invoiceNo.toLowerCase().includes(q) ||
        o.items.some((item) => item.productName.toLowerCase().includes(q))
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.id, currentUser?.linkedCustomerId, data.salesOrders, searchQuery]);

  const totalSpent = useMemo(
    () => orders.reduce((sum, o) => sum + o.totalSale, 0),
    [orders]
  );

  return (
    <div className="space-y-6">
      {/* Page Header & Search */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-neutral-200 dark:border-neutral-800">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-black italic uppercase tracking-tight text-neutral-950 dark:text-white flex items-center gap-2">
            <Receipt className="w-6 h-6 text-[#ED1C24]" />
            <span>{language === 'id' ? 'Riwayat Pesanan Saya' : 'My Order History'}</span>
          </h1>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
            {currentUser?.name} ·{' '}
            <span className="font-mono tabular-nums font-semibold text-neutral-700 dark:text-neutral-200">
              {orders.length} {language === 'id' ? 'pesanan' : 'orders'}
            </span>{' '}
            ·{' '}
            <span className="font-mono tabular-nums font-semibold text-[#ED1C24]">
              {formatCurrency(totalSpent)}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={language === 'id' ? 'Cari nomor faktur atau produk...' : 'Search invoice or product...'}
              className="w-full pl-8 pr-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white focus:outline-[#ED1C24]"
            />
          </div>
          <button
            type="button"
            onClick={onGoToCatalog}
            className="px-3.5 py-2 rounded-lg text-xs font-bold bg-[#ED1C24] hover:bg-[#C8161D] text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>{language === 'id' ? 'Belanja Lagi' : 'Shop More'}</span>
          </button>
        </div>
      </div>

      {orders.length === 0 ? (
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-xl bg-neutral-100 dark:bg-neutral-800 mx-auto flex items-center justify-center text-neutral-400">
            <ShoppingBag className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h2 className="text-sm font-bold text-neutral-900 dark:text-white">
              {searchQuery
                ? language === 'id'
                  ? 'Pesanan tidak ditemukan'
                  : 'No matching orders'
                : language === 'id'
                ? 'Anda belum memiliki riwayat pesanan'
                : 'You have no orders yet'}
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 max-w-sm mx-auto">
              {language === 'id'
                ? 'Jelajahi koleksi sneakers, sandal, printilan, dan layanan cuci sepatu STEPLAB untuk membuat pesanan pertama Anda.'
                : 'Explore STEPLAB footwear, accessories, and shoe care services to place your first order.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToCatalog}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 hover:bg-[#ED1C24] dark:hover:bg-[#ED1C24] dark:hover:text-white transition-colors cursor-pointer"
          >
            <span>{language === 'id' ? 'Buka Katalog STEPLAB' : 'Open Catalog'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div
              key={order.invoiceNo}
              className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden"
            >
              <div className="px-4 py-3 bg-neutral-50 dark:bg-neutral-800/70 border-b border-neutral-200 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2 text-neutral-700 dark:text-neutral-200">
                  <span className="font-mono font-bold text-neutral-950 dark:text-white">
                    {order.invoiceNo}
                  </span>
                  <span className="text-neutral-400" aria-hidden="true">·</span>
                  <span className="font-mono">{formatDate(order.date)}</span>
                  <span className="text-neutral-400" aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-medium">
                    {order.paymentMethod === 'BANK' ? (
                      <>
                        <CreditCard className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                        <span>Transfer / QRIS</span>
                      </>
                    ) : (
                      <>
                        <Banknote className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                        <span>{language === 'id' ? 'Tunai / COD' : 'Cash / COD'}</span>
                      </>
                    )}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                    {language === 'id' ? 'Pesanan Diterima & Diproses' : 'Confirmed & Processing'}
                  </span>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer no-print"
                  >
                    <Printer className="w-3 h-3" />
                    <span>{language === 'id' ? 'Cetak' : 'Print'}</span>
                  </button>
                </div>
              </div>

              <div className="p-4 divide-y divide-neutral-100 dark:divide-neutral-800">
                {order.items.map((item, idx) => (
                  <div
                    key={idx}
                    className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-4 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-neutral-900 dark:text-white">
                        {item.productName}
                      </div>
                      <div className="text-[11px] font-mono text-neutral-500 dark:text-neutral-400">
                        {item.qty} × {formatCurrency(item.unitPrice)} ·{' '}
                        {item.itemKind === 'SERVICE'
                          ? language === 'id'
                            ? 'Jasa Cuci & Perawatan'
                            : 'Shoe Care Service'
                          : language === 'id'
                          ? 'Produk Alas Kaki'
                          : 'Footwear Product'}
                      </div>
                    </div>
                    <span className="font-mono tabular-nums font-bold text-neutral-900 dark:text-white shrink-0">
                      {formatCurrency(item.subtotal)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="px-4 py-2.5 bg-neutral-50/70 dark:bg-neutral-800/40 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between text-xs">
                <span className="text-neutral-600 dark:text-neutral-400 font-medium">
                  {language === 'id' ? 'Total Dibayar' : 'Total Paid'}
                </span>
                <span className="font-mono tabular-nums text-sm font-extrabold text-[#ED1C24]">
                  {formatCurrency(order.totalSale)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
