import ExcelJS from 'exceljs';
import {
  ChartOfAccountsExportDataset,
  ChronologicalEventRow,
  ExcelExportFilterOptions,
  FIFOCardResult,
  GeneralLedgerExportDataset,
  InventoryCogsExportDataset,
  JournalEntry,
} from '../types/erp';
import {
  classifyJournalCategory,
  formatDate,
  JOURNAL_CATEGORY_META,
} from '../services/erpStore';

export interface DiscountSummaryExportData {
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
}

const NUM_FMT_DECIMAL_2 = '#,##0.00;-#,##0.00;0.00';
const NUM_FMT_UNIT = '#,##0';

const THIN_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
};

const SUMMARY_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: 'thin', color: { argb: 'FF94A3B8' } },
  bottom: { style: 'thin', color: { argb: 'FF94A3B8' } },
};

function appendGeneralLedgerSectionToSheet(
  ws: ExcelJS.Worksheet,
  ledger: GeneralLedgerExportDataset,
  language: 'id' | 'en'
): number {
  let rowIdx = 1;

  // Report Header Block
  const titleRow = ws.getRow(rowIdx++);
  titleRow.getCell(1).value = ledger.title;
  titleRow.getCell(1).font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FF0F172A' } };

  const entityRow = ws.getRow(rowIdx++);
  entityRow.getCell(1).value = ledger.entityName;
  entityRow.getCell(1).font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF334155' } };

  const periodRow = ws.getRow(rowIdx++);
  periodRow.getCell(1).value = `${language === 'id' ? 'Periode' : 'Period'}: ${ledger.periodLabel}`;
  periodRow.getCell(1).font = { name: 'Calibri', size: 10, color: { argb: 'FF475569' } };

  const extractRow = ws.getRow(rowIdx++);
  extractRow.getCell(1).value = `${language === 'id' ? 'Tanggal/Waktu Extract' : 'Extracted At'}: ${ledger.extractedAt}`;
  extractRow.getCell(1).font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF64748B' } };

  rowIdx++; // Blank spacing row

  if (ledger.blocks.length === 0) {
    const emptyRow = ws.getRow(rowIdx++);
    emptyRow.getCell(1).value =
      language === 'id'
        ? 'Tidak ada data akun/transaksi yang cocok dengan filter.'
        : 'No accounts or transactions match the selected filters.';
    emptyRow.getCell(1).font = { italic: true, color: { argb: 'FF64748B' } };
    return rowIdx;
  }

  for (const block of ledger.blocks) {
    // Account Header Row: Kode Akun & Nama Akun
    const accRow = ws.getRow(rowIdx++);
    accRow.getCell(1).value = block.accountCode;
    accRow.getCell(2).value = block.accountName;
    ws.mergeCells(accRow.number, 2, accRow.number, 9);
    for (let c = 1; c <= 9; c++) {
      const cell = accRow.getCell(c);
      cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF0F172A' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
      cell.border = THIN_BORDER;
    }

    // Column Header Row (9 Columns including Penginput / Peran)
    const headerRow = ws.getRow(rowIdx++);
    const headers =
      language === 'id'
        ? ['Tanggal', 'Tp', 'No. Ref.', 'Keterangan', 'No. Dept.', 'Debet', 'Kredit', 'No. Proyek', 'Penginput / Peran']
        : ['Date', 'Tp', 'Ref. No.', 'Description', 'Dept. No.', 'Debit', 'Credit', 'Project No.', 'Creator / Role'];

    headers.forEach((h, idx) => {
      const cell = headerRow.getCell(idx + 1);
      cell.value = h;
      cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF1E293B' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
      cell.alignment = {
        horizontal: idx === 5 || idx === 6 ? 'right' : idx === 1 || idx === 4 || idx === 7 ? 'center' : 'left',
        vertical: 'middle',
      };
      cell.border = THIN_BORDER;
    });

    // Opening Balance Row (Saldo Awal)
    const openRow = ws.getRow(rowIdx++);
    openRow.getCell(1).value = formatDate(ledger.startDate);
    openRow.getCell(2).value = 'SA';
    openRow.getCell(3).value = '-';
    openRow.getCell(4).value = language === 'id' ? 'Saldo Awal' : 'Opening Balance';
    openRow.getCell(5).value = '-';
    openRow.getCell(6).value = block.openingDebit;
    openRow.getCell(7).value = block.openingCredit;
    openRow.getCell(8).value = '-';
    openRow.getCell(9).value = '-';

    for (let c = 1; c <= 9; c++) {
      const cell = openRow.getCell(c);
      cell.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF334155' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFAFAFA' } };
      cell.border = THIN_BORDER;
      if (c === 2 || c === 5 || c === 8) cell.alignment = { horizontal: 'center' };
      if (c === 6 || c === 7) {
        cell.numFmt = NUM_FMT_DECIMAL_2;
        cell.alignment = { horizontal: 'right' };
      }
    }

    // Transaction Mutation Rows
    for (const tx of block.rows) {
      const r = ws.getRow(rowIdx++);
      r.getCell(1).value = formatDate(tx.date);
      r.getCell(2).value = tx.tp;
      r.getCell(3).value = tx.refNo;
      r.getCell(4).value = tx.description;
      r.getCell(5).value = tx.deptNo;
      r.getCell(6).value = tx.debit;
      r.getCell(7).value = tx.credit;
      r.getCell(8).value = tx.projectNo;
      r.getCell(9).value = tx.createdBy || '-';

      for (let c = 1; c <= 9; c++) {
        const cell = r.getCell(c);
        cell.font = { name: 'Calibri', size: 10, color: { argb: 'FF0F172A' } };
        cell.border = THIN_BORDER;
        if (c === 2 || c === 5 || c === 8) cell.alignment = { horizontal: 'center' };
        if (c === 6 || c === 7) {
          cell.numFmt = NUM_FMT_DECIMAL_2;
          cell.alignment = { horizontal: 'right' };
        }
      }
    }

    // Summary Rows below Account Block: Saldo Awal:, Total:, Saldo Akhir:, Mutasi:
    const summaryRows: {
      label: string;
      col6Val: number;
      col7Val: number | string;
      isNetMutation?: boolean;
    }[] = [
      {
        label: language === 'id' ? 'Saldo Awal:' : 'Opening Balance:',
        col6Val: block.openingDebit,
        col7Val: block.openingCredit,
      },
      {
        label: 'Total:',
        col6Val: block.totalMutationDebit,
        col7Val: block.totalMutationCredit,
      },
      {
        label: language === 'id' ? 'Saldo Akhir:' : 'Ending Balance:',
        col6Val: block.endingDebit,
        col7Val: block.endingCredit,
      },
      {
        label: language === 'id' ? 'Mutasi:' : 'Net Mutation:',
        col6Val: block.netMutation,
        col7Val:
          block.netMutation < 0
            ? language === 'id'
              ? '(Kredit > Debet)'
              : '(Credit > Debit)'
            : block.netMutation > 0
            ? language === 'id'
              ? '(Debet > Kredit)'
              : '(Debit > Credit)'
            : '-',
        isNetMutation: true,
      },
    ];

    for (const s of summaryRows) {
      const sr = ws.getRow(rowIdx++);
      sr.getCell(4).value = s.label;
      sr.getCell(4).font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF1E293B' } };
      sr.getCell(4).alignment = { horizontal: 'right' };

      const c6 = sr.getCell(6);
      c6.value = s.col6Val;
      c6.numFmt = NUM_FMT_DECIMAL_2;
      c6.alignment = { horizontal: 'right' };
      c6.font = {
        name: 'Calibri',
        size: 10,
        bold: true,
        color: { argb: s.isNetMutation && s.col6Val < 0 ? 'FFBE123C' : 'FF0F172A' },
      };

      const c7 = sr.getCell(7);
      c7.value = s.col7Val;
      if (typeof s.col7Val === 'number') {
        c7.numFmt = NUM_FMT_DECIMAL_2;
        c7.alignment = { horizontal: 'right' };
        c7.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F172A' } };
      } else {
        c7.alignment = { horizontal: 'left' };
        c7.font = { name: 'Calibri', size: 9, italic: true, color: { argb: 'FF64748B' } };
      }

      for (let c = 4; c <= 7; c++) {
        sr.getCell(c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
        sr.getCell(c).border = SUMMARY_BORDER;
      }
    }

    rowIdx++; // Blank line between account blocks
  }

  return rowIdx;
}

function appendInventoryCogsSectionToSheet(
  ws: ExcelJS.Worksheet,
  inventory: InventoryCogsExportDataset,
  startRowIdx: number,
  startDate: string,
  language: 'id' | 'en'
): number {
  let rowIdx = startRowIdx;

  // Section Banner
  const titleRow = ws.getRow(rowIdx++);
  titleRow.getCell(1).value = inventory.title;
  titleRow.getCell(1).font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FF0F172A' } };

  const metaRow = ws.getRow(rowIdx++);
  metaRow.getCell(1).value = `${language === 'id' ? 'Periode' : 'Period'}: ${inventory.periodLabel}  |  ${language === 'id' ? 'Cakupan' : 'Scope'}: ${inventory.productScopeLabel}`;
  metaRow.getCell(1).font = { name: 'Calibri', size: 10, color: { argb: 'FF475569' } };

  rowIdx++;

  // Tier 1 Grouped Header Row (Cols 1..13: A..M)
  const tier1 = ws.getRow(rowIdx++);
  tier1.getCell(1).value = language === 'id' ? 'INFORMASI TRANSAKSI' : 'TRANSACTION INFO';
  ws.mergeCells(tier1.number, 1, tier1.number, 4);

  tier1.getCell(5).value = language === 'id' ? 'PEMBELIAN' : 'PURCHASES';
  ws.mergeCells(tier1.number, 5, tier1.number, 7);

  tier1.getCell(8).value = language === 'id' ? 'HARGA POKOK PENJUALAN (HPP)' : 'COST OF GOODS SOLD (COGS)';
  ws.mergeCells(tier1.number, 8, tier1.number, 10);

  tier1.getCell(11).value = language === 'id' ? 'PERSEDIAAN / SALDO STOK' : 'INVENTORY BALANCE';
  ws.mergeCells(tier1.number, 11, tier1.number, 13);

  const tier1Colors: Record<number, string> = {
    1: 'FFE2E8F0',
    5: 'FFDBEAFE',
    8: 'FFFEF3C7',
    11: 'FFD1FAE5',
  };

  for (let c = 1; c <= 13; c++) {
    const cell = tier1.getCell(c);
    const groupColor = c <= 4 ? tier1Colors[1] : c <= 7 ? tier1Colors[5] : c <= 10 ? tier1Colors[8] : tier1Colors[11];
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F172A' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: groupColor } };
    cell.border = THIN_BORDER;
  }

  // Tier 2 Column Headers
  const tier2 = ws.getRow(rowIdx++);
  const subHeaders =
    language === 'id'
      ? [
          'Tanggal',
          'Tp',
          'No. Ref.',
          'Nama Barang / Keterangan',
          'Unit',
          'Harga/Unit',
          'Total Harga',
          'Unit',
          'Harga/Unit',
          'Total Harga',
          'Unit',
          'Harga/Unit',
          'Total Harga',
        ]
      : [
          'Date',
          'Tp',
          'Ref. No.',
          'Item / Description',
          'Units',
          'Unit Cost',
          'Total Cost',
          'Units',
          'Unit Cost',
          'Total Cost',
          'Units',
          'Unit Cost',
          'Total Cost',
        ];

  subHeaders.forEach((h, idx) => {
    const cell = tier2.getCell(idx + 1);
    cell.value = h;
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF1E293B' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
    cell.alignment = {
      horizontal: idx >= 4 ? 'right' : idx === 1 ? 'center' : 'left',
      vertical: 'middle',
    };
    cell.border = THIN_BORDER;
  });

  // Saldo Awal Row
  const openRow = ws.getRow(rowIdx++);
  openRow.getCell(1).value = formatDate(startDate);
  openRow.getCell(2).value = 'SA';
  openRow.getCell(3).value = 'SALDO-AWAL';
  openRow.getCell(4).value = language === 'id' ? 'Saldo Awal Persediaan' : 'Opening Inventory Balance';
  openRow.getCell(5).value = 0;
  openRow.getCell(6).value = 0;
  openRow.getCell(7).value = 0;
  openRow.getCell(8).value = 0;
  openRow.getCell(9).value = 0;
  openRow.getCell(10).value = 0;
  openRow.getCell(11).value = inventory.openingQty;
  openRow.getCell(12).value = inventory.openingUnitCost;
  openRow.getCell(13).value = inventory.openingTotalCost;

  for (let c = 1; c <= 13; c++) {
    const cell = openRow.getCell(c);
    cell.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF334155' } };
    cell.border = THIN_BORDER;
    if (c === 2) cell.alignment = { horizontal: 'center' };
    if (c >= 5) {
      cell.alignment = { horizontal: 'right' };
      cell.numFmt = c === 5 || c === 8 || c === 11 ? NUM_FMT_UNIT : NUM_FMT_DECIMAL_2;
    }
  }

  // Movement Rows
  for (const r of inventory.rows) {
    const row = ws.getRow(rowIdx++);
    row.getCell(1).value = formatDate(r.date);
    row.getCell(2).value = r.tp;
    row.getCell(3).value = r.refNo;
    row.getCell(4).value = `${r.productName} (${r.batchCode})`;
    row.getCell(5).value = r.purchaseQty;
    row.getCell(6).value = r.purchaseUnitCost;
    row.getCell(7).value = r.purchaseTotalCost;
    row.getCell(8).value = r.cogsQty;
    row.getCell(9).value = r.cogsUnitCost;
    row.getCell(10).value = r.cogsTotalCost;
    row.getCell(11).value = r.stockQty;
    row.getCell(12).value = r.stockUnitCost;
    row.getCell(13).value = r.stockTotalCost;

    for (let c = 1; c <= 13; c++) {
      const cell = row.getCell(c);
      cell.font = { name: 'Calibri', size: 10, color: { argb: 'FF0F172A' } };
      cell.border = THIN_BORDER;
      if (c === 2) cell.alignment = { horizontal: 'center' };
      if (c >= 5) {
        cell.alignment = { horizontal: 'right' };
        cell.numFmt = c === 5 || c === 8 || c === 11 ? NUM_FMT_UNIT : NUM_FMT_DECIMAL_2;
      }
    }
  }

  // Totals & Ending Balance Row
  const totalRow = ws.getRow(rowIdx++);
  totalRow.getCell(4).value =
    language === 'id' ? 'TOTAL MUTASI & SALDO AKHIR PERSEDIAAN:' : 'TOTAL MOVEMENTS & ENDING INVENTORY:';
  totalRow.getCell(5).value = inventory.totalPurchaseQty;
  totalRow.getCell(6).value = '-';
  totalRow.getCell(7).value = inventory.totalPurchaseCost;
  totalRow.getCell(8).value = inventory.totalCogsQty;
  totalRow.getCell(9).value = '-';
  totalRow.getCell(10).value = inventory.totalCogsCost;
  totalRow.getCell(11).value = inventory.endingQty;
  totalRow.getCell(12).value = inventory.endingUnitCost;
  totalRow.getCell(13).value = inventory.endingTotalCost;

  for (let c = 1; c <= 13; c++) {
    const cell = totalRow.getCell(c);
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F172A' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
    cell.border = THIN_BORDER;
    if (c === 4) cell.alignment = { horizontal: 'right' };
    if (c >= 5) {
      cell.alignment = { horizontal: c === 6 || c === 9 ? 'center' : 'right' };
      if (typeof cell.value === 'number') {
        cell.numFmt = c === 5 || c === 8 || c === 11 ? NUM_FMT_UNIT : NUM_FMT_DECIMAL_2;
      }
    }
  }

  return rowIdx;
}

function applyColumnWidths(ws: ExcelJS.Worksheet, includeWideInventoryCols: boolean) {
  const widths = includeWideInventoryCols
    ? [14, 8, 18, 44, 12, 18, 18, 15, 22, 18, 12, 18, 18]
    : [14, 8, 18, 42, 12, 18, 18, 13, 24];
  const colCount = widths.length;
  for (let i = 0; i < colCount; i++) {
    ws.getColumn(i + 1).width = widths[i];
  }
}

function appendDiscountSummarySectionToSheet(
  ws: ExcelJS.Worksheet,
  discount: DiscountSummaryExportData,
  startRowIdx: number,
  language: 'id' | 'en'
): number {
  let rowIdx = startRowIdx;
  const titleRow = ws.getRow(rowIdx++);
  titleRow.getCell(1).value =
    language === 'id'
      ? 'REKAPITULASI DISKON PENJUALAN (4-1003) & DISKON PEMBELIAN (5-1002)'
      : 'SALES DISCOUNT (4-1003) & PURCHASE DISCOUNT (5-1002) RECAP';
  titleRow.getCell(1).font = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FF0F172A' } };

  const headerRow = ws.getRow(rowIdx++);
  const headers =
    language === 'id'
      ? ['Kategori', 'No. Ref', 'Tanggal', 'Pelanggan / Pemasok & Keterangan', 'Bruto (Rp)', 'Diskon (Rp)', 'Bersih (Rp)', 'Akun COA']
      : ['Category', 'Ref No.', 'Date', 'Counterparty & Description', 'Gross', 'Discount', 'Net', 'COA'];
  headers.forEach((h, i) => {
    const cell = headerRow.getCell(i + 1);
    cell.value = h;
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF1E293B' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
    cell.border = THIN_BORDER;
    cell.alignment = { horizontal: i >= 4 && i <= 6 ? 'right' : 'left', vertical: 'middle' };
  });

  const summaryRows: [string, number, number, number, string][] = [
    [
      language === 'id' ? 'Total Diskon Penjualan (Dagang + Termin)' : 'Total Sales Discounts',
      discount.grossSalesBeforeDiscount,
      discount.glSalesDiscountBalance,
      discount.netSalesAfterDiscount,
      '4-1003',
    ],
    [
      language === 'id' ? 'Total Diskon Pembelian (Faktur + Termin)' : 'Total Purchase Discounts',
      discount.grossPurchasesBeforeDiscount,
      discount.glPurchaseDiscountBalance,
      discount.netPurchasesAfterDiscount,
      '5-1002',
    ],
  ];

  for (const [label, gross, disc, net, code] of summaryRows) {
    const r = ws.getRow(rowIdx++);
    r.getCell(1).value = language === 'id' ? 'RINGKASAN' : 'SUMMARY';
    r.getCell(2).value = '-';
    r.getCell(3).value = '-';
    r.getCell(4).value = label;
    r.getCell(5).value = gross;
    r.getCell(6).value = disc;
    r.getCell(7).value = net;
    r.getCell(8).value = code;
    for (let c = 1; c <= 8; c++) {
      const cell = r.getCell(c);
      cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F172A' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
      cell.border = THIN_BORDER;
      if (c >= 5 && c <= 7) {
        cell.numFmt = NUM_FMT_DECIMAL_2;
        cell.alignment = { horizontal: 'right' };
      }
    }
  }

  for (const ev of discount.recentDiscountEvents) {
    const r = ws.getRow(rowIdx++);
    const catTxt =
      ev.category === 'SALES_TRADE'
        ? 'Diskon Dagang Jual'
        : ev.category === 'SALES_TERM'
        ? 'Diskon Termin Piutang'
        : ev.category === 'PURCHASE_DIRECT'
        ? 'Diskon Faktur Beli'
        : 'Diskon Termin Utang';
    const coaCode = ev.category.startsWith('SALES') ? '4-1003' : '5-1002';
    r.getCell(1).value = catTxt;
    r.getCell(2).value = ev.refNo;
    r.getCell(3).value = formatDate(ev.date);
    r.getCell(4).value = `${ev.partyName} — ${ev.description}`;
    r.getCell(5).value = ev.grossAmount;
    r.getCell(6).value = ev.discountAmount;
    r.getCell(7).value = ev.netAmount;
    r.getCell(8).value = coaCode;
    for (let c = 1; c <= 8; c++) {
      const cell = r.getCell(c);
      cell.font = { name: 'Calibri', size: 10, color: { argb: 'FF0F172A' } };
      cell.border = THIN_BORDER;
      if (c >= 5 && c <= 7) {
        cell.numFmt = NUM_FMT_DECIMAL_2;
        cell.alignment = { horizontal: 'right' };
      }
    }
  }

  return rowIdx + 1;
}

export async function buildExcelWorkbook(
  ledger: GeneralLedgerExportDataset,
  inventory: InventoryCogsExportDataset,
  options: ExcelExportFilterOptions,
  language: 'id' | 'en' = 'id',
  discountSummary?: DiscountSummaryExportData,
  coaDataset?: ChartOfAccountsExportDataset
): Promise<ExcelJS.Workbook> {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'STEPLAB';
  wb.created = new Date();

  if (options.sheetLayout === 'SPLIT_TWO_SHEETS' && options.includeInventorySection) {
    const ws1 = wb.addWorksheet(language === 'id' ? 'Buku Besar' : 'General Ledger');
    let nextRow1 = appendGeneralLedgerSectionToSheet(ws1, ledger, language);
    if (discountSummary) {
      nextRow1 += 1;
      appendDiscountSummarySectionToSheet(ws1, discountSummary, nextRow1, language);
    }
    applyColumnWidths(ws1, false);

    const ws2 = wb.addWorksheet(language === 'id' ? 'Mutasi Stok & HPP' : 'Inventory & COGS');
    appendInventoryCogsSectionToSheet(ws2, inventory, 1, ledger.startDate, language);
    applyColumnWidths(ws2, true);
  } else {
    const ws = wb.addWorksheet(language === 'id' ? 'Buku Besar & Persediaan' : 'Ledger & Inventory');
    let nextRow = appendGeneralLedgerSectionToSheet(ws, ledger, language);
    if (options.includeInventorySection) {
      nextRow += 1;
      nextRow = appendInventoryCogsSectionToSheet(ws, inventory, nextRow, ledger.startDate, language);
    }
    if (discountSummary) {
      nextRow += 1;
      appendDiscountSummarySectionToSheet(ws, discountSummary, nextRow, language);
    }
    applyColumnWidths(ws, options.includeInventorySection);
  }

  if (coaDataset) {
    const wsCoa = wb.addWorksheet(language === 'id' ? 'Bagan Akun (COA)' : 'Chart of Accounts', {
      views: [{ state: 'frozen', ySplit: 6 }],
    });
    appendChartOfAccountsToSheet(wsCoa, coaDataset, language);
  }

  return wb;
}

export async function downloadExcelWorkbook(
  ledger: GeneralLedgerExportDataset,
  inventory: InventoryCogsExportDataset,
  options: ExcelExportFilterOptions,
  language: 'id' | 'en' = 'id',
  discountSummary?: DiscountSummaryExportData,
  coaDataset?: ChartOfAccountsExportDataset
): Promise<string> {
  const wb = await buildExcelWorkbook(ledger, inventory, options, language, discountSummary, coaDataset);
  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const dateTag = new Date().toISOString().split('T')[0];
  const filename = `Buku_Besar_Persediaan_SolLangkah_${dateTag}.xlsx`;

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return filename;
}

function escapeCsvCell(val: string | number): string {
  const str = String(val);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCsvExportContent(
  ledger: GeneralLedgerExportDataset,
  inventory: InventoryCogsExportDataset,
  options: ExcelExportFilterOptions,
  language: 'id' | 'en' = 'id',
  discountSummary?: DiscountSummaryExportData
): string {
  const lines: (string | number)[][] = [];

  lines.push([ledger.title]);
  lines.push([ledger.entityName]);
  lines.push([`${language === 'id' ? 'Periode' : 'Period'}: ${ledger.periodLabel}`]);
  lines.push([`${language === 'id' ? 'Tanggal/Waktu Extract' : 'Extracted At'}: ${ledger.extractedAt}`]);
  lines.push([]);

  for (const block of ledger.blocks) {
    lines.push([block.accountCode, block.accountName]);
    lines.push(
      language === 'id'
        ? ['Tanggal', 'Tp', 'No. Ref.', 'Keterangan', 'No. Dept.', 'Debet', 'Kredit', 'No. Proyek', 'Penginput / Peran']
        : ['Date', 'Tp', 'Ref. No.', 'Description', 'Dept. No.', 'Debit', 'Credit', 'Project No.', 'Creator / Role']
    );
    lines.push([
      formatDate(ledger.startDate),
      'SA',
      '-',
      language === 'id' ? 'Saldo Awal' : 'Opening Balance',
      '-',
      block.openingDebit.toFixed(2),
      block.openingCredit.toFixed(2),
      '-',
      '-',
    ]);
    for (const r of block.rows) {
      lines.push([
        formatDate(r.date),
        r.tp,
        r.refNo,
        r.description,
        r.deptNo,
        r.debit.toFixed(2),
        r.credit.toFixed(2),
        r.projectNo,
        r.createdBy || '-',
      ]);
    }
    lines.push([
      '',
      '',
      '',
      language === 'id' ? 'Saldo Awal:' : 'Opening Balance:',
      '',
      block.openingDebit.toFixed(2),
      block.openingCredit.toFixed(2),
      '',
      '',
    ]);
    lines.push([
      '',
      '',
      '',
      'Total:',
      '',
      block.totalMutationDebit.toFixed(2),
      block.totalMutationCredit.toFixed(2),
      '',
      '',
    ]);
    lines.push([
      '',
      '',
      '',
      language === 'id' ? 'Saldo Akhir:' : 'Ending Balance:',
      '',
      block.endingDebit.toFixed(2),
      block.endingCredit.toFixed(2),
      '',
      '',
    ]);
    lines.push([
      '',
      '',
      '',
      language === 'id' ? 'Mutasi:' : 'Net Mutation:',
      '',
      block.netMutation.toFixed(2),
      block.netMutation < 0 ? '(Kredit > Debet)' : '',
      '',
      '',
    ]);
    lines.push([]);
  }

  if (options.includeInventorySection) {
    lines.push([]);
    lines.push([inventory.title]);
    lines.push([`${language === 'id' ? 'Periode' : 'Period'}: ${inventory.periodLabel}`, inventory.productScopeLabel]);
    lines.push([
      'Tanggal',
      'Tp',
      'No. Ref.',
      'Barang / Keterangan',
      'Beli Unit',
      'Beli Harga/Unit',
      'Beli Total',
      'HPP Unit',
      'HPP Harga/Unit',
      'HPP Total',
      'Stok Unit',
      'Stok Harga/Unit',
      'Stok Total',
    ]);
    lines.push([
      formatDate(ledger.startDate),
      'SA',
      'SALDO-AWAL',
      language === 'id' ? 'Saldo Awal Persediaan' : 'Opening Inventory',
      0,
      '0.00',
      '0.00',
      0,
      '0.00',
      '0.00',
      inventory.openingQty,
      inventory.openingUnitCost.toFixed(2),
      inventory.openingTotalCost.toFixed(2),
    ]);
    for (const r of inventory.rows) {
      lines.push([
        formatDate(r.date),
        r.tp,
        r.refNo,
        `${r.productName} (${r.batchCode})`,
        r.purchaseQty,
        r.purchaseUnitCost.toFixed(2),
        r.purchaseTotalCost.toFixed(2),
        r.cogsQty,
        r.cogsUnitCost.toFixed(2),
        r.cogsTotalCost.toFixed(2),
        r.stockQty,
        r.stockUnitCost.toFixed(2),
        r.stockTotalCost.toFixed(2),
      ]);
    }
    lines.push([
      '',
      '',
      '',
      language === 'id' ? 'TOTAL MUTASI & SALDO AKHIR:' : 'TOTALS & ENDING BALANCE:',
      inventory.totalPurchaseQty,
      '-',
      inventory.totalPurchaseCost.toFixed(2),
      inventory.totalCogsQty,
      '-',
      inventory.totalCogsCost.toFixed(2),
      inventory.endingQty,
      inventory.endingUnitCost.toFixed(2),
      inventory.endingTotalCost.toFixed(2),
    ]);
  }

  if (discountSummary) {
    lines.push([]);
    lines.push([
      language === 'id'
        ? 'REKAPITULASI DISKON PENJUALAN (4-1003) & DISKON PEMBELIAN (5-1002)'
        : 'SALES DISCOUNT (4-1003) & PURCHASE DISCOUNT (5-1002) RECAP',
    ]);
    lines.push(['Kategori', 'No. Ref', 'Tanggal', 'Pelanggan / Pemasok & Keterangan', 'Bruto', 'Diskon', 'Bersih', 'Akun COA']);
    lines.push([
      'RINGKASAN',
      '-',
      '-',
      'Total Diskon Penjualan (4-1003)',
      discountSummary.grossSalesBeforeDiscount.toFixed(2),
      discountSummary.glSalesDiscountBalance.toFixed(2),
      discountSummary.netSalesAfterDiscount.toFixed(2),
      '4-1003',
    ]);
    lines.push([
      'RINGKASAN',
      '-',
      '-',
      'Total Diskon Pembelian (5-1002)',
      discountSummary.grossPurchasesBeforeDiscount.toFixed(2),
      discountSummary.glPurchaseDiscountBalance.toFixed(2),
      discountSummary.netPurchasesAfterDiscount.toFixed(2),
      '5-1002',
    ]);
    for (const ev of discountSummary.recentDiscountEvents) {
      lines.push([
        ev.category,
        ev.refNo,
        formatDate(ev.date),
        `${ev.partyName} — ${ev.description}`,
        ev.grossAmount.toFixed(2),
        ev.discountAmount.toFixed(2),
        ev.netAmount.toFixed(2),
        ev.category.startsWith('SALES') ? '4-1003' : '5-1002',
      ]);
    }
  }

  return '\uFEFF' + lines.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
}

export function downloadCsvExport(
  ledger: GeneralLedgerExportDataset,
  inventory: InventoryCogsExportDataset,
  options: ExcelExportFilterOptions,
  language: 'id' | 'en' = 'id',
  discountSummary?: DiscountSummaryExportData
): string {
  const csv = buildCsvExportContent(ledger, inventory, options, language, discountSummary);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const dateTag = new Date().toISOString().split('T')[0];
  const filename = `Buku_Besar_Persediaan_SolLangkah_${dateTag}.csv`;
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return filename;
}

function formatCardPeriodLabel(startDate: string, endDate: string, language: 'id' | 'en'): string {
  const isDefaultAll = startDate === '1900-01-01' && endDate === '2999-12-31';
  if (isDefaultAll) {
    return language === 'id' ? 'Semua Periode Transaksi' : 'All Transaction Dates';
  }
  const startTxt = startDate === '1900-01-01' ? (language === 'id' ? 'Awal' : 'Start') : formatDate(startDate);
  const endTxt = endDate === '2999-12-31' ? (language === 'id' ? 'Sekarang' : 'Latest') : formatDate(endDate);
  return `${startTxt} s/d ${endTxt}`;
}

export async function buildFifoCardWorkbook(
  card: FIFOCardResult,
  language: 'id' | 'en' = 'id'
): Promise<ExcelJS.Workbook> {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'STEPLAB';
  wb.created = new Date();

  const ws = wb.addWorksheet(language === 'id' ? 'Kartu FIFO' : 'FIFO Card');
  let rowIdx = 1;

  // Report Header
  const titleRow = ws.getRow(rowIdx++);
  titleRow.getCell(1).value =
    language === 'id'
      ? 'KARTU PERSEDIAAN METODE FIFO (FIRST-IN, FIRST-OUT)'
      : 'FIFO INVENTORY CARD (FIRST-IN, FIRST-OUT)';
  titleRow.getCell(1).font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FF0F172A' } };

  const itemRow = ws.getRow(rowIdx++);
  itemRow.getCell(1).value = `${language === 'id' ? 'Barang' : 'Item'}: [${card.productSku}] ${card.productName} (${card.productUnit})`;
  itemRow.getCell(1).font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF1E293B' } };

  const periodRow = ws.getRow(rowIdx++);
  periodRow.getCell(1).value = `${language === 'id' ? 'Periode' : 'Period'}: ${formatCardPeriodLabel(card.startDate, card.endDate, language)}`;
  periodRow.getCell(1).font = { name: 'Calibri', size: 10, color: { argb: 'FF475569' } };

  const metaRow = ws.getRow(rowIdx++);
  metaRow.getCell(1).value = `${language === 'id' ? 'Waktu Extract' : 'Extracted At'}: ${new Date().toLocaleString('id-ID')}  |  ${language === 'id' ? 'Jumlah Baris Mutasi' : 'Detail Rows'}: ${card.flatRows.length}`;
  metaRow.getCell(1).font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF64748B' } };

  rowIdx++; // Blank spacing row

  // Tier 1 Grouped Headers (11 cols: A..K)
  const tier1 = ws.getRow(rowIdx++);
  tier1.getCell(1).value = language === 'id' ? 'TANGGAL & REFERENSI' : 'DATE & REFERENCE';
  ws.mergeCells(tier1.number, 1, tier1.number, 2);

  tier1.getCell(3).value = language === 'id' ? 'PEMBELIAN' : 'PURCHASES';
  ws.mergeCells(tier1.number, 3, tier1.number, 5);

  tier1.getCell(6).value = language === 'id' ? 'HARGA POKOK PENJUALAN (HPP)' : 'COST OF GOODS SOLD (COGS)';
  ws.mergeCells(tier1.number, 6, tier1.number, 8);

  tier1.getCell(9).value = language === 'id' ? 'PERSEDIAAN' : 'INVENTORY';
  ws.mergeCells(tier1.number, 9, tier1.number, 11);

  for (let c = 1; c <= 11; c++) {
    const cell = tier1.getCell(c);
    const fillHex = c <= 2 ? 'FFE2E8F0' : c <= 5 ? 'FFDBEAFE' : c <= 8 ? 'FFFEF3C7' : 'FFD1FAE5';
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F172A' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: fillHex } };
    cell.border = THIN_BORDER;
  }

  // Tier 2 Column Headers
  const tier2 = ws.getRow(rowIdx++);
  const subHeaders =
    language === 'id'
      ? [
          'Tanggal',
          'No. Ref / Keterangan',
          'Unit',
          'Harga/Unit (Rp)',
          'Total Harga (Rp)',
          'Unit',
          'Harga/Unit (Rp)',
          'Total Harga (Rp)',
          'Unit',
          'Harga/Unit (Rp)',
          'Total Harga (Rp)',
        ]
      : [
          'Date',
          'Ref No / Note',
          'Units',
          'Unit Cost (Rp)',
          'Total Cost (Rp)',
          'Units',
          'Unit Cost (Rp)',
          'Total Cost (Rp)',
          'Units',
          'Unit Cost (Rp)',
          'Total Cost (Rp)',
        ];

  subHeaders.forEach((h, idx) => {
    const cell = tier2.getCell(idx + 1);
    cell.value = h;
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF1E293B' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
    cell.alignment = { horizontal: idx >= 2 ? 'right' : 'left', vertical: 'middle' };
    cell.border = THIN_BORDER;
  });

  // Detail / Multi-Layer Rows
  for (const r of card.flatRows) {
    const row = ws.getRow(rowIdx++);
    row.getCell(1).value = r.date ? formatDate(r.date) : '';

    const simTag = r.isSimulated && r.isFirstSubRow ? (language === 'id' ? ' [Simulasi]' : ' [Simulated]') : '';
    const refText = r.refNo && r.note ? `${r.refNo} — ${r.note}${simTag}` : r.refNo || r.note || '';
    row.getCell(2).value = refText;

    if (r.purchaseUnit !== null) row.getCell(3).value = r.purchaseUnit;
    if (r.purchaseUnitCost !== null) row.getCell(4).value = r.purchaseUnitCost;
    if (r.purchaseTotalCost !== null) row.getCell(5).value = r.purchaseTotalCost;

    if (r.cogsUnit !== null) row.getCell(6).value = r.cogsUnit;
    if (r.cogsUnitCost !== null) row.getCell(7).value = r.cogsUnitCost;
    if (r.cogsTotalCost !== null) row.getCell(8).value = r.cogsTotalCost;

    if (r.stockUnit !== null) row.getCell(9).value = r.stockUnit;
    if (r.stockUnitCost !== null) row.getCell(10).value = r.stockUnitCost;
    if (r.stockTotalCost !== null) row.getCell(11).value = r.stockTotalCost;

    const topBorderStyle: ExcelJS.BorderStyle = r.isFirstSubRow ? 'thin' : 'dotted';
    const topBorderColor = r.isFirstSubRow ? 'FF94A3B8' : 'FFE2E8F0';

    for (let c = 1; c <= 11; c++) {
      const cell = row.getCell(c);
      cell.font = {
        name: 'Calibri',
        size: 10,
        italic: r.rowType === 'OPENING',
        color: { argb: r.hasShortfall ? 'FFBE123C' : 'FF0F172A' },
      };
      if (r.hasShortfall) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF1F2' } };
      } else if (r.rowType === 'OPENING') {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
      }
      cell.border = {
        top: { style: topBorderStyle, color: { argb: topBorderColor } },
        left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      };

      if (c >= 3) {
        cell.alignment = { horizontal: 'right', vertical: 'middle' };
        if (typeof cell.value === 'number') {
          cell.numFmt = c === 3 || c === 6 || c === 9 ? NUM_FMT_UNIT : NUM_FMT_DECIMAL_2;
        }
      } else {
        cell.alignment = { horizontal: 'left', vertical: 'middle' };
      }
    }
  }

  // Bottom Total Summary Row
  const totalRow = ws.getRow(rowIdx++);
  totalRow.getCell(2).value = 'Total';
  totalRow.getCell(3).value = card.totalPurchaseQty;
  totalRow.getCell(5).value = card.totalPurchaseValue;
  totalRow.getCell(6).value = card.totalCogsQty;
  totalRow.getCell(8).value = card.totalCogsValue;
  totalRow.getCell(9).value = card.endingQty;
  totalRow.getCell(11).value = card.endingValue;

  for (let c = 1; c <= 11; c++) {
    const cell = totalRow.getCell(c);
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F172A' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
    cell.border = {
      top: { style: 'medium', color: { argb: 'FF64748B' } },
      left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      bottom: { style: 'double', color: { argb: 'FF0F172A' } },
      right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    };
    if (c === 2) cell.alignment = { horizontal: 'right', vertical: 'middle' };
    if (c >= 3) {
      cell.alignment = { horizontal: 'right', vertical: 'middle' };
      if (typeof cell.value === 'number') {
        cell.numFmt = c === 3 || c === 6 || c === 9 ? NUM_FMT_UNIT : NUM_FMT_DECIMAL_2;
      }
    }
  }

  const widths = [14, 34, 10, 17, 19, 10, 17, 19, 10, 17, 19];
  widths.forEach((w, idx) => {
    ws.getColumn(idx + 1).width = w;
  });

  return wb;
}

export async function downloadFifoCardExcel(
  card: FIFOCardResult,
  language: 'id' | 'en' = 'id'
): Promise<{ filename: string; rowCount: number }> {
  const wb = await buildFifoCardWorkbook(card, language);
  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const dateTag = new Date().toISOString().split('T')[0];
  const safeSku = card.productSku.replace(/[^a-zA-Z0-9_-]/g, '_');
  const filename = `Kartu_FIFO_${safeSku}_${dateTag}.xlsx`;

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  return { filename, rowCount: card.flatRows.length + 1 };
}

export function buildFifoCardCsv(
  card: FIFOCardResult,
  language: 'id' | 'en' = 'id'
): string {
  const lines: (string | number)[][] = [];

  lines.push([
    language === 'id'
      ? 'KARTU PERSEDIAAN METODE FIFO (FIRST-IN, FIRST-OUT)'
      : 'FIFO INVENTORY CARD (FIRST-IN, FIRST-OUT)',
  ]);
  lines.push([`${language === 'id' ? 'Barang' : 'Item'}: [${card.productSku}] ${card.productName} (${card.productUnit})`]);
  lines.push([`${language === 'id' ? 'Periode' : 'Period'}: ${formatCardPeriodLabel(card.startDate, card.endDate, language)}`]);
  lines.push([]);
  lines.push([
    language === 'id' ? 'Tanggal' : 'Date',
    language === 'id' ? 'No. Ref / Keterangan' : 'Ref No / Note',
    'Pembelian Unit',
    'Pembelian Harga/Unit (Rp)',
    'Pembelian Total Harga (Rp)',
    'HPP Unit',
    'HPP Harga/Unit (Rp)',
    'HPP Total Harga (Rp)',
    'Persediaan Unit',
    'Persediaan Harga/Unit (Rp)',
    'Persediaan Total Harga (Rp)',
  ]);

  for (const r of card.flatRows) {
    const simTag = r.isSimulated && r.isFirstSubRow ? (language === 'id' ? ' [Simulasi]' : ' [Simulated]') : '';
    const refText = r.refNo && r.note ? `${r.refNo} — ${r.note}${simTag}` : r.refNo || r.note || '';
    lines.push([
      r.date ? formatDate(r.date) : '',
      refText,
      r.purchaseUnit !== null ? r.purchaseUnit : '',
      r.purchaseUnitCost !== null ? r.purchaseUnitCost.toFixed(2) : '',
      r.purchaseTotalCost !== null ? r.purchaseTotalCost.toFixed(2) : '',
      r.cogsUnit !== null ? r.cogsUnit : '',
      r.cogsUnitCost !== null ? r.cogsUnitCost.toFixed(2) : '',
      r.cogsTotalCost !== null ? r.cogsTotalCost.toFixed(2) : '',
      r.stockUnit !== null ? r.stockUnit : '',
      r.stockUnitCost !== null ? r.stockUnitCost.toFixed(2) : '',
      r.stockTotalCost !== null ? r.stockTotalCost.toFixed(2) : '',
    ]);
  }

  lines.push([
    '',
    'Total',
    card.totalPurchaseQty,
    '',
    card.totalPurchaseValue.toFixed(2),
    card.totalCogsQty,
    '',
    card.totalCogsValue.toFixed(2),
    card.endingQty,
    '',
    card.endingValue.toFixed(2),
  ]);

  return '\uFEFF' + lines.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
}

export function downloadFifoCardCsv(
  card: FIFOCardResult,
  language: 'id' | 'en' = 'id'
): { filename: string; rowCount: number } {
  const csv = buildFifoCardCsv(card, language);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const dateTag = new Date().toISOString().split('T')[0];
  const safeSku = card.productSku.replace(/[^a-zA-Z0-9_-]/g, '_');
  const filename = `Kartu_FIFO_${safeSku}_${dateTag}.csv`;

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  return { filename, rowCount: card.flatRows.length + 1 };
}

export async function buildSeparatedJournalsWorkbook(
  journalEntries: JournalEntry[],
  events: ChronologicalEventRow[],
  language: 'id' | 'en' = 'id'
): Promise<ExcelJS.Workbook> {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'STEPLAB Accounting ERP';
  wb.created = new Date();

  // Sheet 1: Kronologi Event (matching Section E format + full audit columns)
  const wsEvents = wb.addWorksheet('Kronologi Event', {
    views: [{ state: 'frozen', ySplit: 5 }],
  });

  const titleRow = wsEvents.getRow(1);
  titleRow.getCell(1).value =
    language === 'id'
      ? 'KRONOLOGI EVENT TRANSAKSI (3 BULAN: SEPTEMBER – NOVEMBER 2026)'
      : 'CHRONOLOGICAL EVENT LOG (3 MONTHS: SEPTEMBER – NOVEMBER 2026)';
  titleRow.getCell(1).font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FF0F172A' } };

  const entityRow = wsEvents.getRow(2);
  entityRow.getCell(1).value = 'STEPLAB — Toko Sepatu & Perawatan Alas Kaki';
  entityRow.getCell(1).font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF334155' } };

  const infoRow = wsEvents.getRow(3);
  infoRow.getCell(1).value =
    language === 'id'
      ? `Total Event Terurut Kronologis: ${events.length} transaksi`
      : `Total Chronological Events: ${events.length} transactions`;
  infoRow.getCell(1).font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF64748B' } };

  const headerRow = wsEvents.getRow(5);
  const evHeaders = [
    'No.',
    'Tanggal',
    'Event/Kejadian',
    'No. Bukti',
    'Kategori Jurnal',
    'Nominal (Rp)',
  ];
  evHeaders.forEach((h, i) => {
    const c = headerRow.getCell(i + 1);
    c.value = h;
    c.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF3B6FD8' } };
    c.alignment = {
      horizontal: i === 0 ? 'center' : i === 5 ? 'right' : 'left',
      vertical: 'middle',
    };
    c.border = THIN_BORDER;
  });
  headerRow.height = 24;

  let rIdx = 6;
  events.forEach((ev, idx) => {
    const r = wsEvents.getRow(rIdx++);
    const bg = idx % 2 === 0 ? 'FFD9E2F3' : 'FFFFFFFF';
    const values: (string | number)[] = [
      ev.no,
      ev.formattedDateIndo,
      ev.eventDescription,
      ev.refNo,
      ev.categoryLabel,
      ev.amount,
    ];
    values.forEach((val, i) => {
      const c = r.getCell(i + 1);
      c.value = val;
      c.font = {
        name: 'Calibri',
        size: 10,
        bold: i === 0,
        color: { argb: 'FF0F172A' },
      };
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
      c.border = THIN_BORDER;
      if (i === 0) {
        c.alignment = { horizontal: 'center', vertical: 'middle' };
        c.numFmt = '0"."';
      } else if (i === 5) {
        c.alignment = { horizontal: 'right', vertical: 'middle' };
        c.numFmt = '#,##0';
      } else {
        c.alignment = { horizontal: 'left', vertical: 'middle', wrapText: i === 2 };
      }
    });
  });

  [8, 22, 68, 18, 24, 18].forEach((w, idx) => {
    wsEvents.getColumn(idx + 1).width = w;
  });

  // Sheets 2-10: Separated Journal Sheets per Category
  for (const catMeta of JOURNAL_CATEGORY_META) {
    const sheetName = catMeta.label.replace(/[\\/*?:[\]]/g, '').slice(0, 31);
    const ws = wb.addWorksheet(sheetName, {
      views: [{ state: 'frozen', ySplit: 5 }],
    });

    const catEntries = journalEntries
      .filter((je) => classifyJournalCategory(je) === catMeta.key)
      .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));

    ws.getRow(1).getCell(1).value = `JURNAL ${catMeta.label.toUpperCase()}`;
    ws.getRow(1).getCell(1).font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FF0F172A' } };
    ws.getRow(2).getCell(1).value = 'STEPLAB — Periode September – November 2026';
    ws.getRow(2).getCell(1).font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF334155' } };
    ws.getRow(3).getCell(1).value = `Jumlah Transaksi: ${catEntries.length} jurnal`;
    ws.getRow(3).getCell(1).font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF64748B' } };

    const hdr = ws.getRow(5);
    const cols = ['Tanggal', 'No. Bukti', 'Event / Keterangan', 'Kode Akun', 'Nama Akun', 'Debit (Rp)', 'Kredit (Rp)'];
    cols.forEach((h, i) => {
      const c = hdr.getCell(i + 1);
      c.value = h;
      c.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
      c.alignment = {
        horizontal: i >= 5 ? 'right' : i === 3 ? 'center' : 'left',
        vertical: 'middle',
      };
      c.border = THIN_BORDER;
    });
    hdr.height = 24;

    let rowCursor = 6;
    let totalDebit = 0;
    let totalCredit = 0;

    catEntries.forEach((je, entryIdx) => {
      const zebra = entryIdx % 2 === 1 ? 'FFF8FAFC' : 'FFFFFFFF';
      je.lines.forEach((line, lIdx) => {
        const isFirst = lIdx === 0;
        const r = ws.getRow(rowCursor++);
        const debitVal = line.debit || 0;
        const creditVal = line.credit || 0;
        totalDebit += debitVal;
        totalCredit += creditVal;

        const rowVals: (string | number)[] = [
          isFirst ? formatDate(je.date) : '',
          isFirst ? je.refNo : '',
          isFirst ? je.eventTitle || je.memo : '',
          line.accountCode,
          creditVal > 0 ? `    ${line.accountName}` : line.accountName,
          debitVal,
          creditVal,
        ];

        rowVals.forEach((val, colIdx) => {
          const c = r.getCell(colIdx + 1);
          c.value = val;
          c.font = {
            name: 'Calibri',
            size: 10,
            bold: colIdx === 1 && isFirst,
            color: { argb: 'FF0F172A' },
          };
          c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: zebra } };
          c.border = THIN_BORDER;
          if (colIdx >= 5) {
            c.alignment = { horizontal: 'right', vertical: 'middle' };
            c.numFmt = '#,##0';
          } else if (colIdx === 3) {
            c.alignment = { horizontal: 'center', vertical: 'middle' };
          } else {
            c.alignment = { horizontal: 'left', vertical: 'middle', wrapText: colIdx === 2 };
          }
        });
      });
    });

    const totalRow = ws.getRow(rowCursor);
    totalRow.getCell(1).value = 'TOTAL';
    totalRow.getCell(3).value = `${catEntries.length} transaksi (${catMeta.label})`;
    totalRow.getCell(6).value = totalDebit;
    totalRow.getCell(7).value = totalCredit;
    for (let i = 1; i <= 7; i++) {
      const c = totalRow.getCell(i);
      c.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F172A' } };
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
      c.border = SUMMARY_BORDER;
      if (i >= 6) {
        c.alignment = { horizontal: 'right', vertical: 'middle' };
        c.numFmt = '#,##0';
      }
    }

    [14, 16, 46, 12, 36, 18, 18].forEach((w, idx) => {
      ws.getColumn(idx + 1).width = w;
    });
  }

  return wb;
}

export async function downloadSeparatedJournalsExcel(
  journalEntries: JournalEntry[],
  events: ChronologicalEventRow[],
  language: 'id' | 'en' = 'id'
): Promise<{ filename: string; sheetCount: number; eventCount: number }> {
  const wb = await buildSeparatedJournalsWorkbook(journalEntries, events, language);
  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const dateTag = new Date().toISOString().split('T')[0];
  const filename = `STEPLAB_Jurnal_Terpisah_Kronologi_${dateTag}.xlsx`;

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  return {
    filename,
    sheetCount: wb.worksheets.length,
    eventCount: events.length,
  };
}

export function appendChartOfAccountsToSheet(
  ws: ExcelJS.Worksheet,
  dataset: ChartOfAccountsExportDataset,
  language: 'id' | 'en' = 'id'
): number {
  const isId = language === 'id';
  let rowIdx = 1;

  // Document Header Block
  const titleRow = ws.getRow(rowIdx++);
  titleRow.getCell(1).value = dataset.title;
  titleRow.getCell(1).font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FF0F172A' } };

  const entityRow = ws.getRow(rowIdx++);
  entityRow.getCell(1).value = dataset.entityName;
  entityRow.getCell(1).font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF334155' } };

  const scopeRow = ws.getRow(rowIdx++);
  scopeRow.getCell(1).value = isId
    ? `Cakupan: ${dataset.scopeLabel} | Total Akun: ${dataset.totalAccounts} (Aktif: ${dataset.activeAccounts}, Nonaktif: ${dataset.inactiveAccounts})`
    : `Scope: ${dataset.scopeLabel} | Total Accounts: ${dataset.totalAccounts} (Active: ${dataset.activeAccounts}, Inactive: ${dataset.inactiveAccounts})`;
  scopeRow.getCell(1).font = { name: 'Calibri', size: 10, color: { argb: 'FF475569' } };

  const extractRow = ws.getRow(rowIdx++);
  extractRow.getCell(1).value = `${isId ? 'Tanggal/Waktu Extract' : 'Extracted At'}: ${dataset.extractedAt}`;
  extractRow.getCell(1).font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF64748B' } };

  rowIdx++; // Row 5 blank spacer

  // Row 6: Main Frozen Table Header (12 Columns)
  const headerRow = ws.getRow(rowIdx++);
  const headers = isId
    ? [
        'Kode Akun',
        'Nama Akun',
        'Kategori Akun',
        'Tipe',
        'Posisi Laporan',
        'Saldo Normal',
        'Status',
        'Sumber',
        'Jml Jurnal',
        'Mutasi Debet (Rp)',
        'Mutasi Kredit (Rp)',
        'Saldo Terkini (Rp)',
      ]
    : [
        'Account Code',
        'Account Name',
        'Category',
        'Type',
        'Report Position',
        'Normal Balance',
        'Status',
        'Source',
        'Entries',
        'Debit Mutation (Rp)',
        'Credit Mutation (Rp)',
        'Current Balance (Rp)',
      ];

  headers.forEach((h, idx) => {
    const c = headerRow.getCell(idx + 1);
    c.value = h;
    c.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
    c.alignment = {
      horizontal:
        idx >= 8
          ? 'right'
          : idx === 0 || idx === 3 || idx === 5 || idx === 6 || idx === 7
          ? 'center'
          : 'left',
      vertical: 'middle',
      wrapText: true,
    };
    c.border = THIN_BORDER;
  });
  headerRow.height = 26;

  if (dataset.groups.length === 0) {
    const emptyRow = ws.getRow(rowIdx++);
    emptyRow.getCell(1).value = isId
      ? 'Tidak ada akun pada Bagan Akun yang cocok dengan cakupan filter.'
      : 'No Chart of Accounts entries match the selected scope.';
    ws.mergeCells(emptyRow.number, 1, emptyRow.number, 12);
    emptyRow.getCell(1).font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF64748B' } };
    return rowIdx;
  }

  const subtotalRowNumbers: number[] = [];

  for (const group of dataset.groups) {
    // Category Group Header Banner
    const grpRow = ws.getRow(rowIdx++);
    const reportLabel =
      group.reportPosition === 'BALANCE_SHEET'
        ? isId
          ? 'Laporan Posisi Keuangan'
          : 'Balance Sheet'
        : isId
        ? 'Laporan Laba Rugi'
        : 'Income Statement';
    grpRow.getCell(1).value = `[${group.categoryPrefix}] ${group.categoryName}  ·  ${reportLabel}  ·  ${group.accountCount} ${
      isId ? 'akun' : 'accounts'
    }`;
    ws.mergeCells(grpRow.number, 1, grpRow.number, 12);
    for (let c = 1; c <= 12; c++) {
      const cell = grpRow.getCell(c);
      cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F172A' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
      cell.border = THIN_BORDER;
      cell.alignment = { horizontal: 'left', vertical: 'middle' };
    }
    grpRow.height = 22;

    const firstDataRow = rowIdx;
    const normalRowIndices: number[] = [];
    const contraRowIndices: number[] = [];

    group.rows.forEach((acc, idx) => {
      const r = ws.getRow(rowIdx++);
      if (acc.isContra) {
        contraRowIndices.push(r.number);
      } else {
        normalRowIndices.push(r.number);
      }

      const normalText =
        acc.normal === 'DEBIT'
          ? isId
            ? 'Debet'
            : 'Debit'
          : isId
          ? 'Kredit'
          : 'Credit';
      const normalDisplay = acc.isContra
        ? `${normalText} (${isId ? 'Kontra' : 'Contra'})`
        : normalText;

      const rowValues: (string | number)[] = [
        acc.code,
        acc.name,
        `${acc.categoryPrefix} · ${acc.categoryName}`,
        acc.accountType,
        acc.reportPosition === 'BALANCE_SHEET'
          ? isId
            ? 'Posisi Keuangan'
            : 'Balance Sheet'
          : isId
          ? 'Laba Rugi'
          : 'Income Statement',
        normalDisplay,
        acc.isActive ? (isId ? 'Aktif' : 'Active') : isId ? 'Nonaktif' : 'Inactive',
        acc.isSystem ? (isId ? 'Sistem' : 'System') : isId ? 'Kustom' : 'Custom',
        acc.txCount,
        acc.debitMutation,
        acc.creditMutation,
        acc.balance,
      ];

      const rowBg = !acc.isActive
        ? 'FFF1F5F9'
        : acc.isContra
        ? 'FFFFFBEB'
        : idx % 2 === 1
        ? 'FFF8FAFC'
        : 'FFFFFFFF';

      rowValues.forEach((val, colIdx) => {
        const cell = r.getCell(colIdx + 1);
        cell.value = val;
        cell.font = {
          name: 'Calibri',
          size: 10,
          bold: colIdx === 0 || colIdx === 11,
          italic: !acc.isActive,
          color: { argb: acc.isActive ? 'FF0F172A' : 'FF64748B' },
        };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: rowBg } };
        cell.border = THIN_BORDER;

        if (colIdx === 8) {
          cell.numFmt = NUM_FMT_UNIT;
          cell.alignment = { horizontal: 'right', vertical: 'middle' };
        } else if (colIdx >= 9) {
          cell.numFmt = NUM_FMT_DECIMAL_2;
          cell.alignment = { horizontal: 'right', vertical: 'middle' };
        } else if (colIdx === 0 || colIdx === 3 || colIdx === 5 || colIdx === 6 || colIdx === 7) {
          cell.alignment = { horizontal: 'center', vertical: 'middle' };
        } else {
          cell.alignment = { horizontal: 'left', vertical: 'middle' };
        }
      });
    });

    const lastDataRow = rowIdx - 1;

    // Category Subtotal Row with Live Excel Formulas
    const subRow = ws.getRow(rowIdx++);
    subtotalRowNumbers.push(subRow.number);
    const subtotalLabel = group.hasContraAccounts
      ? isId
        ? `Subtotal [${group.categoryPrefix}] ${group.categoryName} (Bersih dikurangi akun kontra)`
        : `Subtotal [${group.categoryPrefix}] ${group.categoryName} (Net of contra accounts)`
      : isId
      ? `Subtotal [${group.categoryPrefix}] ${group.categoryName}`
      : `Subtotal [${group.categoryPrefix}] ${group.categoryName}`;

    subRow.getCell(1).value = subtotalLabel;
    ws.mergeCells(subRow.number, 1, subRow.number, 8);

    subRow.getCell(9).value = {
      formula: `SUM(I${firstDataRow}:I${lastDataRow})`,
      result: group.totalTxCount,
    };
    subRow.getCell(10).value = {
      formula: `SUM(J${firstDataRow}:J${lastDataRow})`,
      result: group.totalDebitMutation,
    };
    subRow.getCell(11).value = {
      formula: `SUM(K${firstDataRow}:K${lastDataRow})`,
      result: group.totalCreditMutation,
    };

    if (group.hasContraAccounts) {
      const plusPart =
        normalRowIndices.length > 0
          ? normalRowIndices.map((rn) => `L${rn}`).join('+')
          : '0';
      const minusPart =
        contraRowIndices.length > 0
          ? contraRowIndices.map((rn) => `L${rn}`).join('-')
          : '0';
      const netFormula =
        contraRowIndices.length > 0 ? `${plusPart}-${minusPart}` : plusPart;
      subRow.getCell(12).value = {
        formula: netFormula,
        result: group.netCategoryBalance,
      };
    } else {
      subRow.getCell(12).value = {
        formula: `SUM(L${firstDataRow}:L${lastDataRow})`,
        result: group.netCategoryBalance,
      };
    }

    for (let c = 1; c <= 12; c++) {
      const cell = subRow.getCell(c);
      cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F172A' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
      cell.border = SUMMARY_BORDER;
      if (c === 1) {
        cell.alignment = { horizontal: 'right', vertical: 'middle' };
      } else if (c === 9) {
        cell.numFmt = NUM_FMT_UNIT;
        cell.alignment = { horizontal: 'right', vertical: 'middle' };
      } else if (c >= 10) {
        cell.numFmt = NUM_FMT_DECIMAL_2;
        cell.alignment = { horizontal: 'right', vertical: 'middle' };
      }
    }
    subRow.height = 22;

    rowIdx++; // Blank spacer between category groups
  }

  // Grand Total Row summing all category subtotal rows
  const grandRow = ws.getRow(rowIdx++);
  grandRow.getCell(1).value = isId
    ? `GRAND TOTAL BAGAN AKUN (${dataset.totalAccounts} Akun: ${dataset.activeAccounts} Aktif, ${dataset.inactiveAccounts} Nonaktif)`
    : `CHART OF ACCOUNTS GRAND TOTAL (${dataset.totalAccounts} Accounts: ${dataset.activeAccounts} Active, ${dataset.inactiveAccounts} Inactive)`;
  ws.mergeCells(grandRow.number, 1, grandRow.number, 8);

  const sumRefs = (colLetter: string) =>
    subtotalRowNumbers.map((rn) => `${colLetter}${rn}`).join('+');

  grandRow.getCell(9).value = {
    formula: sumRefs('I'),
    result: dataset.totalTxCount,
  };
  grandRow.getCell(10).value = {
    formula: sumRefs('J'),
    result: dataset.grandTotalDebitMutation,
  };
  grandRow.getCell(11).value = {
    formula: sumRefs('K'),
    result: dataset.grandTotalCreditMutation,
  };
  grandRow.getCell(12).value =
    Math.abs(dataset.grandTotalDebitMutation - dataset.grandTotalCreditMutation) < 1
      ? isId
        ? 'SEIMBANG (D = K)'
        : 'BALANCED (D = C)'
      : isId
      ? 'TERFILTER'
      : 'FILTERED';

  for (let c = 1; c <= 12; c++) {
    const cell = grandRow.getCell(c);
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
    cell.border = THIN_BORDER;
    if (c === 1) {
      cell.alignment = { horizontal: 'right', vertical: 'middle' };
    } else if (c === 9) {
      cell.numFmt = NUM_FMT_UNIT;
      cell.alignment = { horizontal: 'right', vertical: 'middle' };
    } else if (c === 10 || c === 11) {
      cell.numFmt = NUM_FMT_DECIMAL_2;
      cell.alignment = { horizontal: 'right', vertical: 'middle' };
    } else if (c === 12) {
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
    }
  }
  grandRow.height = 24;

  // Summary Block by Base Account Type (SAK EMKM)
  rowIdx += 2;
  const recTitle = ws.getRow(rowIdx++);
  recTitle.getCell(1).value = isId
    ? 'RINGKASAN PER KELOMPOK AKUN UTAMA (SAK EMKM)'
    : 'SUMMARY BY PRIMARY ACCOUNT TYPE (SAK EMKM)';
  recTitle.getCell(1).font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF0F172A' } };

  const recHdr = ws.getRow(rowIdx++);
  const recCols = isId
    ? ['Tipe Akun', 'Kelompok Akun Utama', 'Jumlah Akun', 'Total Mutasi Debet (Rp)', 'Total Mutasi Kredit (Rp)', 'Saldo Bersih Kelompok (Rp)']
    : ['Account Type', 'Primary Group', 'Accounts', 'Total Debit Mutation (Rp)', 'Total Credit Mutation (Rp)', 'Net Group Balance (Rp)'];

  recCols.forEach((h, idx) => {
    const cell = recHdr.getCell(idx + 1);
    cell.value = h;
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF1E293B' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
    cell.border = THIN_BORDER;
    cell.alignment = { horizontal: idx >= 2 ? 'right' : 'left', vertical: 'middle' };
  });

  const recFirstRow = rowIdx;
  for (const ts of dataset.typeSummaries) {
    const r = ws.getRow(rowIdx++);
    r.getCell(1).value = ts.accountType;
    r.getCell(2).value = ts.label;
    r.getCell(3).value = ts.accountCount;
    r.getCell(4).value = ts.totalDebitMutation;
    r.getCell(5).value = ts.totalCreditMutation;
    r.getCell(6).value = ts.netTypeBalance;

    for (let c = 1; c <= 6; c++) {
      const cell = r.getCell(c);
      cell.font = { name: 'Calibri', size: 10, bold: c === 6, color: { argb: 'FF0F172A' } };
      cell.border = THIN_BORDER;
      if (c === 3) {
        cell.numFmt = NUM_FMT_UNIT;
        cell.alignment = { horizontal: 'right', vertical: 'middle' };
      } else if (c >= 4) {
        cell.numFmt = NUM_FMT_DECIMAL_2;
        cell.alignment = { horizontal: 'right', vertical: 'middle' };
      } else {
        cell.alignment = { horizontal: c === 1 ? 'center' : 'left', vertical: 'middle' };
      }
    }
  }
  const recLastRow = rowIdx - 1;

  const recTotal = ws.getRow(rowIdx++);
  recTotal.getCell(1).value = 'TOTAL';
  recTotal.getCell(2).value = isId ? 'Seluruh Kelompok Akun' : 'All Account Groups';
  recTotal.getCell(3).value = { formula: `SUM(C${recFirstRow}:C${recLastRow})`, result: dataset.totalAccounts };
  recTotal.getCell(4).value = { formula: `SUM(D${recFirstRow}:D${recLastRow})`, result: dataset.grandTotalDebitMutation };
  recTotal.getCell(5).value = { formula: `SUM(E${recFirstRow}:E${recLastRow})`, result: dataset.grandTotalCreditMutation };
  recTotal.getCell(6).value = '-';
  for (let c = 1; c <= 6; c++) {
    const cell = recTotal.getCell(c);
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F172A' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
    cell.border = SUMMARY_BORDER;
    if (c === 3) {
      cell.numFmt = NUM_FMT_UNIT;
      cell.alignment = { horizontal: 'right', vertical: 'middle' };
    } else if (c === 4 || c === 5) {
      cell.numFmt = NUM_FMT_DECIMAL_2;
      cell.alignment = { horizontal: 'right', vertical: 'middle' };
    } else if (c === 6) {
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
    }
  }

  // Column widths
  [14, 34, 28, 13, 20, 18, 12, 11, 12, 20, 20, 21].forEach((w, idx) => {
    ws.getColumn(idx + 1).width = w;
  });

  return rowIdx + 1;
}

export async function buildChartOfAccountsWorkbook(
  dataset: ChartOfAccountsExportDataset,
  language: 'id' | 'en' = 'id'
): Promise<ExcelJS.Workbook> {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'STEPLAB Accounting ERP';
  wb.created = new Date();

  const ws = wb.addWorksheet(language === 'id' ? 'Bagan Akun (COA)' : 'Chart of Accounts', {
    views: [{ state: 'frozen', ySplit: 6 }],
  });
  appendChartOfAccountsToSheet(ws, dataset, language);

  return wb;
}

export async function downloadChartOfAccountsExcel(
  dataset: ChartOfAccountsExportDataset,
  language: 'id' | 'en' = 'id'
): Promise<{ filename: string; accountCount: number; groupCount: number }> {
  const wb = await buildChartOfAccountsWorkbook(dataset, language);
  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const dateTag = new Date().toISOString().split('T')[0];
  const filename = `Bagan_Akun_STEPLAB_${dateTag}.xlsx`;

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  return {
    filename,
    accountCount: dataset.totalAccounts,
    groupCount: dataset.groups.length,
  };
}


