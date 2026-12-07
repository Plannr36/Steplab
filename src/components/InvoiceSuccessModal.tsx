import React from 'react';
import { X, CheckCircle, Printer, BookOpen, Layers, Droplets } from 'lucide-react';
import { SalesOrder, JournalEntry } from '../types/erp';
import { formatDate } from '../services/erpStore';
import { useApp } from '../context/AppContext';

interface InvoiceSuccessModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: SalesOrder | null;
  journal: JournalEntry | null;
}

export const InvoiceSuccessModal: React.FC<InvoiceSuccessModalProps> = ({
  isOpen,
  onClose,
  order,
  journal,
}) => {
  const { t, formatCurrency, language } = useApp();

  if (!isOpen || !order || !journal) return null;

  const handlePrintReceipt = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 dark:bg-black/70 backdrop-blur-xs">
      <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[90vh] overflow-y-auto transition-colors">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 rounded-lg">
              <CheckCircle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {t.modals.invoiceSuccessTitle}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                {order.invoiceNo} &bull; {formatDate(order.date)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4 space-y-4 text-xs">
          <div className="p-3.5 bg-slate-50 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700 grid grid-cols-2 gap-2 text-slate-700 dark:text-slate-300">
            <div>
              <span className="text-[10px] text-slate-400 dark:text-slate-500 block font-semibold uppercase">
                {t.dashboard.customer}
              </span>
              <span className="font-bold text-slate-900 dark:text-white text-sm block">
                {order.customerName}
              </span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 dark:text-slate-500 block font-semibold uppercase">
                {t.pos.paymentMethod}
              </span>
              <span className="font-semibold text-slate-800 dark:text-slate-200 block">
                {order.paymentMethod === 'BANK'
                  ? `${t.pos.bank} (1-1002)`
                  : order.paymentMethod === 'CREDIT'
                  ? `${t.pos.credit} (1-1003)`
                  : `${t.pos.cash} (1-1001)`}
              </span>
            </div>
          </div>

          <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
            <div className="bg-slate-100/70 dark:bg-slate-800 px-3 py-2 font-semibold text-slate-700 dark:text-slate-200 flex justify-between">
              <span>{t.modals.itemsPurchased}</span>
              <span>Subtotal</span>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 p-2 space-y-2">
              {order.items.map((item, idx) => (
                <div key={idx} className="pt-1.5 first:pt-0">
                  <div className="flex justify-between font-bold text-slate-900 dark:text-white">
                    <span>
                      {item.productName} ({item.qty}x @ {formatCurrency(item.unitPrice)})
                    </span>
                    <span className="font-mono">{formatCurrency(item.subtotal)}</span>
                  </div>

                  {item.itemKind === 'SERVICE' ? (
                    <div className="mt-1 pl-2 text-[11px] text-amber-800 dark:text-amber-300 bg-amber-50/50 dark:bg-amber-950/30 p-1.5 rounded-lg border border-amber-200/50 dark:border-amber-800/40 flex items-center gap-1.5">
                      <Droplets className="w-3 h-3 shrink-0" />
                      <span>
                        {language === 'id'
                          ? 'Layanan Jasa Cuci & Perawatan Sepatu (Pendapatan Jasa 4-1002)'
                          : 'Shoe Care Workshop Service (Service Revenue 4-1002)'}
                      </span>
                    </div>
                  ) : (
                    <div className="mt-1 pl-2 text-[11px] text-slate-500 dark:text-slate-400 bg-amber-50/50 dark:bg-amber-950/30 p-1.5 rounded-lg border border-amber-200/50 dark:border-amber-800/40">
                      <span className="font-semibold text-amber-800 dark:text-amber-400 flex items-center gap-1">
                        <Layers className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                        <span>{t.modals.cogsBreakdown}:</span>
                      </span>
                      <ul className="mt-0.5 space-y-0.5">
                        {item.allocations.map((a, aIdx) => (
                          <li key={aIdx} className="font-mono text-[10px] text-slate-600 dark:text-slate-300">
                            &bull; Batch <b>{a.batchCode}</b>: {a.qtyTaken} &times;{' '}
                            {formatCurrency(a.unitCost)} = {formatCurrency(a.subtotalCost)}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="bg-slate-50 dark:bg-slate-800/80 p-3 border-t border-slate-200 dark:border-slate-700 space-y-1">
              {(order.tradeDiscountAmount || 0) > 0 && (
                <>
                  <div className="flex justify-between text-slate-600 dark:text-slate-400">
                    <span>{language === 'id' ? 'Subtotal Penjualan Bruto:' : 'Gross Subtotal:'}</span>
                    <span className="font-mono tabular-nums">{formatCurrency(order.grossSale ?? order.totalSale)}</span>
                  </div>
                  <div className="flex justify-between text-rose-600 dark:text-rose-400">
                    <span>
                      {language === 'id' ? 'Diskon Penjualan Dagang (4-1003)' : 'Trade Sales Discount (4-1003)'}
                      {order.tradeDiscountNote ? ` · ${order.tradeDiscountNote}` : ''}:
                    </span>
                    <span className="font-mono tabular-nums">- {formatCurrency(order.tradeDiscountAmount || 0)}</span>
                  </div>
                </>
              )}
              {order.paymentTermsLabel && (
                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                  <span>{language === 'id' ? 'Termin Pembayaran:' : 'Payment Terms:'}</span>
                  <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">{order.paymentTermsLabel}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-neutral-900 dark:text-white">
                <span>
                  {(order.tradeDiscountAmount || 0) > 0
                    ? (language === 'id' ? 'Total Penjualan Bersih:' : 'Net Total:')
                    : `${t.pos.summaryTotal}:`}
                </span>
                <span className="font-mono tabular-nums text-[#ED1C24] dark:text-red-400">{formatCurrency(order.totalSale)}</span>
              </div>
              <div className="flex justify-between text-neutral-600 dark:text-neutral-400">
                <span>{t.pos.summaryCOGS}:</span>
                <span className="font-mono tabular-nums text-amber-800 dark:text-amber-400">{formatCurrency(order.totalCOGS)}</span>
              </div>
              <div className="flex justify-between font-extrabold text-emerald-700 dark:text-emerald-400 pt-1 border-t border-neutral-200 dark:border-neutral-700">
                <span>{t.pos.summaryProfit}:</span>
                <span className="font-mono tabular-nums">{formatCurrency(order.grossProfit)}</span>
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <h4 className="font-bold text-neutral-900 dark:text-white flex items-center gap-1.5">
              <BookOpen className="w-4 h-4 text-[#ED1C24] dark:text-red-400" />
              <span>{t.modals.doubleEntryRecorded}</span>
            </h4>
            <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-700">
                    <th className="py-2 px-3">{language === 'id' ? 'Kode' : 'Code'}</th>
                    <th className="py-2 px-3">{language === 'id' ? 'Nama Akun' : 'Account'}</th>
                    <th className="py-2 px-3 text-right">Debit</th>
                    <th className="py-2 px-3 text-right">Credit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                  {journal.lines.map((l, lIdx) => (
                    <tr key={lIdx} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50">
                      <td className="py-1.5 px-3 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                        {l.accountCode}
                      </td>
                      <td
                        className={`py-1.5 px-3 ${
                          l.credit > 0 ? 'pl-6 text-slate-600 dark:text-slate-400' : 'font-semibold text-slate-900 dark:text-white'
                        }`}
                      >
                        {l.accountName}
                      </td>
                      <td className="py-1.5 px-3 text-right font-mono font-medium text-slate-900 dark:text-white">
                        {l.debit > 0 ? formatCurrency(l.debit) : '-'}
                      </td>
                      <td className="py-1.5 px-3 text-right font-mono font-medium text-slate-900 dark:text-white">
                        {l.credit > 0 ? formatCurrency(l.credit) : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={handlePrintReceipt}
              className="px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4 text-slate-500 dark:text-slate-400" />
              <span>{t.modals.printReceipt}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold text-white bg-[#ED1C24] hover:bg-[#C81018] rounded-xl cursor-pointer"
            >
              {t.modals.closeModal}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
