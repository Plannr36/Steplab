import ExcelJS from 'exceljs';
import { Account, SingleEntryTransaction } from '../types/erp';
import {
  buildSimplifiedCoACatalog,
  computeSingleEntryAutoPosted,
  SINGLE_ENTRY_ACTIVITY_OPTIONS,
  SINGLE_ENTRY_PAYMENT_ACCOUNTS,
} from '../services/singleEntryEngine';

const CURRENCY_FMT = '#,##0;(#,##0);"-"';

const THIN_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
};

const TOTAL_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: 'thin', color: { argb: 'FF0F172A' } },
  bottom: { style: 'double', color: { argb: 'FF0F172A' } },
  left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
};

function styleHeaderRow(row: ExcelJS.Row, colCount: number, fillHex = 'FF0F172A'): void {
  row.height = 24;
  for (let c = 1; c <= colCount; c++) {
    const cell = row.getCell(c);
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: fillHex } };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = THIN_BORDER;
  }
}

function addSheetBanner(
  ws: ExcelJS.Worksheet,
  title: string,
  subtitle: string,
  mergeCols: number
): void {
  const r1 = ws.getRow(1);
  r1.height = 24;
  r1.getCell(1).value = title;
  r1.getCell(1).font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FF0F172A' } };
  ws.mergeCells(1, 1, 1, mergeCols);

  const r2 = ws.getRow(2);
  r2.height = 18;
  r2.getCell(1).value = subtitle;
  r2.getCell(1).font = { name: 'Calibri', size: 9.5, italic: true, color: { argb: 'FF475569' } };
  ws.mergeCells(2, 1, 2, mergeCols);
}

export async function buildSingleEntryWorkbookBuffer(
  rows: SingleEntryTransaction[],
  chartOfAccounts: Account[]
): Promise<ArrayBuffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'STEPLAB ERP Bookkeeping Engine';
  wb.created = new Date();
  wb.calcProperties.fullCalcOnLoad = true;

  const coaCatalog = buildSimplifiedCoACatalog(chartOfAccounts);
  const autoResult = computeSingleEntryAutoPosted(rows, chartOfAccounts);

  const inputCapacityRows = Math.max(rows.length + 15, 30);
  const inputStartRow = 4;
  const inputEndRow = inputStartRow + inputCapacityRows - 1;
  const coaStartRow = 4;
  const coaEndRow = coaStartRow + coaCatalog.length - 1;

  // =========================================================================
  // SHEET 1: Bagan_Akun_CoA (Simplified CoA + SAK EMKM Codes)
  // =========================================================================
  const wsCoa = wb.addWorksheet('Bagan_Akun_CoA', {
    views: [{ state: 'frozen', ySplit: 3 }],
  });
  addSheetBanner(
    wsCoa,
    'STEPLAB — BAGAN AKUN (COA) TERINTEGRASI SINGLE-ENTRY → DOUBLE-ENTRY',
    'Setiap kode CoA dipetakan ke kelompok Single-Entry awam & akun lawan non-kas otomatis. Tambah/ubah akun di sini ikut memperbarui rumus Neraca Saldo.',
    9
  );
  const coaHeader = wsCoa.getRow(3);
  [
    'Kode Akun CoA',
    'Nama Akun Lengkap (SAK EMKM)',
    'Tipe Dasar',
    'Saldo Normal',
    'Kelompok Single-Entry',
    'Label Sederhana (User Awam)',
    'Posisi Laporan',
    'Mapping Akun Kas',
    'Akun Lawan Non-Kas Default',
  ].forEach((h, idx) => {
    coaHeader.getCell(idx + 1).value = h;
  });
  styleHeaderRow(coaHeader, 9, 'FF1E293B');

  coaCatalog.forEach((item, idx) => {
    const row = wsCoa.getRow(coaStartRow + idx);
    let cashLabel = '';
    if (item.accountCode === '1-1002') cashLabel = 'Kas di Bank';
    else if (item.accountCode === '1-1001') cashLabel = 'Kas di Tangan';
    else if (item.accountCode === '1-1007') cashLabel = 'Kas Kecil';

    row.values = [
      item.accountCode,
      item.accountName,
      item.accountType,
      item.normalBalance,
      item.group,
      item.label,
      item.reportTarget,
      cashLabel,
      item.contraAccountCode || '3-1002',
    ];
    for (let c = 1; c <= 9; c++) {
      row.getCell(c).font = { name: 'Calibri', size: 10, color: { argb: 'FF0F172A' } };
      row.getCell(c).border = THIN_BORDER;
      if (c === 1 || c === 3 || c === 4 || c === 9) {
        row.getCell(c).alignment = { horizontal: 'center', vertical: 'middle' };
      }
    }
  });
  wsCoa.columns = [
    { width: 15 },
    { width: 38 },
    { width: 13 },
    { width: 13 },
    { width: 26 },
    { width: 32 },
    { width: 24 },
    { width: 18 },
    { width: 22 },
  ];

  // =========================================================================
  // SHEET 2: Buku_Transaksi_Harian (Input Single-Entry 1 Baris per Transaksi)
  // =========================================================================
  const wsInput = wb.addWorksheet('Buku_Transaksi_Harian', {
    views: [{ state: 'frozen', ySplit: 3 }],
  });
  addSheetBanner(
    wsInput,
    'STEPLAB — BUKU TRANSAKSI HARIAN (INPUT SINGLE-ENTRY 1 BARIS)',
    'Cukup isi 1 baris per transaksi (Kolom A s.d. L). Kolom M menghitung Saldo Kas Berjalan otomatis, dan Sheet Jurnal_Double_Entry_Otomatis langsung membentuk Debit = Kredit.',
    13
  );
  const inputHeader = wsInput.getRow(3);
  [
    'No. Bukti',
    'Tanggal',
    'Jenis Aktivitas',
    'Kode CoA Pos',
    'Pos Akun / Kategori Utama',
    'Akun Kas / Metode',
    'Keterangan / Deskripsi',
    'Nama Pihak Terkait',
    'Nominal Masuk',
    'Nominal Keluar',
    'Potongan / Diskon (-)',
    'Ongkir / Denda (+)',
    'Saldo Kas/Bank Berjalan',
  ].forEach((h, idx) => {
    inputHeader.getCell(idx + 1).value = h;
  });
  styleHeaderRow(inputHeader, 13, 'FF0F172A');

  const activityListFormula = `"${SINGLE_ENTRY_ACTIVITY_OPTIONS.map((a) => a.value).join(',')}"`;
  const paymentListFormula = `"${SINGLE_ENTRY_PAYMENT_ACCOUNTS.join(',')}"`;
  const coaCodeRangeFormula = `=Bagan_Akun_CoA!$A$${coaStartRow}:$A$${coaEndRow}`;

  for (let i = 0; i < inputCapacityRows; i++) {
    const r = inputStartRow + i;
    const row = wsInput.getRow(r);
    const tx = autoResult.rowsWithRunningCash[i];

    if (tx) {
      row.getCell(1).value = tx.refNo;
      row.getCell(2).value = tx.date;
      row.getCell(3).value = tx.activityType;
      row.getCell(4).value = tx.posAccountCode;
      row.getCell(5).value = {
        formula: `IF(D${r}="","",IFERROR(INDEX(Bagan_Akun_CoA!$F$${coaStartRow}:$F$${coaEndRow},MATCH(D${r},Bagan_Akun_CoA!$A$${coaStartRow}:$A$${coaEndRow},0)),""))`,
        result: tx.posAccountLabel,
      };
      row.getCell(6).value = tx.paymentAccount;
      row.getCell(7).value = tx.description;
      row.getCell(8).value = tx.partyName;
      row.getCell(9).value = tx.amountIn || 0;
      row.getCell(10).value = tx.amountOut || 0;
      row.getCell(11).value = tx.discountAmount || 0;
      row.getCell(12).value = tx.feeOrFreightAmount || 0;
    } else {
      row.getCell(5).value = {
        formula: `IF(D${r}="","",IFERROR(INDEX(Bagan_Akun_CoA!$F$${coaStartRow}:$F$${coaEndRow},MATCH(D${r},Bagan_Akun_CoA!$A$${coaStartRow}:$A$${coaEndRow},0)),""))`,
      };
    }

    // Running Cash Formula (Column M)
    const runningFormula =
      i === 0
        ? `IF(C${r}="","",IF(OR(F${r}="Non-Kas/Kredit",C${r}="Mutasi Kas/Bank"),0,I${r}-J${r}))`
        : `IF(C${r}="","",IF(OR(F${r}="Non-Kas/Kredit",C${r}="Mutasi Kas/Bank"),M${r - 1},M${r - 1}+I${r}-J${r}))`;
    row.getCell(13).value = tx
      ? { formula: runningFormula, result: tx.runningCashBalance }
      : { formula: runningFormula };

    // Dropdown Data Validation
    row.getCell(3).dataValidation = {
      type: 'list',
      allowBlank: true,
      formulae: [activityListFormula],
    };
    row.getCell(4).dataValidation = {
      type: 'list',
      allowBlank: true,
      formulae: [coaCodeRangeFormula],
    };
    row.getCell(6).dataValidation = {
      type: 'list',
      allowBlank: true,
      formulae: [paymentListFormula],
    };

    for (let c = 1; c <= 13; c++) {
      const cell = row.getCell(c);
      cell.font = {
        name: 'Calibri',
        size: 10,
        bold: c === 1 || c === 13,
        color: { argb: c === 13 ? 'FF065F46' : 'FF0F172A' },
      };
      cell.border = THIN_BORDER;
      if (c >= 9 && c <= 13) {
        cell.numFmt = CURRENCY_FMT;
        cell.alignment = { horizontal: 'right', vertical: 'middle' };
      } else if (c === 1 || c === 2 || c === 4) {
        cell.alignment = { horizontal: 'center', vertical: 'middle' };
      }
      if (c === 5 || c === 13) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
      }
    }
  }

  // Total Footer Row in Buku_Transaksi_Harian
  const inputTotalRowIdx = inputEndRow + 1;
  const inputTotalRow = wsInput.getRow(inputTotalRowIdx);
  inputTotalRow.getCell(1).value = 'TOTAL';
  wsInput.mergeCells(inputTotalRowIdx, 1, inputTotalRowIdx, 8);
  inputTotalRow.getCell(9).value = {
    formula: `SUM(I${inputStartRow}:I${inputEndRow})`,
    result: autoResult.rowsWithRunningCash.reduce((s, x) => s + x.amountIn, 0),
  };
  inputTotalRow.getCell(10).value = {
    formula: `SUM(J${inputStartRow}:J${inputEndRow})`,
    result: autoResult.rowsWithRunningCash.reduce((s, x) => s + x.amountOut, 0),
  };
  inputTotalRow.getCell(11).value = {
    formula: `SUM(K${inputStartRow}:K${inputEndRow})`,
    result: autoResult.rowsWithRunningCash.reduce((s, x) => s + x.discountAmount, 0),
  };
  inputTotalRow.getCell(12).value = {
    formula: `SUM(L${inputStartRow}:L${inputEndRow})`,
    result: autoResult.rowsWithRunningCash.reduce((s, x) => s + x.feeOrFreightAmount, 0),
  };
  inputTotalRow.getCell(13).value = {
    formula: `SUMIFS(Jurnal_Double_Entry_Otomatis!$E$5:$E$${5 + inputCapacityRows * 4 - 1},Jurnal_Double_Entry_Otomatis!$C$5:$C$${5 + inputCapacityRows * 4 - 1},"1-1001")+SUMIFS(Jurnal_Double_Entry_Otomatis!$E$5:$E$${5 + inputCapacityRows * 4 - 1},Jurnal_Double_Entry_Otomatis!$C$5:$C$${5 + inputCapacityRows * 4 - 1},"1-1002")+SUMIFS(Jurnal_Double_Entry_Otomatis!$E$5:$E$${5 + inputCapacityRows * 4 - 1},Jurnal_Double_Entry_Otomatis!$C$5:$C$${5 + inputCapacityRows * 4 - 1},"1-1007")-SUMIFS(Jurnal_Double_Entry_Otomatis!$F$5:$F$${5 + inputCapacityRows * 4 - 1},Jurnal_Double_Entry_Otomatis!$C$5:$C$${5 + inputCapacityRows * 4 - 1},"1-1001")-SUMIFS(Jurnal_Double_Entry_Otomatis!$F$5:$F$${5 + inputCapacityRows * 4 - 1},Jurnal_Double_Entry_Otomatis!$C$5:$C$${5 + inputCapacityRows * 4 - 1},"1-1002")-SUMIFS(Jurnal_Double_Entry_Otomatis!$F$5:$F$${5 + inputCapacityRows * 4 - 1},Jurnal_Double_Entry_Otomatis!$C$5:$C$${5 + inputCapacityRows * 4 - 1},"1-1007")`,
    result: autoResult.totalCashBalance,
  };
  for (let c = 1; c <= 13; c++) {
    const cell = inputTotalRow.getCell(c);
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F172A' } };
    cell.border = TOTAL_BORDER;
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
    if (c >= 9) {
      cell.numFmt = CURRENCY_FMT;
      cell.alignment = { horizontal: 'right', vertical: 'middle' };
    }
  }

  wsInput.columns = [
    { width: 12 },
    { width: 12 },
    { width: 20 },
    { width: 13 },
    { width: 28 },
    { width: 16 },
    { width: 42 },
    { width: 26 },
    { width: 16 },
    { width: 16 },
    { width: 16 },
    { width: 16 },
    { width: 20 },
  ];

  // =========================================================================
  // SHEET 3: Jurnal_Double_Entry_Otomatis (Formula-Driven Debit = Credit)
  // =========================================================================
  const wsJournal = wb.addWorksheet('Jurnal_Double_Entry_Otomatis', {
    views: [{ state: 'frozen', ySplit: 4 }],
  });
  addSheetBanner(
    wsJournal,
    'STEPLAB — JURNAL UMUM DOUBLE-ENTRY OTOMATIS (HASIL KONVERSI SINGLE-ENTRY)',
    'Seluruh baris Debit & Kredit di bawah ini dihitung otomatis dengan rumus IF dari sheet Buku_Transaksi_Harian dan Bagan_Akun_CoA.',
    8
  );

  const jStartRow = 5;
  const jEndRow = jStartRow + inputCapacityRows * 4 - 1;

  // Balance Audit Bar at Row 3
  const jAuditRow = wsJournal.getRow(3);
  jAuditRow.height = 20;
  jAuditRow.getCell(1).value = 'AUDITOR DOUBLE-ENTRY:';
  jAuditRow.getCell(1).font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F172A' } };
  wsJournal.mergeCells(3, 1, 3, 4);
  jAuditRow.getCell(5).value = {
    formula: `SUM(E${jStartRow}:E${jEndRow})`,
    result: autoResult.totalJournalDebit,
  };
  jAuditRow.getCell(5).numFmt = CURRENCY_FMT;
  jAuditRow.getCell(5).font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF047857' } };
  jAuditRow.getCell(6).value = {
    formula: `SUM(F${jStartRow}:F${jEndRow})`,
    result: autoResult.totalJournalCredit,
  };
  jAuditRow.getCell(6).numFmt = CURRENCY_FMT;
  jAuditRow.getCell(6).font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF047857' } };
  jAuditRow.getCell(7).value = {
    formula: `IF(ABS(E3-F3)<1,"SEIMBANG (BALANCE) · Debit = Kredit","TIDAK SEIMBANG")`,
    result: 'SEIMBANG (BALANCE) · Debit = Kredit',
  };
  jAuditRow.getCell(7).font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF065F46' } };
  wsJournal.mergeCells(3, 7, 3, 8);
  for (let c = 1; c <= 8; c++) {
    jAuditRow.getCell(c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFECFDF5' } };
    jAuditRow.getCell(c).border = THIN_BORDER;
  }

  const jHeader = wsJournal.getRow(4);
  [
    'No. Bukti',
    'Tanggal',
    'Kode Akun CoA',
    'Nama Akun CoA',
    'Debit (Rp)',
    'Kredit (Rp)',
    'Pihak Terkait',
    'Keterangan / Sumber Single-Entry',
  ].forEach((h, idx) => {
    jHeader.getCell(idx + 1).value = h;
  });
  styleHeaderRow(jHeader, 8, 'FF0F172A');

  const coaNameLookup = (codeExpr: string) =>
    `IF(${codeExpr}="","",IFERROR(INDEX(Bagan_Akun_CoA!$B$${coaStartRow}:$B$${coaEndRow},MATCH(${codeExpr},Bagan_Akun_CoA!$A$${coaStartRow}:$A$${coaEndRow},0)),${codeExpr}))`;

  for (let i = 0; i < inputCapacityRows; i++) {
    const r = inputStartRow + i;
    const baseJ = jStartRow + i * 4;
    const tx = autoResult.rowsWithRunningCash[i];
    const conv = tx?.journalPreview;

    const seSheet = 'Buku_Transaksi_Harian';
    const act = `${seSheet}!C${r}`;
    const pos = `${seSheet}!D${r}`;
    const pay = `${seSheet}!F${r}`;
    const amtIn = `${seSheet}!I${r}`;
    const amtOut = `${seSheet}!J${r}`;
    const disc = `${seSheet}!K${r}`;
    const fee = `${seSheet}!L${r}`;

    const cashCodeFormula = `IF(${pay}="Kas di Bank","1-1002",IF(${pay}="Kas di Tangan","1-1001","1-1007"))`;
    const contraFormula = `IFERROR(INDEX(Bagan_Akun_CoA!$I$${coaStartRow}:$I$${coaEndRow},MATCH(${pos},Bagan_Akun_CoA!$A$${coaStartRow}:$A$${coaEndRow},0)),"3-1002")`;

    // Slot 1: Main Debit Leg
    const s1Code = `IF(${act}="","",IF(OR(${act}="Pemasukan",${act}="Pelunasan Piutang"),${cashCodeFormula},IF(${act}="Penjualan Kredit","1-1003",IF(${act}="Pembayaran Utang",IF(${pos}="2-2002","2-2002","2-1001"),IF(AND(${act}="Penyesuaian/Non-Kas",OR(${pos}="1-2003",${pos}="1-2005",${pos}="1-2007")),"6-1005",${pos})))))`;
    const s1Debit = `IF(${act}="",0,IF(${act}="Pemasukan",${amtIn},IF(${act}="Pengeluaran",${amtOut},IF(${act}="Penjualan Kredit",${amtIn},IF(${act}="Pembelian Kredit",${amtIn}+${fee},IF(${act}="Pelunasan Piutang",${amtIn},IF(${act}="Pembayaran Utang",${amtOut}+${disc}-${fee},IF(${amtOut}>0,${amtOut},${amtIn}))))))))`;

    // Slot 2: Main Credit Leg
    const s2Code = `IF(${act}="","",IF(OR(${act}="Pengeluaran",${act}="Pembayaran Utang",${act}="Mutasi Kas/Bank"),${cashCodeFormula},IF(${act}="Pembelian Kredit",IF(${pos}="2-2002","2-2002","2-1001"),IF(${act}="Pelunasan Piutang","1-1003",IF(${act}="Penyesuaian/Non-Kas",IF(OR(${pos}="1-2003",${pos}="1-2005",${pos}="1-2007"),${pos},${contraFormula}),${pos})))))`;
    const s2Credit = `IF(${act}="",0,IF(${act}="Pemasukan",${amtIn},IF(${act}="Pengeluaran",${amtOut},IF(${act}="Penjualan Kredit",${amtIn}+${disc},IF(${act}="Pembelian Kredit",${amtIn}+${fee}-${disc},IF(${act}="Pelunasan Piutang",${amtIn}+${disc}-${fee},IF(${act}="Pembayaran Utang",${amtOut},IF(${amtOut}>0,${amtOut},${amtIn}))))))))`;

    // Slot 3: Discount Leg (when K{r} > 0)
    const s3Cond = `AND(${act}<>"",${disc}>0,OR(${act}="Penjualan Kredit",${act}="Pelunasan Piutang",${act}="Pembelian Kredit",${act}="Pembayaran Utang"))`;
    const s3Code = `IF(${s3Cond},IF(OR(${act}="Penjualan Kredit",${act}="Pelunasan Piutang"),"4-1003","5-1002"),"")`;
    const s3Debit = `IF(AND(${s3Cond},OR(${act}="Penjualan Kredit",${act}="Pelunasan Piutang")),${disc},0)`;
    const s3Credit = `IF(AND(${s3Cond},OR(${act}="Pembelian Kredit",${act}="Pembayaran Utang")),${disc},0)`;

    // Slot 4: Late Fee Leg (when L{r} > 0 on AR/AP settlement)
    const s4Cond = `AND(${act}<>"",${fee}>0,OR(${act}="Pelunasan Piutang",${act}="Pembayaran Utang"))`;
    const s4Code = `IF(${s4Cond},IF(${act}="Pelunasan Piutang","4-2003","6-1007"),"")`;
    const s4Debit = `IF(AND(${s4Cond},${act}="Pembayaran Utang"),${fee},0)`;
    const s4Credit = `IF(AND(${s4Cond},${act}="Pelunasan Piutang"),${fee},0)`;

    const slots = [
      { codeF: s1Code, debitF: s1Debit, creditF: '0', line: conv?.lines[0] },
      { codeF: s2Code, debitF: '0', creditF: s2Credit, line: conv?.lines[conv.lines.length - 1] },
      { codeF: s3Code, debitF: s3Debit, creditF: s3Credit, line: undefined },
      { codeF: s4Code, debitF: s4Debit, creditF: s4Credit, line: undefined },
    ];

    slots.forEach((slot, sIdx) => {
      const jr = wsJournal.getRow(baseJ + sIdx);
      const isActiveSlotFormula = sIdx < 2 ? `${act}<>""` : sIdx === 2 ? s3Cond : s4Cond;
      jr.getCell(1).value = {
        formula: `IF(${isActiveSlotFormula},${seSheet}!A${r},"")`,
        result: tx && sIdx < 2 ? tx.refNo : '',
      };
      jr.getCell(2).value = {
        formula: `IF(${isActiveSlotFormula},${seSheet}!B${r},"")`,
        result: tx && sIdx < 2 ? tx.date : '',
      };
      jr.getCell(3).value = { formula: slot.codeF };
      jr.getCell(4).value = { formula: coaNameLookup(`C${baseJ + sIdx}`) };
      jr.getCell(5).value = { formula: slot.debitF };
      jr.getCell(6).value = { formula: slot.creditF };
      jr.getCell(7).value = { formula: `IF(${isActiveSlotFormula},${seSheet}!H${r},"")` };
      jr.getCell(8).value = {
        formula: `IF(${isActiveSlotFormula},"["&${act}&"] "&${seSheet}!G${r},"")`,
      };

      for (let c = 1; c <= 8; c++) {
        const cell = jr.getCell(c);
        cell.font = { name: 'Calibri', size: 9.5, color: { argb: 'FF0F172A' } };
        cell.border = THIN_BORDER;
        if (c === 5 || c === 6) {
          cell.numFmt = CURRENCY_FMT;
          cell.alignment = { horizontal: 'right', vertical: 'middle' };
        } else if (c === 1 || c === 2 || c === 3) {
          cell.alignment = { horizontal: 'center', vertical: 'middle' };
        }
        if (i % 2 === 1) {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
        }
      }
    });
  }

  wsJournal.columns = [
    { width: 12 },
    { width: 12 },
    { width: 14 },
    { width: 38 },
    { width: 16 },
    { width: 16 },
    { width: 26 },
    { width: 44 },
  ];

  // =========================================================================
  // SHEET 4: Neraca_Saldo_CoA (Trial Balance aggregated by SUMIFS from Double-Entry)
  // =========================================================================
  const wsTb = wb.addWorksheet('Neraca_Saldo_CoA', {
    views: [{ state: 'frozen', ySplit: 3 }],
  });
  addSheetBanner(
    wsTb,
    'STEPLAB — NERACA SALDO & REKAP BUKU BESAR PER KODE COA',
    'Setiap akun Bagan Akun (CoA) dihitung menggunakan SUMIFS langsung dari sheet Jurnal_Double_Entry_Otomatis.',
    8
  );
  const tbHeader = wsTb.getRow(3);
  [
    'Kode Akun',
    'Nama Akun (CoA)',
    'Tipe',
    'Normal',
    'Mutasi Debit',
    'Mutasi Kredit',
    'Saldo Akhir Debit',
    'Saldo Akhir Kredit',
  ].forEach((h, idx) => {
    tbHeader.getCell(idx + 1).value = h;
  });
  styleHeaderRow(tbHeader, 8, 'FF1E293B');

  const tbStart = 4;
  const tbEnd = tbStart + coaCatalog.length - 1;
  const tbMap = new Map(autoResult.trialBalance.map((t) => [t.code, t]));

  coaCatalog.forEach((item, idx) => {
    const r = tbStart + idx;
    const row = wsTb.getRow(r);
    const cached = tbMap.get(item.accountCode);

    row.getCell(1).value = { formula: `Bagan_Akun_CoA!A${coaStartRow + idx}`, result: item.accountCode };
    row.getCell(2).value = { formula: `Bagan_Akun_CoA!B${coaStartRow + idx}`, result: item.accountName };
    row.getCell(3).value = { formula: `Bagan_Akun_CoA!C${coaStartRow + idx}`, result: item.accountType };
    row.getCell(4).value = { formula: `Bagan_Akun_CoA!D${coaStartRow + idx}`, result: item.normalBalance };
    row.getCell(5).value = {
      formula: `SUMIFS(Jurnal_Double_Entry_Otomatis!$E$${jStartRow}:$E$${jEndRow},Jurnal_Double_Entry_Otomatis!$C$${jStartRow}:$C$${jEndRow},A${r})`,
      result: cached?.debitMutation || 0,
    };
    row.getCell(6).value = {
      formula: `SUMIFS(Jurnal_Double_Entry_Otomatis!$F$${jStartRow}:$F$${jEndRow},Jurnal_Double_Entry_Otomatis!$C$${jStartRow}:$C$${jEndRow},A${r})`,
      result: cached?.creditMutation || 0,
    };
    row.getCell(7).value = {
      formula: `IF(E${r}-F${r}>0,E${r}-F${r},0)`,
      result: cached?.endingDebit || 0,
    };
    row.getCell(8).value = {
      formula: `IF(F${r}-E${r}>0,F${r}-E${r},0)`,
      result: cached?.endingCredit || 0,
    };

    for (let c = 1; c <= 8; c++) {
      const cell = row.getCell(c);
      cell.font = { name: 'Calibri', size: 10, color: { argb: 'FF0F172A' } };
      cell.border = THIN_BORDER;
      if (c >= 5) {
        cell.numFmt = CURRENCY_FMT;
        cell.alignment = { horizontal: 'right', vertical: 'middle' };
      } else if (c === 1 || c === 3 || c === 4) {
        cell.alignment = { horizontal: 'center', vertical: 'middle' };
      }
    }
  });

  const tbTotalRow = wsTb.getRow(tbEnd + 1);
  tbTotalRow.getCell(1).value = 'TOTAL NERACA SALDO';
  wsTb.mergeCells(tbEnd + 1, 1, tbEnd + 1, 4);
  for (let c = 5; c <= 8; c++) {
    const colLetter = String.fromCharCode(64 + c);
    tbTotalRow.getCell(c).value = {
      formula: `SUM(${colLetter}${tbStart}:${colLetter}${tbEnd})`,
    };
    tbTotalRow.getCell(c).numFmt = CURRENCY_FMT;
    tbTotalRow.getCell(c).alignment = { horizontal: 'right', vertical: 'middle' };
  }
  for (let c = 1; c <= 8; c++) {
    tbTotalRow.getCell(c).font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F172A' } };
    tbTotalRow.getCell(c).border = TOTAL_BORDER;
    tbTotalRow.getCell(c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
  }
  wsTb.columns = [
    { width: 14 },
    { width: 40 },
    { width: 13 },
    { width: 12 },
    { width: 18 },
    { width: 18 },
    { width: 18 },
    { width: 18 },
  ];

  // =========================================================================
  // SHEET 5: Kartu_Piutang_Utang_Kas (Cash Recap + AR/AP Cards via SUMIFS & FILTER)
  // =========================================================================
  const wsSub = wb.addWorksheet('Kartu_Piutang_Utang_Kas');
  addSheetBanner(
    wsSub,
    'STEPLAB — REKAP MUTASI KAS & KARTU PIUTANG / UTANG PER PIHAK',
    'Mutasi Kas (Bank, Kas Tangan, Kas Kecil) & Kartu Piutang/Utang dihitung otomatis dengan SUMIFS. Bagian bawah menyediakan rumus FILTER dinamis.',
    7
  );

  // Section 1: Rekap Mutasi Kas (Rows 4..8)
  const cashSecTitle = wsSub.getRow(4);
  cashSecTitle.getCell(1).value = 'A. REKAP MUTASI KAS & BANK (SUMIFS DARI JURNAL DOUBLE-ENTRY)';
  cashSecTitle.getCell(1).font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF0F172A' } };
  wsSub.mergeCells(4, 1, 4, 7);

  const cashHeader = wsSub.getRow(5);
  ['Kode CoA', 'Akun Kas / Bank', 'Kategori', 'Kas Masuk (Debit)', 'Kas Keluar (Kredit)', 'Saldo Akhir', 'Keterangan'].forEach(
    (h, idx) => {
      cashHeader.getCell(idx + 1).value = h;
    }
  );
  styleHeaderRow(cashHeader, 7, 'FF0F172A');

  autoResult.cashSummaries.forEach((cs, idx) => {
    const r = 6 + idx;
    const row = wsSub.getRow(r);
    row.getCell(1).value = cs.accountCode;
    row.getCell(2).value = cs.accountName;
    row.getCell(3).value = cs.paymentAccount;
    row.getCell(4).value = {
      formula: `SUMIFS(Jurnal_Double_Entry_Otomatis!$E$${jStartRow}:$E$${jEndRow},Jurnal_Double_Entry_Otomatis!$C$${jStartRow}:$C$${jEndRow},A${r})`,
      result: cs.totalIn,
    };
    row.getCell(5).value = {
      formula: `SUMIFS(Jurnal_Double_Entry_Otomatis!$F$${jStartRow}:$F$${jEndRow},Jurnal_Double_Entry_Otomatis!$C$${jStartRow}:$C$${jEndRow},A${r})`,
      result: cs.totalOut,
    };
    row.getCell(6).value = { formula: `D${r}-E${r}`, result: cs.endingBalance };
    row.getCell(7).value = 'Sinkron dengan Buku Besar';
    for (let c = 1; c <= 7; c++) {
      row.getCell(c).font = { name: 'Calibri', size: 10, color: { argb: 'FF0F172A' } };
      row.getCell(c).border = THIN_BORDER;
      if (c >= 4 && c <= 6) {
        row.getCell(c).numFmt = CURRENCY_FMT;
        row.getCell(c).alignment = { horizontal: 'right', vertical: 'middle' };
      }
    }
  });
  const cashTot = wsSub.getRow(9);
  cashTot.getCell(1).value = 'TOTAL KAS & BANK GABUNGAN';
  wsSub.mergeCells(9, 1, 9, 3);
  cashTot.getCell(4).value = { formula: 'SUM(D6:D8)' };
  cashTot.getCell(5).value = { formula: 'SUM(E6:E8)' };
  cashTot.getCell(6).value = { formula: 'SUM(F6:F8)', result: autoResult.totalCashBalance };
  cashTot.getCell(7).value = '';
  for (let c = 1; c <= 7; c++) {
    cashTot.getCell(c).font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F172A' } };
    cashTot.getCell(c).border = TOTAL_BORDER;
    cashTot.getCell(c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
    if (c >= 4 && c <= 6) {
      cashTot.getCell(c).numFmt = CURRENCY_FMT;
      cashTot.getCell(c).alignment = { horizontal: 'right', vertical: 'middle' };
    }
  }

  // Section 2: Kartu Piutang & Kartu Utang per Pihak
  let nextSubRow = 11;
  const arTitle = wsSub.getRow(nextSubRow++);
  arTitle.getCell(1).value = 'B. KARTU PIUTANG USAHA PER PELANGGAN (SUMIFS)';
  arTitle.getCell(1).font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF0F172A' } };
  wsSub.mergeCells(arTitle.number, 1, arTitle.number, 7);

  const arHeader = wsSub.getRow(nextSubRow++);
  ['Nama Pelanggan', 'Tagihan Kredit', 'Pembayaran Kas', 'Potongan/Diskon', 'Denda (+)', 'Sisa Piutang', 'Status'].forEach(
    (h, idx) => {
      arHeader.getCell(idx + 1).value = h;
    }
  );
  styleHeaderRow(arHeader, 7, 'FF1E293B');

  const arParties = autoResult.arCards.length > 0 ? autoResult.arCards : [{ partyName: 'Komunitas Lari Jakarta', totalCharged: 0, totalSettled: 0, totalDiscount: 0, totalFee: 0, endingBalance: 0, transactions: [] }];
  arParties.forEach((card) => {
    const r = nextSubRow++;
    const row = wsSub.getRow(r);
    row.getCell(1).value = card.partyName;
    row.getCell(2).value = {
      formula: `SUMIFS(Buku_Transaksi_Harian!$I$${inputStartRow}:$I$${inputEndRow},Buku_Transaksi_Harian!$H$${inputStartRow}:$H$${inputEndRow},A${r},Buku_Transaksi_Harian!$C$${inputStartRow}:$C$${inputEndRow},"Penjualan Kredit")`,
      result: card.totalCharged,
    };
    row.getCell(3).value = {
      formula: `SUMIFS(Buku_Transaksi_Harian!$I$${inputStartRow}:$I$${inputEndRow},Buku_Transaksi_Harian!$H$${inputStartRow}:$H$${inputEndRow},A${r},Buku_Transaksi_Harian!$C$${inputStartRow}:$C$${inputEndRow},"Pelunasan Piutang")`,
    };
    row.getCell(4).value = {
      formula: `SUMIFS(Buku_Transaksi_Harian!$K$${inputStartRow}:$K$${inputEndRow},Buku_Transaksi_Harian!$H$${inputStartRow}:$H$${inputEndRow},A${r},Buku_Transaksi_Harian!$C$${inputStartRow}:$C$${inputEndRow},"Pelunasan Piutang")`,
    };
    row.getCell(5).value = {
      formula: `SUMIFS(Buku_Transaksi_Harian!$L$${inputStartRow}:$L$${inputEndRow},Buku_Transaksi_Harian!$H$${inputStartRow}:$H$${inputEndRow},A${r},Buku_Transaksi_Harian!$C$${inputStartRow}:$C$${inputEndRow},"Pelunasan Piutang")`,
    };
    row.getCell(6).value = { formula: `B${r}-(C${r}+D${r}-E${r})`, result: card.endingBalance };
    row.getCell(7).value = { formula: `IF(ABS(F${r})<1,"LUNAS","BELUM LUNAS")` };
    for (let c = 1; c <= 7; c++) {
      row.getCell(c).font = { name: 'Calibri', size: 10, color: { argb: 'FF0F172A' } };
      row.getCell(c).border = THIN_BORDER;
      if (c >= 2 && c <= 6) {
        row.getCell(c).numFmt = CURRENCY_FMT;
        row.getCell(c).alignment = { horizontal: 'right', vertical: 'middle' };
      }
    }
  });

  nextSubRow += 1;
  const apTitle = wsSub.getRow(nextSubRow++);
  apTitle.getCell(1).value = 'C. KARTU UTANG USAHA PER VENDOR / PEMASOK (SUMIFS)';
  apTitle.getCell(1).font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF0F172A' } };
  wsSub.mergeCells(apTitle.number, 1, apTitle.number, 7);

  const apHeader = wsSub.getRow(nextSubRow++);
  ['Nama Pemasok / Vendor', 'Pembelian Kredit Netto', 'Pembayaran Utang', 'Diskon Bayar', 'Denda (+)', 'Sisa Utang', 'Status'].forEach(
    (h, idx) => {
      apHeader.getCell(idx + 1).value = h;
    }
  );
  styleHeaderRow(apHeader, 7, 'FF1E293B');

  const apParties = autoResult.apCards.length > 0 ? autoResult.apCards : [{ partyName: 'PT Footgear Mandiri', totalCharged: 0, totalSettled: 0, totalDiscount: 0, totalFee: 0, endingBalance: 0, transactions: [] }];
  apParties.forEach((card) => {
    const r = nextSubRow++;
    const row = wsSub.getRow(r);
    row.getCell(1).value = card.partyName;
    row.getCell(2).value = {
      formula: `SUMIFS(Buku_Transaksi_Harian!$I$${inputStartRow}:$I$${inputEndRow},Buku_Transaksi_Harian!$H$${inputStartRow}:$H$${inputEndRow},A${r},Buku_Transaksi_Harian!$C$${inputStartRow}:$C$${inputEndRow},"Pembelian Kredit")+SUMIFS(Buku_Transaksi_Harian!$L$${inputStartRow}:$L$${inputEndRow},Buku_Transaksi_Harian!$H$${inputStartRow}:$H$${inputEndRow},A${r},Buku_Transaksi_Harian!$C$${inputStartRow}:$C$${inputEndRow},"Pembelian Kredit")-SUMIFS(Buku_Transaksi_Harian!$K$${inputStartRow}:$K$${inputEndRow},Buku_Transaksi_Harian!$H$${inputStartRow}:$H$${inputEndRow},A${r},Buku_Transaksi_Harian!$C$${inputStartRow}:$C$${inputEndRow},"Pembelian Kredit")`,
      result: card.totalCharged,
    };
    row.getCell(3).value = {
      formula: `SUMIFS(Buku_Transaksi_Harian!$J$${inputStartRow}:$J$${inputEndRow},Buku_Transaksi_Harian!$H$${inputStartRow}:$H$${inputEndRow},A${r},Buku_Transaksi_Harian!$C$${inputStartRow}:$C$${inputEndRow},"Pembayaran Utang")`,
    };
    row.getCell(4).value = {
      formula: `SUMIFS(Buku_Transaksi_Harian!$K$${inputStartRow}:$K$${inputEndRow},Buku_Transaksi_Harian!$H$${inputStartRow}:$H$${inputEndRow},A${r},Buku_Transaksi_Harian!$C$${inputStartRow}:$C$${inputEndRow},"Pembayaran Utang")`,
    };
    row.getCell(5).value = {
      formula: `SUMIFS(Buku_Transaksi_Harian!$L$${inputStartRow}:$L$${inputEndRow},Buku_Transaksi_Harian!$H$${inputStartRow}:$H$${inputEndRow},A${r},Buku_Transaksi_Harian!$C$${inputStartRow}:$C$${inputEndRow},"Pembayaran Utang")`,
    };
    row.getCell(6).value = { formula: `B${r}-(C${r}+D${r}-E${r})`, result: card.endingBalance };
    row.getCell(7).value = { formula: `IF(ABS(F${r})<1,"LUNAS","BELUM LUNAS")` };
    for (let c = 1; c <= 7; c++) {
      row.getCell(c).font = { name: 'Calibri', size: 10, color: { argb: 'FF0F172A' } };
      row.getCell(c).border = THIN_BORDER;
      if (c >= 2 && c <= 6) {
        row.getCell(c).numFmt = CURRENCY_FMT;
        row.getCell(c).alignment = { horizontal: 'right', vertical: 'middle' };
      }
    }
  });

  nextSubRow += 1;
  const filterTitle = wsSub.getRow(nextSubRow++);
  filterTitle.getCell(1).value = 'D. REFERENSI RUMUS FILTER DINAMIS (EXCEL 365 / GOOGLE SHEETS)';
  filterTitle.getCell(1).font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FF0F172A' } };
  const filterNote = wsSub.getRow(nextSubRow++);
  filterNote.getCell(1).value = 'Contoh Filter Transaksi Pihak Terkait (salin ke sel kosong untuk daftar rincian otomatis):';
  const filterFormulaRow = wsSub.getRow(nextSubRow++);
  filterFormulaRow.getCell(1).value = `=FILTER(Buku_Transaksi_Harian!A${inputStartRow}:L${inputEndRow}, Buku_Transaksi_Harian!H${inputStartRow}:H${inputEndRow}="Komunitas Lari Jakarta", "Tidak ada data")`;
  filterFormulaRow.getCell(1).font = { name: 'Consolas', size: 9.5, color: { argb: 'FF1D4ED8' } };

  wsSub.columns = [
    { width: 28 },
    { width: 32 },
    { width: 18 },
    { width: 18 },
    { width: 18 },
    { width: 18 },
    { width: 20 },
  ];

  // =========================================================================
  // SHEET 6: Laporan_Keuangan (Laba Rugi, Perubahan Ekuitas, Neraca Double-Entry)
  // =========================================================================
  const wsFin = wb.addWorksheet('Laporan_Keuangan');
  addSheetBanner(
    wsFin,
    'STEPLAB — LAPORAN KEUANGAN LENGKAP (OTOMATIS DARI NERACA SALDO DOUBLE-ENTRY)',
    'Seluruh akun Laba Rugi, Perubahan Ekuitas, dan Neraca ditarik memakai SUMIFS langsung dari sheet Neraca_Saldo_CoA.',
    4
  );

  const finHeader = wsFin.getRow(3);
  ['Kode CoA', 'Pos Laporan Keuangan', 'Klasifikasi', 'Nilai (Rp)'].forEach((h, idx) => {
    finHeader.getCell(idx + 1).value = h;
  });
  styleHeaderRow(finHeader, 4, 'FF0F172A');

  let fRow = 4;
  const sumCoaCreditMinusDebit = (codeCell: string) =>
    `SUMIFS(Neraca_Saldo_CoA!$F$${tbStart}:$F$${tbEnd},Neraca_Saldo_CoA!$A$${tbStart}:$A$${tbEnd},${codeCell})-SUMIFS(Neraca_Saldo_CoA!$E$${tbStart}:$E$${tbEnd},Neraca_Saldo_CoA!$A$${tbStart}:$A$${tbEnd},${codeCell})`;
  const sumCoaDebitMinusCredit = (codeCell: string) =>
    `SUMIFS(Neraca_Saldo_CoA!$E$${tbStart}:$E$${tbEnd},Neraca_Saldo_CoA!$A$${tbStart}:$A$${tbEnd},${codeCell})-SUMIFS(Neraca_Saldo_CoA!$F$${tbStart}:$F$${tbEnd},Neraca_Saldo_CoA!$A$${tbStart}:$A$${tbEnd},${codeCell})`;

  const addSectionBanner = (label: string, fillHex = 'FFE2E8F0') => {
    const r = wsFin.getRow(fRow++);
    r.getCell(1).value = label;
    wsFin.mergeCells(r.number, 1, r.number, 4);
    for (let c = 1; c <= 4; c++) {
      r.getCell(c).font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FF0F172A' } };
      r.getCell(c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: fillHex } };
      r.getCell(c).border = THIN_BORDER;
    }
  };

  // 1. LABA RUGI
  addSectionBanner('1. LAPORAN LABA RUGI (INCOME STATEMENT)');
  const revAccounts = coaCatalog.filter((c) => c.accountType === 'REVENUE');
  const revStartRow = fRow;
  revAccounts.forEach((acc) => {
    const r = wsFin.getRow(fRow++);
    r.getCell(1).value = acc.accountCode;
    r.getCell(2).value = acc.accountName;
    r.getCell(3).value = 'Pendapatan';
    r.getCell(4).value = { formula: sumCoaCreditMinusDebit(`A${r.number}`) };
    for (let c = 1; c <= 4; c++) {
      r.getCell(c).font = { name: 'Calibri', size: 10, color: { argb: 'FF0F172A' } };
      r.getCell(c).border = THIN_BORDER;
    }
    r.getCell(4).numFmt = CURRENCY_FMT;
  });
  const revTotalRow = fRow++;
  wsFin.getRow(revTotalRow).values = ['', 'Total Pendapatan Usaha Netto', 'Subtotal', { formula: `SUM(D${revStartRow}:D${revTotalRow - 1})` }];
  for (let c = 1; c <= 4; c++) {
    wsFin.getRow(revTotalRow).getCell(c).font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF065F46' } };
    wsFin.getRow(revTotalRow).getCell(c).border = THIN_BORDER;
  }
  wsFin.getRow(revTotalRow).getCell(4).numFmt = CURRENCY_FMT;

  const cogsAccounts = coaCatalog.filter((c) => c.accountType === 'COGS');
  const cogsStartRow = fRow;
  cogsAccounts.forEach((acc) => {
    const r = wsFin.getRow(fRow++);
    r.getCell(1).value = acc.accountCode;
    r.getCell(2).value = acc.accountName;
    r.getCell(3).value = 'HPP';
    r.getCell(4).value = { formula: sumCoaDebitMinusCredit(`A${r.number}`) };
    for (let c = 1; c <= 4; c++) {
      r.getCell(c).font = { name: 'Calibri', size: 10, color: { argb: 'FF0F172A' } };
      r.getCell(c).border = THIN_BORDER;
    }
    r.getCell(4).numFmt = CURRENCY_FMT;
  });
  const cogsTotalRow = fRow++;
  wsFin.getRow(cogsTotalRow).values = ['', 'Total Harga Pokok Penjualan Netto', 'Subtotal', { formula: `SUM(D${cogsStartRow}:D${cogsTotalRow - 1})` }];
  for (let c = 1; c <= 4; c++) {
    wsFin.getRow(cogsTotalRow).getCell(c).font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF991B1B' } };
    wsFin.getRow(cogsTotalRow).getCell(c).border = THIN_BORDER;
  }
  wsFin.getRow(cogsTotalRow).getCell(4).numFmt = CURRENCY_FMT;

  const grossProfitRow = fRow++;
  wsFin.getRow(grossProfitRow).values = ['', 'LABA KOTOR (GROSS PROFIT)', 'Laba Kotor', { formula: `D${revTotalRow}-D${cogsTotalRow}` }];
  for (let c = 1; c <= 4; c++) {
    wsFin.getRow(grossProfitRow).getCell(c).font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F172A' } };
    wsFin.getRow(grossProfitRow).getCell(c).border = THIN_BORDER;
    wsFin.getRow(grossProfitRow).getCell(c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
  }
  wsFin.getRow(grossProfitRow).getCell(4).numFmt = CURRENCY_FMT;

  const expAccounts = coaCatalog.filter((c) => c.accountType === 'EXPENSE');
  const expStartRow = fRow;
  expAccounts.forEach((acc) => {
    const r = wsFin.getRow(fRow++);
    r.getCell(1).value = acc.accountCode;
    r.getCell(2).value = acc.accountName;
    r.getCell(3).value = 'Beban Operasional';
    r.getCell(4).value = { formula: sumCoaDebitMinusCredit(`A${r.number}`) };
    for (let c = 1; c <= 4; c++) {
      r.getCell(c).font = { name: 'Calibri', size: 10, color: { argb: 'FF0F172A' } };
      r.getCell(c).border = THIN_BORDER;
    }
    r.getCell(4).numFmt = CURRENCY_FMT;
  });
  const expTotalRow = fRow++;
  wsFin.getRow(expTotalRow).values = ['', 'Total Beban Operasional & Non-Kas', 'Subtotal', { formula: `SUM(D${expStartRow}:D${expTotalRow - 1})` }];
  for (let c = 1; c <= 4; c++) {
    wsFin.getRow(expTotalRow).getCell(c).font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF991B1B' } };
    wsFin.getRow(expTotalRow).getCell(c).border = THIN_BORDER;
  }
  wsFin.getRow(expTotalRow).getCell(4).numFmt = CURRENCY_FMT;

  const netIncomeRow = fRow++;
  wsFin.getRow(netIncomeRow).values = ['', 'LABA BERSIH PERIODE BERJALAN', 'Laba Bersih', { formula: `D${grossProfitRow}-D${expTotalRow}`, result: autoResult.incomeStatement.netIncome }];
  for (let c = 1; c <= 4; c++) {
    wsFin.getRow(netIncomeRow).getCell(c).font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FF065F46' } };
    wsFin.getRow(netIncomeRow).getCell(c).border = TOTAL_BORDER;
    wsFin.getRow(netIncomeRow).getCell(c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFECFDF5' } };
  }
  wsFin.getRow(netIncomeRow).getCell(4).numFmt = CURRENCY_FMT;

  fRow++;
  // 2. PERUBAHAN EKUITAS
  addSectionBanner('2. LAPORAN PERUBAHAN EKUITAS (STATEMENT OF CHANGES IN EQUITY)');
  const eqModalRow = fRow++;
  wsFin.getRow(eqModalRow).values = ['3-1001', 'Modal Disetor Pemilik', 'Ekuitas', { formula: sumCoaCreditMinusDebit(`A${eqModalRow}`) }];
  const eqRetainedRow = fRow++;
  wsFin.getRow(eqRetainedRow).values = ['3-1002', 'Saldo Laba Ditahan Awal', 'Ekuitas', { formula: sumCoaCreditMinusDebit(`A${eqRetainedRow}`) }];
  const eqProfitRow = fRow++;
  wsFin.getRow(eqProfitRow).values = ['', 'Laba (Rugi) Periode Berjalan', 'Ekuitas', { formula: `D${netIncomeRow}` }];
  const eqPriveRow = fRow++;
  wsFin.getRow(eqPriveRow).values = ['3-1003', 'Dikurangi: Prive Penarikan Pemilik', 'Kontra Ekuitas', { formula: `-(${sumCoaDebitMinusCredit(`A${eqPriveRow}`)})` }];
  const eqDivRow = fRow++;
  wsFin.getRow(eqDivRow).values = ['3-1005', 'Dikurangi: Dividen / Pembagian Laba', 'Kontra Ekuitas', { formula: `-(${sumCoaDebitMinusCredit(`A${eqDivRow}`)})` }];
  for (let rr = eqModalRow; rr <= eqDivRow; rr++) {
    for (let c = 1; c <= 4; c++) {
      wsFin.getRow(rr).getCell(c).font = { name: 'Calibri', size: 10, color: { argb: 'FF0F172A' } };
      wsFin.getRow(rr).getCell(c).border = THIN_BORDER;
    }
    wsFin.getRow(rr).getCell(4).numFmt = CURRENCY_FMT;
  }
  const endingEquityRow = fRow++;
  wsFin.getRow(endingEquityRow).values = ['', 'EKUITAS AKHIR PERIODE', 'Ekuitas Akhir', { formula: `SUM(D${eqModalRow}:D${eqDivRow})`, result: autoResult.equityStatement.endingEquity }];
  for (let c = 1; c <= 4; c++) {
    wsFin.getRow(endingEquityRow).getCell(c).font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FF0F172A' } };
    wsFin.getRow(endingEquityRow).getCell(c).border = TOTAL_BORDER;
    wsFin.getRow(endingEquityRow).getCell(c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
  }
  wsFin.getRow(endingEquityRow).getCell(4).numFmt = CURRENCY_FMT;

  fRow++;
  // 3. NERACA (LAPORAN POSISI KEUANGAN)
  addSectionBanner('3. LAPORAN POSISI KEUANGAN / NERACA (BALANCE SHEET)');
  const assetAccounts = coaCatalog.filter((c) => c.accountType === 'ASSET');
  const assetStartRow = fRow;
  assetAccounts.forEach((acc) => {
    const r = wsFin.getRow(fRow++);
    r.getCell(1).value = acc.accountCode;
    r.getCell(2).value = acc.accountName;
    r.getCell(3).value = acc.accountCode.startsWith('1-2') ? 'Aset Tidak Lancar' : 'Aset Lancar';
    r.getCell(4).value = { formula: sumCoaDebitMinusCredit(`A${r.number}`) };
    for (let c = 1; c <= 4; c++) {
      r.getCell(c).font = { name: 'Calibri', size: 10, color: { argb: 'FF0F172A' } };
      r.getCell(c).border = THIN_BORDER;
    }
    r.getCell(4).numFmt = CURRENCY_FMT;
  });
  const totalAssetRow = fRow++;
  wsFin.getRow(totalAssetRow).values = ['', 'TOTAL ASET', 'Total Aset', { formula: `SUM(D${assetStartRow}:D${totalAssetRow - 1})`, result: autoResult.balanceSheet.totalAssets }];
  for (let c = 1; c <= 4; c++) {
    wsFin.getRow(totalAssetRow).getCell(c).font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FF0F172A' } };
    wsFin.getRow(totalAssetRow).getCell(c).border = TOTAL_BORDER;
    wsFin.getRow(totalAssetRow).getCell(c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
  }
  wsFin.getRow(totalAssetRow).getCell(4).numFmt = CURRENCY_FMT;

  const liabAccounts = coaCatalog.filter((c) => c.accountType === 'LIABILITY');
  const liabStartRow = fRow;
  liabAccounts.forEach((acc) => {
    const r = wsFin.getRow(fRow++);
    r.getCell(1).value = acc.accountCode;
    r.getCell(2).value = acc.accountName;
    r.getCell(3).value = acc.accountCode.startsWith('2-2') ? 'Liabilitas Jk. Panjang' : 'Liabilitas Jk. Pendek';
    r.getCell(4).value = { formula: sumCoaCreditMinusDebit(`A${r.number}`) };
    for (let c = 1; c <= 4; c++) {
      r.getCell(c).font = { name: 'Calibri', size: 10, color: { argb: 'FF0F172A' } };
      r.getCell(c).border = THIN_BORDER;
    }
    r.getCell(4).numFmt = CURRENCY_FMT;
  });
  const totalLiabRow = fRow++;
  wsFin.getRow(totalLiabRow).values = ['', 'Total Liabilitas', 'Subtotal Liabilitas', { formula: `SUM(D${liabStartRow}:D${totalLiabRow - 1})`, result: autoResult.balanceSheet.totalLiabilities }];
  for (let c = 1; c <= 4; c++) {
    wsFin.getRow(totalLiabRow).getCell(c).font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F172A' } };
    wsFin.getRow(totalLiabRow).getCell(c).border = THIN_BORDER;
  }
  wsFin.getRow(totalLiabRow).getCell(4).numFmt = CURRENCY_FMT;

  const neracaEqRow = fRow++;
  wsFin.getRow(neracaEqRow).values = ['', 'Total Ekuitas Akhir Periode', 'Ekuitas', { formula: `D${endingEquityRow}` }];
  for (let c = 1; c <= 4; c++) {
    wsFin.getRow(neracaEqRow).getCell(c).font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F172A' } };
    wsFin.getRow(neracaEqRow).getCell(c).border = THIN_BORDER;
  }
  wsFin.getRow(neracaEqRow).getCell(4).numFmt = CURRENCY_FMT;

  const totalLiabEqRow = fRow++;
  wsFin.getRow(totalLiabEqRow).values = ['', 'TOTAL LIABILITAS + EKUITAS', 'Total Pasiva', { formula: `D${totalLiabRow}+D${neracaEqRow}`, result: autoResult.balanceSheet.totalLiabilitiesAndEquity }];
  for (let c = 1; c <= 4; c++) {
    wsFin.getRow(totalLiabEqRow).getCell(c).font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FF0F172A' } };
    wsFin.getRow(totalLiabEqRow).getCell(c).border = TOTAL_BORDER;
    wsFin.getRow(totalLiabEqRow).getCell(c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
  }
  wsFin.getRow(totalLiabEqRow).getCell(4).numFmt = CURRENCY_FMT;

  const balanceStatusRow = fRow++;
  wsFin.getRow(balanceStatusRow).values = [
    'CHECK',
    'VALIDASI KESEIMBANGAN NERACA (ASET = LIABILITAS + EKUITAS)',
    { formula: `IF(ABS(D${totalAssetRow}-D${totalLiabEqRow})<1,"SEIMBANG (BALANCE)","SELISIH")` },
    { formula: `D${totalAssetRow}-D${totalLiabEqRow}`, result: 0 },
  ];
  for (let c = 1; c <= 4; c++) {
    wsFin.getRow(balanceStatusRow).getCell(c).font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FF065F46' } };
    wsFin.getRow(balanceStatusRow).getCell(c).border = TOTAL_BORDER;
    wsFin.getRow(balanceStatusRow).getCell(c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFECFDF5' } };
  }
  wsFin.getRow(balanceStatusRow).getCell(4).numFmt = CURRENCY_FMT;

  wsFin.columns = [{ width: 14 }, { width: 44 }, { width: 24 }, { width: 22 }];

  return await wb.xlsx.writeBuffer();
}

export async function downloadSingleEntryExcelWorkbook(
  rows: SingleEntryTransaction[],
  chartOfAccounts: Account[]
): Promise<{ filename: string; rowCount: number }> {
  const buffer = await buildSingleEntryWorkbookBuffer(rows, chartOfAccounts);
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const dateTag = new Date().toISOString().split('T')[0];
  const filename = `STEPLAB_SingleEntry_AutoDoubleEntry_${dateTag}.xlsx`;

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  return { filename, rowCount: rows.length };
}
