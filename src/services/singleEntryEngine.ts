import {
  Account,
  AccountType,
  JournalLine,
  LedgerEntry,
  SingleEntryActivityType,
  SingleEntryAutoPostedResult,
  SingleEntryCashAccountSummary,
  SingleEntryConvertedJournal,
  SingleEntryFormulaDocItem,
  SingleEntryGroup,
  SingleEntryPartyLedgerCard,
  SingleEntryPaymentAccount,
  SingleEntrySimplifiedCoAItem,
  SingleEntryTransaction,
  SingleEntryTrialBalanceRow,
} from '../types/erp';

export const SINGLE_ENTRY_ACTIVITY_OPTIONS: {
  value: SingleEntryActivityType;
  label: string;
  hint: string;
  defaultPayment: SingleEntryPaymentAccount;
  primarySide: 'IN' | 'OUT';
}[] = [
  {
    value: 'Pemasukan',
    label: 'Pemasukan (Penjualan / Modal Tunai)',
    hint: 'Menambah Kas/Bank (Debit) & menambah Pendapatan atau Modal (Kredit).',
    defaultPayment: 'Kas di Bank',
    primarySide: 'IN',
  },
  {
    value: 'Pengeluaran',
    label: 'Pengeluaran (Beban / Beli Aset / Prive)',
    hint: 'Menambah Beban, Aset, atau Prive (Debit) & mengurangi Kas/Bank/Kas Kecil (Kredit).',
    defaultPayment: 'Kas di Bank',
    primarySide: 'OUT',
  },
  {
    value: 'Penjualan Kredit',
    label: 'Penjualan Kredit (Piutang Usaha)',
    hint: 'Mencatat Piutang Usaha (Debit) & Pendapatan Usaha (Kredit) tanpa kas langsung.',
    defaultPayment: 'Non-Kas/Kredit',
    primarySide: 'IN',
  },
  {
    value: 'Pembelian Kredit',
    label: 'Pembelian Kredit (Utang Usaha / Pinjaman)',
    hint: 'Menambah Persediaan/Aset (Debit) & mencatat Utang Usaha/Obligasi (Kredit).',
    defaultPayment: 'Non-Kas/Kredit',
    primarySide: 'IN',
  },
  {
    value: 'Pelunasan Piutang',
    label: 'Pelunasan Piutang Pelanggan',
    hint: 'Kas bertambah (Debit), Piutang berkurang (Kredit), otomatis catat Diskon/Denda jika ada.',
    defaultPayment: 'Kas di Bank',
    primarySide: 'IN',
  },
  {
    value: 'Pembayaran Utang',
    label: 'Pembayaran Utang Pemasok / Cicilan',
    hint: 'Utang berkurang (Debit), Kas berkurang (Kredit), otomatis catat Diskon/Denda jika ada.',
    defaultPayment: 'Kas di Bank',
    primarySide: 'OUT',
  },
  {
    value: 'Mutasi Kas/Bank',
    label: 'Mutasi Kas / Bank (Isi Kas Kecil / Setor Tunai)',
    hint: 'Memindahkan dana antar akun Kas/Bank (Kas Kecil Debit, Bank Kredit).',
    defaultPayment: 'Kas di Bank',
    primarySide: 'OUT',
  },
  {
    value: 'Penyesuaian/Non-Kas',
    label: 'Penyesuaian / Non-Kas (Penyusutan, Amortisasi, HPP)',
    hint: 'Menjurnal penyusutan, amortisasi asuransi, dan pengakuan HPP akhir periode secara otomatis.',
    defaultPayment: 'Non-Kas/Kredit',
    primarySide: 'OUT',
  },
];

export const SINGLE_ENTRY_PAYMENT_ACCOUNTS: SingleEntryPaymentAccount[] = [
  'Kas di Bank',
  'Kas di Tangan',
  'Kas Kecil',
  'Non-Kas/Kredit',
];

export const PAYMENT_ACCOUNT_TO_COA: Record<
  Exclude<SingleEntryPaymentAccount, 'Non-Kas/Kredit'>,
  { code: string; fallbackName: string }
> = {
  'Kas di Bank': { code: '1-1002', fallbackName: 'Rekening Bank BCA Operasional' },
  'Kas di Tangan': { code: '1-1001', fallbackName: 'Kas Tunai Kasir & Workshop' },
  'Kas Kecil': { code: '1-1007', fallbackName: 'Kas Kecil (Petty Cash)' },
};

const NON_CASH_CONTRA_MAP: Record<string, { contraCode: string; contraFallbackName: string }> = {
  '6-1005': { contraCode: '1-2005', contraFallbackName: 'Akumulasi Penyusutan — Peralatan & Mesin' },
  '1-2003': { contraCode: '6-1005', contraFallbackName: 'Beban Penyusutan Aset Tetap' },
  '1-2005': { contraCode: '6-1005', contraFallbackName: 'Beban Penyusutan Aset Tetap' },
  '1-2007': { contraCode: '6-1005', contraFallbackName: 'Beban Penyusutan Aset Tetap' },
  '6-1006': { contraCode: '1-1005', contraFallbackName: 'Asuransi Dibayar Di Muka (3 Tahun)' },
  '5-1001': { contraCode: '1-1004', contraFallbackName: 'Persediaan Sepatu & Aksesori (FIFO)' },
  '6-1012': { contraCode: '1-1008', contraFallbackName: 'Cadangan Kerugian Piutang (CKP)' },
  '1-1008': { contraCode: '6-1012', contraFallbackName: 'Beban Kerugian Piutang Tak Tertagih' },
  '6-1009': { contraCode: '1-2202', contraFallbackName: 'Akumulasi Deplesi Sumber Daya Alam' },
  '6-1010': { contraCode: '1-2302', contraFallbackName: 'Akumulasi Amortisasi Aset Tak Berwujud' },
  '6-1013': { contraCode: '1-1007', contraFallbackName: 'Kas Kecil (Petty Cash)' },
};

function findAccountName(chartOfAccounts: Account[], code: string, fallback: string): string {
  return chartOfAccounts.find((a) => a.code === code)?.name || fallback;
}

function inferSimplifiedGroup(acc: Account): SingleEntryGroup {
  if (acc.singleEntryGroup) return acc.singleEntryGroup;
  if (acc.code === '1-1001' || acc.code === '1-1002' || acc.code === '1-1007' || acc.code === '6-1013') {
    return 'Mutasi Kas & Kas Kecil';
  }
  if (acc.code === '1-1004' || acc.code === '1-1006' || acc.type === 'COGS') {
    return 'Persediaan & HPP';
  }
  if (acc.code === '1-1003' || acc.type === 'LIABILITY') {
    return 'Piutang & Utang';
  }
  if (acc.type === 'EQUITY') {
    return 'Modal & Ekuitas';
  }
  if (acc.type === 'REVENUE') {
    return 'Pendapatan Usaha';
  }
  if (acc.code === '1-1005' || acc.code.startsWith('1-2')) {
    if (acc.code.startsWith('1-2003') || acc.code.startsWith('1-2005') || acc.code.startsWith('1-2007') || acc.code === '1-2202' || acc.code === '1-2302') {
      return 'Penyesuaian Non-Kas';
    }
    return 'Aset Tetap & Dibayar Di Muka';
  }
  if (['6-1005', '6-1006', '6-1008', '6-1009', '6-1010', '6-1012'].includes(acc.code)) {
    return 'Penyesuaian Non-Kas';
  }
  return 'Beban Operasional';
}

function inferAllowedActivities(acc: Account): SingleEntryActivityType[] {
  if (acc.code === '1-1007' || acc.code === '1-1001' || acc.code === '1-1002') {
    return ['Mutasi Kas/Bank'];
  }
  if (acc.code === '6-1013') {
    return ['Pengeluaran', 'Penyesuaian/Non-Kas'];
  }
  if (acc.code === '1-1003') {
    return ['Pelunasan Piutang'];
  }
  if (acc.code === '2-1001' || acc.code === '2-1002' || acc.code === '2-1003') {
    return ['Pembayaran Utang'];
  }
  if (acc.code === '2-2002' || acc.code === '2-2001') {
    return ['Pemasukan', 'Pembelian Kredit', 'Pembayaran Utang'];
  }
  if (acc.code === '3-1001' || acc.code === '3-1004') {
    return ['Pemasukan'];
  }
  if (acc.code === '3-1003' || acc.code === '3-1005') {
    return ['Pengeluaran'];
  }
  if (acc.code === '3-1002') {
    return ['Penyesuaian/Non-Kas'];
  }
  if (acc.type === 'REVENUE') {
    if (acc.code === '4-1003') return ['Penyesuaian/Non-Kas'];
    if (acc.code === '4-1001' || acc.code === '4-1002') return ['Pemasukan', 'Penjualan Kredit'];
    return ['Pemasukan', 'Penjualan Kredit'];
  }
  if (acc.code === '1-1004' || acc.code === '1-1006') {
    return ['Pengeluaran', 'Pembelian Kredit'];
  }
  if (acc.code === '5-1001') {
    return ['Penyesuaian/Non-Kas', 'Pengeluaran'];
  }
  if (acc.code === '5-1002') {
    return ['Penyesuaian/Non-Kas'];
  }
  if (acc.code === '1-1005' || acc.code === '1-2001' || acc.code === '1-2002' || acc.code === '1-2004' || acc.code === '1-2006' || acc.code === '1-2201' || acc.code === '1-2301') {
    return ['Pengeluaran', 'Pembelian Kredit'];
  }
  if (['1-1008', '1-2003', '1-2005', '1-2007', '1-2202', '1-2302', '6-1005', '6-1006', '6-1008', '6-1009', '6-1010', '6-1012'].includes(acc.code)) {
    return ['Penyesuaian/Non-Kas'];
  }
  if (acc.type === 'ASSET') {
    return ['Pengeluaran', 'Pembelian Kredit', 'Penyesuaian/Non-Kas'];
  }
  if (acc.type === 'EXPENSE') {
    return ['Pengeluaran', 'Penyesuaian/Non-Kas'];
  }
  return ['Pemasukan', 'Pengeluaran'];
}

function inferReportTarget(acc: Account): string {
  switch (acc.type) {
    case 'ASSET':
      return 'Neraca — Aset';
    case 'LIABILITY':
      return 'Neraca — Liabilitas';
    case 'EQUITY':
      return 'Perubahan Ekuitas & Neraca';
    case 'REVENUE':
      return 'Laba Rugi — Pendapatan';
    case 'COGS':
      return 'Laba Rugi — HPP';
    case 'EXPENSE':
      return 'Laba Rugi — Beban';
  }
}

export function buildSimplifiedCoACatalog(chartOfAccounts: Account[]): SingleEntrySimplifiedCoAItem[] {
  return [...chartOfAccounts]
    .filter((a) => a.isActive !== false)
    .sort((a, b) => a.code.localeCompare(b.code))
    .map((acc) => {
      const contra = NON_CASH_CONTRA_MAP[acc.code];
      return {
        id: `SE-COA-${acc.code}`,
        group: inferSimplifiedGroup(acc),
        label: acc.singleEntryLabel || acc.name,
        accountCode: acc.code,
        accountName: acc.name,
        accountType: acc.type,
        normalBalance: acc.normal,
        contraAccountCode: contra?.contraCode,
        contraAccountName: contra
          ? findAccountName(chartOfAccounts, contra.contraCode, contra.contraFallbackName)
          : undefined,
        reportTarget: inferReportTarget(acc),
        allowedActivities: inferAllowedActivities(acc),
        isCustom: !acc.isSystem,
      };
    });
}

export function getSimplifiedCoAForActivity(
  catalog: SingleEntrySimplifiedCoAItem[],
  activityType: SingleEntryActivityType
): SingleEntrySimplifiedCoAItem[] {
  const matched = catalog.filter((item) => item.allowedActivities.includes(activityType));
  return matched.length > 0 ? matched : catalog;
}

function resolveCashAccountCoA(
  paymentAccount: SingleEntryPaymentAccount,
  chartOfAccounts: Account[]
): { code: string; name: string } | null {
  if (paymentAccount === 'Non-Kas/Kredit') return null;
  const mapping = PAYMENT_ACCOUNT_TO_COA[paymentAccount];
  return {
    code: mapping.code,
    name: findAccountName(chartOfAccounts, mapping.code, mapping.fallbackName),
  };
}

function inferTargetCashFromPos(posCode: string, source: SingleEntryPaymentAccount): SingleEntryPaymentAccount {
  if (posCode === '1-1007') return 'Kas Kecil';
  if (posCode === '1-1001') return 'Kas di Tangan';
  if (posCode === '1-1002') return 'Kas di Bank';
  return source === 'Kas Kecil' ? 'Kas di Bank' : 'Kas Kecil';
}

export function convertSingleEntryRowToDoubleEntry(
  row: SingleEntryTransaction,
  chartOfAccounts: Account[]
): SingleEntryConvertedJournal {
  const lines: JournalLine[] = [];
  const cashCoa = resolveCashAccountCoA(row.paymentAccount, chartOfAccounts);
  const posName = findAccountName(chartOfAccounts, row.posAccountCode, row.posAccountLabel || row.posAccountCode);

  const amountIn = Math.max(0, Math.round(Number(row.amountIn) || 0));
  const amountOut = Math.max(0, Math.round(Number(row.amountOut) || 0));
  const discount = Math.max(0, Math.round(Number(row.discountAmount) || 0));
  const feeOrFreight = Math.max(0, Math.round(Number(row.feeOrFreightAmount) || 0));

  const pushDebit = (code: string, name: string, amount: number) => {
    if (amount <= 0) return;
    lines.push({ accountCode: code, accountName: name, debit: amount, credit: 0 });
  };
  const pushCredit = (code: string, name: string, amount: number) => {
    if (amount <= 0) return;
    lines.push({ accountCode: code, accountName: name, debit: 0, credit: amount });
  };

  switch (row.activityType) {
    case 'Pemasukan': {
      const cash = cashCoa || resolveCashAccountCoA('Kas di Bank', chartOfAccounts)!;
      const amt = amountIn > 0 ? amountIn : amountOut;
      pushDebit(cash.code, cash.name, amt);
      pushCredit(row.posAccountCode, posName, amt);
      break;
    }

    case 'Pengeluaran': {
      const cash = cashCoa || resolveCashAccountCoA('Kas di Bank', chartOfAccounts)!;
      const amt = amountOut > 0 ? amountOut : amountIn;
      pushDebit(row.posAccountCode, posName, amt);
      pushCredit(cash.code, cash.name, amt);
      break;
    }

    case 'Penjualan Kredit': {
      const amt = amountIn > 0 ? amountIn : amountOut;
      const arCode = '1-1003';
      const arName = findAccountName(chartOfAccounts, arCode, 'Piutang Usaha Pelanggan');
      pushDebit(arCode, arName, amt);
      if (discount > 0) {
        const discCode = '4-1003';
        pushDebit(discCode, findAccountName(chartOfAccounts, discCode, 'Diskon & Potongan Penjualan'), discount);
      }
      pushCredit(row.posAccountCode, posName, amt + discount);
      break;
    }

    case 'Pembelian Kredit': {
      const grossAmt = amountIn > 0 ? amountIn : amountOut;
      const capitalizedAmount = grossAmt + feeOrFreight;
      const netPayable = Math.max(0, capitalizedAmount - discount);
      if (row.posAccountCode === '2-2002' || row.posAccountCode === '2-1001') {
        const targetAssetCode = '1-1004';
        pushDebit(
          targetAssetCode,
          findAccountName(chartOfAccounts, targetAssetCode, 'Persediaan Sepatu & Aksesori (FIFO)'),
          capitalizedAmount
        );
        if (discount > 0) {
          pushCredit('5-1002', findAccountName(chartOfAccounts, '5-1002', 'Diskon Pembelian (Kontra HPP)'), discount);
        }
        pushCredit(row.posAccountCode, posName, netPayable);
      } else {
        pushDebit(row.posAccountCode, posName, capitalizedAmount);
        if (discount > 0) {
          pushCredit('5-1002', findAccountName(chartOfAccounts, '5-1002', 'Diskon Pembelian (Kontra HPP)'), discount);
        }
        const apCode = '2-1001';
        pushCredit(apCode, findAccountName(chartOfAccounts, apCode, 'Utang Usaha Pemasok'), netPayable);
      }
      break;
    }

    case 'Pelunasan Piutang': {
      const cash = cashCoa || resolveCashAccountCoA('Kas di Bank', chartOfAccounts)!;
      const cashReceived = amountIn > 0 ? amountIn : amountOut;
      const arSettled = Math.max(0, cashReceived + discount - feeOrFreight);
      pushDebit(cash.code, cash.name, cashReceived);
      if (discount > 0) {
        pushDebit('4-1003', findAccountName(chartOfAccounts, '4-1003', 'Diskon & Potongan Penjualan'), discount);
      }
      pushCredit('1-1003', findAccountName(chartOfAccounts, '1-1003', 'Piutang Usaha Pelanggan'), arSettled);
      if (feeOrFreight > 0) {
        pushCredit('4-2003', findAccountName(chartOfAccounts, '4-2003', 'Pendapatan Denda Keterlambatan'), feeOrFreight);
      }
      break;
    }

    case 'Pembayaran Utang': {
      const cash = cashCoa || resolveCashAccountCoA('Kas di Bank', chartOfAccounts)!;
      const cashPaid = amountOut > 0 ? amountOut : amountIn;
      const apCode = row.posAccountCode === '2-2002' ? '2-2002' : '2-1001';
      const apName = findAccountName(chartOfAccounts, apCode, 'Utang Usaha Pemasok');
      const apSettled = Math.max(0, cashPaid + discount - feeOrFreight);
      pushDebit(apCode, apName, apSettled);
      if (feeOrFreight > 0) {
        pushDebit('6-1007', findAccountName(chartOfAccounts, '6-1007', 'Beban Denda Keterlambatan'), feeOrFreight);
      }
      if (discount > 0) {
        pushCredit('5-1002', findAccountName(chartOfAccounts, '5-1002', 'Diskon Pembelian (Kontra HPP)'), discount);
      }
      pushCredit(cash.code, cash.name, cashPaid);
      break;
    }

    case 'Mutasi Kas/Bank': {
      const sourceCash = cashCoa || resolveCashAccountCoA('Kas di Bank', chartOfAccounts)!;
      const targetKey = row.targetCashAccount || inferTargetCashFromPos(row.posAccountCode, row.paymentAccount);
      const targetCash =
        resolveCashAccountCoA(targetKey, chartOfAccounts) || resolveCashAccountCoA('Kas Kecil', chartOfAccounts)!;
      const amt = amountOut > 0 ? amountOut : amountIn;
      pushDebit(targetCash.code, targetCash.name, amt);
      pushCredit(sourceCash.code, sourceCash.name, amt);
      break;
    }

    case 'Penyesuaian/Non-Kas': {
      const amt = amountOut > 0 ? amountOut : amountIn;
      const contra = NON_CASH_CONTRA_MAP[row.posAccountCode];
      if (contra) {
        const isContraAssetAccount = ['1-1008', '1-2003', '1-2005', '1-2007', '1-2202', '1-2302'].includes(
          row.posAccountCode
        );
        if (isContraAssetAccount) {
          pushDebit(
            contra.contraCode,
            findAccountName(chartOfAccounts, contra.contraCode, contra.contraFallbackName),
            amt
          );
          pushCredit(row.posAccountCode, posName, amt);
        } else {
          pushDebit(row.posAccountCode, posName, amt);
          pushCredit(
            contra.contraCode,
            findAccountName(chartOfAccounts, contra.contraCode, contra.contraFallbackName),
            amt
          );
        }
      } else if (row.posAccountCode === '5-1002' || row.posAccountCode === '4-1003') {
        const fallbackOffset = row.posAccountCode === '5-1002' ? '2-1001' : '1-1003';
        pushDebit(fallbackOffset, findAccountName(chartOfAccounts, fallbackOffset, 'Penyesuaian Saldo'), amt);
        pushCredit(row.posAccountCode, posName, amt);
      } else {
        pushDebit(row.posAccountCode, posName, amt);
        pushCredit('3-1002', findAccountName(chartOfAccounts, '3-1002', 'Saldo Laba Ditahan'), amt);
      }
      break;
    }
  }

  const totalDebit = lines.reduce((s, l) => s + l.debit, 0);
  const totalCredit = lines.reduce((s, l) => s + l.credit, 0);
  const isBalanced = totalDebit > 0 && Math.abs(totalDebit - totalCredit) < 1;

  return {
    sourceId: row.id,
    refNo: row.refNo,
    date: row.date,
    activityType: row.activityType,
    memo: row.description,
    partyName: row.partyName,
    lines,
    totalDebit,
    totalCredit,
    isBalanced,
  };
}

export function computeSingleEntryAutoPosted(
  rawRows: SingleEntryTransaction[],
  chartOfAccounts: Account[]
): SingleEntryAutoPostedResult {
  const sortedRows = [...rawRows].sort((a, b) => {
    const cmpDate = a.date.localeCompare(b.date);
    if (cmpDate !== 0) return cmpDate;
    return a.refNo.localeCompare(b.refNo);
  });

  let runningCashBalance = 0;
  const rowsWithRunningCash: SingleEntryAutoPostedResult['rowsWithRunningCash'] = [];
  const journals: SingleEntryConvertedJournal[] = [];

  for (const row of sortedRows) {
    const journalPreview = convertSingleEntryRowToDoubleEntry(row, chartOfAccounts);
    journals.push(journalPreview);

    let cashDelta = 0;
    for (const line of journalPreview.lines) {
      if (line.accountCode === '1-1001' || line.accountCode === '1-1002' || line.accountCode === '1-1007') {
        cashDelta += line.debit - line.credit;
      }
    }
    runningCashBalance += cashDelta;
    rowsWithRunningCash.push({
      ...row,
      runningCashBalance,
      journalPreview,
    });
  }

  const totalJournalDebit = journals.reduce((s, j) => s + j.totalDebit, 0);
  const totalJournalCredit = journals.reduce((s, j) => s + j.totalCredit, 0);
  const isJournalBalanced = Math.abs(totalJournalDebit - totalJournalCredit) < 1;

  // Build Trial Balance & General Ledger directly from Double-Entry Journals
  const accountLookup = new Map<string, Account>(chartOfAccounts.map((a) => [a.code, a]));
  const mutationMap = new Map<string, { debit: number; credit: number }>();
  const ledgerRowsMap = new Map<string, LedgerEntry[]>();

  for (const j of journals) {
    for (const l of j.lines) {
      const prev = mutationMap.get(l.accountCode) || { debit: 0, credit: 0 };
      prev.debit += l.debit;
      prev.credit += l.credit;
      mutationMap.set(l.accountCode, prev);

      if (!ledgerRowsMap.has(l.accountCode)) {
        ledgerRowsMap.set(l.accountCode, []);
      }
      ledgerRowsMap.get(l.accountCode)!.push({
        date: j.date,
        refNo: j.refNo,
        memo: `${j.memo}${j.partyName ? ` · ${j.partyName}` : ''}`,
        debit: l.debit,
        credit: l.credit,
        runningBalance: 0,
      });
    }
  }

  const allCodes = Array.from(new Set([...chartOfAccounts.map((a) => a.code), ...Array.from(mutationMap.keys())])).sort();
  const trialBalance: SingleEntryTrialBalanceRow[] = [];
  const ledgerByAccount: SingleEntryAutoPostedResult['ledgerByAccount'] = {};

  for (const code of allCodes) {
    const mut = mutationMap.get(code) || { debit: 0, credit: 0 };
    const acc = accountLookup.get(code);
    const name = acc?.name || code;
    const type: AccountType = acc?.type || 'EXPENSE';
    const normal = acc?.normal || 'DEBIT';
    const netBalance = normal === 'DEBIT' ? mut.debit - mut.credit : mut.credit - mut.debit;

    let endingDebit = 0;
    let endingCredit = 0;
    if (normal === 'DEBIT') {
      if (netBalance >= 0) endingDebit = netBalance;
      else endingCredit = Math.abs(netBalance);
    } else {
      if (netBalance >= 0) endingCredit = netBalance;
      else endingDebit = Math.abs(netBalance);
    }

    if (mut.debit > 0 || mut.credit > 0) {
      trialBalance.push({
        code,
        name,
        type,
        normal,
        singleEntryGroup: acc ? inferSimplifiedGroup(acc) : 'Beban Operasional',
        debitMutation: mut.debit,
        creditMutation: mut.credit,
        endingDebit,
        endingCredit,
        netBalance,
      });
    }

    const rawLedger = ledgerRowsMap.get(code) || [];
    let rb = 0;
    const computedLedger = rawLedger.map((item) => {
      rb += normal === 'DEBIT' ? item.debit - item.credit : item.credit - item.debit;
      return { ...item, runningBalance: rb };
    });
    ledgerByAccount[code] = {
      code,
      name,
      type,
      normal,
      rows: computedLedger,
      totalDebit: mut.debit,
      totalCredit: mut.credit,
      endingBalance: netBalance,
    };
  }

  // Cash summaries per account (Kas di Bank, Kas di Tangan, Kas Kecil)
  const cashKeys: Exclude<SingleEntryPaymentAccount, 'Non-Kas/Kredit'>[] = [
    'Kas di Bank',
    'Kas di Tangan',
    'Kas Kecil',
  ];
  const cashSummaries: SingleEntryCashAccountSummary[] = cashKeys.map((key) => {
    const mapping = PAYMENT_ACCOUNT_TO_COA[key];
    const mut = mutationMap.get(mapping.code) || { debit: 0, credit: 0 };
    return {
      paymentAccount: key,
      accountCode: mapping.code,
      accountName: findAccountName(chartOfAccounts, mapping.code, mapping.fallbackName),
      totalIn: mut.debit,
      totalOut: mut.credit,
      endingBalance: mut.debit - mut.credit,
    };
  });
  const totalCashBalance = cashSummaries.reduce((s, c) => s + c.endingBalance, 0);

  // Party Cards: Kartu Piutang (AR) & Kartu Utang (AP)
  const arPartyMap = new Map<string, SingleEntryPartyLedgerCard>();
  const apPartyMap = new Map<string, SingleEntryPartyLedgerCard>();

  for (const row of rowsWithRunningCash) {
    const party = row.partyName.trim() || 'Umum / Tanpa Nama';
    const amountIn = Math.max(0, Math.round(Number(row.amountIn) || 0));
    const amountOut = Math.max(0, Math.round(Number(row.amountOut) || 0));
    const discount = Math.max(0, Math.round(Number(row.discountAmount) || 0));
    const fee = Math.max(0, Math.round(Number(row.feeOrFreightAmount) || 0));

    if (row.activityType === 'Penjualan Kredit' || row.activityType === 'Pelunasan Piutang') {
      if (!arPartyMap.has(party)) {
        arPartyMap.set(party, {
          partyName: party,
          totalCharged: 0,
          totalSettled: 0,
          totalDiscount: 0,
          totalFee: 0,
          endingBalance: 0,
          transactions: [],
        });
      }
      const card = arPartyMap.get(party)!;
      if (row.activityType === 'Penjualan Kredit') {
        card.totalCharged += amountIn;
        card.totalDiscount += discount;
        card.endingBalance += amountIn;
        card.transactions.push({
          refNo: row.refNo,
          date: row.date,
          activityType: row.activityType,
          description: row.description,
          charged: amountIn,
          settled: 0,
          discount,
          fee: 0,
          runningBalance: card.endingBalance,
        });
      } else {
        const arReduction = Math.max(0, amountIn + discount - fee);
        card.totalSettled += arReduction;
        card.totalDiscount += discount;
        card.totalFee += fee;
        card.endingBalance -= arReduction;
        card.transactions.push({
          refNo: row.refNo,
          date: row.date,
          activityType: row.activityType,
          description: row.description,
          charged: 0,
          settled: arReduction,
          discount,
          fee,
          runningBalance: card.endingBalance,
        });
      }
    }

    if (row.activityType === 'Pembelian Kredit' || row.activityType === 'Pembayaran Utang') {
      if (!apPartyMap.has(party)) {
        apPartyMap.set(party, {
          partyName: party,
          totalCharged: 0,
          totalSettled: 0,
          totalDiscount: 0,
          totalFee: 0,
          endingBalance: 0,
          transactions: [],
        });
      }
      const card = apPartyMap.get(party)!;
      if (row.activityType === 'Pembelian Kredit') {
        const netPayable = Math.max(0, amountIn + fee - discount);
        card.totalCharged += netPayable;
        card.totalDiscount += discount;
        card.totalFee += fee;
        card.endingBalance += netPayable;
        card.transactions.push({
          refNo: row.refNo,
          date: row.date,
          activityType: row.activityType,
          description: row.description,
          charged: netPayable,
          settled: 0,
          discount,
          fee,
          runningBalance: card.endingBalance,
        });
      } else {
        const apReduction = Math.max(0, amountOut + discount - fee);
        card.totalSettled += apReduction;
        card.totalDiscount += discount;
        card.totalFee += fee;
        card.endingBalance -= apReduction;
        card.transactions.push({
          refNo: row.refNo,
          date: row.date,
          activityType: row.activityType,
          description: row.description,
          charged: 0,
          settled: apReduction,
          discount,
          fee,
          runningBalance: card.endingBalance,
        });
      }
    }
  }

  const arCards = Array.from(arPartyMap.values());
  const apCards = Array.from(apPartyMap.values());
  const totalReceivables = arCards.reduce((s, c) => s + c.endingBalance, 0);
  const totalPayables = apCards.reduce((s, c) => s + c.endingBalance, 0);

  // Income Statement (from Double-Entry Trial Balance)
  const incomeItems: SingleEntryAutoPostedResult['incomeStatement']['items'] = [];
  let totalRevenue = 0;
  let totalCogs = 0;
  let totalExpenses = 0;

  for (const tb of trialBalance) {
    if (tb.type === 'REVENUE') {
      // normal CREDIT -> credit - debit
      const signedRevenue = tb.creditMutation - tb.debitMutation;
      incomeItems.push({ code: tb.code, name: tb.name, amount: signedRevenue, section: 'REVENUE' });
      totalRevenue += signedRevenue;
    } else if (tb.type === 'COGS') {
      const signedCogs = tb.debitMutation - tb.creditMutation;
      incomeItems.push({ code: tb.code, name: tb.name, amount: signedCogs, section: 'COGS' });
      totalCogs += signedCogs;
    } else if (tb.type === 'EXPENSE') {
      const signedExp = tb.debitMutation - tb.creditMutation;
      incomeItems.push({ code: tb.code, name: tb.name, amount: signedExp, section: 'EXPENSE' });
      totalExpenses += signedExp;
    }
  }

  const grossProfit = totalRevenue - totalCogs;
  const netIncome = grossProfit - totalExpenses;

  // Statement of Changes in Equity
  let paidInCapital = 0;
  let retainedBase = 0;
  let drawingsAndDividends = 0;

  for (const tb of trialBalance) {
    if (tb.type === 'EQUITY') {
      if (tb.code === '3-1003' || tb.code === '3-1005') {
        drawingsAndDividends += tb.debitMutation - tb.creditMutation;
      } else if (tb.code === '3-1002') {
        retainedBase += tb.creditMutation - tb.debitMutation;
      } else {
        paidInCapital += tb.creditMutation - tb.debitMutation;
      }
    }
  }
  const endingEquity = paidInCapital + retainedBase + netIncome - drawingsAndDividends;

  // Balance Sheet (from Double-Entry Trial Balance)
  const currentAssets: { code: string; name: string; amount: number }[] = [];
  const nonCurrentAssets: { code: string; name: string; amount: number }[] = [];
  const currentLiabilities: { code: string; name: string; amount: number }[] = [];
  const longTermLiabilities: { code: string; name: string; amount: number }[] = [];

  for (const tb of trialBalance) {
    if (tb.type === 'ASSET') {
      const signedAsset = tb.debitMutation - tb.creditMutation;
      if (Math.abs(signedAsset) < 1 && !['1-1001', '1-1002', '1-1007', '1-1003', '1-1004'].includes(tb.code)) {
        continue;
      }
      if (tb.code.startsWith('1-2')) {
        nonCurrentAssets.push({ code: tb.code, name: tb.name, amount: signedAsset });
      } else {
        currentAssets.push({ code: tb.code, name: tb.name, amount: signedAsset });
      }
    } else if (tb.type === 'LIABILITY') {
      const signedLiab = tb.creditMutation - tb.debitMutation;
      if (tb.code.startsWith('2-2')) {
        longTermLiabilities.push({ code: tb.code, name: tb.name, amount: signedLiab });
      } else {
        currentLiabilities.push({ code: tb.code, name: tb.name, amount: signedLiab });
      }
    }
  }

  const totalAssets =
    currentAssets.reduce((s, a) => s + a.amount, 0) +
    nonCurrentAssets.reduce((s, a) => s + a.amount, 0);
  const totalLiabilities =
    currentLiabilities.reduce((s, l) => s + l.amount, 0) +
    longTermLiabilities.reduce((s, l) => s + l.amount, 0);

  const equityItems: { name: string; amount: number }[] = [];
  if (paidInCapital !== 0) {
    equityItems.push({ name: 'Modal Disetor Pemilik', amount: paidInCapital });
  }
  if (retainedBase !== 0) {
    equityItems.push({ name: 'Saldo Laba Ditahan Awal', amount: retainedBase });
  }
  equityItems.push({ name: 'Laba (Rugi) Periode Berjalan', amount: netIncome });
  if (drawingsAndDividends !== 0) {
    equityItems.push({ name: 'Prive / Dividen Pemilik', amount: -drawingsAndDividends });
  }

  const totalEquity = endingEquity;
  const totalLiabilitiesAndEquity = totalLiabilities + totalEquity;
  const difference = totalAssets - totalLiabilitiesAndEquity;
  const isBalanced = Math.abs(difference) < 1;

  return {
    rowsWithRunningCash,
    journals,
    totalJournalDebit,
    totalJournalCredit,
    isJournalBalanced,
    trialBalance,
    ledgerByAccount,
    cashSummaries,
    totalCashBalance,
    arCards,
    apCards,
    totalReceivables,
    totalPayables,
    incomeStatement: {
      items: incomeItems,
      totalRevenue,
      totalCogs,
      grossProfit,
      totalExpenses,
      netIncome,
    },
    equityStatement: {
      paidInCapital: paidInCapital + retainedBase,
      netIncome,
      drawingsAndDividends,
      endingEquity,
    },
    balanceSheet: {
      currentAssets,
      nonCurrentAssets,
      totalAssets,
      currentLiabilities,
      longTermLiabilities,
      totalLiabilities,
      equityItems,
      totalEquity,
      totalLiabilitiesAndEquity,
      difference,
      isBalanced,
    },
  };
}

export function getSimulation15Transactions(): SingleEntryTransaction[] {
  return [
    {
      id: 'SIM-SE-001',
      refNo: 'SE-001',
      date: '2026-10-01',
      activityType: 'Pemasukan',
      posAccountCode: '3-1001',
      posAccountLabel: 'Modal Disetor Pemilik',
      paymentAccount: 'Kas di Bank',
      description: 'Setoran modal awal pemilik ke rekening operasional STEPLAB',
      partyName: 'Hafizh Fadhlurrohman (Pemilik)',
      amountIn: 120000000,
      amountOut: 0,
      discountAmount: 0,
      feeOrFreightAmount: 0,
    },
    {
      id: 'SIM-SE-002',
      refNo: 'SE-002',
      date: '2026-10-02',
      activityType: 'Mutasi Kas/Bank',
      posAccountCode: '1-1007',
      posAccountLabel: 'Pembentukan / Isi Kas Kecil',
      paymentAccount: 'Kas di Bank',
      targetCashAccount: 'Kas Kecil',
      description: 'Pembentukan dana tetap kas kecil (Petty Cash) operasional workshop',
      partyName: 'Internal STEPLAB (Kasir)',
      amountIn: 0,
      amountOut: 3000000,
      discountAmount: 0,
      feeOrFreightAmount: 0,
    },
    {
      id: 'SIM-SE-003',
      refNo: 'SE-003',
      date: '2026-10-03',
      activityType: 'Pengeluaran',
      posAccountCode: '1-2004',
      posAccountLabel: 'Aset Tetap — Peralatan & Mesin',
      paymentAccount: 'Kas di Bank',
      description: 'Pengadaan mesin pengering sepatu, UV cabinet & mesin jahit sol',
      partyName: 'PT Mesin Workshop Nusantara',
      amountIn: 0,
      amountOut: 24000000,
      discountAmount: 0,
      feeOrFreightAmount: 0,
    },
    {
      id: 'SIM-SE-004',
      refNo: 'SE-004',
      date: '2026-10-04',
      activityType: 'Pengeluaran',
      posAccountCode: '1-1005',
      posAccountLabel: 'Asuransi Dibayar Di Muka (3 Thn)',
      paymentAccount: 'Kas di Bank',
      description: 'Pembayaran polis asuransi toko & mesin untuk masa 3 tahun (36 bulan)',
      partyName: 'Asuransi Garda Niaga',
      amountIn: 0,
      amountOut: 7200000,
      discountAmount: 0,
      feeOrFreightAmount: 0,
    },
    {
      id: 'SIM-SE-005',
      refNo: 'SE-005',
      date: '2026-10-05',
      activityType: 'Pengeluaran',
      posAccountCode: '1-1004',
      posAccountLabel: 'Persediaan Barang Dagang (FIFO)',
      paymentAccount: 'Kas di Bank',
      description: 'Pembelian tunai stok awal sneakers & aksesoris dari distributor',
      partyName: 'CV Distributor Alas Kaki',
      amountIn: 0,
      amountOut: 12000000,
      discountAmount: 0,
      feeOrFreightAmount: 0,
    },
    {
      id: 'SIM-SE-006',
      refNo: 'SE-006',
      date: '2026-10-07',
      activityType: 'Pembelian Kredit',
      posAccountCode: '1-1004',
      posAccountLabel: 'Persediaan Barang Dagang (FIFO)',
      paymentAccount: 'Non-Kas/Kredit',
      description: 'Pembelian kredit stok sepatu (Pokok Rp 15jt + Ongkir Rp 600rb − Diskon Faktur Rp 600rb)',
      partyName: 'PT Footgear Mandiri',
      amountIn: 15000000,
      amountOut: 0,
      discountAmount: 600000,
      feeOrFreightAmount: 600000,
    },
    {
      id: 'SIM-SE-007',
      refNo: 'SE-007',
      date: '2026-10-10',
      activityType: 'Pemasukan',
      posAccountCode: '4-1001',
      posAccountLabel: 'Penjualan Barang Dagang',
      paymentAccount: 'Kas di Tangan',
      description: 'Penjualan tunai sneakers & perlengkapan perawatan di kasir POS',
      partyName: 'Pelanggan Walk-In POS',
      amountIn: 9000000,
      amountOut: 0,
      discountAmount: 0,
      feeOrFreightAmount: 0,
    },
    {
      id: 'SIM-SE-008',
      refNo: 'SE-008',
      date: '2026-10-12',
      activityType: 'Penjualan Kredit',
      posAccountCode: '4-1002',
      posAccountLabel: 'Pendapatan Jasa Cuci & Care',
      paymentAccount: 'Non-Kas/Kredit',
      description: 'Tagihan kredit kontrak perawatan & deep clean sepatu korporat (termin 2/10, n/30)',
      partyName: 'Komunitas Lari Jakarta',
      amountIn: 10000000,
      amountOut: 0,
      discountAmount: 0,
      feeOrFreightAmount: 0,
    },
    {
      id: 'SIM-SE-009',
      refNo: 'SE-009',
      date: '2026-10-20',
      activityType: 'Pelunasan Piutang',
      posAccountCode: '1-1003',
      posAccountLabel: 'Pelunasan Piutang Usaha',
      paymentAccount: 'Kas di Bank',
      description: 'Pelunasan piutang Komunitas Lari (Potongan cepat Rp 100rb & Denda telat Rp 150rb)',
      partyName: 'Komunitas Lari Jakarta',
      amountIn: 10050000,
      amountOut: 0,
      discountAmount: 100000,
      feeOrFreightAmount: 150000,
    },
    {
      id: 'SIM-SE-010',
      refNo: 'SE-010',
      date: '2026-10-25',
      activityType: 'Pengeluaran',
      posAccountCode: '6-1001',
      posAccountLabel: 'Beban Gaji & Upah Langsung',
      paymentAccount: 'Kas di Bank',
      description: 'Pembayaran gaji teknisi cuci sepatu dan kasir bulan Oktober',
      partyName: 'Raka Pratama & Tim Workshop',
      amountIn: 0,
      amountOut: 4500000,
      discountAmount: 0,
      feeOrFreightAmount: 0,
    },
    {
      id: 'SIM-SE-011',
      refNo: 'SE-011',
      date: '2026-10-26',
      activityType: 'Pengeluaran',
      posAccountCode: '6-1004',
      posAccountLabel: 'Beban Operasional Toko & Cuci',
      paymentAccount: 'Kas Kecil',
      description: 'Pembelian sabun cleaner, lem sol darurat, & ongkos kurir dari Kas Kecil',
      partyName: 'Toko Kimia & Kurir Lokal',
      amountIn: 0,
      amountOut: 1150000,
      discountAmount: 0,
      feeOrFreightAmount: 0,
    },
    {
      id: 'SIM-SE-012',
      refNo: 'SE-012',
      date: '2026-10-28',
      activityType: 'Mutasi Kas/Bank',
      posAccountCode: '1-1007',
      posAccountLabel: 'Pembentukan / Isi Kas Kecil',
      paymentAccount: 'Kas di Bank',
      targetCashAccount: 'Kas Kecil',
      description: 'Pengisian kembali (replenishment) dana Kas Kecil sesuai bukti pengeluaran',
      partyName: 'Internal STEPLAB (Kasir)',
      amountIn: 0,
      amountOut: 1150000,
      discountAmount: 0,
      feeOrFreightAmount: 0,
    },
    {
      id: 'SIM-SE-013',
      refNo: 'SE-013',
      date: '2026-10-31',
      activityType: 'Penyesuaian/Non-Kas',
      posAccountCode: '6-1005',
      posAccountLabel: 'Penyusutan Aset Tetap (Non-Kas)',
      paymentAccount: 'Non-Kas/Kredit',
      description: 'Penyesuaian penyusutan bulanan peralatan & mesin workshop (5 tahun garis lurus)',
      partyName: 'Penyesuaian Akhir Periode',
      amountIn: 0,
      amountOut: 400000,
      discountAmount: 0,
      feeOrFreightAmount: 0,
    },
    {
      id: 'SIM-SE-014',
      refNo: 'SE-014',
      date: '2026-10-31',
      activityType: 'Penyesuaian/Non-Kas',
      posAccountCode: '6-1006',
      posAccountLabel: 'Amortisasi Asuransi (Non-Kas)',
      paymentAccount: 'Non-Kas/Kredit',
      description: 'Amortisasi beban asuransi bulan ke-1 dari polis 3 tahun (Rp 7.200.000 / 36 bln)',
      partyName: 'Penyesuaian Akhir Periode',
      amountIn: 0,
      amountOut: 200000,
      discountAmount: 0,
      feeOrFreightAmount: 0,
    },
    {
      id: 'SIM-SE-015',
      refNo: 'SE-015',
      date: '2026-10-31',
      activityType: 'Penyesuaian/Non-Kas',
      posAccountCode: '5-1001',
      posAccountLabel: 'Harga Pokok Penjualan (HPP)',
      paymentAccount: 'Non-Kas/Kredit',
      description: 'Pengakuan HPP & pengurangan persediaan barang dagang yang terjual bulan ini',
      partyName: 'Penyesuaian Akhir Periode',
      amountIn: 0,
      amountOut: 11400000,
      discountAmount: 0,
      feeOrFreightAmount: 0,
    },
  ];
}

export function getSingleEntryFormulaDocs(): SingleEntryFormulaDocItem[] {
  return [
    {
      id: 'f-running-cash',
      sheet: 'Buku_Transaksi_Harian',
      title: 'Saldo Kas/Bank Berjalan (Kolom M)',
      purpose: 'Menghitung saldo kas gabungan (Bank + Kas Tangan + Kas Kecil) otomatis; Mutasi Kas antar akun menjaga total tetap stabil.',
      formula:
        '=IF(OR(F3="Non-Kas/Kredit",C3="Mutasi Kas/Bank"), M2, M2 + I3 - J3)',
    },
    {
      id: 'f-auto-journal-debit',
      sheet: 'Jurnal_Double_Entry_Otomatis',
      title: 'Auto-Mapping Akun DEBIT per Baris Single-Entry',
      purpose: 'Menerjemahkan 1 baris Single-Entry menjadi sisi Debit Jurnal Umum sesuai Kode CoA pada Bagan_Akun_CoA.',
      formula:
        '=IF(C3="Pemasukan", INDEX(Bagan_Akun_CoA!$A:$A, MATCH(F3, Bagan_Akun_CoA!$H:$H, 0)), IF(OR(C3="Penjualan Kredit"), "1-1003", IF(C3="Pelunasan Piutang", INDEX(Bagan_Akun_CoA!$A:$A, MATCH(F3, Bagan_Akun_CoA!$H:$H, 0)), IF(C3="Pembayaran Utang", "2-1001", D3))))',
    },
    {
      id: 'f-auto-journal-credit',
      sheet: 'Jurnal_Double_Entry_Otomatis',
      title: 'Auto-Mapping Akun KREDIT per Baris Single-Entry',
      purpose: 'Menentukan akun lawan sisi Kredit secara otomatis tanpa pengguna perlu mengisi kolom Debit/Kredit manual.',
      formula:
        '=IF(C3="Pengeluaran", INDEX(Bagan_Akun_CoA!$A:$A, MATCH(F3, Bagan_Akun_CoA!$H:$H, 0)), IF(C3="Pembelian Kredit", "2-1001", IF(C3="Pelunasan Piutang", "1-1003", IF(C3="Penyesuaian/Non-Kas", INDEX(Bagan_Akun_CoA!$I:$I, MATCH(D3, Bagan_Akun_CoA!$A:$A, 0)), D3))))',
    },
    {
      id: 'f-trial-balance',
      sheet: 'Neraca_Saldo_CoA',
      title: 'Agregasi Neraca Saldo (SUMIFS dari Jurnal Double-Entry)',
      purpose: 'Menarik total mutasi Debit & Kredit setiap kode akun Bagan Akun langsung dari sheet Jurnal_Double_Entry_Otomatis.',
      formula:
        'Debit: =SUMIFS(Jurnal_Double_Entry_Otomatis!$E$4:$E$200, Jurnal_Double_Entry_Otomatis!$C$4:$C$200, A5) | Kredit: =SUMIFS(Jurnal_Double_Entry_Otomatis!$F$4:$F$200, Jurnal_Double_Entry_Otomatis!$C$4:$C$200, A5)',
    },
    {
      id: 'f-cash-summary',
      sheet: 'Kartu_Piutang_Utang_Kas',
      title: 'Rekap Mutasi Kas per Akun (Bank, Kas Tangan, Kas Kecil)',
      purpose: 'Menghitung saldo akhir masing-masing kantong kas secara akurat dari Jurnal Double-Entry.',
      formula:
        'Masuk: =SUMIFS(Jurnal_Double_Entry_Otomatis!$E$4:$E$200, Jurnal_Double_Entry_Otomatis!$C$4:$C$200, A6) | Keluar: =SUMIFS(Jurnal_Double_Entry_Otomatis!$F$4:$F$200, Jurnal_Double_Entry_Otomatis!$C$4:$C$200, A6)',
    },
    {
      id: 'f-ar-ap-filter',
      sheet: 'Kartu_Piutang_Utang_Kas',
      title: 'Kartu Piutang & Utang Dinamis per Pihak (SUMIFS + FILTER)',
      purpose: 'Menghitung sisa tagihan pelanggan/vendor dan menampilkan rincian historinya secara otomatis.',
      formula:
        'Saldo: =SUMIFS(Buku_Transaksi_Harian!$I$3:$I$200, Buku_Transaksi_Harian!$H$3:$H$200, A14, Buku_Transaksi_Harian!$C$3:$C$200, "Penjualan Kredit") - SUMIFS(Buku_Transaksi_Harian!$I$3:$I$200, Buku_Transaksi_Harian!$H$3:$H$200, A14, Buku_Transaksi_Harian!$C$3:$C$200, "Pelunasan Piutang") | Detail: =FILTER(Buku_Transaksi_Harian!A3:L200, Buku_Transaksi_Harian!H3:H200=A14, "Tidak ada transaksi")',
    },
    {
      id: 'f-balance-check',
      sheet: 'Laporan_Keuangan',
      title: 'Validasi Keseimbangan Neraca (Balance Check)',
      purpose: 'Memastikan Total Aset sama persis dengan Total Liabilitas + Ekuitas berdasarkan hasil Double-Entry.',
      formula:
        '=IF(ABS(C32-C48)<1, "SEIMBANG (BALANCE) · Selisih Rp 0", "SELISIH: " & TEXT(C32-C48, "#,##0"))',
    },
  ];
}
