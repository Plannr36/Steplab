import React, { useState, useEffect } from 'react';
import {
  PlusCircle,
  Receipt,
  Landmark,
  CheckCircle2,
  AlertTriangle,
  Lock,
} from 'lucide-react';
import { Header } from './components/Header';
import { StorefrontAssistantView } from './components/StorefrontAssistantView';
import { DashboardView } from './components/DashboardView';
import { POSView } from './components/POSView';
import { InventoryView } from './components/InventoryView';
import { MasterDataView } from './components/MasterDataView';
import { AssetsView } from './components/AssetsView';
import { PettyCashView } from './components/PettyCashView';
import { AccountsReceivableView } from './components/AccountsReceivableView';
import { AccountingView } from './components/AccountingView';
import { ReportsView } from './components/ReportsView';
import { RestockModal } from './components/RestockModal';
import { ExpenseModal } from './components/ExpenseModal';
import { CapitalModal } from './components/CapitalModal';
import { InvoiceSuccessModal } from './components/InvoiceSuccessModal';
import { ConfirmDialog } from './components/ConfirmDialog';
import { LoginGateView } from './components/LoginGateView';
import { AccessRestrictedView } from './components/AccessRestrictedView';
import { UserAccessModal } from './components/UserAccessModal';
import { erpService, formatUserRoleLabel } from './services/erpStore';
import { ERPData, FinancialStatements, SalesOrder, JournalEntry } from './types/erp';
import { AppProvider, useApp } from './context/AppContext';

export interface QueuedPOSItem {
  id: string;
  kind: 'PRODUCT' | 'SERVICE';
  nonce: number;
}

function AppContent() {
  const { t, theme, language, formatCurrency, currentUser, hasPermission } = useApp();

  const [data, setData] = useState<ERPData>(() => erpService.getData());
  const [finStatements, setFinStatements] = useState<FinancialStatements>(() =>
    erpService.getFinancialStatements()
  );
  const [activeTab, setActiveTab] = useState<string>('catalog');
  const [queuedPOSItem, setQueuedPOSItem] = useState<QueuedPOSItem | null>(null);

  // Modals state
  const [isRestockOpen, setIsRestockOpen] = useState(false);
  const [isExpenseOpen, setIsExpenseOpen] = useState(false);
  const [isCapitalOpen, setIsCapitalOpen] = useState(false);
  const [expenseModalMode, setExpenseModalMode] = useState<'NEW' | 'ADJUST'>('NEW');
  const [expenseModalInitialId, setExpenseModalInitialId] = useState<string | undefined>(undefined);
  const [isResetDialogOpen, setIsResetDialogOpen] = useState(false);
  const [lastSuccessOrder, setLastSuccessOrder] = useState<SalesOrder | null>(null);
  const [lastSuccessJournal, setLastSuccessJournal] = useState<JournalEntry | null>(null);
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);
  const [isUserAccessOpen, setIsUserAccessOpen] = useState(false);
  const [userAccessTab, setUserAccessTab] = useState<'USERS' | 'PERMISSIONS' | 'GUIDE'>('USERS');
  const [restrictedNotice, setRestrictedNotice] = useState<{ title: string; message: string; hint?: string } | null>(null);

  const refreshData = () => {
    setData({ ...erpService.getData() });
    setFinStatements(erpService.getFinancialStatements());
  };

  useEffect(() => {
    if (currentUser?.role === 'STAFF' && activeTab === 'reports' && !hasPermission('VIEW_REPORTS')) {
      setActiveTab('pos');
    }
  }, [currentUser?.id]);

  if (!currentUser) {
    return <LoginGateView />;
  }

  const canCapital = hasPermission('MANAGE_CAPITAL_EQUITY');
  const canAdjustExpense = hasPermission('MANAGE_MANUAL_JOURNAL_VOID');
  const canReset = hasPermission('MANAGE_MANUAL_JOURNAL_VOID');
  const canAssets = hasPermission('MANAGE_ASSETS_AND_PAYROLL');
  const canReports = hasPermission('VIEW_REPORTS');

  const handleOpenUserAccess = (tab: 'USERS' | 'PERMISSIONS' | 'GUIDE' = 'USERS') => {
    setUserAccessTab(currentUser.role === 'OWNER' ? tab : 'GUIDE');
    setIsUserAccessOpen(true);
  };

  const handleOpenNewExpense = () => {
    setExpenseModalMode('NEW');
    setExpenseModalInitialId(undefined);
    setIsExpenseOpen(true);
  };

  const handleOpenAdjustExpense = (expenseId?: string) => {
    if (!canAdjustExpense) {
      setRestrictedNotice({
        title: language === 'id' ? 'Koreksi / AJP Beban Terkunci' : 'Expense Adjustment Locked',
        message:
          language === 'id'
            ? 'Membuat Ayat Jurnal Penyesuaian (AJP) atau mengubah transaksi beban tercatat hanya diizinkan untuk Pemilik.'
            : 'Creating expense adjustments or modifying posted expenses is restricted to the Owner.',
        hint:
          language === 'id'
            ? 'Toggle izin "Jurnal Manual, Koreksi/Void, Plafon Kas Kecil & Reset" di menu Pemilik.'
            : 'Enable "Manual Journal, Void/Adjust..." in Owner permission toggles.',
      });
      return;
    }
    setExpenseModalMode('ADJUST');
    setExpenseModalInitialId(expenseId);
    setIsExpenseOpen(true);
  };

  const handleOpenCapital = () => {
    if (!canCapital) {
      setRestrictedNotice({
        title: language === 'id' ? 'Modul Modal, Saham & Ekuitas Terkunci' : 'Capital & Equity Module Locked',
        message:
          language === 'id'
            ? 'Pencatatan setoran modal, penerbitan saham, prive, maupun pembagian dividen hanya dapat dilakukan oleh Pemilik.'
            : 'Recording capital injections, share issuances, drawings, or dividends is restricted to the Owner.',
        hint:
          language === 'id'
            ? 'Toggle izin "Kelola Modal, Saham & Pembagian Dividen" di pengaturan hak akses Pemilik.'
            : 'Enable "Manage Capital, Shares & Dividends" in Owner permissions.',
      });
      return;
    }
    setIsCapitalOpen(true);
  };

  const handleCheckoutSuccess = (order: SalesOrder, journal: JournalEntry) => {
    setLastSuccessOrder(order);
    setLastSuccessJournal(journal);
    setIsInvoiceModalOpen(true);
    refreshData();
  };

  const handleResetData = () => {
    if (!canReset) {
      setRestrictedNotice({
        title: language === 'id' ? 'Reset Data Aplikasi Terkunci' : 'Reset Application Data Locked',
        message:
          language === 'id'
            ? 'Reset seluruh database transaksi hanya diizinkan untuk Pemilik.'
            : 'Resetting application data is restricted to the Owner.',
      });
      return;
    }
    setIsResetDialogOpen(true);
  };

  const handleConfirmReset = () => {
    erpService.reset();
    refreshData();
    setActiveTab('catalog');
    setIsResetDialogOpen(false);
  };

  const handleAddProductToPOS = (productId: string) => {
    setQueuedPOSItem({ id: productId, kind: 'PRODUCT', nonce: Date.now() });
    setActiveTab('pos');
  };

  const handleAddServiceToPOS = (serviceId: string) => {
    setQueuedPOSItem({ id: serviceId, kind: 'SERVICE', nonce: Date.now() });
    setActiveTab('pos');
  };

  const isBalanced = finStatements.balanceSheet.isBalanced;

  return (
    <div
      className={`min-h-screen w-full overflow-x-clip bg-white dark:bg-neutral-950 flex flex-col text-neutral-900 dark:text-neutral-100 transition-colors ${
        theme === 'dark' ? 'dark' : ''
      }`}
    >
      {/* Top Header (Strictly Contained) */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onResetData={handleResetData}
        onOpenUserAccess={handleOpenUserAccess}
      />

      {/* Main Content Viewport */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">
        {/* Contained Workspace Action & Balance Strip (Shown on ERP views) */}
        {activeTab !== 'catalog' && (
          <div className="bg-[#F5F5F7] dark:bg-neutral-900 rounded-2xl px-4 py-3 border border-neutral-200 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-3 no-print">
            <div
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border ${
                isBalanced
                  ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60'
                  : 'bg-rose-50 dark:bg-rose-950/50 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800/60'
              }`}
              title={
                isBalanced
                  ? t.header.balancedTooltip
                  : `${t.header.discrepancy}: ${formatCurrency(finStatements.balanceSheet.balanceDifference)}`
              }
            >
              {isBalanced ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>{t.header.balanced}</span>
                </>
              ) : (
                <>
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0" />
                  <span>{t.header.discrepancy}</span>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setIsRestockOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-neutral-800 dark:text-neutral-200 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg hover:border-neutral-900 dark:hover:border-neutral-500 transition-colors cursor-pointer"
              >
                <PlusCircle className="w-3.5 h-3.5 text-[#ED1C24]" />
                <span>{t.header.restock}</span>
              </button>

              <button
                type="button"
                onClick={handleOpenNewExpense}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-neutral-800 dark:text-neutral-200 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg hover:border-neutral-900 dark:hover:border-neutral-500 transition-colors cursor-pointer"
              >
                <Receipt className="w-3.5 h-3.5 text-neutral-700 dark:text-neutral-300" />
                <span>{t.header.expense}</span>
              </button>

              <button
                type="button"
                onClick={handleOpenCapital}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border rounded-lg transition-colors cursor-pointer ${
                  canCapital
                    ? 'text-neutral-800 dark:text-neutral-200 bg-white dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700 hover:border-neutral-900 dark:hover:border-neutral-500'
                    : 'text-neutral-400 dark:text-neutral-500 bg-neutral-100/70 dark:bg-neutral-900 border-neutral-200/70 dark:border-neutral-800'
                }`}
              >
                <Landmark className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>{t.header.capital}</span>
                {!canCapital && <Lock className="w-3 h-3 opacity-75" />}
              </button>
            </div>
          </div>
        )}

        {activeTab === 'catalog' && (
          <StorefrontAssistantView
            data={data}
            onAddProductToPOS={handleAddProductToPOS}
            onAddServiceToPOS={handleAddServiceToPOS}
            onOpenPOS={() => setActiveTab('pos')}
          />
        )}

        {activeTab === 'dashboard' && (
          <DashboardView
            data={data}
            finStatements={finStatements}
            onNavigate={(tab) => setActiveTab(tab)}
            onOpenRestock={() => setIsRestockOpen(true)}
            onOpenExpense={handleOpenNewExpense}
          />
        )}

        {activeTab === 'pos' && (
          <POSView
            data={data}
            onCheckoutSuccess={handleCheckoutSuccess}
            onRefreshData={refreshData}
            queuedItem={queuedPOSItem}
            onClearQueuedItem={() => setQueuedPOSItem(null)}
          />
        )}

        {activeTab === 'inventory' && (
          <InventoryView
            data={data}
            onOpenRestock={() => setIsRestockOpen(true)}
            onRefreshData={refreshData}
          />
        )}

        {activeTab === 'masterData' && (
          <MasterDataView
            data={data}
            onRefreshData={refreshData}
            onOpenRestock={() => setIsRestockOpen(true)}
            onAddProductToPOS={handleAddProductToPOS}
            onAddServiceToPOS={handleAddServiceToPOS}
          />
        )}

        {activeTab === 'assets' &&
          (canAssets ? (
            <AssetsView data={data} onRefreshData={refreshData} />
          ) : (
            <AccessRestrictedView
              featureTitle={
                language === 'id'
                  ? 'Modul Aset Tetap, Penyusutan & Asuransi Terkunci'
                  : 'Fixed Assets, Depreciation & Insurance Locked'
              }
              description={
                language === 'id'
                  ? 'Pengadaan, penyusutan, perbaikan kapitalisasi, dan penghentian aset tetap hanya tersedia untuk peran Pemilik.'
                  : 'Fixed asset procurement, depreciation, capitalization, and disposal are restricted to the Owner role.'
              }
              toggleHint={
                language === 'id'
                  ? 'Pemilik dapat membuka akses ini melalui Toggle "Kelola Aset Tetap, Penyusutan & Beban Gaji".'
                  : 'Owner can enable "Manage Fixed Assets, Depreciation & Payroll" in Permission Toggles.'
              }
              onGoOperational={() => setActiveTab('pos')}
            />
          ))}

        {activeTab === 'pettyCash' && (
          <PettyCashView data={data} onRefreshData={refreshData} />
        )}

        {activeTab === 'receivables' && (
          <AccountsReceivableView data={data} onRefreshData={refreshData} />
        )}

        {activeTab === 'accounting' && (
          <AccountingView
            data={data}
            accountBalances={finStatements.balances}
            onOpenExpense={handleOpenNewExpense}
            onOpenExpenseAdjustment={handleOpenAdjustExpense}
            onOpenCapital={handleOpenCapital}
            onRefreshData={refreshData}
          />
        )}

        {activeTab === 'reports' &&
          (canReports ? (
            <ReportsView
              data={data}
              finStatements={finStatements}
              onOpenCapital={handleOpenCapital}
              onRefreshData={refreshData}
            />
          ) : (
            <AccessRestrictedView
              featureTitle={
                language === 'id'
                  ? 'Laporan Keuangan SAK EMKM & Extract Excel Terkunci'
                  : 'SAK EMKM Financial Reports & Excel Export Locked'
              }
              description={
                language === 'id'
                  ? 'Laporan Laba Rugi, Perubahan Ekuitas, Neraca, dan Extract Excel penuh bersifat rahasia bagi Pemilik.'
                  : 'Income Statement, Changes in Equity, Balance Sheet, and full Excel export are restricted to the Owner.'
              }
              toggleHint={
                language === 'id'
                  ? 'Pemilik dapat membuka akses ini melalui Toggle "Lihat Form Laporan Keuangan" atau "Akses Fitur Extract ke Excel".'
                  : 'Owner can unlock this via "View Financial Reports" in Staff Permission Toggles.'
              }
              onGoOperational={() => setActiveTab('pos')}
            />
          ))}
      </main>

      {/* STEPLAB Monochrome Footer */}
      <footer className="bg-neutral-950 border-t-2 border-[#ED1C24] py-5 text-center text-xs text-neutral-400 no-print transition-colors">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="font-display text-base font-black italic uppercase tracking-tight text-white">
              {t.brand.name}
            </span>
            <span className="text-neutral-600">&bull;</span>
            <span>{t.brand.footerSubtitle}</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <span className="text-neutral-200 font-medium">
              {currentUser.name} ({formatUserRoleLabel(currentUser.role, language)})
            </span>
            <span>&bull;</span>
            <span>
              {t.brand.inventoryMethod}: <b className="text-white">Perpetual FIFO</b>
            </span>
            {canReset && (
              <>
                <span>&bull;</span>
                <button
                  type="button"
                  onClick={handleResetData}
                  className="text-red-400 hover:text-red-300 hover:underline font-medium cursor-pointer"
                >
                  {t.brand.resetData}
                </button>
              </>
            )}
          </div>
        </div>
      </footer>

      {/* Modals */}
      <RestockModal
        isOpen={isRestockOpen}
        onClose={() => setIsRestockOpen(false)}
        products={data.products}
        vendors={data.vendors}
        onSuccess={refreshData}
      />

      <ExpenseModal
        isOpen={isExpenseOpen}
        onClose={() => setIsExpenseOpen(false)}
        accounts={data.chartOfAccounts}
        onSuccess={refreshData}
        initialMode={expenseModalMode}
        initialExpenseId={expenseModalInitialId}
      />

      <CapitalModal
        isOpen={isCapitalOpen}
        onClose={() => setIsCapitalOpen(false)}
        accounts={data.chartOfAccounts}
        onSuccess={refreshData}
      />

      <InvoiceSuccessModal
        isOpen={isInvoiceModalOpen}
        onClose={() => setIsInvoiceModalOpen(false)}
        order={lastSuccessOrder}
        journal={lastSuccessJournal}
      />

      <UserAccessModal
        isOpen={isUserAccessOpen}
        initialTab={userAccessTab}
        onClose={() => setIsUserAccessOpen(false)}
        onDataChanged={refreshData}
      />

      {restrictedNotice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-950/70 backdrop-blur-xs">
          <div className="w-full max-w-lg">
            <AccessRestrictedView
              featureTitle={restrictedNotice.title}
              description={restrictedNotice.message}
              toggleHint={restrictedNotice.hint}
              onGoOperational={() => setRestrictedNotice(null)}
            />
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={isResetDialogOpen}
        title={t.confirm.resetTitle}
        message={t.confirm.resetMsg}
        confirmLabel={t.confirm.confirmReset}
        cancelLabel={t.confirm.cancel}
        variant="warning"
        onConfirm={handleConfirmReset}
        onCancel={() => setIsResetDialogOpen(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
