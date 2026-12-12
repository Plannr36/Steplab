import {
  ERPData,
  Account,
  AccountCategory,
  AccountType,
  NormalBalance,
  ReportPosition,
  Product,
  InventoryBatch,
  SalesOrder,
  JournalEntry,
  FIFOAllocationResult,
  FIFOLayerAllocation,
  AccountBalance,
  FinancialStatements,
  LedgerEntry,
  ExpenseRecord,
  ExpensePaymentSource,
  CapitalRecord,
  ShoeCareService,
  AssetCategory,
  DepreciationMethod,
  FixedAssetRecord,
  PrepaidInsurancePolicy,
  AssetCapitalizedCosts,
  PettyCashMethod,
  PettyCashConfig,
  PettyCashTransaction,
  JournalConfirmationPreview,
  ReceivableInvoice,
  WriteOffMethod,
  AgingBucketKey,
  AgingBucketRow,
  AllowanceProvisionRecord,
  DiscountAnalysisRecord,
  JournalLine,
  Customer,
  ExcelTxTypeFilter,
  ExcelExportFilterOptions,
  LedgerExportTxRow,
  LedgerExportAccountBlock,
  GeneralLedgerExportDataset,
  InventoryMutationExportRow,
  InventoryCogsExportDataset,
  ChartOfAccountsExportOptions,
  ChartOfAccountsExportRow,
  ChartOfAccountsExportGroup,
  ChartOfAccountsTypeSummaryRow,
  ChartOfAccountsExportDataset,
  FIFOCardEvent,
  FIFOCardLayer,
  FIFOCardEventBlock,
  FIFOCardFlatRow,
  FIFOCardResult,
  DiscountInputMode,
  PayableInvoice,
  PayablePaymentType,
  PurchaseOrderRecord,
  UserRole,
  UserAccount,
  PermissionKey,
  StaffPermissionPolicy,
  SingleEntryTransaction,
  SingleEntryConvertedJournal,
  Vendor,
  ValuationMethod,
  CustomerTier,
  PurchaseReturnRecord,
  SalesReturnRecord,
  UnifiedStockMutationRow,
  JournalCategory,
  ChronologicalEventRow,
  PettyCashFundingRequest,
  PettyCashFundingRequestType,
  CalkCustomNote,
  CalkNoteSection,
  CalkSubTable,
  FinancialStatementsCalkDataset,
  EmkmBusinessProcessReportDataset,
  EmkmCoaRow,
  EmkmEventLedgerAccountBlock,
  EmkmEventRow,
  EmkmProcessedEvent,
  EmkmStatementNoteLine,
  EmkmBackCoverAuthor,
} from '../types/erp';
import { STEPLAB_SEED_VERSION, buildChronologicalSeedState } from './masterSeedEngine';

const STORAGE_KEY = 'SOL_LANGKAH_ERP_DATA_V1';
const SESSION_KEY = 'SOL_LANGKAH_AUTH_SESSION_V1';

export function formatUserRoleLabel(
  role?: UserRole,
  language: 'id' | 'en' = 'id'
): string {
  if (role === 'OWNER') return language === 'id' ? 'Pemilik' : 'Owner';
  if (role === 'TREASURER') return language === 'id' ? 'Bendahara' : 'Treasurer';
  if (role === 'BUYER') return language === 'id' ? 'Pembeli' : 'Buyer';
  return language === 'id' ? 'Karyawan' : 'Staff';
}

export function getDefaultUsers(): UserAccount[] {
  return [
    {
      id: 'USR-OWNER-01',
      name: 'Hafizh Fadhlurrohman',
      username: 'pemilik@steplab.id',
      password: 'owner123',
      role: 'OWNER',
      jobTitle: 'Pemilik Usaha (Admin Penuh)',
      isActive: true,
      isSystemDefault: true,
      createdAt: '2026-10-01',
    },
    {
      id: 'USR-TREASURER-01',
      name: 'Nadia Kusuma',
      username: 'bendahara@steplab.id',
      password: 'bendahara123',
      role: 'TREASURER',
      jobTitle: 'Bendahara Keuangan',
      isActive: true,
      isSystemDefault: true,
      createdAt: '2026-10-01',
    },
    {
      id: 'USR-STAFF-01',
      name: 'Raka Pratama',
      username: 'kasir@steplab.id',
      password: 'staff123',
      role: 'STAFF',
      jobTitle: 'Kasir & Teknisi Cuci Sepatu',
      isActive: true,
      isSystemDefault: true,
      createdAt: '2026-10-01',
    },
    {
      id: 'USR-STAFF-02',
      name: 'Sinta Maharani',
      username: 'gudang@steplab.id',
      password: 'gudang123',
      role: 'STAFF',
      jobTitle: 'Staf Gudang & Stok FIFO',
      isActive: true,
      isSystemDefault: false,
      createdAt: '2026-10-05',
    },
    {
      id: 'USR-BUYER-01',
      name: 'Bagas Ramadhan',
      username: 'pembeli@steplab.id',
      password: 'buyer123',
      role: 'BUYER',
      jobTitle: 'Pelanggan Terdaftar STEPLAB',
      linkedCustomerId: 'C15',
      phone: '0821-4455-8800',
      address: 'Jl. Rawamangun Muka No. 14, Jakarta Timur',
      isActive: true,
      isSystemDefault: true,
      createdAt: '2026-10-05',
    },
  ];
}

export function getDefaultStaffPermissions(): StaffPermissionPolicy {
  return {
    allowStaffViewReports: false,
    allowStaffExportExcel: false,
    allowStaffViewCOAReadOnly: false,
    allowStaffManageReceivableSensitive: false,
    allowStaffManagePayablesAndBonds: false,
    allowStaffManageAssetsAndPayroll: false,
    allowStaffManageCapitalEquity: false,
    allowStaffManualJournalAndVoid: false,
  };
}

function applyDefaultActorStamps(data: ERPData): void {
  const staffEntries = new Set(['JE-0003', 'JE-0004', 'JE-0012', 'JE-0013']);
  for (const je of data.journalEntries || []) {
    if (!je.createdByName) {
      if (je.id === 'JE-0004') {
        je.createdByUserId = 'USR-STAFF-01';
        je.createdByName = 'Raka Pratama';
        je.createdByRole = 'STAFF';
      } else if (staffEntries.has(je.id)) {
        je.createdByUserId = 'USR-STAFF-02';
        je.createdByName = 'Sinta Maharani';
        je.createdByRole = 'STAFF';
      } else {
        je.createdByUserId = 'USR-OWNER-01';
        je.createdByName = 'Hafizh Fadhlurrohman';
        je.createdByRole = 'OWNER';
      }
    }
  }
  for (const so of data.salesOrders || []) {
    if (!so.createdByName) {
      if (so.invoiceNo === 'INV-2026-002') {
        so.createdByUserId = 'USR-STAFF-01';
        so.createdByName = 'Raka Pratama';
        so.createdByRole = 'STAFF';
      } else {
        so.createdByUserId = 'USR-STAFF-02';
        so.createdByName = 'Sinta Maharani';
        so.createdByRole = 'STAFF';
      }
    }
  }
  for (const po of data.purchaseOrders || []) {
    if (!po.createdByName) {
      po.createdByUserId = 'USR-STAFF-02';
      po.createdByName = 'Sinta Maharani';
      po.createdByRole = 'STAFF';
    }
  }
  for (const pc of data.pettyCashTransactions || []) {
    if (!pc.createdByName) {
      if (pc.type === 'EXPENSE') {
        pc.createdByUserId = 'USR-STAFF-01';
        pc.createdByName = 'Raka Pratama';
        pc.createdByRole = 'STAFF';
      } else {
        pc.createdByUserId = 'USR-OWNER-01';
        pc.createdByName = 'Hafizh Fadhlurrohman';
        pc.createdByRole = 'OWNER';
      }
    }
  }
}

export function formatRupiah(amount: number): string {
  const isNegative = amount < 0;
  const abs = Math.abs(Math.round(amount));
  const formatted = 'Rp ' + abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return isNegative ? `(${formatted})` : formatted;
}

export function formatDate(isoStr: string): string {
  if (!isoStr) return '-';
  const parts = isoStr.split('T')[0].split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return isoStr;
}

const INDO_MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export function formatIndoLongDate(isoStr: string): string {
  if (!isoStr) return '-';
  const parts = isoStr.split('T')[0].split('-');
  if (parts.length === 3) {
    const year = parts[0];
    const monthIdx = Math.max(0, Math.min(11, parseInt(parts[1], 10) - 1));
    const day = parts[2].padStart(2, '0');
    return `${day} ${INDO_MONTHS[monthIdx]} ${year}`;
  }
  return isoStr;
}

export const JOURNAL_CATEGORY_META: {
  key: JournalCategory;
  label: string;
  labelEn: string;
}[] = [
  { key: 'GENERAL', label: 'Jurnal Umum', labelEn: 'General Journal' },
  { key: 'SALES', label: 'Penjualan', labelEn: 'Sales' },
  { key: 'PURCHASE', label: 'Pembelian', labelEn: 'Purchases' },
  { key: 'CASH_IN', label: 'Kas Masuk', labelEn: 'Cash In' },
  { key: 'CASH_OUT', label: 'Kas Keluar', labelEn: 'Cash Out' },
  { key: 'CASH_BANK', label: 'Kas & Bank', labelEn: 'Cash & Bank' },
  { key: 'PAYROLL', label: 'Penggajian', labelEn: 'Payroll' },
  { key: 'FIXED_ASSET', label: 'Aktiva Tetap', labelEn: 'Fixed Assets' },
  { key: 'LOAN_BOND', label: 'Pinjaman & Obligasi', labelEn: 'Loans & Bonds' },
];

export function classifyJournalCategory(
  je: Pick<JournalEntry, 'journalCategory' | 'refNo' | 'memo' | 'lines'>
): JournalCategory {
  if (je.journalCategory) return je.journalCategory;

  const ref = (je.refNo || '').toUpperCase();
  const memo = (je.memo || '').toLowerCase();
  const codes = (je.lines || []).map((l) => l.accountCode);

  if (ref.startsWith('GAJI-') || ref.startsWith('UPAH-') || codes.some((c) => c === '6-1001' || c === '6-1014')) {
    return 'PAYROLL';
  }
  if (ref.startsWith('PNJ-') || ref.startsWith('OBL-') || codes.some((c) => c === '2-2002' || c === '6-1015')) {
    return 'LOAN_BOND';
  }
  if (
    ref.startsWith('AST-') ||
    ref.startsWith('DEP-') ||
    ref.startsWith('PA-') ||
    codes.some((c) =>
      ['1-2001', '1-2002', '1-2003', '1-2004', '1-2005', '1-2006', '1-2007', '1-2201', '1-2202', '1-2301', '1-2302', '2-1003', '6-1005', '6-1008', '6-1009', '6-1010', '4-2001'].includes(c)
    )
  ) {
    if (!ref.startsWith('MODAL-')) return 'FIXED_ASSET';
  }
  if (ref.startsWith('INV-') || ref.startsWith('POS-') || ref.startsWith('RET-PJ-') || codes.some((c) => c === '4-1001' || c === '4-1002')) {
    return 'SALES';
  }
  if (ref.startsWith('PO-') || ref.startsWith('RST-') || ref.startsWith('RET-PB-')) {
    return 'PURCHASE';
  }
  if (ref.startsWith('TRF-') || ref.startsWith('KK-') || ref.startsWith('VCH-KK-')) {
    return 'CASH_BANK';
  }
  if (
    ref.startsWith('BYR-AR-') ||
    ref.startsWith('KM-') ||
    codes.some((c) => c === '4-2002' || c === '4-2003')
  ) {
    return 'CASH_IN';
  }
  if (ref.startsWith('BYR-AP-') || ref.startsWith('BBN-')) {
    return 'CASH_OUT';
  }
  if (ref.startsWith('MODAL-') || ref.startsWith('MDL-') || ref.startsWith('PRV-') || ref.startsWith('AJP-') || ref.startsWith('CKP-') || ref.startsWith('JU-')) {
    return 'GENERAL';
  }

  const cashDebit = (je.lines || []).some((l) => (l.accountCode === '1-1001' || l.accountCode === '1-1002') && l.debit > 0);
  const cashCredit = (je.lines || []).some((l) => (l.accountCode === '1-1001' || l.accountCode === '1-1002') && l.credit > 0);
  if (cashDebit && cashCredit) return 'CASH_BANK';
  if (cashDebit && (codes.includes('1-1003') || memo.includes('piutang') || memo.includes('terima'))) return 'CASH_IN';
  if (cashCredit && (codes.includes('2-1001') || codes.some((c) => c.startsWith('6-')))) return 'CASH_OUT';

  return 'GENERAL';
}

export type ExpenseCreditCategoryKind =
  | 'BAD_DEBT'
  | 'DEPRECIATION'
  | 'PREPAID'
  | 'DEPLETION'
  | 'AMORTIZATION'
  | 'PETTY_CASH'
  | 'ASSET_DISPOSAL'
  | 'OPERATIONAL';

export interface ExpenseCreditMapping {
  defaultCreditCode: string;
  recommendedAccounts: Account[];
  categoryKind: ExpenseCreditCategoryKind;
  helperTextId: string;
  helperTextEn: string;
}

export function classifyExpensePaymentSource(creditAccountCode: string): ExpensePaymentSource {
  if (creditAccountCode === '1-1001') return 'CASH';
  if (creditAccountCode === '1-1002') return 'BANK';
  if (creditAccountCode === '1-1007') return 'PETTY_CASH';
  if (creditAccountCode.startsWith('2-')) return 'CREDIT';
  return 'NON_CASH';
}

export function resolveExpenseCreditMapping(
  expenseAccountCode: string,
  accounts: Account[]
): ExpenseCreditMapping {
  const activeAccounts = accounts.filter(
    (a) => a.isActive !== false && a.code !== expenseAccountCode
  );
  const byCode = new Map<string, Account>();
  for (const acc of activeAccounts) {
    byCode.set(acc.code, acc);
  }

  const pickAccounts = (codes: string[]): Account[] => {
    const seen = new Set<string>();
    const list: Account[] = [];
    for (const c of codes) {
      if (seen.has(c)) continue;
      const found = byCode.get(c);
      if (found) {
        seen.add(c);
        list.push(found);
      }
    }
    return list;
  };

  const expAcc = accounts.find((a) => a.code === expenseAccountCode);
  const expName = (expAcc?.name || '').toLowerCase();

  let categoryKind: ExpenseCreditCategoryKind = 'OPERATIONAL';
  let desiredDefault = '1-1001';
  let candidateCodes: string[] = [];
  let helperTextId = 'Otomatis menampilkan akun kas, bank, kas kecil, dan utang yang relevan untuk beban operasional.';
  let helperTextEn = 'Automatically filters relevant cash, bank, petty cash, and payable accounts for operating expenses.';

  if (
    expenseAccountCode === '6-1012' ||
    expName.includes('piutang tak tertagih') ||
    expName.includes('kerugian piutang') ||
    expName.includes('bad debt')
  ) {
    categoryKind = 'BAD_DEBT';
    desiredDefault = '1-1008';
    candidateCodes = ['1-1008', '1-1003'];
    helperTextId = 'Dipasangkan otomatis ke CKP (1-1008) untuk metode cadangan, atau Piutang Usaha (1-1003) untuk hapus buku langsung.';
    helperTextEn = 'Automatically paired with Allowance (1-1008) or Accounts Receivable (1-1003) for direct write-off.';
  } else if (
    expenseAccountCode === '6-1005' ||
    expName.includes('penyusutan') ||
    expName.includes('depreciation')
  ) {
    categoryKind = 'DEPRECIATION';
    desiredDefault = '1-2005';
    const customAccumCodes = activeAccounts
      .filter(
        (a) =>
          a.code.startsWith('1-2') &&
          !['1-2005', '1-2003', '1-2007'].includes(a.code) &&
          (a.name.toLowerCase().includes('akumulasi penyusutan') ||
            a.name.toLowerCase().includes('accumulated depreciation'))
      )
      .map((a) => a.code);
    candidateCodes = ['1-2005', '1-2003', '1-2007', ...customAccumCodes];
    helperTextId = 'Beban penyusutan non-kas otomatis mengkredit Akumulasi Penyusutan aset tetap terkait.';
    helperTextEn = 'Non-cash depreciation automatically credits the related Accumulated Depreciation account.';
  } else if (
    expenseAccountCode === '6-1006' ||
    expName.includes('asuransi') ||
    expName.includes('insurance')
  ) {
    categoryKind = 'PREPAID';
    desiredDefault = '1-1005';
    const customPrepaid = activeAccounts
      .filter(
        (a) =>
          a.code.startsWith('1-1') &&
          a.code !== '1-1005' &&
          (a.name.toLowerCase().includes('dibayar di muka') || a.name.toLowerCase().includes('prepaid'))
      )
      .map((a) => a.code);
    candidateCodes = ['1-1005', ...customPrepaid, '1-1001', '1-1002', '2-1002'];
    helperTextId = 'Amortisasi premi mengkredit Asuransi Dibayar Di Muka (1-1005), atau Kas/Bank/Akrual jika dibayar langsung.';
    helperTextEn = 'Insurance expense credits Prepaid Insurance (1-1005), or Cash/Bank/Accrual if paid directly.';
  } else if (
    expenseAccountCode === '6-1009' ||
    expName.includes('deplesi') ||
    expName.includes('depletion')
  ) {
    categoryKind = 'DEPLETION';
    desiredDefault = '1-2202';
    candidateCodes = ['1-2202', '1-2201'];
    helperTextId = 'Beban deplesi non-kas otomatis mengkredit Akumulasi Deplesi SDA (1-2202).';
    helperTextEn = 'Non-cash depletion expense automatically credits Accumulated Depletion (1-2202).';
  } else if (
    expenseAccountCode === '6-1010' ||
    expName.includes('amortisasi') ||
    expName.includes('amortization')
  ) {
    categoryKind = 'AMORTIZATION';
    desiredDefault = '1-2302';
    candidateCodes = ['1-2302', '1-2301'];
    helperTextId = 'Amortisasi aset tak berwujud otomatis mengkredit Akumulasi Amortisasi (1-2302).';
    helperTextEn = 'Intangible amortization automatically credits Accumulated Amortization (1-2302).';
  } else if (
    expenseAccountCode === '6-1013' ||
    expName.includes('selisih kas') ||
    expName.includes('cash short')
  ) {
    categoryKind = 'PETTY_CASH';
    desiredDefault = '1-1007';
    candidateCodes = ['1-1007', '1-1001', '1-1002'];
    helperTextId = 'Selisih kas kecil otomatis dikreditkan ke akun Kas Kecil (1-1007).';
    helperTextEn = 'Petty cash shortage is automatically credited to Petty Cash (1-1007).';
  } else if (
    expenseAccountCode === '6-1008' ||
    expName.includes('pelepasan') ||
    expName.includes('penghentian') ||
    expName.includes('disposal')
  ) {
    categoryKind = 'ASSET_DISPOSAL';
    desiredDefault = '1-2004';
    candidateCodes = ['1-2004', '1-2002', '1-2006', '1-2301', '1-2201', '1-1001', '1-1002'];
    helperTextId = 'Rugi pelepasan aset dipasangkan ke akun aset tetap/tak berwujud yang dilepas atau kas biaya pelepasan.';
    helperTextEn = 'Asset disposal loss pairs with the disposed asset account or cash disposal costs.';
  } else {
    categoryKind = 'OPERATIONAL';
    desiredDefault = '1-1001';
    const customAssetCashOrPrepaid = activeAccounts
      .filter(
        (a) =>
          !a.isSystem &&
          a.type === 'ASSET' &&
          a.code.startsWith('1-1') &&
          !['1-1003', '1-1004', '1-1006', '1-1008'].includes(a.code)
      )
      .map((a) => a.code);
    const customLiabilities = activeAccounts
      .filter((a) => !a.isSystem && a.type === 'LIABILITY')
      .map((a) => a.code);
    candidateCodes = [
      '1-1001',
      '1-1002',
      '1-1007',
      '2-1002',
      '2-1001',
      ...customAssetCashOrPrepaid,
      ...customLiabilities,
    ];
  }

  let recommendedAccounts = pickAccounts(candidateCodes);
  if (recommendedAccounts.length === 0) {
    recommendedAccounts = pickAccounts(['1-1001', '1-1002', '2-1002']);
  }

  const defaultCreditCode = recommendedAccounts.some((a) => a.code === desiredDefault)
    ? desiredDefault
    : recommendedAccounts[0]?.code || '1-1001';

  return {
    defaultCreditCode,
    recommendedAccounts,
    categoryKind,
    helperTextId,
    helperTextEn,
  };
}

export function getDefaultServices(): ShoeCareService[] {
  return [
    {
      id: 'SRV-FC',
      code: 'JASA-FAST',
      name: 'Fast Clean (Cuci Kilat)',
      nameEn: 'Fast Clean (Express Wash)',
      category: 'Jasa Cuci Sepatu',
      price: 35000,
      priceRangeLabel: 'Rp 35.000',
      durationEstimate: '1–2 Jam (Same Day / Bisa Ditunggu)',
      durationEstimateEn: '1–2 Hours (Same Day Express)',
      suitableMaterials: 'Kanvas, Mesh, Knit, Kulit Sintetis, Rubber',
      suitableMaterialsEn: 'Canvas, Mesh, Knit, Synthetic Leather, Rubber',
      description: 'Pembersihan cepat bagian luar (upper & midsole) beserta pengharum anti-bakteri untuk sepatu harian.',
      descriptionEn: 'Quick exterior cleaning (upper & midsole) with antibacterial deodorizer for daily wear.'
    },
    {
      id: 'SRV-DC',
      code: 'JASA-DEEP',
      name: 'Deep Clean (Cuci Menyeluruh)',
      nameEn: 'Deep Clean (Full Inside & Out)',
      category: 'Jasa Cuci Sepatu',
      price: 65000,
      priceRangeLabel: 'Rp 60.000 – Rp 75.000',
      durationEstimate: '2–3 Hari Kerja',
      durationEstimateEn: '2–3 Business Days',
      suitableMaterials: 'Semua bahan (Sneakers, Formal, Olahraga, Sendal)',
      suitableMaterialsEn: 'All materials (Sneakers, Formal, Sports, Sandals)',
      description: 'Pencucian detail luar-dalam meliputi upper, midsole, outsole, insole, serta tali sepatu dengan formula aman.',
      descriptionEn: 'Comprehensive inside-and-out treatment covering upper, midsole, outsole, insole, and shoelaces.'
    },
    {
      id: 'SRV-UY',
      code: 'JASA-UNYLW',
      name: 'Unyellowing Midsole & Icy Sole',
      nameEn: 'Midsole & Icy Sole Unyellowing',
      category: 'Restorasi Sol',
      price: 85000,
      priceRangeLabel: 'Rp 80.000 – Rp 95.000',
      durationEstimate: '3–4 Hari Kerja',
      durationEstimateEn: '3–4 Business Days',
      suitableMaterials: 'Midsole Karet Putih, Boost, Phylon, Translucent Icy Sole',
      suitableMaterialsEn: 'White Rubber Midsole, Boost, Phylon, Translucent Icy Sole',
      description: 'Treatment oksidasi khusus untuk mengembalikan kecerahan sol sepatu yang menguning akibat usia dan paparan UV.',
      descriptionEn: 'Targeted de-oxidation treatment to restore yellowed rubber midsoles and icy outsoles back to crisp white.'
    },
    {
      id: 'SRV-RP',
      code: 'JASA-PAINT',
      name: 'Repaint & Recolor Profesional',
      nameEn: 'Professional Repaint & Recolor',
      category: 'Restorasi Warna',
      price: 150000,
      priceRangeLabel: 'Rp 135.000 – Rp 185.000',
      durationEstimate: '5–7 Hari Kerja',
      durationEstimateEn: '5–7 Business Days',
      suitableMaterials: 'Kanvas, Suede, Nubuck, Kulit Asli',
      suitableMaterialsEn: 'Canvas, Suede, Nubuck, Full-Grain Leather',
      description: 'Pengecatan ulang warna pudar atau ganti warna dengan cat fleksibel khusus sepatu + lapisan finisher anti-retak.',
      descriptionEn: 'Full color restoration or custom recoloring using flexible footwear dye and protective matte/satin finisher.'
    },
    {
      id: 'SRV-SC',
      code: 'JASA-SUEDE',
      name: 'Perawatan Bahan Khusus (Suede & Kulit)',
      nameEn: 'Specialty Material Care (Suede & Leather)',
      category: 'Perawatan Bahan Khusus',
      price: 95000,
      priceRangeLabel: 'Rp 90.000 – Rp 110.000',
      durationEstimate: '3–4 Hari Kerja',
      durationEstimateEn: '3–4 Business Days',
      suitableMaterials: 'Suede, Nubuck, Pull-Up Leather, Full-Grain Leather',
      suitableMaterialsEn: 'Suede, Nubuck, Pull-Up Leather, Full-Grain Leather',
      description: 'Dry-cleaning lembut, penyikatan bulu suede, nutrisi leather balm agar kulit tidak pecah, dan coating anti-air.',
      descriptionEn: 'Gentle dry-brushing for suede/nubuck, nourishing leather balm conditioning, and hydrophobic water-repellent coating.'
    }
  ];
}

export function getDefaultAccountCategories(): AccountCategory[] {
  return [
    {
      id: 'CAT_CURRENT_ASSET',
      name: 'Aset Lancar',
      nameEn: 'Current Assets',
      prefix: '1-1',
      baseType: 'ASSET',
      reportPosition: 'BALANCE_SHEET',
      defaultNormal: 'DEBIT',
      isSystem: true,
    },
    {
      id: 'CAT_NON_CURRENT_ASSET',
      name: 'Aset Tidak Lancar / Aset Lainnya',
      nameEn: 'Non-Current & Other Assets',
      prefix: '1-2',
      baseType: 'ASSET',
      reportPosition: 'BALANCE_SHEET',
      defaultNormal: 'DEBIT',
      isSystem: true,
    },
    {
      id: 'CAT_CURRENT_LIABILITY',
      name: 'Liabilitas / Utang Jangka Pendek',
      nameEn: 'Current Liabilities',
      prefix: '2-1',
      baseType: 'LIABILITY',
      reportPosition: 'BALANCE_SHEET',
      defaultNormal: 'CREDIT',
      isSystem: true,
    },
    {
      id: 'CAT_LONG_TERM_LIABILITY',
      name: 'Liabilitas / Utang Jangka Panjang',
      nameEn: 'Long-Term Liabilities',
      prefix: '2-2',
      baseType: 'LIABILITY',
      reportPosition: 'BALANCE_SHEET',
      defaultNormal: 'CREDIT',
      isSystem: true,
    },
    {
      id: 'CAT_EQUITY',
      name: 'Ekuitas',
      nameEn: 'Equity',
      prefix: '3-1',
      baseType: 'EQUITY',
      reportPosition: 'BALANCE_SHEET',
      defaultNormal: 'CREDIT',
      isSystem: true,
    },
    {
      id: 'CAT_REVENUE',
      name: 'Pendapatan',
      nameEn: 'Revenue',
      prefix: '4-1',
      baseType: 'REVENUE',
      reportPosition: 'INCOME_STATEMENT',
      defaultNormal: 'CREDIT',
      isSystem: true,
    },
    {
      id: 'CAT_COGS',
      name: 'Harga Pokok Penjualan',
      nameEn: 'Cost of Goods Sold',
      prefix: '5-1',
      baseType: 'COGS',
      reportPosition: 'INCOME_STATEMENT',
      defaultNormal: 'DEBIT',
      isSystem: true,
    },
    {
      id: 'CAT_OPERATING_EXPENSE',
      name: 'Beban Operasional & Lainnya',
      nameEn: 'Operating & Other Expenses',
      prefix: '6-1',
      baseType: 'EXPENSE',
      reportPosition: 'INCOME_STATEMENT',
      defaultNormal: 'DEBIT',
      isSystem: true,
    },
  ];
}

function inferCategoryIdForAccount(acc: Account, categories: AccountCategory[]): string {
  if (acc.categoryId && categories.some((c) => c.id === acc.categoryId)) {
    return acc.categoryId;
  }
  const byPrefix = [...categories]
    .sort((a, b) => b.prefix.length - a.prefix.length)
    .find((c) => acc.code.startsWith(c.prefix));
  if (byPrefix) return byPrefix.id;

  const fallbackByType: Record<AccountType, string> = {
    ASSET: acc.code.startsWith('1-2') ? 'CAT_NON_CURRENT_ASSET' : 'CAT_CURRENT_ASSET',
    LIABILITY: acc.code.startsWith('2-2') ? 'CAT_LONG_TERM_LIABILITY' : 'CAT_CURRENT_LIABILITY',
    EQUITY: 'CAT_EQUITY',
    REVENUE: 'CAT_REVENUE',
    COGS: 'CAT_COGS',
    EXPENSE: 'CAT_OPERATING_EXPENSE',
  };
  return fallbackByType[acc.type] || 'CAT_OPERATING_EXPENSE';
}

export function getDefaultERPData(): ERPData {
  const accountCategories = getDefaultAccountCategories();
  const chartOfAccounts: Account[] = [
    { code: '1-1001', name: 'Kas Tunai Kasir & Workshop', type: 'ASSET', normal: 'DEBIT', categoryId: 'CAT_CURRENT_ASSET', isActive: true, isSystem: true, singleEntryGroup: 'Mutasi Kas & Kas Kecil', singleEntryLabel: 'Kas di Tangan (Kasir)', description: 'Kas tunai harian kasir toko sepatu dan workshop cuci.' },
    { code: '1-1002', name: 'Rekening Bank BCA Operasional', type: 'ASSET', normal: 'DEBIT', categoryId: 'CAT_CURRENT_ASSET', isActive: true, isSystem: true, singleEntryGroup: 'Mutasi Kas & Kas Kecil', singleEntryLabel: 'Kas di Bank (BCA/QRIS)', description: 'Rekening operasional utama penerimaan QRIS, transfer & pembayaran pemasok.' },
    { code: '1-1003', name: 'Piutang Usaha Pelanggan', type: 'ASSET', normal: 'DEBIT', categoryId: 'CAT_CURRENT_ASSET', isActive: true, isSystem: true, singleEntryGroup: 'Piutang & Utang', singleEntryLabel: 'Pelunasan Piutang Usaha', description: 'Tagihan penjualan kredit sepatu, printilan, dan jasa cuci korporasi/reseller.' },
    { code: '1-1004', name: 'Persediaan Sepatu & Aksesori (FIFO)', type: 'ASSET', normal: 'DEBIT', categoryId: 'CAT_CURRENT_ASSET', isActive: true, isSystem: true, singleEntryGroup: 'Persediaan & HPP', singleEntryLabel: 'Persediaan Barang Dagang (FIFO)', description: 'Persediaan barang dagang sepatu, sendal, sol & printilan metode FIFO.' },
    { code: '1-1005', name: 'Asuransi Dibayar Di Muka (3 Tahun)', type: 'ASSET', normal: 'DEBIT', categoryId: 'CAT_CURRENT_ASSET', isActive: true, isSystem: true, singleEntryGroup: 'Aset Tetap & Dibayar Di Muka', singleEntryLabel: 'Asuransi Dibayar Di Muka (3 Thn)', description: 'Premi asuransi toko dan peralatan workshop dibayar di muka.' },
    { code: '1-1006', name: 'Persediaan Hasil Ekstraksi SDA', type: 'ASSET', normal: 'DEBIT', categoryId: 'CAT_CURRENT_ASSET', isActive: true, isSystem: true, singleEntryGroup: 'Persediaan & HPP', singleEntryLabel: 'Persediaan Material SDA', description: 'Persediaan material hasil pengolahan sumber daya alam.' },
    { code: '1-1007', name: 'Kas Kecil (Petty Cash)', type: 'ASSET', normal: 'DEBIT', categoryId: 'CAT_CURRENT_ASSET', isActive: true, isSystem: true, singleEntryGroup: 'Mutasi Kas & Kas Kecil', singleEntryLabel: 'Pembentukan / Isi Kas Kecil', description: 'Dana kas kecil operasional harian (kurir, lem darurat, sabun cuci).' },
    { code: '1-1008', name: 'Cadangan Kerugian Piutang (CKP)', type: 'ASSET', normal: 'DEBIT', categoryId: 'CAT_CURRENT_ASSET', isActive: true, isSystem: true, singleEntryGroup: 'Penyesuaian Non-Kas', singleEntryLabel: 'Cadangan Kerugian Piutang (CKP)', description: 'Akun kontra aset untuk penyisihan piutang tak tertagih.' },
    { code: '1-2001', name: 'Tanah', type: 'ASSET', normal: 'DEBIT', categoryId: 'CAT_NON_CURRENT_ASSET', isActive: true, isSystem: true, singleEntryGroup: 'Aset Tetap & Dibayar Di Muka', singleEntryLabel: 'Aset Tetap — Tanah', description: 'Tanah lokasi toko utama dan workshop.' },
    { code: '1-2002', name: 'Gedung dan Bangunan', type: 'ASSET', normal: 'DEBIT', categoryId: 'CAT_NON_CURRENT_ASSET', isActive: true, isSystem: true, singleEntryGroup: 'Aset Tetap & Dibayar Di Muka', singleEntryLabel: 'Aset Tetap — Gedung & Bangunan', description: 'Bangunan toko retail dan ruang perawatan alas kaki.' },
    { code: '1-2003', name: 'Akumulasi Penyusutan — Gedung & Bangunan', type: 'ASSET', normal: 'DEBIT', categoryId: 'CAT_NON_CURRENT_ASSET', isActive: true, isSystem: true, singleEntryGroup: 'Penyesuaian Non-Kas', singleEntryLabel: 'Akumulasi Penyusutan Gedung', description: 'Akun kontra akumulasi penyusutan gedung dan bangunan.' },
    { code: '1-2004', name: 'Peralatan dan Mesin', type: 'ASSET', normal: 'DEBIT', categoryId: 'CAT_NON_CURRENT_ASSET', isActive: true, isSystem: true, singleEntryGroup: 'Aset Tetap & Dibayar Di Muka', singleEntryLabel: 'Aset Tetap — Peralatan & Mesin', description: 'Mesin pengering sepatu, blower UV, mesin jahit sol, dan kompresor.' },
    { code: '1-2005', name: 'Akumulasi Penyusutan — Peralatan & Mesin', type: 'ASSET', normal: 'DEBIT', categoryId: 'CAT_NON_CURRENT_ASSET', isActive: true, isSystem: true, singleEntryGroup: 'Penyesuaian Non-Kas', singleEntryLabel: 'Akumulasi Penyusutan Peralatan', description: 'Akun kontra akumulasi penyusutan peralatan workshop.' },
    { code: '1-2006', name: 'Perlengkapan Kantor (Aset Tetap)', type: 'ASSET', normal: 'DEBIT', categoryId: 'CAT_NON_CURRENT_ASSET', isActive: true, isSystem: true, singleEntryGroup: 'Aset Tetap & Dibayar Di Muka', singleEntryLabel: 'Aset Tetap — Perlengkapan Toko', description: 'Rak display sepatu, meja kasir, dan perangkat POS.' },
    { code: '1-2007', name: 'Akumulasi Penyusutan — Perlengkapan Kantor', type: 'ASSET', normal: 'DEBIT', categoryId: 'CAT_NON_CURRENT_ASSET', isActive: true, isSystem: true, singleEntryGroup: 'Penyesuaian Non-Kas', singleEntryLabel: 'Akumulasi Penyusutan Perlengkapan', description: 'Akun kontra akumulasi penyusutan perlengkapan toko.' },
    { code: '1-2201', name: 'Aset Sumber Daya Alam (Natural Resources)', type: 'ASSET', normal: 'DEBIT', categoryId: 'CAT_NON_CURRENT_ASSET', isActive: true, isSystem: true, singleEntryGroup: 'Aset Tetap & Dibayar Di Muka', singleEntryLabel: 'Aset Sumber Daya Alam', description: 'Aset sumber daya alam untuk bahan baku industri alas kaki.' },
    { code: '1-2202', name: 'Akumulasi Deplesi Sumber Daya Alam', type: 'ASSET', normal: 'DEBIT', categoryId: 'CAT_NON_CURRENT_ASSET', isActive: true, isSystem: true, singleEntryGroup: 'Penyesuaian Non-Kas', singleEntryLabel: 'Akumulasi Deplesi SDA', description: 'Akun kontra akumulasi deplesi sumber daya alam.' },
    { code: '1-2301', name: 'Aset Tak Berwujud (Paten & Lisensi)', type: 'ASSET', normal: 'DEBIT', categoryId: 'CAT_NON_CURRENT_ASSET', isActive: true, isSystem: true, singleEntryGroup: 'Aset Tetap & Dibayar Di Muka', singleEntryLabel: 'Aset Tak Berwujud (Paten/Lisensi)', description: 'Hak merek, paten formula cleaner, dan lisensi sistem POS.' },
    { code: '1-2302', name: 'Akumulasi Amortisasi Aset Tak Berwujud', type: 'ASSET', normal: 'DEBIT', categoryId: 'CAT_NON_CURRENT_ASSET', isActive: true, isSystem: true, singleEntryGroup: 'Penyesuaian Non-Kas', singleEntryLabel: 'Akumulasi Amortisasi Paten', description: 'Akun kontra akumulasi amortisasi aset tak berwujud.' },
    { code: '2-1001', name: 'Utang Usaha Pemasok', type: 'LIABILITY', normal: 'CREDIT', categoryId: 'CAT_CURRENT_LIABILITY', isActive: true, isSystem: true, singleEntryGroup: 'Piutang & Utang', singleEntryLabel: 'Pembayaran Utang Usaha', description: 'Utang pembelian kredit stok sepatu, sol, dan bahan cuci kepada vendor.' },
    { code: '2-1002', name: 'Utang Biaya & Beban Akrual', type: 'LIABILITY', normal: 'CREDIT', categoryId: 'CAT_CURRENT_LIABILITY', isActive: true, isSystem: true, singleEntryGroup: 'Piutang & Utang', singleEntryLabel: 'Utang Biaya / Akrual', description: 'Beban gaji, listrik, atau operasional yang masih harus dibayar.' },
    { code: '2-1003', name: 'Utang Pembelian Aset Tetap', type: 'LIABILITY', normal: 'CREDIT', categoryId: 'CAT_CURRENT_LIABILITY', isActive: true, isSystem: true, singleEntryGroup: 'Piutang & Utang', singleEntryLabel: 'Utang Pembelian Aset Tetap', description: 'Kewajiban jangka pendek atas pembelian peralatan/aset tetap.' },
    { code: '2-2001', name: 'Provisi Restorasi Lingkungan (ARO)', type: 'LIABILITY', normal: 'CREDIT', categoryId: 'CAT_LONG_TERM_LIABILITY', isActive: true, isSystem: true, singleEntryGroup: 'Piutang & Utang', singleEntryLabel: 'Provisi Restorasi Lingkungan', description: 'Provisi kewajiban pemulihan lingkungan jangka panjang.' },
    { code: '2-2002', name: 'Utang Obligasi & Pinjaman Jangka Panjang', type: 'LIABILITY', normal: 'CREDIT', categoryId: 'CAT_LONG_TERM_LIABILITY', isActive: true, isSystem: true, singleEntryGroup: 'Piutang & Utang', singleEntryLabel: 'Pinjaman / Obligasi Jangka Panjang', description: 'Kewajiban obligasi usaha dan kredit investasi bank jangka panjang.' },
    { code: '3-1001', name: 'Modal Disetor Pemilik', type: 'EQUITY', normal: 'CREDIT', categoryId: 'CAT_EQUITY', isActive: true, isSystem: true, singleEntryGroup: 'Modal & Ekuitas', singleEntryLabel: 'Modal Disetor Pemilik', description: 'Modal awal dan setoran modal tambahan pemilik usaha.' },
    { code: '3-1002', name: 'Saldo Laba Ditahan', type: 'EQUITY', normal: 'CREDIT', categoryId: 'CAT_EQUITY', isActive: true, isSystem: true, singleEntryGroup: 'Modal & Ekuitas', singleEntryLabel: 'Saldo Laba Ditahan', description: 'Akumulasi laba ditahan dari periode berjalan sebelumnya.' },
    { code: '3-1003', name: 'Prive Penarikan Pemilik', type: 'EQUITY', normal: 'DEBIT', categoryId: 'CAT_EQUITY', isActive: true, isSystem: true, singleEntryGroup: 'Modal & Ekuitas', singleEntryLabel: 'Prive / Penarikan Pemilik', description: 'Penarikan dana pribadi pemilik (akun kontra ekuitas).' },
    { code: '3-1004', name: 'Modal Saham / Ekuitas Saldo Awal', type: 'EQUITY', normal: 'CREDIT', categoryId: 'CAT_EQUITY', isActive: true, isSystem: true, singleEntryGroup: 'Modal & Ekuitas', singleEntryLabel: 'Modal Saham / Saldo Awal', description: 'Modal saham & akun penyeimbang saldo awal pembukuan.' },
    { code: '3-1005', name: 'Dividen / Pembagian Laba', type: 'EQUITY', normal: 'DEBIT', categoryId: 'CAT_EQUITY', isActive: true, isSystem: true, singleEntryGroup: 'Modal & Ekuitas', singleEntryLabel: 'Dividen / Pembagian Laba', description: 'Distribusi dividen/pembagian laba usaha (kontra ekuitas).' },
    { code: '4-1001', name: 'Pendapatan Penjualan Sepatu & Aksesori', type: 'REVENUE', normal: 'CREDIT', categoryId: 'CAT_REVENUE', isActive: true, isSystem: true, singleEntryGroup: 'Pendapatan Usaha', singleEntryLabel: 'Penjualan Barang Dagang', description: 'Penjualan tunai & kredit sneakers, pantofel, sendal, sol, dan tali.' },
    { code: '4-1002', name: 'Pendapatan Jasa Cuci & Perawatan Sepatu', type: 'REVENUE', normal: 'CREDIT', categoryId: 'CAT_REVENUE', isActive: true, isSystem: true, singleEntryGroup: 'Pendapatan Usaha', singleEntryLabel: 'Pendapatan Jasa Cuci & Care', description: 'Pendapatan jasa deep clean, unyellowing, repaint, dan jahit sol.' },
    { code: '4-1003', name: 'Diskon & Potongan Penjualan', type: 'REVENUE', normal: 'CREDIT', categoryId: 'CAT_REVENUE', isActive: true, isSystem: true, singleEntryGroup: 'Pendapatan Usaha', singleEntryLabel: 'Diskon & Potongan Penjualan', description: 'Potongan penjualan dagang langsung di kasir dan potongan pelunasan cepat piutang termin (kontra pendapatan).' },
    { code: '4-2001', name: 'Laba Pelepasan Aset Tetap', type: 'REVENUE', normal: 'CREDIT', categoryId: 'CAT_REVENUE', isActive: true, isSystem: true, singleEntryGroup: 'Pendapatan Usaha', singleEntryLabel: 'Laba Pelepasan Aset Tetap', description: 'Keuntungan dari penjualan atau pelepasan aset tetap.' },
    { code: '4-2002', name: 'Pendapatan Pemulihan Piutang Dihapus', type: 'REVENUE', normal: 'CREDIT', categoryId: 'CAT_REVENUE', isActive: true, isSystem: true, singleEntryGroup: 'Pendapatan Usaha', singleEntryLabel: 'Pemulihan Piutang Dihapus', description: 'Penerimaan kembali piutang yang pernah dihapus metode langsung.' },
    { code: '4-2003', name: 'Pendapatan Denda Keterlambatan', type: 'REVENUE', normal: 'CREDIT', categoryId: 'CAT_REVENUE', isActive: true, isSystem: true, singleEntryGroup: 'Pendapatan Usaha', singleEntryLabel: 'Pendapatan Denda Keterlambatan', description: 'Pendapatan denda keterlambatan pelunasan piutang pelanggan.' },
    { code: '5-1001', name: 'Beban Pokok Penjualan (HPP)', type: 'COGS', normal: 'DEBIT', categoryId: 'CAT_COGS', isActive: true, isSystem: true, singleEntryGroup: 'Persediaan & HPP', singleEntryLabel: 'Harga Pokok Penjualan (HPP)', description: 'Harga pokok penjualan barang dagang berdasarkan lapisan FIFO.' },
    { code: '5-1002', name: 'Diskon Pembelian (Kontra HPP)', type: 'COGS', normal: 'CREDIT', categoryId: 'CAT_COGS', isActive: true, isSystem: true, singleEntryGroup: 'Persediaan & HPP', singleEntryLabel: 'Diskon Pembelian (Kontra HPP)', description: 'Potongan langsung faktur pembelian stok dan diskon pelunasan cepat utang pemasok (mengurangi HPP).' },
    { code: '6-1001', name: 'Beban Gaji Teknisi & Kasir', type: 'EXPENSE', normal: 'DEBIT', categoryId: 'CAT_OPERATING_EXPENSE', isActive: true, isSystem: true, singleEntryGroup: 'Beban Operasional', singleEntryLabel: 'Beban Gaji & Upah Langsung', description: 'Gaji bulanan staf kasir toko dan teknisi perawatan sepatu.' },
    { code: '6-1002', name: 'Beban Listrik, Air & Mesin Pengering', type: 'EXPENSE', normal: 'DEBIT', categoryId: 'CAT_OPERATING_EXPENSE', isActive: true, isSystem: true, singleEntryGroup: 'Beban Operasional', singleEntryLabel: 'Beban Listrik, Air & Mesin', description: 'Utilitas listrik mesin pengering, UV cabinet, air cuci, dan Wi-Fi toko.' },
    { code: '6-1003', name: 'Beban Sewa Toko & Pemeliharaan', type: 'EXPENSE', normal: 'DEBIT', categoryId: 'CAT_OPERATING_EXPENSE', isActive: true, isSystem: true, singleEntryGroup: 'Beban Operasional', singleEntryLabel: 'Beban Sewa Toko & Pemeliharaan', description: 'Biaya sewa ruko, kebersihan, serta pemeliharaan ringan toko.' },
    { code: '6-1004', name: 'Beban Bahan Cuci, Cat & Operasional', type: 'EXPENSE', normal: 'DEBIT', categoryId: 'CAT_OPERATING_EXPENSE', isActive: true, isSystem: true, singleEntryGroup: 'Beban Operasional', singleEntryLabel: 'Beban Operasional Toko & Cuci', description: 'Pemakaian cleaner, lem sol darurat, cat suede, ongkos kurir & kemasan.' },
    { code: '6-1005', name: 'Beban Penyusutan Aset Tetap', type: 'EXPENSE', normal: 'DEBIT', categoryId: 'CAT_OPERATING_EXPENSE', isActive: true, isSystem: true, singleEntryGroup: 'Penyesuaian Non-Kas', singleEntryLabel: 'Penyusutan Aset Tetap (Non-Kas)', description: 'Beban penyusutan berkala gedung, peralatan, dan perlengkapan.' },
    { code: '6-1006', name: 'Beban Asuransi Aset', type: 'EXPENSE', normal: 'DEBIT', categoryId: 'CAT_OPERATING_EXPENSE', isActive: true, isSystem: true, singleEntryGroup: 'Penyesuaian Non-Kas', singleEntryLabel: 'Amortisasi Asuransi (Non-Kas)', description: 'Amortisasi beban premi asuransi toko dan peralatan.' },
    { code: '6-1007', name: 'Beban Denda Keterlambatan', type: 'EXPENSE', normal: 'DEBIT', categoryId: 'CAT_OPERATING_EXPENSE', isActive: true, isSystem: true, singleEntryGroup: 'Beban Operasional', singleEntryLabel: 'Beban Denda Keterlambatan', description: 'Beban denda administrasi atau keterlambatan kewajiban.' },
    { code: '6-1008', name: 'Rugi Pelepasan & Penghentian Aset', type: 'EXPENSE', normal: 'DEBIT', categoryId: 'CAT_OPERATING_EXPENSE', isActive: true, isSystem: true, singleEntryGroup: 'Penyesuaian Non-Kas', singleEntryLabel: 'Rugi Pelepasan Aset', description: 'Kerugian pelepasan atau penurunan nilai aset tetap.' },
    { code: '6-1009', name: 'Beban Deplesi Sumber Daya Alam', type: 'EXPENSE', normal: 'DEBIT', categoryId: 'CAT_OPERATING_EXPENSE', isActive: true, isSystem: true, singleEntryGroup: 'Penyesuaian Non-Kas', singleEntryLabel: 'Beban Deplesi SDA', description: 'Beban deplesi aset sumber daya alam periode berjalan.' },
    { code: '6-1010', name: 'Beban Amortisasi Aset Tak Berwujud', type: 'EXPENSE', normal: 'DEBIT', categoryId: 'CAT_OPERATING_EXPENSE', isActive: true, isSystem: true, singleEntryGroup: 'Penyesuaian Non-Kas', singleEntryLabel: 'Amortisasi Aset Tak Berwujud', description: 'Beban amortisasi berkala hak paten dan lisensi.' },
    { code: '6-1011', name: 'Beban Perijinan & Legal Operasional', type: 'EXPENSE', normal: 'DEBIT', categoryId: 'CAT_OPERATING_EXPENSE', isActive: true, isSystem: true, singleEntryGroup: 'Beban Operasional', singleEntryLabel: 'Beban Perijinan & Legal', description: 'Biaya perijinan usaha, legalitas, dan administrasi.' },
    { code: '6-1012', name: 'Beban Kerugian Piutang Tak Tertagih', type: 'EXPENSE', normal: 'DEBIT', categoryId: 'CAT_OPERATING_EXPENSE', isActive: true, isSystem: true, singleEntryGroup: 'Penyesuaian Non-Kas', singleEntryLabel: 'Kerugian Piutang Tak Tertagih', description: 'Beban penyisihan CKP atau penghapusan langsung piutang macet.' },
    { code: '6-1013', name: 'Beban Selisih Kas Kecil (Cash Short/Over)', type: 'EXPENSE', normal: 'DEBIT', categoryId: 'CAT_OPERATING_EXPENSE', isActive: true, isSystem: true, singleEntryGroup: 'Mutasi Kas & Kas Kecil', singleEntryLabel: 'Selisih Kas Kecil', description: 'Selisih kurang/lebih hasil opname fisik kas kecil.' },
    { code: '6-1014', name: 'Beban Upah Harian & Lembur Workshop', type: 'EXPENSE', normal: 'DEBIT', categoryId: 'CAT_OPERATING_EXPENSE', isActive: true, isSystem: true, singleEntryGroup: 'Beban Operasional', singleEntryLabel: 'Beban Upah Harian & Lembur', description: 'Upah tenaga harian lepas cuci, jahit sol, dan lembur workshop.' },
    { code: '6-1015', name: 'Beban Bunga Pinjaman & Obligasi', type: 'EXPENSE', normal: 'DEBIT', categoryId: 'CAT_OPERATING_EXPENSE', isActive: true, isSystem: true, singleEntryGroup: 'Beban Operasional', singleEntryLabel: 'Beban Bunga Pinjaman & Obligasi', description: 'Biaya bunga kredit bank, pinjaman modal kerja, dan kupon obligasi.' }
  ];

  const services = getDefaultServices();
  const seed = buildChronologicalSeedState(services, chartOfAccounts);

  return {
    seedVersion: STEPLAB_SEED_VERSION,
    accountCategories,
    chartOfAccounts,
    vendors: seed.vendors,
    products: seed.products,
    services,
    customers: seed.customers,
    inventoryBatches: seed.inventoryBatches,
    inventoryMovements: seed.inventoryMovements,
    salesOrders: seed.salesOrders,
    purchaseOrders: seed.purchaseOrders,
    purchaseReturns: seed.purchaseReturns,
    salesReturns: seed.salesReturns,
    journalEntries: seed.journalEntries,
    fixedAssets: getDefaultFixedAssets(),
    prepaidInsurances: getDefaultPrepaidInsurances(),
    pettyCashConfig: getDefaultPettyCashConfig(),
    pettyCashTransactions: getDefaultPettyCashTransactions(),
    pettyCashFundingRequests: [],
    receivables: seed.receivables,
    payables: seed.payables,
    allowanceRecords: seed.allowanceRecords,
    discountAnalyses: seed.discountAnalyses,
    users: getDefaultUsers(),
    staffPermissions: getDefaultStaffPermissions(),
    initialCapital: seed.initialCapital,
    initialRetainedEarnings: 0,
    prive: 0
  };
}

export function getDefaultFixedAssets(): FixedAssetRecord[] {
  return [
    {
      id: 'FA-A1',
      assetCode: 'PA-A1',
      name: 'Tanah Kavling Toko & Workshop (250 m²)',
      category: 'LAND',
      depreciationMethod: 'NON_DEPRECIABLE',
      acquisitionDate: '2026-09-01',
      status: 'ACTIVE',
      basePurchasePrice: 350000000,
      capitalizedCosts: {
        notaryFee: 12000000,
        permitFee: 0,
        shippingFee: 0,
        landPrepFee: 38000000,
        otherInstallationFee: 0,
        restorationProvision: 0
      },
      totalAcquisitionCost: 400000000,
      accumulatedDepreciation: 0,
      residualValue: 400000000,
      usefulLifeYears: 0,
      originalUsefulLifeYears: 0,
      yearsElapsed: 0,
      totalEstimatedHoursOrUnits: 0,
      remainingHoursOrUnits: 0,
      usedHoursOrUnits: 0,
      bookValueBaseForProspective: 400000000,
      remainingLifeAtRevision: 0,
      yearsElapsedSinceRevision: 0,
      payableRemaining: 0,
      assetAccountCode: '1-2001',
      history: [
        {
          id: 'AH-A1-1',
          date: '2026-09-01',
          refNo: 'MODAL-ASET-AWAL',
          actionType: 'ACQUISITION',
          description: 'Pengadaan Tanah Kavling termasuk Notaris & Pengolahan Tanah Siap Pakai',
          calculationDetail: 'Harga Beli Rp 350.000.000 + Notaris Rp 12.000.000 + Pengolahan Tanah Rp 38.000.000 = Rp 400.000.000 (Tidak Disusutkan)',
          amount: 400000000
        }
      ]
    },
    {
      id: 'FA-B1',
      assetCode: 'PA-B1',
      name: 'Gedung Showroom & Kantor Utama',
      category: 'BUILDING',
      depreciationMethod: 'STRAIGHT_LINE',
      acquisitionDate: '2026-09-01',
      status: 'ACTIVE',
      basePurchasePrice: 280000000,
      capitalizedCosts: {
        notaryFee: 0,
        permitFee: 20000000,
        shippingFee: 0,
        landPrepFee: 0,
        otherInstallationFee: 0,
        restorationProvision: 0
      },
      totalAcquisitionCost: 300000000,
      accumulatedDepreciation: 13000000,
      residualValue: 40000000,
      usefulLifeYears: 20,
      originalUsefulLifeYears: 20,
      yearsElapsed: 1,
      totalEstimatedHoursOrUnits: 0,
      remainingHoursOrUnits: 0,
      usedHoursOrUnits: 0,
      bookValueBaseForProspective: 300000000,
      remainingLifeAtRevision: 20,
      yearsElapsedSinceRevision: 1,
      payableRemaining: 0,
      assetAccountCode: '1-2002',
      accumAccountCode: '1-2003',
      expenseAccountCode: '6-1005',
      history: [
        {
          id: 'AH-B1-1',
          date: '2026-09-01',
          refNo: 'MODAL-ASET-AWAL',
          actionType: 'ACQUISITION',
          description: 'Pengadaan Gedung Utama + Perijinan PBG/SLF (Garis Lurus 20 Thn)',
          calculationDetail: '(Rp 300.000.000 - Rp 40.000.000) / 20 thn = Rp 13.000.000/thn (Saldo Akum. Awal Thn 1: Rp 13.000.000)',
          amount: 300000000
        }
      ]
    },
    {
      id: 'FA-B2',
      assetCode: 'PA-B2',
      name: 'Gudang Logistik & Ruang Pengering Baja',
      category: 'BUILDING',
      depreciationMethod: 'DOUBLE_DECLINING',
      acquisitionDate: '2026-09-01',
      status: 'ACTIVE',
      basePurchasePrice: 142000000,
      capitalizedCosts: {
        notaryFee: 0,
        permitFee: 8000000,
        shippingFee: 0,
        landPrepFee: 0,
        otherInstallationFee: 0,
        restorationProvision: 0
      },
      totalAcquisitionCost: 150000000,
      accumulatedDepreciation: 30000000,
      residualValue: 15000000,
      usefulLifeYears: 10,
      originalUsefulLifeYears: 10,
      yearsElapsed: 1,
      totalEstimatedHoursOrUnits: 0,
      remainingHoursOrUnits: 0,
      usedHoursOrUnits: 0,
      bookValueBaseForProspective: 150000000,
      remainingLifeAtRevision: 10,
      yearsElapsedSinceRevision: 1,
      payableRemaining: 50000000,
      assetAccountCode: '1-2002',
      accumAccountCode: '1-2003',
      expenseAccountCode: '6-1005',
      history: [
        {
          id: 'AH-B2-1',
          date: '2026-09-01',
          refNo: 'MODAL-ASET-AWAL',
          actionType: 'ACQUISITION',
          description: 'Pengadaan Gudang Baja (Kredit Rp 50 Jt tersisa) — Metode Saldo Menurun Ganda 20%',
          calculationDetail: 'Tarif DDB = 2 x (100%/10) = 20%/thn. Thn 1: 20% x Rp 150.000.000 = Rp 30.000.000',
          amount: 150000000
        }
      ]
    },
    {
      id: 'FA-C1',
      assetCode: 'PA-C1',
      name: 'Mesin Press Sol & Jahit Outsole Otomatis',
      category: 'EQUIPMENT',
      depreciationMethod: 'WORKING_HOURS',
      acquisitionDate: '2026-09-01',
      status: 'ACTIVE',
      basePurchasePrice: 82000000,
      capitalizedCosts: {
        notaryFee: 0,
        permitFee: 0,
        shippingFee: 5000000,
        landPrepFee: 0,
        otherInstallationFee: 3000000,
        restorationProvision: 0
      },
      totalAcquisitionCost: 90000000,
      accumulatedDepreciation: 12000000,
      residualValue: 10000000,
      usefulLifeYears: 0,
      originalUsefulLifeYears: 0,
      yearsElapsed: 0,
      totalEstimatedHoursOrUnits: 10000,
      remainingHoursOrUnits: 8500,
      usedHoursOrUnits: 1500,
      bookValueBaseForProspective: 90000000,
      remainingLifeAtRevision: 0,
      yearsElapsedSinceRevision: 0,
      payableRemaining: 0,
      assetAccountCode: '1-2004',
      accumAccountCode: '1-2005',
      expenseAccountCode: '6-1005',
      history: [
        {
          id: 'AH-C1-1',
          date: '2026-09-01',
          refNo: 'MODAL-ASET-AWAL',
          actionType: 'ACQUISITION',
          description: 'Pengadaan Mesin Press + Ongkos Kirim & Instalasi — Metode Jam Pemakaian',
          calculationDetail: 'Tarif = (Rp 90.000.000 - Rp 10.000.000) / 10.000 jam = Rp 8.000/jam. Terpakai awal: 1.500 jam = Rp 12.000.000',
          amount: 90000000
        }
      ]
    },
    {
      id: 'FA-C2',
      assetCode: 'PA-C2',
      name: 'Mesin Steam Boiler & Finishing Sepatu',
      category: 'EQUIPMENT',
      depreciationMethod: 'SUM_OF_YEARS',
      acquisitionDate: '2026-09-01',
      status: 'ACTIVE',
      basePurchasePrice: 46000000,
      capitalizedCosts: {
        notaryFee: 0,
        permitFee: 0,
        shippingFee: 4000000,
        landPrepFee: 0,
        otherInstallationFee: 0,
        restorationProvision: 0
      },
      totalAcquisitionCost: 50000000,
      accumulatedDepreciation: 15000000,
      residualValue: 5000000,
      usefulLifeYears: 5,
      originalUsefulLifeYears: 5,
      yearsElapsed: 1,
      totalEstimatedHoursOrUnits: 0,
      remainingHoursOrUnits: 0,
      usedHoursOrUnits: 0,
      bookValueBaseForProspective: 50000000,
      remainingLifeAtRevision: 5,
      yearsElapsedSinceRevision: 1,
      payableRemaining: 0,
      assetAccountCode: '1-2004',
      accumAccountCode: '1-2005',
      expenseAccountCode: '6-1005',
      history: [
        {
          id: 'AH-C2-1',
          date: '2026-09-01',
          refNo: 'MODAL-ASET-AWAL',
          actionType: 'ACQUISITION',
          description: 'Pengadaan Mesin Boiler + Ongkos Kirim — Metode Jumlah Angka Tahun (5 Thn)',
          calculationDetail: 'Dasar = Rp 45.000.000, Jumlah Angka = 15. Thn 1: 5/15 x Rp 45.000.000 = Rp 15.000.000',
          amount: 50000000
        }
      ]
    },
    {
      id: 'FA-D1',
      assetCode: 'PA-D1',
      name: 'Set Furnitur Display & Brankas Baja Kantor',
      category: 'OFFICE_EQUIPMENT',
      depreciationMethod: 'STRAIGHT_LINE',
      acquisitionDate: '2026-09-01',
      status: 'ACTIVE',
      basePurchasePrice: 32000000,
      capitalizedCosts: {
        notaryFee: 0,
        permitFee: 0,
        shippingFee: 3000000,
        landPrepFee: 0,
        otherInstallationFee: 0,
        restorationProvision: 0
      },
      totalAcquisitionCost: 35000000,
      accumulatedDepreciation: 6000000,
      residualValue: 5000000,
      usefulLifeYears: 5,
      originalUsefulLifeYears: 5,
      yearsElapsed: 1,
      totalEstimatedHoursOrUnits: 0,
      remainingHoursOrUnits: 0,
      usedHoursOrUnits: 0,
      bookValueBaseForProspective: 35000000,
      remainingLifeAtRevision: 5,
      yearsElapsedSinceRevision: 1,
      payableRemaining: 0,
      assetAccountCode: '1-2006',
      accumAccountCode: '1-2007',
      expenseAccountCode: '6-1005',
      history: [
        {
          id: 'AH-D1-1',
          date: '2026-09-01',
          refNo: 'MODAL-ASET-AWAL',
          actionType: 'ACQUISITION',
          description: 'Pengadaan Perlengkapan Kantor Tahan Lama + Pengiriman — Garis Lurus 5 Thn',
          calculationDetail: '(Rp 35.000.000 - Rp 5.000.000) / 5 thn = Rp 6.000.000/thn (Akum. Thn 1: Rp 6.000.000)',
          amount: 35000000
        }
      ]
    },
    {
      id: 'FA-D2',
      assetCode: 'PA-D2',
      name: 'Unit Genset & Sistem AC Sentral Workshop',
      category: 'OFFICE_EQUIPMENT',
      depreciationMethod: 'WORKING_HOURS',
      acquisitionDate: '2026-09-01',
      status: 'ACTIVE',
      basePurchasePrice: 42000000,
      capitalizedCosts: {
        notaryFee: 0,
        permitFee: 0,
        shippingFee: 2000000,
        landPrepFee: 0,
        otherInstallationFee: 1000000,
        restorationProvision: 0
      },
      totalAcquisitionCost: 45000000,
      accumulatedDepreciation: 4000000,
      residualValue: 5000000,
      usefulLifeYears: 0,
      originalUsefulLifeYears: 0,
      yearsElapsed: 0,
      totalEstimatedHoursOrUnits: 10000,
      remainingHoursOrUnits: 9000,
      usedHoursOrUnits: 1000,
      bookValueBaseForProspective: 45000000,
      remainingLifeAtRevision: 0,
      yearsElapsedSinceRevision: 0,
      payableRemaining: 0,
      assetAccountCode: '1-2006',
      accumAccountCode: '1-2007',
      expenseAccountCode: '6-1005',
      history: [
        {
          id: 'AH-D2-1',
          date: '2026-09-01',
          refNo: 'MODAL-ASET-AWAL',
          actionType: 'ACQUISITION',
          description: 'Pengadaan Genset & AC Sentral + Pengiriman — Metode Jam Pemakaian',
          calculationDetail: 'Tarif = (Rp 45.000.000 - Rp 5.000.000) / 10.000 jam = Rp 4.000/jam. Terpakai awal: 1.000 jam = Rp 4.000.000',
          amount: 45000000
        }
      ]
    },
    {
      id: 'FA-NR1',
      assetCode: 'NR-01',
      name: 'Hak Konsesi Kuari Bahan Karet Alam & Mineral Sol',
      category: 'NATURAL_RESOURCE',
      depreciationMethod: 'DEPLETION',
      acquisitionDate: '2026-09-01',
      status: 'ACTIVE',
      basePurchasePrice: 170000000,
      capitalizedCosts: {
        notaryFee: 0,
        permitFee: 15000000,
        shippingFee: 0,
        landPrepFee: 0,
        otherInstallationFee: 0,
        restorationProvision: 15000000
      },
      totalAcquisitionCost: 200000000,
      accumulatedDepreciation: 0,
      residualValue: 20000000,
      usefulLifeYears: 0,
      originalUsefulLifeYears: 0,
      yearsElapsed: 0,
      totalEstimatedHoursOrUnits: 60000,
      remainingHoursOrUnits: 60000,
      usedHoursOrUnits: 0,
      bookValueBaseForProspective: 200000000,
      remainingLifeAtRevision: 0,
      yearsElapsedSinceRevision: 0,
      payableRemaining: 0,
      assetAccountCode: '1-2201',
      accumAccountCode: '1-2202',
      expenseAccountCode: '6-1009',
      history: [
        {
          id: 'AH-NR1-1',
          date: '2026-09-01',
          refNo: 'MODAL-ASET-AWAL',
          actionType: 'ACQUISITION',
          description: 'Pengakuan Awal Natural Resources (Akuisisi + IUP + Provisi Restorasi Lingkungan)',
          calculationDetail: 'Tarif Deplesi = (Rp 200.000.000 - Rp 20.000.000) / 60.000 ton = Rp 3.000/ton',
          amount: 200000000
        }
      ]
    },
    {
      id: 'FA-IA1',
      assetCode: 'IA-01',
      name: 'Hak Paten Formula Lem PU & Desain Outsole',
      category: 'INTANGIBLE',
      depreciationMethod: 'AMORTIZATION',
      acquisitionDate: '2026-09-01',
      status: 'ACTIVE',
      basePurchasePrice: 50000000,
      capitalizedCosts: {
        notaryFee: 4000000,
        permitFee: 6000000,
        shippingFee: 0,
        landPrepFee: 0,
        otherInstallationFee: 0,
        restorationProvision: 0
      },
      totalAcquisitionCost: 60000000,
      accumulatedDepreciation: 10000000,
      residualValue: 0,
      usefulLifeYears: 6,
      originalUsefulLifeYears: 6,
      yearsElapsed: 1,
      totalEstimatedHoursOrUnits: 0,
      remainingHoursOrUnits: 0,
      usedHoursOrUnits: 0,
      bookValueBaseForProspective: 60000000,
      remainingLifeAtRevision: 6,
      yearsElapsedSinceRevision: 1,
      payableRemaining: 0,
      assetAccountCode: '1-2301',
      accumAccountCode: '1-2302',
      expenseAccountCode: '6-1010',
      history: [
        {
          id: 'AH-IA1-1',
          date: '2026-09-01',
          refNo: 'MODAL-ASET-AWAL',
          actionType: 'ACQUISITION',
          description: 'Pengakuan Awal Hak Paten + Notaris + Perijinan DJKI (Amortisasi 6 Thn)',
          calculationDetail: 'Rp 60.000.000 / 6 thn = Rp 10.000.000/thn (Akum. Amortisasi Thn 1: Rp 10.000.000)',
          amount: 60000000
        }
      ]
    }
  ];
}

export function getDefaultPrepaidInsurances(): PrepaidInsurancePolicy[] {
  return [
    {
      id: 'INS-01',
      refNo: 'POLIS-3THN-001',
      policyName: 'Asuransi Kebakaran & Perlindungan Gedung Showroom + Workshop (3 Tahun)',
      assetId: 'FA-B1',
      assetName: 'Gedung Showroom & Kantor Utama',
      startDate: '2026-09-01',
      totalYears: 3,
      totalMonths: 36,
      totalPremium: 36000000,
      remainingAmount: 36000000,
      monthsAmortized: 0,
      status: 'ACTIVE'
    }
  ];
}

export function getDefaultPettyCashConfig(): PettyCashConfig {
  return {
    isEstablished: true,
    method: 'IMPREST',
    ceilingAmount: 2000000,
    bookBalance: 2000000,
    physicalCashBalance: 1770000,
    custodianName: 'Rina Marlina (Admin Kasir)',
    fundingAccountCode: '1-1002',
    establishedDate: '2026-09-02'
  };
}

export function getDefaultPettyCashTransactions(): PettyCashTransaction[] {
  return [
    {
      id: 'PC-001',
      refNo: 'KK-INIT-001',
      date: '2026-09-02',
      type: 'ESTABLISH',
      methodAtTx: 'IMPREST',
      description: 'Pembentukan Dana Tetap Kas Kecil Toko & Workshop Sepatu',
      amount: 2000000,
      status: 'POSTED',
      journalEntryId: 'JE-0008'
    },
    {
      id: 'PC-002',
      refNo: 'VCH-KK-001',
      date: '2026-12-01',
      type: 'EXPENSE',
      methodAtTx: 'IMPREST',
      categoryAccountCode: '6-1004',
      categoryAccountName: 'Beban Bahan Cuci, Cat & Operasional',
      expenseLabel: 'Ongkos Kurir / Pengiriman',
      receiptRef: 'NOTA-KRR-101',
      description: 'Ongkos kurir same-day kirim 3 pasang Sepatu Oxford ke Pelanggan Korporat Sudirman',
      amount: 85000,
      status: 'PENDING_REPLENISHMENT'
    },
    {
      id: 'PC-003',
      refNo: 'VCH-KK-002',
      date: '2026-12-03',
      type: 'EXPENSE',
      methodAtTx: 'IMPREST',
      categoryAccountCode: '6-1004',
      categoryAccountName: 'Beban Bahan Cuci, Cat & Operasional',
      expenseLabel: 'Lem, Tali & Bahan Cuci Darurat',
      receiptRef: 'NOTA-WRK-104',
      description: 'Beli mendadak lem sol PU, sikat suede & tali sepatu waxed tambahan untuk workshop',
      amount: 145000,
      status: 'PENDING_REPLENISHMENT'
    }
  ];
}

export function getDefaultReceivables(): ReceivableInvoice[] {
  return [
    {
      id: 'AR-001',
      invoiceNo: 'AR-2026-001',
      customerId: 'C02',
      customerName: 'Komunitas Lari Senayan',
      issueDate: '2026-11-30',
      dueDate: '2026-12-30',
      description: '10 psg Sneakers Urban Low + 6 Insole Memory Foam (Termin 2/10, n/30)',
      hasDiscountClause: true,
      discountPercent: 2,
      discountDays: 10,
      netDays: 30,
      termsLabel: '2/10, n/30',
      discountDeadlineDate: '2026-12-10',
      revenueAccountCode: '4-1001',
      originalAmount: 4650000,
      paidAmount: 0,
      discountTakenAmount: 0,
      writtenOffAmount: 0,
      recoveredAmount: 0,
      status: 'OPEN',
      payments: [],
      history: [
        {
          id: 'ARH-001-1',
          date: '2026-11-30',
          refNo: 'AR-2026-001',
          actionType: 'CREDIT_SALE',
          description: 'Penjualan kredit dengan klausul diskon 2/10, n/30 (batas diskon 10/12/2026)',
          calculationDetail: 'Tagihan Bruto Rp 4.650.000 · Potongan 2% = Rp 93.000 jika lunas <= 10 hari',
          amount: 4650000
        }
      ]
    },
    {
      id: 'AR-002',
      invoiceNo: 'AR-2026-002',
      customerId: 'C04',
      customerName: 'Pelanggan Korporat Sudirman',
      issueDate: '2026-11-18',
      dueDate: '2026-12-18',
      description: 'Kontrak Jasa Deep Clean & Repaint 40 psg Sepatu Kantor (Termin 3/15, n/30)',
      hasDiscountClause: true,
      discountPercent: 3,
      discountDays: 15,
      netDays: 30,
      termsLabel: '3/15, n/30',
      discountDeadlineDate: '2026-12-03',
      revenueAccountCode: '4-1002',
      originalAmount: 6000000,
      paidAmount: 0,
      discountTakenAmount: 0,
      writtenOffAmount: 0,
      recoveredAmount: 0,
      status: 'OPEN',
      payments: [],
      history: [
        {
          id: 'ARH-002-1',
          date: '2026-11-18',
          refNo: 'AR-2026-002',
          actionType: 'CREDIT_SALE',
          description: 'Penjualan kredit jasa perawatan sepatu dengan termin 3/15, n/30 (batas diskon 03/12/2026)',
          calculationDetail: 'Tagihan Bruto Rp 6.000.000 (Masa diskon berakhir 03/12/2026)',
          amount: 6000000
        }
      ]
    },
    {
      id: 'AR-003',
      invoiceNo: 'AR-2026-003',
      customerId: 'C03',
      customerName: 'Kolektor Sneakers Jakarta',
      issueDate: '2026-10-20',
      dueDate: '2026-11-19',
      description: 'Sepatu Formal Oxford Kulit Sapi & Sendal Travel Slip-On (Reguler n/30)',
      hasDiscountClause: false,
      discountPercent: 0,
      discountDays: 0,
      netDays: 30,
      termsLabel: 'n/30 (Tanpa Diskon)',
      revenueAccountCode: '4-1001',
      originalAmount: 3500000,
      paidAmount: 1000000,
      discountTakenAmount: 0,
      writtenOffAmount: 0,
      recoveredAmount: 0,
      status: 'PARTIAL',
      payments: [
        {
          id: 'ARP-003-1',
          refNo: 'BYR-AR-001',
          date: '2026-11-25',
          paymentType: 'NO_DISCOUNT_REGULAR',
          cashReceived: 1000000,
          discountGiven: 0,
          totalSettled: 1000000,
          targetAccountCode: '1-1002',
          notes: 'Cicilan tahap 1 via Transfer Bank BCA',
          journalEntryId: 'JE-0010'
        }
      ],
      history: [
        {
          id: 'ARH-003-1',
          date: '2026-10-20',
          refNo: 'AR-2026-003',
          actionType: 'CREDIT_SALE',
          description: 'Penjualan kredit reguler tanpa klausul diskon (n/30)',
          calculationDetail: 'Tagihan Bruto Rp 3.500.000',
          amount: 3500000
        },
        {
          id: 'ARH-003-2',
          date: '2026-11-25',
          refNo: 'BYR-AR-001',
          actionType: 'PAYMENT',
          description: 'Cicilan pelunasan piutang via Bank BCA',
          calculationDetail: 'Rp 3.500.000 - Rp 1.000.000 = Sisa Rp 2.500.000',
          amount: 1000000
        }
      ]
    },
    {
      id: 'AR-004',
      invoiceNo: 'AR-2026-004',
      customerId: 'C02',
      customerName: 'Komunitas Lari Senayan',
      issueDate: '2026-09-10',
      dueDate: '2026-10-10',
      description: 'Paket Sendal Gunung Trail Grip & Tali Sepatu Event Lari (Reguler n/30)',
      hasDiscountClause: false,
      discountPercent: 0,
      discountDays: 0,
      netDays: 30,
      termsLabel: 'n/30 (Tanpa Diskon)',
      revenueAccountCode: '4-1001',
      originalAmount: 2200000,
      paidAmount: 0,
      discountTakenAmount: 0,
      writtenOffAmount: 0,
      recoveredAmount: 0,
      status: 'OPEN',
      payments: [],
      history: [
        {
          id: 'ARH-004-1',
          date: '2026-09-10',
          refNo: 'AR-2026-004',
          actionType: 'CREDIT_SALE',
          description: 'Penjualan kredit reguler tanpa diskon (jatuh tempo 10/10/2026)',
          calculationDetail: 'Tagihan Bruto Rp 2.200.000',
          amount: 2200000
        }
      ]
    },
    {
      id: 'AR-005',
      invoiceNo: 'AR-2026-005',
      customerId: 'C03',
      customerName: 'Kolektor Sneakers Jakarta',
      issueDate: '2026-08-01',
      dueDate: '2026-08-31',
      description: 'Jasa Unyellowing, Repaint & Perawatan Suede Koleksi Lama (n/30)',
      hasDiscountClause: false,
      discountPercent: 0,
      discountDays: 0,
      netDays: 30,
      termsLabel: 'n/30 (Tanpa Diskon)',
      revenueAccountCode: '4-1002',
      originalAmount: 1800000,
      paidAmount: 0,
      discountTakenAmount: 0,
      writtenOffAmount: 0,
      recoveredAmount: 0,
      status: 'OPEN',
      payments: [],
      history: [
        {
          id: 'ARH-005-1',
          date: '2026-08-01',
          refNo: 'AR-2026-005',
          actionType: 'CREDIT_SALE',
          description: 'Penjualan kredit jasa restorasi (lewat jatuh tempo >90 hari)',
          calculationDetail: 'Tagihan Bruto Rp 1.800.000',
          amount: 1800000
        }
      ]
    }
  ];
}

export function getDefaultAllowanceRecords(): AllowanceProvisionRecord[] {
  return [
    {
      id: 'CKP-001',
      refNo: 'CKP-AWAL',
      date: '2026-11-30',
      basis: 'RECEIVABLES_PCT',
      basisDetail: 'Penyisihan awal cadangan piutang tak tertagih',
      targetAllowanceBalance: 2000000,
      previousAllowanceBalance: 0,
      adjustmentAmount: 2000000,
      journalEntryId: 'JE-0011'
    }
  ];
}

export function getDefaultDiscountAnalyses(): DiscountAnalysisRecord[] {
  return [
    {
      id: 'DA-001',
      date: '2026-12-01',
      invoiceNo: 'AR-2026-001',
      customerName: 'Komunitas Lari Senayan',
      invoiceAmount: 4650000,
      discountPercent: 2,
      discountDays: 10,
      netDays: 30,
      opportunityReturnAnnualPct: 24,
      opportunityDescription: 'Peluang restock promo Sneakers Fast-Moving (estimasi return 24%/thn)',
      impliedAnnualDiscountCostPct: 37.24,
      discountRupiahValue: 93000,
      opportunityRupiahValue: 59907,
      netBenefitTakingDiscount: 33093,
      recommendation: 'TAKE_DISCOUNT',
      explanation: 'Biaya/imbal hasil implisit diskon 2/10, n/30 sebesar 37.24%/thn lebih tinggi daripada return peluang lain (24.0%/thn), sehingga mengambil atau menawarkan pelunasan diskon lebih menguntungkan sebesar Rp 33.093.'
    }
  ];
}

export function getDefaultPayables(): PayableInvoice[] {
  return [
    {
      id: 'AP-001',
      billNo: 'PO-2026-002',
      supplierName: 'Pengrajin Kulit Garut',
      issueDate: '2026-11-28',
      dueDate: '2026-12-28',
      description: '5 psg Sepatu Formal Oxford Kulit Sapi Asli (Batch FRM-01-B) — Potongan Faktur Rp 100.000, Termin 2/10, n/30',
      productId: 'P02',
      batchId: 'B-014',
      batchCode: 'FRM-01-B',
      grossAmount: 2250000,
      directDiscountAmount: 100000,
      originalAmount: 2150000,
      hasDiscountClause: true,
      discountPercent: 2,
      discountDays: 10,
      netDays: 30,
      termsLabel: '2/10, n/30',
      discountDeadlineDate: '2026-12-08',
      paidAmount: 0,
      discountReceivedAmount: 0,
      status: 'OPEN',
      payments: [],
      history: [
        {
          id: 'APH-001-1',
          date: '2026-11-28',
          refNo: 'PO-2026-002',
          actionType: 'CREDIT_PURCHASE',
          description: 'Pembelian kredit stok dengan diskon faktur langsung Rp 100.000 & termin 2/10, n/30',
          calculationDetail: 'Bruto Rp 2.250.000 - Diskon Faktur Rp 100.000 = Utang Bersih Rp 2.150.000 (Diskon 2% = Rp 43.000 jika lunas <= 08/12/2026)',
          amount: 2150000
        }
      ]
    },
    {
      id: 'AP-002',
      billNo: 'PO-2026-003',
      supplierName: 'Studio Sol Bandung',
      issueDate: '2026-11-15',
      dueDate: '2026-12-15',
      description: '20 psg Outsole Karet Cupsole Anti-Slip (Batch OUT-01-B) — Termin 2/15, n/30',
      productId: 'P09',
      batchId: 'B-015',
      batchCode: 'OUT-01-B',
      grossAmount: 1100000,
      directDiscountAmount: 0,
      originalAmount: 1100000,
      hasDiscountClause: true,
      discountPercent: 2,
      discountDays: 15,
      netDays: 30,
      termsLabel: '2/15, n/30',
      discountDeadlineDate: '2026-11-30',
      paidAmount: 0,
      discountReceivedAmount: 0,
      status: 'OPEN',
      payments: [],
      history: [
        {
          id: 'APH-002-1',
          date: '2026-11-15',
          refNo: 'PO-2026-003',
          actionType: 'CREDIT_PURCHASE',
          description: 'Pembelian kredit bahan sol dengan termin 2/15, n/30 (batas diskon 30/11/2026)',
          calculationDetail: 'Bruto Rp 1.100.000 · Jatuh tempo 15/12/2026',
          amount: 1100000
        }
      ]
    }
  ];
}

export function getDefaultPurchaseOrders(): PurchaseOrderRecord[] {
  return [
    {
      id: 'PO-REC-001',
      refNo: 'PO-2026-001',
      date: '2026-10-10',
      supplierName: 'PT Karya Alas Nusantara',
      productId: 'P01',
      productName: 'Sneakers Urban Low Canvas-Suede',
      batchId: 'B-013',
      batchCode: 'SNK-01-B',
      qty: 8,
      unitCost: 290000,
      grossTotal: 2320000,
      directDiscountAmount: 0,
      netTotal: 2320000,
      paymentSource: 'BANK',
      termsLabel: 'Tunai / Transfer Bank',
      journalEntryId: 'JE-0002'
    },
    {
      id: 'PO-REC-002',
      refNo: 'PO-2026-003',
      date: '2026-11-15',
      supplierName: 'Studio Sol Bandung',
      productId: 'P09',
      productName: 'Outsole Karet Cupsole Anti-Slip',
      batchId: 'B-015',
      batchCode: 'OUT-01-B',
      qty: 20,
      unitCost: 55000,
      grossTotal: 1100000,
      directDiscountAmount: 0,
      netTotal: 1100000,
      paymentSource: 'CREDIT',
      termsLabel: '2/15, n/30',
      payableId: 'AP-002',
      journalEntryId: 'JE-0012'
    },
    {
      id: 'PO-REC-003',
      refNo: 'PO-2026-002',
      date: '2026-11-28',
      supplierName: 'Pengrajin Kulit Garut',
      productId: 'P02',
      productName: 'Sepatu Formal Oxford Kulit Sapi Asli',
      batchId: 'B-014',
      batchCode: 'FRM-01-B',
      qty: 5,
      unitCost: 450000,
      grossTotal: 2250000,
      discountMode: 'AMOUNT',
      discountValue: 100000,
      directDiscountAmount: 100000,
      discountNote: 'Potongan faktur pembelian grosir 5 psg',
      netTotal: 2150000,
      paymentSource: 'CREDIT',
      termsLabel: '2/10, n/30',
      payableId: 'AP-001',
      journalEntryId: 'JE-0013'
    }
  ];
}

export class ERPManager {
  private data: ERPData;
  private seqCounter = 0;
  private inMemorySessionUserId: string | null = null;

  private nextUid(prefix: string): string {
    this.seqCounter = (this.seqCounter + 1) % 1000;
    return `${prefix}-${Date.now().toString().slice(-5)}${String(this.seqCounter).padStart(3, '0')}`;
  }

  private readSessionUserId(): string | null {
    if (typeof localStorage !== 'undefined') {
      return localStorage.getItem(SESSION_KEY);
    }
    return this.inMemorySessionUserId;
  }

  private writeSessionUserId(userId: string | null): void {
    this.inMemorySessionUserId = userId;
    if (typeof localStorage !== 'undefined') {
      if (userId) {
        localStorage.setItem(SESSION_KEY, userId);
      } else {
        localStorage.removeItem(SESSION_KEY);
      }
    }
  }

  constructor() {
    this.data = this.load();
  }

  // --- AUTHENTICATION, USER MANAGEMENT & RBAC ---
  public getUsers(): UserAccount[] {
    if (!this.data.users || this.data.users.length === 0) {
      this.data.users = getDefaultUsers();
    }
    return [...this.data.users];
  }

  public getCurrentUser(): UserAccount | null {
    const uid = this.readSessionUserId();
    if (!uid) return null;
    const found = this.getUsers().find((u) => u.id === uid && u.isActive);
    if (!found) {
      this.writeSessionUserId(null);
      return null;
    }
    return { ...found };
  }

  public login(identifier: string, password: string): { success: boolean; user?: UserAccount; message?: string } {
    const cleanId = identifier.trim().toLowerCase();
    const cleanPw = password.trim();
    if (!cleanId || !cleanPw) {
      return { success: false, message: 'Username/email dan password/PIN wajib diisi.' };
    }
    const users = this.getUsers();
    const matched = users.find((u) => {
      const uname = u.username.toLowerCase();
      const shortUname = uname.split('@')[0];
      return uname === cleanId || shortUname === cleanId;
    });
    if (!matched) {
      return { success: false, message: 'Akun tidak ditemukan. Periksa username/email atau pilih akun demo.' };
    }
    if (!matched.isActive) {
      return { success: false, message: `Akun "${matched.name}" sedang dinonaktifkan oleh Pemilik.` };
    }
    if (matched.password !== cleanPw) {
      return { success: false, message: 'Password atau PIN salah. Silakan coba lagi.' };
    }
    this.writeSessionUserId(matched.id);
    return { success: true, user: { ...matched } };
  }

  public loginQuickDemo(userId: string): UserAccount {
    const found = this.getUsers().find((u) => u.id === userId);
    if (!found) throw new Error('Akun demo tidak ditemukan.');
    if (!found.isActive) throw new Error(`Akun "${found.name}" sedang dinonaktifkan.`);
    this.writeSessionUserId(found.id);
    return { ...found };
  }

  public logout(): void {
    this.writeSessionUserId(null);
  }

  public getStaffPermissions(): StaffPermissionPolicy {
    if (!this.data.staffPermissions) {
      this.data.staffPermissions = getDefaultStaffPermissions();
    }
    return { ...this.data.staffPermissions };
  }

  public hasPermission(key: PermissionKey, user?: UserAccount | null): boolean {
    const target = user !== undefined ? user : this.getCurrentUser();
    if (!target || !target.isActive) return false;
    if (target.role === 'BUYER') return false;
    if (target.role === 'OWNER') return true;
    if (target.role === 'TREASURER') {
      switch (key) {
        case 'VIEW_REPORTS':
        case 'EXPORT_EXCEL':
        case 'VIEW_COA_READONLY':
        case 'MANAGE_RECEIVABLES_SENSITIVE':
        case 'MANAGE_PAYABLES_AND_BONDS':
        case 'MANAGE_ASSETS_AND_PAYROLL':
        case 'MANAGE_MANUAL_JOURNAL_VOID':
        case 'APPROVE_PETTY_CASH':
          return true;
        case 'MANAGE_COA':
        case 'MANAGE_CAPITAL_EQUITY':
        case 'MANAGE_USERS':
          return false;
        default:
          return false;
      }
    }

    const p = this.getStaffPermissions();
    switch (key) {
      case 'VIEW_REPORTS':
        return p.allowStaffViewReports;
      case 'EXPORT_EXCEL':
        return p.allowStaffExportExcel;
      case 'VIEW_COA_READONLY':
        return p.allowStaffViewCOAReadOnly || p.allowStaffManualJournalAndVoid;
      case 'MANAGE_COA':
        return false;
      case 'MANAGE_RECEIVABLES_SENSITIVE':
        return p.allowStaffManageReceivableSensitive;
      case 'MANAGE_PAYABLES_AND_BONDS':
        return p.allowStaffManagePayablesAndBonds;
      case 'MANAGE_ASSETS_AND_PAYROLL':
        return p.allowStaffManageAssetsAndPayroll;
      case 'MANAGE_CAPITAL_EQUITY':
        return p.allowStaffManageCapitalEquity;
      case 'MANAGE_MANUAL_JOURNAL_VOID':
        return p.allowStaffManualJournalAndVoid;
      case 'APPROVE_PETTY_CASH':
        return false;
      case 'MANAGE_USERS':
        return false;
      default:
        return false;
    }
  }

  public assertPermission(key: PermissionKey, actionLabel: string): void {
    const active = this.getCurrentUser();
    if (!active) {
      if (typeof localStorage !== 'undefined' || this.inMemorySessionUserId !== null) {
        throw new Error(`Sesi tidak aktif. Silakan login terlebih dahulu sebelum melakukan "${actionLabel}".`);
      }
      return;
    }
    if (!this.hasPermission(key, active)) {
      const roleName = formatUserRoleLabel(active.role);
      throw new Error(
        `Akses terbatas (Peran ${roleName}): "${actionLabel}" hanya diizinkan untuk ${
          key === 'APPROVE_PETTY_CASH' ? 'Pemilik atau Bendahara' : 'Pemilik atau jika izin telah dibuka di Pengaturan Hak Akses'
        }.`
      );
    }
  }

  public updateStaffPermissions(next: Partial<StaffPermissionPolicy>): StaffPermissionPolicy {
    this.assertPermission('MANAGE_USERS', 'Ubah Pengaturan Hak Akses Karyawan');
    const updated: StaffPermissionPolicy = {
      ...this.getStaffPermissions(),
      ...next,
    };
    this.data.staffPermissions = updated;
    this.save();
    return { ...updated };
  }

  public registerBuyer(params: {
    name: string;
    username: string;
    password: string;
    confirmPassword: string;
    phone?: string;
    address?: string;
  }): { success: boolean; user?: UserAccount; message?: string } {
    const cleanName = params.name.trim();
    const cleanUsername = params.username.trim().toLowerCase();
    const cleanPw = params.password.trim();
    const cleanConfirm = params.confirmPassword.trim();
    const cleanPhone = params.phone?.trim() || '-';
    const cleanAddress = params.address?.trim() || 'Alamat belum diisi';

    if (cleanName.length < 2) {
      return { success: false, message: 'Nama lengkap minimal 2 karakter.' };
    }
    if (cleanUsername.length < 4 || /\s/.test(cleanUsername)) {
      return {
        success: false,
        message: 'Email atau username minimal 4 karakter dan tanpa spasi.',
      };
    }
    if (cleanPw.length < 6) {
      return {
        success: false,
        message: 'Password minimal 6 karakter demi keamanan akun Anda.',
      };
    }
    if (cleanPw !== cleanConfirm) {
      return {
        success: false,
        message: 'Konfirmasi password tidak cocok dengan password.',
      };
    }

    const users = this.getUsers();
    const shortInput = cleanUsername.split('@')[0];
    const duplicate = users.some((u) => {
      const existing = u.username.toLowerCase();
      return existing === cleanUsername || (cleanUsername.includes('@') === false && existing.split('@')[0] === shortInput);
    });
    if (duplicate) {
      return {
        success: false,
        message: `Email/username "${cleanUsername}" sudah terdaftar. Silakan masuk melalui tab Login.`,
      };
    }

    // Buat entri pelanggan Retail tertaut otomatis ke akun pembeli
    if (!this.data.customers) this.data.customers = [];
    const nextCustNo = this.data.customers.length + 1;
    const customerCode = `CUS-${String(nextCustNo).padStart(3, '0')}`;
    const linkedCustomer: Customer = {
      id: this.nextUid('C-BUY'),
      code: customerCode,
      name: cleanName,
      phone: cleanPhone,
      type: 'RETAIL',
      customerTier: 'RETAIL',
      address: cleanAddress,
      creditLimit: 0,
    };
    this.data.customers.push(linkedCustomer);

    const newBuyer: UserAccount = {
      id: this.nextUid('USR-BUYER'),
      name: cleanName,
      username: cleanUsername,
      password: cleanPw,
      role: 'BUYER',
      jobTitle: 'Pembeli Eksternal',
      linkedCustomerId: linkedCustomer.id,
      phone: cleanPhone,
      address: cleanAddress,
      isActive: true,
      isSystemDefault: false,
      createdAt: new Date().toISOString().split('T')[0],
    };

    this.data.users = [...users, newBuyer];
    this.save();
    this.writeSessionUserId(newBuyer.id);
    return { success: true, user: { ...newBuyer } };
  }

  public createUser(params: {
    name: string;
    username: string;
    password: string;
    role: UserRole;
    jobTitle?: string;
    phone?: string;
    address?: string;
  }): UserAccount {
    this.assertPermission('MANAGE_USERS', 'Tambah Akun Pengguna');
    const cleanName = params.name.trim();
    const cleanUsername = params.username.trim().toLowerCase();
    const cleanPw = params.password.trim();
    if (!cleanName || !cleanUsername || cleanPw.length < 4) {
      throw new Error('Nama lengkap, username/email, dan password/PIN (min. 4 karakter) wajib diisi.');
    }
    const users = this.getUsers();
    if (users.some((u) => u.username.toLowerCase() === cleanUsername)) {
      throw new Error(`Username/email "${cleanUsername}" sudah digunakan akun lain.`);
    }
    const idPrefix =
      params.role === 'OWNER'
        ? 'USR-OWNER'
        : params.role === 'TREASURER'
        ? 'USR-TREASURER'
        : params.role === 'BUYER'
        ? 'USR-BUYER'
        : 'USR-STAFF';
    const defaultTitle =
      params.role === 'OWNER'
        ? 'Pemilik / Pengelola'
        : params.role === 'TREASURER'
        ? 'Bendahara Keuangan'
        : params.role === 'BUYER'
        ? 'Pembeli Eksternal'
        : 'Karyawan Operasional';

    let linkedCustomerId: string | undefined;
    if (params.role === 'BUYER') {
      if (!this.data.customers) this.data.customers = [];
      const cust: Customer = {
        id: this.nextUid('C-BUY'),
        code: `CUS-${String(this.data.customers.length + 1).padStart(3, '0')}`,
        name: cleanName,
        phone: params.phone?.trim() || '-',
        type: 'RETAIL',
        customerTier: 'RETAIL',
        address: params.address?.trim() || 'Pelanggan Online STEPLAB',
        creditLimit: 0,
      };
      this.data.customers.push(cust);
      linkedCustomerId = cust.id;
    }

    const newUser: UserAccount = {
      id: this.nextUid(idPrefix),
      name: cleanName,
      username: cleanUsername,
      password: cleanPw,
      role: params.role,
      jobTitle: params.jobTitle?.trim() || defaultTitle,
      linkedCustomerId,
      phone: params.phone?.trim(),
      address: params.address?.trim(),
      isActive: true,
      isSystemDefault: false,
      createdAt: new Date().toISOString().split('T')[0],
    };
    this.data.users = [...users, newUser];
    this.save();
    return { ...newUser };
  }

  public updateUser(params: {
    id: string;
    name: string;
    username: string;
    password?: string;
    role: UserRole;
    jobTitle?: string;
    isActive: boolean;
  }): UserAccount {
    this.assertPermission('MANAGE_USERS', 'Ubah Akun Pengguna');
    const users = this.getUsers();
    const idx = users.findIndex((u) => u.id === params.id);
    if (idx === -1) throw new Error('Pengguna tidak ditemukan.');
    const cur = users[idx];
    const cleanName = params.name.trim();
    const cleanUsername = params.username.trim().toLowerCase();
    if (!cleanName || !cleanUsername) {
      throw new Error('Nama dan username/email wajib diisi.');
    }
    if (users.some((u) => u.id !== params.id && u.username.toLowerCase() === cleanUsername)) {
      throw new Error(`Username/email "${cleanUsername}" sudah dipakai akun lain.`);
    }
    const activeOwnersAfter = users.filter((u) =>
      u.id === params.id ? params.role === 'OWNER' && params.isActive : u.role === 'OWNER' && u.isActive
    );
    if (activeOwnersAfter.length === 0) {
      throw new Error('Sistem harus memiliki minimal 1 akun Pemilik yang aktif.');
    }
    let linkedCustomerId = cur.linkedCustomerId;
    if (params.role === 'BUYER' && !linkedCustomerId) {
      linkedCustomerId = this.nextUid('C-BUY');
      const nextList = this.data.customers || [];
      this.data.customers = [
        ...nextList,
        {
          id: linkedCustomerId,
          code: `CUS-${String(nextList.length + 1).padStart(3, '0')}`,
          name: cleanName,
          type: 'RETAIL',
          customerTier: 'RETAIL',
          creditLimit: 0,
          phone: cur.phone || '-',
          address: cur.address || 'Pelanggan Online STEPLAB',
        },
      ];
    }
    const updated: UserAccount = {
      ...cur,
      name: cleanName,
      username: cleanUsername,
      password: params.password && params.password.trim().length >= 4 ? params.password.trim() : cur.password,
      role: params.role,
      jobTitle: params.jobTitle?.trim() || cur.jobTitle,
      linkedCustomerId,
      isActive: params.isActive,
    };
    users[idx] = updated;
    this.data.users = users;
    this.save();
    return { ...updated };
  }

  public toggleUserActive(userId: string): UserAccount {
    this.assertPermission('MANAGE_USERS', 'Aktif/Nonaktifkan Akun Pengguna');
    const users = this.getUsers();
    const idx = users.findIndex((u) => u.id === userId);
    if (idx === -1) throw new Error('Pengguna tidak ditemukan.');
    const cur = users[idx];
    const currentSession = this.getCurrentUser();
    if (currentSession?.id === userId && cur.isActive) {
      throw new Error('Tidak dapat menonaktifkan akun Anda sendiri yang sedang login.');
    }
    if (cur.role === 'OWNER' && cur.isActive) {
      const otherActiveOwner = users.some((u) => u.id !== userId && u.role === 'OWNER' && u.isActive);
      if (!otherActiveOwner) {
        throw new Error('Sistem harus memiliki minimal 1 akun Pemilik yang aktif.');
      }
    }
    users[idx] = { ...cur, isActive: !cur.isActive };
    this.data.users = users;
    this.save();
    return { ...users[idx] };
  }

  public deleteUser(userId: string): void {
    this.assertPermission('MANAGE_USERS', 'Hapus Akun Pengguna');
    const users = this.getUsers();
    const target = users.find((u) => u.id === userId);
    if (!target) throw new Error('Pengguna tidak ditemukan.');
    if (target.isSystemDefault) {
      throw new Error(`Akun bawaan (${target.name}) tidak dapat dihapus; gunakan Nonaktifkan jika perlu.`);
    }
    const currentSession = this.getCurrentUser();
    if (currentSession?.id === userId) {
      throw new Error('Tidak dapat menghapus akun yang sedang aktif login.');
    }
    this.data.users = users.filter((u) => u.id !== userId);
    this.save();
  }

  private getActorStamp(): {
    createdByUserId: string;
    createdByName: string;
    createdByRole: UserRole;
    createdAtIso: string;
  } {
    const active = this.getCurrentUser();
    if (active) {
      return {
        createdByUserId: active.id,
        createdByName: active.name,
        createdByRole: active.role,
        createdAtIso: new Date().toISOString(),
      };
    }
    return {
      createdByUserId: 'USR-OWNER-01',
      createdByName: 'Hafizh Fadhlurrohman',
      createdByRole: 'OWNER',
      createdAtIso: new Date().toISOString(),
    };
  }

  private stampActor<T extends { createdByUserId?: string; createdByName?: string; createdByRole?: UserRole }>(
    record: T
  ): T {
    const stamp = this.getActorStamp();
    return {
      ...record,
      createdByUserId: stamp.createdByUserId,
      createdByName: stamp.createdByName,
      createdByRole: stamp.createdByRole,
    };
  }

  private pushJournalEntry(entry: JournalEntry): JournalEntry {
    const stamp = this.getActorStamp();
    const resolvedCategory = classifyJournalCategory(entry);
    const stamped: JournalEntry = {
      ...entry,
      journalCategory: resolvedCategory,
      eventTitle: entry.eventTitle || entry.memo,
      createdByUserId: entry.createdByUserId || stamp.createdByUserId,
      createdByName: entry.createdByName || stamp.createdByName,
      createdByRole: entry.createdByRole || stamp.createdByRole,
      createdAtIso: entry.createdAtIso || stamp.createdAtIso,
    };
    this.data.journalEntries.push(stamped);
    return stamped;
  }

  public getData(): ERPData {
    return {
      ...this.data,
      journalEntries: [...this.data.journalEntries],
      inventoryBatches: [...this.data.inventoryBatches],
      vendors: [...(this.data.vendors || [])],
      products: [...this.data.products],
      services: [...(this.data.services || getDefaultServices())],
      salesOrders: [...this.data.salesOrders],
      purchaseOrders: [...(this.data.purchaseOrders || [])],
      purchaseReturns: [...(this.data.purchaseReturns || [])],
      salesReturns: [...(this.data.salesReturns || [])],
      accountCategories: [...(this.data.accountCategories || getDefaultAccountCategories())],
      chartOfAccounts: [...this.data.chartOfAccounts],
      fixedAssets: [...(this.data.fixedAssets || [])],
      prepaidInsurances: [...(this.data.prepaidInsurances || [])],
      pettyCashConfig: this.data.pettyCashConfig
        ? { ...this.data.pettyCashConfig }
        : getDefaultPettyCashConfig(),
      pettyCashTransactions: [...(this.data.pettyCashTransactions || [])],
      pettyCashFundingRequests: [...(this.data.pettyCashFundingRequests || [])],
      receivables: [...(this.data.receivables || [])],
      payables: [...(this.data.payables || [])],
      allowanceRecords: [...(this.data.allowanceRecords || [])],
      discountAnalyses: [...(this.data.discountAnalyses || [])],
      users: [...(this.data.users || getDefaultUsers())],
      staffPermissions: this.data.staffPermissions
        ? { ...this.data.staffPermissions }
        : getDefaultStaffPermissions(),
      singleEntryTransactions: [...(this.data.singleEntryTransactions || [])],
    };
  }

  public load(): ERPData {
    const raw = (typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null);
    if (!raw) {
      const init = getDefaultERPData();
      applyDefaultActorStamps(init);
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(init));
      }
      return init;
    }
    try {
      const parsed = JSON.parse(raw) as ERPData;
      const defaultTreasurer = getDefaultUsers().find((u) => u.role === 'TREASURER');
      const defaultBuyer = getDefaultUsers().find((u) => u.role === 'BUYER');
      if (parsed.seedVersion !== STEPLAB_SEED_VERSION) {
        const fresh = getDefaultERPData();
        if (parsed.users && parsed.users.length > 0) {
          fresh.users = parsed.users.map((u) =>
            u.username.endsWith('@sollangkah.id')
              ? { ...u, username: u.username.replace('@sollangkah.id', '@steplab.id') }
              : u
          );
          if (defaultTreasurer && !fresh.users.some((u) => u.role === 'TREASURER' || u.id === defaultTreasurer.id)) {
            fresh.users.splice(1, 0, defaultTreasurer);
          }
          if (defaultBuyer && !fresh.users.some((u) => u.role === 'BUYER' || u.id === defaultBuyer.id)) {
            fresh.users.push(defaultBuyer);
          }
        }
        if (parsed.staffPermissions) {
          fresh.staffPermissions = parsed.staffPermissions;
        }
        applyDefaultActorStamps(fresh);
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
        }
        return fresh;
      }
      let needsSave = false;

      if (!parsed.users || parsed.users.length === 0) {
        parsed.users = getDefaultUsers();
        needsSave = true;
      } else {
        if (defaultTreasurer && !parsed.users.some((u) => u.role === 'TREASURER' || u.id === defaultTreasurer.id)) {
          parsed.users.splice(1, 0, defaultTreasurer);
          needsSave = true;
        }
        if (defaultBuyer && !parsed.users.some((u) => u.role === 'BUYER' || u.id === defaultBuyer.id)) {
          parsed.users.push(defaultBuyer);
          needsSave = true;
        }
      }

      if (!parsed.pettyCashFundingRequests) {
        parsed.pettyCashFundingRequests = [];
        needsSave = true;
      }

      if (!parsed.vendors) {
        parsed.vendors = [];
        needsSave = true;
      }
      if (!parsed.purchaseReturns) {
        parsed.purchaseReturns = [];
        needsSave = true;
      }
      if (!parsed.salesReturns) {
        parsed.salesReturns = [];
        needsSave = true;
      }

      if (!parsed.services || parsed.services.length === 0) {
        parsed.services = getDefaultServices();
        needsSave = true;
      }

      if (!parsed.accountCategories || parsed.accountCategories.length === 0) {
        parsed.accountCategories = getDefaultAccountCategories();
        needsSave = true;
      } else {
        const defaultCats = getDefaultAccountCategories();
        const catIds = new Set(parsed.accountCategories.map((c) => c.id));
        for (const cat of defaultCats) {
          if (!catIds.has(cat.id)) {
            parsed.accountCategories.push(cat);
            needsSave = true;
          }
        }
      }

      const defaultCOA = getDefaultERPData().chartOfAccounts;
      const defaultMap = new Map(defaultCOA.map((a) => [a.code, a]));
      const existingCodes = new Set(parsed.chartOfAccounts.map((a) => a.code));
      for (const acc of defaultCOA) {
        if (!existingCodes.has(acc.code)) {
          parsed.chartOfAccounts.push(acc);
          needsSave = true;
        }
      }
      for (const acc of parsed.chartOfAccounts) {
        const def = defaultMap.get(acc.code);
        const inferredCat = inferCategoryIdForAccount(acc, parsed.accountCategories);
        if (!acc.categoryId) {
          acc.categoryId = def?.categoryId || inferredCat;
          needsSave = true;
        }
        if (acc.isActive === undefined) {
          acc.isActive = true;
          needsSave = true;
        }
        if (acc.isSystem === undefined && def?.isSystem) {
          acc.isSystem = true;
          needsSave = true;
        }
        if (!acc.description && def?.description) {
          acc.description = def.description;
          needsSave = true;
        }
        if (!acc.singleEntryGroup && def?.singleEntryGroup) {
          acc.singleEntryGroup = def.singleEntryGroup;
          needsSave = true;
        }
        if (!acc.singleEntryLabel && def?.singleEntryLabel) {
          acc.singleEntryLabel = def.singleEntryLabel;
          needsSave = true;
        }
      }

      if (!parsed.fixedAssets) {
        parsed.fixedAssets = getDefaultFixedAssets();
        parsed.prepaidInsurances = getDefaultPrepaidInsurances();
        const assetInitJournal = getDefaultERPData().journalEntries.find((j) => j.id === 'JE-0007');
        if (assetInitJournal && !parsed.journalEntries.some((j) => j.id === 'JE-0007')) {
          parsed.journalEntries.push(assetInitJournal);
          parsed.initialCapital = (parsed.initialCapital || 0) + 1211000000;
        }
        needsSave = true;
      }

      if (!parsed.prepaidInsurances) {
        parsed.prepaidInsurances = getDefaultPrepaidInsurances();
        needsSave = true;
      }

      if (!parsed.pettyCashConfig) {
        parsed.pettyCashConfig = getDefaultPettyCashConfig();
        parsed.pettyCashTransactions = getDefaultPettyCashTransactions();
        const pcJournal = getDefaultERPData().journalEntries.find((j) => j.id === 'JE-0008');
        if (pcJournal && !parsed.journalEntries.some((j) => j.id === 'JE-0008')) {
          parsed.journalEntries.push(pcJournal);
        }
        needsSave = true;
      }

      if (!parsed.receivables) {
        parsed.receivables = getDefaultReceivables();
        parsed.allowanceRecords = getDefaultAllowanceRecords();
        parsed.discountAnalyses = getDefaultDiscountAnalyses();
        const defaults = getDefaultERPData().journalEntries;
        for (const jeId of ['JE-0009', 'JE-0010', 'JE-0011']) {
          const found = defaults.find((j) => j.id === jeId);
          if (found && !parsed.journalEntries.some((j) => j.id === jeId)) {
            parsed.journalEntries.push(found);
          }
        }
        needsSave = true;
      }

      if (!parsed.payables) {
        parsed.payables = getDefaultPayables();
        parsed.purchaseOrders = parsed.purchaseOrders || getDefaultPurchaseOrders();
        const defaults = getDefaultERPData();
        for (const bId of ['B-014', 'B-015']) {
          const bFound = defaults.inventoryBatches.find((b) => b.id === bId);
          if (bFound && !parsed.inventoryBatches.some((b) => b.id === bId)) {
            parsed.inventoryBatches.push(bFound);
          }
        }
        for (const mId of ['MOV-019', 'MOV-020']) {
          const mFound = defaults.inventoryMovements.find((m) => m.id === mId);
          if (mFound && !parsed.inventoryMovements.some((m) => m.id === mId)) {
            parsed.inventoryMovements.push(mFound);
          }
        }
        for (const jeId of ['JE-0012', 'JE-0013']) {
          const jeFound = defaults.journalEntries.find((j) => j.id === jeId);
          if (jeFound && !parsed.journalEntries.some((j) => j.id === jeId)) {
            parsed.journalEntries.push(jeFound);
          }
        }
        needsSave = true;
      }

      const acc41003 = parsed.chartOfAccounts.find((a) => a.code === '4-1003');
      if (acc41003 && acc41003.name === 'Potongan Penjualan (Diskon Termin)') {
        acc41003.name = 'Diskon & Potongan Penjualan';
        acc41003.description = 'Potongan penjualan dagang langsung di kasir dan potongan pelunasan cepat piutang termin (kontra pendapatan).';
        needsSave = true;
      }

      if (!parsed.users || parsed.users.length === 0) {
        parsed.users = getDefaultUsers();
        needsSave = true;
      } else {
        for (const u of parsed.users) {
          if (u.username.endsWith('@sollangkah.id')) {
            u.username = u.username.replace('@sollangkah.id', '@steplab.id');
            needsSave = true;
          }
        }
      }
      const p03 = parsed.products?.find((p) => p.id === 'P03');
      if (p03 && p03.imageKey === 'sneakers') {
        p03.imageKey = 'running';
        needsSave = true;
      }
      const p04 = parsed.products?.find((p) => p.id === 'P04');
      if (p04 && p04.imageKey === 'sneakers') {
        p04.imageKey = 'court';
        needsSave = true;
      }
      if (!parsed.staffPermissions) {
        parsed.staffPermissions = getDefaultStaffPermissions();
        needsSave = true;
      }
      const hadMissingStamp = (parsed.journalEntries || []).some((j) => !j.createdByName);
      if (hadMissingStamp) {
        applyDefaultActorStamps(parsed);
        needsSave = true;
      }

      if (needsSave && typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
      }
      return parsed;
    } catch {
      const init = getDefaultERPData();
      applyDefaultActorStamps(init);
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(init));
      }
      return init;
    }
  }

  public save(): void {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    }
  }

  public reset(): void {
    this.assertPermission('MANAGE_MANUAL_JOURNAL_VOID', 'Reset Seluruh Data Aplikasi');
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(STORAGE_KEY);
    }
    this.data = getDefaultERPData();
    applyDefaultActorStamps(this.data);
    this.save();
  }

  private syncMovingAverageBookCost(productId: string, targetBookValue: number): void {
    const prod = this.data.products.find((p) => p.id === productId);
    if (!prod || prod.valuationMethod !== 'MOVING_AVERAGE') return;
    const active = this.data.inventoryBatches.filter(
      (b) => b.productId === productId && b.qtyRemaining > 0
    );
    const totalQty = active.reduce((s, b) => s + b.qtyRemaining, 0);
    if (totalQty <= 0) return;
    const avg = Math.max(0, targetBookValue) / totalQty;
    for (const b of active) {
      b.unitCost = avg;
    }
  }

  // --- CORE INVENTORY VALUATION ENGINE (FIFO / MOVING AVERAGE / SELECTIVE) ---
  public allocateFIFOLayers(
    productId: string,
    requestedQty: number,
    execute = false,
    options?: { preferredBatchId?: string }
  ): FIFOAllocationResult {
    const prod = this.data.products.find((p) => p.id === productId);
    const method: ValuationMethod = prod?.valuationMethod || 'FIFO';

    let availableBatches = this.data.inventoryBatches
      .filter((b) => b.productId === productId && b.qtyRemaining > 0)
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime() || a.id.localeCompare(b.id));

    if (method === 'SELECTIVE' && options?.preferredBatchId) {
      const pref = availableBatches.find((b) => b.id === options.preferredBatchId);
      if (pref) {
        availableBatches = [pref, ...availableBatches.filter((b) => b.id !== pref.id)];
      }
    }

    const totalAvailable = availableBatches.reduce((acc, b) => acc + b.qtyRemaining, 0);

    if (totalAvailable < requestedQty) {
      return {
        success: false,
        allocations: [],
        totalCOGS: 0,
        averageUnitCost: 0,
        available: totalAvailable,
        error: `Stok tidak mencukupi! Tersedia: ${totalAvailable}, Diminta: ${requestedQty}`
      };
    }

    if (method === 'MOVING_AVERAGE') {
      const totalBookVal = availableBatches.reduce(
        (acc, b) => acc + b.qtyRemaining * b.unitCost,
        0
      );
      const avg = totalAvailable > 0 ? totalBookVal / totalAvailable : 0;
      const totalCOGS =
        requestedQty === totalAvailable ? Math.round(totalBookVal) : Math.round(requestedQty * avg);

      let needed = requestedQty;
      let allocatedCostSum = 0;
      const allocations: FIFOLayerAllocation[] = [];

      for (const batch of availableBatches) {
        if (needed <= 0) break;
        const take = Math.min(batch.qtyRemaining, needed);
        const before = batch.qtyRemaining;
        needed -= take;
        const isLast = needed === 0;
        const subCost = isLast ? totalCOGS - allocatedCostSum : Math.round(take * avg);
        allocatedCostSum += subCost;

        allocations.push({
          batchId: batch.id,
          batchCode: batch.batchCode,
          date: batch.date,
          unitCost: avg,
          qtyTaken: take,
          subtotalCost: subCost,
          remainingBefore: before,
          remainingAfter: before - take,
        });

        if (execute) {
          batch.qtyRemaining -= take;
        }
      }

      if (execute) {
        this.syncMovingAverageBookCost(productId, Math.max(0, totalBookVal - totalCOGS));
      }

      return {
        success: true,
        allocations,
        totalCOGS,
        averageUnitCost: requestedQty > 0 ? totalCOGS / requestedQty : 0,
      };
    }

    let needed = requestedQty;
    let totalCOGS = 0;
    const allocations: FIFOLayerAllocation[] = [];

    for (const batch of availableBatches) {
      if (needed <= 0) break;
      const take = Math.min(batch.qtyRemaining, needed);
      const cost = Math.round(take * batch.unitCost);
      totalCOGS += cost;
      needed -= take;

      allocations.push({
        batchId: batch.id,
        batchCode: batch.batchCode,
        date: batch.date,
        unitCost: batch.unitCost,
        qtyTaken: take,
        subtotalCost: cost,
        remainingBefore: batch.qtyRemaining,
        remainingAfter: batch.qtyRemaining - take
      });

      if (execute) {
        batch.qtyRemaining -= take;
      }
    }

    return {
      success: true,
      allocations,
      totalCOGS,
      averageUnitCost: requestedQty > 0 ? totalCOGS / requestedQty : 0
    };
  }

  // Tambah Master Produk Sepatu / Sendal / Aksesori Baru
  public addProduct(params: {
    name: string;
    itemCode?: string;
    sku?: string;
    category?: string;
    unit?: string;
    valuationMethod?: ValuationMethod;
    initialCost?: number;
    initialStock?: number;
    defaultPrice: number;
    minStockAlert?: number;
    itemType?: 'FOOTWEAR' | 'ACCESSORY';
    sizes?: string[];
    material?: string;
    colorway?: string;
    description?: string;
  }): Product {
    const id = 'P' + String(this.data.products.length + 1).padStart(2, '0') + '-' + Date.now().toString().slice(-3);
    const sku = (params.sku || params.itemCode)?.trim() || `FTW-${String(this.data.products.length + 1).padStart(2, '0')}`;
    const itemCode = (params.itemCode || sku).toUpperCase();
    const cat = params.category?.trim() || 'Sneakers';
    const isAccessory =
      params.itemType === 'ACCESSORY' ||
      cat.toLowerCase().includes('aksesori') ||
      cat.toLowerCase().includes('sol') ||
      cat.toLowerCase().includes('tali') ||
      cat.toLowerCase().includes('lem') ||
      cat.toLowerCase().includes('perawatan');

    const newProduct: Product = {
      id,
      itemCode,
      name: params.name.trim(),
      sku: sku.toUpperCase(),
      category: cat,
      unit: params.unit?.trim() || 'Pasang',
      valuationMethod: params.valuationMethod || 'FIFO',
      initialCost: params.initialCost,
      initialStock: params.initialStock ?? 0,
      defaultPrice: Math.max(0, params.defaultPrice || 0),
      minStockAlert: params.minStockAlert ?? 5,
      itemType: isAccessory ? 'ACCESSORY' : 'FOOTWEAR',
      sizes: params.sizes && params.sizes.length > 0 ? params.sizes : isAccessory ? ['All Size'] : ['39', '40', '41', '42', '43'],
      material: params.material?.trim() || (isAccessory ? 'Material Standar Pabrikan' : 'Kanvas / Karet Berkualitas'),
      colorway: params.colorway?.trim() || undefined,
      description: params.description?.trim() || undefined,
      imageKey: isAccessory
        ? 'care'
        : cat.toLowerCase().includes('sendal')
        ? 'sandals'
        : cat.toLowerCase().includes('formal')
        ? 'oxford'
        : 'sneakers'
    };

    this.data.products.push(newProduct);
    this.save();
    return newProduct;
  }

  public addVendor(params: {
    code?: string;
    name: string;
    category: string;
    address: string;
    phone: string;
    paymentTerms: string;
    defaultCreditDays?: number;
    defaultDiscountPct?: number;
    defaultDiscountDays?: number;
  }): Vendor {
    if (!this.data.vendors) this.data.vendors = [];
    const nextNum = this.data.vendors.length + 1;
    const vendor: Vendor = {
      id: this.nextUid('V'),
      code: params.code?.trim().toUpperCase() || `VND-${String(nextNum).padStart(3, '0')}`,
      name: params.name.trim(),
      category: params.category.trim(),
      address: params.address.trim(),
      phone: params.phone.trim(),
      paymentTerms: params.paymentTerms.trim() || 'n/30',
      defaultCreditDays: params.defaultCreditDays ?? 30,
      defaultDiscountPct: params.defaultDiscountPct ?? 0,
      defaultDiscountDays: params.defaultDiscountDays ?? 0,
      isActive: true,
    };
    this.data.vendors.push(vendor);
    this.save();
    return vendor;
  }

  public updateVendor(vendorId: string, patch: Partial<Omit<Vendor, 'id'>>): Vendor {
    if (!this.data.vendors) this.data.vendors = [];
    const target = this.data.vendors.find((v) => v.id === vendorId);
    if (!target) throw new Error('Vendor tidak ditemukan.');
    Object.assign(target, patch);
    this.save();
    return target;
  }

  public addCustomer(params: {
    code?: string;
    name: string;
    phone: string;
    customerTier?: CustomerTier;
    type?: Customer['type'];
    address?: string;
    creditLimit?: number;
  }): Customer {
    const nextNum = this.data.customers.length + 1;
    const customerTier: CustomerTier = params.customerTier || 'RETAIL';
    const mappedType: Customer['type'] =
      params.type || (customerTier === 'GROSIR' ? 'COMMUNITY' : 'RETAIL');
    const customer: Customer = {
      id: this.nextUid('C'),
      code: params.code?.trim().toUpperCase() || `CST-${String(nextNum).padStart(3, '0')}`,
      name: params.name.trim(),
      phone: params.phone.trim() || '-',
      customerTier,
      type: mappedType,
      address: params.address?.trim() || '-',
      creditLimit: Math.max(0, Math.round(params.creditLimit || 0)),
    };
    this.data.customers.push(customer);
    this.save();
    return customer;
  }

  public updateCustomer(customerId: string, patch: Partial<Omit<Customer, 'id'>>): Customer {
    const target = this.data.customers.find((c) => c.id === customerId);
    if (!target) throw new Error('Customer tidak ditemukan.');
    Object.assign(target, patch);
    this.save();
    return target;
  }

  public addService(params: {
    code?: string;
    name: string;
    category?: string;
    price: number;
    durationEstimate?: string;
    suitableMaterials?: string;
    description?: string;
  }): ShoeCareService {
    if (!this.data.services) this.data.services = getDefaultServices();
    const nextNum = this.data.services.length + 1;
    const price = Math.max(0, Math.round(params.price || 0));
    const srv: ShoeCareService = {
      id: this.nextUid('SRV'),
      code: params.code?.trim().toUpperCase() || `JASA-${String(nextNum).padStart(2, '0')}`,
      name: params.name.trim(),
      nameEn: params.name.trim(),
      category: params.category?.trim() || 'Jasa Perawatan Sepatu',
      price,
      priceRangeLabel: formatRupiah(price),
      durationEstimate: params.durationEstimate?.trim() || '2–3 Hari Kerja',
      durationEstimateEn: params.durationEstimate?.trim() || '2–3 Business Days',
      suitableMaterials: params.suitableMaterials?.trim() || 'Semua bahan alas kaki',
      suitableMaterialsEn: params.suitableMaterials?.trim() || 'All footwear materials',
      description: params.description?.trim() || 'Layanan jasa perawatan workshop STEPLAB.',
      descriptionEn: params.description?.trim() || 'STEPLAB workshop shoe care service.',
    };
    this.data.services.push(srv);
    this.save();
    return srv;
  }

  // Hapus Master Produk dari Katalog Toko
  public deleteProduct(productId: string): { success: boolean; message?: string } {
    this.assertPermission('MANAGE_MANUAL_JOURNAL_VOID', 'Hapus Produk dari Katalog');
    const prod = this.data.products.find((p) => p.id === productId);
    if (!prod) return { success: false, message: 'Produk tidak ditemukan.' };

    const remainingBatches = this.data.inventoryBatches.filter(
      (b) => b.productId === productId && b.qtyRemaining > 0
    );
    const totalRemainingValue = remainingBatches.reduce(
      (sum, b) => sum + b.qtyRemaining * b.unitCost,
      0
    );

    if (totalRemainingValue > 0) {
      const today = new Date().toISOString().split('T')[0];
      const adjRef = 'ADJ-' + Date.now().toString().slice(-5);
      const journalEntry: JournalEntry = {
        id: 'JE-' + Date.now().toString().slice(-5),
        date: today,
        refNo: adjRef,
        memo: `Penghapusan / Write-off Stok Produk: ${prod.name} dari Katalog`,
        lines: [
          { accountCode: '6-1004', accountName: 'Beban Bahan Cuci, Cat & Operasional', debit: totalRemainingValue, credit: 0 },
          { accountCode: '1-1004', accountName: 'Persediaan Sepatu & Aksesori (FIFO)', debit: 0, credit: totalRemainingValue }
        ]
      };
      this.pushJournalEntry(journalEntry);
    }

    this.data.products = this.data.products.filter((p) => p.id !== productId);
    this.data.inventoryBatches = this.data.inventoryBatches.filter((b) => b.productId !== productId);

    if (totalRemainingValue > 0) {
      const totalQty = remainingBatches.reduce((sum, b) => sum + b.qtyRemaining, 0);
      this.data.inventoryMovements.push({
        id: 'MOV-' + Date.now().toString().slice(-6),
        date: new Date().toISOString().split('T')[0],
        type: 'OUT_SALE',
        productId,
        batchId: 'ADJUSTMENT',
        refNo: 'PENGHAPUSAN-PRODUK',
        qty: totalQty,
        totalCost: totalRemainingValue
      });
    }

    this.save();
    return { success: true };
  }

  // Hapus Lapisan Batch Tertentu dari Persediaan
  public deleteBatch(batchId: string): { success: boolean; message?: string } {
    this.assertPermission('MANAGE_MANUAL_JOURNAL_VOID', 'Hapus Lapisan Batch FIFO');
    const batch = this.data.inventoryBatches.find((b) => b.id === batchId);
    if (!batch) return { success: false, message: 'Batch tidak ditemukan.' };

    const remainingValue = batch.qtyRemaining * batch.unitCost;
    const prod = this.data.products.find((p) => p.id === batch.productId);

    if (remainingValue > 0) {
      const today = new Date().toISOString().split('T')[0];
      const adjRef = 'ADJ-B-' + Date.now().toString().slice(-5);
      this.pushJournalEntry({
        id: 'JE-' + Date.now().toString().slice(-5),
        date: today,
        refNo: adjRef,
        memo: `Penghapusan / Write-off Lapisan Batch ${batch.batchCode} (${prod?.name || 'Item'})`,
        lines: [
          { accountCode: '6-1004', accountName: 'Beban Bahan Cuci, Cat & Operasional', debit: remainingValue, credit: 0 },
          { accountCode: '1-1004', accountName: 'Persediaan Sepatu & Aksesori (FIFO)', debit: 0, credit: remainingValue }
        ]
      });

      this.data.inventoryMovements.push({
        id: 'MOV-' + Date.now().toString().slice(-6),
        date: today,
        type: 'OUT_SALE',
        productId: batch.productId,
        batchId: batch.batchCode,
        refNo: 'HAPUS-BATCH',
        qty: batch.qtyRemaining,
        totalCost: remainingValue
      });
    }

    this.data.inventoryBatches = this.data.inventoryBatches.filter((b) => b.id !== batchId);
    this.save();
    return { success: true };
  }

  public computeDiscountRupiah(
    grossAmount: number,
    mode?: 'NONE' | DiscountInputMode,
    value?: number
  ): number {
    if (!mode || mode === 'NONE' || !value || value <= 0) return 0;
    if (mode === 'PERCENT') {
      const clamped = Math.max(0, Math.min(99.99, value));
      return Math.round(grossAmount * (clamped / 100));
    }
    return Math.round(Math.max(0, value));
  }

  public previewRestockBatch(params: {
    productId?: string;
    newProduct?: {
      name: string;
      itemCode?: string;
      sku?: string;
      category?: string;
      unit?: string;
      valuationMethod?: ValuationMethod;
      defaultPrice: number;
      minStockAlert?: number;
      itemType?: 'FOOTWEAR' | 'ACCESSORY';
      sizes?: string[];
      material?: string;
    };
    batchCode?: string;
    date: string;
    qty: number;
    unitCost: number;
    freightCost?: number;
    paymentSource: 'CASH' | 'BANK' | 'CREDIT';
    vendorId?: string;
    supplier?: string;
    discountMode?: 'NONE' | DiscountInputMode;
    discountValue?: number;
    discountNote?: string;
    hasDiscountClause?: boolean;
    discountPercent?: number;
    discountDays?: number;
    netDays?: number;
  }): {
    preview: JournalConfirmationPreview;
    grossTotal: number;
    freightCost: number;
    totalInventoryIn: number;
    effectiveUnitCost: number;
    directDiscountAmount: number;
    netTotal: number;
    termsLabel: string;
    resolvedSupplier: string;
  } {
    const { date, qty, unitCost, paymentSource } = params;
    if (!qty || qty <= 0 || !unitCost || unitCost <= 0) {
      throw new Error('Kuantitas dan harga beli satuan harus lebih besar dari 0.');
    }

    const vendor = params.vendorId
      ? (this.data.vendors || []).find((v) => v.id === params.vendorId)
      : undefined;
    const resolvedSupplier =
      params.supplier?.trim() || vendor?.name || 'PT Karya Alas Nusantara';

    let prodLabel = params.newProduct?.name?.trim() || '';
    if (!prodLabel && params.productId) {
      prodLabel = this.data.products.find((p) => p.id === params.productId)?.name || 'Produk';
    }
    if (!prodLabel) {
      throw new Error('Produk tidak ditemukan atau nama produk baru belum diisi.');
    }

    const grossTotal = Math.round(qty * unitCost);
    const freightCost = Math.max(0, Math.round(params.freightCost || 0));
    const totalInventoryIn = grossTotal + freightCost;
    const effectiveUnitCost = totalInventoryIn / qty;
    const directDiscountAmount = this.computeDiscountRupiah(
      grossTotal,
      params.discountMode,
      params.discountValue
    );
    if (directDiscountAmount < 0 || directDiscountAmount >= totalInventoryIn) {
      throw new Error('Potongan diskon faktur pembelian harus lebih kecil dari total nilai pembelian.');
    }
    const netTotal = totalInventoryIn - directDiscountAmount;

    const netDays = Math.max(1, params.netDays || vendor?.defaultCreditDays || 30);
    const hasClause = paymentSource === 'CREDIT' && Boolean(params.hasDiscountClause);
    const dPct = hasClause ? Number(params.discountPercent || 0) : 0;
    const dDays = hasClause ? Number(params.discountDays || 0) : 0;

    if (hasClause) {
      if (dPct <= 0 || dPct >= 50) {
        throw new Error('Persentase diskon termin pembelian harus antara 0,1% hingga < 50%.');
      }
      if (dDays < 1 || dDays >= netDays) {
        throw new Error('Periode hari diskon harus minimal 1 hari dan lebih singkat dari jatuh tempo (n/hari).');
      }
    }

    let creditCode = '1-1001';
    let creditName = 'Kas Tunai Kasir & Workshop';
    if (paymentSource === 'BANK') {
      creditCode = '1-1002';
      creditName = 'Rekening Bank BCA Operasional';
    } else if (paymentSource === 'CREDIT') {
      creditCode = '2-1001';
      creditName = 'Utang Usaha Pemasok';
    }

    const journalLines: JournalLine[] = [
      {
        accountCode: '1-1004',
        accountName: 'Persediaan Sepatu & Aksesori (FIFO)',
        debit: totalInventoryIn,
        credit: 0,
      },
    ];
    if (directDiscountAmount > 0) {
      journalLines.push({
        accountCode: '5-1002',
        accountName: 'Diskon Pembelian (Kontra HPP)',
        debit: 0,
        credit: directDiscountAmount,
      });
    }
    journalLines.push({
      accountCode: creditCode,
      accountName: creditName,
      debit: 0,
      credit: netTotal,
    });

    const termsLabel =
      paymentSource === 'CREDIT'
        ? hasClause
          ? `${dPct}/${dDays}, n/${netDays}`
          : `n/${netDays} (Tanpa Diskon Termin)`
        : paymentSource === 'BANK'
        ? 'Transfer Bank (Lunas)'
        : 'Kas Tunai (Lunas)';

    const currentBalances = this.getAccountBalances();
    const currentInvBal = currentBalances['1-1004']?.balance || 0;
    const currentCreditBal = currentBalances[creditCode]?.balance || 0;
    const potentialTermDisc = hasClause ? Math.round(netTotal * (dPct / 100)) : 0;

    const preview: JournalConfirmationPreview = {
      title:
        directDiscountAmount > 0
          ? 'Konfirmasi Pembelian Stok dengan Diskon Faktur'
          : 'Konfirmasi Pembelian Stok (Restock & Kartu Mutasi)',
      subtitle: `${prodLabel} · ${resolvedSupplier} (${termsLabel})`,
      summaryRows: [
        { label: 'Produk & Kuantitas', value: `${prodLabel} (${qty} unit @ ${formatRupiah(unitCost)})` },
        { label: 'Pemasok / Vendor', value: resolvedSupplier },
        { label: 'Tanggal Pembelian', value: formatDate(date) },
        { label: 'Harga Beli Barang Bruto', value: formatRupiah(grossTotal) },
        ...(freightCost > 0
          ? [
              { label: 'Beban Angkut Pembelian (Dikapitalisasi ke Harga Pokok)', value: formatRupiah(freightCost) },
              { label: 'Harga Pokok Efektif per Unit', value: formatRupiah(Math.round(effectiveUnitCost)) },
            ]
          : []),
        {
          label: 'Diskon Langsung Faktur (5-1002)',
          value: directDiscountAmount > 0 ? `- ${formatRupiah(directDiscountAmount)}` : 'Rp 0',
        },
        {
          label:
            paymentSource === 'CREDIT'
              ? 'Utang Usaha Pemasok Bersih (2-1001)'
              : 'Kas / Bank Dibayar Bersih',
          value: formatRupiah(netTotal),
          highlight: true,
        },
        ...(paymentSource === 'CREDIT'
          ? [
              { label: 'Syarat Pembayaran', value: termsLabel },
              ...(hasClause
                ? [
                    {
                      label: 'Batas Diskon Termin',
                      value: `${formatDate(this.addDaysIso(date, dDays))} (Hemat maks. ${formatRupiah(potentialTermDisc)})`,
                    },
                  ]
                : []),
            ]
          : []),
      ],
      formulaText:
        freightCost > 0 || directDiscountAmount > 0
          ? `Barang ${formatRupiah(grossTotal)} + Beban Angkut ${formatRupiah(freightCost)} = Nilai Masuk Persediaan ${formatRupiah(totalInventoryIn)} · Dikurangi Diskon Faktur ${formatRupiah(directDiscountAmount)} = Bersih ${formatRupiah(netTotal)}.`
          : `Pembelian penuh ${qty} x ${formatRupiah(unitCost)} = ${formatRupiah(grossTotal)} via ${creditName}.`,
      journalLines,
      impactBefore: [
        { label: 'Persediaan (1-1004)', value: formatRupiah(currentInvBal) },
        {
          label: creditName,
          value: formatRupiah(currentCreditBal),
        },
      ],
      impactAfter: [
        { label: 'Persediaan (1-1004)', value: formatRupiah(currentInvBal + totalInventoryIn) },
        {
          label: creditName,
          value: formatRupiah(
            paymentSource === 'CREDIT' ? currentCreditBal + netTotal : currentCreditBal - netTotal
          ),
        },
      ],
    };

    return {
      preview,
      grossTotal,
      freightCost,
      totalInventoryIn,
      effectiveUnitCost,
      directDiscountAmount,
      netTotal,
      termsLabel,
      resolvedSupplier,
    };
  }

  // Restock Pembelian Sepatu / Aksesori Baru
  public addRestockBatch(params: {
    productId?: string;
    newProduct?: {
      name: string;
      itemCode?: string;
      sku?: string;
      category?: string;
      unit?: string;
      valuationMethod?: ValuationMethod;
      defaultPrice: number;
      minStockAlert?: number;
      itemType?: 'FOOTWEAR' | 'ACCESSORY';
      sizes?: string[];
      material?: string;
    };
    batchCode?: string;
    date: string;
    qty: number;
    unitCost: number;
    freightCost?: number;
    paymentSource: 'CASH' | 'BANK' | 'CREDIT';
    vendorId?: string;
    supplier?: string;
    discountMode?: 'NONE' | DiscountInputMode;
    discountValue?: number;
    discountNote?: string;
    hasDiscountClause?: boolean;
    discountPercent?: number;
    discountDays?: number;
    netDays?: number;
  }): { batch: InventoryBatch; journalEntry: JournalEntry; product: Product; payable?: PayableInvoice } {
    const {
      preview,
      grossTotal,
      freightCost,
      totalInventoryIn,
      effectiveUnitCost,
      directDiscountAmount,
      netTotal,
      termsLabel,
      resolvedSupplier,
    } = this.previewRestockBatch(params);
    const { date, qty, unitCost, paymentSource } = params;

    let targetProduct: Product | undefined;
    if (params.newProduct && params.newProduct.name.trim()) {
      targetProduct = this.addProduct(params.newProduct);
    } else if (params.productId) {
      targetProduct = this.data.products.find((p) => p.id === params.productId);
    }

    if (!targetProduct) {
      throw new Error('Produk tidak ditemukan atau data produk baru belum lengkap!');
    }

    const productId = targetProduct.id;
    const prevActiveBookVal =
      targetProduct.valuationMethod === 'MOVING_AVERAGE'
        ? this.data.inventoryBatches
            .filter((b) => b.productId === productId && b.qtyRemaining > 0)
            .reduce((s, b) => s + b.qtyRemaining * b.unitCost, 0)
        : 0;

    const batchId = this.nextUid('B');
    const supplierName = resolvedSupplier;
    const refNo = this.nextUid(`PO-${new Date().getFullYear()}`);
    const autoCode =
      params.batchCode?.trim() ||
      `${targetProduct.sku}-${new Date().toLocaleDateString('id-ID', { month: '2-digit', day: '2-digit' }).replace('/', '')}-${Date.now().toString().slice(-3)}`;

    const newBatch: InventoryBatch = {
      id: batchId,
      productId,
      batchCode: autoCode,
      date,
      qtyIn: qty,
      qtyRemaining: qty,
      unitCost: effectiveUnitCost,
      grossUnitCost: unitCost,
      freightCost,
      directDiscountAmount,
      netPayableAmount: netTotal,
      paymentSource,
      vendorId: params.vendorId,
      supplier: supplierName,
    };

    this.data.inventoryBatches.push(newBatch);

    if (targetProduct.valuationMethod === 'MOVING_AVERAGE') {
      this.syncMovingAverageBookCost(productId, prevActiveBookVal + totalInventoryIn);
    }

    this.data.inventoryMovements.push({
      id: this.nextUid('MOV'),
      date,
      type: 'IN_PURCHASE',
      productId,
      batchId,
      batchCode: autoCode,
      refNo,
      qty,
      unitCost: effectiveUnitCost,
      totalCost: totalInventoryIn,
      note:
        freightCost > 0
          ? `${supplierName} (incl. Ongkir ${formatRupiah(freightCost)})`
          : supplierName,
    });

    const journalEntry = this.pushJournalEntry({
      id: this.nextUid('JE-PB'),
      date,
      refNo,
      memo: `Pembelian Stok: ${targetProduct.name} (${qty} ${targetProduct.unit} @ ${formatRupiah(unitCost)})${
        freightCost > 0 ? ` · Ongkir ${formatRupiah(freightCost)}` : ''
      }${directDiscountAmount > 0 ? ` · Diskon Faktur ${formatRupiah(directDiscountAmount)}` : ''} — ${supplierName}`,
      lines: preview.journalLines,
    });

    let payable: PayableInvoice | undefined;
    if (paymentSource === 'CREDIT') {
      if (!this.data.payables) this.data.payables = [];
      const netDays = Math.max(1, params.netDays || 30);
      const hasClause = Boolean(params.hasDiscountClause);
      const dPct = hasClause ? Number(params.discountPercent || 0) : 0;
      const dDays = hasClause ? Number(params.discountDays || 0) : 0;
      const dueDate = this.addDaysIso(date, netDays);
      const discountDeadlineDate = hasClause ? this.addDaysIso(date, dDays) : undefined;

      payable = {
        id: this.nextUid('AP'),
        billNo: refNo,
        supplierName,
        issueDate: date,
        dueDate,
        description: `${qty} ${targetProduct.unit} ${targetProduct.name} (Batch ${autoCode})${
          freightCost > 0 ? ` + Ongkir ${formatRupiah(freightCost)}` : ''
        }${directDiscountAmount > 0 ? ` — Diskon Faktur ${formatRupiah(directDiscountAmount)}` : ''}`,
        productId,
        batchId,
        batchCode: autoCode,
        grossAmount: totalInventoryIn,
        directDiscountAmount,
        originalAmount: netTotal,
        hasDiscountClause: hasClause,
        discountPercent: dPct,
        discountDays: dDays,
        netDays,
        termsLabel,
        discountDeadlineDate,
        paidAmount: 0,
        discountReceivedAmount: 0,
        status: 'OPEN',
        payments: [],
        history: [
          {
            id: this.nextUid('APH'),
            date,
            refNo,
            actionType: 'CREDIT_PURCHASE',
            description: `Pembelian kredit ${targetProduct.name} (${termsLabel})`,
            calculationDetail: preview.formulaText,
            amount: netTotal,
          },
        ],
      };
      this.data.payables.unshift(payable);
    }

    if (!this.data.purchaseOrders) this.data.purchaseOrders = [];
    this.data.purchaseOrders.unshift(
      this.stampActor<PurchaseOrderRecord>({
        id: this.nextUid('PO-REC'),
        refNo,
        date,
        vendorId: params.vendorId,
        supplierName,
        productId,
        productName: targetProduct.name,
        batchId,
        batchCode: autoCode,
        qty,
        unitCost: effectiveUnitCost,
        grossTotal,
        freightCost,
        discountMode:
          params.discountMode && params.discountMode !== 'NONE' ? params.discountMode : undefined,
        discountValue:
          params.discountMode && params.discountMode !== 'NONE' ? params.discountValue : undefined,
        directDiscountAmount,
        discountNote: params.discountNote?.trim() || undefined,
        netTotal,
        paymentSource,
        termsLabel,
        payableId: payable?.id,
        journalEntryId: journalEntry.id,
      })
    );

    this.save();

    return { batch: newBatch, journalEntry, product: targetProduct, payable };
  }

  private resolveExpenseCreditAccount(params: {
    creditAccountCode?: string;
    paymentSource?: ExpensePaymentSource;
  }): { code: string; name: string } {
    const { creditAccountCode, paymentSource } = params;
    if (creditAccountCode) {
      const found = this.data.chartOfAccounts.find((a) => a.code === creditAccountCode);
      if (found) {
        return { code: found.code, name: found.name };
      }
    }

    let fallbackCode = '1-1001';
    let fallbackName = 'Kas Tunai Kasir & Workshop';
    if (paymentSource === 'BANK') {
      fallbackCode = '1-1002';
      fallbackName = 'Rekening Bank BCA Operasional';
    } else if (paymentSource === 'CREDIT') {
      fallbackCode = '2-1002';
      fallbackName = 'Utang Biaya & Beban Akrual';
    } else if (paymentSource === 'PETTY_CASH') {
      fallbackCode = '1-1007';
      fallbackName = 'Kas Kecil (Petty Cash)';
    }
    const foundFallback = this.data.chartOfAccounts.find((a) => a.code === fallbackCode);
    return {
      code: foundFallback?.code ?? fallbackCode,
      name: foundFallback?.name ?? fallbackName,
    };
  }

  // Catat Beban Operasional SAK EMKM
  public addExpense(params: {
    accountCode: string;
    amount: number;
    date: string;
    paymentSource?: ExpensePaymentSource;
    creditAccountCode?: string;
    memo?: string;
  }): JournalEntry {
    const { accountCode, amount, date, paymentSource, creditAccountCode, memo } = params;
    if (accountCode === '6-1001') {
      this.assertPermission('MANAGE_ASSETS_AND_PAYROLL', 'Catat Beban Upah / Gaji Karyawan');
    }
    if (accountCode.startsWith('2-2') || accountCode === '6-1010' || accountCode === '6-1011') {
      this.assertPermission('MANAGE_PAYABLES_AND_BONDS', 'Catat Beban Bunga / Utang Obligasi');
    }
    const targetAccount = this.data.chartOfAccounts.find((a) => a.code === accountCode);
    const refNo = 'BBN-' + Date.now().toString().slice(-5);

    const creditAcc = this.resolveExpenseCreditAccount({ creditAccountCode, paymentSource });
    if (creditAcc.code === accountCode) {
      throw new Error('Akun Kredit / Lawan tidak boleh sama dengan Akun Beban yang didebit.');
    }

    const journalEntry = this.pushJournalEntry({
      id: 'JE-' + Date.now().toString().slice(-5),
      date,
      refNo,
      memo: memo?.trim() || `Beban Operasional: ${targetAccount?.name ?? accountCode}`,
      lines: [
        { accountCode, accountName: targetAccount?.name ?? 'Beban Operasional', debit: amount, credit: 0 },
        { accountCode: creditAcc.code, accountName: creditAcc.name, debit: 0, credit: amount }
      ]
    });

    this.save();
    return journalEntry;
  }

  public getNextAJPRefNo(customYear?: string): string {
    const year = customYear || new Date().getFullYear().toString();
    const prefix = `AJP-${year}-`;
    let maxNum = 0;
    for (const j of this.data.journalEntries) {
      if (j.refNo.startsWith(prefix)) {
        const numPart = j.refNo.slice(prefix.length);
        const parsed = parseInt(numPart, 10);
        if (!isNaN(parsed) && parsed > maxNum) {
          maxNum = parsed;
        }
      } else if (j.refNo.startsWith('AJP-')) {
        const match = j.refNo.match(/AJP-(\d{4})-(\d+)/);
        if (match && match[1] === year) {
          const parsed = parseInt(match[2], 10);
          if (!isNaN(parsed) && parsed > maxNum) maxNum = parsed;
        }
      }
    }
    return `${prefix}${String(maxNum + 1).padStart(3, '0')}`;
  }

  public getExpenseRecords(): ExpenseRecord[] {
    const expenseAccounts = new Set(
      this.data.chartOfAccounts.filter((a) => a.type === 'EXPENSE').map((a) => a.code)
    );

    const results: ExpenseRecord[] = [];
    for (const je of this.data.journalEntries) {
      const hasExpenseLine = je.lines.some((l) => expenseAccounts.has(l.accountCode));
      const isExpenseRef =
        je.refNo.startsWith('BBN-') ||
        je.refNo.startsWith('AJP-') ||
        je.memo.toLowerCase().includes('beban');

      if (!hasExpenseLine && !isExpenseRef) {
        continue;
      }

      const expDebitLine = je.lines.find((l) => expenseAccounts.has(l.accountCode) && l.debit > 0);
      const expCreditLine = je.lines.find((l) => expenseAccounts.has(l.accountCode) && l.credit > 0);
      const expLine =
        expDebitLine ||
        expCreditLine ||
        je.lines.find((l) => l.accountCode.startsWith('6-')) ||
        je.lines[0];

      const paymentLine =
        je.lines.find((l) => l.accountCode !== expLine.accountCode && !expenseAccounts.has(l.accountCode)) ||
        je.lines.find((l) => l.accountCode !== expLine.accountCode) ||
        je.lines[1] ||
        je.lines[0];

      const paymentSource = classifyExpensePaymentSource(paymentLine.accountCode);

      const isAJP = je.refNo.startsWith('AJP-') || je.memo.includes('[AJP]');
      const isAdjusted =
        je.memo.includes('[Penyesuaian') ||
        je.memo.includes('[Adjusted') ||
        je.memo.includes('[Telah Disesuaikan') ||
        isAJP;

      let targetOriginalRef: string | undefined = undefined;
      const refMatch = je.memo.match(/ref\s+([A-Za-z0-9\-_]+)/i);
      if (refMatch) {
        targetOriginalRef = refMatch[1];
      }

      let amount = expDebitLine ? expDebitLine.debit : (expCreditLine ? expCreditLine.credit : 0);
      if (amount === 0) {
        amount = Math.max(...je.lines.map((l) => l.debit || l.credit || 0));
      }

      results.push({
        id: je.id,
        refNo: je.refNo,
        date: je.date,
        expenseAccountCode: expLine.accountCode,
        expenseAccountName: expLine.accountName,
        amount,
        paymentSource,
        paymentAccountCode: paymentLine.accountCode,
        paymentAccountName: paymentLine.accountName,
        memo: je.memo,
        isAdjusted,
        isAdjustmentEntry: isAJP,
        targetOriginalRef,
        diffAmount: isAJP ? (expDebitLine ? amount : -amount) : undefined,
        createdByUserId: je.createdByUserId,
        createdByName: je.createdByName,
        createdByRole: je.createdByRole,
      });
    }

    return results.sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime() || b.id.localeCompare(a.id)
    );
  }

  public adjustExpense(params: {
    id: string;
    accountCode: string;
    amount: number;
    date: string;
    paymentSource?: ExpensePaymentSource;
    creditAccountCode?: string;
    memo?: string;
    adjustmentReason?: string;
  }): JournalEntry {
    this.assertPermission('MANAGE_MANUAL_JOURNAL_VOID', 'Koreksi Transaksi Beban');
    const { id, accountCode, amount, date, paymentSource, creditAccountCode, memo = '', adjustmentReason } = params;
    const jeIndex = this.data.journalEntries.findIndex((j) => j.id === id || j.refNo === id);
    if (jeIndex === -1) {
      throw new Error('Transaksi beban tidak ditemukan di jurnal umum!');
    }

    const targetAccount = this.data.chartOfAccounts.find((a) => a.code === accountCode);
    const creditAcc = this.resolveExpenseCreditAccount({ creditAccountCode, paymentSource });
    if (creditAcc.code === accountCode) {
      throw new Error('Akun Kredit / Lawan tidak boleh sama dengan Akun Beban yang didebit.');
    }

    const existing = this.data.journalEntries[jeIndex];
    const auditTag = adjustmentReason?.trim()
      ? ` [Penyesuaian: ${adjustmentReason.trim()}]`
      : ' [Penyesuaian Koreksi Beban]';
    const cleanMemo = memo.replace(/\s*\[Penyesuaian.*?\]/g, '').trim();

    const updatedEntry: JournalEntry = {
      ...existing,
      date,
      memo: `${cleanMemo}${auditTag}`,
      lines: [
        {
          accountCode,
          accountName: targetAccount?.name ?? 'Beban Operasional',
          debit: amount,
          credit: 0
        },
        {
          accountCode: creditAcc.code,
          accountName: creditAcc.name,
          debit: 0,
          credit: amount
        }
      ]
    };

    this.data.journalEntries[jeIndex] = updatedEntry;
    this.save();
    return updatedEntry;
  }

  public createExpenseAdjustmentJournal(params: {
    originalRefNo: string;
    expenseAccountCode: string;
    targetAccountCode?: string;
    originalAmount: number;
    newAmount: number;
    paymentSource?: ExpensePaymentSource;
    creditAccountCode?: string;
    date: string;
    adjustmentReason?: string;
    memo?: string;
    updateOriginalInPlace?: boolean;
  }): JournalEntry {
    this.assertPermission('MANAGE_MANUAL_JOURNAL_VOID', 'Buat Jurnal Penyesuaian Beban (AJP)');
    const {
      originalRefNo,
      expenseAccountCode,
      targetAccountCode,
      originalAmount,
      newAmount,
      paymentSource,
      creditAccountCode,
      date,
      adjustmentReason = '',
      memo = ''
    } = params;

    const diffAmount = newAmount - originalAmount;
    const finalAccountCode = targetAccountCode || expenseAccountCode;
    const finalAccount = this.data.chartOfAccounts.find((a) => a.code === finalAccountCode);
    const oldAccount = this.data.chartOfAccounts.find((a) => a.code === expenseAccountCode);

    const year = date.split('-')[0] || new Date().getFullYear().toString();
    const ajpRefNo = this.getNextAJPRefNo(year);

    const fundingAcc = this.resolveExpenseCreditAccount({ creditAccountCode, paymentSource });
    const fundingCode = fundingAcc.code;
    const fundingName = fundingAcc.name;

    const lines: { accountCode: string; accountName: string; debit: number; credit: number }[] = [];
    let ajpMemo = '';

    if (finalAccountCode === expenseAccountCode) {
      if (diffAmount > 0) {
        lines.push({
          accountCode: finalAccountCode,
          accountName: finalAccount?.name ?? 'Beban Operasional',
          debit: diffAmount,
          credit: 0
        });
        lines.push({
          accountCode: fundingCode,
          accountName: fundingName,
          debit: 0,
          credit: diffAmount
        });
        ajpMemo = `[AJP] Penyesuaian Beban: Kurang catat ref ${originalRefNo} (+Rp ${diffAmount.toLocaleString('id-ID')}). ${adjustmentReason ? 'Alasan: ' + adjustmentReason : ''}`.trim();
      } else if (diffAmount < 0) {
        const absDiff = Math.abs(diffAmount);
        lines.push({
          accountCode: fundingCode,
          accountName: fundingName,
          debit: absDiff,
          credit: 0
        });
        lines.push({
          accountCode: finalAccountCode,
          accountName: finalAccount?.name ?? 'Beban Operasional',
          debit: 0,
          credit: absDiff
        });
        ajpMemo = `[AJP] Penyesuaian Beban: Lebih catat ref ${originalRefNo} (-Rp ${absDiff.toLocaleString('id-ID')}). ${adjustmentReason ? 'Alasan: ' + adjustmentReason : ''}`.trim();
      } else {
        lines.push({
          accountCode: finalAccountCode,
          accountName: finalAccount?.name ?? 'Beban Operasional',
          debit: newAmount,
          credit: 0
        });
        lines.push({
          accountCode: fundingCode,
          accountName: fundingName,
          debit: 0,
          credit: newAmount
        });
        ajpMemo = `[AJP] Konfirmasi Penyesuaian Beban ref ${originalRefNo}. ${adjustmentReason ? 'Alasan: ' + adjustmentReason : ''}`.trim();
      }
    } else {
      if (diffAmount === 0) {
        lines.push({
          accountCode: finalAccountCode,
          accountName: finalAccount?.name ?? 'Beban Baru',
          debit: newAmount,
          credit: 0
        });
        lines.push({
          accountCode: expenseAccountCode,
          accountName: oldAccount?.name ?? 'Beban Lama',
          debit: 0,
          credit: originalAmount
        });
      } else if (diffAmount > 0) {
        lines.push({
          accountCode: finalAccountCode,
          accountName: finalAccount?.name ?? 'Beban Baru',
          debit: newAmount,
          credit: 0
        });
        lines.push({
          accountCode: expenseAccountCode,
          accountName: oldAccount?.name ?? 'Beban Lama',
          debit: 0,
          credit: originalAmount
        });
        lines.push({
          accountCode: fundingCode,
          accountName: fundingName,
          debit: 0,
          credit: diffAmount
        });
      } else {
        const absDiff = Math.abs(diffAmount);
        lines.push({
          accountCode: finalAccountCode,
          accountName: finalAccount?.name ?? 'Beban Baru',
          debit: newAmount,
          credit: 0
        });
        lines.push({
          accountCode: fundingCode,
          accountName: fundingName,
          debit: absDiff,
          credit: 0
        });
        lines.push({
          accountCode: expenseAccountCode,
          accountName: oldAccount?.name ?? 'Beban Lama',
          debit: 0,
          credit: originalAmount
        });
      }
      ajpMemo = `[AJP] Reklasifikasi & Penyesuaian Beban ref ${originalRefNo} dari ${expenseAccountCode} ke ${finalAccountCode}. ${adjustmentReason ? 'Alasan: ' + adjustmentReason : ''}`.trim();
    }

    if (memo.trim()) {
      ajpMemo = `${ajpMemo} (${memo.trim()})`;
    }

    const ajpEntry: JournalEntry = {
      id: 'JE-AJP-' + Date.now().toString().slice(-6),
      date,
      refNo: ajpRefNo,
      memo: ajpMemo,
      lines
    };

    const origIndex = this.data.journalEntries.findIndex((j) => j.refNo === originalRefNo);
    if (origIndex !== -1) {
      const orig = this.data.journalEntries[origIndex];
      const tag = ` [Telah Disesuaikan via ${ajpRefNo}]`;
      if (!orig.memo.includes(tag)) {
        orig.memo = `${orig.memo.replace(/\s*\[Telah Disesuaikan.*?\]/g, '')}${tag}`;
      }
    }

    this.pushJournalEntry(ajpEntry);
    this.save();
    return ajpEntry;
  }

  public getNextCapitalRefNo(customYear?: string): string {
    const year = customYear || new Date().getFullYear().toString();
    const prefix = `MOD-${year}-`;
    let maxNum = 0;
    for (const j of this.data.journalEntries) {
      if (j.refNo.startsWith(prefix)) {
        const numPart = j.refNo.slice(prefix.length);
        const parsed = parseInt(numPart, 10);
        if (!isNaN(parsed) && parsed > maxNum) {
          maxNum = parsed;
        }
      } else if (j.refNo.startsWith('CAP-')) {
        const match = j.refNo.match(/CAP-(\d{4})-(\d+)/);
        if (match && match[1] === year) {
          const parsed = parseInt(match[2], 10);
          if (!isNaN(parsed) && parsed > maxNum) maxNum = parsed;
        }
      }
    }
    return `${prefix}${String(maxNum + 1).padStart(3, '0')}`;
  }

  public addCapitalContribution(params: {
    amount: number;
    date: string;
    targetAccountCode: string;
    capitalAccountCode?: string;
    isInitialCapital?: boolean;
    memo?: string;
  }): JournalEntry {
    this.assertPermission('MANAGE_CAPITAL_EQUITY', 'Kelola Modal, Saham & Ekuitas');
    const {
      amount,
      date,
      targetAccountCode,
      capitalAccountCode = '3-1001',
      isInitialCapital = false,
      memo = ''
    } = params;

    const year = date.split('-')[0] || new Date().getFullYear().toString();
    const refNo = this.getNextCapitalRefNo(year);

    const targetAccount = this.data.chartOfAccounts.find((a) => a.code === targetAccountCode);
    const capitalAccount = this.data.chartOfAccounts.find((a) => a.code === capitalAccountCode);

    const defaultMemo = isInitialCapital
      ? `Setoran Penambahan Modal Awal Usaha Pemilik (${targetAccount?.name ?? targetAccountCode})`
      : `Penambahan Modal Disetor Pemilik untuk Likuiditas & Operasional Toko (${targetAccount?.name ?? targetAccountCode})`;

    const journalEntry = this.pushJournalEntry({
      id: 'JE-CAP-' + Date.now().toString().slice(-6),
      date,
      refNo,
      memo: memo.trim() ? `${defaultMemo}: ${memo.trim()}` : defaultMemo,
      lines: [
        {
          accountCode: targetAccountCode,
          accountName: targetAccount?.name ?? 'Kas / Bank',
          debit: amount,
          credit: 0
        },
        {
          accountCode: capitalAccountCode,
          accountName: capitalAccount?.name ?? 'Modal Disetor Pemilik',
          debit: 0,
          credit: amount
        }
      ]
    });

    if (isInitialCapital) {
      this.data.initialCapital = (this.data.initialCapital || 0) + amount;
    }

    this.save();
    return journalEntry;
  }

  public getCapitalRecords(): CapitalRecord[] {
    const results: CapitalRecord[] = [];
    for (const je of this.data.journalEntries) {
      const capitalCreditLine = je.lines.find(
        (l) => (l.accountCode === '3-1001' || l.accountCode.startsWith('3-')) && l.credit > 0
      );
      const isCapitalRef =
        je.refNo.startsWith('MOD-') ||
        je.refNo.startsWith('CAP-') ||
        je.refNo.includes('MODAL') ||
        je.memo.toLowerCase().includes('modal');

      if (!capitalCreditLine && !isCapitalRef) {
        continue;
      }

      const creditLine = capitalCreditLine || je.lines.find((l) => l.credit > 0) || je.lines[0];
      const debitLine = je.lines.find((l) => l.accountCode !== creditLine.accountCode && l.debit > 0) || je.lines[0];

      const isInitial = je.refNo.includes('AWAL') || je.memo.toLowerCase().includes('modal awal');
      const amount = creditLine.credit || debitLine.debit || 0;

      results.push({
        id: je.id,
        refNo: je.refNo,
        date: je.date,
        type: isInitial ? 'INITIAL' : 'ADDITIONAL',
        amount,
        targetAccountCode: debitLine.accountCode,
        targetAccountName: debitLine.accountName,
        capitalAccountCode: creditLine.accountCode,
        capitalAccountName: creditLine.accountName,
        memo: je.memo,
        createdByUserId: je.createdByUserId,
        createdByName: je.createdByName,
        createdByRole: je.createdByRole,
      });
    }

    return results.sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime() || b.id.localeCompare(a.id)
    );
  }

  public deleteExpense(idOrRefNo: string): boolean {
    this.assertPermission('MANAGE_MANUAL_JOURNAL_VOID', 'Hapus / Void Transaksi Beban');
    const initialLength = this.data.journalEntries.length;
    this.data.journalEntries = this.data.journalEntries.filter(
      (j) => j.id !== idOrRefNo && j.refNo !== idOrRefNo
    );
    if (this.data.journalEntries.length < initialLength) {
      this.save();
      return true;
    }
    return false;
  }

  public previewCheckout(params: {
    customerId: string;
    paymentMethod: 'CASH' | 'BANK' | 'CREDIT';
    date: string;
    items: {
      productId: string;
      qty: number;
      unitPrice: number;
      itemKind?: 'PRODUCT' | 'SERVICE';
      preferredBatchId?: string;
    }[];
    tradeDiscountMode?: 'NONE' | DiscountInputMode;
    tradeDiscountValue?: number;
    tradeDiscountNote?: string;
    creditHasDiscountClause?: boolean;
    creditDiscountPct?: number;
    creditDiscountDays?: number;
    creditNetDays?: number;
  }): {
    preview: JournalConfirmationPreview;
    grossGoodsSale: number;
    grossServiceSale: number;
    grossSale: number;
    tradeDiscountAmount: number;
    netSale: number;
    estimatedCOGS: number;
  } {
    const { customerId, paymentMethod, date, items } = params;
    if (!items || items.length === 0) {
      throw new Error('Keranjang belanja masih kosong.');
    }

    let grossGoodsSale = 0;
    let grossServiceSale = 0;
    let estimatedCOGS = 0;

    for (const item of items) {
      const subtotal = Math.round(item.qty * item.unitPrice);
      if (item.itemKind === 'SERVICE') {
        grossServiceSale += subtotal;
      } else {
        const prod = this.data.products.find((p) => p.id === item.productId);
        const testAllocation = this.allocateFIFOLayers(item.productId, item.qty, false, {
          preferredBatchId: item.preferredBatchId,
        });
        if (!testAllocation.success) {
          throw new Error(`${prod?.name ?? 'Produk'}: ${testAllocation.error}`);
        }
        grossGoodsSale += subtotal;
        estimatedCOGS += testAllocation.totalCOGS;
      }
    }

    const grossSale = grossGoodsSale + grossServiceSale;
    const tradeDiscountAmount = this.computeDiscountRupiah(
      grossSale,
      params.tradeDiscountMode,
      params.tradeDiscountValue
    );

    if (tradeDiscountAmount < 0 || tradeDiscountAmount >= grossSale) {
      throw new Error('Nominal diskon penjualan harus lebih kecil dari total penjualan bruto.');
    }

    const netSale = grossSale - tradeDiscountAmount;
    const customer = this.data.customers.find((c) => c.id === customerId);
    const customerName = customer?.name ?? 'Pelanggan Umum';

    if (paymentMethod === 'CREDIT' && customer && (customer.creditLimit || 0) > 0) {
      const openReceivables = (this.data.receivables || [])
        .filter((r) => r.customerId === customerId)
        .reduce((sum, r) => sum + this.getReceivableRemaining(r), 0);
      if (openReceivables + netSale > (customer.creditLimit || 0)) {
        throw new Error(
          `Limit kredit ${customer.name} terlampaui! Piutang terbuka: ${formatRupiah(
            openReceivables
          )}, tagihan baru: ${formatRupiah(netSale)}, limit maksimal: ${formatRupiah(
            customer.creditLimit || 0
          )}.`
        );
      }
    }

    let debitCode = '1-1001';
    let debitName = 'Kas Tunai Kasir & Workshop';
    if (paymentMethod === 'BANK') {
      debitCode = '1-1002';
      debitName = 'Rekening Bank BCA Operasional';
    } else if (paymentMethod === 'CREDIT') {
      debitCode = '1-1003';
      debitName = 'Piutang Usaha Pelanggan';
    }

    const netDays = Math.max(1, params.creditNetDays || 30);
    const hasCreditTermDisc = paymentMethod === 'CREDIT' && Boolean(params.creditHasDiscountClause);
    if (hasCreditTermDisc) {
      const dPct = Number(params.creditDiscountPct || 0);
      const dDays = Number(params.creditDiscountDays || 0);
      if (dPct <= 0 || dPct >= 50) {
        throw new Error('Persentase diskon termin kredit harus antara 0,1% hingga < 50%.');
      }
      if (dDays < 1 || dDays >= netDays) {
        throw new Error('Periode hari diskon harus minimal 1 hari dan lebih singkat dari jatuh tempo (n/hari).');
      }
    }

    const journalLines: JournalLine[] = [
      { accountCode: debitCode, accountName: debitName, debit: netSale, credit: 0 },
    ];
    if (tradeDiscountAmount > 0) {
      journalLines.push({
        accountCode: '4-1003',
        accountName: 'Diskon & Potongan Penjualan',
        debit: tradeDiscountAmount,
        credit: 0,
      });
    }
    if (grossGoodsSale > 0) {
      journalLines.push({
        accountCode: '4-1001',
        accountName: 'Pendapatan Penjualan Sepatu & Aksesori',
        debit: 0,
        credit: grossGoodsSale,
      });
    }
    if (grossServiceSale > 0) {
      journalLines.push({
        accountCode: '4-1002',
        accountName: 'Pendapatan Jasa Cuci & Perawatan Sepatu',
        debit: 0,
        credit: grossServiceSale,
      });
    }
    if (estimatedCOGS > 0) {
      journalLines.push({
        accountCode: '5-1001',
        accountName: 'Beban Pokok Penjualan (HPP)',
        debit: estimatedCOGS,
        credit: 0,
      });
      journalLines.push({
        accountCode: '1-1004',
        accountName: 'Persediaan Sepatu & Aksesori (FIFO)',
        debit: 0,
        credit: estimatedCOGS,
      });
    }

    const termsLabel =
      paymentMethod === 'CREDIT'
        ? hasCreditTermDisc
          ? `${params.creditDiscountPct}/${params.creditDiscountDays}, n/${netDays}`
          : `n/${netDays} (Tanpa Diskon Termin)`
        : paymentMethod === 'BANK'
        ? 'Transfer Bank / QRIS'
        : 'Tunai Kasir';

    const balances = this.getAccountBalances();
    const curDebitBal = balances[debitCode]?.balance || 0;
    const curInvBal = balances['1-1004']?.balance || 0;

    const preview: JournalConfirmationPreview = {
      title:
        tradeDiscountAmount > 0
          ? 'Konfirmasi Penjualan POS dengan Diskon Dagang'
          : 'Konfirmasi Transaksi Penjualan Kasir POS',
      subtitle: `${customerName} · ${termsLabel}`,
      summaryRows: [
        { label: 'Pelanggan', value: customerName },
        { label: 'Tanggal Transaksi', value: formatDate(date) },
        { label: 'Total Item Keranjang', value: `${items.reduce((s, i) => s + i.qty, 0)} item` },
        { label: 'Penjualan Bruto (Sebelum Diskon)', value: formatRupiah(grossSale) },
        {
          label: `Diskon Penjualan Dagang (4-1003)${params.tradeDiscountNote ? ` · ${params.tradeDiscountNote}` : ''}`,
          value: tradeDiscountAmount > 0 ? `- ${formatRupiah(tradeDiscountAmount)}` : 'Rp 0',
        },
        { label: 'Total Penjualan Bersih Diterima / Ditagih', value: formatRupiah(netSale), highlight: true },
        { label: 'Estimasi HPP (Perpetual)', value: formatRupiah(estimatedCOGS) },
        { label: 'Proyeksi Laba Kotor Bersih', value: formatRupiah(netSale - estimatedCOGS) },
      ],
      formulaText:
        tradeDiscountAmount > 0
          ? `Bruto ${formatRupiah(grossSale)} - Diskon Dagang ${formatRupiah(tradeDiscountAmount)} = Bersih ${formatRupiah(netSale)} (Pendapatan dicatat bruto, potongan didebit ke akun kontra 4-1003).`
          : `Penjualan penuh ${formatRupiah(grossSale)} via ${debitName} dengan HPP ${formatRupiah(estimatedCOGS)}.`,
      journalLines,
      impactBefore: [
        { label: debitName, value: formatRupiah(curDebitBal) },
        { label: 'Persediaan (1-1004)', value: formatRupiah(curInvBal) },
      ],
      impactAfter: [
        { label: debitName, value: formatRupiah(curDebitBal + netSale) },
        { label: 'Persediaan (1-1004)', value: formatRupiah(curInvBal - estimatedCOGS) },
      ],
    };

    return {
      preview,
      grossGoodsSale,
      grossServiceSale,
      grossSale,
      tradeDiscountAmount,
      netSale,
      estimatedCOGS,
    };
  }

  // Eksekusi Kasir / POS mendukung Produk Fisik (FIFO/Average/Selective) + Layanan Jasa Cuci Sepatu + Diskon Dagang
  public executeCheckout(params: {
    customerId: string;
    paymentMethod: 'CASH' | 'BANK' | 'CREDIT';
    date: string;
    items: {
      productId: string;
      qty: number;
      unitPrice: number;
      itemKind?: 'PRODUCT' | 'SERVICE';
      preferredBatchId?: string;
    }[];
    tradeDiscountMode?: 'NONE' | DiscountInputMode;
    tradeDiscountValue?: number;
    tradeDiscountNote?: string;
    creditHasDiscountClause?: boolean;
    creditDiscountPct?: number;
    creditDiscountDays?: number;
    creditNetDays?: number;
  }): { order: SalesOrder; journalEntry: JournalEntry } {
    const { customerId, paymentMethod, date, items } = params;
    const servicesList = this.data.services || getDefaultServices();
    const { preview, tradeDiscountAmount } = this.previewCheckout(params);

    const customer = this.data.customers.find((c) => c.id === customerId);
    const customerName = customer?.name ?? 'Pelanggan Umum';
    const invoiceNo = this.nextUid(`INV-${new Date().getFullYear()}`);
    let totalGoodsSale = 0;
    let totalServiceSale = 0;
    let totalCOGS = 0;
    const orderItems: SalesOrder['items'] = [];

    // 2. Eksekusi pemotongan stok sesuai metode penilaian item & pencatatan item jasa
    for (const item of items) {
      const subtotal = item.qty * item.unitPrice;
      if (item.itemKind === 'SERVICE') {
        const srv = servicesList.find((s) => s.id === item.productId);
        totalServiceSale += subtotal;
        orderItems.push({
          productId: item.productId,
          productName: srv?.name ?? 'Jasa Cuci & Perawatan Sepatu',
          itemKind: 'SERVICE',
          qty: item.qty,
          unitPrice: item.unitPrice,
          subtotal,
          cogs: 0,
          allocations: []
        });
      } else {
        const prod = this.data.products.find((p) => p.id === item.productId);
        const allocation = this.allocateFIFOLayers(item.productId, item.qty, true, {
          preferredBatchId: item.preferredBatchId,
        });
        const cogs = allocation.totalCOGS;

        totalGoodsSale += subtotal;
        totalCOGS += cogs;

        orderItems.push({
          productId: item.productId,
          productName: prod?.name ?? 'Sepatu / Aksesori',
          itemKind: 'PRODUCT',
          qty: item.qty,
          unitPrice: item.unitPrice,
          subtotal,
          cogs,
          allocations: allocation.allocations
        });

        for (const alloc of allocation.allocations) {
          this.data.inventoryMovements.push({
            id: this.nextUid('MOV'),
            date,
            type: 'OUT_SALE',
            productId: item.productId,
            batchId: alloc.batchId,
            batchCode: alloc.batchCode,
            refNo: invoiceNo,
            qty: alloc.qtyTaken,
            unitCost: alloc.unitCost,
            totalCost: alloc.subtotalCost,
            note: customerName,
          });
        }
      }
    }

    const grossSale = totalGoodsSale + totalServiceSale;
    const netSale = grossSale - tradeDiscountAmount;
    const netDays = Math.max(1, params.creditNetDays || 30);
    const hasClause = paymentMethod === 'CREDIT' && Boolean(params.creditHasDiscountClause);
    const termsLabel =
      paymentMethod === 'CREDIT'
        ? hasClause
          ? `${params.creditDiscountPct}/${params.creditDiscountDays}, n/${netDays}`
          : `n/${netDays} (Tanpa Diskon)`
        : undefined;

    const order: SalesOrder = {
      invoiceNo,
      date,
      customerId,
      customerName,
      paymentMethod,
      items: orderItems,
      grossSale,
      tradeDiscountMode:
        params.tradeDiscountMode && params.tradeDiscountMode !== 'NONE'
          ? params.tradeDiscountMode
          : undefined,
      tradeDiscountValue:
        params.tradeDiscountMode && params.tradeDiscountMode !== 'NONE'
          ? params.tradeDiscountValue
          : undefined,
      tradeDiscountAmount,
      tradeDiscountNote: params.tradeDiscountNote?.trim() || undefined,
      paymentTermsLabel: termsLabel,
      totalSale: netSale,
      totalCOGS,
      grossProfit: netSale - totalCOGS
    };

    const stampedOrder = this.stampActor(order);
    this.data.salesOrders.push(stampedOrder);

    const journalEntry = this.pushJournalEntry({
      id: this.nextUid('JE-PJ'),
      date,
      refNo: invoiceNo,
      memo: `Transaksi ${invoiceNo} kpd ${order.customerName} (${order.paymentMethod})${
        tradeDiscountAmount > 0 ? ` · Diskon Dagang ${formatRupiah(tradeDiscountAmount)}` : ''
      }`,
      lines: preview.journalLines
    });

    if (paymentMethod === 'CREDIT') {
      if (!this.data.receivables) this.data.receivables = [];
      const dueDate = this.addDaysIso(date, netDays);
      const dPct = hasClause ? Number(params.creditDiscountPct || 0) : 0;
      const dDays = hasClause ? Number(params.creditDiscountDays || 0) : 0;
      const discountDeadlineDate = hasClause ? this.addDaysIso(date, dDays) : undefined;

      this.data.receivables.unshift({
        id: this.nextUid('AR'),
        invoiceNo,
        customerId,
        customerName: order.customerName,
        issueDate: date,
        dueDate,
        description: `Penjualan POS (${orderItems.map((i) => `${i.productName} x${i.qty}`).join(', ')})`,
        hasDiscountClause: hasClause,
        discountPercent: dPct,
        discountDays: dDays,
        netDays,
        termsLabel: termsLabel || `n/${netDays} (Tanpa Diskon)`,
        discountDeadlineDate,
        revenueAccountCode: totalGoodsSale >= totalServiceSale ? '4-1001' : '4-1002',
        grossAmount: grossSale,
        tradeDiscountAmount,
        tradeDiscountNote: params.tradeDiscountNote?.trim() || undefined,
        originalAmount: netSale,
        paidAmount: 0,
        discountTakenAmount: 0,
        writtenOffAmount: 0,
        recoveredAmount: 0,
        status: 'OPEN',
        payments: [],
        history: [
          {
            id: this.nextUid('ARH'),
            date,
            refNo: invoiceNo,
            actionType: 'CREDIT_SALE',
            description: `Penjualan kredit dari Kasir POS (${order.customerName})`,
            calculationDetail:
              tradeDiscountAmount > 0
                ? `Bruto ${formatRupiah(grossSale)} - Diskon Dagang ${formatRupiah(tradeDiscountAmount)} = Piutang Bersih ${formatRupiah(netSale)} · Jatuh tempo ${formatDate(dueDate)}`
                : `Tagihan Bruto ${formatRupiah(netSale)} · Jatuh tempo ${formatDate(dueDate)}`,
            amount: netSale
          }
        ]
      });
    }

    this.save();

    return { order, journalEntry };
  }

  public executeBuyerCheckout(params: {
    items: { productId: string; qty: number; itemKind?: 'PRODUCT' | 'SERVICE' }[];
    paymentMethod: 'CASH' | 'BANK';
  }): { order: SalesOrder; journalEntry: JournalEntry } {
    const active = this.getCurrentUser();
    if (!active || !active.isActive) {
      throw new Error('Silakan masuk sebagai Pembeli terlebih dahulu sebelum checkout.');
    }
    if (!params.items || params.items.length === 0) {
      throw new Error('Keranjang belanja masih kosong.');
    }
    if (params.paymentMethod !== 'CASH' && params.paymentMethod !== 'BANK') {
      throw new Error('Metode pembayaran pembeli hanya mendukung Transfer Bank/QRIS atau Tunai/COD.');
    }

    const servicesList = this.data.services || getDefaultServices();
    const resolvedItems = params.items.map((item) => {
      const qty = Math.floor(Number(item.qty) || 0);
      if (qty <= 0) {
        throw new Error('Jumlah pembelian setiap item minimal 1.');
      }
      if (item.itemKind === 'SERVICE') {
        const srv = servicesList.find((s) => s.id === item.productId);
        if (!srv) throw new Error('Layanan jasa tidak ditemukan di katalog.');
        return {
          productId: srv.id,
          qty,
          unitPrice: srv.price,
          itemKind: 'SERVICE' as const,
        };
      }
      const prod = this.data.products.find((p) => p.id === item.productId);
      if (!prod) throw new Error('Produk tidak ditemukan di katalog.');
      return {
        productId: prod.id,
        qty,
        unitPrice: prod.defaultPrice,
        itemKind: 'PRODUCT' as const,
      };
    });

    // Pastikan akun pembeli selalu terhubung ke satu data Customer yang valid
    let customerId = active.linkedCustomerId;
    if (!customerId || !this.data.customers.some((c) => c.id === customerId)) {
      if (!this.data.customers) this.data.customers = [];
      const existingByName = this.data.customers.find(
        (c) => c.name.toLowerCase() === active.name.toLowerCase()
      );
      if (existingByName) {
        customerId = existingByName.id;
      } else {
        const newCust: Customer = {
          id: this.nextUid('C-BUY'),
          code: `CUS-${String(this.data.customers.length + 1).padStart(3, '0')}`,
          name: active.name,
          phone: active.phone || '-',
          type: 'RETAIL',
          customerTier: 'RETAIL',
          address: active.address || 'Pelanggan Online STEPLAB',
          creditLimit: 0,
        };
        this.data.customers.push(newCust);
        customerId = newCust.id;
      }
      const users = this.getUsers();
      const idx = users.findIndex((u) => u.id === active.id);
      if (idx >= 0) {
        users[idx] = { ...users[idx], linkedCustomerId: customerId };
        this.data.users = users;
      }
    }

    const todayIso = new Date().toISOString().split('T')[0];
    return this.executeCheckout({
      customerId,
      paymentMethod: params.paymentMethod,
      date: todayIso,
      items: resolvedItems,
    });
  }

  public getBuyerOrders(user?: UserAccount | null): SalesOrder[] {
    const target = user !== undefined ? user : this.getCurrentUser();
    if (!target) return [];
    const orders = this.data.salesOrders || [];
    const filtered = orders.filter(
      (o) =>
        o.createdByUserId === target.id ||
        (Boolean(target.linkedCustomerId) && o.customerId === target.linkedCustomerId)
    );
    return [...filtered].sort((a, b) => {
      const dateCmp = b.date.localeCompare(a.date);
      if (dateCmp !== 0) return dateCmp;
      return b.invoiceNo.localeCompare(a.invoiceNo);
    });
  }

  // =====================================================================
  // PURCHASE RETURN, SALES RETURN & UNIFIED 11-COLUMN STOCK MUTATION LEDGER
  // =====================================================================

  public previewPurchaseReturn(params: {
    batchId: string;
    qty: number;
    date: string;
    refundTarget: 'PAYABLE' | 'CASH' | 'BANK';
    reason: string;
  }): {
    preview: JournalConfirmationPreview;
    batch: InventoryBatch;
    product: Product;
    totalReturnCost: number;
    payableReduction: number;
    cashRefund: number;
  } {
    const batch = this.data.inventoryBatches.find((b) => b.id === params.batchId);
    if (!batch) throw new Error('Batch persediaan tidak ditemukan.');
    const product = this.data.products.find((p) => p.id === batch.productId);
    if (!product) throw new Error('Produk tidak ditemukan.');
    if (!params.qty || params.qty <= 0 || params.qty > batch.qtyRemaining) {
      throw new Error(
        `Kuantitas retur tidak valid! Sisa stok pada batch ${batch.batchCode}: ${batch.qtyRemaining} ${product.unit}.`
      );
    }
    if (!params.reason?.trim()) {
      throw new Error('Alasan retur pembelian wajib diisi.');
    }

    const totalReturnCost = Math.round(params.qty * batch.unitCost);
    const linkedPayable =
      params.refundTarget === 'PAYABLE'
        ? (this.data.payables || []).find(
            (p) =>
              (p.batchId === batch.id || p.supplierName === batch.supplier) &&
              this.getPayableRemaining(p) > 0
          )
        : undefined;

    let payableReduction = 0;
    let cashRefund = totalReturnCost;
    if (linkedPayable) {
      const rem = this.getPayableRemaining(linkedPayable);
      payableReduction = Math.min(rem, totalReturnCost);
      cashRefund = totalReturnCost - payableReduction;
    }

    const journalLines: JournalLine[] = [];
    if (payableReduction > 0) {
      journalLines.push({
        accountCode: '2-1001',
        accountName: 'Utang Usaha Pemasok',
        debit: payableReduction,
        credit: 0,
      });
    }
    if (cashRefund > 0) {
      const accCode = params.refundTarget === 'CASH' ? '1-1001' : '1-1002';
      const accName =
        params.refundTarget === 'CASH'
          ? 'Kas Tunai Kasir & Workshop'
          : 'Rekening Bank BCA Operasional';
      journalLines.push({
        accountCode: accCode,
        accountName: accName,
        debit: cashRefund,
        credit: 0,
      });
    }
    journalLines.push({
      accountCode: '1-1004',
      accountName: 'Persediaan Sepatu & Aksesori (FIFO)',
      debit: 0,
      credit: totalReturnCost,
    });

    const balances = this.getAccountBalances();
    const curInvBal = balances['1-1004']?.balance || 0;

    const preview: JournalConfirmationPreview = {
      title: 'Konfirmasi Retur Pembelian ke Supplier',
      subtitle: `${product.name} · Batch ${batch.batchCode} (${batch.supplier || 'Pemasok'})`,
      summaryRows: [
        { label: 'Kode & Nama Item', value: `${product.itemCode || product.sku} · ${product.name}` },
        { label: 'Batch Dikembalikan', value: `${batch.batchCode} (${params.qty} ${product.unit})` },
        { label: 'Supplier', value: batch.supplier || 'Pemasok' },
        { label: 'Harga Pokok / Unit', value: formatRupiah(Math.round(batch.unitCost)) },
        { label: 'Total Nilai Persediaan Diretur', value: formatRupiah(totalReturnCost), highlight: true },
        ...(payableReduction > 0
          ? [{ label: 'Pengurangan Utang Usaha (2-1001)', value: formatRupiah(payableReduction) }]
          : []),
        ...(cashRefund > 0
          ? [
              {
                label: `Pengembalian Dana (${params.refundTarget === 'CASH' ? 'Kas Tunai' : 'Bank BCA'})`,
                value: formatRupiah(cashRefund),
              },
            ]
          : []),
        { label: 'Alasan Retur', value: params.reason.trim() },
      ],
      formulaText: `Retur ${params.qty} ${product.unit} x ${formatRupiah(
        Math.round(batch.unitCost)
      )} = ${formatRupiah(totalReturnCost)} (Persediaan 1-1004 dikredit, Utang/Kas didebit).`,
      journalLines,
      impactBefore: [{ label: 'Persediaan (1-1004)', value: formatRupiah(curInvBal) }],
      impactAfter: [
        { label: 'Persediaan (1-1004)', value: formatRupiah(curInvBal - totalReturnCost) },
      ],
    };

    return { preview, batch, product, totalReturnCost, payableReduction, cashRefund };
  }

  public recordPurchaseReturn(params: {
    batchId: string;
    qty: number;
    date: string;
    refundTarget: 'PAYABLE' | 'CASH' | 'BANK';
    reason: string;
  }): { record: PurchaseReturnRecord; journalEntry: JournalEntry } {
    const { preview, batch, product, totalReturnCost, payableReduction } =
      this.previewPurchaseReturn(params);

    const prevActiveVal =
      product.valuationMethod === 'MOVING_AVERAGE'
        ? this.data.inventoryBatches
            .filter((b) => b.productId === product.id && b.qtyRemaining > 0)
            .reduce((s, b) => s + b.qtyRemaining * b.unitCost, 0)
        : 0;

    const unitCost = batch.unitCost;
    batch.qtyRemaining -= params.qty;

    if (product.valuationMethod === 'MOVING_AVERAGE') {
      this.syncMovingAverageBookCost(product.id, Math.max(0, prevActiveVal - totalReturnCost));
    }

    const refNo = this.nextUid('RET-PB');
    this.data.inventoryMovements.push({
      id: this.nextUid('MOV'),
      date: params.date,
      type: 'OUT_RETURN_PURCHASE',
      productId: product.id,
      batchId: batch.id,
      batchCode: batch.batchCode,
      refNo,
      qty: params.qty,
      unitCost,
      totalCost: totalReturnCost,
      note: params.reason.trim(),
    });

    if (payableReduction > 0) {
      const linkedPayable = (this.data.payables || []).find(
        (p) =>
          (p.batchId === batch.id || p.supplierName === batch.supplier) &&
          this.getPayableRemaining(p) > 0
      );
      if (linkedPayable) {
        linkedPayable.originalAmount -= payableReduction;
        if (this.getPayableRemaining(linkedPayable) <= 0) {
          linkedPayable.status = 'PAID';
        }
        linkedPayable.history.push({
          id: this.nextUid('APH'),
          date: params.date,
          refNo,
          actionType: 'PAYMENT',
          description: `Retur Pembelian (${params.qty} ${product.unit} ${batch.batchCode}): ${params.reason.trim()}`,
          calculationDetail: `Pengurangan Utang ${formatRupiah(payableReduction)}`,
          amount: payableReduction,
        });
      }
    }

    const journalEntry = this.pushJournalEntry({
      id: this.nextUid('JE-RPB'),
      date: params.date,
      refNo,
      memo: `Retur Pembelian ${params.qty} ${product.unit} ${product.name} (${batch.batchCode}) — ${params.reason.trim()}`,
      lines: preview.journalLines,
    });

    const record = this.stampActor<PurchaseReturnRecord>({
      id: this.nextUid('PRET'),
      refNo,
      date: params.date,
      batchId: batch.id,
      batchCode: batch.batchCode,
      productId: product.id,
      productName: product.name,
      supplierName: batch.supplier || 'Pemasok',
      qty: params.qty,
      unitCost,
      totalReturnCost,
      refundTarget: params.refundTarget,
      reason: params.reason.trim(),
      journalEntryId: journalEntry.id,
    });

    if (!this.data.purchaseReturns) this.data.purchaseReturns = [];
    this.data.purchaseReturns.unshift(record);
    this.save();

    return { record, journalEntry };
  }

  public previewSalesReturn(params: {
    invoiceNo: string;
    productId: string;
    qty: number;
    date: string;
    refundMethod: 'RECEIVABLE' | 'CASH' | 'BANK';
    reason: string;
  }): {
    preview: JournalConfirmationPreview;
    order: SalesOrder;
    orderItem: SalesOrder['items'][number];
    product: Product;
    unitReturnPrice: number;
    totalRefundAmount: number;
    totalRestoredCogs: number;
    arReduction: number;
    cashRefund: number;
    restorePlan: { batchId: string; batchCode: string; qty: number; unitCost: number; cost: number }[];
  } {
    const order = this.data.salesOrders.find((o) => o.invoiceNo === params.invoiceNo);
    if (!order) throw new Error('Faktur penjualan tidak ditemukan.');
    const orderItem = order.items.find(
      (i) => i.productId === params.productId && i.itemKind !== 'SERVICE'
    );
    if (!orderItem) throw new Error('Item barang pada faktur penjualan ini tidak ditemukan.');
    const product = this.data.products.find((p) => p.id === params.productId);
    if (!product) throw new Error('Produk tidak ditemukan.');

    const returnableQty = orderItem.qty - (orderItem.returnedQty || 0);
    if (!params.qty || params.qty <= 0 || params.qty > returnableQty) {
      throw new Error(
        `Kuantitas retur tidak valid! Maksimal yang dapat diretur: ${returnableQty} ${product.unit}.`
      );
    }
    if (!params.reason?.trim()) {
      throw new Error('Alasan retur penjualan wajib diisi.');
    }

    const netRatio = order.grossSale && order.grossSale > 0 ? order.totalSale / order.grossSale : 1;
    const unitReturnPrice = Math.round(orderItem.unitPrice * netRatio);
    const totalRefundAmount = params.qty * unitReturnPrice;

    let remaining = params.qty;
    let totalRestoredCogs = 0;
    const restorePlan: {
      batchId: string;
      batchCode: string;
      qty: number;
      unitCost: number;
      cost: number;
    }[] = [];

    for (const alloc of [...orderItem.allocations].reverse()) {
      if (remaining <= 0) break;
      const takeBack = Math.min(alloc.qtyTaken, remaining);
      const cost =
        takeBack === alloc.qtyTaken ? alloc.subtotalCost : Math.round(takeBack * alloc.unitCost);
      restorePlan.push({
        batchId: alloc.batchId,
        batchCode: alloc.batchCode,
        qty: takeBack,
        unitCost: takeBack > 0 ? cost / takeBack : alloc.unitCost,
        cost,
      });
      totalRestoredCogs += cost;
      remaining -= takeBack;
    }

    const linkedAr =
      params.refundMethod === 'RECEIVABLE'
        ? (this.data.receivables || []).find((r) => r.invoiceNo === order.invoiceNo)
        : undefined;
    let arReduction = 0;
    let cashRefund = totalRefundAmount;
    if (linkedAr) {
      const rem = this.getReceivableRemaining(linkedAr);
      arReduction = Math.min(rem, totalRefundAmount);
      cashRefund = totalRefundAmount - arReduction;
    }

    const journalLines: JournalLine[] = [
      {
        accountCode: '4-1003',
        accountName: 'Diskon & Potongan Penjualan',
        debit: totalRefundAmount,
        credit: 0,
      },
    ];
    if (arReduction > 0) {
      journalLines.push({
        accountCode: '1-1003',
        accountName: 'Piutang Usaha Pelanggan',
        debit: 0,
        credit: arReduction,
      });
    }
    if (cashRefund > 0) {
      const accCode = params.refundMethod === 'CASH' ? '1-1001' : '1-1002';
      const accName =
        params.refundMethod === 'CASH'
          ? 'Kas Tunai Kasir & Workshop'
          : 'Rekening Bank BCA Operasional';
      journalLines.push({
        accountCode: accCode,
        accountName: accName,
        debit: 0,
        credit: cashRefund,
      });
    }
    if (totalRestoredCogs > 0) {
      journalLines.push({
        accountCode: '1-1004',
        accountName: 'Persediaan Sepatu & Aksesori (FIFO)',
        debit: totalRestoredCogs,
        credit: 0,
      });
      journalLines.push({
        accountCode: '5-1001',
        accountName: 'Beban Pokok Penjualan (HPP)',
        debit: 0,
        credit: totalRestoredCogs,
      });
    }

    const balances = this.getAccountBalances();
    const curInvBal = balances['1-1004']?.balance || 0;

    const preview: JournalConfirmationPreview = {
      title: 'Konfirmasi Retur Penjualan & Pemulihan Stok',
      subtitle: `${order.invoiceNo} · ${order.customerName}`,
      summaryRows: [
        { label: 'Produk Diretur', value: `${product.name} (${params.qty} ${product.unit})` },
        { label: 'Pelanggan', value: order.customerName },
        { label: 'Nilai Retur Penjualan (4-1003)', value: formatRupiah(totalRefundAmount), highlight: true },
        { label: 'Pemulihan Persediaan & HPP (1-1004)', value: formatRupiah(totalRestoredCogs) },
        { label: 'Batch Dipulihkan', value: restorePlan.map((p) => `${p.batchCode} (+${p.qty})`).join(', ') },
        ...(arReduction > 0
          ? [{ label: 'Pengurangan Piutang Usaha (1-1003)', value: formatRupiah(arReduction) }]
          : []),
        ...(cashRefund > 0
          ? [
              {
                label: `Refund Dana (${params.refundMethod === 'CASH' ? 'Kas Tunai' : 'Bank BCA'})`,
                value: formatRupiah(cashRefund),
              },
            ]
          : []),
        { label: 'Alasan Retur', value: params.reason.trim() },
      ],
      formulaText: `Retur ${params.qty} ${product.unit} mengembalikan stok ke batch asal (${formatRupiah(
        totalRestoredCogs
      )}) dan mengembalikan nilai jual ${formatRupiah(totalRefundAmount)}.`,
      journalLines,
      impactBefore: [{ label: 'Persediaan (1-1004)', value: formatRupiah(curInvBal) }],
      impactAfter: [
        { label: 'Persediaan (1-1004)', value: formatRupiah(curInvBal + totalRestoredCogs) },
      ],
    };

    return {
      preview,
      order,
      orderItem,
      product,
      unitReturnPrice,
      totalRefundAmount,
      totalRestoredCogs,
      arReduction,
      cashRefund,
      restorePlan,
    };
  }

  public recordSalesReturn(params: {
    invoiceNo: string;
    productId: string;
    qty: number;
    date: string;
    refundMethod: 'RECEIVABLE' | 'CASH' | 'BANK';
    reason: string;
  }): { record: SalesReturnRecord; journalEntry: JournalEntry } {
    const {
      preview,
      order,
      orderItem,
      product,
      unitReturnPrice,
      totalRefundAmount,
      totalRestoredCogs,
      arReduction,
      restorePlan,
    } = this.previewSalesReturn(params);

    const prevActiveVal =
      product.valuationMethod === 'MOVING_AVERAGE'
        ? this.data.inventoryBatches
            .filter((b) => b.productId === product.id && b.qtyRemaining > 0)
            .reduce((s, b) => s + b.qtyRemaining * b.unitCost, 0)
        : 0;

    const refNo = this.nextUid('RET-PJ');
    let restoredBatchCode = '';
    for (const plan of restorePlan) {
      const batch = this.data.inventoryBatches.find((b) => b.id === plan.batchId);
      if (batch) {
        batch.qtyRemaining += plan.qty;
        restoredBatchCode = restoredBatchCode || batch.batchCode;
      }
      this.data.inventoryMovements.push({
        id: this.nextUid('MOV'),
        date: params.date,
        type: 'IN_RETURN_SALE',
        productId: product.id,
        batchId: plan.batchId,
        batchCode: plan.batchCode,
        refNo,
        qty: plan.qty,
        unitCost: plan.unitCost,
        totalCost: plan.cost,
        note: `Retur Penjualan ${order.invoiceNo}: ${params.reason.trim()}`,
      });
    }

    if (product.valuationMethod === 'MOVING_AVERAGE') {
      this.syncMovingAverageBookCost(product.id, prevActiveVal + totalRestoredCogs);
    }

    orderItem.returnedQty = (orderItem.returnedQty || 0) + params.qty;
    order.returnedAmount = (order.returnedAmount || 0) + totalRefundAmount;

    if (arReduction > 0) {
      const linkedAr = (this.data.receivables || []).find((r) => r.invoiceNo === order.invoiceNo);
      if (linkedAr) {
        linkedAr.originalAmount -= arReduction;
        if (this.getReceivableRemaining(linkedAr) <= 0) {
          linkedAr.status = 'PAID';
        }
        linkedAr.history.push({
          id: this.nextUid('ARH'),
          date: params.date,
          refNo,
          actionType: 'PAYMENT',
          description: `Retur Penjualan (${params.qty} ${product.unit} ${product.name}): ${params.reason.trim()}`,
          calculationDetail: `Pengurangan Piutang ${formatRupiah(arReduction)}`,
          amount: arReduction,
        });
      }
    }

    const journalEntry = this.pushJournalEntry({
      id: this.nextUid('JE-RPJ'),
      date: params.date,
      refNo,
      memo: `Retur Penjualan ${order.invoiceNo} (${params.qty} ${product.unit} ${product.name}) — ${params.reason.trim()}`,
      lines: preview.journalLines,
    });

    const record = this.stampActor<SalesReturnRecord>({
      id: this.nextUid('SRET'),
      refNo,
      date: params.date,
      invoiceNo: order.invoiceNo,
      customerId: order.customerId,
      customerName: order.customerName,
      productId: product.id,
      productName: product.name,
      qty: params.qty,
      unitPrice: unitReturnPrice,
      totalRefundAmount,
      totalRestoredCogs,
      refundMethod: params.refundMethod,
      reason: params.reason.trim(),
      restoredBatchCode: restoredBatchCode || restorePlan[0]?.batchCode || '-',
      journalEntryId: journalEntry.id,
    });

    if (!this.data.salesReturns) this.data.salesReturns = [];
    this.data.salesReturns.unshift(record);
    this.save();

    return { record, journalEntry };
  }

  public getUnifiedStockMutationLedger(filters?: {
    productId?: string;
    startDate?: string;
    endDate?: string;
    moveType?: string;
  }): UnifiedStockMutationRow[] {
    const productMap = new Map((this.data.products || []).map((p) => [p.id, p]));
    const batchMap = new Map((this.data.inventoryBatches || []).map((b) => [b.id, b]));
    const sorted = [...(this.data.inventoryMovements || [])].sort(
      (a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id)
    );

    const runningByProduct = new Map<string, { qty: number; value: number }>();
    const rows: UnifiedStockMutationRow[] = [];

    for (const m of sorted) {
      const prod = productMap.get(m.productId);
      const batch = batchMap.get(m.batchId);
      const isIn = m.type === 'IN_PURCHASE' || m.type === 'IN_RETURN_SALE';
      const cur = runningByProduct.get(m.productId) || { qty: 0, value: 0 };

      if (isIn) {
        cur.qty += m.qty;
        cur.value += m.totalCost;
      } else {
        cur.qty = Math.max(0, cur.qty - m.qty);
        cur.value = Math.max(0, cur.value - m.totalCost);
      }
      runningByProduct.set(m.productId, cur);

      if (filters?.productId && filters.productId !== 'ALL' && m.productId !== filters.productId) {
        continue;
      }
      if (filters?.startDate && m.date < filters.startDate) {
        continue;
      }
      if (filters?.endDate && m.date > filters.endDate) {
        continue;
      }
      if (filters?.moveType && filters.moveType !== 'ALL' && m.type !== filters.moveType) {
        continue;
      }

      const unitCost = m.unitCost ?? (m.qty > 0 ? m.totalCost / m.qty : 0);
      rows.push({
        id: m.id,
        date: m.date,
        refNo: m.refNo,
        productId: m.productId,
        itemCode: prod?.itemCode || prod?.sku || m.productId,
        productName: prod?.name || m.productId,
        batchCode: m.batchCode || batch?.batchCode || m.batchId,
        mutationType: m.type,
        valuationMethod: prod?.valuationMethod || 'FIFO',
        qtyIn: isIn ? m.qty : 0,
        unitCostIn: isIn ? Math.round(unitCost) : 0,
        qtyOut: !isIn ? m.qty : 0,
        cogsOut: !isIn ? m.totalCost : 0,
        balanceQty: cur.qty,
        balanceValue: Math.round(cur.value),
        note: m.note,
      });
    }

    return rows;
  }

  public getAccountBalances(): Record<string, AccountBalance> {
    const balances: Record<string, AccountBalance> = {};

    for (const acc of this.data.chartOfAccounts) {
      balances[acc.code] = {
        code: acc.code,
        name: acc.name,
        type: acc.type,
        normal: acc.normal,
        debit: 0,
        credit: 0,
        balance: 0
      };
    }

    for (const je of this.data.journalEntries) {
      for (const line of je.lines) {
        if (!balances[line.accountCode]) {
          balances[line.accountCode] = {
            code: line.accountCode,
            name: line.accountName || line.accountCode,
            type: 'ASSET',
            normal: 'DEBIT',
            debit: 0,
            credit: 0,
            balance: 0
          };
        }
        balances[line.accountCode].debit += line.debit || 0;
        balances[line.accountCode].credit += line.credit || 0;
      }
    }

    for (const code in balances) {
      const item = balances[code];
      if (item.normal === 'DEBIT') {
        item.balance = item.debit - item.credit;
      } else {
        item.balance = item.credit - item.debit;
      }
    }

    return balances;
  }

  public getFinancialStatements(): FinancialStatements {
    const balances = this.getAccountBalances();

    const revenueAccounts: AccountBalance[] = [];
    let totalRevenue = 0;
    const cogsAccounts: AccountBalance[] = [];
    let totalCOGS = 0;
    const expenseAccounts: AccountBalance[] = [];
    let totalExpenses = 0;

    for (const code in balances) {
      const acc = balances[code];
      if (acc.type === 'REVENUE') {
        revenueAccounts.push(acc);
        totalRevenue += acc.normal === 'CREDIT' ? acc.balance : -acc.balance;
      } else if (acc.type === 'COGS') {
        cogsAccounts.push(acc);
        totalCOGS += acc.normal === 'DEBIT' ? acc.balance : -acc.balance;
      } else if (acc.type === 'EXPENSE') {
        expenseAccounts.push(acc);
        totalExpenses += acc.normal === 'DEBIT' ? acc.balance : -acc.balance;
      }
    }

    const grossProfit = totalRevenue - totalCOGS;
    const netIncome = grossProfit - totalExpenses;
    const operatingMarginPct = totalRevenue > 0 ? (netIncome / totalRevenue) * 100 : 0;

    const totalPaidInCapital = balances['3-1001'] ? balances['3-1001'].balance : (this.data.initialCapital || 0);
    const initialCapital = this.data.initialCapital || totalPaidInCapital;
    const additionalCapital = Math.max(0, totalPaidInCapital - initialCapital);
    const initialRetained = this.data.initialRetainedEarnings || 0;
    const prive = balances['3-1003'] ? balances['3-1003'].balance : 0;
    let otherEquityNet = 0;
    for (const code in balances) {
      const acc = balances[code];
      if (acc.type === 'EQUITY' && code !== '3-1001' && code !== '3-1003') {
        otherEquityNet += acc.normal === 'CREDIT' ? acc.balance : -acc.balance;
      }
    }
    const endingRetained = initialRetained + netIncome - prive + otherEquityNet;
    const totalEquity = totalPaidInCapital + endingRetained;

    const assetAccounts: AccountBalance[] = [];
    let totalAssets = 0;
    const liabilityAccounts: AccountBalance[] = [];
    let totalLiabilities = 0;

    for (const code in balances) {
      const acc = balances[code];
      if (acc.type === 'ASSET') {
        assetAccounts.push(acc);
        totalAssets += acc.normal === 'DEBIT' ? acc.balance : -acc.balance;
      } else if (acc.type === 'LIABILITY') {
        liabilityAccounts.push(acc);
        totalLiabilities += acc.normal === 'CREDIT' ? acc.balance : -acc.balance;
      }
    }

    const totalLiabAndEquity = totalLiabilities + totalEquity;
    const balanceDifference = Math.abs(totalAssets - totalLiabAndEquity);
    const isBalanced = balanceDifference < 1;

    return {
      balances,
      incomeStatement: {
        revenueAccounts,
        totalRevenue,
        cogsAccounts,
        totalCOGS,
        grossProfit,
        expenseAccounts,
        totalExpenses,
        netIncome,
        operatingMarginPct
      },
      equityStatement: {
        initialCapital,
        additionalCapital,
        totalPaidInCapital,
        initialRetained,
        netIncome,
        prive,
        endingRetained,
        totalEquity
      },
      balanceSheet: {
        assetAccounts,
        totalAssets,
        liabilityAccounts,
        totalLiabilities,
        equity: totalEquity,
        totalLiabAndEquity,
        balanceDifference,
        isBalanced
      }
    };
  }

  public getGeneralLedger(accountCode: string): { entries: LedgerEntry[]; finalBalance: number; account?: Account } {
    const account = this.data.chartOfAccounts.find((a) => a.code === accountCode);
    const entries: LedgerEntry[] = [];
    let runningBalance = 0;

    const sorted = [...this.data.journalEntries].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime() || a.id.localeCompare(b.id)
    );

    for (const je of sorted) {
      for (const line of je.lines) {
        if (line.accountCode === accountCode) {
          const debit = line.debit || 0;
          const credit = line.credit || 0;

          if (account?.normal === 'DEBIT') {
            runningBalance += debit - credit;
          } else {
            runningBalance += credit - debit;
          }

          entries.push({
            date: je.date,
            refNo: je.refNo || je.id,
            memo: je.memo,
            debit,
            credit,
            runningBalance
          });
        }
      }
    }

    return { entries, finalBalance: runningBalance, account };
  }

  // =====================================================================
  // PLANT ASSET, NATURAL RESOURCES, INTANGIBLE ASSET & EXPENSE ENGINE
  // =====================================================================

  private getAssetAccountsByCategory(category: AssetCategory): {
    assetCode: string;
    assetName: string;
    accumCode?: string;
    accumName?: string;
    expenseCode?: string;
    expenseName?: string;
  } {
    switch (category) {
      case 'LAND':
        return {
          assetCode: '1-2001',
          assetName: 'Tanah',
        };
      case 'BUILDING':
        return {
          assetCode: '1-2002',
          assetName: 'Gedung dan Bangunan',
          accumCode: '1-2003',
          accumName: 'Akumulasi Penyusutan — Gedung & Bangunan',
          expenseCode: '6-1005',
          expenseName: 'Beban Penyusutan Aset Tetap',
        };
      case 'EQUIPMENT':
        return {
          assetCode: '1-2004',
          assetName: 'Peralatan dan Mesin',
          accumCode: '1-2005',
          accumName: 'Akumulasi Penyusutan — Peralatan & Mesin',
          expenseCode: '6-1005',
          expenseName: 'Beban Penyusutan Aset Tetap',
        };
      case 'OFFICE_EQUIPMENT':
        return {
          assetCode: '1-2006',
          assetName: 'Perlengkapan Kantor (Aset Tetap)',
          accumCode: '1-2007',
          accumName: 'Akumulasi Penyusutan — Perlengkapan Kantor',
          expenseCode: '6-1005',
          expenseName: 'Beban Penyusutan Aset Tetap',
        };
      case 'NATURAL_RESOURCE':
        return {
          assetCode: '1-2201',
          assetName: 'Aset Sumber Daya Alam (Natural Resources)',
          accumCode: '1-2202',
          accumName: 'Akumulasi Deplesi Sumber Daya Alam',
          expenseCode: '6-1009',
          expenseName: 'Beban Deplesi Sumber Daya Alam',
        };
      case 'INTANGIBLE':
        return {
          assetCode: '1-2301',
          assetName: 'Aset Tak Berwujud (Paten & Lisensi)',
          accumCode: '1-2302',
          accumName: 'Akumulasi Amortisasi Aset Tak Berwujud',
          expenseCode: '6-1010',
          expenseName: 'Beban Amortisasi Aset Tak Berwujud',
        };
    }
  }

  private getFundingAccount(source: 'CASH' | 'BANK' | 'CREDIT', creditCodeOverride?: string, creditNameOverride?: string) {
    if (source === 'BANK') {
      return { code: '1-1002', name: 'Rekening Bank BCA Operasional' };
    }
    if (source === 'CREDIT') {
      return {
        code: creditCodeOverride || '2-1003',
        name: creditNameOverride || 'Utang Pembelian Aset Tetap',
      };
    }
    return { code: '1-1001', name: 'Kas Tunai Kasir & Workshop' };
  }

  public procureAsset(params: {
    assetCode?: string;
    name: string;
    category: AssetCategory;
    depreciationMethod: DepreciationMethod;
    acquisitionDate: string;
    basePurchasePrice: number;
    capitalizedCosts: AssetCapitalizedCosts;
    residualValue: number;
    usefulLifeYears: number;
    totalEstimatedHoursOrUnits: number;
    paymentSource: 'CASH' | 'BANK' | 'CREDIT';
    insurance3YearPremium?: number;
    insurancePaymentSource?: 'CASH' | 'BANK';
  }): { asset: FixedAssetRecord; journalEntry: JournalEntry; insurancePolicy?: PrepaidInsurancePolicy } {
    this.assertPermission('MANAGE_ASSETS_AND_PAYROLL', 'Pengadaan Aset Tetap');
    const {
      name,
      category,
      acquisitionDate,
      basePurchasePrice,
      capitalizedCosts,
      residualValue,
      usefulLifeYears,
      totalEstimatedHoursOrUnits,
      paymentSource,
      insurance3YearPremium = 0,
      insurancePaymentSource = 'BANK',
    } = params;

    if (!name.trim() || basePurchasePrice <= 0) {
      throw new Error('Nama aset dan harga perolehan dasar harus diisi dengan nominal positif.');
    }

    const finalMethod: DepreciationMethod =
      category === 'LAND'
        ? 'NON_DEPRECIABLE'
        : category === 'NATURAL_RESOURCE'
        ? 'DEPLETION'
        : category === 'INTANGIBLE'
        ? 'AMORTIZATION'
        : params.depreciationMethod === 'NON_DEPRECIABLE'
        ? 'STRAIGHT_LINE'
        : params.depreciationMethod;

    const notary = Math.max(0, capitalizedCosts.notaryFee || 0);
    const permit = Math.max(0, capitalizedCosts.permitFee || 0);
    const shipping = Math.max(0, capitalizedCosts.shippingFee || 0);
    const landPrep = category === 'LAND' ? Math.max(0, capitalizedCosts.landPrepFee || 0) : 0;
    const otherInstall = Math.max(0, capitalizedCosts.otherInstallationFee || 0);
    const restoration = category === 'NATURAL_RESOURCE' ? Math.max(0, capitalizedCosts.restorationProvision || 0) : 0;

    const totalCost =
      basePurchasePrice + notary + permit + shipping + landPrep + otherInstall + restoration;
    const cashOrPayableAmount = totalCost - restoration;

    const accounts = this.getAssetAccountsByCategory(category);
    const funding = this.getFundingAccount(paymentSource);
    const seq = (this.data.fixedAssets?.length || 0) + 1;
    const prefix =
      category === 'NATURAL_RESOURCE' ? 'NR' : category === 'INTANGIBLE' ? 'IA' : 'PA';
    const assetCode = params.assetCode?.trim() || `${prefix}-${String(seq).padStart(2, '0')}`;
    const refNo = `AST-${acquisitionDate.slice(0, 4)}-${Date.now().toString().slice(-4)}`;

    const calcParts: string[] = [`Harga Dasar ${formatRupiah(basePurchasePrice)}`];
    if (notary > 0) calcParts.push(`Notaris ${formatRupiah(notary)}`);
    if (permit > 0) calcParts.push(`Perijinan ${formatRupiah(permit)}`);
    if (shipping > 0) calcParts.push(`Pengiriman ${formatRupiah(shipping)}`);
    if (landPrep > 0) calcParts.push(`Pengolahan Tanah ${formatRupiah(landPrep)}`);
    if (otherInstall > 0) calcParts.push(`Instalasi ${formatRupiah(otherInstall)}`);
    if (restoration > 0) calcParts.push(`Provisi Restorasi ${formatRupiah(restoration)}`);

    const newAsset: FixedAssetRecord = {
      id: 'FA-' + Date.now().toString().slice(-6),
      assetCode,
      name: name.trim(),
      category,
      depreciationMethod: finalMethod,
      acquisitionDate,
      status: 'ACTIVE',
      basePurchasePrice,
      capitalizedCosts: {
        notaryFee: notary,
        permitFee: permit,
        shippingFee: shipping,
        landPrepFee: landPrep,
        otherInstallationFee: otherInstall,
        restorationProvision: restoration,
      },
      totalAcquisitionCost: totalCost,
      accumulatedDepreciation: 0,
      residualValue: category === 'LAND' ? totalCost : Math.max(0, Math.min(residualValue, totalCost)),
      usefulLifeYears: category === 'LAND' ? 0 : Math.max(0, usefulLifeYears),
      originalUsefulLifeYears: category === 'LAND' ? 0 : Math.max(0, usefulLifeYears),
      yearsElapsed: 0,
      totalEstimatedHoursOrUnits: Math.max(0, totalEstimatedHoursOrUnits),
      remainingHoursOrUnits: Math.max(0, totalEstimatedHoursOrUnits),
      usedHoursOrUnits: 0,
      bookValueBaseForProspective: totalCost,
      remainingLifeAtRevision: category === 'LAND' ? 0 : Math.max(0, usefulLifeYears),
      yearsElapsedSinceRevision: 0,
      payableRemaining: paymentSource === 'CREDIT' ? cashOrPayableAmount : 0,
      assetAccountCode: accounts.assetCode,
      accumAccountCode: accounts.accumCode,
      expenseAccountCode: accounts.expenseCode,
      lastActionDate: acquisitionDate,
      history: [
        {
          id: 'AH-' + Date.now().toString().slice(-6),
          date: acquisitionDate,
          refNo,
          actionType: 'ACQUISITION',
          description: `Pengadaan ${name.trim()} (${paymentSource === 'CREDIT' ? 'Pembelian Kredit' : 'Tunai/Bank'})`,
          calculationDetail: `${calcParts.join(' + ')} = ${formatRupiah(totalCost)}`,
          amount: totalCost,
        },
      ],
    };

    const lines: JournalEntry['lines'] = [
      { accountCode: accounts.assetCode, accountName: accounts.assetName, debit: totalCost, credit: 0 },
      { accountCode: funding.code, accountName: funding.name, debit: 0, credit: cashOrPayableAmount },
    ];

    if (restoration > 0) {
      lines.push({
        accountCode: '2-2001',
        accountName: 'Provisi Restorasi Lingkungan (ARO)',
        debit: 0,
        credit: restoration,
      });
    }

    let insurancePolicy: PrepaidInsurancePolicy | undefined;
    if (insurance3YearPremium > 0) {
      const insFunding = this.getFundingAccount(insurancePaymentSource);
      lines.push({
        accountCode: '1-1005',
        accountName: 'Asuransi Dibayar Di Muka (3 Tahun)',
        debit: insurance3YearPremium,
        credit: 0,
      });
      lines.push({
        accountCode: insFunding.code,
        accountName: insFunding.name,
        debit: 0,
        credit: insurance3YearPremium,
      });

      insurancePolicy = {
        id: 'INS-' + Date.now().toString().slice(-6),
        refNo: `POLIS-3THN-${Date.now().toString().slice(-3)}`,
        policyName: `Asuransi 3 Tahun — ${name.trim()}`,
        assetId: newAsset.id,
        assetName: name.trim(),
        startDate: acquisitionDate,
        totalYears: 3,
        totalMonths: 36,
        totalPremium: insurance3YearPremium,
        remainingAmount: insurance3YearPremium,
        monthsAmortized: 0,
        status: 'ACTIVE',
      };

      if (!this.data.prepaidInsurances) this.data.prepaidInsurances = [];
      this.data.prepaidInsurances.push(insurancePolicy);
    }

    const journalEntry: JournalEntry = {
      id: 'JE-AST-' + Date.now().toString().slice(-6),
      date: acquisitionDate,
      refNo,
      memo: `Pengadaan Aset (${assetCode}): ${name.trim()}${
        insurance3YearPremium > 0 ? ` + Polis Asuransi 3 Thn (${formatRupiah(insurance3YearPremium)})` : ''
      }`,
      lines,
    };

    if (!this.data.fixedAssets) this.data.fixedAssets = [];
    this.data.fixedAssets.push(newAsset);
    this.pushJournalEntry(journalEntry);
    this.save();

    return { asset: newAsset, journalEntry, insurancePolicy };
  }

  public calculateAssetDepreciationPreview(
    assetId: string,
    options: { months?: number; hoursUsed?: number; unitsExtracted?: number; unitsSold?: number }
  ): {
    allowed: boolean;
    reason?: string;
    amount: number;
    soldAmount: number;
    inventoryAmount: number;
    formulaText: string;
    journalLines: JournalEntry['lines'];
  } {
    const asset = (this.data.fixedAssets || []).find((a) => a.id === assetId);
    if (!asset) {
      return { allowed: false, reason: 'Aset tidak ditemukan.', amount: 0, soldAmount: 0, inventoryAmount: 0, formulaText: '-', journalLines: [] };
    }
    if (asset.status === 'DISPOSED') {
      return { allowed: false, reason: 'Aset sudah dihentikan/dilepas.', amount: 0, soldAmount: 0, inventoryAmount: 0, formulaText: '-', journalLines: [] };
    }
    if (asset.category === 'LAND' || asset.depreciationMethod === 'NON_DEPRECIABLE') {
      return {
        allowed: false,
        reason: 'Validasi PSAK 16: Tanah memiliki umur ekonomis tidak terbatas dan TIDAK DAPAT disusutkan (Rp 0).',
        amount: 0,
        soldAmount: 0,
        inventoryAmount: 0,
        formulaText: 'Tanah = Non-Depreciable Asset (Rp 0 / tahun)',
        journalLines: [],
      };
    }

    const currentBookValue = Math.max(0, asset.totalAcquisitionCost - asset.accumulatedDepreciation);
    const depreciableRemaining = Math.max(0, currentBookValue - asset.residualValue);

    if (depreciableRemaining <= 0) {
      return {
        allowed: false,
        reason: 'Nilai buku aset telah mencapai nilai residu minimum.',
        amount: 0,
        soldAmount: 0,
        inventoryAmount: 0,
        formulaText: `NB (${formatRupiah(currentBookValue)}) = Nilai Residu (${formatRupiah(asset.residualValue)})`,
        journalLines: [],
      };
    }

    const months = Math.max(1, options.months ?? 12);
    const accounts = this.getAssetAccountsByCategory(asset.category);
    const accumCode = asset.accumAccountCode || accounts.accumCode || '1-2003';
    const accumName = accounts.accumName || 'Akumulasi Penyusutan';
    const expCode = asset.expenseAccountCode || accounts.expenseCode || '6-1005';
    const expName = accounts.expenseName || 'Beban Penyusutan Aset Tetap';

    let amount = 0;
    let soldAmount = 0;
    let inventoryAmount = 0;
    let formulaText = '';
    const journalLines: JournalEntry['lines'] = [];

    if (asset.depreciationMethod === 'STRAIGHT_LINE' || asset.depreciationMethod === 'AMORTIZATION') {
      const life = Math.max(1, asset.remainingLifeAtRevision || asset.usefulLifeYears || 1);
      const base = Math.max(0, asset.bookValueBaseForProspective - asset.residualValue);
      const annual = base / life;
      amount = Math.min(depreciableRemaining, Math.round((annual * months) / 12));
      formulaText = `((${formatRupiah(asset.bookValueBaseForProspective)} - ${formatRupiah(asset.residualValue)}) / ${life} thn) x ${months}/12 bln = ${formatRupiah(amount)}`;
      journalLines.push({ accountCode: expCode, accountName: expName, debit: amount, credit: 0 });
      journalLines.push({ accountCode: accumCode, accountName: accumName, debit: 0, credit: amount });
    } else if (asset.depreciationMethod === 'DOUBLE_DECLINING') {
      const life = Math.max(1, asset.usefulLifeYears || asset.originalUsefulLifeYears || 1);
      const rate = 2 / life;
      const annual = currentBookValue * rate;
      amount = Math.min(depreciableRemaining, Math.round((annual * months) / 12));
      formulaText = `(2 / ${life} thn = ${(rate * 100).toFixed(1)}%) x NB ${formatRupiah(currentBookValue)} x ${months}/12 bln = ${formatRupiah(amount)}`;
      journalLines.push({ accountCode: expCode, accountName: expName, debit: amount, credit: 0 });
      journalLines.push({ accountCode: accumCode, accountName: accumName, debit: 0, credit: amount });
    } else if (asset.depreciationMethod === 'SUM_OF_YEARS') {
      const n = Math.max(1, asset.remainingLifeAtRevision || asset.usefulLifeYears || 1);
      const sumDigits = (n * (n + 1)) / 2;
      const elapsedStep = Math.floor(asset.yearsElapsedSinceRevision || 0);
      const weight = Math.max(1, n - elapsedStep);
      const base = Math.max(0, asset.bookValueBaseForProspective - asset.residualValue);
      const annual = (base * weight) / sumDigits;
      amount = Math.min(depreciableRemaining, Math.round((annual * months) / 12));
      formulaText = `(${weight}/${sumDigits} x (${formatRupiah(asset.bookValueBaseForProspective)} - ${formatRupiah(asset.residualValue)})) x ${months}/12 bln = ${formatRupiah(amount)}`;
      journalLines.push({ accountCode: expCode, accountName: expName, debit: amount, credit: 0 });
      journalLines.push({ accountCode: accumCode, accountName: accumName, debit: 0, credit: amount });
    } else if (asset.depreciationMethod === 'WORKING_HOURS') {
      const hoursUsed = Math.max(0, options.hoursUsed || 0);
      if (hoursUsed <= 0) {
        return { allowed: false, reason: 'Masukkan jumlah jam pemakaian aktual (> 0).', amount: 0, soldAmount: 0, inventoryAmount: 0, formulaText: '-', journalLines: [] };
      }
      if (hoursUsed > asset.remainingHoursOrUnits) {
        return { allowed: false, reason: `Jam pemakaian melebihi sisa kapasitas (${asset.remainingHoursOrUnits.toLocaleString('id-ID')} jam). Lakukan perbaikan untuk menambah kapasitas.`, amount: 0, soldAmount: 0, inventoryAmount: 0, formulaText: '-', journalLines: [] };
      }
      const remCap = Math.max(1, asset.remainingHoursOrUnits);
      const ratePerHour = depreciableRemaining / remCap;
      amount = Math.min(depreciableRemaining, Math.round(hoursUsed * ratePerHour));
      formulaText = `Tarif ${formatRupiah(ratePerHour)}/jam x ${hoursUsed.toLocaleString('id-ID')} jam = ${formatRupiah(amount)}`;
      journalLines.push({ accountCode: expCode, accountName: expName, debit: amount, credit: 0 });
      journalLines.push({ accountCode: accumCode, accountName: accumName, debit: 0, credit: amount });
    } else if (asset.depreciationMethod === 'DEPLETION') {
      const unitsExtracted = Math.max(0, options.unitsExtracted || 0);
      const unitsSold = Math.min(unitsExtracted, Math.max(0, options.unitsSold ?? unitsExtracted));
      if (unitsExtracted <= 0) {
        return { allowed: false, reason: 'Masukkan volume ekstraksi sumber daya alam (> 0).', amount: 0, soldAmount: 0, inventoryAmount: 0, formulaText: '-', journalLines: [] };
      }
      if (unitsExtracted > asset.remainingHoursOrUnits) {
        return { allowed: false, reason: `Volume ekstraksi melebihi sisa cadangan terbukti (${asset.remainingHoursOrUnits.toLocaleString('id-ID')} ton).`, amount: 0, soldAmount: 0, inventoryAmount: 0, formulaText: '-', journalLines: [] };
      }
      const remUnits = Math.max(1, asset.remainingHoursOrUnits);
      const ratePerUnit = depreciableRemaining / remUnits;
      amount = Math.min(depreciableRemaining, Math.round(unitsExtracted * ratePerUnit));
      soldAmount = unitsExtracted > 0 ? Math.round((amount * unitsSold) / unitsExtracted) : 0;
      inventoryAmount = amount - soldAmount;
      formulaText = `Tarif ${formatRupiah(ratePerUnit)}/ton x ${unitsExtracted.toLocaleString('id-ID')} ton = ${formatRupiah(amount)} (Terjual ${unitsSold.toLocaleString('id-ID')} ton: ${formatRupiah(soldAmount)} | Persediaan: ${formatRupiah(inventoryAmount)})`;
      if (inventoryAmount > 0) {
        journalLines.push({ accountCode: '1-1006', accountName: 'Persediaan Hasil Ekstraksi SDA', debit: inventoryAmount, credit: 0 });
      }
      if (soldAmount > 0) {
        journalLines.push({ accountCode: expCode, accountName: expName, debit: soldAmount, credit: 0 });
      }
      journalLines.push({ accountCode: accumCode, accountName: accumName, debit: 0, credit: amount });
    }

    return {
      allowed: amount > 0,
      amount,
      soldAmount,
      inventoryAmount,
      formulaText,
      journalLines,
    };
  }

  public recordAssetDepreciation(params: {
    assetId: string;
    date: string;
    months?: number;
    hoursUsed?: number;
    unitsExtracted?: number;
    unitsSold?: number;
    memo?: string;
  }): { asset: FixedAssetRecord; journalEntry: JournalEntry } {
    this.assertPermission('MANAGE_ASSETS_AND_PAYROLL', 'Catat Penyusutan / Deplesi / Amortisasi Aset');
    const asset = (this.data.fixedAssets || []).find((a) => a.id === params.assetId);
    if (!asset) throw new Error('Aset tidak ditemukan.');

    const preview = this.calculateAssetDepreciationPreview(params.assetId, params);
    if (!preview.allowed) {
      throw new Error(preview.reason || 'Penyusutan tidak dapat diproses.');
    }

    const months = Math.max(1, params.months ?? 12);
    asset.accumulatedDepreciation += preview.amount;
    asset.lastActionDate = params.date;

    if (asset.depreciationMethod === 'WORKING_HOURS') {
      const used = params.hoursUsed || 0;
      asset.usedHoursOrUnits += used;
      asset.remainingHoursOrUnits = Math.max(0, asset.remainingHoursOrUnits - used);
    } else if (asset.depreciationMethod === 'DEPLETION') {
      const ext = params.unitsExtracted || 0;
      asset.usedHoursOrUnits += ext;
      asset.remainingHoursOrUnits = Math.max(0, asset.remainingHoursOrUnits - ext);
    } else {
      asset.yearsElapsed += months / 12;
      asset.yearsElapsedSinceRevision += months / 12;
    }

    const actionType =
      asset.depreciationMethod === 'DEPLETION'
        ? 'DEPLETION'
        : asset.depreciationMethod === 'AMORTIZATION'
        ? 'AMORTIZATION'
        : 'DEPRECIATION';

    const prefix = actionType === 'DEPLETION' ? 'DPL' : actionType === 'AMORTIZATION' ? 'AMR' : 'DEP';
    const refNo = `${prefix}-${params.date.slice(0, 4)}-${Date.now().toString().slice(-4)}`;

    const desc =
      params.memo?.trim() ||
      (actionType === 'DEPLETION'
        ? `Deplesi Sumber Daya Alam (${params.unitsExtracted} ton)`
        : actionType === 'AMORTIZATION'
        ? `Amortisasi Aset Tak Berwujud (${months} bulan)`
        : asset.depreciationMethod === 'WORKING_HOURS'
        ? `Penyusutan Jam Pemakaian (${params.hoursUsed} jam)`
        : `Penyusutan ${asset.name} (${months} bulan)`);

    asset.history.unshift({
      id: 'AH-' + Date.now().toString().slice(-6),
      date: params.date,
      refNo,
      actionType,
      description: desc,
      calculationDetail: preview.formulaText,
      amount: preview.amount,
    });

    const journalEntry: JournalEntry = {
      id: 'JE-DEP-' + Date.now().toString().slice(-6),
      date: params.date,
      refNo,
      memo: `${desc} — ${asset.assetCode} ${asset.name}`,
      lines: preview.journalLines,
    };

    this.pushJournalEntry(journalEntry);
    this.save();

    return { asset, journalEntry };
  }

  public recordAssetImprovement(params: {
    assetId: string;
    date: string;
    cost: number;
    addedYears: number;
    addedHoursOrUnits: number;
    newResidualValue?: number;
    paymentSource: 'CASH' | 'BANK' | 'CREDIT';
    description: string;
  }): { asset: FixedAssetRecord; journalEntry: JournalEntry } {
    this.assertPermission('MANAGE_ASSETS_AND_PAYROLL', 'Kapitalisasi Perbaikan Aset');
    const asset = (this.data.fixedAssets || []).find((a) => a.id === params.assetId);
    if (!asset) throw new Error('Aset tidak ditemukan.');
    if (asset.status === 'DISPOSED') throw new Error('Aset sudah dihentikan.');
    if (params.cost <= 0) throw new Error('Biaya perbaikan/kapitalisasi harus lebih besar dari 0.');

    const accounts = this.getAssetAccountsByCategory(asset.category);
    const funding = this.getFundingAccount(params.paymentSource);
    const refNo = `IMP-${params.date.slice(0, 4)}-${Date.now().toString().slice(-4)}`;

    const oldNBV = Math.max(0, asset.totalAcquisitionCost - asset.accumulatedDepreciation);
    asset.totalAcquisitionCost += params.cost;
    const newNBV = oldNBV + params.cost;

    if (params.paymentSource === 'CREDIT') {
      asset.payableRemaining += params.cost;
    }

    if (asset.category === 'LAND') {
      asset.capitalizedCosts.landPrepFee += params.cost;
      asset.residualValue = asset.totalAcquisitionCost;
    } else if (asset.depreciationMethod === 'WORKING_HOURS' || asset.depreciationMethod === 'DEPLETION') {
      asset.totalEstimatedHoursOrUnits += Math.max(0, params.addedHoursOrUnits);
      asset.remainingHoursOrUnits += Math.max(0, params.addedHoursOrUnits);
      if (params.newResidualValue !== undefined && params.newResidualValue >= 0) {
        asset.residualValue = Math.min(params.newResidualValue, newNBV);
      }
    } else {
      const remBefore = Math.max(1, (asset.remainingLifeAtRevision || asset.usefulLifeYears || 1) - (asset.yearsElapsedSinceRevision || 0));
      const newRemainingLife = remBefore + Math.max(0, params.addedYears);
      asset.bookValueBaseForProspective = newNBV;
      asset.remainingLifeAtRevision = newRemainingLife;
      asset.yearsElapsedSinceRevision = 0;
      asset.usefulLifeYears = asset.yearsElapsed + newRemainingLife;
      if (params.newResidualValue !== undefined && params.newResidualValue >= 0) {
        asset.residualValue = Math.min(params.newResidualValue, newNBV);
      }
    }

    asset.lastActionDate = params.date;

    const detail =
      asset.category === 'LAND'
        ? `NB Lama ${formatRupiah(oldNBV)} + Kapitalisasi ${formatRupiah(params.cost)} = NB Baru ${formatRupiah(newNBV)} (Tetap Tidak Disusutkan)`
        : asset.depreciationMethod === 'WORKING_HOURS' || asset.depreciationMethod === 'DEPLETION'
        ? `NB Lama ${formatRupiah(oldNBV)} + Kapitalisasi ${formatRupiah(params.cost)} = NB Baru ${formatRupiah(newNBV)} | Tambah Kapasitas +${params.addedHoursOrUnits.toLocaleString('id-ID')} -> Sisa ${asset.remainingHoursOrUnits.toLocaleString('id-ID')}`
        : `NB Lama ${formatRupiah(oldNBV)} + Kapitalisasi ${formatRupiah(params.cost)} = NB Baru ${formatRupiah(newNBV)} | Sisa Umur Baru: ${asset.remainingLifeAtRevision} thn`;

    asset.history.unshift({
      id: 'AH-' + Date.now().toString().slice(-6),
      date: params.date,
      refNo,
      actionType: 'IMPROVEMENT',
      description: params.description.trim() || 'Perbaikan Kapitalisasi Aset',
      calculationDetail: detail,
      amount: params.cost,
    });

    const journalEntry: JournalEntry = {
      id: 'JE-IMP-' + Date.now().toString().slice(-6),
      date: params.date,
      refNo,
      memo: `Kapitalisasi Perbaikan ${asset.assetCode} (${asset.name}): ${params.description.trim()}`,
      lines: [
        { accountCode: accounts.assetCode, accountName: accounts.assetName, debit: params.cost, credit: 0 },
        { accountCode: funding.code, accountName: funding.name, debit: 0, credit: params.cost },
      ],
    };

    this.pushJournalEntry(journalEntry);
    this.save();

    return { asset, journalEntry };
  }

  public settleAssetPayable(params: {
    assetId: string;
    date: string;
    principalAmount: number;
    vendorLatePenalty: number;
    paymentSource: 'CASH' | 'BANK';
    memo?: string;
  }): { asset: FixedAssetRecord; journalEntry: JournalEntry } {
    this.assertPermission('MANAGE_ASSETS_AND_PAYROLL', 'Pelunasan Utang Aset Tetap');
    const asset = (this.data.fixedAssets || []).find((a) => a.id === params.assetId);
    if (!asset) throw new Error('Aset tidak ditemukan.');
    if (params.principalAmount <= 0 || params.principalAmount > asset.payableRemaining) {
      throw new Error(`Nominal pelunasan harus antara Rp 1 dan ${formatRupiah(asset.payableRemaining)}.`);
    }

    const penalty = Math.max(0, params.vendorLatePenalty || 0);
    const totalPaid = params.principalAmount + penalty;
    const funding = this.getFundingAccount(params.paymentSource);
    const refNo = `LNS-${params.date.slice(0, 4)}-${Date.now().toString().slice(-4)}`;

    asset.payableRemaining -= params.principalAmount;
    asset.lastActionDate = params.date;

    const lines: JournalEntry['lines'] = [
      { accountCode: '2-1003', accountName: 'Utang Pembelian Aset Tetap', debit: params.principalAmount, credit: 0 },
    ];
    if (penalty > 0) {
      lines.push({
        accountCode: '6-1007',
        accountName: 'Beban Denda Keterlambatan',
        debit: penalty,
        credit: 0,
      });
    }
    lines.push({
      accountCode: funding.code,
      accountName: funding.name,
      debit: 0,
      credit: totalPaid,
    });

    asset.history.unshift({
      id: 'AH-' + Date.now().toString().slice(-6),
      date: params.date,
      refNo,
      actionType: 'PAYABLE_SETTLEMENT',
      description: `Pelunasan Utang Pembelian Aset${penalty > 0 ? ' + Denda Keterlambatan dari Penjual' : ''}`,
      calculationDetail: `Pokok Utang ${formatRupiah(params.principalAmount)}${
        penalty > 0 ? ` + Denda Penjual (Beban Periode Berjalan, TIDAK dikapitalisasi) ${formatRupiah(penalty)}` : ''
      } = Total Bayar ${formatRupiah(totalPaid)}`,
      amount: totalPaid,
    });

    const journalEntry: JournalEntry = {
      id: 'JE-LNS-' + Date.now().toString().slice(-6),
      date: params.date,
      refNo,
      memo:
        params.memo?.trim() ||
        `Pelunasan Utang Aset ${asset.assetCode}${penalty > 0 ? ` + Denda Keterlambatan dari Penjual (${formatRupiah(penalty)})` : ''}`,
      lines,
    };

    this.pushJournalEntry(journalEntry);
    this.save();

    return { asset, journalEntry };
  }

  public disposeAsset(params: {
    assetId: string;
    date: string;
    disposalType: 'SALE' | 'RETIREMENT';
    proceeds: number;
    proceedsTarget?: 'CASH' | 'BANK' | 'RECEIVABLE';
    buyerLatePenalty?: number;
    penaltyPaymentSource?: 'CASH' | 'BANK';
    memo?: string;
  }): { asset: FixedAssetRecord; journalEntry: JournalEntry; gainOrLoss: number } {
    this.assertPermission('MANAGE_ASSETS_AND_PAYROLL', 'Penghentian / Penjualan Aset Tetap');
    const asset = (this.data.fixedAssets || []).find((a) => a.id === params.assetId);
    if (!asset) throw new Error('Aset tidak ditemukan.');
    if (asset.status === 'DISPOSED') throw new Error('Aset sudah dihentikan sebelumnya.');

    const proceeds = params.disposalType === 'RETIREMENT' ? 0 : Math.max(0, params.proceeds || 0);
    const buyerPenalty = Math.max(0, params.buyerLatePenalty || 0);
    const accounts = this.getAssetAccountsByCategory(asset.category);
    const refNo = `DSP-${params.date.slice(0, 4)}-${Date.now().toString().slice(-4)}`;

    const carryingAmount = Math.max(0, asset.totalAcquisitionCost - asset.accumulatedDepreciation);
    const gainOrLoss = proceeds - carryingAmount;

    const lines: JournalEntry['lines'] = [];

    if (proceeds > 0) {
      const target =
        params.proceedsTarget === 'CASH'
          ? { code: '1-1001', name: 'Kas Tunai Kasir & Workshop' }
          : params.proceedsTarget === 'RECEIVABLE'
          ? { code: '1-1003', name: 'Piutang Usaha Pelanggan' }
          : { code: '1-1002', name: 'Rekening Bank BCA Operasional' };
      lines.push({ accountCode: target.code, accountName: target.name, debit: proceeds, credit: 0 });
    }

    if (asset.accumulatedDepreciation > 0 && accounts.accumCode) {
      lines.push({
        accountCode: accounts.accumCode,
        accountName: accounts.accumName || 'Akumulasi Penyusutan',
        debit: asset.accumulatedDepreciation,
        credit: 0,
      });
    }

    if (gainOrLoss < 0) {
      lines.push({
        accountCode: '6-1008',
        accountName: 'Rugi Pelepasan & Penghentian Aset',
        debit: Math.abs(gainOrLoss),
        credit: 0,
      });
    }

    lines.push({
      accountCode: accounts.assetCode,
      accountName: accounts.assetName,
      debit: 0,
      credit: asset.totalAcquisitionCost,
    });

    if (gainOrLoss > 0) {
      lines.push({
        accountCode: '4-2001',
        accountName: 'Laba Pelepasan Aset Tetap',
        debit: 0,
        credit: gainOrLoss,
      });
    }

    if (buyerPenalty > 0) {
      const penFunding = this.getFundingAccount(params.penaltyPaymentSource || 'BANK');
      lines.push({
        accountCode: '6-1007',
        accountName: 'Beban Denda Keterlambatan',
        debit: buyerPenalty,
        credit: 0,
      });
      lines.push({
        accountCode: penFunding.code,
        accountName: penFunding.name,
        debit: 0,
        credit: buyerPenalty,
      });
    }

    asset.status = 'DISPOSED';
    asset.lastActionDate = params.date;
    asset.disposalInfo = {
      date: params.date,
      type: params.disposalType,
      proceeds,
      gainOrLoss,
      buyerPenaltyPaid: buyerPenalty,
      refNo,
    };

    const resultLabel =
      gainOrLoss > 0
        ? `Laba ${formatRupiah(gainOrLoss)}`
        : gainOrLoss < 0
        ? `Rugi ${formatRupiah(Math.abs(gainOrLoss))}`
        : 'Impas (Rp 0)';

    asset.history.unshift({
      id: 'AH-' + Date.now().toString().slice(-6),
      date: params.date,
      refNo,
      actionType: 'DISPOSAL',
      description:
        params.disposalType === 'SALE'
          ? `Pelepasan / Penjualan Aset${buyerPenalty > 0 ? ' + Denda Keterlambatan kpd Pembeli' : ''}`
          : 'Penghentian Permanen / Penghapusan Aset',
      calculationDetail: `Hasil ${formatRupiah(proceeds)} - Nilai Buku (${formatRupiah(asset.totalAcquisitionCost)} - ${formatRupiah(asset.accumulatedDepreciation)} = ${formatRupiah(carryingAmount)}) = ${resultLabel}${
        buyerPenalty > 0 ? ` | Denda kpd Pembeli: ${formatRupiah(buyerPenalty)}` : ''
      }`,
      amount: carryingAmount,
    });

    const journalEntry: JournalEntry = {
      id: 'JE-DSP-' + Date.now().toString().slice(-6),
      date: params.date,
      refNo,
      memo:
        params.memo?.trim() ||
        `Penghentian Aset ${asset.assetCode} (${asset.name}) — ${resultLabel}`,
      lines,
    };

    this.pushJournalEntry(journalEntry);
    this.save();

    return { asset, journalEntry, gainOrLoss };
  }

  public createPrepaidInsurancePolicy(params: {
    policyName: string;
    assetId?: string;
    startDate: string;
    totalYears?: number;
    totalPremium: number;
    paymentSource: 'CASH' | 'BANK';
  }): { policy: PrepaidInsurancePolicy; journalEntry: JournalEntry } {
    this.assertPermission('MANAGE_ASSETS_AND_PAYROLL', 'Buat Polis Asuransi Aset');
    if (params.totalPremium <= 0 || !params.policyName.trim()) {
      throw new Error('Nama polis dan total premi asuransi harus diisi dengan benar.');
    }
    const years = Math.max(1, params.totalYears ?? 3);
    const totalMonths = years * 12;
    const asset = params.assetId
      ? (this.data.fixedAssets || []).find((a) => a.id === params.assetId)
      : undefined;
    const funding = this.getFundingAccount(params.paymentSource);
    const refNo = `POLIS-${years}THN-${Date.now().toString().slice(-4)}`;

    const policy: PrepaidInsurancePolicy = {
      id: 'INS-' + Date.now().toString().slice(-6),
      refNo,
      policyName: params.policyName.trim(),
      assetId: asset?.id,
      assetName: asset?.name,
      startDate: params.startDate,
      totalYears: years,
      totalMonths,
      totalPremium: params.totalPremium,
      remainingAmount: params.totalPremium,
      monthsAmortized: 0,
      status: 'ACTIVE',
    };

    if (!this.data.prepaidInsurances) this.data.prepaidInsurances = [];
    this.data.prepaidInsurances.push(policy);

    const journalEntry: JournalEntry = {
      id: 'JE-INS-' + Date.now().toString().slice(-6),
      date: params.startDate,
      refNo,
      memo: `Pembayaran Asuransi ${years} Tahun Sekaligus (${params.policyName.trim()}) — Dicatat Dibayar Di Muka`,
      lines: [
        { accountCode: '1-1005', accountName: 'Asuransi Dibayar Di Muka (3 Tahun)', debit: params.totalPremium, credit: 0 },
        { accountCode: funding.code, accountName: funding.name, debit: 0, credit: params.totalPremium },
      ],
    };

    this.pushJournalEntry(journalEntry);
    this.save();

    return { policy, journalEntry };
  }

  public amortizePrepaidInsurance(params: {
    policyId: string;
    date: string;
    monthsToAmortize: number;
  }): { policy: PrepaidInsurancePolicy; journalEntry: JournalEntry; amount: number } {
    this.assertPermission('MANAGE_ASSETS_AND_PAYROLL', 'Amortisasi Asuransi Aset');
    const policy = (this.data.prepaidInsurances || []).find((p) => p.id === params.policyId);
    if (!policy) throw new Error('Polis asuransi tidak ditemukan.');
    if (policy.status !== 'ACTIVE' || policy.remainingAmount <= 0) {
      throw new Error('Polis asuransi sudah diamortisasi penuh.');
    }

    const remainingMonths = policy.totalMonths - policy.monthsAmortized;
    const months = Math.min(remainingMonths, Math.max(1, params.monthsToAmortize));
    const amount =
      months === remainingMonths
        ? policy.remainingAmount
        : Math.min(policy.remainingAmount, Math.round((policy.totalPremium / policy.totalMonths) * months));

    policy.monthsAmortized += months;
    policy.remainingAmount = Math.max(0, policy.remainingAmount - amount);
    if (policy.remainingAmount <= 0 || policy.monthsAmortized >= policy.totalMonths) {
      policy.status = 'COMPLETED';
    }

    const refNo = `AMR-INS-${Date.now().toString().slice(-4)}`;
    const journalEntry: JournalEntry = {
      id: 'JE-AINS-' + Date.now().toString().slice(-6),
      date: params.date,
      refNo,
      memo: `Amortisasi Beban Asuransi (${months}/${policy.totalMonths} bln) — ${policy.policyName}`,
      lines: [
        { accountCode: '6-1006', accountName: 'Beban Asuransi Aset', debit: amount, credit: 0 },
        { accountCode: '1-1005', accountName: 'Asuransi Dibayar Di Muka (3 Tahun)', debit: 0, credit: amount },
      ],
    };

    this.pushJournalEntry(journalEntry);
    this.save();

    return { policy, journalEntry, amount };
  }

  public recordAssetRelatedExpense(params: {
    expenseType:
      | 'NOTARY_CAPITALIZED'
      | 'PERMIT_CAPITALIZED'
      | 'PERMIT_OPERATIONAL'
      | 'INSURANCE_3_YEARS'
      | 'SHIPPING_CAPITALIZED'
      | 'PENALTY_TO_BUYER'
      | 'PENALTY_FROM_SELLER'
      | 'LAND_PREP_CAPITALIZED';
    assetId?: string;
    date: string;
    amount: number;
    paymentSource: 'CASH' | 'BANK';
    memo?: string;
  }): { journalEntry: JournalEntry; treatmentLabel: string } {
    this.assertPermission('MANAGE_ASSETS_AND_PAYROLL', 'Catat Beban Terkait Aset Tetap');
    if (params.amount <= 0) throw new Error('Nominal beban harus lebih dari 0.');
    const funding = this.getFundingAccount(params.paymentSource);
    const refNo = `BBN-AST-${Date.now().toString().slice(-4)}`;
    const asset = params.assetId
      ? (this.data.fixedAssets || []).find((a) => a.id === params.assetId)
      : undefined;

    let debitCode = '';
    let debitName = '';
    let treatmentLabel = '';

    if (
      params.expenseType === 'NOTARY_CAPITALIZED' ||
      params.expenseType === 'PERMIT_CAPITALIZED' ||
      params.expenseType === 'SHIPPING_CAPITALIZED' ||
      params.expenseType === 'LAND_PREP_CAPITALIZED'
    ) {
      if (!asset || asset.status === 'DISPOSED') {
        throw new Error('Pilih aset aktif tujuan kapitalisasi beban.');
      }
      if (params.expenseType === 'LAND_PREP_CAPITALIZED' && asset.category !== 'LAND') {
        throw new Error('Beban pengolahan tanah siap pakai hanya dapat dikapitalisasi ke aset kategori Tanah.');
      }

      const accounts = this.getAssetAccountsByCategory(asset.category);
      debitCode = accounts.assetCode;
      debitName = accounts.assetName;
      treatmentLabel = 'Dikapitalisasi ke Harga Perolehan Aset';

      const oldNBV = Math.max(0, asset.totalAcquisitionCost - asset.accumulatedDepreciation);
      asset.totalAcquisitionCost += params.amount;
      const newNBV = oldNBV + params.amount;
      if (asset.category === 'LAND') {
        asset.residualValue = asset.totalAcquisitionCost;
      } else {
        asset.bookValueBaseForProspective = newNBV;
        asset.remainingLifeAtRevision = Math.max(
          1,
          (asset.remainingLifeAtRevision || asset.usefulLifeYears || 1) - (asset.yearsElapsedSinceRevision || 0)
        );
        asset.yearsElapsedSinceRevision = 0;
      }

      if (params.expenseType === 'NOTARY_CAPITALIZED') asset.capitalizedCosts.notaryFee += params.amount;
      if (params.expenseType === 'PERMIT_CAPITALIZED') asset.capitalizedCosts.permitFee += params.amount;
      if (params.expenseType === 'SHIPPING_CAPITALIZED') asset.capitalizedCosts.shippingFee += params.amount;
      if (params.expenseType === 'LAND_PREP_CAPITALIZED') asset.capitalizedCosts.landPrepFee += params.amount;

      asset.history.unshift({
        id: 'AH-' + Date.now().toString().slice(-6),
        date: params.date,
        refNo,
        actionType: 'EXPENSE',
        description: params.memo?.trim() || `${treatmentLabel}: ${params.expenseType}`,
        calculationDetail: `NB ${formatRupiah(oldNBV)} + Kapitalisasi ${formatRupiah(params.amount)} = ${formatRupiah(newNBV)}`,
        amount: params.amount,
      });
    } else if (params.expenseType === 'INSURANCE_3_YEARS') {
      const res = this.createPrepaidInsurancePolicy({
        policyName: params.memo?.trim() || `Polis Asuransi 3 Tahun (${asset?.name || 'Aset Perusahaan'})`,
        assetId: asset?.id,
        startDate: params.date,
        totalYears: 3,
        totalPremium: params.amount,
        paymentSource: params.paymentSource,
      });
      return {
        journalEntry: res.journalEntry,
        treatmentLabel: 'Asuransi Dibayar Di Muka (3 Tahun / 36 Bulan)',
      };
    } else if (params.expenseType === 'PERMIT_OPERATIONAL') {
      debitCode = '6-1011';
      debitName = 'Beban Perijinan & Legal Operasional';
      treatmentLabel = 'Diakui sebagai Beban Periode Berjalan (Izin Rutin)';
    } else {
      debitCode = '6-1007';
      debitName = 'Beban Denda Keterlambatan';
      treatmentLabel =
        params.expenseType === 'PENALTY_TO_BUYER'
          ? 'Beban Periode Berjalan — Denda kepada Pembeli (Entitas sebagai Penjual)'
          : 'Beban Periode Berjalan — Denda dari Penjual (Entitas sebagai Pembeli, Tidak Dikapitalisasi)';
    }

    const journalEntry: JournalEntry = {
      id: 'JE-EXPA-' + Date.now().toString().slice(-6),
      date: params.date,
      refNo,
      memo: params.memo?.trim() || `${treatmentLabel}${asset ? ` (${asset.assetCode})` : ''}`,
      lines: [
        { accountCode: debitCode, accountName: debitName, debit: params.amount, credit: 0 },
        { accountCode: funding.code, accountName: funding.name, debit: 0, credit: params.amount },
      ],
    };

    this.pushJournalEntry(journalEntry);
    this.save();

    return { journalEntry, treatmentLabel };
  }

  // =====================================================================
  // PETTY CASH (KAS KECIL — IMPREST & FLUCTUATING) ENGINE
  // =====================================================================

  private getPettyCashState(): {
    config: PettyCashConfig;
    transactions: PettyCashTransaction[];
    pendingVouchers: PettyCashTransaction[];
    pendingTotal: number;
  } {
    if (!this.data.pettyCashConfig) {
      this.data.pettyCashConfig = getDefaultPettyCashConfig();
    }
    if (!this.data.pettyCashTransactions) {
      this.data.pettyCashTransactions = getDefaultPettyCashTransactions();
    }
    const config = this.data.pettyCashConfig;
    const transactions = this.data.pettyCashTransactions;
    const pendingVouchers = transactions.filter(
      (t) => t.type === 'EXPENSE' && t.status === 'PENDING_REPLENISHMENT'
    );
    const pendingTotal = pendingVouchers.reduce((s, v) => s + v.amount, 0);
    return { config, transactions, pendingVouchers, pendingTotal };
  }

  public previewEstablishOrAdjustPettyCash(params: {
    mode: 'ESTABLISH' | 'ADD_CEILING' | 'SWITCH_METHOD';
    method: PettyCashMethod;
    amount: number;
    fundingAccountCode: string;
    custodianName: string;
    date: string;
    notes?: string;
  }): JournalConfirmationPreview {
    const { config, pendingVouchers, pendingTotal } = this.getPettyCashState();
    const fundingName =
      this.data.chartOfAccounts.find((a) => a.code === params.fundingAccountCode)?.name ||
      (params.fundingAccountCode === '1-1001'
        ? 'Kas Tunai Kasir & Workshop'
        : 'Rekening Bank BCA Operasional');

    if (params.mode === 'SWITCH_METHOD') {
      if (config.method === 'IMPREST' && params.method === 'FLUCTUATING' && pendingTotal > 0) {
        throw new Error(
          `Masih ada ${pendingVouchers.length} voucher Imprest senilai ${formatRupiah(pendingTotal)} yang belum diisi kembali. Lakukan Pengisian Kembali terlebih dahulu sebelum berganti ke metode Fluktuatif.`
        );
      }
      return {
        title: `Ubah Metode Kas Kecil ke ${params.method === 'IMPREST' ? 'Dana Tetap (Imprest)' : 'Dana Fluktuatif (Fluctuating)'}`,
        subtitle: 'Pengaturan Kebijakan Akuntansi Kas Kecil',
        summaryRows: [
          { label: 'Metode Sebelumnya', value: config.method === 'IMPREST' ? 'Dana Tetap (Imprest)' : 'Dana Fluktuatif' },
          { label: 'Metode Baru', value: params.method === 'IMPREST' ? 'Dana Tetap (Imprest)' : 'Dana Fluktuatif', highlight: true },
          { label: 'Pemegang Kas Kecil', value: params.custodianName || config.custodianName },
          { label: 'Saldo Buku Saat Ini', value: formatRupiah(config.bookBalance) }
        ],
        formulaText:
          params.method === 'FLUCTUATING'
            ? 'Pada metode Fluktuatif, setiap pengeluaran kas kecil langsung mengkredit akun 1-1007 Kas Kecil.'
            : 'Pada metode Imprest, pengeluaran dicatat sebagai voucher dan dijurnal ke beban secara kolektif saat Pengisian Kembali.',
        journalLines: [],
        impactBefore: [
          { label: 'Saldo Buku (1-1007)', value: formatRupiah(config.bookBalance) },
          { label: 'Uang Fisik Brankas', value: formatRupiah(config.physicalCashBalance) }
        ],
        impactAfter: [
          { label: 'Saldo Buku (1-1007)', value: formatRupiah(config.bookBalance) },
          { label: 'Uang Fisik Brankas', value: formatRupiah(config.physicalCashBalance) }
        ]
      };
    }

    if (!params.amount || params.amount <= 0) {
      throw new Error('Nominal pembentukan atau penambahan dana kas kecil harus lebih dari Rp 0.');
    }

    const newBook = config.bookBalance + params.amount;
    const newPhys = config.physicalCashBalance + params.amount;
    const newCeiling =
      params.mode === 'ESTABLISH'
        ? Math.max(params.amount, config.ceilingAmount + params.amount)
        : config.ceilingAmount + params.amount;

    const lines: JournalLine[] = [
      { accountCode: '1-1007', accountName: 'Kas Kecil (Petty Cash)', debit: params.amount, credit: 0 },
      { accountCode: params.fundingAccountCode, accountName: fundingName, debit: 0, credit: params.amount }
    ];

    return {
      title:
        params.mode === 'ESTABLISH'
          ? 'Konfirmasi Pembentukan / Penambahan Plafon Kas Kecil'
          : 'Konfirmasi Penambahan Plafon Kas Kecil',
      subtitle: `Metode ${params.method === 'IMPREST' ? 'Dana Tetap (Imprest)' : 'Dana Fluktuatif'}`,
      summaryRows: [
        { label: 'Tanggal Transaksi', value: formatDate(params.date) },
        { label: 'Pemegang Kas Kecil', value: params.custodianName || config.custodianName },
        { label: 'Sumber Dana', value: `${params.fundingAccountCode} · ${fundingName}` },
        { label: 'Nominal Dana Masuk', value: formatRupiah(params.amount), highlight: true },
        { label: 'Plafon Kas Kecil Baru', value: formatRupiah(newCeiling) }
      ],
      formulaText: `Saldo Buku Baru = ${formatRupiah(config.bookBalance)} + ${formatRupiah(params.amount)} = ${formatRupiah(newBook)}`,
      journalLines: lines,
      impactBefore: [
        { label: 'Plafon Target', value: formatRupiah(config.ceilingAmount) },
        { label: 'Saldo Buku (1-1007)', value: formatRupiah(config.bookBalance) },
        { label: 'Fisik Kas Kecil', value: formatRupiah(config.physicalCashBalance) }
      ],
      impactAfter: [
        { label: 'Plafon Target', value: formatRupiah(newCeiling) },
        { label: 'Saldo Buku (1-1007)', value: formatRupiah(newBook) },
        { label: 'Fisik Kas Kecil', value: formatRupiah(newPhys) }
      ]
    };
  }

  public establishOrAdjustPettyCash(params: {
    mode: 'ESTABLISH' | 'ADD_CEILING' | 'SWITCH_METHOD';
    method: PettyCashMethod;
    amount: number;
    fundingAccountCode: string;
    custodianName: string;
    date: string;
    notes?: string;
  }): { journalEntry?: JournalEntry; transaction: PettyCashTransaction } {
    this.assertPermission('APPROVE_PETTY_CASH', 'Ubah Plafon atau Metode Kas Kecil');
    const preview = this.previewEstablishOrAdjustPettyCash(params);
    const { config } = this.getPettyCashState();
    const refNo = this.nextUid('KK');

    if (params.mode === 'SWITCH_METHOD') {
      config.method = params.method;
      if (params.custodianName.trim()) config.custodianName = params.custodianName.trim();
      const tx = this.stampActor<PettyCashTransaction>({
        id: this.nextUid('PC'),
        refNo,
        date: params.date,
        type: 'SWITCH_METHOD',
        methodAtTx: params.method,
        description: `Ubah metode Kas Kecil menjadi ${params.method === 'IMPREST' ? 'Dana Tetap (Imprest)' : 'Dana Fluktuatif'}`,
        amount: 0,
        status: 'POSTED'
      });
      this.data.pettyCashTransactions!.unshift(tx);
      this.save();
      return { transaction: tx };
    }

    const journalEntry = this.pushJournalEntry({
      id: this.nextUid('JE-KK'),
      date: params.date,
      refNo,
      memo:
        params.notes?.trim() ||
        `Pembentukan / Penambahan Plafon Kas Kecil (${params.method === 'IMPREST' ? 'Imprest' : 'Fluktuatif'})`,
      lines: preview.journalLines
    });

    config.isEstablished = true;
    config.method = params.method;
    config.ceilingAmount += params.amount;
    config.bookBalance += params.amount;
    config.physicalCashBalance += params.amount;
    if (params.custodianName.trim()) config.custodianName = params.custodianName.trim();
    config.fundingAccountCode = params.fundingAccountCode;

    const tx = this.stampActor<PettyCashTransaction>({
      id: this.nextUid('PC'),
      refNo,
      date: params.date,
      type: params.mode === 'ESTABLISH' ? 'ESTABLISH' : 'ADJUST_CEILING',
      methodAtTx: params.method,
      description: journalEntry.memo,
      amount: params.amount,
      status: 'POSTED',
      journalEntryId: journalEntry.id
    });

    this.data.pettyCashTransactions!.unshift(tx);
    this.save();
    return { journalEntry, transaction: tx };
  }

  public previewPettyCashExpense(params: {
    date: string;
    expenseAccountCode: string;
    expenseLabel: string;
    receiptRef: string;
    description: string;
    amount: number;
  }): JournalConfirmationPreview {
    const { config, pendingVouchers, pendingTotal } = this.getPettyCashState();
    if (!params.amount || params.amount <= 0) {
      throw new Error('Nominal pengeluaran kas kecil harus lebih dari Rp 0.');
    }
    if (params.amount > config.physicalCashBalance) {
      throw new Error(
        `Saldo fisik Kas Kecil tidak mencukupi! Tersedia ${formatRupiah(config.physicalCashBalance)}, diminta ${formatRupiah(params.amount)}. Lakukan Pengisian Kembali terlebih dahulu.`
      );
    }

    const account = this.data.chartOfAccounts.find((a) => a.code === params.expenseAccountCode);
    const accName = account?.name || 'Beban Operasional';
    const isImprest = config.method === 'IMPREST';

    const journalLines: JournalLine[] = isImprest
      ? []
      : [
          { accountCode: params.expenseAccountCode, accountName: accName, debit: params.amount, credit: 0 },
          { accountCode: '1-1007', accountName: 'Kas Kecil (Petty Cash)', debit: 0, credit: params.amount }
        ];

    return {
      title: isImprest
        ? 'Konfirmasi Catat Bukti Pengeluaran Kas Kecil (Imprest)'
        : 'Konfirmasi Pengeluaran Kas Kecil (Fluktuatif)',
      subtitle: isImprest
        ? 'Disimpan sebagai Voucher Tertunda — Dijurnal otomatis saat Pengisian Kembali'
        : 'Dijurnal langsung ke Beban & mengurangi Saldo Buku Kas Kecil',
      summaryRows: [
        { label: 'Tanggal Pengeluaran', value: formatDate(params.date) },
        { label: 'Jenis Pengeluaran', value: params.expenseLabel },
        { label: 'No. Nota / Bukti', value: params.receiptRef || '-' },
        { label: 'Akun Beban Tujuan', value: `${params.expenseAccountCode} · ${accName}` },
        { label: 'Nominal Pengeluaran', value: formatRupiah(params.amount), highlight: true }
      ],
      formulaText: isImprest
        ? `Metode Imprest: Fisik Kas = ${formatRupiah(config.physicalCashBalance)} - ${formatRupiah(params.amount)} = ${formatRupiah(config.physicalCashBalance - params.amount)} (Saldo Buku tetap ${formatRupiah(config.bookBalance)})`
        : `Metode Fluktuatif: Saldo Buku & Fisik = ${formatRupiah(config.bookBalance)} - ${formatRupiah(params.amount)} = ${formatRupiah(config.bookBalance - params.amount)}`,
      journalLines,
      impactBefore: [
        { label: 'Saldo Buku (1-1007)', value: formatRupiah(config.bookBalance) },
        { label: 'Fisik Kas Kecil', value: formatRupiah(config.physicalCashBalance) },
        { label: 'Voucher Tertunda', value: `${pendingVouchers.length} (${formatRupiah(pendingTotal)})` }
      ],
      impactAfter: [
        { label: 'Saldo Buku (1-1007)', value: formatRupiah(isImprest ? config.bookBalance : config.bookBalance - params.amount) },
        { label: 'Fisik Kas Kecil', value: formatRupiah(config.physicalCashBalance - params.amount) },
        {
          label: 'Voucher Tertunda',
          value: isImprest
            ? `${pendingVouchers.length + 1} (${formatRupiah(pendingTotal + params.amount)})`
            : `${pendingVouchers.length} (${formatRupiah(pendingTotal)})`
        }
      ]
    };
  }

  public recordPettyCashExpense(params: {
    date: string;
    expenseAccountCode: string;
    expenseLabel: string;
    receiptRef: string;
    description: string;
    amount: number;
  }): { transaction: PettyCashTransaction; journalEntry?: JournalEntry } {
    const preview = this.previewPettyCashExpense(params);
    const { config } = this.getPettyCashState();
    const account = this.data.chartOfAccounts.find((a) => a.code === params.expenseAccountCode);
    const refNo = this.nextUid('VCH-KK');
    const isImprest = config.method === 'IMPREST';

    let journalEntry: JournalEntry | undefined;
    if (!isImprest) {
      journalEntry = this.pushJournalEntry({
        id: this.nextUid('JE-KK'),
        date: params.date,
        refNo,
        memo: `Pengeluaran Kas Kecil (Fluktuatif): ${params.description} [${params.receiptRef || refNo}]`,
        lines: preview.journalLines
      });
      config.bookBalance -= params.amount;
    }

    config.physicalCashBalance -= params.amount;

    const tx = this.stampActor<PettyCashTransaction>({
      id: this.nextUid('PC'),
      refNo,
      date: params.date,
      type: 'EXPENSE',
      methodAtTx: config.method,
      categoryAccountCode: params.expenseAccountCode,
      categoryAccountName: account?.name || 'Beban Operasional',
      expenseLabel: params.expenseLabel,
      receiptRef: params.receiptRef.trim() || refNo,
      description: params.description.trim() || params.expenseLabel,
      amount: params.amount,
      status: isImprest ? 'PENDING_REPLENISHMENT' : 'POSTED',
      journalEntryId: journalEntry?.id
    });

    this.data.pettyCashTransactions!.unshift(tx);
    this.save();
    return { transaction: tx, journalEntry };
  }

  public previewReplenishPettyCash(params: {
    date: string;
    fundingAccountCode: string;
    actualPhysicalCount?: number;
    customTopUpAmount?: number;
    notes?: string;
  }): JournalConfirmationPreview {
    const { config, pendingVouchers, pendingTotal } = this.getPettyCashState();
    const fundingName =
      this.data.chartOfAccounts.find((a) => a.code === params.fundingAccountCode)?.name ||
      (params.fundingAccountCode === '1-1001'
        ? 'Kas Tunai Kasir & Workshop'
        : 'Rekening Bank BCA Operasional');

    if (config.method === 'IMPREST') {
      if (pendingVouchers.length === 0) {
        throw new Error('Tidak ada voucher pengeluaran tertunda untuk diisi kembali pada metode Imprest.');
      }

      const expectedPhysical = config.physicalCashBalance;
      const actualPhysical =
        params.actualPhysicalCount !== undefined && !isNaN(params.actualPhysicalCount)
          ? Math.max(0, params.actualPhysicalCount)
          : expectedPhysical;
      // Positive discrepancy means cash shortage (fisik < catatan)
      const cashShortage = expectedPhysical - actualPhysical;
      const cashNeededToRestoreCeiling = Math.max(0, config.ceilingAmount - actualPhysical);

      // Group pending vouchers by expense account
      const grouped: Record<string, { name: string; total: number }> = {};
      for (const v of pendingVouchers) {
        const code = v.categoryAccountCode || '6-1004';
        const name = v.categoryAccountName || 'Beban Operasional';
        if (!grouped[code]) grouped[code] = { name, total: 0 };
        grouped[code].total += v.amount;
      }

      const lines: JournalLine[] = [];
      for (const code of Object.keys(grouped)) {
        lines.push({
          accountCode: code,
          accountName: grouped[code].name,
          debit: grouped[code].total,
          credit: 0
        });
      }

      if (cashShortage > 0) {
        lines.push({
          accountCode: '6-1013',
          accountName: 'Beban Selisih Kas Kecil (Cash Short/Over)',
          debit: cashShortage,
          credit: 0
        });
      } else if (cashShortage < 0) {
        lines.push({
          accountCode: '6-1013',
          accountName: 'Beban Selisih Kas Kecil (Cash Short/Over)',
          debit: 0,
          credit: Math.abs(cashShortage)
        });
      }

      lines.push({
        accountCode: params.fundingAccountCode,
        accountName: fundingName,
        debit: 0,
        credit: cashNeededToRestoreCeiling
      });

      return {
        title: 'Konfirmasi Pengisian Kembali Kas Kecil (Imprest Replenishment)',
        subtitle: `Rekap ${pendingVouchers.length} voucher pengeluaran ke Buku Besar`,
        summaryRows: [
          { label: 'Tanggal Pengisian', value: formatDate(params.date) },
          { label: 'Total Rekap Voucher', value: `${pendingVouchers.length} bukti (${formatRupiah(pendingTotal)})` },
          { label: 'Fisik Kas Seharusnya', value: formatRupiah(expectedPhysical) },
          { label: 'Hitungan Fisik Aktual', value: formatRupiah(actualPhysical) },
          {
            label: 'Selisih Kas Kecil',
            value:
              cashShortage === 0
                ? 'Rp 0 (Sesuai)'
                : cashShortage > 0
                ? `Kurang ${formatRupiah(cashShortage)}`
                : `Lebih ${formatRupiah(Math.abs(cashShortage))}`
          },
          { label: 'Total Kas Ditarik (Replenish)', value: formatRupiah(cashNeededToRestoreCeiling), highlight: true }
        ],
        formulaText: `Pengisian Kembali = Plafon (${formatRupiah(config.ceilingAmount)}) - Fisik Aktual (${formatRupiah(actualPhysical)}) = ${formatRupiah(cashNeededToRestoreCeiling)}`,
        journalLines: lines,
        impactBefore: [
          { label: 'Saldo Buku (1-1007)', value: formatRupiah(config.bookBalance) },
          { label: 'Fisik Kas Kecil', value: formatRupiah(config.physicalCashBalance) },
          { label: 'Voucher Tertunda', value: `${pendingVouchers.length} (${formatRupiah(pendingTotal)})` }
        ],
        impactAfter: [
          { label: 'Saldo Buku (1-1007)', value: formatRupiah(config.ceilingAmount) },
          { label: 'Fisik Kas Kecil', value: formatRupiah(config.ceilingAmount) },
          { label: 'Voucher Tertunda', value: '0 (Rp 0)' }
        ]
      };
    }

    // FLUCTUATING replenishment
    const suggestedTopUp = Math.max(0, config.ceilingAmount - config.bookBalance);
    const topUpAmount =
      params.customTopUpAmount !== undefined && params.customTopUpAmount > 0
        ? params.customTopUpAmount
        : suggestedTopUp;

    if (!topUpAmount || topUpAmount <= 0) {
      throw new Error('Masukkan nominal pengisian kembali kas kecil (> Rp 0).');
    }

    const newBal = config.bookBalance + topUpAmount;
    return {
      title: 'Konfirmasi Pengisian Kembali Kas Kecil (Metode Fluktuatif)',
      subtitle: 'Penambahan saldo buku akun 1-1007 Kas Kecil',
      summaryRows: [
        { label: 'Tanggal Pengisian', value: formatDate(params.date) },
        { label: 'Sumber Dana', value: `${params.fundingAccountCode} · ${fundingName}` },
        { label: 'Nominal Top-Up Kas Kecil', value: formatRupiah(topUpAmount), highlight: true }
      ],
      formulaText: `Saldo Baru (1-1007) = ${formatRupiah(config.bookBalance)} + ${formatRupiah(topUpAmount)} = ${formatRupiah(newBal)}`,
      journalLines: [
        { accountCode: '1-1007', accountName: 'Kas Kecil (Petty Cash)', debit: topUpAmount, credit: 0 },
        { accountCode: params.fundingAccountCode, accountName: fundingName, debit: 0, credit: topUpAmount }
      ],
      impactBefore: [
        { label: 'Saldo Buku (1-1007)', value: formatRupiah(config.bookBalance) },
        { label: 'Fisik Kas Kecil', value: formatRupiah(config.physicalCashBalance) }
      ],
      impactAfter: [
        { label: 'Saldo Buku (1-1007)', value: formatRupiah(newBal) },
        { label: 'Fisik Kas Kecil', value: formatRupiah(newBal) }
      ]
    };
  }

  public replenishPettyCash(params: {
    date: string;
    fundingAccountCode: string;
    actualPhysicalCount?: number;
    customTopUpAmount?: number;
    notes?: string;
  }): { journalEntry: JournalEntry; transaction: PettyCashTransaction } {
    this.assertPermission('APPROVE_PETTY_CASH', 'Pengisian Kembali Dana Kas Kecil');
    const preview = this.previewReplenishPettyCash(params);
    const { config, pendingVouchers } = this.getPettyCashState();
    const refNo = this.nextUid('RPL-KK');

    const totalCredit = preview.journalLines.reduce(
      (sum, l) => (l.accountCode === params.fundingAccountCode ? sum + l.credit : sum),
      0
    );

    const journalEntry = this.pushJournalEntry({
      id: this.nextUid('JE-KK'),
      date: params.date,
      refNo,
      memo:
        params.notes?.trim() ||
        (config.method === 'IMPREST'
          ? `Pengisian Kembali Kas Kecil Imprest (${pendingVouchers.length} voucher pengeluaran)`
          : `Pengisian Kembali Kas Kecil Fluktuatif`),
      lines: preview.journalLines
    });

    let discrepancy = 0;
    if (config.method === 'IMPREST') {
      const actualPhysical =
        params.actualPhysicalCount !== undefined && !isNaN(params.actualPhysicalCount)
          ? Math.max(0, params.actualPhysicalCount)
          : config.physicalCashBalance;
      discrepancy = config.physicalCashBalance - actualPhysical;

      for (const v of pendingVouchers) {
        v.status = 'REPLENISHED';
        v.replenishedByRef = refNo;
        v.journalEntryId = journalEntry.id;
      }
      config.physicalCashBalance = config.ceilingAmount;
      config.bookBalance = config.ceilingAmount;
    } else {
      config.bookBalance += totalCredit;
      config.physicalCashBalance = config.bookBalance;
    }

    const tx = this.stampActor<PettyCashTransaction>({
      id: this.nextUid('PC'),
      refNo,
      date: params.date,
      type: 'REPLENISH',
      methodAtTx: config.method,
      description: journalEntry.memo,
      amount: totalCredit,
      cashDiscrepancy: discrepancy,
      status: 'POSTED',
      journalEntryId: journalEntry.id
    });

    this.data.pettyCashTransactions!.unshift(tx);
    this.save();
    return { journalEntry, transaction: tx };
  }

  public getPettyCashFundingRequests(): PettyCashFundingRequest[] {
    if (!this.data.pettyCashFundingRequests) {
      this.data.pettyCashFundingRequests = [];
    }
    return [...this.data.pettyCashFundingRequests];
  }

  public submitPettyCashFundingRequest(params: {
    requestType: PettyCashFundingRequestType;
    date: string;
    fundingAccountCode: string;
    amount?: number;
    actualPhysicalCount?: number;
    customTopUpAmount?: number;
    custodianName?: string;
    notes?: string;
  }): PettyCashFundingRequest {
    const active = this.getCurrentUser();
    if (!active) {
      throw new Error('Sesi login tidak aktif. Silakan login terlebih dahulu.');
    }
    const { config } = this.getPettyCashState();
    const existingRequests = this.getPettyCashFundingRequests();

    if (
      params.requestType === 'REPLENISH' &&
      config.method === 'IMPREST' &&
      existingRequests.some(
        (r) =>
          r.status === 'PENDING_APPROVAL' &&
          r.requestType === 'REPLENISH' &&
          r.methodAtRequest === 'IMPREST'
      )
    ) {
      throw new Error(
        'Masih ada pengajuan Pengisian Kembali Imprest yang berstatus Menunggu Persetujuan. Tunggu proses Pemilik/Bendahara atau batalkan pengajuan sebelumnya.'
      );
    }

    let computedAmount = 0;
    if (params.requestType === 'REPLENISH') {
      const preview = this.previewReplenishPettyCash({
        date: params.date,
        fundingAccountCode: params.fundingAccountCode,
        actualPhysicalCount: params.actualPhysicalCount,
        customTopUpAmount: params.customTopUpAmount,
        notes: params.notes,
      });
      computedAmount = preview.journalLines.reduce(
        (sum, l) => (l.accountCode === params.fundingAccountCode ? sum + l.credit : sum),
        0
      );
    } else {
      const amt = Number(params.amount) || 0;
      this.previewEstablishOrAdjustPettyCash({
        mode: params.requestType === 'ESTABLISH' ? 'ESTABLISH' : 'ADD_CEILING',
        method: config.method,
        amount: amt,
        fundingAccountCode: params.fundingAccountCode,
        custodianName: params.custodianName || config.custodianName,
        date: params.date,
        notes: params.notes,
      });
      computedAmount = amt;
    }

    const fundingAccount = this.data.chartOfAccounts.find(
      (a) => a.code === params.fundingAccountCode
    );
    const req: PettyCashFundingRequest = {
      id: this.nextUid('PCR'),
      refNo: this.nextUid('REQ-KK'),
      requestType: params.requestType,
      methodAtRequest: config.method,
      date: params.date,
      fundingAccountCode: params.fundingAccountCode,
      fundingAccountName:
        fundingAccount?.name ||
        (params.fundingAccountCode === '1-1001'
          ? 'Kas Tunai Kasir & Workshop'
          : 'Rekening Bank BCA Operasional'),
      amount: computedAmount,
      actualPhysicalCount: params.actualPhysicalCount,
      customTopUpAmount: params.customTopUpAmount,
      custodianName: params.custodianName?.trim() || config.custodianName,
      notes: params.notes?.trim() || '',
      status: 'PENDING_APPROVAL',
      requestedByUserId: active.id,
      requestedByName: active.name,
      requestedByRole: active.role,
      requestedAtIso: new Date().toISOString(),
    };

    if (!this.data.pettyCashFundingRequests) {
      this.data.pettyCashFundingRequests = [];
    }
    this.data.pettyCashFundingRequests.unshift(req);
    this.save();
    return { ...req };
  }

  public previewApprovePettyCashFundingRequest(requestId: string): JournalConfirmationPreview {
    this.assertPermission('APPROVE_PETTY_CASH', 'Meninjau Pengajuan Pengisian Kas Kecil');
    const req = this.getPettyCashFundingRequests().find((r) => r.id === requestId);
    if (!req) {
      throw new Error('Pengajuan kas kecil tidak ditemukan.');
    }
    if (req.status !== 'PENDING_APPROVAL') {
      throw new Error(`Pengajuan ${req.refNo} sudah berstatus ${req.status}.`);
    }

    const { config } = this.getPettyCashState();
    const basePreview =
      req.requestType === 'REPLENISH'
        ? this.previewReplenishPettyCash({
            date: req.date,
            fundingAccountCode: req.fundingAccountCode,
            actualPhysicalCount: req.actualPhysicalCount,
            customTopUpAmount: req.customTopUpAmount,
            notes: req.notes,
          })
        : this.previewEstablishOrAdjustPettyCash({
            mode: req.requestType === 'ESTABLISH' ? 'ESTABLISH' : 'ADD_CEILING',
            method: config.method,
            amount: req.amount,
            fundingAccountCode: req.fundingAccountCode,
            custodianName: req.custodianName || config.custodianName,
            date: req.date,
            notes: req.notes,
          });

    const activeApprover = this.getCurrentUser();
    return {
      ...basePreview,
      title: `Persetujuan ${req.refNo}: ${basePreview.title.replace(/^Konfirmasi /, '')}`,
      subtitle: `Diajukan oleh ${req.requestedByName} (${formatUserRoleLabel(req.requestedByRole)})`,
      summaryRows: [
        { label: 'No. Pengajuan', value: req.refNo },
        {
          label: 'Pengaju',
          value: `${req.requestedByName} (${formatUserRoleLabel(req.requestedByRole)})`,
        },
        ...basePreview.summaryRows,
      ],
      createdByName: activeApprover?.name,
      createdByRole: activeApprover?.role,
    };
  }

  public approvePettyCashFundingRequest(requestId: string): {
    request: PettyCashFundingRequest;
    transaction: PettyCashTransaction;
    journalEntry: JournalEntry;
  } {
    this.assertPermission('APPROVE_PETTY_CASH', 'Menyetujui Pengisian Kas Kecil');
    const activeApprover = this.getCurrentUser();
    if (!activeApprover) {
      throw new Error('Sesi login tidak aktif.');
    }

    const requests = this.data.pettyCashFundingRequests || [];
    const req = requests.find((r) => r.id === requestId);
    if (!req) {
      throw new Error('Pengajuan kas kecil tidak ditemukan.');
    }
    if (req.status !== 'PENDING_APPROVAL') {
      throw new Error(`Pengajuan ${req.refNo} tidak dapat disetujui karena berstatus ${req.status}.`);
    }

    const { config } = this.getPettyCashState();
    const approverRoleLabel = formatUserRoleLabel(activeApprover.role);
    const requesterRoleLabel = formatUserRoleLabel(req.requestedByRole);

    let result: { journalEntry?: JournalEntry; transaction: PettyCashTransaction };
    if (req.requestType === 'REPLENISH') {
      result = this.replenishPettyCash({
        date: req.date,
        fundingAccountCode: req.fundingAccountCode,
        actualPhysicalCount: req.actualPhysicalCount,
        customTopUpAmount: req.customTopUpAmount,
        notes: req.notes || `Pengisian Kembali Kas Kecil (${req.refNo})`,
      });
    } else {
      result = this.establishOrAdjustPettyCash({
        mode: req.requestType === 'ESTABLISH' ? 'ESTABLISH' : 'ADD_CEILING',
        method: config.method,
        amount: req.amount,
        fundingAccountCode: req.fundingAccountCode,
        custodianName: req.custodianName || config.custodianName,
        date: req.date,
        notes: req.notes || `Penambahan Plafon Kas Kecil (${req.refNo})`,
      });
    }

    const postedJE = result.journalEntry!;
    const postedTx = result.transaction;
    const auditSuffix = ` [Pengaju: ${req.requestedByName} (${requesterRoleLabel}) · Disetujui: ${activeApprover.name} (${approverRoleLabel})]`;

    postedJE.memo = `${postedJE.memo}${auditSuffix}`;
    postedJE.eventTitle = `${postedJE.eventTitle || postedJE.memo}`;
    postedTx.description = `${postedTx.description}${auditSuffix}`;
    postedTx.requestedByUserId = req.requestedByUserId;
    postedTx.requestedByName = req.requestedByName;
    postedTx.requestedByRole = req.requestedByRole;
    postedTx.approvedByUserId = activeApprover.id;
    postedTx.approvedByName = activeApprover.name;
    postedTx.approvedByRole = activeApprover.role;
    postedTx.approvedAtIso = new Date().toISOString();
    postedTx.fundingRequestId = req.id;

    req.status = 'APPROVED';
    req.reviewedByUserId = activeApprover.id;
    req.reviewedByName = activeApprover.name;
    req.reviewedByRole = activeApprover.role;
    req.reviewedAtIso = postedTx.approvedAtIso;
    req.postedTransactionId = postedTx.id;
    req.postedJournalEntryId = postedJE.id;

    this.save();
    return {
      request: { ...req },
      transaction: postedTx,
      journalEntry: postedJE,
    };
  }

  public rejectPettyCashFundingRequest(requestId: string, reason: string): PettyCashFundingRequest {
    this.assertPermission('APPROVE_PETTY_CASH', 'Menolak Pengajuan Pengisian Kas Kecil');
    const activeApprover = this.getCurrentUser();
    if (!activeApprover) {
      throw new Error('Sesi login tidak aktif.');
    }
    const requests = this.data.pettyCashFundingRequests || [];
    const req = requests.find((r) => r.id === requestId);
    if (!req) {
      throw new Error('Pengajuan kas kecil tidak ditemukan.');
    }
    if (req.status !== 'PENDING_APPROVAL') {
      throw new Error(`Pengajuan ${req.refNo} tidak dapat ditolak karena berstatus ${req.status}.`);
    }

    req.status = 'REJECTED';
    req.reviewedByUserId = activeApprover.id;
    req.reviewedByName = activeApprover.name;
    req.reviewedByRole = activeApprover.role;
    req.reviewedAtIso = new Date().toISOString();
    req.rejectionReason = reason.trim() || 'Ditolak oleh Pemilik/Bendahara tanpa keterangan tambahan.';

    this.save();
    return { ...req };
  }

  public cancelPettyCashFundingRequest(requestId: string): PettyCashFundingRequest {
    const active = this.getCurrentUser();
    if (!active) {
      throw new Error('Sesi login tidak aktif.');
    }
    const requests = this.data.pettyCashFundingRequests || [];
    const req = requests.find((r) => r.id === requestId);
    if (!req) {
      throw new Error('Pengajuan kas kecil tidak ditemukan.');
    }
    if (req.status !== 'PENDING_APPROVAL') {
      throw new Error('Hanya pengajuan yang masih Menunggu Persetujuan yang dapat dibatalkan.');
    }
    if (
      active.role === 'STAFF' &&
      req.requestedByUserId !== active.id
    ) {
      throw new Error('Anda hanya dapat membatalkan pengajuan milik Anda sendiri.');
    }

    req.status = 'CANCELLED';
    req.reviewedByUserId = active.id;
    req.reviewedByName = active.name;
    req.reviewedByRole = active.role;
    req.reviewedAtIso = new Date().toISOString();

    this.save();
    return { ...req };
  }

  // =====================================================================
  // ACCOUNTS RECEIVABLE (PIUTANG DAGANG) ENGINE
  // =====================================================================

  public addDaysIso(dateIso: string, days: number): string {
    const d = new Date(dateIso + 'T00:00:00Z');
    if (isNaN(d.getTime())) return dateIso;
    d.setUTCDate(d.getUTCDate() + days);
    return d.toISOString().split('T')[0];
  }

  public getReceivableRemaining(inv: ReceivableInvoice): number {
    if (inv.status === 'WRITTEN_OFF' || inv.status === 'PAID' || inv.status === 'RECOVERED') {
      return 0;
    }
    return Math.max(0, inv.originalAmount - inv.paidAmount - inv.discountTakenAmount - inv.writtenOffAmount);
  }

  public getCurrentAllowanceBalance(): number {
    const balances = this.getAccountBalances();
    const acc = balances['1-1008'];
    if (!acc) return 0;
    // 1-1008 is stored as normal DEBIT contra-asset, so credit balance yields negative value
    return Math.max(0, acc.credit - acc.debit);
  }

  public previewCreditSale(params: {
    customerId?: string;
    newCustomerName?: string;
    newCustomerPhone?: string;
    date: string;
    description: string;
    revenueAccountCode: string;
    amount: number;
    tradeDiscountMode?: 'NONE' | DiscountInputMode;
    tradeDiscountValue?: number;
    tradeDiscountNote?: string;
    hasDiscountClause: boolean;
    discountPercent: number;
    discountDays: number;
    netDays: number;
  }): JournalConfirmationPreview {
    if (!params.amount || params.amount <= 0) {
      throw new Error('Nominal penjualan kredit harus lebih dari Rp 0.');
    }
    if (!params.netDays || params.netDays < 1) {
      throw new Error('Jatuh tempo kredit (n/hari) minimal 1 hari.');
    }
    if (params.hasDiscountClause) {
      if (params.discountPercent <= 0 || params.discountPercent >= 50) {
        throw new Error('Persentase diskon termin harus antara 0,1% hingga < 50%.');
      }
      if (params.discountDays < 1 || params.discountDays >= params.netDays) {
        throw new Error('Periode hari diskon harus minimal 1 hari dan lebih singkat dari jatuh tempo (n/hari).');
      }
    }

    const grossAmount = Math.round(params.amount);
    const tradeDiscountAmount = this.computeDiscountRupiah(
      grossAmount,
      params.tradeDiscountMode,
      params.tradeDiscountValue
    );
    if (tradeDiscountAmount < 0 || tradeDiscountAmount >= grossAmount) {
      throw new Error('Diskon langsung faktur harus lebih kecil dari nilai penjualan bruto.');
    }
    const netAmount = grossAmount - tradeDiscountAmount;

    const cust = this.data.customers.find((c) => c.id === params.customerId);
    const customerName = params.newCustomerName?.trim() || cust?.name || 'Pelanggan Umum';
    const revName =
      this.data.chartOfAccounts.find((a) => a.code === params.revenueAccountCode)?.name ||
      (params.revenueAccountCode === '4-1001'
        ? 'Pendapatan Penjualan Sepatu & Aksesori'
        : 'Pendapatan Jasa Cuci & Perawatan Sepatu');
    const dueDate = this.addDaysIso(params.date, params.netDays);
    const termsLabel = params.hasDiscountClause
      ? `${params.discountPercent}/${params.discountDays}, n/${params.netDays}`
      : `n/${params.netDays} (Tanpa Diskon)`;
    const potentialDiscount = params.hasDiscountClause
      ? Math.round(netAmount * (params.discountPercent / 100))
      : 0;

    const journalLines: JournalLine[] = [
      { accountCode: '1-1003', accountName: 'Piutang Usaha Pelanggan', debit: netAmount, credit: 0 },
    ];
    if (tradeDiscountAmount > 0) {
      journalLines.push({
        accountCode: '4-1003',
        accountName: 'Diskon & Potongan Penjualan',
        debit: tradeDiscountAmount,
        credit: 0,
      });
    }
    journalLines.push({
      accountCode: params.revenueAccountCode,
      accountName: revName,
      debit: 0,
      credit: grossAmount,
    });

    return {
      title: params.hasDiscountClause
        ? 'Konfirmasi Penjualan Kredit dengan Klausul Diskon'
        : 'Konfirmasi Penjualan Kredit Tanpa Klausul Diskon',
      subtitle: `${customerName} · Termin ${termsLabel}`,
      summaryRows: [
        { label: 'Pelanggan', value: customerName },
        { label: 'Tanggal Faktur', value: formatDate(params.date) },
        { label: 'Jatuh Tempo', value: formatDate(dueDate) },
        { label: 'Syarat Pembayaran', value: termsLabel },
        { label: 'Nilai Penjualan Bruto', value: formatRupiah(grossAmount) },
        ...(tradeDiscountAmount > 0
          ? [
              {
                label: 'Potongan Langsung Faktur (4-1003)',
                value: `- ${formatRupiah(tradeDiscountAmount)}`,
              },
            ]
          : []),
        ...(params.hasDiscountClause
          ? [
              {
                label: 'Batas Masa Diskon Termin',
                value: `${formatDate(this.addDaysIso(params.date, params.discountDays))} (Potongan maks. ${formatRupiah(potentialDiscount)})`
              }
            ]
          : []),
        { label: 'Nilai Piutang Bersih (1-1003)', value: formatRupiah(netAmount), highlight: true }
      ],
      formulaText: params.hasDiscountClause
        ? `Piutang Bersih = ${formatRupiah(netAmount)}. Jika dilunasi <= ${params.discountDays} hari: Diskon Termin ${params.discountPercent}% = ${formatRupiah(potentialDiscount)} (Kas diterima ${formatRupiah(netAmount - potentialDiscount)}).`
        : `Penjualan kredit reguler: Tagihan bersih ${formatRupiah(netAmount)} jatuh tempo ${formatDate(dueDate)}.`,
      journalLines
    };
  }

  public recordCreditSale(params: {
    customerId?: string;
    newCustomerName?: string;
    newCustomerPhone?: string;
    date: string;
    description: string;
    revenueAccountCode: string;
    amount: number;
    tradeDiscountMode?: 'NONE' | DiscountInputMode;
    tradeDiscountValue?: number;
    tradeDiscountNote?: string;
    hasDiscountClause: boolean;
    discountPercent: number;
    discountDays: number;
    netDays: number;
  }): { receivable: ReceivableInvoice; journalEntry: JournalEntry } {
    const preview = this.previewCreditSale(params);
    const grossAmount = Math.round(params.amount);
    const tradeDiscountAmount = this.computeDiscountRupiah(
      grossAmount,
      params.tradeDiscountMode,
      params.tradeDiscountValue
    );
    const netAmount = grossAmount - tradeDiscountAmount;

    let customerId = params.customerId || 'C01';
    let customerName = this.data.customers.find((c) => c.id === customerId)?.name || 'Pelanggan Umum';

    if (params.newCustomerName?.trim()) {
      const newCust: Customer = {
        id: 'C-' + Date.now().toString().slice(-4),
        name: params.newCustomerName.trim(),
        phone: params.newCustomerPhone?.trim() || '-',
        type: 'RETAIL'
      };
      this.data.customers.push(newCust);
      customerId = newCust.id;
      customerName = newCust.name;
    }

    const invoiceNo = this.nextUid(`AR-${new Date().getFullYear()}`);
    const dueDate = this.addDaysIso(params.date, params.netDays);
    const discountDeadlineDate = params.hasDiscountClause
      ? this.addDaysIso(params.date, params.discountDays)
      : undefined;
    const termsLabel = params.hasDiscountClause
      ? `${params.discountPercent}/${params.discountDays}, n/${params.netDays}`
      : `n/${params.netDays} (Tanpa Diskon)`;

    const journalEntry: JournalEntry = {
      id: this.nextUid('JE-AR'),
      date: params.date,
      refNo: invoiceNo,
      memo: `Penjualan Kredit ${invoiceNo} kpd ${customerName} (${termsLabel})${
        tradeDiscountAmount > 0 ? ` · Diskon Faktur ${formatRupiah(tradeDiscountAmount)}` : ''
      } — ${params.description.trim()}`,
      lines: preview.journalLines
    };

    const receivable: ReceivableInvoice = {
      id: this.nextUid('AR'),
      invoiceNo,
      customerId,
      customerName,
      issueDate: params.date,
      dueDate,
      description: params.description.trim() || 'Penjualan Kredit Sepatu & Perawatan Alas Kaki',
      hasDiscountClause: params.hasDiscountClause,
      discountPercent: params.hasDiscountClause ? params.discountPercent : 0,
      discountDays: params.hasDiscountClause ? params.discountDays : 0,
      netDays: params.netDays,
      termsLabel,
      discountDeadlineDate,
      revenueAccountCode: params.revenueAccountCode,
      grossAmount,
      tradeDiscountAmount,
      tradeDiscountNote: params.tradeDiscountNote?.trim() || undefined,
      originalAmount: netAmount,
      paidAmount: 0,
      discountTakenAmount: 0,
      writtenOffAmount: 0,
      recoveredAmount: 0,
      status: 'OPEN',
      payments: [],
      history: [
        {
          id: this.nextUid('ARH'),
          date: params.date,
          refNo: invoiceNo,
          actionType: 'CREDIT_SALE',
          description: params.hasDiscountClause
            ? `Penjualan kredit dengan klausul diskon ${termsLabel}`
            : `Penjualan kredit reguler tanpa klausul diskon (${termsLabel})`,
          calculationDetail:
            tradeDiscountAmount > 0
              ? `Bruto ${formatRupiah(grossAmount)} - Diskon Faktur ${formatRupiah(tradeDiscountAmount)} = Piutang Bersih ${formatRupiah(netAmount)} · Jatuh Tempo ${formatDate(dueDate)}`
              : `Tagihan Bruto ${formatRupiah(netAmount)} · Jatuh Tempo ${formatDate(dueDate)}`,
          amount: netAmount
        }
      ]
    };

    if (!this.data.receivables) this.data.receivables = [];
    this.data.receivables.unshift(receivable);
    this.pushJournalEntry(journalEntry);
    this.save();
    return { receivable, journalEntry };
  }

  public previewReceivablePayment(params: {
    invoiceId: string;
    date: string;
    paymentMode: 'NO_DISCOUNT_REGULAR' | 'WITH_DISCOUNT' | 'FORFEITED_DISCOUNT';
    principalToSettle: number;
    targetAccountCode: string;
    notes?: string;
  }): JournalConfirmationPreview {
    const inv = (this.data.receivables || []).find((r) => r.id === params.invoiceId);
    if (!inv) throw new Error('Faktur piutang tidak ditemukan.');

    const remaining = this.getReceivableRemaining(inv);
    if (remaining <= 0) throw new Error('Faktur piutang ini sudah lunas atau telah dihapuskan.');

    const principal = Math.round(params.principalToSettle);
    if (!principal || principal <= 0 || principal > remaining) {
      throw new Error(`Nominal pelunasan harus antara Rp 1 hingga sisa piutang ${formatRupiah(remaining)}.`);
    }

    if (params.paymentMode === 'WITH_DISCOUNT' && !inv.hasDiscountClause) {
      throw new Error('Faktur ini tidak memiliki klausul diskon termin.');
    }

    const targetAccName =
      this.data.chartOfAccounts.find((a) => a.code === params.targetAccountCode)?.name ||
      (params.targetAccountCode === '1-1001'
        ? 'Kas Tunai Kasir & Workshop'
        : 'Rekening Bank BCA Operasional');

    let discountGiven = 0;
    let warningText: string | undefined;

    if (params.paymentMode === 'WITH_DISCOUNT') {
      discountGiven = Math.round(principal * (inv.discountPercent / 100));
      if (inv.discountDeadlineDate && params.date > inv.discountDeadlineDate) {
        warningText = `Perhatian: Tanggal bayar (${formatDate(params.date)}) melewati batas diskon (${formatDate(inv.discountDeadlineDate)}). Sistem tetap menghitung potongan sesuai konfirmasi Anda.`;
      }
    } else if (params.paymentMode === 'FORFEITED_DISCOUNT') {
      if (inv.hasDiscountClause && inv.discountDeadlineDate && params.date <= inv.discountDeadlineDate) {
        warningText = `Catatan: Pembayaran masih dalam periode diskon (s.d. ${formatDate(inv.discountDeadlineDate)}), namun dicatat tanpa mengambil diskon (nilai penuh).`;
      }
    }

    const cashReceived = principal - discountGiven;
    const newRemaining = remaining - principal;

    const lines: JournalLine[] = [
      { accountCode: params.targetAccountCode, accountName: targetAccName, debit: cashReceived, credit: 0 }
    ];
    if (discountGiven > 0) {
      lines.push({
        accountCode: '4-1003',
        accountName: 'Potongan Penjualan (Diskon Termin)',
        debit: discountGiven,
        credit: 0
      });
    }
    lines.push({
      accountCode: '1-1003',
      accountName: 'Piutang Usaha Pelanggan',
      debit: 0,
      credit: principal
    });

    const titleMap = {
      NO_DISCOUNT_REGULAR: 'Konfirmasi Pelunasan Piutang (Tanpa Klausul Diskon)',
      WITH_DISCOUNT: 'Konfirmasi Pelunasan Piutang dengan Mengambil Diskon',
      FORFEITED_DISCOUNT: 'Konfirmasi Pelunasan Piutang Tanpa Mengambil Diskon (Penuh)'
    };

    return {
      title: titleMap[params.paymentMode],
      subtitle: `${inv.invoiceNo} · ${inv.customerName} (${inv.termsLabel})`,
      summaryRows: [
        { label: 'Tanggal Pelunasan', value: formatDate(params.date) },
        { label: 'Sisa Piutang Sebelum Bayar', value: formatRupiah(remaining) },
        { label: 'Pokok Piutang Dilunasi', value: formatRupiah(principal) },
        { label: 'Potongan Penjualan (Diskon)', value: formatRupiah(discountGiven) },
        { label: 'Kas / Bank Diterima Bersih', value: formatRupiah(cashReceived), highlight: true },
        { label: 'Sisa Piutang Setelah Bayar', value: formatRupiah(newRemaining) }
      ],
      formulaText:
        discountGiven > 0
          ? `Diskon = ${inv.discountPercent}% x ${formatRupiah(principal)} = ${formatRupiah(discountGiven)} | Kas Bersih = ${formatRupiah(principal)} - ${formatRupiah(discountGiven)} = ${formatRupiah(cashReceived)}`
          : `Pelunasan penuh tanpa potongan: Kas Diterima = ${formatRupiah(cashReceived)} | Sisa Piutang = ${formatRupiah(newRemaining)}`,
      journalLines: lines,
      impactBefore: [
        { label: 'Saldo Piutang Faktur', value: formatRupiah(remaining) },
        { label: 'Status Faktur', value: inv.status }
      ],
      impactAfter: [
        { label: 'Saldo Piutang Faktur', value: formatRupiah(newRemaining) },
        { label: 'Status Faktur', value: newRemaining === 0 ? 'PAID (Lunas)' : 'PARTIAL (Cicilan)' }
      ],
      warningText
    };
  }

  public recordReceivablePayment(params: {
    invoiceId: string;
    date: string;
    paymentMode: 'NO_DISCOUNT_REGULAR' | 'WITH_DISCOUNT' | 'FORFEITED_DISCOUNT';
    principalToSettle: number;
    targetAccountCode: string;
    notes?: string;
  }): { receivable: ReceivableInvoice; journalEntry: JournalEntry } {
    const preview = this.previewReceivablePayment(params);
    const inv = (this.data.receivables || []).find((r) => r.id === params.invoiceId)!;
    const principal = Math.round(params.principalToSettle);
    const discountGiven =
      params.paymentMode === 'WITH_DISCOUNT'
        ? Math.round(principal * (inv.discountPercent / 100))
        : 0;
    const cashReceived = principal - discountGiven;
    const refNo = this.nextUid('BYR-AR');

    const journalEntry: JournalEntry = {
      id: this.nextUid('JE-ARP'),
      date: params.date,
      refNo,
      memo: `${preview.title.replace('Konfirmasi ', '')} ${inv.invoiceNo} (${inv.customerName})${params.notes?.trim() ? ` — ${params.notes.trim()}` : ''}`,
      lines: preview.journalLines
    };

    inv.paidAmount += cashReceived;
    inv.discountTakenAmount += discountGiven;
    const remaining = this.getReceivableRemaining(inv);
    inv.status = remaining <= 0 ? 'PAID' : 'PARTIAL';

    inv.payments.push({
      id: this.nextUid('ARP'),
      refNo,
      date: params.date,
      paymentType: params.paymentMode,
      cashReceived,
      discountGiven,
      totalSettled: principal,
      targetAccountCode: params.targetAccountCode,
      notes: params.notes?.trim() || preview.title,
      journalEntryId: journalEntry.id
    });

    inv.history.push({
      id: this.nextUid('ARH'),
      date: params.date,
      refNo,
      actionType: discountGiven > 0 ? 'DISCOUNT_PAYMENT' : 'PAYMENT',
      description: `${preview.title.replace('Konfirmasi ', '')}`,
      calculationDetail: preview.formulaText,
      amount: principal
    });

    this.pushJournalEntry(journalEntry);
    this.save();
    return { receivable: inv, journalEntry };
  }

  public analyzeDiscountOpportunity(params: {
    invoiceId?: string;
    scope?: 'SALES_RECEIVABLE' | 'PURCHASE_PAYABLE';
    counterpartyName?: string;
    billNo?: string;
    invoiceAmount: number;
    discountPercent: number;
    discountDays: number;
    netDays: number;
    opportunityReturnAnnualPct: number;
    opportunityDescription: string;
    saveToHistory?: boolean;
  }): DiscountAnalysisRecord {
    const scope = params.scope || 'SALES_RECEIVABLE';
    const inv =
      params.invoiceId && scope === 'SALES_RECEIVABLE'
        ? (this.data.receivables || []).find((r) => r.id === params.invoiceId)
        : undefined;
    const apInv =
      params.invoiceId && scope === 'PURCHASE_PAYABLE'
        ? (this.data.payables || []).find((p) => p.id === params.invoiceId)
        : undefined;

    const amount = Math.max(1, params.invoiceAmount);
    const dPct = Math.max(0.01, Math.min(49, params.discountPercent));
    const diffDays = Math.max(1, params.netDays - params.discountDays);

    const discountRupiahValue = Math.round(amount * (dPct / 100));
    const netCashEarly = amount - discountRupiahValue;
    const impliedAnnualDiscountCostPct = Number(
      ((dPct / (100 - dPct)) * (365 / diffDays) * 100).toFixed(2)
    );
    const opportunityRupiahValue = Math.round(
      netCashEarly * (params.opportunityReturnAnnualPct / 100) * (diffDays / 365)
    );
    const netBenefitTakingDiscount = discountRupiahValue - opportunityRupiahValue;
    const recommendation: 'TAKE_DISCOUNT' | 'FORGO_DISCOUNT' =
      netBenefitTakingDiscount >= 0 ? 'TAKE_DISCOUNT' : 'FORGO_DISCOUNT';

    const explanation =
      recommendation === 'TAKE_DISCOUNT'
        ? `Biaya/imbal hasil implisit diskon ${dPct}/${params.discountDays}, n/${params.netDays} sebesar ${impliedAnnualDiscountCostPct}% per tahun LEBIH BESAR daripada tingkat imbal hasil peluang lain (${params.opportunityReturnAnnualPct}%/tahun). Mengambil periode diskon lebih menguntungkan sebesar ${formatRupiah(netBenefitTakingDiscount)} dalam ${diffDays} hari.`
        : `Imbal hasil peluang penggunaan kas lain (${params.opportunityReturnAnnualPct}%/tahun -> potensi untung ${formatRupiah(opportunityRupiahValue)} dalam ${diffDays} hari) LEBIH TINGGI daripada nilai diskon ${formatRupiah(discountRupiahValue)} (${impliedAnnualDiscountCostPct}%/tahun). Sebaiknya tahan kas untuk peluang tersebut (selisih lebih untung ${formatRupiah(Math.abs(netBenefitTakingDiscount))}).`;

    const record: DiscountAnalysisRecord = {
      id: this.nextUid('DA'),
      date: new Date().toISOString().split('T')[0],
      scope,
      invoiceNo: params.billNo || apInv?.billNo || inv?.invoiceNo,
      customerName: params.counterpartyName || apInv?.supplierName || inv?.customerName,
      invoiceAmount: amount,
      discountPercent: dPct,
      discountDays: params.discountDays,
      netDays: params.netDays,
      opportunityReturnAnnualPct: params.opportunityReturnAnnualPct,
      opportunityDescription:
        params.opportunityDescription.trim() || 'Peluang restock promo / investasi modal kerja lain',
      impliedAnnualDiscountCostPct,
      discountRupiahValue,
      opportunityRupiahValue,
      netBenefitTakingDiscount,
      recommendation,
      explanation
    };

    if (params.saveToHistory) {
      if (!this.data.discountAnalyses) this.data.discountAnalyses = [];
      this.data.discountAnalyses.unshift(record);
      this.save();
    }

    return record;
  }

  // =====================================================================
  // VENDOR ACCOUNTS PAYABLE & PURCHASE DISCOUNT ENGINE (2-1001 & 5-1002)
  // =====================================================================

  public getPayableRemaining(inv: PayableInvoice): number {
    return Math.max(0, inv.originalAmount - inv.paidAmount - inv.discountReceivedAmount);
  }

  public previewPayablePayment(params: {
    payableId: string;
    date: string;
    paymentMode: PayablePaymentType;
    principalToSettle: number;
    sourceAccountCode: string;
    notes?: string;
  }): JournalConfirmationPreview {
    const inv = (this.data.payables || []).find((p) => p.id === params.payableId);
    if (!inv) throw new Error('Faktur utang pemasok tidak ditemukan.');

    const remaining = this.getPayableRemaining(inv);
    if (remaining <= 0) throw new Error('Faktur utang pemasok ini sudah lunas.');

    const principal = Math.round(params.principalToSettle);
    if (!principal || principal <= 0 || principal > remaining) {
      throw new Error(`Nominal pelunasan harus antara Rp 1 hingga sisa utang ${formatRupiah(remaining)}.`);
    }

    if (params.paymentMode === 'WITH_DISCOUNT' && !inv.hasDiscountClause) {
      throw new Error('Faktur pembelian ini tidak memiliki klausul diskon termin.');
    }

    const sourceAccName =
      this.data.chartOfAccounts.find((a) => a.code === params.sourceAccountCode)?.name ||
      (params.sourceAccountCode === '1-1001'
        ? 'Kas Tunai Kasir & Workshop'
        : 'Rekening Bank BCA Operasional');

    let discountReceived = 0;
    let warningText: string | undefined;

    if (params.paymentMode === 'WITH_DISCOUNT') {
      discountReceived = Math.round(principal * (inv.discountPercent / 100));
      if (inv.discountDeadlineDate && params.date > inv.discountDeadlineDate) {
        warningText = `Perhatian: Tanggal bayar (${formatDate(params.date)}) melewati batas masa diskon (${formatDate(inv.discountDeadlineDate)}). Sistem tetap menghitung potongan pembelian sesuai konfirmasi Anda.`;
      }
    } else if (params.paymentMode === 'FORFEITED_DISCOUNT') {
      if (inv.hasDiscountClause && inv.discountDeadlineDate && params.date <= inv.discountDeadlineDate) {
        warningText = `Catatan: Pembayaran masih dalam periode diskon (s.d. ${formatDate(inv.discountDeadlineDate)}), namun dicatat tanpa mengambil diskon pembelian (bayar penuh).`;
      }
    }

    const cashPaid = principal - discountReceived;
    const newRemaining = remaining - principal;

    const lines: JournalLine[] = [
      {
        accountCode: '2-1001',
        accountName: 'Utang Usaha Pemasok',
        debit: principal,
        credit: 0,
      },
    ];
    if (discountReceived > 0) {
      lines.push({
        accountCode: '5-1002',
        accountName: 'Diskon Pembelian (Kontra HPP)',
        debit: 0,
        credit: discountReceived,
      });
    }
    lines.push({
      accountCode: params.sourceAccountCode,
      accountName: sourceAccName,
      debit: 0,
      credit: cashPaid,
    });

    const titleMap: Record<PayablePaymentType, string> = {
      NO_DISCOUNT_REGULAR: 'Konfirmasi Pelunasan Utang Pemasok (Reguler)',
      WITH_DISCOUNT: 'Konfirmasi Pelunasan Utang dengan Diskon Pembelian',
      FORFEITED_DISCOUNT: 'Konfirmasi Pelunasan Utang Penuh (Lewat Diskon)',
    };

    const balances = this.getAccountBalances();
    const curPayableBal = balances['2-1001']?.balance || 0;
    const curCashBal = balances[params.sourceAccountCode]?.balance || 0;

    return {
      title: titleMap[params.paymentMode],
      subtitle: `${inv.billNo} · ${inv.supplierName} (${inv.termsLabel})`,
      summaryRows: [
        { label: 'Tanggal Pembayaran', value: formatDate(params.date) },
        { label: 'Sisa Utang Sebelum Bayar', value: formatRupiah(remaining) },
        { label: 'Pokok Utang Dilunasi (2-1001)', value: formatRupiah(principal) },
        { label: 'Diskon Pembelian Diperoleh (5-1002)', value: formatRupiah(discountReceived) },
        { label: `Kas / Bank Keluar (${sourceAccName})`, value: formatRupiah(cashPaid), highlight: true },
        { label: 'Sisa Utang Setelah Bayar', value: formatRupiah(newRemaining) },
      ],
      formulaText:
        discountReceived > 0
          ? `Diskon Pembelian = ${inv.discountPercent}% x ${formatRupiah(principal)} = ${formatRupiah(discountReceived)} (mengurangi HPP via 5-1002) | Kas Dibayar = ${formatRupiah(principal)} - ${formatRupiah(discountReceived)} = ${formatRupiah(cashPaid)}`
          : `Pelunasan utang penuh tanpa diskon termin: Kas/Bank Keluar = ${formatRupiah(cashPaid)} | Sisa Utang = ${formatRupiah(newRemaining)}`,
      journalLines: lines,
      impactBefore: [
        { label: 'Utang Pemasok (2-1001)', value: formatRupiah(curPayableBal) },
        { label: sourceAccName, value: formatRupiah(curCashBal) },
      ],
      impactAfter: [
        { label: 'Utang Pemasok (2-1001)', value: formatRupiah(curPayableBal - principal) },
        { label: sourceAccName, value: formatRupiah(curCashBal - cashPaid) },
      ],
      warningText,
    };
  }

  public recordPayablePayment(params: {
    payableId: string;
    date: string;
    paymentMode: PayablePaymentType;
    principalToSettle: number;
    sourceAccountCode: string;
    notes?: string;
  }): { payable: PayableInvoice; journalEntry: JournalEntry } {
    this.assertPermission('MANAGE_PAYABLES_AND_BONDS', 'Pelunasan Utang Pemasok');
    const preview = this.previewPayablePayment(params);
    const inv = (this.data.payables || []).find((p) => p.id === params.payableId)!;
    const principal = Math.round(params.principalToSettle);
    const discountReceived =
      params.paymentMode === 'WITH_DISCOUNT'
        ? Math.round(principal * (inv.discountPercent / 100))
        : 0;
    const cashPaid = principal - discountReceived;
    const refNo = this.nextUid('BYR-AP');

    const journalEntry = this.pushJournalEntry({
      id: this.nextUid('JE-APP'),
      date: params.date,
      refNo,
      memo: `${preview.title.replace('Konfirmasi ', '')} ${inv.billNo} (${inv.supplierName})${
        params.notes?.trim() ? ` — ${params.notes.trim()}` : ''
      }`,
      lines: preview.journalLines,
    });

    inv.paidAmount += cashPaid;
    inv.discountReceivedAmount += discountReceived;
    const remaining = this.getPayableRemaining(inv);
    inv.status = remaining <= 0 ? 'PAID' : 'PARTIAL';

    inv.payments.push({
      id: this.nextUid('APP'),
      refNo,
      date: params.date,
      paymentType: params.paymentMode,
      cashPaid,
      discountReceived,
      totalSettled: principal,
      sourceAccountCode: params.sourceAccountCode,
      notes: params.notes?.trim() || preview.title,
      journalEntryId: journalEntry.id,
    });

    inv.history.push({
      id: this.nextUid('APH'),
      date: params.date,
      refNo,
      actionType: discountReceived > 0 ? 'DISCOUNT_PAYMENT' : 'PAYMENT',
      description: `${preview.title.replace('Konfirmasi ', '')}`,
      calculationDetail: preview.formulaText,
      amount: principal,
    });

    this.save();
    return { payable: inv, journalEntry };
  }

  public getDiscountSummaryReport(): {
    salesTradeDiscountTotal: number;
    salesTermDiscountTotal: number;
    salesDiscountTotal: number;
    grossSalesBeforeDiscount: number;
    netSalesAfterDiscount: number;
    purchaseDirectDiscountTotal: number;
    purchaseTermDiscountTotal: number;
    purchaseDiscountTotal: number;
    grossPurchasesBeforeDiscount: number;
    netPurchasesAfterDiscount: number;
    netDiscountImpactOnProfit: number;
    glSalesDiscountBalance: number;
    glPurchaseDiscountBalance: number;
    recentDiscountEvents: {
      id: string;
      date: string;
      refNo: string;
      category: 'SALES_TRADE' | 'SALES_TERM' | 'PURCHASE_DIRECT' | 'PURCHASE_TERM';
      partyName: string;
      description: string;
      grossAmount: number;
      discountAmount: number;
      netAmount: number;
    }[];
  } {
    const balances = this.getAccountBalances();
    const glSalesDiscountBalance = Math.max(0, -(balances['4-1003']?.balance || 0));
    const glPurchaseDiscountBalance = Math.max(0, balances['5-1002']?.balance || 0);

    const events: {
      id: string;
      date: string;
      refNo: string;
      category: 'SALES_TRADE' | 'SALES_TERM' | 'PURCHASE_DIRECT' | 'PURCHASE_TERM';
      partyName: string;
      description: string;
      grossAmount: number;
      discountAmount: number;
      netAmount: number;
    }[] = [];

    let salesTradeDiscountTotal = 0;
    let grossSalesBeforeDiscount = 0;

    for (const o of this.data.salesOrders || []) {
      const gross = o.grossSale ?? o.totalSale;
      const disc = o.tradeDiscountAmount || 0;
      grossSalesBeforeDiscount += gross;
      salesTradeDiscountTotal += disc;
      if (disc > 0) {
        events.push({
          id: `SO-${o.invoiceNo}`,
          date: o.date,
          refNo: o.invoiceNo,
          category: 'SALES_TRADE',
          partyName: o.customerName,
          description: o.tradeDiscountNote || `Diskon Dagang POS (${o.paymentMethod})`,
          grossAmount: gross,
          discountAmount: disc,
          netAmount: o.totalSale,
        });
      }
    }

    let salesTermDiscountTotal = 0;
    for (const r of this.data.receivables || []) {
      // Avoid double counting POS credit invoices already in salesOrders for gross sales
      const alreadyInPos = (this.data.salesOrders || []).some((o) => o.invoiceNo === r.invoiceNo);
      if (!alreadyInPos) {
        const gross = r.grossAmount ?? r.originalAmount;
        const tradeDisc = r.tradeDiscountAmount || 0;
        grossSalesBeforeDiscount += gross;
        salesTradeDiscountTotal += tradeDisc;
        if (tradeDisc > 0) {
          events.push({
            id: `AR-TRD-${r.id}`,
            date: r.issueDate,
            refNo: r.invoiceNo,
            category: 'SALES_TRADE',
            partyName: r.customerName,
            description: r.tradeDiscountNote || `Diskon Langsung Faktur Kredit (${r.termsLabel})`,
            grossAmount: gross,
            discountAmount: tradeDisc,
            netAmount: r.originalAmount,
          });
        }
      }

      for (const p of r.payments || []) {
        if (p.discountGiven > 0) {
          salesTermDiscountTotal += p.discountGiven;
          events.push({
            id: `ARP-${p.id}`,
            date: p.date,
            refNo: p.refNo,
            category: 'SALES_TERM',
            partyName: r.customerName,
            description: `Diskon Termin Pelunasan Piutang ${r.invoiceNo} (${r.termsLabel})`,
            grossAmount: p.totalSettled,
            discountAmount: p.discountGiven,
            netAmount: p.cashReceived,
          });
        }
      }
    }

    let purchaseDirectDiscountTotal = 0;
    let grossPurchasesBeforeDiscount = 0;
    for (const po of this.data.purchaseOrders || []) {
      grossPurchasesBeforeDiscount += po.grossTotal;
      purchaseDirectDiscountTotal += po.directDiscountAmount || 0;
      if ((po.directDiscountAmount || 0) > 0) {
        events.push({
          id: `PO-${po.id}`,
          date: po.date,
          refNo: po.refNo,
          category: 'PURCHASE_DIRECT',
          partyName: po.supplierName,
          description: po.discountNote || `Diskon Faktur Pembelian ${po.productName}`,
          grossAmount: po.grossTotal,
          discountAmount: po.directDiscountAmount,
          netAmount: po.netTotal,
        });
      }
    }

    let purchaseTermDiscountTotal = 0;
    for (const ap of this.data.payables || []) {
      for (const p of ap.payments || []) {
        if (p.discountReceived > 0) {
          purchaseTermDiscountTotal += p.discountReceived;
          events.push({
            id: `APP-${p.id}`,
            date: p.date,
            refNo: p.refNo,
            category: 'PURCHASE_TERM',
            partyName: ap.supplierName,
            description: `Diskon Termin Pelunasan Utang ${ap.billNo} (${ap.termsLabel})`,
            grossAmount: p.totalSettled,
            discountAmount: p.discountReceived,
            netAmount: p.cashPaid,
          });
        }
      }
    }

    const salesDiscountTotal = salesTradeDiscountTotal + salesTermDiscountTotal;
    const netSalesAfterDiscount = Math.max(0, grossSalesBeforeDiscount - salesDiscountTotal);
    const purchaseDiscountTotal = purchaseDirectDiscountTotal + purchaseTermDiscountTotal;
    const netPurchasesAfterDiscount = Math.max(0, grossPurchasesBeforeDiscount - purchaseDiscountTotal);
    const netDiscountImpactOnProfit = purchaseDiscountTotal - salesDiscountTotal;

    events.sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));

    return {
      salesTradeDiscountTotal,
      salesTermDiscountTotal,
      salesDiscountTotal,
      grossSalesBeforeDiscount,
      netSalesAfterDiscount,
      purchaseDirectDiscountTotal,
      purchaseTermDiscountTotal,
      purchaseDiscountTotal,
      grossPurchasesBeforeDiscount,
      netPurchasesAfterDiscount,
      netDiscountImpactOnProfit,
      glSalesDiscountBalance,
      glPurchaseDiscountBalance,
      recentDiscountEvents: events,
    };
  }

  public computeAgingSchedule(
    asOfDate: string,
    customRates?: Partial<Record<AgingBucketKey, number>>
  ): {
    rows: AgingBucketRow[];
    invoiceDetails: {
      invoice: ReceivableInvoice;
      remainingBalance: number;
      daysPastDue: number;
      bucket: AgingBucketKey;
    }[];
    totalReceivables: number;
    totalEstimatedLoss: number;
  } {
    const rates: Record<AgingBucketKey, number> = {
      CURRENT: customRates?.CURRENT ?? 1,
      DAYS_1_30: customRates?.DAYS_1_30 ?? 3,
      DAYS_31_60: customRates?.DAYS_31_60 ?? 10,
      DAYS_61_90: customRates?.DAYS_61_90 ?? 25,
      OVER_90: customRates?.OVER_90 ?? 50
    };

    const bucketOrder: { key: AgingBucketKey; label: string; labelEn: string }[] = [
      { key: 'CURRENT', label: 'Belum Jatuh Tempo (0 hari)', labelEn: 'Not Yet Due (Current)' },
      { key: 'DAYS_1_30', label: 'Lewat Jatuh Tempo 1–30 Hari', labelEn: '1–30 Days Past Due' },
      { key: 'DAYS_31_60', label: 'Lewat Jatuh Tempo 31–60 Hari', labelEn: '31–60 Days Past Due' },
      { key: 'DAYS_61_90', label: 'Lewat Jatuh Tempo 61–90 Hari', labelEn: '61–90 Days Past Due' },
      { key: 'OVER_90', label: 'Lewat Jatuh Tempo > 90 Hari', labelEn: 'Over 90 Days Past Due' }
    ];

    const map: Record<AgingBucketKey, AgingBucketRow> = {} as Record<AgingBucketKey, AgingBucketRow>;
    for (const b of bucketOrder) {
      map[b.key] = {
        bucket: b.key,
        label: b.label,
        labelEn: b.labelEn,
        invoiceCount: 0,
        totalBalance: 0,
        estimatedLossPct: rates[b.key],
        estimatedUncollectible: 0
      };
    }

    const refMs = new Date(asOfDate + 'T00:00:00Z').getTime();
    const invoiceDetails: {
      invoice: ReceivableInvoice;
      remainingBalance: number;
      daysPastDue: number;
      bucket: AgingBucketKey;
    }[] = [];

    for (const inv of this.data.receivables || []) {
      const rem = this.getReceivableRemaining(inv);
      if (rem <= 0) continue;

      const dueMs = new Date(inv.dueDate + 'T00:00:00Z').getTime();
      const daysPastDue = Math.floor((refMs - dueMs) / (1000 * 60 * 60 * 24));

      let bucket: AgingBucketKey = 'CURRENT';
      if (daysPastDue > 90) bucket = 'OVER_90';
      else if (daysPastDue > 60) bucket = 'DAYS_61_90';
      else if (daysPastDue > 30) bucket = 'DAYS_31_60';
      else if (daysPastDue >= 1) bucket = 'DAYS_1_30';

      map[bucket].invoiceCount += 1;
      map[bucket].totalBalance += rem;
      invoiceDetails.push({
        invoice: inv,
        remainingBalance: rem,
        daysPastDue,
        bucket
      });
    }

    let totalReceivables = 0;
    let totalEstimatedLoss = 0;
    const rows = bucketOrder.map((b) => {
      const row = map[b.key];
      row.estimatedUncollectible = Math.round(row.totalBalance * (row.estimatedLossPct / 100));
      totalReceivables += row.totalBalance;
      totalEstimatedLoss += row.estimatedUncollectible;
      return row;
    });

    return { rows, invoiceDetails, totalReceivables, totalEstimatedLoss };
  }

  public previewAllowanceProvision(params: {
    date: string;
    basis: 'AGING_SCHEDULE' | 'RECEIVABLES_PCT' | 'CREDIT_SALES_PCT';
    ratePct?: number;
    agingEstimatedLoss?: number;
  }): JournalConfirmationPreview & {
    targetAllowance: number;
    previousAllowance: number;
    adjustmentAmount: number;
    basisDetail: string;
  } {
    const previousAllowance = this.getCurrentAllowanceBalance();
    const activeReceivables = (this.data.receivables || []).reduce(
      (sum, r) => sum + this.getReceivableRemaining(r),
      0
    );
    const totalCreditSales = (this.data.receivables || []).reduce(
      (sum, r) => sum + r.originalAmount,
      0
    );

    let targetAllowance = 0;
    let adjustmentAmount = 0;
    let basisDetail = '';
    let formulaText = '';

    if (params.basis === 'AGING_SCHEDULE') {
      targetAllowance = Math.max(0, Math.round(params.agingEstimatedLoss ?? 0));
      adjustmentAmount = targetAllowance - previousAllowance;
      basisDetail = `Analisis Umur Piutang (Aging Schedule) per ${formatDate(params.date)}`;
      formulaText = `Target CKP (Aging) ${formatRupiah(targetAllowance)} - Saldo CKP Saat Ini ${formatRupiah(previousAllowance)} = Penyesuaian ${adjustmentAmount >= 0 ? '+' : ''}${formatRupiah(adjustmentAmount)}`;
    } else if (params.basis === 'RECEIVABLES_PCT') {
      const pct = Math.max(0, params.ratePct ?? 5);
      targetAllowance = Math.round(activeReceivables * (pct / 100));
      adjustmentAmount = targetAllowance - previousAllowance;
      basisDetail = `${pct}% dari Saldo Piutang Akhir (${formatRupiah(activeReceivables)})`;
      formulaText = `Target CKP = ${pct}% x ${formatRupiah(activeReceivables)} = ${formatRupiah(targetAllowance)} | Penyesuaian = ${formatRupiah(targetAllowance)} - ${formatRupiah(previousAllowance)} = ${adjustmentAmount >= 0 ? '+' : ''}${formatRupiah(adjustmentAmount)}`;
    } else {
      const pct = Math.max(0, params.ratePct ?? 2);
      adjustmentAmount = Math.round(totalCreditSales * (pct / 100));
      targetAllowance = previousAllowance + adjustmentAmount;
      basisDetail = `${pct}% dari Total Penjualan Kredit (${formatRupiah(totalCreditSales)})`;
      formulaText = `Tambahan CKP = ${pct}% x ${formatRupiah(totalCreditSales)} = ${formatRupiah(adjustmentAmount)} | Saldo CKP Akhir = ${formatRupiah(previousAllowance)} + ${formatRupiah(adjustmentAmount)} = ${formatRupiah(targetAllowance)}`;
    }

    if (adjustmentAmount === 0) {
      throw new Error(
        `Saldo Cadangan Kerugian Piutang saat ini (${formatRupiah(previousAllowance)}) sudah sama dengan target (${formatRupiah(targetAllowance)}). Tidak ada selisih penyesuaian yang perlu dijurnal.`
      );
    }

    const lines: JournalLine[] =
      adjustmentAmount > 0
        ? [
            {
              accountCode: '6-1012',
              accountName: 'Beban Kerugian Piutang Tak Tertagih',
              debit: adjustmentAmount,
              credit: 0
            },
            {
              accountCode: '1-1008',
              accountName: 'Cadangan Kerugian Piutang (CKP)',
              debit: 0,
              credit: adjustmentAmount
            }
          ]
        : [
            {
              accountCode: '1-1008',
              accountName: 'Cadangan Kerugian Piutang (CKP)',
              debit: Math.abs(adjustmentAmount),
              credit: 0
            },
            {
              accountCode: '6-1012',
              accountName: 'Beban Kerugian Piutang Tak Tertagih',
              debit: 0,
              credit: Math.abs(adjustmentAmount)
            }
          ];

    return {
      title: 'Konfirmasi Pembentukan / Penyesuaian Cadangan Kerugian Piutang (CKP)',
      subtitle: basisDetail,
      summaryRows: [
        { label: 'Tanggal Penyesuaian', value: formatDate(params.date) },
        { label: 'Dasar Perhitungan', value: basisDetail },
        { label: 'Saldo CKP Sebelumnya', value: formatRupiah(previousAllowance) },
        { label: 'Target Saldo CKP Baru', value: formatRupiah(targetAllowance) },
        {
          label: adjustmentAmount >= 0 ? 'Penambahan Beban & CKP' : 'Pembalikan Kelebihan CKP',
          value: formatRupiah(Math.abs(adjustmentAmount)),
          highlight: true
        }
      ],
      formulaText,
      journalLines: lines,
      impactBefore: [
        { label: 'Saldo CKP (1-1008)', value: formatRupiah(previousAllowance) },
        { label: 'Piutang Bersih (NRV)', value: formatRupiah(activeReceivables - previousAllowance) }
      ],
      impactAfter: [
        { label: 'Saldo CKP (1-1008)', value: formatRupiah(targetAllowance) },
        { label: 'Piutang Bersih (NRV)', value: formatRupiah(activeReceivables - targetAllowance) }
      ],
      targetAllowance,
      previousAllowance,
      adjustmentAmount,
      basisDetail
    };
  }

  public recordAllowanceProvision(params: {
    date: string;
    basis: 'AGING_SCHEDULE' | 'RECEIVABLES_PCT' | 'CREDIT_SALES_PCT';
    ratePct?: number;
    agingEstimatedLoss?: number;
  }): { record: AllowanceProvisionRecord; journalEntry: JournalEntry } {
    this.assertPermission('MANAGE_RECEIVABLES_SENSITIVE', 'Pembentukan Cadangan Kerugian Piutang (CKP)');
    const preview = this.previewAllowanceProvision(params);
    const refNo = this.getNextAJPRefNo(params.date.split('-')[0]);

    const journalEntry = this.pushJournalEntry({
      id: this.nextUid('JE-CKP'),
      date: params.date,
      refNo,
      memo: `Penyesuaian Cadangan Kerugian Piutang (${preview.basisDetail})`,
      lines: preview.journalLines
    });

    const record: AllowanceProvisionRecord = {
      id: this.nextUid('CKP'),
      refNo,
      date: params.date,
      basis: params.basis,
      basisDetail: preview.basisDetail,
      targetAllowanceBalance: preview.targetAllowance,
      previousAllowanceBalance: preview.previousAllowance,
      adjustmentAmount: preview.adjustmentAmount,
      journalEntryId: journalEntry.id
    };

    if (!this.data.allowanceRecords) this.data.allowanceRecords = [];
    this.data.allowanceRecords.unshift(record);
    this.save();
    return { record, journalEntry };
  }

  public previewWriteOffReceivable(params: {
    invoiceId: string;
    date: string;
    method: WriteOffMethod;
    reason: string;
  }): JournalConfirmationPreview {
    const inv = (this.data.receivables || []).find((r) => r.id === params.invoiceId);
    if (!inv) throw new Error('Faktur piutang tidak ditemukan.');

    const remaining = this.getReceivableRemaining(inv);
    if (remaining <= 0) {
      throw new Error('Faktur ini sudah lunas atau sudah dihapuskan sebelumnya.');
    }

    const currentAllowance = this.getCurrentAllowanceBalance();
    if (params.method === 'ALLOWANCE' && currentAllowance < remaining) {
      throw new Error(
        `Saldo Cadangan Kerugian Piutang (${formatRupiah(currentAllowance)}) tidak mencukupi untuk menghapus piutang sebesar ${formatRupiah(remaining)}. Bentuk/tambah CKP terlebih dahulu atau pilih Metode Penghapusan Langsung.`
      );
    }

    const debitLine: JournalLine =
      params.method === 'ALLOWANCE'
        ? {
            accountCode: '1-1008',
            accountName: 'Cadangan Kerugian Piutang (CKP)',
            debit: remaining,
            credit: 0
          }
        : {
            accountCode: '6-1012',
            accountName: 'Beban Kerugian Piutang Tak Tertagih',
            debit: remaining,
            credit: 0
          };

    const lines: JournalLine[] = [
      debitLine,
      {
        accountCode: '1-1003',
        accountName: 'Piutang Usaha Pelanggan',
        debit: 0,
        credit: remaining
      }
    ];

    return {
      title:
        params.method === 'ALLOWANCE'
          ? 'Konfirmasi Penghapusan Piutang (Metode Cadangan / Allowance)'
          : 'Konfirmasi Penghapusan Piutang (Metode Penghapusan Langsung)',
      subtitle: `${inv.invoiceNo} · ${inv.customerName}`,
      summaryRows: [
        { label: 'Tanggal Penghapusan', value: formatDate(params.date) },
        {
          label: 'Metode Penghapusan',
          value: params.method === 'ALLOWANCE' ? 'Metode Cadangan (1-1008 CKP)' : 'Penghapusan Langsung (6-1012 Beban)'
        },
        { label: 'Alasan', value: params.reason.trim() || 'Pelanggan gagal bayar / tidak tertagih' },
        { label: 'Nominal Dihapuskan', value: formatRupiah(remaining), highlight: true }
      ],
      formulaText:
        params.method === 'ALLOWANCE'
          ? `Saldo CKP Baru = ${formatRupiah(currentAllowance)} - ${formatRupiah(remaining)} = ${formatRupiah(currentAllowance - remaining)} (Tidak langsung memengaruhi Laba/Rugi karena beban telah dicadangkan)`
          : `Penghapusan Langsung: Mengakui Beban Kerugian Piutang sebesar ${formatRupiah(remaining)} pada periode berjalan.`,
      journalLines: lines,
      impactBefore: [
        { label: 'Piutang Faktur', value: formatRupiah(remaining) },
        { label: 'Saldo CKP (1-1008)', value: formatRupiah(currentAllowance) }
      ],
      impactAfter: [
        { label: 'Piutang Faktur', value: 'Rp 0 (WRITTEN_OFF)' },
        {
          label: 'Saldo CKP (1-1008)',
          value: formatRupiah(params.method === 'ALLOWANCE' ? currentAllowance - remaining : currentAllowance)
        }
      ]
    };
  }

  public writeOffReceivable(params: {
    invoiceId: string;
    date: string;
    method: WriteOffMethod;
    reason: string;
  }): { receivable: ReceivableInvoice; journalEntry: JournalEntry } {
    this.assertPermission('MANAGE_RECEIVABLES_SENSITIVE', 'Penghapusan Piutang Tak Tertagih');
    const preview = this.previewWriteOffReceivable(params);
    const inv = (this.data.receivables || []).find((r) => r.id === params.invoiceId)!;
    const remaining = this.getReceivableRemaining(inv);
    const refNo = this.nextUid('HPS-AR');

    const journalEntry = this.pushJournalEntry({
      id: this.nextUid('JE-WO'),
      date: params.date,
      refNo,
      memo: `Penghapusan Piutang ${inv.invoiceNo} (${inv.customerName}) [${params.method === 'ALLOWANCE' ? 'Metode Cadangan' : 'Langsung'}]: ${params.reason.trim() || 'Tak tertagih'}`,
      lines: preview.journalLines
    });

    inv.writtenOffAmount = remaining;
    inv.status = 'WRITTEN_OFF';
    inv.writeOffMethod = params.method;
    inv.writeOffDate = params.date;
    inv.writeOffReason = params.reason.trim() || 'Piutang dinyatakan tidak tertagih';

    inv.history.push({
      id: this.nextUid('ARH'),
      date: params.date,
      refNo,
      actionType: 'WRITE_OFF',
      description: `Penghapusan piutang (${params.method === 'ALLOWANCE' ? 'Metode Cadangan' : 'Penghapusan Langsung'})`,
      calculationDetail: `${formatRupiah(remaining)} dihapuskan — ${inv.writeOffReason}`,
      amount: remaining
    });

    this.save();
    return { receivable: inv, journalEntry };
  }

  public previewRecoverWrittenOffReceivable(params: {
    invoiceId: string;
    date: string;
    recoverAmount: number;
    targetAccountCode: string;
    notes?: string;
  }): JournalConfirmationPreview {
    const inv = (this.data.receivables || []).find((r) => r.id === params.invoiceId);
    if (!inv) throw new Error('Faktur piutang tidak ditemukan.');
    if (inv.status !== 'WRITTEN_OFF') {
      throw new Error('Hanya faktur berstatus Dihapuskan (WRITTEN_OFF) yang dapat dipulihkan.');
    }

    const amt = Math.round(params.recoverAmount);
    if (!amt || amt <= 0 || amt > inv.writtenOffAmount) {
      throw new Error(
        `Nominal pemulihan & pelunasan harus antara Rp 1 hingga nilai yang dihapuskan (${formatRupiah(inv.writtenOffAmount)}).`
      );
    }

    const targetAccName =
      this.data.chartOfAccounts.find((a) => a.code === params.targetAccountCode)?.name ||
      (params.targetAccountCode === '1-1001'
        ? 'Kas Tunai Kasir & Workshop'
        : 'Rekening Bank BCA Operasional');
    const isAllowance = (inv.writeOffMethod || 'ALLOWANCE') === 'ALLOWANCE';

    // Two-stage textbook accounting: (1) Reverse write-off, (2) Record cash collection
    const lines: JournalLine[] = [
      // Tahap 1: Memunculkan kembali piutang yang pernah dihapus
      { accountCode: '1-1003', accountName: 'Piutang Usaha Pelanggan (Reaktivasi)', debit: amt, credit: 0 },
      isAllowance
        ? { accountCode: '1-1008', accountName: 'Cadangan Kerugian Piutang (CKP)', debit: 0, credit: amt }
        : { accountCode: '4-2002', accountName: 'Pendapatan Pemulihan Piutang Dihapus', debit: 0, credit: amt },
      // Tahap 2: Mencatat penerimaan kas atas pelunasan piutang tersebut
      { accountCode: params.targetAccountCode, accountName: targetAccName, debit: amt, credit: 0 },
      { accountCode: '1-1003', accountName: 'Piutang Usaha Pelanggan (Pelunasan)', debit: 0, credit: amt }
    ];

    const currentAllowance = this.getCurrentAllowanceBalance();

    return {
      title: 'Konfirmasi Pemulihan & Pelunasan Piutang yang Pernah Dihapuskan',
      subtitle: `${inv.invoiceNo} · ${inv.customerName} (Metode asal: ${isAllowance ? 'Cadangan' : 'Penghapusan Langsung'})`,
      summaryRows: [
        { label: 'Tanggal Pelunasan', value: formatDate(params.date) },
        { label: 'Nilai Semula Dihapuskan', value: formatRupiah(inv.writtenOffAmount) },
        { label: 'Metode Hapus Asal', value: isAllowance ? 'Metode Cadangan (1-1008)' : 'Penghapusan Langsung' },
        { label: 'Kas Masuk ke', value: `${params.targetAccountCode} · ${targetAccName}` },
        { label: 'Nominal Dipulihkan & Dilunasi', value: formatRupiah(amt), highlight: true }
      ],
      formulaText: isAllowance
        ? `Tahap 1: Debit Piutang / Kredit CKP ${formatRupiah(amt)} (memulihkan CKP). Tahap 2: Debit Kas-Bank / Kredit Piutang ${formatRupiah(amt)}.`
        : `Tahap 1: Debit Piutang / Kredit Pendapatan Pemulihan Piutang ${formatRupiah(amt)}. Tahap 2: Debit Kas-Bank / Kredit Piutang ${formatRupiah(amt)}.`,
      journalLines: lines,
      impactBefore: [
        { label: 'Status Faktur', value: 'WRITTEN_OFF' },
        { label: isAllowance ? 'Saldo CKP (1-1008)' : 'Pendapatan Pemulihan', value: formatRupiah(isAllowance ? currentAllowance : 0) }
      ],
      impactAfter: [
        { label: 'Status Faktur', value: 'RECOVERED (Pulih & Lunas)' },
        { label: isAllowance ? 'Saldo CKP (1-1008)' : 'Pendapatan Pemulihan', value: formatRupiah(isAllowance ? currentAllowance + amt : amt) }
      ]
    };
  }

  public recoverWrittenOffReceivable(params: {
    invoiceId: string;
    date: string;
    recoverAmount: number;
    targetAccountCode: string;
    notes?: string;
  }): { receivable: ReceivableInvoice; journalEntry: JournalEntry } {
    this.assertPermission('MANAGE_RECEIVABLES_SENSITIVE', 'Pemulihan Piutang yang Dihapuskan');
    const preview = this.previewRecoverWrittenOffReceivable(params);
    const inv = (this.data.receivables || []).find((r) => r.id === params.invoiceId)!;
    const amt = Math.round(params.recoverAmount);
    const refNo = this.nextUid('REC-AR');

    const journalEntry = this.pushJournalEntry({
      id: this.nextUid('JE-REC'),
      date: params.date,
      refNo,
      memo: `Pemulihan & Pelunasan Piutang Dihapus ${inv.invoiceNo} (${inv.customerName})${params.notes?.trim() ? ` — ${params.notes.trim()}` : ''}`,
      lines: preview.journalLines
    });

    inv.recoveredAmount += amt;
    inv.paidAmount += amt;
    inv.status = 'RECOVERED';

    inv.payments.push({
      id: this.nextUid('ARP'),
      refNo,
      date: params.date,
      paymentType: 'RECOVERY',
      cashReceived: amt,
      discountGiven: 0,
      totalSettled: amt,
      targetAccountCode: params.targetAccountCode,
      notes: params.notes?.trim() || 'Pemulihan & pelunasan piutang yang pernah dihapuskan',
      journalEntryId: journalEntry.id
    });

    inv.history.push({
      id: this.nextUid('ARH'),
      date: params.date,
      refNo,
      actionType: 'RECOVERY',
      description: 'Reaktivasi piutang terhapus & penerimaan kas pelunasan',
      calculationDetail: preview.formulaText,
      amount: amt
    });

    this.save();
    return { receivable: inv, journalEntry };
  }

  // =====================================================================
  // EXCEL EXPORT DATASET BUILDERS (BUKU BESAR & MUTASI PERSEDIAAN/HPP)
  // =====================================================================

  public getExportDateBounds(): { minDate: string; maxDate: string } {
    const dates: string[] = [];
    for (const je of this.data.journalEntries || []) {
      if (je.date) dates.push(je.date);
    }
    for (const mov of this.data.inventoryMovements || []) {
      if (mov.date) dates.push(mov.date);
    }
    if (dates.length === 0) {
      const today = new Date().toISOString().split('T')[0];
      return { minDate: today, maxDate: today };
    }
    dates.sort();
    return {
      minDate: dates[0],
      maxDate: dates[dates.length - 1],
    };
  }

  public getTxMetaForJournal(je: JournalEntry): {
    tp: Exclude<ExcelTxTypeFilter, 'ALL'>;
    deptNo: string;
    projectNo: string;
  } {
    const ref = (je.refNo || '').toUpperCase();
    const memoLower = (je.memo || '').toLowerCase();

    let tp: Exclude<ExcelTxTypeFilter, 'ALL'> = 'JU';
    if (ref.startsWith('INV-')) tp = 'PJ';
    else if (ref.startsWith('PO-') || ref.startsWith('BTH-') || ref.startsWith('STK-') || ref.startsWith('RST-')) tp = 'PB';
    else if (ref.startsWith('BYR-AP') || ref.startsWith('AP-')) tp = 'AP';
    else if (ref.startsWith('AJP-') || ref.startsWith('CKP-')) tp = 'AJP';
    else if (ref.startsWith('BBN-AST')) tp = 'AST';
    else if (ref.startsWith('BBN-')) tp = 'BB';
    else if (ref.startsWith('KK-') || ref.startsWith('VCH-KK') || ref.startsWith('RPL-KK')) tp = 'KK';
    else if (ref.startsWith('AR-') || ref.startsWith('BYR-AR') || ref.startsWith('HPS-AR') || ref.startsWith('REC-AR')) tp = 'AR';
    else if (
      ref.startsWith('AST-') ||
      ref.startsWith('DEP-') ||
      ref.startsWith('DPL-') ||
      ref.startsWith('AMR-') ||
      ref.startsWith('IMP-') ||
      ref.startsWith('DSP-') ||
      ref.startsWith('LNS-') ||
      ref.startsWith('POLIS-') ||
      ref.includes('ASET')
    ) {
      tp = 'AST';
    } else if (ref.startsWith('MOD-') || ref.startsWith('CAP-') || ref.startsWith('MODAL')) {
      tp = 'MD';
    } else if (memoLower.includes('penjualan') && !memoLower.includes('kredit')) {
      tp = 'PJ';
    } else if (memoLower.includes('restock') || memoLower.includes('pembelian stok')) {
      tp = 'PB';
    }

    let deptNo = 'KEU';
    if (tp === 'PJ' || tp === 'AR') deptNo = 'TOKO';
    else if (tp === 'PB' || tp === 'AP') deptNo = 'GUDANG';
    else if (tp === 'AST') deptNo = 'ASET';
    else if (tp === 'KK') deptNo = 'KASIR';
    if (memoLower.includes('cuci') || memoLower.includes('workshop') || memoLower.includes('suede') || memoLower.includes('repaint')) {
      deptNo = 'WORKSHOP';
    }

    let projectNo = '-';
    if (memoLower.includes('cuci') || memoLower.includes('repaint') || memoLower.includes('unyellow')) {
      projectNo = 'PRJ-CUCI';
    } else if (tp === 'AST') {
      projectNo = 'PRJ-ASET';
    } else if (tp === 'PJ' || tp === 'AR') {
      projectNo = 'PRJ-RETAIL';
    } else if (tp === 'PB' || tp === 'AP') {
      projectNo = 'PRJ-STOK';
    }

    return { tp, deptNo, projectNo };
  }

  public buildGeneralLedgerExportDataset(
    options: ExcelExportFilterOptions,
    language: 'id' | 'en' = 'id'
  ): GeneralLedgerExportDataset {
    const start = options.startDate || '1900-01-01';
    const end = options.endDate || '2999-12-31';

    const sortedJournals = [...(this.data.journalEntries || [])].sort(
      (a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id)
    );

    const accounts = [...(this.data.chartOfAccounts || [])];
    // Ensure any ad-hoc account codes used in journals also appear
    const knownCodes = new Set(accounts.map((a) => a.code));
    for (const je of sortedJournals) {
      for (const line of je.lines) {
        if (!knownCodes.has(line.accountCode)) {
          knownCodes.add(line.accountCode);
          accounts.push({
            code: line.accountCode,
            name: line.accountName || line.accountCode,
            type: 'ASSET',
            normal: 'DEBIT',
          });
        }
      }
    }
    accounts.sort((a, b) => a.code.localeCompare(b.code));

    const targetAccounts =
      options.accountScope === 'ALL' || options.accountScope === 'ACTIVE'
        ? accounts
        : accounts.filter((a) => a.code === options.accountScope);

    const blocks: LedgerExportAccountBlock[] = [];
    let grandTotalMutationDebit = 0;
    let grandTotalMutationCredit = 0;

    for (const acc of targetAccounts) {
      let preDebit = 0;
      let preCredit = 0;
      const rows: LedgerExportTxRow[] = [];
      let totalMutationDebit = 0;
      let totalMutationCredit = 0;

      for (const je of sortedJournals) {
        const matchingLines = je.lines.filter((l) => l.accountCode === acc.code);
        if (matchingLines.length === 0) continue;

        if (je.date < start) {
          for (const line of matchingLines) {
            preDebit += line.debit || 0;
            preCredit += line.credit || 0;
          }
          continue;
        }

        if (je.date > end) continue;

        const meta = this.getTxMetaForJournal(je);
        if (options.txType !== 'ALL' && meta.tp !== options.txType) {
          continue;
        }

        for (const line of matchingLines) {
          const debit = line.debit || 0;
          const credit = line.credit || 0;
          totalMutationDebit += debit;
          totalMutationCredit += credit;
          rows.push({
            date: je.date,
            tp: meta.tp,
            refNo: je.refNo || je.id,
            description: je.memo || acc.name,
            deptNo: meta.deptNo,
            debit,
            credit,
            projectNo: meta.projectNo,
            createdBy: je.createdByName
              ? `${je.createdByName} (${formatUserRoleLabel(je.createdByRole)})`
              : '-',
          });
        }
      }

      const preNet = preDebit - preCredit;
      const openingDebit = preNet > 0 ? preNet : 0;
      const openingCredit = preNet < 0 ? Math.abs(preNet) : 0;

      if (
        options.accountScope === 'ACTIVE' &&
        openingDebit === 0 &&
        openingCredit === 0 &&
        rows.length === 0
      ) {
        continue;
      }

      const netMutation = totalMutationDebit - totalMutationCredit;
      const endingNet = preNet + netMutation;
      const endingDebit = endingNet > 0 ? endingNet : 0;
      const endingCredit = endingNet < 0 ? Math.abs(endingNet) : 0;

      grandTotalMutationDebit += totalMutationDebit;
      grandTotalMutationCredit += totalMutationCredit;

      blocks.push({
        accountCode: acc.code,
        accountName: acc.name,
        normal: acc.normal,
        openingDebit,
        openingCredit,
        rows,
        totalMutationDebit,
        totalMutationCredit,
        endingDebit,
        endingCredit,
        netMutation,
      });
    }

    const now = new Date();
    const pad2 = (n: number) => String(n).padStart(2, '0');
    const extractedAt = `${pad2(now.getDate())}/${pad2(now.getMonth() + 1)}/${now.getFullYear()} ${pad2(now.getHours())}:${pad2(now.getMinutes())}:${pad2(now.getSeconds())}`;

    return {
      title: language === 'id' ? 'Buku Besar - Standar' : 'General Ledger - Standard',
      entityName: 'STEPLAB',
      periodLabel: `${formatDate(start)} s/d ${formatDate(end)}`,
      extractedAt,
      startDate: start,
      endDate: end,
      blocks,
      grandTotalMutationDebit,
      grandTotalMutationCredit,
      grandNetMutation: grandTotalMutationDebit - grandTotalMutationCredit,
    };
  }

  public buildInventoryCogsExportDataset(
    options: ExcelExportFilterOptions,
    language: 'id' | 'en' = 'id'
  ): InventoryCogsExportDataset {
    const start = options.startDate || '1900-01-01';
    const end = options.endDate || '2999-12-31';
    const productMap = new Map((this.data.products || []).map((p) => [p.id, p]));
    const batchMap = new Map((this.data.inventoryBatches || []).map((b) => [b.id, b]));

    const sortedMovements = [...(this.data.inventoryMovements || [])].sort(
      (a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id)
    );

    const filteredMovements =
      options.productId === 'ALL'
        ? sortedMovements
        : sortedMovements.filter((m) => m.productId === options.productId);

    const isInMove = (t: string) => t === 'IN_PURCHASE' || t === 'IN_RETURN_SALE';

    let runningQty = 0;
    let runningCost = 0;

    for (const mov of filteredMovements) {
      if (mov.date < start) {
        if (isInMove(mov.type)) {
          runningQty += mov.qty;
          runningCost += mov.totalCost;
        } else {
          runningQty -= mov.qty;
          runningCost -= mov.totalCost;
        }
      }
    }

    const openingQty = runningQty;
    const openingTotalCost = runningCost;
    const openingUnitCost = openingQty > 0 ? openingTotalCost / openingQty : 0;

    const rows: InventoryMutationExportRow[] = [];
    let totalPurchaseQty = 0;
    let totalPurchaseCost = 0;
    let totalCogsQty = 0;
    let totalCogsCost = 0;

    for (const mov of filteredMovements) {
      if (mov.date < start || mov.date > end) continue;

      const tp: 'PB' | 'PJ' =
        mov.type === 'IN_PURCHASE' || mov.type === 'OUT_RETURN_PURCHASE' ? 'PB' : 'PJ';
      if (options.txType !== 'ALL' && options.txType !== tp) {
        if (isInMove(mov.type)) {
          runningQty += mov.qty;
          runningCost += mov.totalCost;
        } else {
          runningQty -= mov.qty;
          runningCost -= mov.totalCost;
        }
        continue;
      }

      const prod = productMap.get(mov.productId);
      const batch = batchMap.get(mov.batchId);
      const unitCost = mov.unitCost ?? (mov.qty > 0 ? mov.totalCost / mov.qty : 0);

      let purchaseQty = 0;
      let purchaseUnitCost = 0;
      let purchaseTotalCost = 0;
      let cogsQty = 0;
      let cogsUnitCost = 0;
      let cogsTotalCost = 0;

      if (mov.type === 'IN_PURCHASE') {
        purchaseQty = mov.qty;
        purchaseUnitCost = unitCost;
        purchaseTotalCost = mov.totalCost;
        totalPurchaseQty += mov.qty;
        totalPurchaseCost += mov.totalCost;
        runningQty += mov.qty;
        runningCost += mov.totalCost;
      } else if (mov.type === 'OUT_RETURN_PURCHASE') {
        purchaseQty = -mov.qty;
        purchaseUnitCost = unitCost;
        purchaseTotalCost = -mov.totalCost;
        totalPurchaseQty -= mov.qty;
        totalPurchaseCost -= mov.totalCost;
        runningQty -= mov.qty;
        runningCost -= mov.totalCost;
      } else if (mov.type === 'IN_RETURN_SALE') {
        cogsQty = -mov.qty;
        cogsUnitCost = unitCost;
        cogsTotalCost = -mov.totalCost;
        totalCogsQty -= mov.qty;
        totalCogsCost -= mov.totalCost;
        runningQty += mov.qty;
        runningCost += mov.totalCost;
      } else {
        cogsQty = mov.qty;
        cogsUnitCost = unitCost;
        cogsTotalCost = mov.totalCost;
        totalCogsQty += mov.qty;
        totalCogsCost += mov.totalCost;
        runningQty -= mov.qty;
        runningCost -= mov.totalCost;
      }

      const stockQty = Math.max(0, runningQty);
      const stockTotalCost = Math.max(0, runningCost);
      const stockUnitCost = stockQty > 0 ? stockTotalCost / stockQty : 0;

      rows.push({
        date: mov.date,
        tp,
        refNo: mov.refNo,
        productId: mov.productId,
        productName: prod?.name || mov.productId,
        batchCode: mov.batchCode || batch?.batchCode || mov.batchId,
        purchaseQty,
        purchaseUnitCost,
        purchaseTotalCost,
        cogsQty,
        cogsUnitCost,
        cogsTotalCost,
        stockQty,
        stockUnitCost,
        stockTotalCost,
      });
    }

    const endingQty = Math.max(0, runningQty);
    const endingTotalCost = Math.max(0, runningCost);
    const endingUnitCost = endingQty > 0 ? endingTotalCost / endingQty : 0;

    const selectedProd = productMap.get(options.productId);

    return {
      title:
        language === 'id'
          ? 'Rincian Mutasi Persediaan & Harga Pokok Penjualan (Perpetual)'
          : 'Inventory & Cost of Goods Sold (COGS) Movement Ledger (Perpetual)',
      periodLabel: `${formatDate(start)} s/d ${formatDate(end)}`,
      productScopeLabel:
        options.productId === 'ALL'
          ? language === 'id'
            ? 'Semua Produk (Sepatu, Sendal, Sol & Printilan)'
            : 'All Products (Footwear, Sandals, Soles & Accessories)'
          : `${selectedProd?.sku || ''} · ${selectedProd?.name || options.productId}`,
      openingQty,
      openingUnitCost,
      openingTotalCost,
      rows,
      totalPurchaseQty,
      totalPurchaseCost,
      totalCogsQty,
      totalCogsCost,
      endingQty,
      endingUnitCost,
      endingTotalCost,
    };
  }

  // =====================================================================
  // FIFO INVENTORY CARD & MULTI-LAYER CALCULATOR ENGINE
  // =====================================================================

  public getErpFifoEventsForProduct(productId: string): FIFOCardEvent[] {
    const movs = (this.data.inventoryMovements || [])
      .filter((m) => m.productId === productId)
      .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));

    const batchMap = new Map((this.data.inventoryBatches || []).map((b) => [b.id, b]));
    const events: FIFOCardEvent[] = [];

    for (const m of movs) {
      const batch = batchMap.get(m.batchId);
      const unitCost = m.unitCost ?? (m.qty > 0 ? m.totalCost / m.qty : (batch?.unitCost || 0));
      if (m.type === 'IN_PURCHASE') {
        events.push({
          id: m.id,
          date: m.date,
          type: 'PURCHASE',
          refNo: m.refNo,
          qty: m.qty,
          unitCost,
          batchCode: m.batchCode || batch?.batchCode,
          note: batch?.supplier ? `Masuk (${m.batchCode || batch.batchCode} · ${batch.supplier})` : `Pembelian (${m.batchCode || batch?.batchCode || m.batchId})`,
          isSimulated: false,
        });
      } else if (m.type === 'OUT_RETURN_PURCHASE') {
        events.push({
          id: m.id,
          date: m.date,
          type: 'PURCHASE_RETURN',
          refNo: m.refNo,
          qty: m.qty,
          unitCost,
          batchCode: m.batchCode || batch?.batchCode,
          note: `Retur Pembelian (${m.batchCode || batch?.batchCode || m.batchId})`,
          isSimulated: false,
        });
      } else if (m.type === 'IN_RETURN_SALE') {
        events.push({
          id: m.id,
          date: m.date,
          type: 'SALES_RETURN',
          refNo: m.refNo,
          qty: m.qty,
          unitCost,
          batchCode: m.batchCode || batch?.batchCode,
          note: `Retur Penjualan (${m.batchCode || batch?.batchCode || m.batchId})`,
          isSimulated: false,
        });
      } else {
        // Group OUT_SALE movements sharing same date + refNo into a single logical sale event
        const existing = events.find(
          (e) => e.type === 'SALE' && e.date === m.date && e.refNo === m.refNo && !e.isSimulated
        );
        if (existing) {
          existing.qty += m.qty;
        } else {
          events.push({
            id: m.id,
            date: m.date,
            type: 'SALE',
            refNo: m.refNo,
            qty: m.qty,
            unitCost: 0,
            batchCode: m.batchCode || batch?.batchCode,
            note: `Penjualan (${m.refNo})`,
            isSimulated: false,
          });
        }
      }
    }

    return events;
  }

  public computeFifoCard(params: {
    productId: string;
    events: FIFOCardEvent[];
    startDate?: string;
    endDate?: string;
  }): FIFOCardResult {
    const prod = (this.data.products || []).find((p) => p.id === params.productId);
    const start = params.startDate || '1900-01-01';
    const end = params.endDate || '2999-12-31';

    const typeRank = (t: FIFOCardEvent['type']) =>
      t === 'PURCHASE' ? 0 : t === 'SALES_RETURN' ? 1 : t === 'PURCHASE_RETURN' ? 2 : 3;

    // Sort chronologically: by date asc, and on the same date process inbound before outbound
    const sorted = [...params.events].sort((a, b) => {
      const cmp = a.date.localeCompare(b.date);
      if (cmp !== 0) return cmp;
      const rankDiff = typeRank(a.type) - typeRank(b.type);
      if (rankDiff !== 0) return rankDiff;
      return a.id.localeCompare(b.id);
    });

    const queue: FIFOCardLayer[] = [];
    const validationErrors: string[] = [];

    const cloneLayers = (layers: FIFOCardLayer[]): FIFOCardLayer[] =>
      layers.filter((l) => l.qty > 0).map((l) => ({ ...l }));

    const applyReturnOutPurchase = (ev: FIFOCardEvent) => {
      let need = ev.qty;
      const targetLayer = ev.batchCode
        ? queue.find((l) => l.qty > 0 && l.batchRef.includes(ev.batchCode!))
        : undefined;
      if (targetLayer) {
        const take = Math.min(targetLayer.qty, need);
        targetLayer.qty -= take;
        targetLayer.totalCost = Math.round(targetLayer.qty * targetLayer.unitCost);
        need -= take;
      }
      for (let i = queue.length - 1; i >= 0 && need > 0; i--) {
        const l = queue[i];
        if (l.qty <= 0) continue;
        const take = Math.min(l.qty, need);
        l.qty -= take;
        l.totalCost = Math.round(l.qty * l.unitCost);
        need -= take;
      }
    };

    // 1. Process events strictly before startDate into opening FIFO queue
    for (const ev of sorted) {
      if (ev.date >= start) break;
      if (ev.type === 'PURCHASE' || ev.type === 'SALES_RETURN') {
        if (ev.qty > 0) {
          queue.push({
            batchRef: ev.batchCode ? `${ev.refNo} (${ev.batchCode})` : ev.refNo || ev.id,
            date: ev.date,
            qty: ev.qty,
            unitCost: ev.unitCost,
            totalCost: Math.round(ev.qty * ev.unitCost),
          });
        }
      } else if (ev.type === 'PURCHASE_RETURN') {
        applyReturnOutPurchase(ev);
      } else {
        let need = ev.qty;
        for (const layer of queue) {
          if (need <= 0) break;
          if (layer.qty <= 0) continue;
          const take = Math.min(layer.qty, need);
          layer.qty -= take;
          layer.totalCost = Math.round(layer.qty * layer.unitCost);
          need -= take;
        }
        if (need > 0) {
          validationErrors.push(
            `${formatDate(ev.date)} (${ev.refNo}): Penjualan sebelum periode awal kekurangan ${need} unit.`
          );
        }
      }
    }

    const openingLayers = cloneLayers(queue);
    const openingQty = openingLayers.reduce((s, l) => s + l.qty, 0);
    const openingValue = openingLayers.reduce((s, l) => s + l.totalCost, 0);

    const blocks: FIFOCardEventBlock[] = [];
    const flatRows: FIFOCardFlatRow[] = [];

    if (openingLayers.length > 0) {
      blocks.push({
        eventId: 'OPENING-BALANCE',
        date: start,
        type: 'OPENING',
        refNo: 'SALDO-AWAL',
        note: 'Saldo Awal Persediaan (FIFO)',
        isSimulated: false,
        cogsLayers: [],
        remainingLayers: openingLayers,
        endingQtyAfter: openingQty,
        endingValueAfter: openingValue,
      });

      openingLayers.forEach((layer, idx) => {
        flatRows.push({
          rowKey: `OPEN-${idx}`,
          eventId: 'OPENING-BALANCE',
          isFirstSubRow: idx === 0,
          isSimulated: false,
          rowType: 'OPENING',
          date: idx === 0 ? start : '',
          refNo: idx === 0 ? 'SALDO-AWAL' : '',
          note: idx === 0 ? 'Saldo Awal Persediaan' : '',
          purchaseUnit: null,
          purchaseUnitCost: null,
          purchaseTotalCost: null,
          cogsUnit: null,
          cogsUnitCost: null,
          cogsTotalCost: null,
          stockUnit: layer.qty,
          stockUnitCost: layer.unitCost,
          stockTotalCost: layer.totalCost,
        });
      });
    }

    let totalPurchaseQty = 0;
    let totalPurchaseValue = 0;
    let totalCogsQty = 0;
    let totalCogsValue = 0;

    // 2. Process events inside [start, end]
    for (const ev of sorted) {
      if (ev.date < start || ev.date > end) continue;

      if (ev.type === 'PURCHASE') {
        const totalCost = Math.round(ev.qty * ev.unitCost);
        queue.push({
          batchRef: ev.batchCode ? `${ev.refNo} (${ev.batchCode})` : ev.refNo || ev.id,
          date: ev.date,
          qty: ev.qty,
          unitCost: ev.unitCost,
          totalCost,
        });
        totalPurchaseQty += ev.qty;
        totalPurchaseValue += totalCost;

        const remainingLayers = cloneLayers(queue);
        const endingQtyAfter = remainingLayers.reduce((s, l) => s + l.qty, 0);
        const endingValueAfter = remainingLayers.reduce((s, l) => s + l.totalCost, 0);

        blocks.push({
          eventId: ev.id,
          date: ev.date,
          type: 'PURCHASE',
          refNo: ev.refNo,
          note: ev.note || 'Pembelian Stok',
          isSimulated: Boolean(ev.isSimulated),
          purchase: {
            unit: ev.qty,
            unitCost: ev.unitCost,
            totalCost,
          },
          cogsLayers: [],
          remainingLayers,
          endingQtyAfter,
          endingValueAfter,
        });

        const subRows = Math.max(1, remainingLayers.length);
        for (let i = 0; i < subRows; i++) {
          const stk = remainingLayers[i];
          flatRows.push({
            rowKey: `${ev.id}-P-${i}`,
            eventId: ev.id,
            isFirstSubRow: i === 0,
            isSimulated: Boolean(ev.isSimulated),
            rowType: 'PURCHASE',
            date: i === 0 ? ev.date : '',
            refNo: i === 0 ? ev.refNo : '',
            note: i === 0 ? ev.note || 'Pembelian Stok' : '',
            purchaseUnit: i === 0 ? ev.qty : null,
            purchaseUnitCost: i === 0 ? ev.unitCost : null,
            purchaseTotalCost: i === 0 ? totalCost : null,
            cogsUnit: null,
            cogsUnitCost: null,
            cogsTotalCost: null,
            stockUnit: stk ? stk.qty : 0,
            stockUnitCost: stk ? stk.unitCost : 0,
            stockTotalCost: stk ? stk.totalCost : 0,
          });
        }
      } else if (ev.type === 'SALES_RETURN') {
        const totalCost = Math.round(ev.qty * ev.unitCost);
        queue.push({
          batchRef: ev.batchCode ? `${ev.refNo} (${ev.batchCode})` : ev.refNo || ev.id,
          date: ev.date,
          qty: ev.qty,
          unitCost: ev.unitCost,
          totalCost,
        });
        totalCogsQty -= ev.qty;
        totalCogsValue -= totalCost;

        const remainingLayers = cloneLayers(queue);
        const endingQtyAfter = remainingLayers.reduce((s, l) => s + l.qty, 0);
        const endingValueAfter = remainingLayers.reduce((s, l) => s + l.totalCost, 0);

        blocks.push({
          eventId: ev.id,
          date: ev.date,
          type: 'SALES_RETURN',
          refNo: ev.refNo,
          note: ev.note || 'Retur Penjualan',
          isSimulated: Boolean(ev.isSimulated),
          cogsLayers: [
            {
              batchRef: ev.batchCode || ev.refNo,
              date: ev.date,
              qty: -ev.qty,
              unitCost: ev.unitCost,
              totalCost: -totalCost,
            },
          ],
          remainingLayers,
          endingQtyAfter,
          endingValueAfter,
        });

        const subRows = Math.max(1, remainingLayers.length);
        for (let i = 0; i < subRows; i++) {
          const stk = remainingLayers[i];
          flatRows.push({
            rowKey: `${ev.id}-SR-${i}`,
            eventId: ev.id,
            isFirstSubRow: i === 0,
            isSimulated: Boolean(ev.isSimulated),
            rowType: 'SALES_RETURN',
            date: i === 0 ? ev.date : '',
            refNo: i === 0 ? ev.refNo : '',
            note: i === 0 ? ev.note || 'Retur Penjualan' : '',
            purchaseUnit: null,
            purchaseUnitCost: null,
            purchaseTotalCost: null,
            cogsUnit: i === 0 ? -ev.qty : null,
            cogsUnitCost: i === 0 ? ev.unitCost : null,
            cogsTotalCost: i === 0 ? -totalCost : null,
            stockUnit: stk ? stk.qty : 0,
            stockUnitCost: stk ? stk.unitCost : 0,
            stockTotalCost: stk ? stk.totalCost : 0,
          });
        }
      } else if (ev.type === 'PURCHASE_RETURN') {
        const totalCost = Math.round(ev.qty * ev.unitCost);
        applyReturnOutPurchase(ev);
        totalPurchaseQty -= ev.qty;
        totalPurchaseValue -= totalCost;

        const remainingLayers = cloneLayers(queue);
        const endingQtyAfter = remainingLayers.reduce((s, l) => s + l.qty, 0);
        const endingValueAfter = remainingLayers.reduce((s, l) => s + l.totalCost, 0);

        blocks.push({
          eventId: ev.id,
          date: ev.date,
          type: 'PURCHASE_RETURN',
          refNo: ev.refNo,
          note: ev.note || 'Retur Pembelian',
          isSimulated: Boolean(ev.isSimulated),
          purchase: {
            unit: -ev.qty,
            unitCost: ev.unitCost,
            totalCost: -totalCost,
          },
          cogsLayers: [],
          remainingLayers,
          endingQtyAfter,
          endingValueAfter,
        });

        const subRows = Math.max(1, remainingLayers.length);
        for (let i = 0; i < subRows; i++) {
          const stk = remainingLayers[i];
          flatRows.push({
            rowKey: `${ev.id}-PR-${i}`,
            eventId: ev.id,
            isFirstSubRow: i === 0,
            isSimulated: Boolean(ev.isSimulated),
            rowType: 'PURCHASE_RETURN',
            date: i === 0 ? ev.date : '',
            refNo: i === 0 ? ev.refNo : '',
            note: i === 0 ? ev.note || 'Retur Pembelian' : '',
            purchaseUnit: i === 0 ? -ev.qty : null,
            purchaseUnitCost: i === 0 ? ev.unitCost : null,
            purchaseTotalCost: i === 0 ? -totalCost : null,
            cogsUnit: null,
            cogsUnitCost: null,
            cogsTotalCost: null,
            stockUnit: stk ? stk.qty : 0,
            stockUnitCost: stk ? stk.unitCost : 0,
            stockTotalCost: stk ? stk.totalCost : 0,
          });
        }
      } else {
        // SALE: consume oldest active layers first
        const availableBefore = queue.reduce((s, l) => s + l.qty, 0);
        let need = ev.qty;
        const cogsLayers: FIFOCardLayer[] = [];

        for (const layer of queue) {
          if (need <= 0) break;
          if (layer.qty <= 0) continue;
          const take = Math.min(layer.qty, need);
          const takenCost = Math.round(take * layer.unitCost);
          cogsLayers.push({
            batchRef: layer.batchRef,
            date: layer.date,
            qty: take,
            unitCost: layer.unitCost,
            totalCost: takenCost,
          });
          layer.qty -= take;
          layer.totalCost = Math.round(layer.qty * layer.unitCost);
          need -= take;
          totalCogsQty += take;
          totalCogsValue += takenCost;
        }

        let shortfallQty: number | undefined;
        let errorMessage: string | undefined;
        if (need > 0) {
          shortfallQty = need;
          errorMessage = `Stok tidak mencukupi pada ${formatDate(ev.date)} (${ev.refNo}): diminta ${ev.qty} unit, tersedia ${availableBefore} unit (kurang ${need} unit).`;
          validationErrors.push(errorMessage);
        }

        const remainingLayers = cloneLayers(queue);
        const endingQtyAfter = remainingLayers.reduce((s, l) => s + l.qty, 0);
        const endingValueAfter = remainingLayers.reduce((s, l) => s + l.totalCost, 0);

        blocks.push({
          eventId: ev.id,
          date: ev.date,
          type: 'SALE',
          refNo: ev.refNo,
          note: ev.note || 'Penjualan (HPP FIFO)',
          isSimulated: Boolean(ev.isSimulated),
          cogsLayers,
          remainingLayers,
          endingQtyAfter,
          endingValueAfter,
          shortfallQty,
          errorMessage,
        });

        const subRows = Math.max(cogsLayers.length, remainingLayers.length, 1);
        for (let i = 0; i < subRows; i++) {
          const cogs = cogsLayers[i];
          const stk = remainingLayers[i];
          const showEmptyStock = i === 0 && remainingLayers.length === 0;
          flatRows.push({
            rowKey: `${ev.id}-S-${i}`,
            eventId: ev.id,
            isFirstSubRow: i === 0,
            isSimulated: Boolean(ev.isSimulated),
            rowType: 'SALE',
            date: i === 0 ? ev.date : '',
            refNo: i === 0 ? ev.refNo : '',
            note: i === 0 ? ev.note || 'Penjualan (HPP FIFO)' : '',
            purchaseUnit: null,
            purchaseUnitCost: null,
            purchaseTotalCost: null,
            cogsUnit: cogs ? cogs.qty : null,
            cogsUnitCost: cogs ? cogs.unitCost : null,
            cogsTotalCost: cogs ? cogs.totalCost : null,
            stockUnit: stk ? stk.qty : showEmptyStock ? 0 : null,
            stockUnitCost: stk ? stk.unitCost : showEmptyStock ? 0 : null,
            stockTotalCost: stk ? stk.totalCost : showEmptyStock ? 0 : null,
            hasShortfall: Boolean(shortfallQty && i === 0),
          });
        }
      }
    }

    const endingLayers = cloneLayers(queue);
    const endingQty = endingLayers.reduce((s, l) => s + l.qty, 0);
    const endingValue = endingLayers.reduce((s, l) => s + l.totalCost, 0);

    return {
      productId: params.productId,
      productName: prod?.name || params.productId,
      productSku: prod?.sku || '-',
      productUnit: prod?.unit || 'Unit',
      valuationMethod: prod?.valuationMethod || 'FIFO',
      startDate: start,
      endDate: end,
      openingQty,
      openingValue,
      openingLayers,
      blocks,
      flatRows,
      totalPurchaseQty,
      totalPurchaseValue,
      totalCogsQty,
      totalCogsValue,
      endingQty,
      endingValue,
      endingLayers,
      validationErrors,
    };
  }

  // =====================================================================
  // CHART OF ACCOUNTS (BAGAN AKUN), CATEGORIES & MANUAL GENERAL JOURNAL
  // =====================================================================

  public getAccountCategories(): AccountCategory[] {
    if (!this.data.accountCategories || this.data.accountCategories.length === 0) {
      this.data.accountCategories = getDefaultAccountCategories();
    }
    return [...this.data.accountCategories];
  }

  public getAccountTransactionCount(accountCode: string): number {
    let count = 0;
    for (const je of this.data.journalEntries) {
      if (je.lines.some((l) => l.accountCode === accountCode)) {
        count++;
      }
    }
    return count;
  }

  public suggestNextAccountCode(categoryId: string): string {
    const categories = this.getAccountCategories();
    const cat = categories.find((c) => c.id === categoryId) || categories[0];
    const prefix = (cat?.prefix || '1-1').trim();
    const existing = new Set(this.data.chartOfAccounts.map((a) => a.code));

    // For standard X-Y prefixes (e.g. 1-1, 1-2, 2-1, 6-1, 7-1), generate X-Y001..X-Y999
    if (/^\d+-\d$/.test(prefix)) {
      let maxSuffix = 0;
      for (const acc of this.data.chartOfAccounts) {
        if (acc.code.startsWith(prefix) && /^\d+-\d{4}$/.test(acc.code)) {
          const tail = parseInt(acc.code.slice(prefix.length), 10);
          // For 1-2 keep 1-20xx natural sequence separate from 1-22xx / 1-23xx unless exhausted
          if (prefix === '1-2' && tail >= 200) continue;
          if (!isNaN(tail) && tail > maxSuffix) maxSuffix = tail;
        }
      }
      let next = maxSuffix + 1;
      let candidate = `${prefix}${String(next).padStart(3, '0')}`;
      while (existing.has(candidate)) {
        next++;
        candidate = `${prefix}${String(next).padStart(3, '0')}`;
      }
      return candidate;
    }

    // Generic prefix fallback (e.g., 1-10 or 7)
    const normalizedPrefix = prefix.includes('-') ? prefix : `${prefix}-1`;
    let seq = 1;
    let candidate = `${normalizedPrefix}${String(seq).padStart(3, '0')}`;
    while (existing.has(candidate)) {
      seq++;
      candidate = `${normalizedPrefix}${String(seq).padStart(3, '0')}`;
    }
    return candidate;
  }

  public addAccountCategory(params: {
    name: string;
    nameEn?: string;
    prefix: string;
    baseType: AccountType;
    reportPosition: ReportPosition;
    defaultNormal: NormalBalance;
  }): AccountCategory {
    this.assertPermission('MANAGE_COA', 'Tambah Kategori Bagan Akun (COA)');
    const cleanName = params.name.trim();
    const cleanPrefix = params.prefix.trim();
    if (!cleanName) {
      throw new Error('Nama kategori akun wajib diisi.');
    }
    if (!cleanPrefix || !/^\d+(-\d+)?$/.test(cleanPrefix)) {
      throw new Error('Kode awalan (prefix) kategori harus berupa angka atau format X-Y (contoh: 1-3 atau 6-2).');
    }
    const categories = this.getAccountCategories();
    if (categories.some((c) => c.name.toLowerCase() === cleanName.toLowerCase())) {
      throw new Error(`Kategori dengan nama "${cleanName}" sudah ada.`);
    }
    if (categories.some((c) => c.prefix === cleanPrefix)) {
      throw new Error(`Kode awalan "${cleanPrefix}" sudah digunakan oleh kategori lain.`);
    }

    const newCat: AccountCategory = {
      id: `CAT_${Date.now().toString().slice(-6)}`,
      name: cleanName,
      nameEn: params.nameEn?.trim() || cleanName,
      prefix: cleanPrefix,
      baseType: params.baseType,
      reportPosition: params.reportPosition,
      defaultNormal: params.defaultNormal,
      isSystem: false,
    };

    if (!this.data.accountCategories) {
      this.data.accountCategories = getDefaultAccountCategories();
    }
    this.data.accountCategories.push(newCat);
    this.save();
    return newCat;
  }

  public previewCreateAccount(params: {
    code: string;
    name: string;
    categoryId: string;
    normal: NormalBalance;
    description?: string;
    openingBalance?: number;
    openingOffsetMode?: 'AUTO' | 'MANUAL';
    offsetAccountCode?: string;
    openingDate?: string;
  }): JournalConfirmationPreview {
    const code = params.code.trim();
    const name = params.name.trim();
    if (!code) {
      throw new Error('Kode akun wajib diisi (contoh: 1-1009).');
    }
    if (!/^\d+(-\d+)+$/.test(code)) {
      throw new Error('Format kode akun harus mengikuti pola X-XXXX (contoh: 1-1009 atau 6-1016).');
    }
    if (!name) {
      throw new Error('Nama akun wajib diisi.');
    }
    if (this.data.chartOfAccounts.some((a) => a.code.toLowerCase() === code.toLowerCase())) {
      throw new Error(`Kode akun "${code}" sudah terdaftar di Bagan Akun. Gunakan kode yang unik.`);
    }

    const categories = this.getAccountCategories();
    const category = categories.find((c) => c.id === params.categoryId);
    if (!category) {
      throw new Error('Kategori akun yang dipilih tidak valid.');
    }

    const openingAmt = Math.round(Number(params.openingBalance) || 0);
    if (openingAmt < 0) {
      throw new Error('Saldo awal tidak boleh bernilai negatif.');
    }

    const journalLines: JournalLine[] = [];
    const offsetMode = params.openingOffsetMode || 'AUTO';
    let offsetLabel = '-';

    if (openingAmt > 0) {
      const offsetCode = offsetMode === 'AUTO' ? '3-1004' : (params.offsetAccountCode || '');
      const offsetAcc = this.data.chartOfAccounts.find((a) => a.code === offsetCode);
      if (!offsetAcc) {
        throw new Error('Akun lawan penyeimbang saldo awal wajib dipilih.');
      }
      if (offsetAcc.code === code) {
        throw new Error('Akun lawan penyeimbang tidak boleh sama dengan akun baru.');
      }
      offsetLabel = `${offsetAcc.code} · ${offsetAcc.name}`;

      if (params.normal === 'DEBIT') {
        journalLines.push({ accountCode: code, accountName: name, debit: openingAmt, credit: 0 });
        journalLines.push({ accountCode: offsetAcc.code, accountName: offsetAcc.name, debit: 0, credit: openingAmt });
      } else {
        journalLines.push({ accountCode: offsetAcc.code, accountName: offsetAcc.name, debit: openingAmt, credit: 0 });
        journalLines.push({ accountCode: code, accountName: name, debit: 0, credit: openingAmt });
      }
    }

    return {
      title: 'Konfirmasi Penambahan Akun Baru ke Bagan Akun (COA)',
      subtitle: `${code} · ${name}`,
      summaryRows: [
        { label: 'Kode Akun Baru', value: code, highlight: true },
        { label: 'Nama Akun', value: name, highlight: true },
        { label: 'Kategori Akun', value: `${category.name} (${category.baseType})` },
        {
          label: 'Posisi Laporan',
          value: category.reportPosition === 'BALANCE_SHEET' ? 'Laporan Posisi Keuangan (Neraca)' : 'Laporan Laba Rugi',
        },
        { label: 'Saldo Normal', value: params.normal === 'DEBIT' ? 'Debet' : 'Kredit' },
        { label: 'Saldo Awal', value: openingAmt > 0 ? formatRupiah(openingAmt) : 'Rp 0 (Tanpa Saldo Awal)' },
        ...(openingAmt > 0
          ? [
              {
                label: 'Penyeimbang Neraca',
                value: offsetMode === 'AUTO' ? `Otomatis (${offsetLabel})` : `Manual (${offsetLabel})`,
              },
            ]
          : []),
      ],
      formulaText:
        openingAmt > 0
          ? `Jurnal saldo awal berimbang: ${params.normal === 'DEBIT' ? `Debit ${code}` : `Kredit ${code}`} sebesar ${formatRupiah(openingAmt)} dengan akun lawan ${offsetLabel}.`
          : 'Akun baru didaftarkan dengan saldo awal Rp 0 dan langsung tersedia di seluruh dropdown form transaksi, Buku Besar, dan Extract Excel.',
      journalLines,
    };
  }

  public createAccount(params: {
    code: string;
    name: string;
    categoryId: string;
    normal: NormalBalance;
    description?: string;
    openingBalance?: number;
    openingOffsetMode?: 'AUTO' | 'MANUAL';
    offsetAccountCode?: string;
    openingDate?: string;
  }): { account: Account; journalEntry?: JournalEntry } {
    this.assertPermission('MANAGE_COA', 'Tambah Akun Baru di Bagan Akun (COA)');
    const preview = this.previewCreateAccount(params);
    const categories = this.getAccountCategories();
    const category = categories.find((c) => c.id === params.categoryId)!;

    const newAccount: Account = {
      code: params.code.trim(),
      name: params.name.trim(),
      type: category.baseType,
      normal: params.normal,
      categoryId: category.id,
      description: params.description?.trim() || undefined,
      isActive: true,
      isSystem: false,
    };

    this.data.chartOfAccounts.push(newAccount);
    this.data.chartOfAccounts.sort((a, b) => a.code.localeCompare(b.code));

    let journalEntry: JournalEntry | undefined;
    if (preview.journalLines.length > 0) {
      const refNo = this.nextUid('COA-SA');
      journalEntry = this.pushJournalEntry({
        id: this.nextUid('JE-COA'),
        date: params.openingDate || new Date().toISOString().split('T')[0],
        refNo,
        memo: `Saldo Awal Akun Baru ${newAccount.code} · ${newAccount.name}`,
        lines: preview.journalLines,
      });
    }

    this.save();
    return { account: newAccount, journalEntry };
  }

  public updateAccount(params: {
    code: string;
    name: string;
    categoryId: string;
    normal: NormalBalance;
    description?: string;
    isActive: boolean;
  }): Account {
    this.assertPermission('MANAGE_COA', 'Ubah Akun di Bagan Akun (COA)');
    const idx = this.data.chartOfAccounts.findIndex((a) => a.code === params.code);
    if (idx === -1) {
      throw new Error(`Akun "${params.code}" tidak ditemukan.`);
    }
    const current = this.data.chartOfAccounts[idx];
    const cleanName = params.name.trim();
    if (!cleanName) {
      throw new Error('Nama akun tidak boleh kosong.');
    }
    const categories = this.getAccountCategories();
    const category = categories.find((c) => c.id === params.categoryId);
    if (!category) {
      throw new Error('Kategori akun tidak ditemukan.');
    }

    const txCount = this.getAccountTransactionCount(current.code);
    if (txCount > 0 && (category.baseType !== current.type || params.normal !== current.normal)) {
      throw new Error(
        `Akun ${current.code} sudah memiliki ${txCount} transaksi di Jurnal Umum. Tipe dasar dan saldo normal tidak dapat diubah untuk menjaga konsistensi Buku Besar.`
      );
    }

    const updated: Account = {
      ...current,
      name: cleanName,
      categoryId: category.id,
      type: txCount > 0 ? current.type : category.baseType,
      normal: txCount > 0 ? current.normal : params.normal,
      description: params.description?.trim() || undefined,
      isActive: params.isActive,
    };

    this.data.chartOfAccounts[idx] = updated;
    this.save();
    return updated;
  }

  public toggleAccountStatus(code: string): Account {
    this.assertPermission('MANAGE_COA', 'Aktif/Nonaktifkan Akun Bagan Akun (COA)');
    const acc = this.data.chartOfAccounts.find((a) => a.code === code);
    if (!acc) throw new Error(`Akun "${code}" tidak ditemukan.`);
    const coreAccounts = new Set(['1-1001', '1-1002', '1-1003', '1-1004', '3-1001', '4-1001', '5-1001']);
    if (acc.isActive !== false && coreAccounts.has(acc.code)) {
      throw new Error(`Akun inti sistem (${acc.code} · ${acc.name}) harus tetap aktif agar modul POS, Kasir & FIFO berjalan normal.`);
    }
    acc.isActive = acc.isActive === false;
    this.save();
    return acc;
  }

  public deleteUnusedAccount(code: string): void {
    this.assertPermission('MANAGE_COA', 'Hapus Akun Bagan Akun (COA)');
    const acc = this.data.chartOfAccounts.find((a) => a.code === code);
    if (!acc) throw new Error(`Akun "${code}" tidak ditemukan.`);
    if (acc.isSystem) {
      throw new Error(`Akun bawaan sistem (${acc.code}) dilindungi dan tidak dapat dihapus. Anda dapat menonaktifkannya jika tidak digunakan.`);
    }
    const txCount = this.getAccountTransactionCount(code);
    if (txCount > 0) {
      throw new Error(`Akun ${acc.code} sudah tercatat di ${txCount} jurnal transaksi sehingga tidak dapat dihapus. Gunakan opsi Nonaktifkan.`);
    }
    this.data.chartOfAccounts = this.data.chartOfAccounts.filter((a) => a.code !== code);
    this.save();
  }

  public previewManualJournal(params: {
    date: string;
    refNo?: string;
    memo: string;
    lines: { accountCode: string; debit: number; credit: number }[];
  }): JournalConfirmationPreview {
    if (!params.date) {
      throw new Error('Tanggal jurnal wajib diisi.');
    }
    if (!params.memo.trim()) {
      throw new Error('Keterangan / memo jurnal umum wajib diisi.');
    }
    const validLines = params.lines.filter((l) => (l.debit || 0) > 0 || (l.credit || 0) > 0);
    if (validLines.length < 2) {
      throw new Error('Jurnal umum membutuhkan minimal 2 baris akun (Debit dan Kredit).');
    }

    const journalLines: JournalLine[] = [];
    let totalDebit = 0;
    let totalCredit = 0;

    for (const l of validLines) {
      const acc = this.data.chartOfAccounts.find((a) => a.code === l.accountCode);
      if (!acc) {
        throw new Error(`Kode akun "${l.accountCode}" tidak ditemukan di Bagan Akun.`);
      }
      if (acc.isActive === false) {
        throw new Error(`Akun "${acc.code} · ${acc.name}" berstatus Nonaktif dan tidak dapat dipakai pada transaksi baru.`);
      }
      const d = Math.round(Number(l.debit) || 0);
      const c = Math.round(Number(l.credit) || 0);
      if (d < 0 || c < 0 || (d > 0 && c > 0)) {
        throw new Error(`Baris akun ${acc.code} hanya boleh mengisi sisi Debit ATAU Kredit saja.`);
      }
      totalDebit += d;
      totalCredit += c;
      journalLines.push({
        accountCode: acc.code,
        accountName: acc.name,
        debit: d,
        credit: c,
      });
    }

    if (totalDebit <= 0 || Math.abs(totalDebit - totalCredit) >= 1) {
      throw new Error(
        `Total Debit (${formatRupiah(totalDebit)}) harus sama dengan Total Kredit (${formatRupiah(totalCredit)}) dan lebih besar dari Rp 0.`
      );
    }

    const refNo = params.refNo?.trim() || this.nextUid('JU');
    return {
      title: 'Konfirmasi Posting Jurnal Umum Manual',
      subtitle: `Ref: ${refNo} · ${formatDate(params.date)}`,
      summaryRows: [
        { label: 'Tanggal Transaksi', value: formatDate(params.date) },
        { label: 'Nomor Referensi', value: refNo },
        { label: 'Jumlah Baris Akun', value: `${journalLines.length} baris` },
        { label: 'Total Debit & Kredit', value: formatRupiah(totalDebit), highlight: true },
        { label: 'Keterangan / Memo', value: params.memo.trim() },
      ],
      formulaText: `Validasi Pembukuan Berpasangan: Total Debit ${formatRupiah(totalDebit)} = Total Kredit ${formatRupiah(totalCredit)} (Seimbang).`,
      journalLines,
    };
  }

  public postManualJournal(params: {
    date: string;
    refNo?: string;
    memo: string;
    lines: { accountCode: string; debit: number; credit: number }[];
  }): JournalEntry {
    this.assertPermission('MANAGE_MANUAL_JOURNAL_VOID', 'Posting Jurnal Umum Manual');
    const preview = this.previewManualJournal(params);
    const refNo = params.refNo?.trim() || this.nextUid('JU');
    const entry = this.pushJournalEntry({
      id: this.nextUid('JE-JU'),
      date: params.date,
      refNo,
      memo: params.memo.trim(),
      lines: preview.journalLines,
    });
    this.save();
    return entry;
  }

  public saveSingleEntryTransactions(rows: SingleEntryTransaction[]): SingleEntryTransaction[] {
    this.data.singleEntryTransactions = [...rows];
    this.save();
    return this.data.singleEntryTransactions;
  }

  public syncSingleEntryJournalsToMainLedger(
    convertedJournals: SingleEntryConvertedJournal[]
  ): { postedCount: number; updatedCount: number } {
    this.assertPermission('MANAGE_MANUAL_JOURNAL_VOID', 'Sinkronisasi Jurnal Otomatis Single-Entry ke Buku Besar Utama');
    let postedCount = 0;
    let updatedCount = 0;
    const stamp = this.getActorStamp();

    for (const cj of convertedJournals) {
      if (!cj.isBalanced || cj.lines.length < 2) continue;
      const deterministicId = `JE-SE-${cj.refNo}`;
      const existingIdx = this.data.journalEntries.findIndex(
        (je) => je.id === deterministicId || je.refNo === cj.refNo
      );
      const baseMemo = `[Single-Entry Auto-Post] ${cj.memo}${cj.partyName ? ` (${cj.partyName})` : ''}`;
      const baseEntry: JournalEntry = {
        id: deterministicId,
        date: cj.date,
        refNo: cj.refNo,
        memo: baseMemo,
        eventTitle: cj.memo,
        lines: cj.lines.map((l) => ({ ...l })),
        createdByUserId: stamp.createdByUserId,
        createdByName: stamp.createdByName,
        createdByRole: stamp.createdByRole,
        createdAtIso: stamp.createdAtIso,
      };
      const nextEntry: JournalEntry = {
        ...baseEntry,
        journalCategory: classifyJournalCategory(baseEntry),
      };
      if (existingIdx >= 0) {
        this.data.journalEntries[existingIdx] = nextEntry;
        updatedCount++;
      } else {
        this.data.journalEntries.push(nextEntry);
        postedCount++;
      }
    }

    if (this.data.singleEntryTransactions) {
      const syncedRefs = new Set(convertedJournals.map((j) => j.refNo));
      this.data.singleEntryTransactions = this.data.singleEntryTransactions.map((row) =>
        syncedRefs.has(row.refNo) ? { ...row, syncedToMainLedger: true } : row
      );
    }

    this.save();
    return { postedCount, updatedCount };
  }

  public clearSyncedSingleEntryJournals(): number {
    this.assertPermission('MANAGE_MANUAL_JOURNAL_VOID', 'Hapus Jurnal Sinkronisasi Single-Entry dari Buku Besar Utama');
    const before = this.data.journalEntries.length;
    this.data.journalEntries = this.data.journalEntries.filter((je) => !je.id.startsWith('JE-SE-'));
    const removed = before - this.data.journalEntries.length;
    if (this.data.singleEntryTransactions) {
      this.data.singleEntryTransactions = this.data.singleEntryTransactions.map((row) => ({
        ...row,
        syncedToMainLedger: false,
      }));
    }
    this.save();
    return removed;
  }

  public getChronologicalEvents(entries?: JournalEntry[]): ChronologicalEventRow[] {
    const source = entries || this.data.journalEntries;
    const categoryMap = new Map(JOURNAL_CATEGORY_META.map((c) => [c.key, c.label]));
    const sorted = [...source].sort((a, b) => {
      const dateCmp = a.date.localeCompare(b.date);
      if (dateCmp !== 0) return dateCmp;
      return a.id.localeCompare(b.id);
    });

    return sorted.map((je, idx) => {
      const category = classifyJournalCategory(je);
      const amount = je.lines.reduce((s, l) => s + (l.debit || 0), 0);
      return {
        no: idx + 1,
        id: je.id,
        date: je.date,
        formattedDateIndo: formatIndoLongDate(je.date),
        refNo: je.refNo,
        category,
        categoryLabel: categoryMap.get(category) || 'Jurnal Umum',
        eventDescription: je.eventTitle || je.memo,
        amount,
      };
    });
  }

  public buildChartOfAccountsExportDataset(
    options: ChartOfAccountsExportOptions = { scope: 'ALL' },
    language: 'id' | 'en' = 'id'
  ): ChartOfAccountsExportDataset {
    const isId = language === 'id';
    const categories = this.getAccountCategories();
    const categoryMap = new Map<string, AccountCategory>(categories.map((c) => [c.id, c]));
    const balances = this.getAccountBalances();

    const txCountByAccount: Record<string, number> = {};
    for (const je of this.data.journalEntries) {
      const seen = new Set<string>();
      for (const l of je.lines) {
        if (!seen.has(l.accountCode)) {
          seen.add(l.accountCode);
          txCountByAccount[l.accountCode] = (txCountByAccount[l.accountCode] || 0) + 1;
        }
      }
    }

    const q = (options.searchQuery || '').trim().toLowerCase();
    const sortedAccounts = [...(this.data.chartOfAccounts || [])].sort((a, b) =>
      a.code.localeCompare(b.code)
    );

    const filteredAccounts = sortedAccounts.filter((acc) => {
      const isActive = acc.isActive !== false;
      const bal = balances[acc.code];
      const txCount = txCountByAccount[acc.code] || 0;
      const hasActivity =
        txCount > 0 ||
        Math.abs(bal?.debit || 0) > 0.001 ||
        Math.abs(bal?.credit || 0) > 0.001;

      if (options.scope === 'ACTIVE_ONLY' && !isActive) return false;
      if (options.scope === 'WITH_ACTIVITY' && !hasActivity) return false;

      if (
        options.categoryId &&
        options.categoryId !== 'ALL' &&
        acc.categoryId !== options.categoryId
      ) {
        return false;
      }

      if (options.scope === 'FILTERED') {
        if (options.statusFilter === 'ACTIVE' && !isActive) return false;
        if (options.statusFilter === 'INACTIVE' && isActive) return false;
        if (q) {
          const cat = acc.categoryId ? categoryMap.get(acc.categoryId) : undefined;
          const matched =
            acc.code.toLowerCase().includes(q) ||
            acc.name.toLowerCase().includes(q) ||
            (acc.description || '').toLowerCase().includes(q) ||
            (cat?.name || '').toLowerCase().includes(q);
          if (!matched) return false;
        }
      }

      return true;
    });

    const toExportRow = (acc: Account, cat?: AccountCategory): ChartOfAccountsExportRow => {
      const bal = balances[acc.code];
      const debitMutation = bal ? bal.debit : 0;
      const creditMutation = bal ? bal.credit : 0;
      const balance = bal ? bal.balance : 0;
      const isContra = Boolean(cat && acc.normal !== cat.defaultNormal);
      const txCount = txCountByAccount[acc.code] || 0;
      const reportPosition: ReportPosition =
        cat?.reportPosition ||
        (acc.type === 'ASSET' || acc.type === 'LIABILITY' || acc.type === 'EQUITY'
          ? 'BALANCE_SHEET'
          : 'INCOME_STATEMENT');

      return {
        code: acc.code,
        name: acc.name,
        categoryId: cat?.id || acc.categoryId || 'CAT_OTHER',
        categoryName: cat ? (isId ? cat.name : cat.nameEn || cat.name) : acc.type,
        categoryPrefix: cat?.prefix || '-',
        accountType: acc.type,
        reportPosition,
        normal: acc.normal,
        isContra,
        isActive: acc.isActive !== false,
        isSystem: Boolean(acc.isSystem),
        txCount,
        debitMutation,
        creditMutation,
        balance,
        netCategoryContribution: isContra ? -balance : balance,
        description: acc.description || '',
      };
    };

    const groups: ChartOfAccountsExportGroup[] = [];
    for (const cat of categories) {
      const catAccounts = filteredAccounts.filter((a) => a.categoryId === cat.id);
      if (catAccounts.length === 0) continue;
      const rows = catAccounts.map((acc) => toExportRow(acc, cat));
      groups.push({
        categoryId: cat.id,
        categoryPrefix: cat.prefix,
        categoryName: isId ? cat.name : cat.nameEn || cat.name,
        baseType: cat.baseType,
        reportPosition: cat.reportPosition,
        defaultNormal: cat.defaultNormal,
        hasContraAccounts: rows.some((r) => r.isContra),
        rows,
        accountCount: rows.length,
        activeCount: rows.filter((r) => r.isActive).length,
        totalTxCount: rows.reduce((s, r) => s + r.txCount, 0),
        totalDebitMutation: rows.reduce((s, r) => s + r.debitMutation, 0),
        totalCreditMutation: rows.reduce((s, r) => s + r.creditMutation, 0),
        netCategoryBalance: rows.reduce((s, r) => s + r.netCategoryContribution, 0),
      });
    }

    const knownCategoryIds = new Set(categories.map((c) => c.id));
    const uncategorized = filteredAccounts.filter(
      (a) => !a.categoryId || !knownCategoryIds.has(a.categoryId)
    );
    if (uncategorized.length > 0) {
      const fallbackCat: AccountCategory = {
        id: 'CAT_OTHER',
        name: 'Akun Lainnya',
        nameEn: 'Other Accounts',
        prefix: '-',
        baseType: 'ASSET',
        reportPosition: 'BALANCE_SHEET',
        defaultNormal: 'DEBIT',
      };
      const rows = uncategorized.map((acc) => toExportRow(acc, fallbackCat));
      groups.push({
        categoryId: fallbackCat.id,
        categoryPrefix: fallbackCat.prefix,
        categoryName: isId ? fallbackCat.name : fallbackCat.nameEn,
        baseType: fallbackCat.baseType,
        reportPosition: fallbackCat.reportPosition,
        defaultNormal: fallbackCat.defaultNormal,
        hasContraAccounts: rows.some((r) => r.isContra),
        rows,
        accountCount: rows.length,
        activeCount: rows.filter((r) => r.isActive).length,
        totalTxCount: rows.reduce((s, r) => s + r.txCount, 0),
        totalDebitMutation: rows.reduce((s, r) => s + r.debitMutation, 0),
        totalCreditMutation: rows.reduce((s, r) => s + r.creditMutation, 0),
        netCategoryBalance: rows.reduce((s, r) => s + r.netCategoryContribution, 0),
      });
    }

    const typeOrder: { type: AccountType; idLabel: string; enLabel: string; defaultNormal: NormalBalance }[] = [
      { type: 'ASSET', idLabel: 'Aset (Harta)', enLabel: 'Assets', defaultNormal: 'DEBIT' },
      { type: 'LIABILITY', idLabel: 'Liabilitas (Kewajiban)', enLabel: 'Liabilities', defaultNormal: 'CREDIT' },
      { type: 'EQUITY', idLabel: 'Ekuitas (Modal)', enLabel: 'Equity', defaultNormal: 'CREDIT' },
      { type: 'REVENUE', idLabel: 'Pendapatan', enLabel: 'Revenue', defaultNormal: 'CREDIT' },
      { type: 'COGS', idLabel: 'Harga Pokok Penjualan (HPP)', enLabel: 'Cost of Goods Sold', defaultNormal: 'DEBIT' },
      { type: 'EXPENSE', idLabel: 'Beban Operasional & Lainnya', enLabel: 'Operating & Other Expenses', defaultNormal: 'DEBIT' },
    ];

    const allRows = groups.flatMap((g) => g.rows);
    const typeSummaries: ChartOfAccountsTypeSummaryRow[] = typeOrder.map((meta) => {
      const matched = allRows.filter((r) => r.accountType === meta.type);
      const netTypeBalance = matched.reduce((sum, r) => {
        const aligned = r.normal === meta.defaultNormal ? r.balance : -r.balance;
        return sum + aligned;
      }, 0);
      return {
        accountType: meta.type,
        label: isId ? meta.idLabel : meta.enLabel,
        accountCount: matched.length,
        totalDebitMutation: matched.reduce((s, r) => s + r.debitMutation, 0),
        totalCreditMutation: matched.reduce((s, r) => s + r.creditMutation, 0),
        netTypeBalance,
      };
    });

    const scopeParts: string[] = [];
    if (options.scope === 'ALL') {
      scopeParts.push(isId ? 'Semua Akun Terdaftar' : 'All Registered Accounts');
    } else if (options.scope === 'ACTIVE_ONLY') {
      scopeParts.push(isId ? 'Akun Aktif Saja' : 'Active Accounts Only');
    } else if (options.scope === 'WITH_ACTIVITY') {
      scopeParts.push(isId ? 'Akun Bermutasi / Memiliki Saldo' : 'Accounts with Activity');
    } else {
      scopeParts.push(isId ? 'Sesuai Filter Aktif' : 'Matching Active Filters');
      if (options.statusFilter === 'ACTIVE') scopeParts.push(isId ? 'Status: Aktif' : 'Status: Active');
      if (options.statusFilter === 'INACTIVE') scopeParts.push(isId ? 'Status: Nonaktif' : 'Status: Inactive');
      if (options.searchQuery?.trim()) scopeParts.push(`"${options.searchQuery.trim()}"`);
    }
    if (options.categoryId && options.categoryId !== 'ALL') {
      const selectedCat = categoryMap.get(options.categoryId);
      if (selectedCat) {
        scopeParts.push(
          `${isId ? 'Kategori' : 'Category'}: ${selectedCat.prefix} ${
            isId ? selectedCat.name : selectedCat.nameEn || selectedCat.name
          }`
        );
      }
    }

    const now = new Date();
    const extractedAt = `${now.toISOString().split('T')[0]} ${now.toTimeString().slice(0, 5)} WIB`;

    return {
      title: isId
        ? 'BAGAN AKUN STANDAR (CHART OF ACCOUNTS) — SAK EMKM'
        : 'STANDARD CHART OF ACCOUNTS (COA) — SAK EMKM',
      entityName: 'STEPLAB — Toko Sepatu & Perawatan Alas Kaki',
      scopeLabel: scopeParts.join(' · '),
      extractedAt,
      groups,
      typeSummaries,
      totalAccounts: allRows.length,
      activeAccounts: allRows.filter((r) => r.isActive).length,
      inactiveAccounts: allRows.filter((r) => !r.isActive).length,
      totalTxCount: allRows.reduce((s, r) => s + r.txCount, 0),
      grandTotalDebitMutation: allRows.reduce((s, r) => s + r.debitMutation, 0),
      grandTotalCreditMutation: allRows.reduce((s, r) => s + r.creditMutation, 0),
    };
  }

  private assertCalkEditPermission(): void {
    const user = this.getCurrentUser();
    if (!user || !user.isActive) {
      throw new Error('Silakan masuk terlebih dahulu untuk mengubah Catatan Atas Laporan Keuangan (CALK).');
    }
    if (user.role === 'OWNER' || user.role === 'TREASURER') return;
    if (this.hasPermission('MANAGE_MANUAL_JOURNAL_VOID', user)) return;
    throw new Error('Mengubah narasi atau menambah catatan CALK hanya diizinkan untuk Pemilik atau Bendahara.');
  }

  public saveCalkNarrativeOverride(noteKey: string, narrative: string): void {
    this.assertCalkEditPermission();
    const cleaned = narrative.trim();
    if (!cleaned) {
      throw new Error('Isi narasi catatan CALK tidak boleh kosong.');
    }
    if (!this.data.calkSectionOverrides) {
      this.data.calkSectionOverrides = {};
    }
    this.data.calkSectionOverrides[noteKey] = cleaned;
    this.save();
  }

  public resetCalkNarrativeOverride(noteKey: string): void {
    this.assertCalkEditPermission();
    if (this.data.calkSectionOverrides && noteKey in this.data.calkSectionOverrides) {
      delete this.data.calkSectionOverrides[noteKey];
      this.save();
    }
  }

  public addCalkCustomNote(title: string, content: string): CalkCustomNote {
    this.assertCalkEditPermission();
    const cleanTitle = title.trim();
    const cleanContent = content.trim();
    if (!cleanTitle || !cleanContent) {
      throw new Error('Judul dan isi catatan CALK tambahan wajib diisi.');
    }
    const stamp = this.getActorStamp();
    const note: CalkCustomNote = {
      id: this.nextUid('CALK'),
      title: cleanTitle,
      content: cleanContent,
      updatedAt: stamp.createdAtIso,
      updatedByName: stamp.createdByName,
    };
    if (!this.data.calkCustomNotes) {
      this.data.calkCustomNotes = [];
    }
    this.data.calkCustomNotes.push(note);
    this.save();
    return note;
  }

  public updateCalkCustomNote(id: string, title: string, content: string): CalkCustomNote {
    this.assertCalkEditPermission();
    const cleanTitle = title.trim();
    const cleanContent = content.trim();
    if (!cleanTitle || !cleanContent) {
      throw new Error('Judul dan isi catatan CALK tambahan wajib diisi.');
    }
    const list = this.data.calkCustomNotes || [];
    const idx = list.findIndex((n) => n.id === id);
    if (idx < 0) {
      throw new Error('Catatan kustom CALK tidak ditemukan.');
    }
    const stamp = this.getActorStamp();
    const updated: CalkCustomNote = {
      ...list[idx],
      title: cleanTitle,
      content: cleanContent,
      updatedAt: stamp.createdAtIso,
      updatedByName: stamp.createdByName,
    };
    list[idx] = updated;
    this.data.calkCustomNotes = list;
    this.save();
    return updated;
  }

  public deleteCalkCustomNote(id: string): void {
    this.assertCalkEditPermission();
    const list = this.data.calkCustomNotes || [];
    this.data.calkCustomNotes = list.filter((n) => n.id !== id);
    this.save();
  }

  public buildFinancialStatementsCalkDataset(
    language: 'id' | 'en' = 'id'
  ): FinancialStatementsCalkDataset {
    const isId = language === 'id';
    const statements = this.getFinancialStatements();
    const balances = statements.balances;
    const discountReport = this.getDiscountSummaryReport();
    const bounds = this.getExportDateBounds();
    const user = this.getCurrentUser();
    const overrides = this.data.calkSectionOverrides || {};
    const customNotes = this.data.calkCustomNotes || [];
    const pettyCash = this.getPettyCashState().config;
    const receivables = this.data.receivables || [];
    const payables = this.data.payables || [];
    const fixedAssets = this.data.fixedAssets || [];
    const prepaidPolicies = this.data.prepaidInsurances || [];
    const products = this.data.products || [];
    const batches = this.data.inventoryBatches || [];

    const fmtRp = (val: number) =>
      `Rp ${Math.round(val).toLocaleString('id-ID')}`;

    const hasAct = (a: { balance: number; debit: number; credit: number }) =>
      a.balance !== 0 || a.debit !== 0 || a.credit !== 0;

    const now = new Date();
    const extractedAt = `${now.toISOString().split('T')[0]} ${now.toTimeString().slice(0, 5)} WIB`;
    const periodLabel = `${formatDate(bounds.minDate)} – ${formatDate(bounds.maxDate)}`;

    const rawNotes: Omit<CalkNoteSection, 'effectiveNarrative' | 'isEdited'>[] = [];

    // NOTE 1: INFORMASI UMUM ENTITAS
    rawNotes.push({
      noteNumber: 1,
      key: 'NOTE_1',
      title: isId
        ? 'Informasi Umum Entitas & Dasar Penyusunan'
        : 'General Entity Information & Basis of Preparation',
      category: 'GENERAL',
      defaultNarrative: isId
        ? `STEPLAB merupakan usaha UMKM yang bergerak di bidang perdagangan ritel dan grosir alas kaki (sneakers, sepatu olahraga, sepatu formal, sandal, serta suku cadang sol) dan layanan perawatan sepatu profesional (shoe care & repair). Laporan keuangan ini disusun untuk periode ${periodLabel} dengan berpedoman pada Standar Akuntansi Keuangan Entitas Mikro, Kecil, dan Menengah (SAK EMKM) yang diterbitkan oleh Ikatan Akuntan Indonesia (IAI). Mata uang pelaporan adalah Rupiah (IDR) dan seluruh transaksi dicatat berdasarkan biaya historis dengan asumsi kelangsungan usaha.`
        : `STEPLAB is an MSME retail and wholesale business specializing in footwear (sneakers, athletic shoes, formal shoes, sandals, and outsole parts) and professional shoe care services. These financial statements cover the period ${periodLabel} in accordance with SAK EMKM (Financial Accounting Standards for Micro, Small, and Medium Entities). The functional and reporting currency is Indonesian Rupiah (IDR), prepared under the historical cost basis.`,
      isCustom: false,
      tables: [
        {
          title: isId ? 'Profil Ringkas Pelaporan' : 'Reporting Profile',
          headers: isId ? ['Keterangan', 'Informasi'] : ['Attribute', 'Detail'],
          rows: [
            [isId ? 'Nama Entitas' : 'Entity Name', 'STEPLAB — Toko Sepatu & Perawatan Alas Kaki'],
            [isId ? 'Standar Pelaporan' : 'Reporting Framework', 'SAK EMKM (IAI)'],
            [isId ? 'Periode Pembukuan' : 'Reporting Period', periodLabel],
            [isId ? 'Mata Uang Pelaporan' : 'Reporting Currency', 'Rupiah (IDR)'],
            [isId ? 'Metode Persediaan' : 'Inventory Method', 'Perpetual FIFO (First-In, First-Out)'],
            [
              isId ? 'Total Jurnal Tercatat' : 'Total Journal Entries',
              `${this.data.journalEntries.length} ${isId ? 'jurnal berimbang' : 'balanced entries'}`,
            ],
          ],
        },
      ],
    });

    // NOTE 2: IKHTISAR KEBIJAKAN AKUNTANSI PENTING
    const pettyMethodLabel =
      pettyCash.method === 'IMPREST'
        ? isId
          ? 'Sistem Dana Tetap (Imprest Fund System)'
          : 'Imprest Fund System'
        : isId
        ? 'Sistem Dana Berfluktuasi (Fluctuating Fund System)'
        : 'Fluctuating Fund System';
    rawNotes.push({
      noteNumber: 2,
      key: 'NOTE_2',
      title: isId
        ? 'Ikhtisar Kebijakan Akuntansi Penting'
        : 'Summary of Significant Accounting Policies',
      category: 'POLICY',
      defaultNarrative: isId
        ? `a) Dasar Pengakuan: Entitas mengakui transaksi secara akrual untuk penjualan kredit, piutang usaha, utang pemasok, beban dibayar di muka, serta penyusutan aset tetap.\nb) Kas & Kas Kecil: Kas di Tangan, Kas di Bank, dan Kas Kecil disajikan pada nilai nominal. Kas Kecil dikelola menggunakan ${pettyMethodLabel} dengan plafon ${fmtRp(pettyCash.ceilingAmount)}.\nc) Piutang Usaha & CKP: Piutang diakui sebesar nilai faktur bersih setelah diskon dagang. Penurunan nilai diukur melalui Cadangan Kerugian Piutang (1-1008).\nd) Persediaan: Persediaan dinilai menggunakan metode Perpetual FIFO berdasarkan biaya perolehan termasuk ongkos angkut pembelian dan dikurangi potongan faktur langsung.\ne) Aset Tetap & Penyusutan: Aset tetap diakui sebesar harga perolehan beserta biaya kapitalisasi dan disusutkan sistematis sesuai metode masing-masing aset (Garis Lurus, Saldo Menurun Ganda, Jam Kerja, atau Jumlah Angka Tahun).\nf) Pendapatan & Diskon: Pendapatan barang dan jasa diakui saat penyerahan barang/selesainya jasa. Diskon penjualan dicatat pada akun kontra 4-1003 dan diskon pembelian pada akun kontra HPP 5-1002.`
        : `a) Basis of Recognition: Transactions are recognized under accrual principles for credit sales, payables, prepaids, and depreciation.\nb) Cash & Petty Cash: Stated at nominal value. Petty cash currently operates under the ${pettyMethodLabel} with a ceiling of ${fmtRp(pettyCash.ceilingAmount)}.\nc) Receivables & Allowance: Measured at net realizable value less Allowance for Doubtful Accounts (1-1008).\nd) Inventory: Valued under Perpetual FIFO.\ne) Fixed Assets: Recorded at acquisition cost plus capitalized charges and depreciated systematically.\nf) Revenue & Discounts: Recognized upon delivery/completion; discounts are tracked via contra accounts 4-1003 and 5-1002.`,
      isCustom: false,
      tables: [],
    });

    // NOTE 3: KAS, BANK & KAS KECIL
    const cashAccounts = statements.balanceSheet.assetAccounts.filter(
      (a) =>
        (a.code === '1-1001' ||
          a.code === '1-1002' ||
          a.code === '1-1007' ||
          a.name.toLowerCase().includes('kas') ||
          a.name.toLowerCase().includes('bank')) &&
        a.code.startsWith('1-1') &&
        hasAct(a)
    );
    const totalCashEquivalent = cashAccounts.reduce((s, a) => s + a.balance, 0);
    rawNotes.push({
      noteNumber: 3,
      key: 'NOTE_3',
      title: isId ? 'Kas, Bank & Kas Kecil' : 'Cash, Bank & Petty Cash',
      category: 'ASSET',
      defaultNarrative: isId
        ? `Saldo kas dan setara kas entitas pada akhir periode berjumlah ${fmtRp(totalCashEquivalent)}, terdiri dari kas operasional tunai di toko, saldo rekening bank usaha, serta dana kas kecil yang dikelola dengan metode ${pettyMethodLabel} (penanggung jawab: ${pettyCash.custodianName || 'Bendahara'}).`
        : `Total cash and cash equivalents at period-end amounted to ${fmtRp(totalCashEquivalent)}, covering cash on hand, business bank accounts, and petty cash under ${pettyMethodLabel}.`,
      isCustom: false,
      tables: [
        {
          title: isId ? 'Rincian Saldo Kas & Bank' : 'Cash & Bank Breakdown',
          headers: isId
            ? ['Kode Akun', 'Nama Akun', 'Mutasi Debet (Rp)', 'Mutasi Kredit (Rp)', 'Saldo Akhir (Rp)']
            : ['Account Code', 'Account Name', 'Debit Mutation', 'Credit Mutation', 'Ending Balance'],
          rows: cashAccounts.map((a) => [a.code, a.name, a.debit, a.credit, a.balance]),
          numericColIndices: [2, 3, 4],
          totalRow: [
            '',
            isId ? 'Total Kas, Bank & Kas Kecil' : 'Total Cash & Bank',
            cashAccounts.reduce((s, a) => s + a.debit, 0),
            cashAccounts.reduce((s, a) => s + a.credit, 0),
            totalCashEquivalent,
          ],
        },
      ],
    });

    // NOTE 4: PIUTANG USAHA & CKP
    const arGross = balances['1-1003'] ? balances['1-1003'].balance : 0;
    const arCkpBal = balances['1-1008'] ? balances['1-1008'].balance : 0;
    // 1-1008 has normal: 'DEBIT', so credit entries yield negative balance (or positive if normal was flipped)
    const arAllowanceAbs = balances['1-1008']
      ? balances['1-1008'].normal === 'DEBIT'
        ? Math.max(0, -arCkpBal)
        : Math.max(0, arCkpBal)
      : 0;
    const arNet = arGross - arAllowanceAbs;
    const openReceivables = receivables.filter((r) => r.status === 'OPEN' || r.status === 'PARTIAL');
    const paidReceivables = receivables.filter((r) => r.status === 'PAID' || r.status === 'RECOVERED');
    const writtenOffReceivables = receivables.filter((r) => r.status === 'WRITTEN_OFF');
    rawNotes.push({
      noteNumber: 4,
      key: 'NOTE_4',
      title: isId
        ? 'Piutang Usaha & Penyisihan Kerugian Piutang'
        : 'Accounts Receivable & Allowance for Doubtful Accounts',
      category: 'ASSET',
      defaultNarrative: isId
        ? `Piutang usaha bruto tercatat sebesar ${fmtRp(arGross)} dengan Cadangan Kerugian Piutang (CKP) sebesar ${fmtRp(arAllowanceAbs)}, sehingga nilai piutang bersih adalah ${fmtRp(arNet)}. Terdapat ${openReceivables.length} faktur piutang aktif/sebagian, ${paidReceivables.length} faktur lunas/pulih, dan ${writtenOffReceivables.length} faktur dihapus buku.`
        : `Gross trade receivables stand at ${fmtRp(arGross)} with an Allowance for Doubtful Accounts of ${fmtRp(arAllowanceAbs)}, yielding net receivables of ${fmtRp(arNet)} across ${openReceivables.length} open invoices.`,
      isCustom: false,
      tables: [
        {
          title: isId ? 'Rekonsiliasi Piutang Usaha Bersih' : 'Net Receivables Reconciliation',
          headers: isId ? ['Kode Akun', 'Komponen Piutang', 'Nilai (Rp)'] : ['Account Code', 'Component', 'Amount (IDR)'],
          rows: [
            ['1-1003', isId ? 'Piutang Usaha Bruto' : 'Gross Accounts Receivable', arGross],
            ['1-1008', isId ? '(-) Cadangan Kerugian Piutang (CKP)' : '(-) Allowance for Doubtful Accounts', -arAllowanceAbs],
          ],
          numericColIndices: [2],
          totalRow: ['', isId ? 'Piutang Usaha Bersih' : 'Net Accounts Receivable', arNet],
        },
      ],
    });

    // NOTE 5: PERSEDIAAN BARANG DAGANG (PERPETUAL FIFO)
    const invGlBalance = balances['1-1004'] ? balances['1-1004'].balance : 0;
    const stockSummaryRows: (string | number)[][] = [];
    let totalStockUnits = 0;
    let totalStockVal = 0;
    for (const p of products) {
      const pBatches = batches.filter((b) => b.productId === p.id && b.qtyRemaining > 0);
      const qty = pBatches.reduce((s, b) => s + b.qtyRemaining, 0);
      const val = pBatches.reduce((s, b) => s + b.qtyRemaining * b.unitCost, 0);
      if (qty > 0 || val > 0) {
        totalStockUnits += qty;
        totalStockVal += val;
        stockSummaryRows.push([
          p.sku,
          p.name,
          pBatches.length,
          qty,
          val,
        ]);
      }
    }
    rawNotes.push({
      noteNumber: 5,
      key: 'NOTE_5',
      title: isId
        ? 'Persediaan Barang Dagang (Perpetual FIFO)'
        : 'Merchandise Inventory (Perpetual FIFO)',
      category: 'ASSET',
      defaultNarrative: isId
        ? `Saldo persediaan barang dagang pada akun 1-1004 tercatat sebesar ${fmtRp(invGlBalance)} yang terdiri atas ${stockSummaryRows.length} jenis produk aktif dengan total ${totalStockUnits.toLocaleString('id-ID')} unit fisik (nilai lapisan FIFO sebesar ${fmtRp(totalStockVal)}). Penilaian menggunakan metode Perpetual FIFO.`
        : `Merchandise inventory (account 1-1004) totals ${fmtRp(invGlBalance)}, covering ${stockSummaryRows.length} active SKUs and ${totalStockUnits} physical units valued on a Perpetual FIFO basis.`,
      isCustom: false,
      tables:
        stockSummaryRows.length > 0
          ? [
              {
                title: isId ? 'Rincian Persediaan Akhir per Produk' : 'Ending Inventory by Product',
                headers: isId
                  ? ['SKU', 'Nama Produk', 'Batch Aktif', 'Unit Tersisa', 'Nilai Persediaan FIFO (Rp)']
                  : ['SKU', 'Product Name', 'Active Batches', 'Remaining Units', 'FIFO Value (IDR)'],
                rows: stockSummaryRows,
                integerColIndices: [2, 3],
                numericColIndices: [4],
                totalRow: [
                  '',
                  isId ? 'Total Persediaan Barang Dagang' : 'Total Inventory',
                  stockSummaryRows.reduce((s, r) => s + Number(r[2] || 0), 0),
                  totalStockUnits,
                  totalStockVal,
                ],
              },
            ]
          : [],
    });

    // NOTE 6: BIAYA DIBAYAR DI MUKA
    const prepaidAccounts = statements.balanceSheet.assetAccounts.filter(
      (a) =>
        a.code.startsWith('1-1') &&
        (a.code === '1-1005' || a.name.toLowerCase().includes('dibayar di muka')) &&
        hasAct(a)
    );
    const totalPrepaid = prepaidAccounts.reduce((s, a) => s + a.balance, 0);
    rawNotes.push({
      noteNumber: 6,
      key: 'NOTE_6',
      title: isId ? 'Biaya Dibayar Di Muka' : 'Prepaid Expenses',
      category: 'ASSET',
      defaultNarrative:
        prepaidPolicies.length > 0 || totalPrepaid !== 0
          ? isId
            ? `Biaya dibayar di muka sebesar ${fmtRp(totalPrepaid)} mencakup polis asuransi aset/toko serta pembayaran di muka yang diamortisasi secara proporsional setiap bulan sesuai masa manfaatnya (${prepaidPolicies.length} polis tercatat).`
            : `Prepaid expenses of ${fmtRp(totalPrepaid)} represent advance insurance and operating prepayments amortized monthly (${prepaidPolicies.length} recorded policies).`
          : isId
          ? 'Pada akhir periode pelaporan tidak terdapat saldo biaya dibayar di muka yang belum diamortisasi.'
          : 'There are no unamortized prepaid expense balances at period-end.',
      isCustom: false,
      tables:
        prepaidPolicies.length > 0
          ? [
              {
                title: isId ? 'Daftar Polis Asuransi & Biaya Dibayar Di Muka' : 'Prepaid Insurance Policies',
                headers: isId
                  ? ['No. Ref', 'Nama Polis', 'Status', 'Premi Awal (Rp)', 'Sisa Belum Diamortisasi (Rp)']
                  : ['Ref No.', 'Policy Name', 'Status', 'Total Premium', 'Remaining Balance'],
                rows: prepaidPolicies.map((pol) => [
                  pol.refNo,
                  pol.policyName,
                  pol.status,
                  pol.totalPremium,
                  pol.remainingAmount,
                ]),
                numericColIndices: [3, 4],
                totalRow: [
                  '',
                  isId ? 'Total Polis Dibayar Di Muka' : 'Total Prepaid Policies',
                  '',
                  prepaidPolicies.reduce((s, p) => s + p.totalPremium, 0),
                  prepaidPolicies.reduce((s, p) => s + p.remainingAmount, 0),
                ],
              },
            ]
          : [],
    });

    // NOTE 7: ASET TETAP, SDA, TAK BERWUJUD & AKUMULASI PENYUSUTAN
    const nonCurrentAccounts = statements.balanceSheet.assetAccounts.filter(
      (a) => a.code.startsWith('1-2') && hasAct(a)
    );
    const netNonCurrentBookValue = nonCurrentAccounts.reduce((s, a) => s + a.balance, 0);
    const activeFixedAssets = fixedAssets.filter((fa) => fa.status === 'ACTIVE');
    rawNotes.push({
      noteNumber: 7,
      key: 'NOTE_7',
      title: isId
        ? 'Aset Tetap, Sumber Daya Alam, Aset Tak Berwujud & Penyusutan'
        : 'Fixed Assets, Natural Resources, Intangibles & Depreciation',
      category: 'ASSET',
      defaultNarrative: isId
        ? `Nilai buku bersih aset tidak lancar entitas pada akhir periode tercatat sebesar ${fmtRp(netNonCurrentBookValue)} pada Buku Besar, meliputi ${activeFixedAssets.length} unit aset tetap/tak berwujud aktif. Penyusutan, deplesi, dan amortisasi dihitung sesuai metode masing-masing aset dan diakui sebagai beban periodik.`
        : `Net carrying amount of non-current assets is ${fmtRp(netNonCurrentBookValue)} across ${activeFixedAssets.length} active assets, depreciated/amortized systematically.`,
      isCustom: false,
      tables:
        fixedAssets.length > 0
          ? [
              {
                title: isId ? 'Daftar Rincian Aset Tidak Lancar' : 'Non-Current Asset Schedule',
                headers: isId
                  ? ['Kode', 'Nama Aset', 'Metode', 'Harga Perolehan (Rp)', 'Akum. Penyusutan (Rp)', 'Nilai Buku (Rp)']
                  : ['Code', 'Asset Name', 'Method', 'Acquisition Cost', 'Accum. Depr.', 'Book Value'],
                rows: fixedAssets.map((fa) => [
                  fa.assetCode,
                  fa.status === 'DISPOSED' ? `${fa.name} (${isId ? 'Dilepas' : 'Disposed'})` : fa.name,
                  fa.depreciationMethod,
                  fa.status === 'DISPOSED' ? 0 : fa.totalAcquisitionCost,
                  fa.status === 'DISPOSED' ? 0 : fa.accumulatedDepreciation,
                  fa.status === 'DISPOSED'
                    ? 0
                    : Math.max(0, fa.totalAcquisitionCost - fa.accumulatedDepreciation),
                ]),
                numericColIndices: [3, 4, 5],
                totalRow: [
                  '',
                  isId ? 'Total Nilai Buku Aset Aktif' : 'Total Active Asset Book Value',
                  '',
                  activeFixedAssets.reduce((s, fa) => s + fa.totalAcquisitionCost, 0),
                  activeFixedAssets.reduce((s, fa) => s + fa.accumulatedDepreciation, 0),
                  activeFixedAssets.reduce(
                    (s, fa) => s + Math.max(0, fa.totalAcquisitionCost - fa.accumulatedDepreciation),
                    0
                  ),
                ],
              },
            ]
          : [],
    });

    // NOTE 8: LIABILITAS
    const liabilityAccounts = statements.balanceSheet.liabilityAccounts.filter(hasAct);
    const openPayables = payables.filter((p) => p.status === 'OPEN' || p.status === 'PARTIAL');
    rawNotes.push({
      noteNumber: 8,
      key: 'NOTE_8',
      title: isId
        ? 'Liabilitas (Utang Usaha, Utang Beban & Kewajiban Jangka Panjang)'
        : 'Liabilities (Payables, Accruals & Long-Term Debt)',
      category: 'LIABILITY_EQUITY',
      defaultNarrative: isId
        ? `Total liabilitas entitas pada akhir periode sebesar ${fmtRp(statements.balanceSheet.totalLiabilities)}, terdiri atas utang dagang kepada pemasok (${openPayables.length} faktur terbuka dengan termin kredit 2/10 atau 2/15, n/30), beban yang masih harus dibayar, serta kewajiban pembiayaan apabila ada.`
        : `Total liabilities at period-end are ${fmtRp(statements.balanceSheet.totalLiabilities)}, including ${openPayables.length} open vendor bills and accrued obligations.`,
      isCustom: false,
      tables:
        liabilityAccounts.length > 0
          ? [
              {
                title: isId ? 'Rincian Saldo Akun Liabilitas' : 'Liability Accounts Breakdown',
                headers: isId
                  ? ['Kode Akun', 'Nama Akun Liabilitas', 'Mutasi Debet (Rp)', 'Mutasi Kredit (Rp)', 'Saldo Akhir (Rp)']
                  : ['Account Code', 'Liability Account', 'Debit', 'Credit', 'Ending Balance'],
                rows: liabilityAccounts.map((a) => [a.code, a.name, a.debit, a.credit, a.balance]),
                numericColIndices: [2, 3, 4],
                totalRow: [
                  '',
                  isId ? 'Total Liabilitas' : 'Total Liabilities',
                  liabilityAccounts.reduce((s, a) => s + a.debit, 0),
                  liabilityAccounts.reduce((s, a) => s + a.credit, 0),
                  statements.balanceSheet.totalLiabilities,
                ],
              },
            ]
          : [],
    });

    // NOTE 9: EKUITAS PEMILIK
    const eq = statements.equityStatement;
    rawNotes.push({
      noteNumber: 9,
      key: 'NOTE_9',
      title: isId
        ? 'Ekuitas (Modal Disetor, Saldo Laba & Prive)'
        : 'Equity (Paid-in Capital, Retained Earnings & Drawings)',
      category: 'LIABILITY_EQUITY',
      defaultNarrative: isId
        ? `Total ekuitas akhir entitas berjumlah ${fmtRp(eq.totalEquity)}, berasal dari modal disetor awal sebesar ${fmtRp(eq.initialCapital)}${
            eq.additionalCapital && eq.additionalCapital > 0
              ? `, tambahan setoran modal sebesar ${fmtRp(eq.additionalCapital)}`
              : ''
          }, saldo laba awal ${fmtRp(eq.initialRetained)}, ditambah laba bersih periode berjalan ${fmtRp(eq.netIncome)}, dan dikurangi penarikan pemilik (prive) sebesar ${fmtRp(eq.prive)}.`
        : `Ending equity totals ${fmtRp(eq.totalEquity)}, comprising initial capital of ${fmtRp(eq.initialCapital)}, net income of ${fmtRp(eq.netIncome)}, less owner drawings of ${fmtRp(eq.prive)}.`,
      isCustom: false,
      tables: [
        {
          title: isId ? 'Komponen Pembentuk Ekuitas Akhir' : 'Ending Equity Components',
          headers: isId ? ['Komponen Ekuitas', 'Nominal (Rp)'] : ['Equity Component', 'Amount (IDR)'],
          rows: [
            [isId ? 'Modal Disetor Awal Usaha' : 'Initial Paid-in Capital', eq.initialCapital],
            [isId ? '(+) Penambahan Modal Disetor' : '(+) Additional Paid-in Capital', eq.additionalCapital || 0],
            [isId ? 'Saldo Laba Ditahan Awal' : 'Beginning Retained Earnings', eq.initialRetained],
            [isId ? '(+) Laba Bersih Periode Berjalan' : '(+) Net Income for Period', eq.netIncome],
            [isId ? '(-) Prive / Penarikan Pemilik' : '(-) Owner Drawings', -eq.prive],
          ],
          numericColIndices: [1],
          totalRow: [isId ? 'Total Ekuitas Akhir' : 'Total Ending Equity', eq.totalEquity],
        },
      ],
    });

    // NOTE 10: PENDAPATAN USAHA & DISKON PENJUALAN
    const revAccounts = statements.incomeStatement.revenueAccounts.filter(hasAct);
    rawNotes.push({
      noteNumber: 10,
      key: 'NOTE_10',
      title: isId
        ? 'Pendapatan Usaha & Diskon Penjualan'
        : 'Operating Revenue & Sales Discounts',
      category: 'PROFIT_LOSS',
      defaultNarrative: isId
        ? `Entitas membukukan pendapatan bersih sebesar ${fmtRp(statements.incomeStatement.totalRevenue)} dari penjualan barang dagang dan jasa perawatan sepatu, setelah dikurangi potongan harga dan diskon termin penjualan pada akun kontra 4-1003 sebesar ${fmtRp(discountReport.glSalesDiscountBalance)}.`
        : `Net revenue totaled ${fmtRp(statements.incomeStatement.totalRevenue)} across merchandise sales and shoe care services, net of ${fmtRp(discountReport.glSalesDiscountBalance)} in sales discounts (4-1003).`,
      isCustom: false,
      tables: [
        {
          title: isId ? 'Rincian Akun Pendapatan' : 'Revenue Accounts Breakdown',
          headers: isId ? ['Kode Akun', 'Nama Akun Pendapatan', 'Nilai (Rp)'] : ['Account Code', 'Revenue Account', 'Amount (IDR)'],
          rows: revAccounts.map((a) => [a.code, a.name, a.balance]),
          numericColIndices: [2],
          totalRow: ['', isId ? 'Jumlah Pendapatan Bersih' : 'Total Net Revenue', statements.incomeStatement.totalRevenue],
        },
      ],
    });

    // NOTE 11: BEBAN POKOK PENJUALAN & BEBAN OPERASIONAL
    const cogsAccounts = statements.incomeStatement.cogsAccounts.filter(hasAct);
    const expenseAccounts = statements.incomeStatement.expenseAccounts.filter(hasAct);
    rawNotes.push({
      noteNumber: 11,
      key: 'NOTE_11',
      title: isId
        ? 'Beban Pokok Penjualan (HPP) & Beban Operasional'
        : 'Cost of Goods Sold & Operating Expenses',
      category: 'PROFIT_LOSS',
      defaultNarrative: isId
        ? `Beban pokok penjualan bersih sebesar ${fmtRp(statements.incomeStatement.totalCOGS)} dihitung berdasarkan alokasi FIFO atas barang terjual dikurangi diskon pembelian (5-1002) sebesar ${fmtRp(discountReport.glPurchaseDiscountBalance)}. Beban usaha operasional selama periode berjalan berjumlah ${fmtRp(statements.incomeStatement.totalExpenses)}, menghasilkan laba bersih sebesar ${fmtRp(statements.incomeStatement.netIncome)}.`
        : `Net COGS of ${fmtRp(statements.incomeStatement.totalCOGS)} reflects FIFO allocations less purchase discounts (5-1002) of ${fmtRp(discountReport.glPurchaseDiscountBalance)}, while operating expenses totaled ${fmtRp(statements.incomeStatement.totalExpenses)}.`,
      isCustom: false,
      tables: [
        {
          title: isId ? 'Rincian Beban Pokok Penjualan (HPP)' : 'Cost of Goods Sold Breakdown',
          headers: isId ? ['Kode Akun', 'Nama Akun HPP', 'Nilai (Rp)'] : ['Code', 'COGS Account', 'Amount (IDR)'],
          rows: cogsAccounts.map((a) => [
            a.code,
            a.name,
            a.normal === 'CREDIT' ? -a.balance : a.balance,
          ]),
          numericColIndices: [2],
          totalRow: ['', isId ? 'Jumlah Beban Pokok Bersih' : 'Total Net COGS', statements.incomeStatement.totalCOGS],
        },
        {
          title: isId ? 'Rincian Beban Operasional & Lainnya' : 'Operating & Other Expenses Breakdown',
          headers: isId ? ['Kode Akun', 'Nama Akun Beban', 'Nilai (Rp)'] : ['Code', 'Expense Account', 'Amount (IDR)'],
          rows: expenseAccounts.map((a) => [a.code, a.name, a.balance]),
          numericColIndices: [2],
          totalRow: ['', isId ? 'Jumlah Beban Usaha' : 'Total Operating Expenses', statements.incomeStatement.totalExpenses],
        },
      ],
    });

    // NOTE 12: KOMITMEN, PERISTIWA PENTING & CATATAN MANAJEMEN
    const pendingFunding = (this.data.pettyCashFundingRequests || []).filter(
      (r) => r.status === 'PENDING_APPROVAL'
    ).length;
    rawNotes.push({
      noteNumber: 12,
      key: 'NOTE_12',
      title: isId
        ? 'Komitmen, Keseimbangan Neraca & Catatan Manajemen'
        : 'Commitments, Balance Verification & Management Notes',
      category: 'GENERAL',
      defaultNarrative: isId
        ? `Pada tanggal pelaporan, posisi Neraca entitas berstatus ${
            statements.balanceSheet.isBalanced
              ? 'SEIMBANG (Total Aset = Total Liabilitas + Ekuitas = ' + fmtRp(statements.balanceSheet.totalAssets) + ')'
              : 'SELISIH ' + fmtRp(statements.balanceSheet.balanceDifference)
          }. Entitas memiliki ${openPayables.length} komitmen utang faktur pemasok yang masih berjalan dan ${pendingFunding} pengajuan pengisian kas kecil menunggu persetujuan. Tidak terdapat kejadian luar biasa setelah periode pelaporan yang berdampak material terhadap kelangsungan usaha.`
        : `At the reporting date, the Balance Sheet is ${
            statements.balanceSheet.isBalanced ? 'BALANCED' : 'OUT OF BALANCE'
          } (${fmtRp(statements.balanceSheet.totalAssets)}). Open vendor payable commitments stand at ${openPayables.length} bills, with ${pendingFunding} pending petty cash funding requests.`,
      isCustom: false,
      tables: [],
    });

    const notes: CalkNoteSection[] = rawNotes.map((n) => {
      const override = overrides[n.key];
      const hasOverride = typeof override === 'string' && override.trim().length > 0;
      return {
        ...n,
        customNarrative: hasOverride ? override : undefined,
        effectiveNarrative: hasOverride ? override! : n.defaultNarrative,
        isEdited: hasOverride,
      };
    });

    customNotes.forEach((cn, idx) => {
      notes.push({
        noteNumber: rawNotes.length + idx + 1,
        key: `CUSTOM_${cn.id}`,
        title: cn.title,
        category: 'CUSTOM',
        defaultNarrative: cn.content,
        customNarrative: cn.content,
        effectiveNarrative: cn.content,
        isEdited: true,
        isCustom: true,
        customNoteId: cn.id,
        tables: [],
      });
    });

    return {
      entityName: 'STEPLAB — Toko Sepatu & Perawatan Alas Kaki',
      reportTitle: isId
        ? 'LAPORAN KEUANGAN ENTITAS MIKRO, KECIL, DAN MENENGAH (SAK EMKM)'
        : 'FINANCIAL STATEMENTS FOR MICRO, SMALL AND MEDIUM ENTITIES (SAK EMKM)',
      periodLabel,
      currencyLabel: 'Rupiah (IDR)',
      preparedBy: user?.name || (isId ? 'Pemilik Usaha' : 'Store Owner'),
      roleLabel: formatUserRoleLabel(user?.role, language),
      extractedAt,
      statements,
      notes,
    };
  }

  public buildEmkmBusinessProcessReportDataset(
    language: 'id' | 'en' = 'id'
  ): EmkmBusinessProcessReportDataset {
    const isId = language === 'id';
    const calkDataset = this.buildFinancialStatementsCalkDataset(language);
    const statements = calkDataset.statements;
    const bounds = this.getExportDateBounds();
    const pettyCash = this.getPettyCashState().config;
    const accounts = [...(this.data.chartOfAccounts || [])].sort((a, b) =>
      a.code.localeCompare(b.code)
    );
    const accountMap = new Map<string, Account>(accounts.map((a) => [a.code, a]));
    const users = (this.data.users && this.data.users.length > 0 ? this.data.users : getDefaultUsers()).filter(
      (u) => u.isActive && u.role !== 'BUYER'
    );

    const sortedJournals = [...(this.data.journalEntries || [])].sort((a, b) => {
      const d = a.date.localeCompare(b.date);
      return d !== 0 ? d : a.id.localeCompare(b.id);
    });

    const categoryMap = new Map(
      JOURNAL_CATEGORY_META.map((c) => [c.key, isId ? c.label : c.labelEn])
    );

    // Build chronological running ledger history per account so every event's
    // Buku Besar (DR, CR, RB) matches the real STEPLAB General Ledger.
    type AccountLedgerTrailItem = {
      journalId: string;
      kode: string;
      tanggal: string;
      memo: string;
      dr: number;
      cr: number;
      rb: number;
    };
    const runningByAccount = new Map<string, number>();
    const ledgerHistoryByAccount = new Map<string, AccountLedgerTrailItem[]>();

    for (const je of sortedJournals) {
      const formattedDate = formatIndoLongDate(je.date);
      for (const line of je.lines) {
        const acc = accountMap.get(line.accountCode);
        const normal: NormalBalance = acc?.normal || 'DEBIT';
        const prevRb = runningByAccount.get(line.accountCode) || 0;
        const delta = normal === 'CREDIT' ? line.credit - line.debit : line.debit - line.credit;
        const nextRb = prevRb + delta;
        runningByAccount.set(line.accountCode, nextRb);

        const list = ledgerHistoryByAccount.get(line.accountCode) || [];
        list.push({
          journalId: je.id,
          kode: je.refNo,
          tanggal: formattedDate,
          memo: je.eventTitle || je.memo,
          dr: line.debit,
          cr: line.credit,
          rb: nextRb,
        });
        ledgerHistoryByAccount.set(line.accountCode, list);
      }
    }

    const buildProcessedEvents = (entries: JournalEntry[]): EmkmProcessedEvent[] => {
      return entries.map((je, idx) => {
        const formattedDate = formatIndoLongDate(je.date);
        const amount = je.lines.reduce((s, l) => s + (l.debit || 0), 0);

        const journalRows = je.lines.map((l) => ({
          kode: je.refNo,
          tanggal: formattedDate,
          accountName: l.accountName,
          isCredit: l.credit > 0 && l.debit === 0,
          dr: l.debit,
          cr: l.credit,
          pr: l.accountCode,
          check: 'V',
        }));

        const buildLedgerBlocks = (side: 'DEBIT' | 'CREDIT'): EmkmEventLedgerAccountBlock[] => {
          const seen = new Set<string>();
          const blocks: EmkmEventLedgerAccountBlock[] = [];
          for (const l of je.lines) {
            const matchesSide = side === 'DEBIT' ? l.debit > 0 : l.credit > 0;
            if (!matchesSide || seen.has(l.accountCode)) continue;
            seen.add(l.accountCode);

            const acc = accountMap.get(l.accountCode);
            const fullHistory = ledgerHistoryByAccount.get(l.accountCode) || [];
            const upToIdx = fullHistory.findIndex((item) => item.journalId === je.id);
            const sliceEnd = upToIdx >= 0 ? upToIdx + 1 : fullHistory.length;
            const sliceStart = Math.max(0, sliceEnd - 5);
            const windowRows = fullHistory.slice(sliceStart, sliceEnd).map((item) => ({
              kode: item.kode,
              tanggal: item.tanggal,
              memo: item.memo,
              dr: item.dr,
              cr: item.cr,
              rb: item.rb,
              isCurrentEvent: item.journalId === je.id,
            }));

            blocks.push({
              side,
              accountCode: l.accountCode,
              accountName: acc?.name || l.accountName,
              normal: acc?.normal || 'DEBIT',
              rows: windowRows,
              endingBalance: windowRows.length > 0 ? windowRows[windowRows.length - 1].rb : 0,
            });
          }
          return blocks;
        };

        return {
          eventNumber: idx + 1,
          journalId: je.id,
          refNo: je.refNo,
          date: je.date,
          formattedDate,
          title: je.eventTitle || je.memo,
          memo: je.memo,
          amount,
          journalRows,
          debitLedgers: buildLedgerBlocks('DEBIT'),
          creditLedgers: buildLedgerBlocks('CREDIT'),
        };
      });
    };

    const toEventRows = (entries: JournalEntry[]): EmkmEventRow[] =>
      entries.map((je, idx) => {
        const cat = classifyJournalCategory(je);
        return {
          no: idx + 1,
          id: je.id,
          date: je.date,
          formattedDate: formatIndoLongDate(je.date),
          refNo: je.refNo,
          eventDescription: je.eventTitle || je.memo,
          categoryLabel: categoryMap.get(cat) || 'Jurnal Umum',
          amount: je.lines.reduce((s, l) => s + (l.debit || 0), 0),
        };
      });

    const isPurchaseEvent = (je: JournalEntry): boolean => {
      const cat = classifyJournalCategory(je);
      const ref = (je.refNo || '').toUpperCase();
      return (
        cat === 'PURCHASE' ||
        ref.startsWith('PO-') ||
        ref.startsWith('RST-') ||
        ref.startsWith('RET-PB-') ||
        ref.startsWith('BYR-AP-')
      );
    };

    const isSalesEvent = (je: JournalEntry): boolean => {
      const cat = classifyJournalCategory(je);
      const ref = (je.refNo || '').toUpperCase();
      return (
        cat === 'SALES' ||
        ref.startsWith('INV-') ||
        ref.startsWith('POS-') ||
        ref.startsWith('RET-PJ-') ||
        ref.startsWith('BYR-AR-')
      );
    };

    const purchaseJournals = sortedJournals.filter(isPurchaseEvent);
    const salesJournals = sortedJournals.filter((je) => !isPurchaseEvent(je) && isSalesEvent(je));
    const reportingJournals = sortedJournals.filter(
      (je) => !isPurchaseEvent(je) && !isSalesEvent(je)
    );

    const initialOpeningJournals = sortedJournals.filter((je) => {
      const ref = (je.refNo || '').toUpperCase();
      return (
        ref.startsWith('MODAL-') ||
        ref.startsWith('KK-INIT-') ||
        je.date === bounds.minDate
      );
    });

    const coaCategoryMap = new Map(this.getAccountCategories().map((c) => [c.id, c]));
    const coaRows: EmkmCoaRow[] = accounts.map((acc) => {
      const cat = acc.categoryId ? coaCategoryMap.get(acc.categoryId) : undefined;
      const typeLabel =
        acc.type === 'ASSET'
          ? isId
            ? 'Aset'
            : 'Asset'
          : acc.type === 'LIABILITY'
          ? isId
            ? 'Liabilitas'
            : 'Liability'
          : acc.type === 'EQUITY'
          ? isId
            ? 'Ekuitas'
            : 'Equity'
          : acc.type === 'REVENUE'
          ? isId
            ? 'Pendapatan'
            : 'Revenue'
          : acc.type === 'COGS'
          ? isId
            ? 'Beban Pokok (HPP)'
            : 'COGS'
          : isId
          ? 'Beban Operasional'
          : 'Expense';
      const normalLabel = acc.normal === 'DEBIT' ? 'Debet' : 'Kredit';
      const isContra = Boolean(cat && acc.normal !== cat.defaultNormal);
      const contraHint = isContra ? (isId ? ' · Akun Kontra' : ' · Contra Account') : '';
      return {
        code: acc.code,
        name: acc.name,
        accountType: acc.type,
        normal: acc.normal,
        description: `${typeLabel}${cat ? ` (${cat.name})` : ''} · Saldo Normal ${normalLabel}${contraHint}`,
      };
    });

    const fmtRp = (v: number) => `Rp ${Math.round(v).toLocaleString('id-ID')}`;
    const totalProducts = (this.data.products || []).length;
    const totalServices = (this.data.services || []).length;
    const totalVendors = (this.data.vendors || []).length;
    const totalCustomers = (this.data.customers || []).length;

    const cover = {
      programTitle: 'SME Accounting in Action',
      tagline: isId
        ? 'Memahami perjalanan entitas mikro, kecil, dan menengah bidang ritel alas kaki & perawatan sepatu dari aspek proses bisnis, perlakuan akuntansi SAK EMKM, dan sistem informasinya'
        : 'Understanding MSME footwear retail and shoe care operations through business processes, SAK EMKM accounting treatment, and ERP information systems',
      conceptualTeam: users
        .filter((u) => u.role !== 'BUYER')
        .map((u) => `${u.name} (${formatUserRoleLabel(u.role, language)})`),
      entityName: 'STEPLAB — Footwear Retail, Outsole Parts & Pro Shoe Care',
      businessFields: isId
        ? [
            'Sneakers, Sepatu Olahraga & Sepatu Formal',
            'Sandal, Insole, Outsole & Suku Cadang Alas Kaki',
            'Jasa Perawatan, Deep Clean & Reparasi Sepatu Profesional',
          ]
        : [
            'Sneakers, Athletic & Formal Footwear Retail',
            'Sandals, Insoles, Outsoles & Shoe Components',
            'Professional Shoe Care, Deep Clean & Repair Services',
          ],
      headOffice: 'Jl. Kemang Raya No. 88, Jakarta Selatan 12730',
      periodLabel: calkDataset.periodLabel,
      generatedAt: calkDataset.extractedAt,
    };

    const toc = isId
      ? [
          { id: 'sec-cover', sectionNo: '00', title: 'Halaman Sampul', subtitle: 'Identitas program, tim konseptor, dan entitas STEPLAB' },
          { id: 'sec-profile', sectionNo: '01', title: 'Profil EMKM & Deskripsi Singkat', subtitle: 'Gambaran operasional, produk, layanan, vendor & pelanggan' },
          { id: 'sec-policies', sectionNo: '02', title: 'Kebijakan Usaha & Akuntansi', subtitle: 'Kerangka SAK EMKM, FIFO, Kas Kecil, Piutang/CKP & Aset Tetap' },
          { id: 'sec-coa', sectionNo: '03', title: 'Bagan Akun (Chart of Accounts)', subtitle: `${coaRows.length} akun terdaftar beserta saldo normal` },
          { id: 'sec-events', sectionNo: '04', title: 'Event Awal & Kronologi Transaksi', subtitle: `${sortedJournals.length} transaksi kronologis periode berjalan` },
          { id: 'sec-purchase', sectionNo: '05', title: 'Sub Sistem Pembelian', subtitle: `Use case, form, jurnal khusus, penyimpanan & ${purchaseJournals.length} pemrosesan event` },
          { id: 'sec-sales', sectionNo: '06', title: 'Sub Sistem Penjualan', subtitle: `Use case, form, jurnal khusus, penyimpanan & ${salesJournals.length} pemrosesan event` },
          { id: 'sec-reporting', sectionNo: '07', title: 'Sub Sistem Pelaporan Keuangan', subtitle: `Siklus posting, AJP, ${reportingJournals.length} event penunjang & laporan SAK EMKM` },
          { id: 'sec-statements', sectionNo: '08', title: 'Laporan Laba Rugi, Perubahan Ekuitas & Posisi Keuangan', subtitle: 'Format terhubung nomor Note CALK' },
          { id: 'sec-calk', sectionNo: '09', title: 'Catatan Atas Laporan Keuangan (CALK)', subtitle: `${calkDataset.notes.length} catatan pengungkapan SAK EMKM` },
          { id: 'sec-authors', sectionNo: '10', title: 'Profil Penyusun (Back Cover)', subtitle: 'Tim pengelola dan konsultan proses bisnis STEPLAB' },
        ]
      : [
          { id: 'sec-cover', sectionNo: '00', title: 'Cover Page', subtitle: 'Program identity, conceptual team & STEPLAB entity' },
          { id: 'sec-profile', sectionNo: '01', title: 'MSME Profile & Summary', subtitle: 'Operations, products, services, vendors & customers' },
          { id: 'sec-policies', sectionNo: '02', title: 'Business & Accounting Policies', subtitle: 'SAK EMKM framework, FIFO, Petty Cash & Fixed Assets' },
          { id: 'sec-coa', sectionNo: '03', title: 'Chart of Accounts', subtitle: `${coaRows.length} registered accounts` },
          { id: 'sec-events', sectionNo: '04', title: 'Initial & Chronological Events', subtitle: `${sortedJournals.length} chronological events` },
          { id: 'sec-purchase', sectionNo: '05', title: 'Purchasing Subsystem', subtitle: `${purchaseJournals.length} processed events` },
          { id: 'sec-sales', sectionNo: '06', title: 'Sales Subsystem', subtitle: `${salesJournals.length} processed events` },
          { id: 'sec-reporting', sectionNo: '07', title: 'Financial Reporting Subsystem', subtitle: `${reportingJournals.length} reporting events` },
          { id: 'sec-statements', sectionNo: '08', title: 'Financial Statements (with CALK Notes)', subtitle: 'Income Statement, Equity & Two-Sided Balance Sheet' },
          { id: 'sec-calk', sectionNo: '09', title: 'Notes to Financial Statements (CALK)', subtitle: `${calkDataset.notes.length} SAK EMKM disclosures` },
          { id: 'sec-authors', sectionNo: '10', title: 'Author Profiles (Back Cover)', subtitle: 'STEPLAB management and business process team' },
        ];

    const profile = {
      summaryParagraph: isId
        ? `STEPLAB adalah entitas usaha mikro, kecil, dan menengah (UMKM) yang bergerak di bidang ritel dan grosir alas kaki (sneakers, sepatu olahraga, sepatu formal kulit, dan sandal) sekaligus penyedia suku cadang sol serta jasa perawatan dan reparasi sepatu profesional. Entitas berkantor pusat dan mengoperasikan showroom sekaligus workshop di Jl. Kemang Raya No. 88, Jakarta Selatan, dengan dukungan sistem informasi akuntansi terintegrasi berbasis SAK EMKM.`
        : `STEPLAB is an MSME retail and wholesale business specializing in footwear (sneakers, running shoes, formal leather shoes, sandals), outsole spare parts, and professional shoe care & repair services, headquartered in South Jakarta with an integrated SAK EMKM ERP ledger.`,
      shortDescription: isId
        ? `Saat ini STEPLAB mengelola ${totalProducts} SKU produk alas kaki dan aksesori dengan metode persediaan Perpetual FIFO/Moving Average/Selective, ${totalServices} paket layanan cuci & reparasi sepatu, ${totalVendors} mitra pemasok resmi, serta melayani ${totalCustomers} segmen pelanggan ritel, komunitas, dan korporat dengan ${sortedJournals.length} jurnal transaksi berimbang.`
        : `STEPLAB currently manages ${totalProducts} footwear & accessory SKUs, ${totalServices} shoe care services, ${totalVendors} active suppliers, and ${totalCustomers} customer accounts across ${sortedJournals.length} balanced journal entries.`,
      facts: [
        { label: isId ? 'Nama Entitas' : 'Entity Name', value: 'STEPLAB' },
        { label: isId ? 'Lokasi Workshop & Toko' : 'Head Office', value: 'Jl. Kemang Raya No. 88, Jakarta Selatan' },
        { label: isId ? 'Katalog Barang & Jasa' : 'Catalog Scope', value: `${totalProducts} Produk · ${totalServices} Layanan Jasa` },
        { label: isId ? 'Jaringan Mitra' : 'Partner Network', value: `${totalVendors} Pemasok · ${totalCustomers} Pelanggan` },
        { label: isId ? 'Kerangka Akuntansi' : 'Framework', value: 'SAK EMKM (IAI) — Perpetual Double-Entry' },
        { label: isId ? 'Periode Pelaporan' : 'Period', value: calkDataset.periodLabel },
      ],
      highlights: [
        {
          title: isId ? 'Segmen Ritel & Komunitas' : 'Retail & Community Sales',
          detail: isId
            ? 'Penjualan tunai, transfer Bank BCA, dan penjualan kredit dengan termin diskon 2/10, n/30 melalui modul Kasir POS & Piutang.'
            : 'Cash, BCA bank transfer, and credit sales with 2/10, n/30 terms via POS and AR management.',
        },
        {
          title: isId ? 'Workshop Pro Shoe Care' : 'Pro Shoe Care Workshop',
          detail: isId
            ? 'Layanan Deep Clean, Unyellowing, Reglue Sol, dan Jahit Sol yang diakui langsung ke akun Pendapatan Jasa Perawatan (4-1002).'
            : 'Deep Clean, Unyellowing, Reglue, and Stitching services recognized directly to Service Revenue (4-1002).',
        },
        {
          title: isId ? 'Tata Kelola Multi-Peran' : 'Multi-Role Governance',
          detail: isId
            ? 'Pemisahan wewenang Pemilik, Bendahara, Kasir POS, dan Staf Gudang dengan jejak audit penginput di setiap jurnal.'
            : 'Segregated permissions across Owner, Treasurer, Cashier, and Warehouse Staff with journal audit trails.',
        },
      ],
    };

    const policies = isId
      ? [
          {
            code: 'KU-01',
            title: 'Standar Penyusunan & Dasar Pengukuran (SAK EMKM)',
            description:
              'Seluruh transaksi dicatat menggunakan sistem pembukuan berpasangan (Double-Entry) berbasis biaya historis dan asumsi kelangsungan usaha dengan mata uang pelaporan Rupiah (IDR).',
          },
          {
            code: 'KU-02',
            title: 'Kebijakan Pengelolaan Kas, Bank & Kas Kecil',
            description: `Penerimaan dan pengeluaran operasional utama dipisahkan antara Kas Tunai (1-1001) dan Rekening Bank BCA (1-1002). Dana Kas Kecil (1-1007) saat ini dikelola dengan metode ${
              pettyCash.method === 'IMPREST' ? 'Dana Tetap (Imprest)' : 'Dana Fluktuatif (Fluctuating)'
            } berplafon ${fmtRp(pettyCash.ceilingAmount)} dengan pengisian kembali yang wajib disetujui Pemilik atau Bendahara.`,
          },
          {
            code: 'KU-03',
            title: 'Kebijakan Persediaan & Penentuan HPP',
            description:
              'Persediaan barang dagang (1-1004) dicatat secara perpetual. Biaya perolehan mencakup harga beli bersih dan ongkos angkut pembelian, sementara potongan faktur langsung dan diskon termin pembelian dikreditkan ke akun kontra HPP Diskon Pembelian (5-1002).',
          },
          {
            code: 'KU-04',
            title: 'Kebijakan Penjualan Kredit, Diskon & Piutang',
            description:
              'Diskon dagang langsung dan diskon pelunasan awal piutang (2/10, n/30) dicatat ke akun kontra Pendapatan Diskon & Potongan Penjualan (4-1003). Risiko piutang tak tertagih diukur secara berkala melalui Cadangan Kerugian Piutang (1-1008).',
          },
          {
            code: 'KU-05',
            title: 'Kebijakan Aset Tetap, SDA, Tak Berwujud & AJP',
            description:
              'Aset tetap disusutkan secara sistematis menggunakan metode yang sesuai (Garis Lurus, Saldo Menurun Ganda, Jam Kerja, atau Jumlah Angka Tahun). Asuransi dibayar di muka diamortisasi secara berkala melalui Jurnal Penyesuaian (AJP).',
          },
        ]
      : [
          {
            code: 'BP-01',
            title: 'Reporting Framework (SAK EMKM)',
            description: 'Double-entry historical-cost accounting in Indonesian Rupiah (IDR) under going concern.',
          },
          {
            code: 'BP-02',
            title: 'Cash, Bank & Petty Cash Policy',
            description: `Petty Cash (1-1007) runs under ${pettyCash.method} with ceiling ${fmtRp(pettyCash.ceilingAmount)}, subject to Treasurer/Owner approval.`,
          },
          {
            code: 'BP-03',
            title: 'Inventory & COGS Valuation',
            description: 'Perpetual inventory system (FIFO / Moving Average / Selective) with freight capitalization and contra-COGS discounts (5-1002).',
          },
          {
            code: 'BP-04',
            title: 'Credit Sales, Discounts & Receivables',
            description: 'Sales trade & settlement discounts tracked in 4-1003; credit loss allowance provisioned in 1-1008.',
          },
          {
            code: 'BP-05',
            title: 'Fixed Assets, Natural Resources & Adjustments',
            description: 'Systematic depreciation/depletion/amortization posted via end-of-period adjusting journal entries.',
          },
        ];

    const purchaseSubsystem = {
      key: 'PURCHASE' as const,
      title: isId ? 'Sub Sistem Pembelian & Utang Pemasok' : 'Purchasing & Payables Subsystem',
      useCaseAndProcess: isId
        ? [
            'Use Case 1 — Perencanaan & Pemesanan Restok Barang (Restock Inventory): Staf Gudang atau Pemilik memilih produk dan pemasok (20 vendor terdaftar), mengisi kuantitas batch, harga beli satuan, ongkos angkut pembelian, potongan faktur langsung, serta memilih sumber pembayaran (Tunai, Transfer BCA, atau Kredit dengan termin seperti 2/10, n/30).',
            'Use Case 2 — Penerimaan Barang & Pembentukan Batch FIFO: Sistem secara otomatis menciptakan batch persediaan baru, menghitung harga pokok efektif per unit (termasuk ongkos angkut), mencatat kartu mutasi IN_PURCHASE, serta memposting jurnal persediaan.',
            'Use Case 3 — Retur Pembelian Barang Cacat (Purchase Return): Mengurangi sisa kuantitas batch terkait, mencatat mutasi OUT_RETURN_PURCHASE, dan mengurangi Utang Usaha (2-1001) atau mengembalikan kas/bank.',
            'Use Case 4 — Pelunasan Utang Dagang & Diskon Termin: Bendahara atau Pemilik memproses pembayaran faktur utang pemasok dan secara otomatis mengakui penghematan diskon termin ke akun Diskon Pembelian (5-1002).',
          ]
        : [
            'Use Case 1 — Inventory Restocking & Vendor Purchasing with freight, direct invoice discount, and cash/bank/credit terms.',
            'Use Case 2 — Automated FIFO/Moving Average Batch Valuation & Stock Card Logging.',
            'Use Case 3 — Purchase Returns reducing batch stock and vendor payables/cash.',
            'Use Case 4 — Vendor Payable Settlement with automatic term discount capture (5-1002).',
          ],
      formsAndReports: [
        { name: isId ? 'Form Restok & Pembelian Barang' : 'Restock & Purchase Form', role: isId ? 'Input pembelian batch baru, ongkir & diskon faktur' : 'Batch purchase entry' },
        { name: isId ? 'Panel Utang Pemasok & Diskon Pembelian' : 'Payables & Purchase Discount View', role: isId ? 'Monitoring jatuh tempo & pelunasan termin' : 'AP aging & settlement' },
        { name: isId ? 'Kartu Persediaan FIFO & Mutasi Stok' : 'FIFO Inventory Card & Stock Report', role: isId ? 'Pelacakan lapisan batch masuk dan retur beli' : 'FIFO layer tracking' },
      ],
      standardJournals: [
        {
          code: 'JU-PB-01',
          name: isId ? 'Pembelian Persediaan (Tunai / Bank / Kredit)' : 'Inventory Purchase',
          pattern: 'Dr. Persediaan (1-1004)  |  Cr. Diskon Pembelian (5-1002) [jika ada]  |  Cr. Kas / Bank / Utang Usaha (2-1001)',
        },
        {
          code: 'JU-PB-02',
          name: isId ? 'Retur Pembelian ke Vendor' : 'Purchase Return',
          pattern: 'Dr. Utang Usaha (2-1001) / Kas / Bank  |  Cr. Persediaan (1-1004)',
        },
        {
          code: 'JU-PB-03',
          name: isId ? 'Pelunasan Utang Usaha dengan Diskon Termin' : 'AP Settlement with Term Discount',
          pattern: 'Dr. Utang Usaha (2-1001)  |  Cr. Diskon Pembelian (5-1002)  |  Cr. Kas Tunai / Bank BCA',
        },
      ],
      dataStorage: [
        { storeName: 'purchaseOrders', recordCount: (this.data.purchaseOrders || []).length, description: isId ? 'Arsip faktur pembelian barang & ongkos angkut' : 'Purchase order records' },
        { storeName: 'inventoryBatches', recordCount: (this.data.inventoryBatches || []).length, description: isId ? 'Lapisan batch FIFO/Moving Average aktif & historis' : 'Inventory batch layers' },
        { storeName: 'payables', recordCount: (this.data.payables || []).length, description: isId ? 'Kartu utang pemasok beserta termin & riwayat bayar' : 'Vendor payable ledger' },
        { storeName: 'purchaseReturns', recordCount: (this.data.purchaseReturns || []).length, description: isId ? 'Catatan retur barang kembali ke vendor' : 'Purchase return records' },
      ],
      events: toEventRows(purchaseJournals),
      processedEvents: buildProcessedEvents(purchaseJournals),
    };

    const salesSubsystem = {
      key: 'SALES' as const,
      title: isId ? 'Sub Sistem Penjualan, Layanan Jasa & Piutang' : 'Sales, Services & Receivables Subsystem',
      useCaseAndProcess: isId
        ? [
            'Use Case 1 — Penjualan Ritel/Grosir & Jasa Perawatan di Kasir POS: Kasir memilih item sepatu/aksesori atau paket jasa cuci sepatu, menerapkan diskon dagang langsung bila ada, lalu menyelesaikan pembayaran Tunai, Transfer Bank BCA, atau Piutang Kredit.',
            'Use Case 2 — Alokasi HPP Otomatis (Perpetual FIFO / Moving Average / Selective): Setiap unit barang terjual langsung mengonsumsi lapisan batch tertua (FIFO) atau rata-rata bergerak sehingga Laba Kotor langsung akurat.',
            'Use Case 3 — Retur Penjualan Pelanggan (Sales Return): Membalik sebagian pendapatan dan HPP serta mengembalikan stok ke batch persediaan.',
            'Use Case 4 — Penagihan Piutang, Diskon Termin & Penyisihan CKP: Mencatat pelunasan piutang pelanggan (termasuk diskon termin 2/10, n/30 ke akun 4-1003) dan membentuk Cadangan Kerugian Piutang (1-1008).',
          ]
        : [
            'Use Case 1 — Retail/Wholesale Footwear & Shoe Care Service POS Checkout.',
            'Use Case 2 — Automated Perpetual FIFO / Moving Average COGS Allocation.',
            'Use Case 3 — Sales Return Processing restoring stock and reversing revenue/COGS.',
            'Use Case 4 — Receivable Collection, Early Discounts (4-1003) & Bad Debt Allowance (1-1008).',
          ],
      formsAndReports: [
        { name: isId ? 'Kasir POS & Etalase Storefront' : 'POS Terminal & Storefront', role: isId ? 'Transaksi penjualan barang & jasa cuci sepatu' : 'Checkout & service billing' },
        { name: isId ? 'Faktur Penjualan & Bukti Transaksi' : 'Sales Invoice Modal', role: isId ? 'Struk dan rincian HPP / diskon transaksi' : 'Invoice printout' },
        { name: isId ? 'Manajemen Piutang Usaha & CKP' : 'Receivables & Allowance View', role: isId ? 'Kartu piutang, termin 2/10 n/30 & penyisihan' : 'AR collection & allowance' },
      ],
      standardJournals: [
        {
          code: 'JU-PJ-01',
          name: isId ? 'Penjualan Barang & Jasa (Tunai / Bank / Kredit)' : 'Merchandise & Service Sales',
          pattern: 'Dr. Kas/Bank/Piutang (1-1003)  |  Dr. Diskon Penjualan (4-1003)  |  Cr. Penjualan Barang (4-1001) & Jasa (4-1002) + Dr. HPP (5-1001) / Cr. Persediaan (1-1004)',
        },
        {
          code: 'JU-PJ-02',
          name: isId ? 'Retur Penjualan Pelanggan' : 'Sales Return',
          pattern: 'Dr. Penjualan (4-1001)  |  Cr. Piutang / Kas / Bank  +  Dr. Persediaan (1-1004)  |  Cr. HPP (5-1001)',
        },
        {
          code: 'JU-PJ-03',
          name: isId ? 'Pelunasan Piutang Usaha & Penyisihan CKP' : 'AR Collection & Bad Debt Allowance',
          pattern: 'Dr. Kas/Bank + Dr. Diskon Penjualan (4-1003)  |  Cr. Piutang Usaha (1-1003)  ;  AJP: Dr. Beban Kerugian Piutang (6-1007) / Cr. CKP (1-1008)',
        },
      ],
      dataStorage: [
        { storeName: 'salesOrders', recordCount: (this.data.salesOrders || []).length, description: isId ? 'Seluruh faktur penjualan barang & jasa workshop' : 'Sales order records' },
        { storeName: 'receivables', recordCount: (this.data.receivables || []).length, description: isId ? 'Sub-buku besar piutang pelanggan & riwayat cicilan' : 'Receivable sub-ledger' },
        { storeName: 'salesReturns', recordCount: (this.data.salesReturns || []).length, description: isId ? 'Catatan retur penjualan & pemulihan stok' : 'Sales return records' },
        { storeName: 'allowanceRecords', recordCount: (this.data.allowanceRecords || []).length, description: isId ? 'Histori penyisihan Cadangan Kerugian Piutang' : 'Allowance history' },
      ],
      events: toEventRows(salesJournals),
      processedEvents: buildProcessedEvents(salesJournals),
    };

    const reportingSubsystem = {
      key: 'REPORTING' as const,
      title: isId ? 'Sub Sistem Pelaporan Keuangan & Penyesuaian' : 'Financial Reporting & Adjusting Subsystem',
      useCaseAndProcess: isId
        ? [
            'Use Case 1 — Pencatatan Transaksi Penunjang (Modal, Kas Kecil, Beban, Gaji, Aset Tetap, Pinjaman & Obligasi): Seluruh mutasi non-dagang diposting melalui modal konfirmasi akuntansi dengan keseimbangan Debit = Kredit.',
            'Use Case 2 — Jurnal Penyesuaian Akhir Periode (AJP): Mencatat penyusutan aset tetap, deplesi aset SDA, amortisasi asuransi 3 tahun & paten, serta reklasifikasi koreksi akun beban.',
            'Use Case 3 — Posting Otomatis ke Buku Besar & Neraca Saldo: Setiap jurnal langsung memperbarui saldo berjalan seluruh akun COA tanpa proses tutup buku manual yang rawan selisih.',
            'Use Case 4 — Penyusunan Laporan Keuangan SAK EMKM, CALK & Ekspor Multi-Format: Menghasilkan Laba Rugi, Perubahan Ekuitas, Posisi Keuangan, Catatan Atas Laporan Keuangan (CALK), Excel, CSV, Word (.doc), dan Cetak PDF.',
          ]
        : [
            'Use Case 1 — Capital, Petty Cash, Payroll, Fixed Assets & Financing Journal Entries.',
            'Use Case 2 — Period-End Adjusting Journal Entries (Depreciation, Amortization & Reclassification).',
            'Use Case 3 — Real-Time General Ledger & Trial Balance Aggregation.',
            'Use Case 4 — SAK EMKM Financial Statements, CALK, Excel, Word & Print PDF Output.',
          ],
      formsAndReports: [
        { name: isId ? 'Form Jurnal Umum, Beban, Aset Tetap & Modal' : 'General Journal, Expense, Asset & Capital Forms', role: isId ? 'Input AJP, penggajian, pengadaan aset & setoran modal' : 'Adjustments & non-trade entries' },
        { name: isId ? 'Buku Besar & Neraca Saldo Real-Time' : 'General Ledger & Trial Balance', role: isId ? 'Verifikasi keseimbangan Debit vs Kredit setiap saat' : 'Live ledger verification' },
        { name: isId ? 'Laporan Keuangan SAK EMKM + CALK + Dokumen EMKM' : 'SAK EMKM Statements, CALK & Full EMKM Document', role: isId ? 'Pelaporan resmi & ekspor Excel / Word / PDF' : 'Official reporting & exports' },
      ],
      standardJournals: [
        {
          code: 'JU-PK-01',
          name: isId ? 'Setoran Modal & Pembentukan Kas Kecil' : 'Owner Capital & Petty Cash Establishment',
          pattern: 'Dr. Kas / Bank / Persediaan / Aset  |  Cr. Modal Disetor (3-1001)',
        },
        {
          code: 'JU-PK-02',
          name: isId ? 'Jurnal Penyesuaian (Penyusutan, Amortisasi & Reklasifikasi)' : 'Adjusting Entries',
          pattern: 'Dr. Beban Penyusutan / Amortisasi / Asuransi  |  Cr. Akumulasi Penyusutan / Asuransi Dibayar Di Muka (1-1005)',
        },
        {
          code: 'JU-PK-03',
          name: isId ? 'Beban Operasional, Penggajian & Kas Kecil' : 'Operating Expenses, Payroll & Petty Cash',
          pattern: 'Dr. Beban Gaji / Listrik / Pemasaran / Workshop  |  Cr. Kas Tunai / Bank BCA / Kas Kecil (1-1007)',
        },
      ],
      dataStorage: [
        { storeName: 'journalEntries', recordCount: sortedJournals.length, description: isId ? 'Jurnal umum & khusus berpasangan seluruh transaksi' : 'Master journal ledger' },
        { storeName: 'chartOfAccounts', recordCount: accounts.length, description: isId ? 'Bagan Akun (COA) & saldo normal SAK EMKM' : 'Chart of accounts' },
        { storeName: 'fixedAssets', recordCount: (this.data.fixedAssets || []).length, description: isId ? 'Daftar aset tetap, SDA & aset tak berwujud' : 'Fixed & intangible assets' },
        { storeName: 'calkNotes', recordCount: calkDataset.notes.length, description: isId ? 'Catatan pengungkapan CALK otomatis & catatan kustom' : 'CALK disclosures' },
      ],
      events: toEventRows(reportingJournals),
      processedEvents: buildProcessedEvents(reportingJournals),
    };

    const hasAct = (a: { balance: number; debit: number; credit: number }) =>
      a.balance !== 0 || a.debit !== 0 || a.credit !== 0;

    // Laporan Laba Rugi lines with CALK Note refs
    const incomeLines: EmkmStatementNoteLine[] = [];
    incomeLines.push({ code: '', label: isId ? 'Pendapatan Usaha' : 'Operating Revenue', amount: 0, noteRef: '', isSectionHeader: true });
    for (const a of statements.incomeStatement.revenueAccounts.filter(hasAct)) {
      incomeLines.push({
        code: a.code,
        label: a.name,
        amount: a.balance,
        noteRef: isId ? 'Catatan 10' : 'Note 10',
        isNegative: a.balance < 0,
      });
    }
    incomeLines.push({
      code: '',
      label: isId ? 'Jumlah Pendapatan Bersih' : 'Total Net Revenue',
      amount: statements.incomeStatement.totalRevenue,
      noteRef: isId ? 'Catatan 10' : 'Note 10',
      isTotal: true,
    });

    incomeLines.push({ code: '', label: isId ? 'Beban Pokok Penjualan (HPP)' : 'Cost of Goods Sold', amount: 0, noteRef: '', isSectionHeader: true });
    for (const a of statements.incomeStatement.cogsAccounts.filter(hasAct)) {
      const signedVal = a.normal === 'CREDIT' ? -a.balance : a.balance;
      incomeLines.push({
        code: a.code,
        label: a.name,
        amount: signedVal,
        noteRef: isId ? 'Catatan 11' : 'Note 11',
        isNegative: signedVal < 0,
      });
    }
    incomeLines.push({
      code: '',
      label: isId ? 'Jumlah Beban Pokok Bersih' : 'Total Net COGS',
      amount: statements.incomeStatement.totalCOGS,
      noteRef: isId ? 'Catatan 11' : 'Note 11',
      isTotal: true,
    });
    incomeLines.push({
      code: '',
      label: isId ? 'Laba Kotor' : 'Gross Profit',
      amount: statements.incomeStatement.grossProfit,
      noteRef: isId ? 'Catatan 10–11' : 'Notes 10–11',
      isTotal: true,
    });

    incomeLines.push({ code: '', label: isId ? 'Beban Operasional & Usaha' : 'Operating Expenses', amount: 0, noteRef: '', isSectionHeader: true });
    for (const a of statements.incomeStatement.expenseAccounts.filter(hasAct)) {
      incomeLines.push({
        code: a.code,
        label: a.name,
        amount: a.balance,
        noteRef: isId ? 'Catatan 11' : 'Note 11',
      });
    }
    incomeLines.push({
      code: '',
      label: isId ? 'Jumlah Beban Operasional' : 'Total Operating Expenses',
      amount: statements.incomeStatement.totalExpenses,
      noteRef: isId ? 'Catatan 11' : 'Note 11',
      isTotal: true,
    });
    incomeLines.push({
      code: '',
      label: isId ? 'LABA BERSIH PERIODE BERJALAN' : 'NET INCOME FOR PERIOD',
      amount: statements.incomeStatement.netIncome,
      noteRef: isId ? 'Catatan 10–11' : 'Notes 10–11',
      isTotal: true,
    });

    // Laporan Perubahan Ekuitas lines
    const eq = statements.equityStatement;
    const equityLines: EmkmStatementNoteLine[] = [
      {
        code: '3-1001',
        label: isId ? 'Modal Disetor Awal Usaha' : 'Initial Paid-in Capital',
        amount: eq.initialCapital,
        noteRef: isId ? 'Catatan 9' : 'Note 9',
      },
      {
        code: '3-1001',
        label: isId ? '(+) Penambahan Modal Disetor' : '(+) Additional Paid-in Capital',
        amount: eq.additionalCapital || 0,
        noteRef: isId ? 'Catatan 9' : 'Note 9',
      },
      {
        code: '3-1002',
        label: isId ? 'Saldo Laba Ditahan Awal' : 'Beginning Retained Earnings',
        amount: eq.initialRetained,
        noteRef: isId ? 'Catatan 9' : 'Note 9',
      },
      {
        code: '',
        label: isId ? '(+) Laba Bersih Periode Berjalan' : '(+) Net Income for Period',
        amount: eq.netIncome,
        noteRef: isId ? 'Catatan 10–11' : 'Notes 10–11',
      },
      {
        code: '3-1003',
        label: isId ? '(-) Prive / Penarikan Pemilik' : '(-) Owner Drawings',
        amount: -Math.abs(eq.prive),
        noteRef: isId ? 'Catatan 9' : 'Note 9',
        isNegative: eq.prive > 0,
      },
      {
        code: '',
        label: isId ? 'TOTAL EKUITAS AKHIR' : 'TOTAL ENDING EQUITY',
        amount: eq.totalEquity,
        noteRef: isId ? 'Catatan 9' : 'Note 9',
        isTotal: true,
      },
    ];

    const assetNoteRef = (code: string) => {
      if (code === '1-1001' || code === '1-1002' || code === '1-1007') return isId ? 'Catatan 3' : 'Note 3';
      if (code === '1-1003' || code === '1-1008') return isId ? 'Catatan 4' : 'Note 4';
      if (code === '1-1004' || code === '1-1006') return isId ? 'Catatan 5' : 'Note 5';
      if (code === '1-1005') return isId ? 'Catatan 6' : 'Note 6';
      if (code.startsWith('1-1')) return isId ? 'Catatan 3–6' : 'Notes 3–6';
      return isId ? 'Catatan 7' : 'Note 7';
    };

    const balanceLeftAssets: EmkmStatementNoteLine[] = [];
    const curAssets = statements.balanceSheet.assetAccounts.filter((a) => a.code.startsWith('1-1') && hasAct(a));
    const nonCurAssets = statements.balanceSheet.assetAccounts.filter((a) => a.code.startsWith('1-2') && hasAct(a));
    balanceLeftAssets.push({ code: '', label: isId ? 'Aset Lancar' : 'Current Assets', amount: 0, noteRef: '', isSectionHeader: true });
    for (const a of curAssets) {
      balanceLeftAssets.push({
        code: a.code,
        label: a.name,
        amount: a.balance,
        noteRef: assetNoteRef(a.code),
        isNegative: a.balance < 0,
      });
    }
    balanceLeftAssets.push({
      code: '',
      label: isId ? 'Jumlah Aset Lancar' : 'Total Current Assets',
      amount: curAssets.reduce((s, a) => s + a.balance, 0),
      noteRef: isId ? 'Catatan 3–6' : 'Notes 3–6',
      isTotal: true,
    });
    if (nonCurAssets.length > 0) {
      balanceLeftAssets.push({ code: '', label: isId ? 'Aset Tetap, SDA & Tak Berwujud' : 'Fixed, Natural & Intangible Assets', amount: 0, noteRef: '', isSectionHeader: true });
      for (const a of nonCurAssets) {
        balanceLeftAssets.push({
          code: a.code,
          label: a.name,
          amount: a.balance,
          noteRef: assetNoteRef(a.code),
          isNegative: a.balance < 0,
        });
      }
      balanceLeftAssets.push({
        code: '',
        label: isId ? 'Nilai Buku Aset Tidak Lancar' : 'Net Non-Current Assets',
        amount: nonCurAssets.reduce((s, a) => s + a.balance, 0),
        noteRef: isId ? 'Catatan 7' : 'Note 7',
        isTotal: true,
      });
    }
    balanceLeftAssets.push({
      code: '',
      label: isId ? 'TOTAL ASET' : 'TOTAL ASSETS',
      amount: statements.balanceSheet.totalAssets,
      noteRef: isId ? 'Catatan 3–7' : 'Notes 3–7',
      isTotal: true,
    });

    const balanceRightLiabilitiesEquity: EmkmStatementNoteLine[] = [];
    balanceRightLiabilitiesEquity.push({ code: '', label: isId ? 'Kewajiban / Liabilitas' : 'Liabilities', amount: 0, noteRef: '', isSectionHeader: true });
    for (const a of statements.balanceSheet.liabilityAccounts.filter(hasAct)) {
      balanceRightLiabilitiesEquity.push({
        code: a.code,
        label: a.name,
        amount: a.balance,
        noteRef: isId ? 'Catatan 8' : 'Note 8',
      });
    }
    balanceRightLiabilitiesEquity.push({
      code: '',
      label: isId ? 'Jumlah Kewajiban' : 'Total Liabilities',
      amount: statements.balanceSheet.totalLiabilities,
      noteRef: isId ? 'Catatan 8' : 'Note 8',
      isTotal: true,
    });
    balanceRightLiabilitiesEquity.push({ code: '', label: isId ? 'Ekuitas Pemilik' : 'Owner Equity', amount: 0, noteRef: '', isSectionHeader: true });
    balanceRightLiabilitiesEquity.push({
      code: '3-1001',
      label: isId ? 'Modal Disetor Pemilik' : 'Paid-in Capital',
      amount: eq.totalPaidInCapital ?? eq.initialCapital + (eq.additionalCapital || 0),
      noteRef: isId ? 'Catatan 9' : 'Note 9',
    });
    balanceRightLiabilitiesEquity.push({
      code: '3-1002',
      label: isId ? 'Saldo Laba Ditahan Akhir' : 'Ending Retained Earnings',
      amount: eq.endingRetained,
      noteRef: isId ? 'Catatan 9' : 'Note 9',
    });
    balanceRightLiabilitiesEquity.push({
      code: '',
      label: isId ? 'Jumlah Ekuitas' : 'Total Equity',
      amount: statements.balanceSheet.equity,
      noteRef: isId ? 'Catatan 9' : 'Note 9',
      isTotal: true,
    });
    balanceRightLiabilitiesEquity.push({
      code: '',
      label: isId ? 'TOTAL KEWAJIBAN & EKUITAS' : 'TOTAL LIABILITIES & EQUITY',
      amount: statements.balanceSheet.totalLiabAndEquity,
      noteRef: isId ? 'Catatan 8–9' : 'Notes 8–9',
      isTotal: true,
    });

    const bioByRole = (role: UserRole, name: string): { bio: string; photoKey: EmkmBackCoverAuthor['photoKey'] } => {
      if (role === 'OWNER') {
        return {
          photoKey: 'owner',
          bio: isId
            ? `${name} adalah Pemilik Usaha sekaligus konseptor utama STEPLAB yang mengarahkan strategi bisnis ritel alas kaki, kebijakan akuntansi SAK EMKM, pengadaan aset workshop, dan pengendalian internal keuangan usaha.`
            : `${name} is the Owner and lead architect of STEPLAB overseeing retail strategy, SAK EMKM accounting policies, asset investments, and financial controls.`,
        };
      }
      if (role === 'TREASURER') {
        return {
          photoKey: 'treasurer',
          bio: isId
            ? `${name} bertugas sebagai Bendahara Keuangan yang memverifikasi persetujuan pengisian dana kas kecil, mengelola pembayaran utang termin pemasok, penagihan piutang, serta penyusunan Laporan Keuangan dan CALK.`
            : `${name} serves as Finance Treasurer handling petty cash funding approvals, payable/receivable settlements, and SAK EMKM financial reporting.`,
        };
      }
      if (name.toLowerCase().includes('sinta') || name.toLowerCase().includes('gudang')) {
        return {
          photoKey: 'warehouse',
          bio: isId
            ? `${name} bertanggung jawab atas operasional Sub Sistem Pembelian, penerimaan batch stok FIFO/Moving Average, pengelolaan retur pembelian, dan akurasi nilai persediaan gudang STEPLAB.`
            : `${name} manages Purchasing, FIFO batch receiving, purchase returns, and warehouse inventory valuation at STEPLAB.`,
        };
      }
      return {
        photoKey: 'cashier',
        bio: isId
          ? `${name} menangani Sub Sistem Penjualan di Kasir POS serta layanan workshop Pro Shoe Care STEPLAB, memastikan setiap penjualan barang, jasa perawatan, dan diskon tercatat akurat ke jurnal.`
          : `${name} operates the Sales POS and Pro Shoe Care workshop counter at STEPLAB, ensuring accurate sales and service journal postings.`,
      };
    };

    const authors: EmkmBackCoverAuthor[] = users.map((u) => {
      const { bio, photoKey } = bioByRole(u.role, u.name);
      const initials = u.name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((p) => p[0].toUpperCase())
        .join('');
      return {
        id: u.id,
        name: u.name,
        roleLabel: formatUserRoleLabel(u.role, language),
        jobTitle: u.jobTitle || formatUserRoleLabel(u.role, language),
        bio,
        initials,
        photoKey,
      };
    });

    return {
      cover,
      toc,
      profile,
      policies,
      coaRows,
      initialEvents: toEventRows(initialOpeningJournals),
      allChronologicalEvents: toEventRows(sortedJournals),
      purchaseSubsystem,
      salesSubsystem,
      reportingSubsystem,
      incomeLines,
      equityLines,
      balanceLeftAssets,
      balanceRightLiabilitiesEquity,
      calkDataset,
      authors,
    };
  }
}

export const erpService = new ERPManager();


