import React from 'react';
import {
  TrendingUp,
  Package,
  Layers,
  ArrowUpRight,
  Wallet,
  CheckCircle,
  AlertCircle,
  FileText,
  ShoppingCart,
  Plus,
  Lock,
} from 'lucide-react';
import { ERPData, FinancialStatements } from '../types/erp';
import { formatDate, formatUserRoleLabel } from '../services/erpStore';
import { useApp } from '../context/AppContext';

interface DashboardViewProps {
  data: ERPData;
  finStatements: FinancialStatements;
  onNavigate: (tab: string) => void;
  onOpenRestock: () => void;
  onOpenExpense: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  data,
  finStatements,
  onNavigate,
  onOpenRestock,
  onOpenExpense,
}) => {
  const { t, formatCurrency, language, currentUser, hasPermission } = useApp();
  const canViewReports = hasPermission('VIEW_REPORTS');
  const { incomeStatement, balanceSheet, balances } = finStatements;

  const cash = balances['1-1001']?.balance || 0;
  const bank = balances['1-1002']?.balance || 0;
  const rec = balances['1-1003']?.balance || 0;
  const inv = balances['1-1004']?.balance || 0;
  const totalAssets = balanceSheet.totalAssets;

  const activeBatches = data.inventoryBatches.filter((b) => b.qtyRemaining > 0);
  const netIncome = incomeStatement.netIncome;

  // Chart data calculation for Asset Composition Donut
  const assetItems = [
    { label: language === 'id' ? 'Kas Toko' : 'Store Cash', value: Math.max(0, cash), color: '#10b981' },
    { label: language === 'id' ? 'Bank BCA' : 'Bank Balance', value: Math.max(0, bank), color: '#3b82f6' },
    { label: language === 'id' ? 'Piutang Usaha' : 'Accounts Receivable', value: Math.max(0, rec), color: '#8b5cf6' },
    { label: language === 'id' ? 'Persediaan FIFO' : 'FIFO Inventory', value: Math.max(0, inv), color: '#f59e0b' },
  ];

  const totalAssetSum = assetItems.reduce((acc, i) => acc + i.value, 0) || 1;

  // Calculate SVG Donut arcs
  let accumulatedAngle = 0;
  const donutArcs = assetItems.map((item) => {
    const angle = (item.value / totalAssetSum) * 360;
    const startAngle = accumulatedAngle;
    accumulatedAngle += angle;
    const pct = ((item.value / totalAssetSum) * 100).toFixed(1);
    return { ...item, startAngle, angle, pct };
  });

  // Helper for SVG arc path
  const polarToCartesian = (cx: number, cy: number, r: number, angleInDegrees: number) => {
    const angleInRadians = ((angleInDegrees - 90) * Math.PI) / 180.0;
    return {
      x: cx + r * Math.cos(angleInRadians),
      y: cy + r * Math.sin(angleInRadians),
    };
  };

  const describeArc = (x: number, y: number, r: number, startAngle: number, endAngle: number) => {
    const clampedEnd = endAngle - startAngle >= 359.99 ? startAngle + 359.99 : endAngle;
    const start = polarToCartesian(x, y, r, clampedEnd);
    const end = polarToCartesian(x, y, r, startAngle);
    const largeArcFlag = clampedEnd - startAngle <= 180 ? '0' : '1';
    return ['M', start.x, start.y, 'A', r, r, 0, largeArcFlag, 0, end.x, end.y].join(' ');
  };

  // Bar chart metrics
  const barMetrics = [
    { label: t.reports.revenueSection, value: incomeStatement.totalRevenue, color: 'bg-blue-600', max: Math.max(incomeStatement.totalRevenue, 1) },
    { label: t.reports.cogsSection, value: incomeStatement.totalCOGS, color: 'bg-amber-600', max: Math.max(incomeStatement.totalRevenue, 1) },
    { label: t.reports.operatingExpensesSection, value: incomeStatement.totalExpenses, color: 'bg-rose-500', max: Math.max(incomeStatement.totalRevenue, 1) },
    { label: t.reports.netIncomeSection, value: Math.max(0, incomeStatement.netIncome), color: 'bg-emerald-600', max: Math.max(incomeStatement.totalRevenue, 1) },
  ];

  return (
    <div className="space-y-6">
      {/* 1. SAK EMKM Balance Banner (Foot Locker Jet-Black Contrast Band) */}
      <div
        className={`relative overflow-hidden rounded-2xl p-5 text-white transition-all shadow-sm border ${
          balanceSheet.isBalanced
            ? 'bg-neutral-950 border-neutral-800 border-t-4 border-t-[#ED1C24]'
            : 'bg-rose-950 border-rose-700 border-t-4 border-t-[#ED1C24]'
        }`}
      >
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 bg-white/10 rounded-xl shrink-0">
              {balanceSheet.isBalanced ? (
                <CheckCircle className="w-6 h-6 text-emerald-400" />
              ) : (
                <AlertCircle className="w-6 h-6 text-rose-300" />
              )}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display text-lg sm:text-xl font-extrabold uppercase tracking-tight">
                  {balanceSheet.isBalanced
                    ? language === 'id' ? 'Artikulasi Finansial SAK EMKM Seimbang' : 'SAK EMKM Financial Equilibrium Verified'
                    : language === 'id' ? 'Perhatian: Selisih pada Neraca!' : 'Warning: Balance Sheet Discrepancy!'}
                </h3>
                <span className="text-[11px] px-2 py-0.5 rounded-md bg-white/10 text-emerald-300 font-mono">
                  Double-Entry Verified
                </span>
              </div>
              <p className="text-xs text-neutral-300 mt-1 max-w-2xl leading-relaxed">
                {language === 'id' ? 'Persamaan Dasar Akuntansi:' : 'Accounting Equation:'}{' '}
                <span className="font-semibold text-white">
                  {language === 'id' ? 'Total Aset' : 'Total Assets'} ({formatCurrency(balanceSheet.totalAssets)})
                </span>{' '}
                ={' '}
                <span className="font-semibold text-white">
                  {language === 'id' ? 'Liabilitas' : 'Liabilities'} ({formatCurrency(balanceSheet.totalLiabilities)})
                </span>{' '}
                +{' '}
                <span className="font-semibold text-white">
                  {language === 'id' ? 'Ekuitas' : 'Equity'} ({formatCurrency(balanceSheet.equity)})
                </span>
                . {language === 'id' ? 'Selisih:' : 'Discrepancy:'}{' '}
                <span className="font-bold font-mono text-white">
                  {formatCurrency(balanceSheet.balanceDifference)}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
            {currentUser && (
              <span className="hidden sm:inline text-[11px] text-neutral-400 font-medium pr-1">
                {currentUser.name} · {formatUserRoleLabel(currentUser.role, language)}
              </span>
            )}
            <button
              onClick={() => onNavigate('reports')}
              className="px-3.5 py-2 text-xs font-bold bg-white text-neutral-950 rounded-xl hover:bg-neutral-100 transition-colors inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-neutral-900" />
              <span>{t.dashboard.viewReports}</span>
              {!canViewReports && <Lock className="w-3 h-3 text-neutral-400" />}
            </button>
            <button
              onClick={() => onNavigate('pos')}
              className="px-3.5 py-2 text-xs font-bold bg-[#ED1C24] hover:bg-[#C81018] text-white rounded-xl transition-colors inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              <span>{t.dashboard.newSale}</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. Primary KPI Strip (4 columns) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Pendapatan Usaha */}
        <div className="bg-white dark:bg-neutral-900 rounded-2xl p-4 sm:p-5 border border-neutral-200 dark:border-neutral-800 shadow-xs flex flex-col justify-between transition-colors">
          <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
            <span className="font-medium">{t.dashboard.totalRevenue}</span>
            <span className="p-1.5 bg-red-50 dark:bg-red-950/50 text-[#ED1C24] dark:text-red-400 rounded-lg">
              <TrendingUp className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2">
            <div className="text-xl sm:text-2xl font-black text-neutral-900 dark:text-white tracking-tight font-mono tabular-nums">
              {formatCurrency(incomeStatement.totalRevenue)}
            </div>
            <div className="flex items-center gap-1 text-[11px] text-neutral-500 dark:text-neutral-400 mt-1">
              <span>{data.salesOrders.length} {language === 'id' ? 'transaksi penjualan' : 'sales transactions'}</span>
            </div>
          </div>
        </div>

        {/* KPI 2: Beban Pokok Penjualan (HPP FIFO) */}
        <div className="bg-white dark:bg-neutral-900 rounded-2xl p-4 sm:p-5 border border-neutral-200 dark:border-neutral-800 shadow-xs flex flex-col justify-between transition-colors">
          <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
            <span className="font-medium">{t.reports.cogsSection}</span>
            <span className="p-1.5 bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 rounded-lg">
              <Layers className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2">
            <div className="text-xl sm:text-2xl font-black text-amber-600 dark:text-amber-400 tracking-tight font-mono tabular-nums">
              {formatCurrency(incomeStatement.totalCOGS)}
            </div>
            <div className="flex items-center gap-1 text-[11px] text-neutral-500 dark:text-neutral-400 mt-1">
              <span>{language === 'id' ? 'Metode Lapisan Perpetual' : 'Perpetual FIFO Layering'}</span>
            </div>
          </div>
        </div>

        {/* KPI 3: Laba Bersih */}
        <div className="bg-white dark:bg-neutral-900 rounded-2xl p-4 sm:p-5 border border-neutral-200 dark:border-neutral-800 shadow-xs flex flex-col justify-between transition-colors">
          <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
            <span className="font-medium">{t.dashboard.netProfit}</span>
            <span className="p-1.5 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 rounded-lg">
              <ArrowUpRight className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2">
            <div
              className={`text-xl sm:text-2xl font-black tracking-tight font-mono tabular-nums ${
                netIncome >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {formatCurrency(netIncome)}
            </div>
            <div className="flex items-center gap-1 text-[11px] text-neutral-500 dark:text-neutral-400 mt-1">
              <span>{language === 'id' ? 'Margin Bersih:' : 'Net Margin:'} </span>
              <span className="font-bold text-neutral-800 dark:text-neutral-200">
                {incomeStatement.operatingMarginPct.toFixed(1)}%
              </span>
            </div>
          </div>
        </div>

        {/* KPI 4: Total Kas & Bank (Likuiditas) */}
        <div className="bg-white dark:bg-neutral-900 rounded-2xl p-4 sm:p-5 border border-neutral-200 dark:border-neutral-800 shadow-xs flex flex-col justify-between transition-colors">
          <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
            <span className="font-medium">{t.dashboard.cashOnHand}</span>
            <span className="p-1.5 bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 rounded-lg">
              <Wallet className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2">
            <div className="text-xl sm:text-2xl font-black text-neutral-900 dark:text-white tracking-tight font-mono tabular-nums">
              {formatCurrency(cash + bank)}
            </div>
            <div className="flex items-center justify-between text-[11px] text-neutral-500 dark:text-neutral-400 mt-1">
              <span>{language === 'id' ? 'Kas:' : 'Cash:'} {formatCurrency(cash)}</span>
              <span>&bull;</span>
              <span>Bank: {formatCurrency(bank)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Secondary Metric Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-[#F5F5F7] dark:bg-neutral-900 p-3 rounded-xl border border-neutral-200 dark:border-neutral-800 transition-colors">
          <span className="text-[11px] text-neutral-500 dark:text-neutral-400 block">{language === 'id' ? 'Piutang Usaha' : 'Receivables'}</span>
          <span className="text-sm font-bold text-neutral-900 dark:text-neutral-100 font-mono tabular-nums mt-0.5 block">
            {formatCurrency(rec)}
          </span>
        </div>
        <div className="bg-[#F5F5F7] dark:bg-neutral-900 p-3 rounded-xl border border-neutral-200 dark:border-neutral-800 transition-colors">
          <span className="text-[11px] text-neutral-500 dark:text-neutral-400 block">{t.dashboard.fifoInventoryValue}</span>
          <span className="text-sm font-bold text-neutral-900 dark:text-neutral-100 font-mono tabular-nums mt-0.5 block">
            {formatCurrency(inv)}
          </span>
        </div>
        <div className="bg-[#F5F5F7] dark:bg-neutral-900 p-3 rounded-xl border border-neutral-200 dark:border-neutral-800 transition-colors">
          <span className="text-[11px] text-neutral-500 dark:text-neutral-400 block">{t.dashboard.activeBatches}</span>
          <span className="text-sm font-bold text-neutral-900 dark:text-neutral-100 font-mono tabular-nums mt-0.5 block">
            {activeBatches.length} {language === 'id' ? 'Lapisan Stok' : 'Active Layers'}
          </span>
        </div>
        <div className="bg-[#F5F5F7] dark:bg-neutral-900 p-3 rounded-xl border border-neutral-200 dark:border-neutral-800 transition-colors">
          <span className="text-[11px] text-neutral-500 dark:text-neutral-400 block">{t.reports.totalEquity}</span>
          <span className="text-sm font-bold text-neutral-900 dark:text-neutral-100 font-mono tabular-nums mt-0.5 block">
            {formatCurrency(balanceSheet.equity)}
          </span>
        </div>
      </div>

      {/* 4. Visual Financial & Inventory Analytics (SVG Charts) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Komposisi Struktur Aset */}
        <div className="bg-white dark:bg-neutral-900 rounded-2xl p-5 border border-neutral-200 dark:border-neutral-800 shadow-xs flex flex-col justify-between transition-colors">
          <div className="flex items-center justify-between pb-3 border-b border-neutral-100 dark:border-neutral-800">
            <div>
              <h4 className="text-sm font-bold text-neutral-900 dark:text-white">
                {language === 'id' ? 'Komposisi Aset Lancar' : 'Current Asset Composition'}
              </h4>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                {t.reports.totalAssets}: {formatCurrency(totalAssets)}
              </p>
            </div>
            <button
              onClick={() => onNavigate('inventory')}
              className="text-xs font-bold text-[#ED1C24] dark:text-red-400 hover:underline cursor-pointer"
            >
              {language === 'id' ? 'Cek Persediaan →' : 'Check Inventory →'}
            </button>
          </div>

          <div className="py-4 flex flex-col sm:flex-row items-center justify-center gap-6">
            {/* SVG Donut */}
            <div className="relative w-44 h-44 shrink-0 flex items-center justify-center">
              <svg viewBox="0 0 100 100" className="w-full h-full transform -rotate-90">
                {donutArcs.map((arc, i) => {
                  if (arc.angle <= 0) return null;
                  return (
                    <path
                      key={i}
                      d={describeArc(50, 50, 36, arc.startAngle, arc.startAngle + arc.angle)}
                      fill="none"
                      stroke={arc.color}
                      strokeWidth="12"
                      strokeLinecap="butt"
                      className="transition-all duration-300 hover:opacity-85"
                    />
                  );
                })}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                <span className="text-[10px] text-slate-400 dark:text-slate-500 font-medium">{language === 'id' ? 'TOTAL ASET' : 'TOTAL ASSETS'}</span>
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 font-mono">
                  {formatCurrency(totalAssets)}
                </span>
              </div>
            </div>

            {/* Legend list */}
            <div className="flex-1 w-full space-y-2 text-xs">
              {donutArcs.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-2 rounded-lg bg-slate-50 dark:bg-slate-800/70 hover:bg-slate-100/70 dark:hover:bg-slate-800 transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="font-medium text-slate-700 dark:text-slate-300">{item.label}</span>
                  </div>
                  <div className="text-right font-mono">
                    <span className="font-semibold text-slate-900 dark:text-white block">
                      {formatCurrency(item.value)}
                    </span>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400">{item.pct}%</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Chart 2: Analisis Laba Rugi SAK EMKM */}
        <div className="bg-white dark:bg-neutral-900 rounded-2xl p-5 border border-neutral-200 dark:border-neutral-800 shadow-xs flex flex-col justify-between transition-colors">
          <div className="flex items-center justify-between pb-3 border-b border-neutral-100 dark:border-neutral-800">
            <div>
              <h4 className="text-sm font-bold text-neutral-900 dark:text-white">
                {language === 'id' ? 'Dekomposisi Kinerja Finansial' : 'Financial Performance Breakdown'}
              </h4>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                {language === 'id' ? 'Pendapatan vs Beban Pokok (HPP) vs Operasional' : 'Revenue vs COGS vs Operating Expenses'}
              </p>
            </div>
            <button
              onClick={() => onNavigate('reports')}
              className="text-xs font-bold text-[#ED1C24] dark:text-red-400 hover:underline cursor-pointer"
            >
              {language === 'id' ? 'Lihat Laba Rugi →' : 'View Income Statement →'}
            </button>
          </div>

          <div className="py-4 space-y-4">
            {barMetrics.map((bar, i) => {
              const maxRef = Math.max(incomeStatement.totalRevenue, 1);
              const barWidth = Math.min(100, Math.max(4, (bar.value / maxRef) * 100));

              return (
                <div key={i} className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-slate-700 dark:text-slate-300">{bar.label}</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">
                      {formatCurrency(bar.value)}
                    </span>
                  </div>
                  <div className="h-3 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${bar.color} rounded-full transition-all duration-500`}
                      style={{ width: `${barWidth}%` }}
                    />
                  </div>
                </div>
              );
            })}

            <div className="pt-2 text-[11px] text-slate-500 dark:text-slate-400 flex justify-between items-center border-t border-slate-100 dark:border-slate-800">
              <span>{t.reports.grossProfitSection}:</span>
              <span className="font-bold font-mono text-emerald-600 dark:text-emerald-400">
                {formatCurrency(incomeStatement.grossProfit)} (
                {(
                  (incomeStatement.grossProfit /
                    Math.max(1, incomeStatement.totalRevenue)) *
                  100
                ).toFixed(1)}
                %)
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 5. Recent Sales Orders Table */}
      <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 shadow-xs overflow-hidden transition-colors">
        <div className="p-4 sm:p-5 border-b border-neutral-100 dark:border-neutral-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <h4 className="text-sm font-bold text-neutral-900 dark:text-white">
              {t.dashboard.recentTransactions}
            </h4>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
              {t.dashboard.perpetualFIFOActive}
            </p>
          </div>
          <button
            onClick={() => onNavigate('pos')}
            className="px-3.5 py-2 text-xs font-bold bg-[#ED1C24] hover:bg-[#C81018] text-white rounded-xl transition-colors inline-flex items-center gap-1 shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{language === 'id' ? 'Transaksi Baru' : 'New Transaction'}</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[#F5F5F7] dark:bg-neutral-800/80 text-neutral-600 dark:text-neutral-300 font-semibold border-b border-neutral-200 dark:border-neutral-700 text-[11px] uppercase tracking-wider">
                <th className="py-2.5 px-4">{t.dashboard.invoiceNo}</th>
                <th className="py-2.5 px-4">{t.dashboard.date}</th>
                <th className="py-2.5 px-4">{t.dashboard.customer}</th>
                <th className="py-2.5 px-4">{t.pos.paymentMethod}</th>
                <th className="py-2.5 px-4 text-right">{t.dashboard.totalAmount}</th>
                <th className="py-2.5 px-4 text-right">{t.dashboard.cogsAmount}</th>
                <th className="py-2.5 px-4 text-right">{t.dashboard.profit}</th>
                <th className="py-2.5 px-4 text-center">{language === 'id' ? 'Status Jurnal' : 'Journal Status'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800 text-neutral-700 dark:text-neutral-300">
              {data.salesOrders.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-neutral-400 dark:text-neutral-500 italic">
                    {t.dashboard.noTransactions}
                  </td>
                </tr>
              ) : (
                [...data.salesOrders]
                  .reverse()
                  .slice(0, 5)
                  .map((order) => {
                    const margin =
                      order.totalSale > 0
                        ? ((order.grossProfit / order.totalSale) * 100).toFixed(1)
                        : '0';
                    const paymentLabel =
                      order.paymentMethod === 'BANK'
                        ? language === 'id' ? 'Transfer Bank' : 'Bank Transfer'
                        : order.paymentMethod === 'CREDIT'
                        ? language === 'id' ? 'Piutang / Tempo' : 'Credit / AR'
                        : language === 'id' ? 'Kas Tunai' : 'Cash';

                    return (
                      <tr key={order.invoiceNo} className="hover:bg-neutral-50 dark:hover:bg-neutral-800/50 transition-colors">
                        <td className="py-3 px-4 font-mono font-bold text-[#ED1C24] dark:text-red-400">
                          {order.invoiceNo}
                        </td>
                        <td className="py-3 px-4 text-slate-600 dark:text-slate-400">
                          {formatDate(order.date)}
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-900 dark:text-slate-100">
                          {order.customerName}
                        </td>
                        <td className="py-3 px-4">
                          <span className="text-[11px] px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium border border-slate-200 dark:border-slate-700">
                            {paymentLabel}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-slate-900 dark:text-white">
                          {formatCurrency(order.totalSale)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-amber-600 dark:text-amber-400 font-semibold">
                          {formatCurrency(order.totalCOGS)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                          {formatCurrency(order.grossProfit)}{' '}
                          <span className="text-[10px] font-normal text-slate-500 dark:text-slate-400">
                            ({margin}%)
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 font-semibold border border-emerald-200 dark:border-emerald-800">
                            <CheckCircle className="w-3 h-3" />
                            <span>{language === 'id' ? 'Terposting' : 'Posted'}</span>
                          </span>
                        </td>
                      </tr>
                    );
                  })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
