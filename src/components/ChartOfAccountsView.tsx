import React, { useState, useMemo } from 'react';
import {
  Plus,
  FolderPlus,
  Search,
  Edit3,
  Power,
  Trash2,
  ArrowRight,
  Layers,
  List,
  CheckCircle2,
  AlertTriangle,
  X,
  Wand2,
  ShieldCheck,
  FileSpreadsheet,
  Lock,
} from 'lucide-react';
import {
  Account,
  AccountBalance,
  AccountCategory,
  AccountType,
  ERPData,
  JournalConfirmationPreview,
  NormalBalance,
  ReportPosition,
} from '../types/erp';
import { erpService } from '../services/erpStore';
import { downloadChartOfAccountsExcel } from '../utils/excelExporter';
import { useApp } from '../context/AppContext';
import { ConfirmDialog } from './ConfirmDialog';
import { TransactionConfirmationModal } from './TransactionConfirmationModal';

interface ChartOfAccountsViewProps {
  data: ERPData;
  accountBalances: Record<string, AccountBalance>;
  onNavigateToLedger: (accountCode: string) => void;
  onRefreshData: () => void;
}

const BASE_TYPE_LABELS: Record<AccountType, { id: string; en: string; report: ReportPosition; normal: NormalBalance }> = {
  ASSET: { id: 'Aset (Harta)', en: 'Asset', report: 'BALANCE_SHEET', normal: 'DEBIT' },
  LIABILITY: { id: 'Liabilitas (Kewajiban)', en: 'Liability', report: 'BALANCE_SHEET', normal: 'CREDIT' },
  EQUITY: { id: 'Ekuitas (Modal)', en: 'Equity', report: 'BALANCE_SHEET', normal: 'CREDIT' },
  REVENUE: { id: 'Pendapatan', en: 'Revenue', report: 'INCOME_STATEMENT', normal: 'CREDIT' },
  COGS: { id: 'Harga Pokok Penjualan (HPP)', en: 'Cost of Goods Sold', report: 'INCOME_STATEMENT', normal: 'DEBIT' },
  EXPENSE: { id: 'Beban Operasional & Lainnya', en: 'Operating & Other Expense', report: 'INCOME_STATEMENT', normal: 'DEBIT' },
};

export const ChartOfAccountsView: React.FC<ChartOfAccountsViewProps> = ({
  data,
  accountBalances,
  onNavigateToLedger,
  onRefreshData,
}) => {
  const { formatCurrency, language, hasPermission } = useApp();
  const isId = language === 'id';
  const canEditCOA = hasPermission('MANAGE_COA');
  const canExportExcel = hasPermission('EXPORT_EXCEL');

  // Filters & view state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [viewMode, setViewMode] = useState<'GROUPED' | 'FLAT'>('GROUPED');
  const [exportScope, setExportScope] = useState<'FILTERED' | 'ALL'>('FILTERED');
  const [isExportingExcel, setIsExportingExcel] = useState(false);

  // Inline feedback banner
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Category Manager Modal state
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [catName, setCatName] = useState('');
  const [catPrefix, setCatPrefix] = useState('');
  const [catBaseType, setCatBaseType] = useState<AccountType>('ASSET');
  const [catReportPos, setCatReportPos] = useState<ReportPosition>('BALANCE_SHEET');
  const [catDefaultNormal, setCatDefaultNormal] = useState<NormalBalance>('DEBIT');
  const [catError, setCatError] = useState<string | null>(null);

  // Add / Edit Account Modal state
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [accCategoryId, setAccCategoryId] = useState<string>('');
  const [accCode, setAccCode] = useState('');
  const [codeManuallyEdited, setCodeManuallyEdited] = useState(false);
  const [accName, setAccName] = useState('');
  const [accNormal, setAccNormal] = useState<NormalBalance>('DEBIT');
  const [accDescription, setAccDescription] = useState('');
  const [accIsActive, setAccIsActive] = useState(true);
  const [accOpeningBalance, setAccOpeningBalance] = useState<string>('');
  const [accOffsetMode, setAccOffsetMode] = useState<'AUTO' | 'MANUAL'>('AUTO');
  const [accOffsetCode, setAccOffsetCode] = useState<string>('1-1002');
  const [accOpeningDate, setAccOpeningDate] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [accFormError, setAccFormError] = useState<string | null>(null);

  // Pre-posting confirmation preview for creating account
  const [createPreview, setCreatePreview] = useState<JournalConfirmationPreview | null>(null);
  const [pendingCreateParams, setPendingCreateParams] = useState<Parameters<typeof erpService.createAccount>[0] | null>(null);

  // Delete confirmation dialog state
  const [deletingAccount, setDeletingAccount] = useState<Account | null>(null);

  const categories = useMemo<AccountCategory[]>(() => {
    return data.accountCategories && data.accountCategories.length > 0
      ? data.accountCategories
      : erpService.getAccountCategories();
  }, [data.accountCategories]);

  const categoryMap = useMemo(() => {
    const map = new Map<string, AccountCategory>();
    for (const c of categories) map.set(c.id, c);
    return map;
  }, [categories]);

  const txCountByAccount = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const je of data.journalEntries) {
      const seen = new Set<string>();
      for (const l of je.lines) {
        if (!seen.has(l.accountCode)) {
          seen.add(l.accountCode);
          counts[l.accountCode] = (counts[l.accountCode] || 0) + 1;
        }
      }
    }
    return counts;
  }, [data.journalEntries]);

  const summaryStats = useMemo(() => {
    const total = data.chartOfAccounts.length;
    const active = data.chartOfAccounts.filter((a) => a.isActive !== false).length;
    const inactive = total - active;
    return {
      total,
      active,
      inactive,
      categoriesCount: categories.length,
    };
  }, [data.chartOfAccounts, categories.length]);

  const filteredAccounts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...data.chartOfAccounts]
      .sort((a, b) => a.code.localeCompare(b.code))
      .filter((acc) => {
        if (selectedCategoryId !== 'ALL' && acc.categoryId !== selectedCategoryId) {
          return false;
        }
        const active = acc.isActive !== false;
        if (statusFilter === 'ACTIVE' && !active) return false;
        if (statusFilter === 'INACTIVE' && active) return false;
        if (q) {
          const cat = acc.categoryId ? categoryMap.get(acc.categoryId) : undefined;
          const matches =
            acc.code.toLowerCase().includes(q) ||
            acc.name.toLowerCase().includes(q) ||
            (acc.description || '').toLowerCase().includes(q) ||
            (cat?.name || '').toLowerCase().includes(q);
          if (!matches) return false;
        }
        return true;
      });
  }, [data.chartOfAccounts, searchQuery, selectedCategoryId, statusFilter, categoryMap]);

  const groupedSections = useMemo(() => {
    const groups: { category: AccountCategory; accounts: Account[] }[] = [];
    for (const cat of categories) {
      const matched = filteredAccounts.filter((a) => a.categoryId === cat.id);
      if (matched.length > 0) {
        groups.push({ category: cat, accounts: matched });
      }
    }
    const categorizedIds = new Set(categories.map((c) => c.id));
    const uncategorized = filteredAccounts.filter((a) => !a.categoryId || !categorizedIds.has(a.categoryId));
    if (uncategorized.length > 0) {
      groups.push({
        category: {
          id: 'CAT_OTHER',
          name: isId ? 'Akun Lainnya' : 'Other Accounts',
          nameEn: 'Other Accounts',
          prefix: '-',
          baseType: 'ASSET',
          reportPosition: 'BALANCE_SHEET',
          defaultNormal: 'DEBIT',
        },
        accounts: uncategorized,
      });
    }
    return groups;
  }, [categories, filteredAccounts, isId]);

  const activeOffsetOptions = useMemo(() => {
    return [...data.chartOfAccounts]
      .filter((a) => a.isActive !== false && a.code !== accCode.trim())
      .sort((a, b) => a.code.localeCompare(b.code));
  }, [data.chartOfAccounts, accCode]);

  // --- Handlers: Category Modal ---
  const openCategoryModal = () => {
    setCatName('');
    setCatPrefix('');
    setCatBaseType('ASSET');
    setCatReportPos('BALANCE_SHEET');
    setCatDefaultNormal('DEBIT');
    setCatError(null);
    setIsCategoryModalOpen(true);
  };

  const handleCatBaseTypeChange = (type: AccountType) => {
    setCatBaseType(type);
    const meta = BASE_TYPE_LABELS[type];
    setCatReportPos(meta.report);
    setCatDefaultNormal(meta.normal);
  };

  const handleSaveCategory = (e: React.FormEvent) => {
    e.preventDefault();
    setCatError(null);
    try {
      const created = erpService.addAccountCategory({
        name: catName,
        prefix: catPrefix,
        baseType: catBaseType,
        reportPosition: catReportPos,
        defaultNormal: catDefaultNormal,
      });
      setCatName('');
      setCatPrefix('');
      setFeedback({
        type: 'success',
        message: isId
          ? `Kategori baru "${created.name}" (${created.prefix}) berhasil ditambahkan.`
          : `Category "${created.name}" (${created.prefix}) added successfully.`,
      });
      onRefreshData();
    } catch (err) {
      setCatError(err instanceof Error ? err.message : 'Gagal menambah kategori.');
    }
  };

  // --- Handlers: Add / Edit Account Modal ---
  const openAddAccountModal = () => {
    const defaultCat = categories[0];
    const defaultCatId = defaultCat?.id || 'CAT_CURRENT_ASSET';
    const suggested = erpService.suggestNextAccountCode(defaultCatId);
    setEditingAccount(null);
    setAccCategoryId(defaultCatId);
    setAccCode(suggested);
    setCodeManuallyEdited(false);
    setAccName('');
    setAccNormal(defaultCat?.defaultNormal || 'DEBIT');
    setAccDescription('');
    setAccIsActive(true);
    setAccOpeningBalance('');
    setAccOffsetMode('AUTO');
    setAccOffsetCode('1-1002');
    setAccOpeningDate(new Date().toISOString().split('T')[0]);
    setAccFormError(null);
    setIsAccountModalOpen(true);
  };

  const openEditAccountModal = (acc: Account) => {
    setEditingAccount(acc);
    setAccCategoryId(acc.categoryId || categories[0]?.id || 'CAT_CURRENT_ASSET');
    setAccCode(acc.code);
    setCodeManuallyEdited(true);
    setAccName(acc.name);
    setAccNormal(acc.normal);
    setAccDescription(acc.description || '');
    setAccIsActive(acc.isActive !== false);
    setAccOpeningBalance('');
    setAccFormError(null);
    setIsAccountModalOpen(true);
  };

  const handleAccCategoryChange = (catId: string) => {
    setAccCategoryId(catId);
    const cat = categoryMap.get(catId);
    if (!editingAccount && cat) {
      setAccNormal(cat.defaultNormal);
      if (!codeManuallyEdited) {
        setAccCode(erpService.suggestNextAccountCode(catId));
      }
    }
  };

  const handleSuggestCode = () => {
    if (!editingAccount && accCategoryId) {
      setAccCode(erpService.suggestNextAccountCode(accCategoryId));
      setCodeManuallyEdited(false);
    }
  };

  const handleSubmitAccountForm = (e: React.FormEvent) => {
    e.preventDefault();
    setAccFormError(null);

    if (editingAccount) {
      try {
        const updated = erpService.updateAccount({
          code: editingAccount.code,
          name: accName,
          categoryId: accCategoryId,
          normal: accNormal,
          description: accDescription,
          isActive: accIsActive,
        });
        setIsAccountModalOpen(false);
        setFeedback({
          type: 'success',
          message: isId
            ? `Akun ${updated.code} · ${updated.name} berhasil diperbarui.`
            : `Account ${updated.code} · ${updated.name} updated.`,
        });
        onRefreshData();
      } catch (err) {
        setAccFormError(err instanceof Error ? err.message : 'Gagal memperbarui akun.');
      }
      return;
    }

    // Create flow -> validate and trigger confirmation modal
    const numericOpening = accOpeningBalance.trim() ? Number(accOpeningBalance) : 0;
    if (isNaN(numericOpening) || numericOpening < 0) {
      setAccFormError(isId ? 'Nominal saldo awal harus berupa angka >= 0.' : 'Opening balance must be >= 0.');
      return;
    }

    const params: Parameters<typeof erpService.createAccount>[0] = {
      code: accCode.trim(),
      name: accName.trim(),
      categoryId: accCategoryId,
      normal: accNormal,
      description: accDescription.trim() || undefined,
      openingBalance: numericOpening,
      openingOffsetMode: accOffsetMode,
      offsetAccountCode: accOffsetMode === 'MANUAL' ? accOffsetCode : '3-1004',
      openingDate: accOpeningDate,
    };

    try {
      const preview = erpService.previewCreateAccount(params);
      setPendingCreateParams(params);
      setCreatePreview(preview);
    } catch (err) {
      setAccFormError(err instanceof Error ? err.message : 'Data akun baru belum valid.');
    }
  };

  const handleConfirmCreateAccount = () => {
    if (!pendingCreateParams) return;
    try {
      const { account, journalEntry } = erpService.createAccount(pendingCreateParams);
      setCreatePreview(null);
      setPendingCreateParams(null);
      setIsAccountModalOpen(false);
      setFeedback({
        type: 'success',
        message: journalEntry
          ? isId
            ? `Akun baru ${account.code} · ${account.name} berhasil disimpan beserta jurnal saldo awal (${journalEntry.refNo}) dan langsung aktif di seluruh aplikasi.`
            : `Account ${account.code} · ${account.name} created with opening journal ${journalEntry.refNo}.`
          : isId
          ? `Akun baru ${account.code} · ${account.name} berhasil disimpan dan langsung aktif di seluruh dropdown & Buku Besar.`
          : `Account ${account.code} · ${account.name} saved and synced across the app.`,
      });
      onRefreshData();
    } catch (err) {
      setCreatePreview(null);
      setAccFormError(err instanceof Error ? err.message : 'Gagal menyimpan akun.');
    }
  };

  const handleToggleStatus = (acc: Account) => {
    setFeedback(null);
    try {
      const updated = erpService.toggleAccountStatus(acc.code);
      setFeedback({
        type: 'success',
        message: isId
          ? `Status akun ${updated.code} · ${updated.name} diubah menjadi ${updated.isActive !== false ? 'Aktif' : 'Nonaktif'}.`
          : `Account ${updated.code} status set to ${updated.isActive !== false ? 'Active' : 'Inactive'}.`,
      });
      onRefreshData();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Gagal mengubah status akun.',
      });
    }
  };

  const handleConfirmDeleteAccount = () => {
    if (!deletingAccount) return;
    try {
      erpService.deleteUnusedAccount(deletingAccount.code);
      setFeedback({
        type: 'success',
        message: isId
          ? `Akun kustom ${deletingAccount.code} · ${deletingAccount.name} berhasil dihapus.`
          : `Custom account ${deletingAccount.code} deleted.`,
      });
      setDeletingAccount(null);
      onRefreshData();
    } catch (err) {
      setDeletingAccount(null);
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Gagal menghapus akun.',
      });
    }
  };

  const handleExtractCoaExcel = async () => {
    setFeedback(null);
    if (!canExportExcel) {
      setFeedback({
        type: 'error',
        message: isId
          ? 'Izin Extract ke Excel belum aktif untuk akun Anda. Hubungi Pemilik di menu Pengguna & Hak Akses.'
          : 'Excel export permission is locked for your account.',
      });
      return;
    }

    try {
      setIsExportingExcel(true);
      const dataset = erpService.buildChartOfAccountsExportDataset(
        exportScope === 'FILTERED'
          ? {
              scope: 'FILTERED',
              categoryId: selectedCategoryId,
              statusFilter,
              searchQuery,
            }
          : { scope: 'ALL' },
        language
      );

      if (dataset.totalAccounts === 0) {
        setFeedback({
          type: 'error',
          message: isId
            ? 'Tidak ada akun pada filter saat ini untuk diextract. Ubah cakupan ke "Semua Akun" atau reset filter.'
            : 'No accounts match the active filter. Switch scope to "All Accounts" or clear filters.',
        });
        return;
      }

      const result = await downloadChartOfAccountsExcel(dataset, language);
      setFeedback({
        type: 'success',
        message: isId
          ? `File Excel Bagan Akun "${result.filename}" berhasil diextract (${result.accountCount} akun dalam ${result.groupCount} kategori beserta subtotal & saldo terkini).`
          : `Chart of Accounts Excel "${result.filename}" extracted (${result.accountCount} accounts across ${result.groupCount} categories with subtotals).`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Gagal membuat file Excel Bagan Akun.',
      });
    } finally {
      setIsExportingExcel(false);
    }
  };

  const selectedCategoryObj = categoryMap.get(accCategoryId);
  const editingTxCount = editingAccount ? txCountByAccount[editingAccount.code] || 0 : 0;

  const renderAccountRow = (acc: Account) => {
    const balObj = accountBalances[acc.code];
    const balance = balObj ? balObj.balance : 0;
    const cat = acc.categoryId ? categoryMap.get(acc.categoryId) : undefined;
    const txCount = txCountByAccount[acc.code] || 0;
    const isActive = acc.isActive !== false;
    const isContra = Boolean(cat && acc.normal !== cat.defaultNormal);
    const canDelete = !acc.isSystem && txCount === 0;

    return (
      <tr
        key={acc.code}
        className={`hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors ${
          !isActive ? 'opacity-65 bg-slate-50/40 dark:bg-slate-900/40' : ''
        }`}
      >
        <td className="py-3 px-4 font-mono tabular-nums font-bold text-slate-900 dark:text-white whitespace-nowrap">
          {acc.code}
        </td>
        <td className="py-3 px-4">
          <div className="font-semibold text-slate-900 dark:text-white leading-snug">
            {acc.name}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
            {acc.description && <span>{acc.description}</span>}
            {acc.singleEntryLabel && (
              <span className="text-blue-600 dark:text-blue-400 font-medium">
                {isId ? 'Pos Single-Entry:' : 'Single-Entry:'} {acc.singleEntryGroup} &middot; {acc.singleEntryLabel}
              </span>
            )}
            <span className="text-slate-400 dark:text-slate-500">
              {acc.isSystem ? (isId ? 'Sistem' : 'System') : (isId ? 'Kustom' : 'Custom')} &middot;{' '}
              {txCount} {isId ? 'jurnal' : 'entries'}
            </span>
          </div>
        </td>
        <td className="py-3 px-4 text-xs text-slate-700 dark:text-slate-300">
          <div>{cat ? cat.name : acc.type}</div>
          {cat && (
            <div className="text-[11px] text-slate-400 dark:text-slate-500">
              {cat.reportPosition === 'BALANCE_SHEET'
                ? isId
                  ? 'Posisi Keuangan'
                  : 'Balance Sheet'
                : isId
                ? 'Laba Rugi'
                : 'Income Statement'}
            </div>
          )}
        </td>
        <td className="py-3 px-4 text-center whitespace-nowrap">
          <span className="font-mono text-[11px] font-semibold text-slate-700 dark:text-slate-300">
            {acc.normal === 'DEBIT' ? (isId ? 'Debet' : 'Debit') : (isId ? 'Kredit' : 'Credit')}
          </span>
          {isContra && (
            <div className="text-[10px] text-amber-700 dark:text-amber-400 font-medium">
              {isId ? 'Akun Kontra' : 'Contra'}
            </div>
          )}
        </td>
        <td className="py-3 px-4 text-center whitespace-nowrap">
          <span
            className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold ${
              isActive
                ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/70'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700'
            }`}
          >
            {isActive ? (isId ? 'Aktif' : 'Active') : (isId ? 'Nonaktif' : 'Inactive')}
          </span>
        </td>
        <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-slate-900 dark:text-white whitespace-nowrap">
          {formatCurrency(balance)}
        </td>
        <td className="py-3 px-4 whitespace-nowrap">
          <div className="flex items-center justify-center gap-1">
            {canEditCOA && (
              <>
                <button
                  type="button"
                  onClick={() => openEditAccountModal(acc)}
                  className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
                  title={isId ? 'Edit Akun' : 'Edit Account'}
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleStatus(acc)}
                  className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                    isActive
                      ? 'text-slate-500 dark:text-slate-400 hover:bg-amber-50 dark:hover:bg-amber-950/50 hover:text-amber-600 dark:hover:text-amber-400'
                      : 'text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/50'
                  }`}
                  title={isActive ? (isId ? 'Nonaktifkan Akun' : 'Deactivate') : (isId ? 'Aktifkan Akun' : 'Activate')}
                >
                  <Power className="w-3.5 h-3.5" />
                </button>
                {canDelete && (
                  <button
                    type="button"
                    onClick={() => setDeletingAccount(acc)}
                    className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 hover:text-rose-700 transition-colors cursor-pointer"
                    title={isId ? 'Hapus Akun Kustom' : 'Delete Unused Custom Account'}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </>
            )}
            <button
              type="button"
              onClick={() => onNavigateToLedger(acc.code)}
              className="ml-1 px-2 py-1 text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 rounded-lg inline-flex items-center gap-1 transition-colors cursor-pointer"
              title={isId ? 'Buka Buku Besar Akun' : 'Open General Ledger'}
            >
              <span>{isId ? 'Buku Besar' : 'Ledger'}</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </td>
      </tr>
    );
  };

  return (
    <div className="space-y-4">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white dark:bg-slate-900 rounded-xl p-4 border border-slate-200 dark:border-slate-800">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {isId ? 'Total Akun Terdaftar' : 'Total Registered Accounts'}
          </div>
          <div className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1">
            {summaryStats.total}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-xl p-4 border border-slate-200 dark:border-slate-800">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {isId ? 'Akun Aktif' : 'Active Accounts'}
          </div>
          <div className="text-xl font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400 mt-1">
            {summaryStats.active}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-xl p-4 border border-slate-200 dark:border-slate-800">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {isId ? 'Akun Nonaktif' : 'Inactive Accounts'}
          </div>
          <div className="text-xl font-bold font-mono tabular-nums text-slate-600 dark:text-slate-300 mt-1">
            {summaryStats.inactive}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-xl p-4 border border-slate-200 dark:border-slate-800">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {isId ? 'Kategori Akun' : 'Account Categories'}
          </div>
          <div className="text-xl font-bold font-mono tabular-nums text-blue-700 dark:text-blue-400 mt-1">
            {summaryStats.categoriesCount}
          </div>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`flex items-start justify-between gap-3 p-3.5 rounded-xl border text-xs ${
            feedback.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/70 text-emerald-900 dark:text-emerald-200'
              : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800/70 text-rose-900 dark:text-rose-200'
          }`}
        >
          <div className="flex items-start gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            )}
            <span className="font-medium leading-relaxed">{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main COA Card */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        {/* Header & Filter Bar */}
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {isId ? 'Bagan Akun Standar (Chart of Accounts)' : 'Standard Chart of Accounts (COA)'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {isId
                  ? 'Daftar akun aktif SAK EMKM yang tersinkronisasi ke seluruh form input, Buku Besar, Laporan Keuangan, dan Extract Excel.'
                  : 'Active SAK EMKM accounts synced across input forms, General Ledger, Financial Reports, and Excel Export.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {canExportExcel ? (
                <div className="inline-flex items-center rounded-lg border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/30 p-0.5">
                  <select
                    value={exportScope}
                    onChange={(e) => setExportScope(e.target.value as 'FILTERED' | 'ALL')}
                    aria-label={isId ? 'Cakupan Extract Excel Bagan Akun' : 'COA Excel Export Scope'}
                    className="bg-transparent text-xs font-semibold text-emerald-900 dark:text-emerald-200 pl-2 pr-1.5 py-1 focus:outline-none cursor-pointer"
                  >
                    <option value="FILTERED" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
                      {isId
                        ? `Sesuai Filter (${filteredAccounts.length})`
                        : `Filtered (${filteredAccounts.length})`}
                    </option>
                    <option value="ALL" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
                      {isId
                        ? `Semua Akun (${data.chartOfAccounts.length})`
                        : `All Accounts (${data.chartOfAccounts.length})`}
                    </option>
                  </select>
                  <button
                    type="button"
                    onClick={handleExtractCoaExcel}
                    disabled={isExportingExcel}
                    className="px-3 py-1 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-md inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    <span>
                      {isExportingExcel
                        ? isId
                          ? 'Memproses...'
                          : 'Exporting...'
                        : 'Extract Excel (.xlsx)'}
                    </span>
                  </button>
                </div>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg whitespace-nowrap shrink-0">
                  <Lock className="w-3.5 h-3.5" />
                  <span>{isId ? 'Extract Excel Terkunci' : 'Excel Export Locked'}</span>
                </span>
              )}

              {canEditCOA ? (
                <>
                  <button
                    type="button"
                    onClick={openCategoryModal}
                    className="px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-lg inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <FolderPlus className="w-3.5 h-3.5" />
                    <span>{isId ? 'Kelola Kategori' : 'Manage Categories'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={openAddAccountModal}
                    className="px-3.5 py-1.5 text-xs font-bold text-white bg-[#ED1C24] hover:bg-[#C81018] rounded-lg inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{isId ? 'Tambah Akun Baru' : 'Add New Account'}</span>
                  </button>
                </>
              ) : (
                <span className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                  {isId ? 'Mode Baca Saja (Edit COA Khusus Pemilik)' : 'Read-Only Mode (COA Edits Owner-Only)'}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <div className="relative min-w-[210px] flex-1 sm:flex-initial">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={isId ? 'Cari kode atau nama akun...' : 'Search code or account name...'}
                  className="w-full sm:w-60 pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-blue-500 text-slate-900 dark:text-white"
                />
              </div>
              <select
                value={selectedCategoryId}
                onChange={(e) => setSelectedCategoryId(e.target.value)}
                className="text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-800 dark:text-slate-200 font-medium focus:outline-blue-500"
              >
                <option value="ALL">{isId ? 'Semua Kategori Akun' : 'All Categories'}</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.prefix} &middot; {cat.name}
                  </option>
                ))}
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'ALL' | 'ACTIVE' | 'INACTIVE')}
                className="text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-800 dark:text-slate-200 font-medium focus:outline-blue-500"
              >
                <option value="ALL">{isId ? 'Semua Status' : 'All Statuses'}</option>
                <option value="ACTIVE">{isId ? 'Aktif Saja' : 'Active Only'}</option>
                <option value="INACTIVE">{isId ? 'Nonaktif Saja' : 'Inactive Only'}</option>
              </select>
            </div>

            <div className="flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setViewMode('GROUPED')}
                className={`px-2.5 py-1 text-[11px] font-semibold rounded-md inline-flex items-center gap-1 cursor-pointer transition-colors ${
                  viewMode === 'GROUPED'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <Layers className="w-3 h-3" />
                <span>{isId ? 'Per Kategori' : 'Grouped'}</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('FLAT')}
                className={`px-2.5 py-1 text-[11px] font-semibold rounded-md inline-flex items-center gap-1 cursor-pointer transition-colors ${
                  viewMode === 'FLAT'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <List className="w-3 h-3" />
                <span>{isId ? 'Tabel Datar' : 'Flat Table'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Table Content */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-700 text-[11px] uppercase tracking-wider">
                <th className="py-3 px-4 w-28">{isId ? 'Kode Akun' : 'Code'}</th>
                <th className="py-3 px-4">{isId ? 'Nama Akun' : 'Account Name'}</th>
                <th className="py-3 px-4 w-48">{isId ? 'Kategori Akun' : 'Category'}</th>
                <th className="py-3 px-4 text-center w-28">{isId ? 'Saldo Normal' : 'Normal'}</th>
                <th className="py-3 px-4 text-center w-24">{isId ? 'Status' : 'Status'}</th>
                <th className="py-3 px-4 text-right w-40">{isId ? 'Saldo Terkini' : 'Current Balance'}</th>
                <th className="py-3 px-4 text-center w-44">{isId ? 'Aksi' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
              {filteredAccounts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400 dark:text-slate-500">
                    {isId
                      ? 'Tidak ada akun yang cocok dengan filter pencarian Anda.'
                      : 'No accounts match your filter criteria.'}
                  </td>
                </tr>
              ) : viewMode === 'FLAT' ? (
                filteredAccounts.map((acc) => renderAccountRow(acc))
              ) : (
                groupedSections.map((section) => (
                  <React.Fragment key={section.category.id}>
                    <tr className="bg-slate-100/70 dark:bg-slate-800/60 border-y border-slate-200 dark:border-slate-700">
                      <td colSpan={7} className="py-2 px-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300">
                              {section.category.prefix}
                            </span>
                            <span className="font-bold text-xs text-slate-900 dark:text-white">
                              {section.category.name}
                            </span>
                            <span className="text-[11px] text-slate-500 dark:text-slate-400">
                              &middot;{' '}
                              {section.category.reportPosition === 'BALANCE_SHEET'
                                ? isId
                                  ? 'Laporan Posisi Keuangan'
                                  : 'Balance Sheet'
                                : isId
                                ? 'Laporan Laba Rugi'
                                : 'Income Statement'}
                            </span>
                          </div>
                          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                            {section.accounts.length} {isId ? 'akun' : 'accounts'}
                          </span>
                        </div>
                      </td>
                    </tr>
                    {section.accounts.map((acc) => renderAccountRow(acc))}
                  </React.Fragment>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Governance Note Footer */}
        <div className="px-4 py-3 bg-slate-50/70 dark:bg-slate-800/40 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
          <ShieldCheck className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
          <span>
            {isId
              ? 'Perlindungan Data Akuntansi: Akun bawaan sistem dan akun yang sudah memiliki histori jurnal tidak dapat dihapus secara permanen agar jejak audit Buku Besar tetap utuh (gunakan Nonaktifkan).'
              : 'Audit Trail Protection: System accounts and accounts with posted journals cannot be deleted; use Deactivate instead.'}
          </span>
        </div>
      </div>

      {/* MODAL 1: KELOLA & TAMBAH KATEGORI AKUN */}
      {isCategoryModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden my-6">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {isId ? 'Kelola & Tambah Kategori Akun' : 'Manage & Add Account Categories'}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {isId
                    ? 'Atur pengelompokan akun, awalan kode (prefix), dan posisi laporan keuangan.'
                    : 'Organize account groupings, code prefixes, and financial statement positions.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsCategoryModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5 max-h-[78vh] overflow-y-auto">
              <form onSubmit={handleSaveCategory} className="space-y-4 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40">
                <div className="text-xs font-bold text-slate-900 dark:text-white">
                  {isId ? 'Tambah Kategori / Sub-Kategori Baru' : 'Add New Category'}
                </div>

                {catError && (
                  <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
                    {catError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      {isId ? 'Nama Kategori *' : 'Category Name *'}
                    </label>
                    <input
                      type="text"
                      required
                      value={catName}
                      onChange={(e) => setCatName(e.target.value)}
                      placeholder={isId ? 'Misal: Aset Lainnya / Beban Pemasaran' : 'e.g. Other Assets'}
                      className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      {isId ? 'Kode Awalan (Prefix) *' : 'Code Prefix *'}
                    </label>
                    <input
                      type="text"
                      required
                      value={catPrefix}
                      onChange={(e) => setCatPrefix(e.target.value)}
                      placeholder={isId ? 'Contoh: 1-3 atau 6-2' : 'e.g. 1-3 or 6-2'}
                      className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      {isId ? 'Tipe Akun Dasar' : 'Base Account Type'}
                    </label>
                    <select
                      value={catBaseType}
                      onChange={(e) => handleCatBaseTypeChange(e.target.value as AccountType)}
                      className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-blue-500"
                    >
                      {(Object.keys(BASE_TYPE_LABELS) as AccountType[]).map((tKey) => (
                        <option key={tKey} value={tKey}>
                          {isId ? BASE_TYPE_LABELS[tKey].id : BASE_TYPE_LABELS[tKey].en}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                        {isId ? 'Posisi Laporan' : 'Report Position'}
                      </label>
                      <select
                        value={catReportPos}
                        onChange={(e) => setCatReportPos(e.target.value as ReportPosition)}
                        className="w-full px-2.5 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-blue-500"
                      >
                        <option value="BALANCE_SHEET">{isId ? 'Posisi Keuangan' : 'Balance Sheet'}</option>
                        <option value="INCOME_STATEMENT">{isId ? 'Laba Rugi' : 'Income Statement'}</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                        {isId ? 'Saldo Normal' : 'Default Normal'}
                      </label>
                      <select
                        value={catDefaultNormal}
                        onChange={(e) => setCatDefaultNormal(e.target.value as NormalBalance)}
                        className="w-full px-2.5 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-blue-500"
                      >
                        <option value="DEBIT">{isId ? 'Debet' : 'Debit'}</option>
                        <option value="CREDIT">{isId ? 'Kredit' : 'Credit'}</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-bold text-white bg-[#ED1C24] hover:bg-[#C81018] rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{isId ? 'Simpan Kategori Baru' : 'Save Category'}</span>
                  </button>
                </div>
              </form>

              <div>
                <div className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-2">
                  {isId ? `Daftar Kategori Aktif (${categories.length})` : `Active Categories (${categories.length})`}
                </div>
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700 text-[11px]">
                      <tr>
                        <th className="py-2 px-3">Prefix</th>
                        <th className="py-2 px-3">{isId ? 'Nama Kategori' : 'Category'}</th>
                        <th className="py-2 px-3">{isId ? 'Tipe Dasar' : 'Base Type'}</th>
                        <th className="py-2 px-3">{isId ? 'Posisi Laporan' : 'Report'}</th>
                        <th className="py-2 px-3 text-center">{isId ? 'Normal' : 'Normal'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                      {categories.map((cat) => (
                        <tr key={cat.id}>
                          <td className="py-2 px-3 font-mono font-bold text-slate-900 dark:text-white">
                            {cat.prefix}
                          </td>
                          <td className="py-2 px-3 font-medium">
                            {cat.name}{' '}
                            {!cat.isSystem && (
                              <span className="text-[10px] text-blue-600 dark:text-blue-400 font-semibold">
                                ({isId ? 'Kustom' : 'Custom'})
                              </span>
                            )}
                          </td>
                          <td className="py-2 px-3 text-[11px] font-mono">{cat.baseType}</td>
                          <td className="py-2 px-3 text-[11px]">
                            {cat.reportPosition === 'BALANCE_SHEET'
                              ? isId
                                ? 'Posisi Keuangan'
                                : 'Balance Sheet'
                              : isId
                              ? 'Laba Rugi'
                              : 'Income Statement'}
                          </td>
                          <td className="py-2 px-3 text-center text-[11px] font-mono">
                            {cat.defaultNormal === 'DEBIT' ? (isId ? 'Debet' : 'Debit') : (isId ? 'Kredit' : 'Credit')}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: TAMBAH / EDIT AKUN */}
      {isAccountModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden my-6">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {editingAccount
                    ? isId
                      ? `Edit Akun ${editingAccount.code}`
                      : `Edit Account ${editingAccount.code}`
                    : isId
                    ? 'Tambah Akun Baru ke Bagan Akun (COA)'
                    : 'Add New Account to Chart of Accounts'}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {editingAccount
                    ? isId
                      ? 'Perbarui nama, kategori, deskripsi, atau status aktif akun.'
                      : 'Update account name, category, description, or active status.'
                    : isId
                    ? 'Gunakan format kode 1-XXXX / X-XXXX. Akun baru langsung tersedia di seluruh aplikasi.'
                    : 'Uses X-XXXX code format. New accounts sync across all dropdowns and ledgers.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAccountModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitAccountForm} className="p-6 space-y-4 max-h-[78vh] overflow-y-auto">
              {accFormError && (
                <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
                  <span>{accFormError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isId ? 'Kategori Akun *' : 'Account Category *'}
                </label>
                <select
                  value={accCategoryId}
                  onChange={(e) => handleAccCategoryChange(e.target.value)}
                  disabled={Boolean(editingAccount && editingTxCount > 0)}
                  className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-blue-500 disabled:opacity-60"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.prefix} &middot; {cat.name} ({cat.baseType})
                    </option>
                  ))}
                </select>
                {editingAccount && editingTxCount > 0 && (
                  <p className="text-[11px] text-amber-700 dark:text-amber-400 mt-1">
                    {isId
                      ? `Kategori dasar & saldo normal dikunci karena akun sudah dipakai pada ${editingTxCount} jurnal transaksi.`
                      : `Base category & normal balance locked because this account has ${editingTxCount} journal entries.`}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isId ? 'Kode Akun (X-XXXX) *' : 'Account Code (X-XXXX) *'}
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      required
                      value={accCode}
                      disabled={Boolean(editingAccount)}
                      onChange={(e) => {
                        setAccCode(e.target.value);
                        setCodeManuallyEdited(true);
                      }}
                      placeholder="1-1009"
                      className="w-full px-3 py-2 text-xs font-mono font-bold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-blue-500 disabled:opacity-60"
                    />
                    {!editingAccount && (
                      <button
                        type="button"
                        onClick={handleSuggestCode}
                        className="px-2.5 py-2 text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-lg shrink-0 inline-flex items-center gap-1 cursor-pointer"
                        title={isId ? 'Sarankan kode otomatis' : 'Suggest next code'}
                      >
                        <Wand2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isId ? 'Saldo Normal *' : 'Normal Balance *'}
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(['DEBIT', 'CREDIT'] as NormalBalance[]).map((n) => (
                      <button
                        key={n}
                        type="button"
                        disabled={Boolean(editingAccount && editingTxCount > 0)}
                        onClick={() => setAccNormal(n)}
                        className={`py-2 px-3 text-xs font-semibold rounded-lg border transition-colors cursor-pointer disabled:opacity-60 ${
                          accNormal === n
                            ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 border-slate-900 dark:border-amber-500'
                            : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
                        }`}
                      >
                        {n === 'DEBIT' ? (isId ? 'Debet' : 'Debit') : (isId ? 'Kredit' : 'Credit')}
                      </button>
                    ))}
                  </div>
                  {selectedCategoryObj && accNormal !== selectedCategoryObj.defaultNormal && (
                    <p className="text-[11px] text-amber-700 dark:text-amber-400 mt-1">
                      {isId
                        ? 'Berbeda dari default kategori: dicatat sebagai Akun Kontra.'
                        : 'Differs from category default: treated as Contra Account.'}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isId ? 'Nama Akun *' : 'Account Name *'}
                </label>
                <input
                  type="text"
                  required
                  value={accName}
                  onChange={(e) => setAccName(e.target.value)}
                  placeholder={
                    isId ? 'Contoh: Rekening Bank Mandiri / Beban Iklan Marketplace' : 'e.g. Bank Mandiri / Marketing Expense'
                  }
                  className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isId ? 'Keterangan / Deskripsi (Opsional)' : 'Description (Optional)'}
                </label>
                <textarea
                  rows={2}
                  value={accDescription}
                  onChange={(e) => setAccDescription(e.target.value)}
                  placeholder={isId ? 'Penjelasan penggunaan akun dalam operasional toko...' : 'Notes on how this account is used...'}
                  className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-blue-500"
                />
              </div>

              {editingAccount ? (
                <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={accIsActive}
                    onChange={(e) => setAccIsActive(e.target.checked)}
                    className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <div>
                    <div className="text-xs font-semibold text-slate-900 dark:text-white">
                      {isId ? 'Akun Aktif' : 'Active Account'}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {isId
                        ? 'Akun nonaktif disembunyikan dari form transaksi baru tetapi tetap tampil di histori Buku Besar.'
                        : 'Inactive accounts are hidden from new transaction forms while preserving ledger history.'}
                    </div>
                  </div>
                </label>
              ) : (
                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isId ? 'Saldo Awal (Rp, Opsional)' : 'Opening Balance (Rp, Optional)'}
                      </label>
                      <input
                        type="number"
                        min={0}
                        step="1"
                        value={accOpeningBalance}
                        onChange={(e) => setAccOpeningBalance(e.target.value)}
                        placeholder="0"
                        className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isId ? 'Tanggal Saldo Awal' : 'Opening Balance Date'}
                      </label>
                      <input
                        type="date"
                        value={accOpeningDate}
                        onChange={(e) => setAccOpeningDate(e.target.value)}
                        className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-blue-500"
                      />
                    </div>
                  </div>

                  {Number(accOpeningBalance) > 0 && (
                    <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-slate-700">
                      <div className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                        {isId ? 'Penyeimbang Neraca untuk Saldo Awal' : 'Balance Sheet Offset Method'}
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setAccOffsetMode('AUTO')}
                          className={`py-2 px-3 text-xs font-semibold rounded-lg border text-left transition-colors cursor-pointer ${
                            accOffsetMode === 'AUTO'
                              ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 border-slate-900 dark:border-amber-500'
                              : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          <div>{isId ? 'Otomatis' : 'Automatic'}</div>
                          <div className="text-[10px] opacity-80">3-1004 Ekuitas Saldo Awal</div>
                        </button>
                        <button
                          type="button"
                          onClick={() => setAccOffsetMode('MANUAL')}
                          className={`py-2 px-3 text-xs font-semibold rounded-lg border text-left transition-colors cursor-pointer ${
                            accOffsetMode === 'MANUAL'
                              ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 border-slate-900 dark:border-amber-500'
                              : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          <div>{isId ? 'Manual' : 'Manual'}</div>
                          <div className="text-[10px] opacity-80">
                            {isId ? 'Pilih akun lawan sendiri' : 'Pick offset account'}
                          </div>
                        </button>
                      </div>

                      {accOffsetMode === 'MANUAL' && (
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                            {isId ? 'Pilih Akun Lawan Penyeimbang' : 'Select Offset Account'}
                          </label>
                          <select
                            value={accOffsetCode}
                            onChange={(e) => setAccOffsetCode(e.target.value)}
                            className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-blue-500"
                          >
                            {activeOffsetOptions.map((opt) => (
                              <option key={opt.code} value={opt.code}>
                                {opt.code} &middot; {opt.name} ({opt.type})
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAccountModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
                >
                  {isId ? 'Batal' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-[#ED1C24] hover:bg-[#C81018] rounded-lg cursor-pointer"
                >
                  {editingAccount
                    ? isId
                      ? 'Simpan Perubahan'
                      : 'Save Changes'
                    : isId
                    ? 'Tinjau & Simpan Akun'
                    : 'Review & Save Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Pre-Posting Confirmation Modal for New Account */}
      <TransactionConfirmationModal
        isOpen={Boolean(createPreview)}
        preview={createPreview}
        onCancel={() => {
          setCreatePreview(null);
          setPendingCreateParams(null);
        }}
        onConfirm={handleConfirmCreateAccount}
        confirmLabel={isId ? 'Konfirmasi & Simpan ke Bagan Akun' : 'Confirm & Save Account'}
      />

      {/* Delete Unused Custom Account Dialog */}
      <ConfirmDialog
        isOpen={Boolean(deletingAccount)}
        title={isId ? 'Hapus Akun Kustom' : 'Delete Custom Account'}
        message={
          deletingAccount
            ? isId
              ? `Apakah Anda yakin ingin menghapus akun "${deletingAccount.code} · ${deletingAccount.name}" secara permanen? Tindakan ini hanya diizinkan karena akun belum memiliki transaksi.`
              : `Are you sure you want to permanently delete "${deletingAccount.code} · ${deletingAccount.name}"?`
            : ''
        }
        confirmLabel={isId ? 'Ya, Hapus Akun' : 'Yes, Delete'}
        variant="danger"
        onConfirm={handleConfirmDeleteAccount}
        onCancel={() => setDeletingAccount(null)}
      />
    </div>
  );
};
