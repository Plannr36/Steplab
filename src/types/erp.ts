export type AccountType = 'ASSET' | 'LIABILITY' | 'EQUITY' | 'REVENUE' | 'COGS' | 'EXPENSE';
export type NormalBalance = 'DEBIT' | 'CREDIT';
export type ReportPosition = 'BALANCE_SHEET' | 'INCOME_STATEMENT';

// --- AUTHENTICATION & ROLE-BASED ACCESS CONTROL (PEMILIK, BENDAHARA, KARYAWAN, PEMBELI EKSTERNAL) ---
export type UserRole = 'OWNER' | 'TREASURER' | 'STAFF' | 'BUYER';

export interface UserAccount {
  id: string;
  name: string;
  username: string;
  password: string;
  role: UserRole;
  jobTitle: string;
  linkedCustomerId?: string;
  phone?: string;
  address?: string;
  isActive: boolean;
  isSystemDefault?: boolean;
  createdAt: string;
}

export interface BuyerCartItem {
  productId: string;
  itemKind: 'PRODUCT' | 'SERVICE';
  name: string;
  unitPrice: number;
  qty: number;
  unit: string;
  skuOrCode: string;
  imageKey?: Product['imageKey'];
}

export type PermissionKey =
  | 'VIEW_REPORTS'
  | 'EXPORT_EXCEL'
  | 'VIEW_COA_READONLY'
  | 'MANAGE_COA'
  | 'MANAGE_RECEIVABLES_SENSITIVE'
  | 'MANAGE_PAYABLES_AND_BONDS'
  | 'MANAGE_ASSETS_AND_PAYROLL'
  | 'MANAGE_CAPITAL_EQUITY'
  | 'MANAGE_MANUAL_JOURNAL_VOID'
  | 'APPROVE_PETTY_CASH'
  | 'MANAGE_USERS';

export interface StaffPermissionPolicy {
  allowStaffViewReports: boolean;
  allowStaffExportExcel: boolean;
  allowStaffViewCOAReadOnly: boolean;
  allowStaffManageReceivableSensitive: boolean;
  allowStaffManagePayablesAndBonds: boolean;
  allowStaffManageAssetsAndPayroll: boolean;
  allowStaffManageCapitalEquity: boolean;
  allowStaffManualJournalAndVoid: boolean;
}

export interface AccountCategory {
  id: string;
  name: string;
  nameEn: string;
  prefix: string;
  baseType: AccountType;
  reportPosition: ReportPosition;
  defaultNormal: NormalBalance;
  isSystem?: boolean;
}

export interface Account {
  code: string;
  name: string;
  type: AccountType;
  normal: NormalBalance;
  categoryId?: string;
  description?: string;
  isActive?: boolean;
  isSystem?: boolean;
  singleEntryGroup?: SingleEntryGroup;
  singleEntryLabel?: string;
}

export type CatalogItemKind = 'FOOTWEAR' | 'ACCESSORY';
export type ValuationMethod = 'FIFO' | 'MOVING_AVERAGE' | 'SELECTIVE' | 'NON_STOCK';
export type CustomerTier = 'RETAIL' | 'GROSIR' | 'JASA';

export interface Vendor {
  id: string;
  code: string;
  name: string;
  category: string;
  address: string;
  phone: string;
  paymentTerms: string;
  defaultCreditDays?: number;
  defaultDiscountPct?: number;
  defaultDiscountDays?: number;
  isActive?: boolean;
}

export interface Product {
  id: string;
  itemCode?: string;
  name: string;
  sku: string;
  category: string;
  unit: string;
  valuationMethod?: ValuationMethod;
  initialCost?: number;
  initialStock?: number;
  defaultPrice: number;
  minStockAlert: number;
  itemType?: CatalogItemKind;
  sizes?: string[];
  material?: string;
  colorway?: string;
  description?: string;
  imageKey?: 'sneakers' | 'running' | 'court' | 'oxford' | 'sandals' | 'care';
}

export interface ShoeCareService {
  id: string;
  code: string;
  name: string;
  nameEn: string;
  category: string;
  price: number;
  priceRangeLabel?: string;
  durationEstimate: string;
  durationEstimateEn: string;
  suitableMaterials: string;
  suitableMaterialsEn: string;
  description: string;
  descriptionEn: string;
}

export interface Customer {
  id: string;
  code?: string;
  name: string;
  phone: string;
  type: 'WALK_IN' | 'RETAIL' | 'COMMUNITY';
  customerTier?: CustomerTier;
  address?: string;
  creditLimit?: number;
}

export type DiscountInputMode = 'PERCENT' | 'AMOUNT';

export interface InventoryBatch {
  id: string;
  productId: string;
  batchCode: string;
  date: string;
  qtyIn: number;
  qtyRemaining: number;
  unitCost: number;
  grossUnitCost?: number;
  freightCost?: number;
  directDiscountAmount?: number;
  netPayableAmount?: number;
  paymentSource?: 'CASH' | 'BANK' | 'CREDIT';
  vendorId?: string;
  supplier?: string;
  valuationMethod?: ValuationMethod;
}

export interface InventoryMovement {
  id: string;
  date: string;
  type: 'IN_PURCHASE' | 'OUT_SALE' | 'IN_RETURN_SALE' | 'OUT_RETURN_PURCHASE';
  productId: string;
  batchId: string;
  batchCode?: string;
  refNo: string;
  qty: number;
  unitCost?: number;
  totalCost: number;
  note?: string;
}

export interface FIFOLayerAllocation {
  batchId: string;
  batchCode: string;
  date: string;
  unitCost: number;
  qtyTaken: number;
  subtotalCost: number;
  remainingBefore: number;
  remainingAfter: number;
}

export interface FIFOAllocationResult {
  success: boolean;
  allocations: FIFOLayerAllocation[];
  totalCOGS: number;
  averageUnitCost: number;
  error?: string;
  available?: number;
}

export interface SalesOrderItem {
  productId: string;
  productName: string;
  itemKind?: 'PRODUCT' | 'SERVICE';
  qty: number;
  returnedQty?: number;
  preferredBatchId?: string;
  unitPrice: number;
  subtotal: number;
  cogs: number;
  allocations: FIFOLayerAllocation[];
}

export interface SalesOrder {
  invoiceNo: string;
  date: string;
  customerId: string;
  customerName: string;
  paymentMethod: 'CASH' | 'BANK' | 'CREDIT';
  items: SalesOrderItem[];
  grossSale?: number;
  tradeDiscountMode?: DiscountInputMode;
  tradeDiscountValue?: number;
  tradeDiscountAmount?: number;
  tradeDiscountNote?: string;
  paymentTermsLabel?: string;
  totalSale: number;
  totalCOGS: number;
  grossProfit: number;
  returnedAmount?: number;
  createdByUserId?: string;
  createdByName?: string;
  createdByRole?: UserRole;
}

export type JournalCategory =
  | 'GENERAL'
  | 'SALES'
  | 'PURCHASE'
  | 'CASH_IN'
  | 'CASH_OUT'
  | 'CASH_BANK'
  | 'PAYROLL'
  | 'FIXED_ASSET'
  | 'LOAN_BOND';

export interface JournalLine {
  accountCode: string;
  accountName: string;
  debit: number;
  credit: number;
}

export interface JournalEntry {
  id: string;
  date: string;
  refNo: string;
  memo: string;
  journalCategory?: JournalCategory;
  eventTitle?: string;
  lines: JournalLine[];
  createdByUserId?: string;
  createdByName?: string;
  createdByRole?: UserRole;
  createdAtIso?: string;
}

export interface ChronologicalEventRow {
  no: number;
  id: string;
  date: string;
  formattedDateIndo: string;
  refNo: string;
  category: JournalCategory;
  categoryLabel: string;
  eventDescription: string;
  amount: number;
}

export type ExpensePaymentSource = 'CASH' | 'BANK' | 'CREDIT' | 'PETTY_CASH' | 'NON_CASH';

export interface ExpenseRecord {
  id: string;
  refNo: string;
  date: string;
  expenseAccountCode: string;
  expenseAccountName: string;
  amount: number;
  paymentSource: ExpensePaymentSource;
  paymentAccountCode: string;
  paymentAccountName: string;
  memo: string;
  isAdjusted?: boolean;
  isAdjustmentEntry?: boolean;
  targetOriginalRef?: string;
  diffAmount?: number;
  createdByUserId?: string;
  createdByName?: string;
  createdByRole?: UserRole;
}

export interface AccountBalance {
  code: string;
  name: string;
  type: AccountType;
  normal: NormalBalance;
  debit: number;
  credit: number;
  balance: number;
}

export interface LedgerEntry {
  date: string;
  refNo: string;
  memo: string;
  debit: number;
  credit: number;
  runningBalance: number;
}

export interface CapitalRecord {
  id: string;
  refNo: string;
  date: string;
  type: 'INITIAL' | 'ADDITIONAL';
  amount: number;
  targetAccountCode: string;
  targetAccountName: string;
  capitalAccountCode: string;
  capitalAccountName: string;
  memo: string;
  createdByUserId?: string;
  createdByName?: string;
  createdByRole?: UserRole;
}

export interface FinancialStatements {
  balances: Record<string, AccountBalance>;
  incomeStatement: {
    revenueAccounts: AccountBalance[];
    totalRevenue: number;
    cogsAccounts: AccountBalance[];
    totalCOGS: number;
    grossProfit: number;
    expenseAccounts: AccountBalance[];
    totalExpenses: number;
    netIncome: number;
    operatingMarginPct: number;
  };
  equityStatement: {
    initialCapital: number;
    additionalCapital?: number;
    totalPaidInCapital?: number;
    initialRetained: number;
    netIncome: number;
    prive: number;
    endingRetained: number;
    totalEquity: number;
  };
  balanceSheet: {
    assetAccounts: AccountBalance[];
    totalAssets: number;
    liabilityAccounts: AccountBalance[];
    totalLiabilities: number;
    equity: number;
    totalLiabAndEquity: number;
    balanceDifference: number;
    isBalanced: boolean;
  };
}

export type AssetCategory =
  | 'LAND'
  | 'BUILDING'
  | 'EQUIPMENT'
  | 'OFFICE_EQUIPMENT'
  | 'NATURAL_RESOURCE'
  | 'INTANGIBLE';

export type DepreciationMethod =
  | 'NON_DEPRECIABLE'
  | 'STRAIGHT_LINE'
  | 'WORKING_HOURS'
  | 'DOUBLE_DECLINING'
  | 'SUM_OF_YEARS'
  | 'DEPLETION'
  | 'AMORTIZATION';

export type AssetStatus = 'ACTIVE' | 'DISPOSED';

export type AssetHistoryActionType =
  | 'ACQUISITION'
  | 'DEPRECIATION'
  | 'DEPLETION'
  | 'AMORTIZATION'
  | 'IMPROVEMENT'
  | 'DISPOSAL'
  | 'PAYABLE_SETTLEMENT'
  | 'EXPENSE';

export interface AssetHistoryItem {
  id: string;
  date: string;
  refNo: string;
  actionType: AssetHistoryActionType;
  description: string;
  calculationDetail: string;
  amount: number;
}

export interface AssetCapitalizedCosts {
  notaryFee: number;
  permitFee: number;
  shippingFee: number;
  landPrepFee: number;
  otherInstallationFee: number;
  restorationProvision: number;
}

export interface FixedAssetRecord {
  id: string;
  assetCode: string;
  name: string;
  category: AssetCategory;
  depreciationMethod: DepreciationMethod;
  acquisitionDate: string;
  status: AssetStatus;
  basePurchasePrice: number;
  capitalizedCosts: AssetCapitalizedCosts;
  totalAcquisitionCost: number;
  accumulatedDepreciation: number;
  residualValue: number;
  usefulLifeYears: number;
  originalUsefulLifeYears: number;
  yearsElapsed: number;
  totalEstimatedHoursOrUnits: number;
  remainingHoursOrUnits: number;
  usedHoursOrUnits: number;
  bookValueBaseForProspective: number;
  remainingLifeAtRevision: number;
  yearsElapsedSinceRevision: number;
  payableRemaining: number;
  assetAccountCode: string;
  accumAccountCode?: string;
  expenseAccountCode?: string;
  lastActionDate?: string;
  disposalInfo?: {
    date: string;
    type: 'SALE' | 'RETIREMENT';
    proceeds: number;
    gainOrLoss: number;
    buyerPenaltyPaid: number;
    refNo: string;
  };
  history: AssetHistoryItem[];
}

export interface PrepaidInsurancePolicy {
  id: string;
  refNo: string;
  policyName: string;
  assetId?: string;
  assetName?: string;
  startDate: string;
  totalYears: number;
  totalMonths: number;
  totalPremium: number;
  remainingAmount: number;
  monthsAmortized: number;
  status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
}

// --- PETTY CASH (KAS KECIL) ---
export type PettyCashMethod = 'IMPREST' | 'FLUCTUATING';
export type PettyCashTxType = 'ESTABLISH' | 'EXPENSE' | 'REPLENISH' | 'SWITCH_METHOD' | 'ADJUST_CEILING';
export type PettyCashStatus = 'PENDING_REPLENISHMENT' | 'REPLENISHED' | 'POSTED';

export interface PettyCashConfig {
  isEstablished: boolean;
  method: PettyCashMethod;
  ceilingAmount: number;
  bookBalance: number;
  physicalCashBalance: number;
  custodianName: string;
  fundingAccountCode: string;
  establishedDate: string;
}

export interface PettyCashTransaction {
  id: string;
  refNo: string;
  date: string;
  type: PettyCashTxType;
  methodAtTx: PettyCashMethod;
  categoryAccountCode?: string;
  categoryAccountName?: string;
  expenseLabel?: string;
  receiptRef?: string;
  description: string;
  amount: number;
  cashDiscrepancy?: number;
  status: PettyCashStatus;
  journalEntryId?: string;
  replenishedByRef?: string;
  createdByUserId?: string;
  createdByName?: string;
  createdByRole?: UserRole;
  requestedByUserId?: string;
  requestedByName?: string;
  requestedByRole?: UserRole;
  approvedByUserId?: string;
  approvedByName?: string;
  approvedByRole?: UserRole;
  approvedAtIso?: string;
  fundingRequestId?: string;
}

export type PettyCashFundingRequestType = 'REPLENISH' | 'ESTABLISH' | 'ADD_CEILING';
export type PettyCashFundingRequestStatus = 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED' | 'CANCELLED';

export interface PettyCashFundingRequest {
  id: string;
  refNo: string;
  requestType: PettyCashFundingRequestType;
  methodAtRequest: PettyCashMethod;
  date: string;
  fundingAccountCode: string;
  fundingAccountName: string;
  amount: number;
  actualPhysicalCount?: number;
  customTopUpAmount?: number;
  custodianName?: string;
  notes?: string;
  status: PettyCashFundingRequestStatus;
  requestedByUserId: string;
  requestedByName: string;
  requestedByRole: UserRole;
  requestedAtIso: string;
  reviewedByUserId?: string;
  reviewedByName?: string;
  reviewedByRole?: UserRole;
  reviewedAtIso?: string;
  rejectionReason?: string;
  postedTransactionId?: string;
  postedJournalEntryId?: string;
}

export interface JournalConfirmationPreview {
  title: string;
  subtitle?: string;
  summaryRows: { label: string; value: string; highlight?: boolean }[];
  formulaText: string;
  journalLines: JournalLine[];
  impactBefore?: { label: string; value: string }[];
  impactAfter?: { label: string; value: string }[];
  warningText?: string;
  createdByName?: string;
  createdByRole?: UserRole;
}

// --- ACCOUNTS RECEIVABLE (PIUTANG DAGANG) ---
export type ReceivableStatus = 'OPEN' | 'PARTIAL' | 'PAID' | 'WRITTEN_OFF' | 'RECOVERED';
export type WriteOffMethod = 'ALLOWANCE' | 'DIRECT';
export type ReceivablePaymentType =
  | 'NO_DISCOUNT_REGULAR'
  | 'WITH_DISCOUNT'
  | 'FORFEITED_DISCOUNT'
  | 'RECOVERY';

export interface ReceivablePaymentRecord {
  id: string;
  refNo: string;
  date: string;
  paymentType: ReceivablePaymentType;
  cashReceived: number;
  discountGiven: number;
  totalSettled: number;
  targetAccountCode: string;
  notes: string;
  journalEntryId: string;
}

export interface ReceivableHistoryItem {
  id: string;
  date: string;
  refNo: string;
  actionType: 'CREDIT_SALE' | 'PAYMENT' | 'DISCOUNT_PAYMENT' | 'WRITE_OFF' | 'RECOVERY';
  description: string;
  calculationDetail: string;
  amount: number;
}

export interface ReceivableInvoice {
  id: string;
  invoiceNo: string;
  customerId: string;
  customerName: string;
  issueDate: string;
  dueDate: string;
  description: string;
  hasDiscountClause: boolean;
  discountPercent: number;
  discountDays: number;
  netDays: number;
  termsLabel: string;
  discountDeadlineDate?: string;
  revenueAccountCode: string;
  grossAmount?: number;
  tradeDiscountAmount?: number;
  tradeDiscountNote?: string;
  originalAmount: number;
  paidAmount: number;
  discountTakenAmount: number;
  writtenOffAmount: number;
  recoveredAmount: number;
  status: ReceivableStatus;
  writeOffMethod?: WriteOffMethod;
  writeOffDate?: string;
  writeOffReason?: string;
  payments: ReceivablePaymentRecord[];
  history: ReceivableHistoryItem[];
}

// --- ACCOUNTS PAYABLE & PURCHASE DISCOUNTS (UTANG USAHA & DISKON PEMBELIAN) ---
export type PayableStatus = 'OPEN' | 'PARTIAL' | 'PAID';
export type PayablePaymentType = 'NO_DISCOUNT_REGULAR' | 'WITH_DISCOUNT' | 'FORFEITED_DISCOUNT';

export interface PayablePaymentRecord {
  id: string;
  refNo: string;
  date: string;
  paymentType: PayablePaymentType;
  cashPaid: number;
  discountReceived: number;
  totalSettled: number;
  sourceAccountCode: string;
  notes: string;
  journalEntryId: string;
}

export interface PayableHistoryItem {
  id: string;
  date: string;
  refNo: string;
  actionType: 'CREDIT_PURCHASE' | 'PAYMENT' | 'DISCOUNT_PAYMENT';
  description: string;
  calculationDetail: string;
  amount: number;
}

export interface PayableInvoice {
  id: string;
  billNo: string;
  supplierName: string;
  issueDate: string;
  dueDate: string;
  description: string;
  productId?: string;
  batchId?: string;
  batchCode?: string;
  grossAmount: number;
  directDiscountAmount: number;
  originalAmount: number;
  hasDiscountClause: boolean;
  discountPercent: number;
  discountDays: number;
  netDays: number;
  termsLabel: string;
  discountDeadlineDate?: string;
  paidAmount: number;
  discountReceivedAmount: number;
  status: PayableStatus;
  payments: PayablePaymentRecord[];
  history: PayableHistoryItem[];
}

export interface PurchaseOrderRecord {
  id: string;
  refNo: string;
  date: string;
  vendorId?: string;
  supplierName: string;
  productId: string;
  productName: string;
  batchId: string;
  batchCode: string;
  qty: number;
  unitCost: number;
  grossTotal: number;
  freightCost?: number;
  discountMode?: DiscountInputMode;
  discountValue?: number;
  directDiscountAmount: number;
  discountNote?: string;
  netTotal: number;
  paymentSource: 'CASH' | 'BANK' | 'CREDIT';
  termsLabel: string;
  payableId?: string;
  journalEntryId: string;
  createdByUserId?: string;
  createdByName?: string;
  createdByRole?: UserRole;
}

export interface PurchaseReturnRecord {
  id: string;
  refNo: string;
  date: string;
  purchaseOrderId?: string;
  batchId: string;
  batchCode: string;
  productId: string;
  productName: string;
  supplierName: string;
  qty: number;
  unitCost: number;
  totalReturnCost: number;
  refundTarget: 'PAYABLE' | 'CASH' | 'BANK';
  reason: string;
  journalEntryId: string;
  createdByUserId?: string;
  createdByName?: string;
  createdByRole?: UserRole;
}

export interface SalesReturnRecord {
  id: string;
  refNo: string;
  date: string;
  invoiceNo: string;
  customerId: string;
  customerName: string;
  productId: string;
  productName: string;
  qty: number;
  unitPrice: number;
  totalRefundAmount: number;
  totalRestoredCogs: number;
  refundMethod: 'RECEIVABLE' | 'CASH' | 'BANK';
  reason: string;
  restoredBatchCode?: string;
  journalEntryId: string;
  createdByUserId?: string;
  createdByName?: string;
  createdByRole?: UserRole;
}

export interface UnifiedStockMutationRow {
  id: string;
  date: string;
  refNo: string;
  itemCode: string;
  productId: string;
  productName: string;
  valuationMethod: ValuationMethod;
  mutationType: InventoryMovement['type'];
  batchCode: string;
  qtyIn: number;
  unitCostIn: number;
  qtyOut: number;
  cogsOut: number;
  balanceQty: number;
  balanceValue: number;
  note?: string;
}

export type AgingBucketKey = 'CURRENT' | 'DAYS_1_30' | 'DAYS_31_60' | 'DAYS_61_90' | 'OVER_90';

export interface AgingBucketRow {
  bucket: AgingBucketKey;
  label: string;
  labelEn: string;
  invoiceCount: number;
  totalBalance: number;
  estimatedLossPct: number;
  estimatedUncollectible: number;
}

export interface AllowanceProvisionRecord {
  id: string;
  refNo: string;
  date: string;
  basis: 'AGING_SCHEDULE' | 'RECEIVABLES_PCT' | 'CREDIT_SALES_PCT';
  basisDetail: string;
  targetAllowanceBalance: number;
  previousAllowanceBalance: number;
  adjustmentAmount: number;
  journalEntryId: string;
}

export interface DiscountAnalysisRecord {
  id: string;
  date: string;
  scope?: 'SALES_RECEIVABLE' | 'PURCHASE_PAYABLE';
  invoiceNo?: string;
  customerName?: string;
  invoiceAmount: number;
  discountPercent: number;
  discountDays: number;
  netDays: number;
  opportunityReturnAnnualPct: number;
  opportunityDescription: string;
  impliedAnnualDiscountCostPct: number;
  discountRupiahValue: number;
  opportunityRupiahValue: number;
  netBenefitTakingDiscount: number;
  recommendation: 'TAKE_DISCOUNT' | 'FORGO_DISCOUNT';
  explanation: string;
}

export interface ERPData {
  seedVersion?: string;
  accountCategories?: AccountCategory[];
  chartOfAccounts: Account[];
  vendors?: Vendor[];
  products: Product[];
  services: ShoeCareService[];
  customers: Customer[];
  inventoryBatches: InventoryBatch[];
  inventoryMovements: InventoryMovement[];
  salesOrders: SalesOrder[];
  purchaseOrders?: PurchaseOrderRecord[];
  purchaseReturns?: PurchaseReturnRecord[];
  salesReturns?: SalesReturnRecord[];
  journalEntries: JournalEntry[];
  fixedAssets?: FixedAssetRecord[];
  prepaidInsurances?: PrepaidInsurancePolicy[];
  pettyCashConfig?: PettyCashConfig;
  pettyCashTransactions?: PettyCashTransaction[];
  pettyCashFundingRequests?: PettyCashFundingRequest[];
  receivables?: ReceivableInvoice[];
  payables?: PayableInvoice[];
  allowanceRecords?: AllowanceProvisionRecord[];
  discountAnalyses?: DiscountAnalysisRecord[];
  users?: UserAccount[];
  staffPermissions?: StaffPermissionPolicy;
  singleEntryTransactions?: SingleEntryTransaction[];
  calkSectionOverrides?: Record<string, string>;
  calkCustomNotes?: CalkCustomNote[];
  initialCapital: number;
  initialRetainedEarnings: number;
  prive: number;
}

export type ExcelTxTypeFilter =
  | 'ALL'
  | 'PJ'
  | 'PB'
  | 'JU'
  | 'BB'
  | 'AJP'
  | 'KK'
  | 'AR'
  | 'AP'
  | 'AST'
  | 'MD';

export type ExcelSheetLayoutMode = 'COMBINED_SINGLE_SHEET' | 'SPLIT_TWO_SHEETS';

export interface ExcelExportFilterOptions {
  startDate: string;
  endDate: string;
  accountScope: 'ACTIVE' | 'ALL' | string;
  txType: ExcelTxTypeFilter;
  includeInventorySection: boolean;
  productId: 'ALL' | string;
  sheetLayout: ExcelSheetLayoutMode;
}

export interface LedgerExportTxRow {
  date: string;
  tp: Exclude<ExcelTxTypeFilter, 'ALL'>;
  refNo: string;
  description: string;
  deptNo: string;
  debit: number;
  credit: number;
  projectNo: string;
  createdBy?: string;
}

export interface LedgerExportAccountBlock {
  accountCode: string;
  accountName: string;
  normal: NormalBalance;
  openingDebit: number;
  openingCredit: number;
  rows: LedgerExportTxRow[];
  totalMutationDebit: number;
  totalMutationCredit: number;
  endingDebit: number;
  endingCredit: number;
  netMutation: number;
}

export interface GeneralLedgerExportDataset {
  title: string;
  entityName: string;
  periodLabel: string;
  extractedAt: string;
  startDate: string;
  endDate: string;
  blocks: LedgerExportAccountBlock[];
  grandTotalMutationDebit: number;
  grandTotalMutationCredit: number;
  grandNetMutation: number;
}

export interface InventoryMutationExportRow {
  date: string;
  tp: 'PB' | 'PJ';
  refNo: string;
  productId: string;
  productName: string;
  batchCode: string;
  purchaseQty: number;
  purchaseUnitCost: number;
  purchaseTotalCost: number;
  cogsQty: number;
  cogsUnitCost: number;
  cogsTotalCost: number;
  stockQty: number;
  stockUnitCost: number;
  stockTotalCost: number;
}

export interface InventoryCogsExportDataset {
  title: string;
  periodLabel: string;
  productScopeLabel: string;
  openingQty: number;
  openingUnitCost: number;
  openingTotalCost: number;
  rows: InventoryMutationExportRow[];
  totalPurchaseQty: number;
  totalPurchaseCost: number;
  totalCogsQty: number;
  totalCogsCost: number;
  endingQty: number;
  endingUnitCost: number;
  endingTotalCost: number;
}

export type ChartOfAccountsExportScope = 'FILTERED' | 'ALL' | 'ACTIVE_ONLY' | 'WITH_ACTIVITY';

export interface ChartOfAccountsExportOptions {
  scope: ChartOfAccountsExportScope;
  searchQuery?: string;
  categoryId?: string;
  statusFilter?: 'ALL' | 'ACTIVE' | 'INACTIVE';
}

export interface ChartOfAccountsExportRow {
  code: string;
  name: string;
  categoryId: string;
  categoryName: string;
  categoryPrefix: string;
  accountType: AccountType;
  reportPosition: ReportPosition;
  normal: NormalBalance;
  isContra: boolean;
  isActive: boolean;
  isSystem: boolean;
  txCount: number;
  debitMutation: number;
  creditMutation: number;
  balance: number;
  netCategoryContribution: number;
  description: string;
}

export interface ChartOfAccountsExportGroup {
  categoryId: string;
  categoryPrefix: string;
  categoryName: string;
  baseType: AccountType;
  reportPosition: ReportPosition;
  defaultNormal: NormalBalance;
  hasContraAccounts: boolean;
  rows: ChartOfAccountsExportRow[];
  accountCount: number;
  activeCount: number;
  totalTxCount: number;
  totalDebitMutation: number;
  totalCreditMutation: number;
  netCategoryBalance: number;
}

export interface ChartOfAccountsTypeSummaryRow {
  accountType: AccountType;
  label: string;
  accountCount: number;
  totalDebitMutation: number;
  totalCreditMutation: number;
  netTypeBalance: number;
}

export interface ChartOfAccountsExportDataset {
  title: string;
  entityName: string;
  scopeLabel: string;
  extractedAt: string;
  groups: ChartOfAccountsExportGroup[];
  typeSummaries: ChartOfAccountsTypeSummaryRow[];
  totalAccounts: number;
  activeAccounts: number;
  inactiveAccounts: number;
  totalTxCount: number;
  grandTotalDebitMutation: number;
  grandTotalCreditMutation: number;
}

export interface CalkCustomNote {
  id: string;
  title: string;
  content: string;
  updatedAt: string;
  updatedByName?: string;
}

export interface CalkSubTable {
  title: string;
  headers: string[];
  rows: (string | number)[][];
  numericColIndices?: number[];
  integerColIndices?: number[];
  totalRow?: (string | number)[];
}

export interface CalkNoteSection {
  noteNumber: number;
  key: string;
  title: string;
  category: 'GENERAL' | 'POLICY' | 'ASSET' | 'LIABILITY_EQUITY' | 'PROFIT_LOSS' | 'CUSTOM';
  defaultNarrative: string;
  customNarrative?: string;
  effectiveNarrative: string;
  isEdited: boolean;
  isCustom: boolean;
  customNoteId?: string;
  tables: CalkSubTable[];
}

export interface FinancialStatementsCalkDataset {
  entityName: string;
  reportTitle: string;
  periodLabel: string;
  currencyLabel: string;
  preparedBy: string;
  roleLabel: string;
  extractedAt: string;
  statements: FinancialStatements;
  notes: CalkNoteSection[];
}

export interface FIFOCardEvent {
  id: string;
  date: string;
  type: 'PURCHASE' | 'SALE' | 'PURCHASE_RETURN' | 'SALES_RETURN';
  refNo: string;
  qty: number;
  unitCost: number;
  batchCode?: string;
  sellingUnitPrice?: number;
  note?: string;
  isSimulated?: boolean;
}

export interface FIFOCardLayer {
  batchRef: string;
  date: string;
  qty: number;
  unitCost: number;
  totalCost: number;
}

export interface FIFOCardEventBlock {
  eventId: string;
  date: string;
  type: 'OPENING' | 'PURCHASE' | 'SALE' | 'PURCHASE_RETURN' | 'SALES_RETURN';
  refNo: string;
  note: string;
  isSimulated: boolean;
  purchase?: {
    unit: number;
    unitCost: number;
    totalCost: number;
  };
  cogsLayers: FIFOCardLayer[];
  remainingLayers: FIFOCardLayer[];
  endingQtyAfter: number;
  endingValueAfter: number;
  shortfallQty?: number;
  errorMessage?: string;
}

export interface FIFOCardFlatRow {
  rowKey: string;
  eventId: string;
  isFirstSubRow: boolean;
  isSimulated: boolean;
  rowType: 'OPENING' | 'PURCHASE' | 'SALE' | 'PURCHASE_RETURN' | 'SALES_RETURN';
  date: string;
  refNo: string;
  note: string;
  purchaseUnit: number | null;
  purchaseUnitCost: number | null;
  purchaseTotalCost: number | null;
  cogsUnit: number | null;
  cogsUnitCost: number | null;
  cogsTotalCost: number | null;
  stockUnit: number | null;
  stockUnitCost: number | null;
  stockTotalCost: number | null;
  hasShortfall?: boolean;
}

export interface FIFOCardResult {
  productId: string;
  productName: string;
  productSku: string;
  productUnit: string;
  valuationMethod?: ValuationMethod;
  startDate: string;
  endDate: string;
  openingQty: number;
  openingValue: number;
  openingLayers: FIFOCardLayer[];
  blocks: FIFOCardEventBlock[];
  flatRows: FIFOCardFlatRow[];
  totalPurchaseQty: number;
  totalPurchaseValue: number;
  totalCogsQty: number;
  totalCogsValue: number;
  endingQty: number;
  endingValue: number;
  endingLayers: FIFOCardLayer[];
  validationErrors: string[];
}

// --- SINGLE-ENTRY INPUT -> DOUBLE-ENTRY OUTPUT SYSTEM ---
export type SingleEntryActivityType =
  | 'Pemasukan'
  | 'Pengeluaran'
  | 'Penjualan Kredit'
  | 'Pembelian Kredit'
  | 'Pelunasan Piutang'
  | 'Pembayaran Utang'
  | 'Mutasi Kas/Bank'
  | 'Penyesuaian/Non-Kas';

export type SingleEntryPaymentAccount =
  | 'Kas di Bank'
  | 'Kas di Tangan'
  | 'Kas Kecil'
  | 'Non-Kas/Kredit';

export type SingleEntryGroup =
  | 'Modal & Ekuitas'
  | 'Mutasi Kas & Kas Kecil'
  | 'Pendapatan Usaha'
  | 'Persediaan & HPP'
  | 'Piutang & Utang'
  | 'Aset Tetap & Dibayar Di Muka'
  | 'Beban Operasional'
  | 'Penyesuaian Non-Kas';

export interface SingleEntrySimplifiedCoAItem {
  id: string;
  group: SingleEntryGroup;
  label: string;
  accountCode: string;
  accountName: string;
  accountType: AccountType;
  normalBalance: NormalBalance;
  contraAccountCode?: string;
  contraAccountName?: string;
  reportTarget: string;
  allowedActivities: SingleEntryActivityType[];
  isCustom?: boolean;
}

export interface SingleEntryTransaction {
  id: string;
  refNo: string;
  date: string;
  activityType: SingleEntryActivityType;
  posAccountCode: string;
  posAccountLabel: string;
  paymentAccount: SingleEntryPaymentAccount;
  targetCashAccount?: SingleEntryPaymentAccount;
  description: string;
  partyName: string;
  amountIn: number;
  amountOut: number;
  discountAmount: number;
  feeOrFreightAmount: number;
  syncedToMainLedger?: boolean;
  createdByUserId?: string;
  createdByName?: string;
  createdByRole?: UserRole;
}

export interface SingleEntryConvertedJournal {
  sourceId: string;
  refNo: string;
  date: string;
  activityType: SingleEntryActivityType;
  memo: string;
  partyName: string;
  lines: JournalLine[];
  totalDebit: number;
  totalCredit: number;
  isBalanced: boolean;
}

export interface SingleEntryTrialBalanceRow {
  code: string;
  name: string;
  type: AccountType;
  normal: NormalBalance;
  singleEntryGroup: string;
  debitMutation: number;
  creditMutation: number;
  endingDebit: number;
  endingCredit: number;
  netBalance: number;
}

export interface SingleEntryPartyLedgerTx {
  refNo: string;
  date: string;
  activityType: string;
  description: string;
  charged: number;
  settled: number;
  discount: number;
  fee: number;
  runningBalance: number;
}

export interface SingleEntryPartyLedgerCard {
  partyName: string;
  totalCharged: number;
  totalSettled: number;
  totalDiscount: number;
  totalFee: number;
  endingBalance: number;
  transactions: SingleEntryPartyLedgerTx[];
}

export interface SingleEntryCashAccountSummary {
  paymentAccount: Exclude<SingleEntryPaymentAccount, 'Non-Kas/Kredit'>;
  accountCode: string;
  accountName: string;
  totalIn: number;
  totalOut: number;
  endingBalance: number;
}

export interface SingleEntryFormulaDocItem {
  id: string;
  sheet: string;
  title: string;
  purpose: string;
  formula: string;
}

export interface SingleEntryAutoPostedResult {
  rowsWithRunningCash: (SingleEntryTransaction & {
    runningCashBalance: number;
    journalPreview: SingleEntryConvertedJournal;
  })[];
  journals: SingleEntryConvertedJournal[];
  totalJournalDebit: number;
  totalJournalCredit: number;
  isJournalBalanced: boolean;
  trialBalance: SingleEntryTrialBalanceRow[];
  ledgerByAccount: Record<
    string,
    {
      code: string;
      name: string;
      type: AccountType;
      normal: NormalBalance;
      rows: LedgerEntry[];
      totalDebit: number;
      totalCredit: number;
      endingBalance: number;
    }
  >;
  cashSummaries: SingleEntryCashAccountSummary[];
  totalCashBalance: number;
  arCards: SingleEntryPartyLedgerCard[];
  apCards: SingleEntryPartyLedgerCard[];
  totalReceivables: number;
  totalPayables: number;
  incomeStatement: {
    items: { code: string; name: string; amount: number; section: 'REVENUE' | 'COGS' | 'EXPENSE' }[];
    totalRevenue: number;
    totalCogs: number;
    grossProfit: number;
    totalExpenses: number;
    netIncome: number;
  };
  equityStatement: {
    paidInCapital: number;
    netIncome: number;
    drawingsAndDividends: number;
    endingEquity: number;
  };
  balanceSheet: {
    currentAssets: { code: string; name: string; amount: number }[];
    nonCurrentAssets: { code: string; name: string; amount: number }[];
    totalAssets: number;
    currentLiabilities: { code: string; name: string; amount: number }[];
    longTermLiabilities: { code: string; name: string; amount: number }[];
    totalLiabilities: number;
    equityItems: { name: string; amount: number }[];
    totalEquity: number;
    totalLiabilitiesAndEquity: number;
    difference: number;
    isBalanced: boolean;
  };
}

// --- COMPLETE EMKM BUSINESS PROCESS & ACCOUNTING REPORT (13-PAGE FORMAT) ---
export interface EmkmReportCover {
  programTitle: string;
  tagline: string;
  conceptualTeam: string[];
  entityName: string;
  businessFields: string[];
  headOffice: string;
  periodLabel: string;
  generatedAt: string;
}

export interface EmkmTocItem {
  id: string;
  sectionNo: string;
  title: string;
  subtitle: string;
}

export interface EmkmProfileSection {
  summaryParagraph: string;
  shortDescription: string;
  facts: { label: string; value: string }[];
  highlights: { title: string; detail: string }[];
}

export interface EmkmPolicyItem {
  code: string;
  title: string;
  description: string;
}

export interface EmkmCoaRow {
  code: string;
  name: string;
  accountType: AccountType;
  normal: NormalBalance;
  description: string;
}

export interface EmkmEventRow {
  no: number;
  id: string;
  date: string;
  formattedDate: string;
  refNo: string;
  eventDescription: string;
  categoryLabel: string;
  amount: number;
}

export interface EmkmEventJournalRow {
  kode: string;
  tanggal: string;
  accountName: string;
  isCredit: boolean;
  dr: number;
  cr: number;
  pr: string;
  check: string;
}

export interface EmkmEventLedgerRow {
  kode: string;
  tanggal: string;
  memo: string;
  dr: number;
  cr: number;
  rb: number;
  isCurrentEvent: boolean;
}

export interface EmkmEventLedgerAccountBlock {
  side: 'DEBIT' | 'CREDIT';
  accountCode: string;
  accountName: string;
  normal: NormalBalance;
  rows: EmkmEventLedgerRow[];
  endingBalance: number;
}

export interface EmkmProcessedEvent {
  eventNumber: number;
  journalId: string;
  refNo: string;
  date: string;
  formattedDate: string;
  title: string;
  memo: string;
  amount: number;
  journalRows: EmkmEventJournalRow[];
  debitLedgers: EmkmEventLedgerAccountBlock[];
  creditLedgers: EmkmEventLedgerAccountBlock[];
}

export interface EmkmSubsystemSection {
  key: 'PURCHASE' | 'SALES' | 'REPORTING';
  title: string;
  useCaseAndProcess: string[];
  formsAndReports: { name: string; role: string }[];
  standardJournals: { code: string; name: string; pattern: string }[];
  dataStorage: { storeName: string; recordCount: number; description: string }[];
  events: EmkmEventRow[];
  processedEvents: EmkmProcessedEvent[];
}

export interface EmkmStatementNoteLine {
  code: string;
  label: string;
  amount: number;
  noteRef: string;
  isTotal?: boolean;
  isSectionHeader?: boolean;
  isNegative?: boolean;
}

export interface EmkmBackCoverAuthor {
  id: string;
  name: string;
  roleLabel: string;
  jobTitle: string;
  bio: string;
  initials: string;
  photoKey: 'owner' | 'treasurer' | 'cashier' | 'warehouse';
}

export interface EmkmBusinessProcessReportDataset {
  cover: EmkmReportCover;
  toc: EmkmTocItem[];
  profile: EmkmProfileSection;
  policies: EmkmPolicyItem[];
  coaRows: EmkmCoaRow[];
  initialEvents: EmkmEventRow[];
  allChronologicalEvents: EmkmEventRow[];
  purchaseSubsystem: EmkmSubsystemSection;
  salesSubsystem: EmkmSubsystemSection;
  reportingSubsystem: EmkmSubsystemSection;
  incomeLines: EmkmStatementNoteLine[];
  equityLines: EmkmStatementNoteLine[];
  balanceLeftAssets: EmkmStatementNoteLine[];
  balanceRightLiabilitiesEquity: EmkmStatementNoteLine[];
  calkDataset: FinancialStatementsCalkDataset;
  authors: EmkmBackCoverAuthor[];
}




