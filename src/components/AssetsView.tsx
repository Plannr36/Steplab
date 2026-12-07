import React, { useState, useMemo } from 'react';
import {
  Building2,
  Plus,
  Calculator,
  Wrench,
  LogOut,
  ShieldCheck,
  Receipt,
  CheckCircle2,
  AlertTriangle,
  Ban,
  CreditCard,
} from 'lucide-react';
import {
  ERPData,
  AssetCategory,
  FixedAssetRecord,
  DepreciationMethod,
  JournalEntry,
} from '../types/erp';
import { erpService, formatDate } from '../services/erpStore';
import { useApp } from '../context/AppContext';
import { AssetProcurementModal } from './AssetProcurementModal';

interface AssetsViewProps {
  data: ERPData;
  onRefreshData: () => void;
}

type CategoryFilter = 'ALL' | AssetCategory | 'INSURANCE_EXPENSES';
type AssetActionTab = 'DEPRECIATION' | 'IMPROVEMENT' | 'PAYABLE' | 'DISPOSAL';
type SpecialExpenseType =
  | 'NOTARY_CAPITALIZED'
  | 'PERMIT_CAPITALIZED'
  | 'PERMIT_OPERATIONAL'
  | 'INSURANCE_3_YEARS'
  | 'SHIPPING_CAPITALIZED'
  | 'PENALTY_TO_BUYER'
  | 'PENALTY_FROM_SELLER'
  | 'LAND_PREP_CAPITALIZED';

export const AssetsView: React.FC<AssetsViewProps> = ({ data, onRefreshData }) => {
  const { t, formatCurrency, language } = useApp();

  const assets = useMemo(() => data.fixedAssets || [], [data.fixedAssets]);
  const policies = useMemo(() => data.prepaidInsurances || [], [data.prepaidInsurances]);

  const [activeFilter, setActiveFilter] = useState<CategoryFilter>('ALL');
  const [selectedAssetId, setSelectedAssetId] = useState<string>(
    () => assets[0]?.id || ''
  );
  const [actionTab, setActionTab] = useState<AssetActionTab>('DEPRECIATION');
  const [isProcureOpen, setIsProcureOpen] = useState(false);

  // Action feedback
  const [feedback, setFeedback] = useState<{
    message: string;
    journal?: JournalEntry;
    detail?: string;
  } | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Depreciation / Depletion / Amortization inputs
  const todayStr = new Date().toISOString().split('T')[0];
  const [depDate, setDepDate] = useState(todayStr);
  const [depMonths, setDepMonths] = useState<number>(12);
  const [depHoursUsed, setDepHoursUsed] = useState<number>(1200);
  const [depUnitsExtracted, setDepUnitsExtracted] = useState<number>(10000);
  const [depUnitsSold, setDepUnitsSold] = useState<number>(8000);

  // Improvement inputs
  const [impDate, setImpDate] = useState(todayStr);
  const [impCost, setImpCost] = useState<number>(25000000);
  const [impAddedYears, setImpAddedYears] = useState<number>(2);
  const [impAddedUnits, setImpAddedUnits] = useState<number>(2000);
  const [impPaymentSource, setImpPaymentSource] = useState<'CASH' | 'BANK' | 'CREDIT'>('BANK');
  const [impDesc, setImpDesc] = useState<string>('Overhaul / Peningkatan Kapasitas Aset');

  // Payable settlement inputs
  const [payDate, setPayDate] = useState(todayStr);
  const [payPrincipal, setPayPrincipal] = useState<number>(50000000);
  const [payPenalty, setPayPenalty] = useState<number>(2500000);
  const [paySource, setPaySource] = useState<'CASH' | 'BANK'>('BANK');

  // Disposal inputs
  const [dispDate, setDispDate] = useState(todayStr);
  const [dispType, setDispType] = useState<'SALE' | 'RETIREMENT'>('SALE');
  const [dispProceeds, setDispProceeds] = useState<number>(30000000);
  const [dispTarget, setDispTarget] = useState<'CASH' | 'BANK' | 'RECEIVABLE'>('BANK');
  const [dispBuyerPenalty, setDispBuyerPenalty] = useState<number>(0);

  // Insurance 3-yr & 7-Expense tab states
  const [newPolName, setNewPolName] = useState('Asuransi Aset Operasional 3 Tahun');
  const [newPolAssetId, setNewPolAssetId] = useState<string>('');
  const [newPolPremium, setNewPolPremium] = useState<number>(36000000);
  const [newPolSource, setNewPolSource] = useState<'CASH' | 'BANK'>('BANK');
  const [amortMonths, setAmortMonths] = useState<Record<string, number>>({});

  const [specExpType, setSpecExpType] = useState<SpecialExpenseType>('NOTARY_CAPITALIZED');
  const [specExpAssetId, setSpecExpAssetId] = useState<string>(() => assets[0]?.id || '');
  const [specExpDate, setSpecExpDate] = useState<string>(todayStr);
  const [specExpAmount, setSpecExpAmount] = useState<number>(5000000);
  const [specExpSource, setSpecExpSource] = useState<'CASH' | 'BANK'>('BANK');
  const [specExpMemo, setSpecExpMemo] = useState<string>('');

  const filteredAssets = useMemo(() => {
    if (activeFilter === 'ALL' || activeFilter === 'INSURANCE_EXPENSES') return assets;
    return assets.filter((a) => a.category === activeFilter);
  }, [assets, activeFilter]);

  const selectedAsset: FixedAssetRecord | undefined = useMemo(() => {
    return (
      assets.find((a) => a.id === selectedAssetId) ||
      filteredAssets[0] ||
      assets[0]
    );
  }, [assets, filteredAssets, selectedAssetId]);

  // KPI Aggregates
  const kpis = useMemo(() => {
    const active = assets.filter((a) => a.status === 'ACTIVE');
    const grossCost = active.reduce((s, a) => s + a.totalAcquisitionCost, 0);
    const accumDep = active.reduce((s, a) => s + a.accumulatedDepreciation, 0);
    const netBook = grossCost - accumDep;
    const prepaidIns = policies.reduce((s, p) => s + p.remainingAmount, 0);
    const totalPayable = active.reduce((s, a) => s + a.payableRemaining, 0);
    return { grossCost, accumDep, netBook, prepaidIns, totalPayable };
  }, [assets, policies]);

  const getCategoryLabel = (cat: AssetCategory) => {
    switch (cat) {
      case 'LAND':
        return t.assets.tabLand;
      case 'BUILDING':
        return t.assets.tabBuilding;
      case 'EQUIPMENT':
        return t.assets.tabEquipment;
      case 'OFFICE_EQUIPMENT':
        return t.assets.tabOffice;
      case 'NATURAL_RESOURCE':
        return t.assets.tabNatural;
      case 'INTANGIBLE':
        return t.assets.tabIntangible;
    }
  };

  const getMethodLabel = (m: DepreciationMethod) => {
    switch (m) {
      case 'NON_DEPRECIABLE':
        return t.assets.methodNonDepreciable;
      case 'STRAIGHT_LINE':
        return t.assets.methodStraightLine;
      case 'WORKING_HOURS':
        return t.assets.methodWorkingHours;
      case 'DOUBLE_DECLINING':
        return t.assets.methodDoubleDeclining;
      case 'SUM_OF_YEARS':
        return t.assets.methodSumOfYears;
      case 'DEPLETION':
        return t.assets.methodDepletion;
      case 'AMORTIZATION':
        return t.assets.methodAmortization;
    }
  };

  // Live Depreciation Preview
  const depPreview = useMemo(() => {
    if (!selectedAsset) return null;
    return erpService.calculateAssetDepreciationPreview(selectedAsset.id, {
      months: depMonths,
      hoursUsed: depHoursUsed,
      unitsExtracted: depUnitsExtracted,
      unitsSold: depUnitsSold,
    });
  }, [selectedAsset, depMonths, depHoursUsed, depUnitsExtracted, depUnitsSold, data.journalEntries]);

  // Live Improvement Prospective Preview
  const impPreview = useMemo(() => {
    if (!selectedAsset) return null;
    const currentNBV = Math.max(
      0,
      selectedAsset.totalAcquisitionCost - selectedAsset.accumulatedDepreciation
    );
    const newNBV = currentNBV + Math.max(0, impCost);
    if (selectedAsset.category === 'LAND') {
      return {
        oldNBV: currentNBV,
        newNBV,
        note:
          language === 'id'
            ? 'Tanah tetap tidak disusutkan setelah kapitalisasi.'
            : 'Land remains non-depreciable after capitalization.',
      };
    }
    if (
      selectedAsset.depreciationMethod === 'WORKING_HOURS' ||
      selectedAsset.depreciationMethod === 'DEPLETION'
    ) {
      const newCap = selectedAsset.remainingHoursOrUnits + Math.max(0, impAddedUnits);
      const newRate =
        newCap > 0 ? Math.max(0, newNBV - selectedAsset.residualValue) / newCap : 0;
      return {
        oldNBV: currentNBV,
        newNBV,
        note: `${language === 'id' ? 'Kapasitas baru' : 'New capacity'}: ${newCap.toLocaleString('id-ID')} · ${language === 'id' ? 'Tarif baru' : 'New rate'}: ${formatCurrency(newRate)}`,
      };
    }
    const remBefore = Math.max(
      1,
      (selectedAsset.remainingLifeAtRevision || selectedAsset.usefulLifeYears || 1) -
        (selectedAsset.yearsElapsedSinceRevision || 0)
    );
    const newRem = remBefore + Math.max(0, impAddedYears);
    const newAnnual =
      selectedAsset.depreciationMethod === 'DOUBLE_DECLINING'
        ? (newNBV * 2) / Math.max(1, selectedAsset.yearsElapsed + newRem)
        : Math.max(0, newNBV - selectedAsset.residualValue) / newRem;
    return {
      oldNBV: currentNBV,
      newNBV,
      note: `${language === 'id' ? 'Sisa umur baru' : 'New remaining life'}: ${newRem} ${language === 'id' ? 'thn' : 'yrs'} · ${language === 'id' ? 'Estimasi beban tahunan baru' : 'Est. new annual charge'}: ${formatCurrency(newAnnual)}`,
    };
  }, [selectedAsset, impCost, impAddedYears, impAddedUnits, language, formatCurrency]);

  // Handlers
  const handleSelectAsset = (asset: FixedAssetRecord) => {
    setSelectedAssetId(asset.id);
    setActionError(null);
    if (asset.payableRemaining > 0) {
      setPayPrincipal(asset.payableRemaining);
    }
    const currentNBV = Math.max(0, asset.totalAcquisitionCost - asset.accumulatedDepreciation);
    setDispProceeds(currentNBV);
    if (asset.category === 'NATURAL_RESOURCE') {
      setDepUnitsExtracted(Math.min(10000, asset.remainingHoursOrUnits));
      setDepUnitsSold(Math.min(8000, asset.remainingHoursOrUnits));
    } else if (asset.depreciationMethod === 'WORKING_HOURS') {
      setDepHoursUsed(Math.min(1000, asset.remainingHoursOrUnits));
    }
  };

  const handleRunDepreciation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAsset) return;
    setActionError(null);
    try {
      const res = erpService.recordAssetDepreciation({
        assetId: selectedAsset.id,
        date: depDate,
        months: depMonths,
        hoursUsed: depHoursUsed,
        unitsExtracted: depUnitsExtracted,
        unitsSold: depUnitsSold,
      });
      setFeedback({
        message:
          language === 'id'
            ? `Pencatatan sukses untuk ${res.asset.assetCode} (${res.journalEntry.refNo}).`
            : `Posted successfully for ${res.asset.assetCode} (${res.journalEntry.refNo}).`,
        journal: res.journalEntry,
        detail: res.asset.history[0]?.calculationDetail,
      });
      onRefreshData();
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'Error');
    }
  };

  const handleRunImprovement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAsset) return;
    setActionError(null);
    try {
      const res = erpService.recordAssetImprovement({
        assetId: selectedAsset.id,
        date: impDate,
        cost: impCost,
        addedYears: impAddedYears,
        addedHoursOrUnits: impAddedUnits,
        paymentSource: impPaymentSource,
        description: impDesc,
      });
      setFeedback({
        message:
          language === 'id'
            ? `Perbaikan dikapitalisasi pada ${res.asset.assetCode} (${res.journalEntry.refNo}).`
            : `Improvement capitalized on ${res.asset.assetCode} (${res.journalEntry.refNo}).`,
        journal: res.journalEntry,
        detail: res.asset.history[0]?.calculationDetail,
      });
      onRefreshData();
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'Error');
    }
  };

  const handleRunPayableSettlement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAsset) return;
    setActionError(null);
    try {
      const res = erpService.settleAssetPayable({
        assetId: selectedAsset.id,
        date: payDate,
        principalAmount: payPrincipal,
        vendorLatePenalty: payPenalty,
        paymentSource: paySource,
      });
      setFeedback({
        message:
          language === 'id'
            ? `Pelunasan utang aset ${res.asset.assetCode} dicatat (${res.journalEntry.refNo}).`
            : `Asset payable settled for ${res.asset.assetCode} (${res.journalEntry.refNo}).`,
        journal: res.journalEntry,
        detail: res.asset.history[0]?.calculationDetail,
      });
      onRefreshData();
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'Error');
    }
  };

  const handleRunDisposal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAsset) return;
    setActionError(null);
    try {
      const res = erpService.disposeAsset({
        assetId: selectedAsset.id,
        date: dispDate,
        disposalType: dispType,
        proceeds: dispType === 'SALE' ? dispProceeds : 0,
        proceedsTarget: dispTarget,
        buyerLatePenalty: dispBuyerPenalty,
        penaltyPaymentSource: 'BANK',
      });
      setFeedback({
        message:
          language === 'id'
            ? `Penghentian aset ${res.asset.assetCode} diposting (${res.journalEntry.refNo}).`
            : `Asset disposal posted for ${res.asset.assetCode} (${res.journalEntry.refNo}).`,
        journal: res.journalEntry,
        detail: res.asset.history[0]?.calculationDetail,
      });
      onRefreshData();
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'Error');
    }
  };

  const handleCreateInsurancePolicy = (e: React.FormEvent) => {
    e.preventDefault();
    setActionError(null);
    try {
      const res = erpService.createPrepaidInsurancePolicy({
        policyName: newPolName,
        assetId: newPolAssetId || undefined,
        startDate: todayStr,
        totalYears: 3,
        totalPremium: newPolPremium,
        paymentSource: newPolSource,
      });
      setFeedback({
        message:
          language === 'id'
            ? `Polis Asuransi 3 Tahun dicatat ke Asuransi Dibayar Di Muka (${res.journalEntry.refNo}).`
            : `3-Year Insurance Policy posted to Prepaid Insurance (${res.journalEntry.refNo}).`,
        journal: res.journalEntry,
        detail: `Premi 36 bulan: ${formatCurrency(newPolPremium)} (${formatCurrency(newPolPremium / 3)}/tahun — bukan kapitalisasi aset tetap).`,
      });
      onRefreshData();
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'Error');
    }
  };

  const handleAmortizeInsurance = (policyId: string, maxRemainingMonths: number) => {
    setActionError(null);
    const months = Math.min(maxRemainingMonths, Math.max(1, amortMonths[policyId] ?? 12));
    try {
      const res = erpService.amortizePrepaidInsurance({
        policyId,
        date: todayStr,
        monthsToAmortize: months,
      });
      setFeedback({
        message:
          language === 'id'
            ? `Beban Asuransi ${months} bulan diamortisasi (${res.journalEntry.refNo}).`
            : `Insurance expense amortized for ${months} months (${res.journalEntry.refNo}).`,
        journal: res.journalEntry,
        detail: `${months}/${res.policy.totalMonths} bulan × ${formatCurrency(res.policy.totalPremium)} = ${formatCurrency(res.amount)}`,
      });
      onRefreshData();
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'Error');
    }
  };

  const handleSpecialExpense = (e: React.FormEvent) => {
    e.preventDefault();
    setActionError(null);
    try {
      const res = erpService.recordAssetRelatedExpense({
        expenseType: specExpType,
        assetId: specExpAssetId || undefined,
        date: specExpDate,
        amount: specExpAmount,
        paymentSource: specExpSource,
        memo: specExpMemo,
      });
      setFeedback({
        message: `${res.treatmentLabel} (${res.journalEntry.refNo})`,
        journal: res.journalEntry,
        detail: res.journalEntry.memo,
      });
      setSpecExpMemo('');
      onRefreshData();
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'Error');
    }
  };

  const specExpClassification = useMemo(() => {
    switch (specExpType) {
      case 'NOTARY_CAPITALIZED':
        return {
          needsAsset: true,
          badge: language === 'id' ? 'Kapitalisasi ke Nilai Aset' : 'Capitalized to Asset',
          explanation:
            language === 'id'
              ? 'Biaya akta notaris/balik nama saat perolehan menambah harga perolehan aset (Debit Aset / Kredit Kas-Bank).'
              : 'Notary deed costs on acquisition increase asset carrying cost (Debit Asset / Credit Cash-Bank).',
        };
      case 'PERMIT_CAPITALIZED':
        return {
          needsAsset: true,
          badge: language === 'id' ? 'Kapitalisasi ke Nilai Aset' : 'Capitalized to Asset',
          explanation:
            language === 'id'
              ? 'Perijinan awal wajib (IMB/PBG, IUP Tambang, DJKI Paten) dikapitalisasi ke aset agar siap digunakan.'
              : 'Mandatory initial permits (building permit, mining IUP, patent registration) capitalize into asset cost.',
        };
      case 'PERMIT_OPERATIONAL':
        return {
          needsAsset: false,
          badge: language === 'id' ? 'Beban Periode Berjalan (6-1011)' : 'Current Period Expense (6-1011)',
          explanation:
            language === 'id'
              ? 'Izin perpanjangan operasional tahunan setelah aset berjalan tidak menambah manfaat baru, sehingga langsung menjadi Beban.'
              : 'Routine annual permit renewals after asset is operational are expensed immediately.',
        };
      case 'INSURANCE_3_YEARS':
        return {
          needsAsset: false,
          badge: language === 'id' ? 'Asuransi Dibayar Di Muka 3 Thn (1-1005)' : '3-Yr Prepaid Insurance (1-1005)',
          explanation:
            language === 'id'
              ? 'Asuransi 3 tahun dibayar sekaligus TIDAK dikapitalisasi ke aset tetap, melainkan dicatat di Asuransi Dibayar Di Muka lalu diamortisasi 1/3 per tahun.'
              : '3-year insurance paid upfront is NOT capitalized into fixed assets; recorded as Prepaid Insurance and amortized 1/3 annually.',
        };
      case 'SHIPPING_CAPITALIZED':
        return {
          needsAsset: true,
          badge: language === 'id' ? 'Kapitalisasi ke Nilai Aset' : 'Capitalized to Asset',
          explanation:
            language === 'id'
              ? 'Ongkos kirim & asuransi pengiriman (freight-in) agar peralatan/mesin tiba di lokasi siap pakai dikapitalisasi ke nilai aset.'
              : 'Freight-in and transit insurance to bring equipment to working location are capitalized.',
        };
      case 'PENALTY_TO_BUYER':
        return {
          needsAsset: false,
          badge: language === 'id' ? 'Beban Periode Berjalan (6-1007)' : 'Current Period Expense (6-1007)',
          explanation:
            language === 'id'
              ? 'Perusahaan sebagai penjual membayar denda keterlambatan kepada pembeli; dicatat ke Beban Denda Keterlambatan (tidak memengaruhi nilai buku aset).'
              : 'Entity as seller pays late-payment/settlement penalty to buyer; expensed to Late Penalty Expense.',
        };
      case 'PENALTY_FROM_SELLER':
        return {
          needsAsset: false,
          badge: language === 'id' ? 'Beban Periode Berjalan (6-1007)' : 'Current Period Expense (6-1007)',
          explanation:
            language === 'id'
              ? 'Perusahaan sebagai pembeli dikenai denda keterlambatan dari penjual; sesuai PSAK 16 denda tidak boleh dikapitalisasi ke aset.'
              : 'Entity as buyer is charged a late penalty by vendor; under PSAK 16 / IAS 16, penalties are expensed immediately, never capitalized.',
        };
      case 'LAND_PREP_CAPITALIZED':
        return {
          needsAsset: true,
          badge: language === 'id' ? 'Kapitalisasi ke Tanah (1-2001)' : 'Capitalized to Land (1-2001)',
          explanation:
            language === 'id'
              ? 'Biaya pengolahan tanah agar siap pakai (land clearing, cut & fill, perataan) dikapitalisasi ke Tanah dan tidak disusutkan.'
              : 'Land clearing, grading, and preparation costs capitalize into Land and remain non-depreciable.',
        };
    }
  }, [specExpType, language]);

  const filterButtons: { id: CategoryFilter; label: string }[] = [
    { id: 'ALL', label: `${t.assets.tabAll} (${assets.length})` },
    { id: 'LAND', label: t.assets.tabLand },
    { id: 'BUILDING', label: t.assets.tabBuilding },
    { id: 'EQUIPMENT', label: t.assets.tabEquipment },
    { id: 'OFFICE_EQUIPMENT', label: t.assets.tabOffice },
    { id: 'NATURAL_RESOURCE', label: t.assets.tabNatural },
    { id: 'INTANGIBLE', label: t.assets.tabIntangible },
    { id: 'INSURANCE_EXPENSES', label: t.assets.tabInsuranceExpenses },
  ];

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-neutral-200 dark:border-neutral-800">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-black uppercase text-neutral-900 dark:text-white tracking-tight flex items-center gap-2">
            <Building2 className="w-5 h-5 text-[#ED1C24]" />
            <span>{t.assets.title}</span>
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
            {t.assets.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsProcureOpen(true)}
          className="px-4 py-2 text-xs font-bold text-white bg-[#ED1C24] hover:bg-[#C81018] rounded-lg inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{t.assets.newAssetBtn}</span>
        </button>
      </div>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.assets.kpiGrossCost}
          </span>
          <div className="text-xl font-bold font-mono text-slate-900 dark:text-white mt-1.5">
            {formatCurrency(kpis.grossCost)}
          </div>
          <span className="text-[11px] text-slate-400 dark:text-slate-500 mt-1 block">
            {assets.filter((a) => a.status === 'ACTIVE').length}{' '}
            {language === 'id' ? 'aset aktif tercatat' : 'active assets recorded'}
          </span>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.assets.kpiAccumulated}
          </span>
          <div className="text-xl font-bold font-mono text-amber-700 dark:text-amber-400 mt-1.5">
            {formatCurrency(kpis.accumDep)}
          </div>
          <span className="text-[11px] text-slate-400 dark:text-slate-500 mt-1 block">
            {language === 'id' ? 'Akumulasi kontrak aset' : 'Accumulated contra-asset'}
          </span>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.assets.kpiNetBookValue}
          </span>
          <div className="text-xl font-bold font-mono text-emerald-700 dark:text-emerald-400 mt-1.5">
            {formatCurrency(kpis.netBook)}
          </div>
          <span className="text-[11px] text-slate-400 dark:text-slate-500 mt-1 block">
            {language === 'id' ? 'Harga Perolehan - Akumulasi' : 'Gross Cost - Accumulated'}
          </span>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.assets.kpiPrepaidPayable}
          </span>
          <div className="text-base font-bold font-mono text-slate-900 dark:text-white mt-1.5">
            {formatCurrency(kpis.prepaidIns)} <span className="text-slate-400 font-normal">/</span>{' '}
            <span className="text-rose-600 dark:text-rose-400">{formatCurrency(kpis.totalPayable)}</span>
          </div>
          <span className="text-[11px] text-slate-400 dark:text-slate-500 mt-1 block">
            {language === 'id' ? 'Asuransi 1-1005 / Utang 2-1003' : 'Prepaid 1-1005 / Payable 2-1003'}
          </span>
        </div>
      </div>

      {/* Category Filter Bar */}
      <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl overflow-x-auto no-scrollbar">
        {filterButtons.map((btn) => {
          const active = activeFilter === btn.id;
          return (
            <button
              key={btn.id}
              type="button"
              onClick={() => {
                setActiveFilter(btn.id);
                setActionError(null);
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {btn.label}
            </button>
          );
        })}
      </div>

      {/* Immediate Feedback Banner + Generated Journal */}
      {feedback && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-emerald-300 dark:border-emerald-800 p-4 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-bold text-slate-900 dark:text-white">
                  {feedback.message}
                </div>
                {feedback.detail && (
                  <p className="text-xs text-slate-600 dark:text-slate-400 font-mono mt-0.5">
                    {feedback.detail}
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
            >
              {language === 'id' ? 'Tutup' : 'Dismiss'}
            </button>
          </div>

          {feedback.journal && (
            <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-700">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                  <tr>
                    <th className="py-1.5 px-3 font-semibold">{language === 'id' ? 'Kode' : 'Code'}</th>
                    <th className="py-1.5 px-3 font-semibold">{language === 'id' ? 'Nama Akun' : 'Account'}</th>
                    <th className="py-1.5 px-3 text-right font-semibold">Debit</th>
                    <th className="py-1.5 px-3 text-right font-semibold">Kredit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono">
                  {feedback.journal.lines.map((line, idx) => (
                    <tr key={idx}>
                      <td className="py-1.5 px-3 text-slate-500">{line.accountCode}</td>
                      <td
                        className={`py-1.5 px-3 font-sans ${
                          line.credit > 0
                            ? 'pl-6 text-slate-600 dark:text-slate-400'
                            : 'font-semibold text-slate-900 dark:text-white'
                        }`}
                      >
                        {line.accountName}
                      </td>
                      <td className="py-1.5 px-3 text-right">
                        {line.debit > 0 ? formatCurrency(line.debit) : '-'}
                      </td>
                      <td className="py-1.5 px-3 text-right">
                        {line.credit > 0 ? formatCurrency(line.credit) : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {actionError && (
        <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {/* VIEW A: 3-YEAR INSURANCE & 7 SPECIAL EXPENSES */}
      {activeFilter === 'INSURANCE_EXPENSES' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: 3-Year Prepaid Insurance Policies */}
          <div className="lg:col-span-6 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 space-y-5">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>
                  {language === 'id'
                    ? 'Asuransi 3 Tahun Dibayar Sekaligus (Dibayar Di Muka)'
                    : '3-Year Upfront Insurance Policies (Prepaid Asset)'}
                </span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {language === 'id'
                  ? 'Premi 3 tahun dicatat sebagai Aset Lancar (1-1005 Asuransi Dibayar Di Muka) dan diamortisasi bertahap menjadi Beban Asuransi (6-1006).'
                  : '3-year premiums are recorded as Prepaid Insurance (1-1005) and amortized periodically to Insurance Expense (6-1006).'}
              </p>
            </div>

            <div className="space-y-3">
              {policies.map((pol) => {
                const remMonths = pol.totalMonths - pol.monthsAmortized;
                const monthsVal = amortMonths[pol.id] ?? Math.min(12, Math.max(1, remMonths));
                return (
                  <div
                    key={pol.id}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/50 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold text-slate-900 dark:text-white">
                          {pol.policyName}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {pol.refNo} &middot; {formatDate(pol.startDate)} &middot;{' '}
                          {pol.monthsAmortized}/{pol.totalMonths}{' '}
                          {language === 'id' ? 'bulan diamortisasi' : 'months amortized'}
                        </div>
                      </div>
                      <span className="text-xs font-mono font-bold text-blue-700 dark:text-blue-400">
                        {formatCurrency(pol.remainingAmount)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400 pt-1 border-t border-slate-200 dark:border-slate-700">
                      <span>
                        {language === 'id' ? 'Total Premi 3 Thn' : '3-Yr Total'}:{' '}
                        <b className="font-mono">{formatCurrency(pol.totalPremium)}</b>
                      </span>
                      <span>
                        {language === 'id' ? 'Tarif Tahunan (1/3)' : 'Annual (1/3)'}:{' '}
                        <b className="font-mono">{formatCurrency(pol.totalPremium / 3)}</b>
                      </span>
                    </div>

                    {pol.status === 'ACTIVE' && remMonths > 0 && (
                      <div className="flex items-center gap-2 pt-1">
                        <select
                          value={monthsVal}
                          onChange={(e) =>
                            setAmortMonths({ ...amortMonths, [pol.id]: Number(e.target.value) })
                          }
                          className="px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-mono"
                        >
                          {remMonths >= 12 && (
                            <option value={12}>12 {language === 'id' ? 'Bulan (1 Tahun)' : 'Months (1 Yr)'}</option>
                          )}
                          {remMonths >= 6 && (
                            <option value={6}>6 {language === 'id' ? 'Bulan' : 'Months'}</option>
                          )}
                          <option value={1}>1 {language === 'id' ? 'Bulan' : 'Month'}</option>
                          <option value={remMonths}>
                            {remMonths} {language === 'id' ? 'Bulan (Habiskan)' : 'Months (Full)'}
                          </option>
                        </select>
                        <button
                          type="button"
                          onClick={() => handleAmortizeInsurance(pol.id, remMonths)}
                          className="px-3 py-1.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer whitespace-nowrap"
                        >
                          {language === 'id' ? 'Amortisasi ke Beban (6-1006)' : 'Amortize to Expense'}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* New 3-year Insurance Policy Form */}
            <form
              onSubmit={handleCreateInsurancePolicy}
              className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3"
            >
              <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                {language === 'id' ? 'Catat Polis Asuransi 3 Tahun Baru' : 'New 3-Year Prepaid Insurance'}
              </div>
              <input
                type="text"
                required
                value={newPolName}
                onChange={(e) => setNewPolName(e.target.value)}
                className="w-full px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <select
                  value={newPolAssetId}
                  onChange={(e) => setNewPolAssetId(e.target.value)}
                  className="px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                >
                  <option value="">{language === 'id' ? 'Semua Aset' : 'General Assets'}</option>
                  {assets.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.assetCode} &middot; {a.name}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1}
                  required
                  value={newPolPremium}
                  onChange={(e) => setNewPolPremium(Number(e.target.value) || 0)}
                  className="px-2.5 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
                <select
                  value={newPolSource}
                  onChange={(e) => setNewPolSource(e.target.value as 'CASH' | 'BANK')}
                  className="px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                >
                  <option value="BANK">Bank BCA (1-1002)</option>
                  <option value="CASH">Kas Tunai (1-1001)</option>
                </select>
              </div>
              <button
                type="submit"
                className="w-full py-2 text-xs font-bold text-white bg-slate-900 dark:bg-amber-500 dark:text-slate-950 rounded-lg hover:bg-slate-800 cursor-pointer"
              >
                {language === 'id'
                  ? 'Bayar Asuransi 3 Tahun (Debit 1-1005 Dibayar Di Muka)'
                  : 'Pay 3-Year Insurance (Debit 1-1005 Prepaid)'}
              </button>
            </form>
          </div>

          {/* Right: 7 Special Asset Expenses Classifier & Posting */}
          <div className="lg:col-span-6 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Receipt className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>
                  {language === 'id'
                    ? 'Pengolahan 7 Beban Terkait Aset & Klasifikasi Otomatis'
                    : '7 Asset-Related Expense Processor & Classifier'}
                </span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {language === 'id'
                  ? 'Catat beban notaris, perijinan, asuransi 3 tahun, pengiriman, denda kepada pembeli, denda dari penjual, maupun pengolahan tanah dengan jurnal otomatis.'
                  : 'Record notary, permit, 3-year insurance, shipping, buyer/seller late penalties, or land prep with automatic classification.'}
              </p>
            </div>

            <form onSubmit={handleSpecialExpense} className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  {language === 'id' ? 'Jenis Beban & Perlakuan Akuntansi' : 'Expense Type'}
                </label>
                <select
                  value={specExpType}
                  onChange={(e) => setSpecExpType(e.target.value as SpecialExpenseType)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-semibold"
                >
                  <option value="NOTARY_CAPITALIZED">
                    1. Beban Notaris Pengadaan (Kapitalisasi ke Aset)
                  </option>
                  <option value="PERMIT_CAPITALIZED">
                    2a. Beban Perijinan Awal Aset/IUP/Paten (Kapitalisasi ke Aset)
                  </option>
                  <option value="PERMIT_OPERATIONAL">
                    2b. Beban Perijinan Rutin Operasional (Beban Periode Berjalan)
                  </option>
                  <option value="INSURANCE_3_YEARS">
                    3. Beban Asuransi 3 Tahun Dibayar Sekaligus (Dibayar Di Muka 1-1005)
                  </option>
                  <option value="SHIPPING_CAPITALIZED">
                    4. Beban Pengiriman / Freight-In Pengadaan (Kapitalisasi ke Aset)
                  </option>
                  <option value="PENALTY_TO_BUYER">
                    5. Denda Keterlambatan Pembayaran kepada Pembeli — Entitas sbg Penjual (Beban 6-1007)
                  </option>
                  <option value="PENALTY_FROM_SELLER">
                    6. Denda Keterlambatan Pembayaran dari Penjual — Entitas sbg Pembeli (Beban 6-1007)
                  </option>
                  <option value="LAND_PREP_CAPITALIZED">
                    7. Beban Pengolahan Tanah Agar Siap Pakai (Kapitalisasi ke Tanah 1-2001)
                  </option>
                </select>
              </div>

              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs space-y-1">
                <div className="font-bold text-blue-700 dark:text-blue-400">
                  {specExpClassification.badge}
                </div>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  {specExpClassification.explanation}
                </p>
              </div>

              {specExpClassification.needsAsset && (
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    {language === 'id' ? 'Pilih Aset Tujuan Kapitalisasi' : 'Target Asset'}
                  </label>
                  <select
                    value={specExpAssetId}
                    onChange={(e) => setSpecExpAssetId(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  >
                    {assets
                      .filter(
                        (a) =>
                          a.status === 'ACTIVE' &&
                          (specExpType !== 'LAND_PREP_CAPITALIZED' || a.category === 'LAND')
                      )
                      .map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.assetCode} &middot; {a.name}
                        </option>
                      ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                    {language === 'id' ? 'Tanggal' : 'Date'}
                  </label>
                  <input
                    type="date"
                    value={specExpDate}
                    onChange={(e) => setSpecExpDate(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                    {language === 'id' ? 'Nominal (Rp)' : 'Amount'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={specExpAmount}
                    onChange={(e) => setSpecExpAmount(Number(e.target.value) || 0)}
                    className="w-full px-2.5 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                    {language === 'id' ? 'Sumber Dana' : 'Payment'}
                  </label>
                  <select
                    value={specExpSource}
                    onChange={(e) => setSpecExpSource(e.target.value as 'CASH' | 'BANK')}
                    className="w-full px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  >
                    <option value="BANK">Bank BCA (1-1002)</option>
                    <option value="CASH">Kas Tunai (1-1001)</option>
                  </select>
                </div>
              </div>

              <input
                type="text"
                value={specExpMemo}
                onChange={(e) => setSpecExpMemo(e.target.value)}
                placeholder={
                  language === 'id'
                    ? 'Keterangan transaksi (opsional)...'
                    : 'Transaction memo (optional)...'
                }
                className="w-full px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />

              <button
                type="submit"
                className="w-full py-2 text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 rounded-lg cursor-pointer"
              >
                {language === 'id' ? 'Posting Beban & Bentuk Jurnal Otomatis' : 'Post Expense & Generate Journal'}
              </button>
            </form>
          </div>
        </div>
      ) : (
        /* VIEW B: ASSET REGISTRY TABLE + INTERACTIVE MECHANISM INSPECTOR */
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left: Master Data Asset Table (7 cols) */}
          <div className="xl:col-span-7 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {language === 'id' ? 'Daftar Master Aset & Nilai Buku' : 'Asset Master Registry'}
              </h3>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {filteredAssets.length} {language === 'id' ? 'item' : 'items'}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-700">
                    <th className="py-2.5 px-3">{language === 'id' ? 'Aset & Metode' : 'Asset & Method'}</th>
                    <th className="py-2.5 px-3 text-right">{language === 'id' ? 'Perolehan' : 'Cost'}</th>
                    <th className="py-2.5 px-3 text-right">{language === 'id' ? 'Akumulasi' : 'Accum.'}</th>
                    <th className="py-2.5 px-3 text-right">{language === 'id' ? 'Nilai Buku' : 'Book Val.'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredAssets.map((asset) => {
                    const nbv = Math.max(0, asset.totalAcquisitionCost - asset.accumulatedDepreciation);
                    const isSelected = selectedAsset?.id === asset.id;
                    return (
                      <tr
                        key={asset.id}
                        onClick={() => handleSelectAsset(asset)}
                        className={`cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-blue-50/70 dark:bg-blue-950/30'
                            : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/50'
                        }`}
                      >
                        <td className="py-3 px-3">
                          <div className="font-bold text-slate-900 dark:text-white">
                            {asset.name}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">
                              {asset.assetCode}
                            </span>
                            <span> &middot; </span>
                            <span>{getCategoryLabel(asset.category)}</span>
                            <span> &middot; </span>
                            <span>{getMethodLabel(asset.depreciationMethod)}</span>
                            {asset.status === 'DISPOSED' && (
                              <>
                                <span> &middot; </span>
                                <span className="font-semibold text-rose-600 dark:text-rose-400">
                                  {t.assets.statusDisposed}
                                </span>
                              </>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-slate-800 dark:text-slate-200">
                          {formatCurrency(asset.totalAcquisitionCost)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-amber-700 dark:text-amber-400">
                          {formatCurrency(asset.accumulatedDepreciation)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-bold text-slate-900 dark:text-white">
                          {asset.status === 'DISPOSED' ? formatCurrency(0) : formatCurrency(nbv)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Right: Interactive Mechanism Panel for Selected Asset (5 cols) */}
          {selectedAsset && (
            <div className="xl:col-span-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
              {/* Asset Summary Header */}
              <div className="pb-3 border-b border-slate-200 dark:border-slate-800">
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">
                    {selectedAsset.assetCode}
                  </span>
                  <span> &middot; </span>
                  <span>{getCategoryLabel(selectedAsset.category)}</span>
                  <span> &middot; </span>
                  <span className="font-mono">{selectedAsset.assetAccountCode}</span>
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
                  {selectedAsset.name}
                </h3>

                {/* Cost & NBV grid */}
                <div className="grid grid-cols-3 gap-2 mt-3 text-xs">
                  <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/70">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                      {language === 'id' ? 'Perolehan' : 'Cost'}
                    </span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">
                      {formatCurrency(selectedAsset.totalAcquisitionCost)}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/70">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                      {language === 'id' ? 'Nilai Residu' : 'Salvage'}
                    </span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">
                      {formatCurrency(selectedAsset.residualValue)}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/70">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                      {language === 'id' ? 'Nilai Buku' : 'Carrying Val.'}
                    </span>
                    <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                      {selectedAsset.status === 'DISPOSED'
                        ? formatCurrency(0)
                        : formatCurrency(
                            Math.max(
                              0,
                              selectedAsset.totalAcquisitionCost -
                                selectedAsset.accumulatedDepreciation
                            )
                          )}
                    </span>
                  </div>
                </div>

                {/* Capitalized Cost Breakdown */}
                <div className="mt-2.5 text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap gap-x-3 gap-y-1 font-mono">
                  <span>Dasar: {formatCurrency(selectedAsset.basePurchasePrice)}</span>
                  {selectedAsset.capitalizedCosts.notaryFee > 0 && (
                    <span>Notaris: {formatCurrency(selectedAsset.capitalizedCosts.notaryFee)}</span>
                  )}
                  {selectedAsset.capitalizedCosts.permitFee > 0 && (
                    <span>Perijinan: {formatCurrency(selectedAsset.capitalizedCosts.permitFee)}</span>
                  )}
                  {selectedAsset.capitalizedCosts.shippingFee > 0 && (
                    <span>Kirim: {formatCurrency(selectedAsset.capitalizedCosts.shippingFee)}</span>
                  )}
                  {selectedAsset.capitalizedCosts.landPrepFee > 0 && (
                    <span>Olah Tanah: {formatCurrency(selectedAsset.capitalizedCosts.landPrepFee)}</span>
                  )}
                  {selectedAsset.capitalizedCosts.restorationProvision > 0 && (
                    <span>ARO: {formatCurrency(selectedAsset.capitalizedCosts.restorationProvision)}</span>
                  )}
                </div>
              </div>

              {/* Action Sub-Tabs */}
              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg overflow-x-auto no-scrollbar">
                <button
                  type="button"
                  onClick={() => {
                    setActionTab('DEPRECIATION');
                    setActionError(null);
                  }}
                  className={`flex-1 px-2.5 py-1.5 text-[11px] font-semibold rounded-md whitespace-nowrap inline-flex items-center justify-center gap-1 cursor-pointer ${
                    actionTab === 'DEPRECIATION'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Calculator className="w-3.5 h-3.5" />
                  <span>
                    {selectedAsset.category === 'NATURAL_RESOURCE'
                      ? 'Deplesi'
                      : selectedAsset.category === 'INTANGIBLE'
                      ? 'Amortisasi'
                      : language === 'id'
                      ? 'Depresiasi'
                      : 'Depr.'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActionTab('IMPROVEMENT');
                    setActionError(null);
                  }}
                  className={`flex-1 px-2.5 py-1.5 text-[11px] font-semibold rounded-md whitespace-nowrap inline-flex items-center justify-center gap-1 cursor-pointer ${
                    actionTab === 'IMPROVEMENT'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Wrench className="w-3.5 h-3.5" />
                  <span>{language === 'id' ? 'Perbaikan' : 'Improve'}</span>
                </button>

                {selectedAsset.payableRemaining > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setActionTab('PAYABLE');
                      setPayPrincipal(selectedAsset.payableRemaining);
                      setActionError(null);
                    }}
                    className={`flex-1 px-2.5 py-1.5 text-[11px] font-semibold rounded-md whitespace-nowrap inline-flex items-center justify-center gap-1 cursor-pointer ${
                      actionTab === 'PAYABLE'
                        ? 'bg-white dark:bg-slate-700 text-amber-700 dark:text-amber-300 shadow-xs'
                        : 'text-amber-700 dark:text-amber-400'
                    }`}
                  >
                    <CreditCard className="w-3.5 h-3.5" />
                    <span>{language === 'id' ? 'Utang Aset' : 'Payable'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setActionTab('DISPOSAL');
                    setActionError(null);
                  }}
                  className={`flex-1 px-2.5 py-1.5 text-[11px] font-semibold rounded-md whitespace-nowrap inline-flex items-center justify-center gap-1 cursor-pointer ${
                    actionTab === 'DISPOSAL'
                      ? 'bg-white dark:bg-slate-700 text-rose-700 dark:text-rose-300 shadow-xs'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{language === 'id' ? 'Penghentian' : 'Dispose'}</span>
                </button>
              </div>

              {/* TAB 1: DEPRECIATION / DEPLETION / AMORTIZATION */}
              {actionTab === 'DEPRECIATION' && (
                <div className="space-y-3">
                  {selectedAsset.category === 'LAND' ? (
                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
                        <Ban className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                        <span>
                          {language === 'id'
                            ? 'Aturan Sistem: Tanah Tidak Disusutkan (Non-Depreciable)'
                            : 'System Rule: Land Is Non-Depreciable'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {language === 'id'
                          ? 'Sesuai PSAK 16, Tanah memiliki umur manfaat tidak terbatas sehingga beban penyusutannya selalu Rp 0. Anda tetap dapat mencatat Perbaikan Permanen atau Penghentian/Penjualan Tanah pada tab di atas.'
                          : 'Per PSAK 16 / IAS 16, Land has an indefinite useful life and carries Rp 0 depreciation. You may still capitalize permanent improvements or dispose of Land.'}
                      </p>
                    </div>
                  ) : selectedAsset.status === 'DISPOSED' ? (
                    <div className="p-3 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs text-slate-600 dark:text-slate-300">
                      {language === 'id'
                        ? 'Aset telah dihentikan/dilepas. Tidak ada penyusutan lanjutan.'
                        : 'Asset has been disposed. No further depreciation applies.'}
                    </div>
                  ) : (
                    <form onSubmit={handleRunDepreciation} className="space-y-3">
                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                            {language === 'id' ? 'Tanggal Pencatatan' : 'Posting Date'}
                          </label>
                          <input
                            type="date"
                            value={depDate}
                            onChange={(e) => setDepDate(e.target.value)}
                            className="w-full px-2.5 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                          />
                        </div>

                        {selectedAsset.depreciationMethod === 'WORKING_HOURS' ? (
                          <div>
                            <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                              {language === 'id'
                                ? `Jam Pakai (Sisa: ${selectedAsset.remainingHoursOrUnits.toLocaleString('id-ID')})`
                                : `Hours Used (Rem: ${selectedAsset.remainingHoursOrUnits})`}
                            </label>
                            <input
                              type="number"
                              min={1}
                              value={depHoursUsed}
                              onChange={(e) => setDepHoursUsed(Number(e.target.value) || 0)}
                              className="w-full px-2.5 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                            />
                          </div>
                        ) : selectedAsset.depreciationMethod === 'DEPLETION' ? (
                          <div>
                            <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                              {language === 'id'
                                ? `Volume Ekstraksi Ton (Sisa: ${selectedAsset.remainingHoursOrUnits.toLocaleString('id-ID')})`
                                : `Extracted Tons (Rem: ${selectedAsset.remainingHoursOrUnits})`}
                            </label>
                            <input
                              type="number"
                              min={1}
                              value={depUnitsExtracted}
                              onChange={(e) => {
                                const val = Number(e.target.value) || 0;
                                setDepUnitsExtracted(val);
                                if (depUnitsSold > val) setDepUnitsSold(val);
                              }}
                              className="w-full px-2.5 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                            />
                          </div>
                        ) : (
                          <div>
                            <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                              {language === 'id' ? 'Periode (Bulan)' : 'Period (Months)'}
                            </label>
                            <select
                              value={depMonths}
                              onChange={(e) => setDepMonths(Number(e.target.value))}
                              className="w-full px-2.5 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                            >
                              <option value={12}>12 {language === 'id' ? 'Bulan (1 Tahun)' : 'Months (1 Yr)'}</option>
                              <option value={6}>6 {language === 'id' ? 'Bulan' : 'Months'}</option>
                              <option value={3}>3 {language === 'id' ? 'Bulan' : 'Months'}</option>
                              <option value={1}>1 {language === 'id' ? 'Bulan' : 'Month'}</option>
                            </select>
                          </div>
                        )}
                      </div>

                      {selectedAsset.depreciationMethod === 'DEPLETION' && (
                        <div>
                          <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                            {language === 'id'
                              ? 'Volume Terjual (Masuk Beban Deplesi; Sisanya Masuk Persediaan 1-1006)'
                              : 'Tons Sold (Expensed; Remainder Capitalized to Inventory 1-1006)'}
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={depUnitsExtracted}
                            value={depUnitsSold}
                            onChange={(e) => setDepUnitsSold(Number(e.target.value) || 0)}
                            className="w-full px-2.5 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                          />
                        </div>
                      )}

                      {depPreview && (
                        <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs space-y-1.5">
                          <div className="font-semibold text-slate-700 dark:text-slate-300">
                            {language === 'id' ? 'Rincian Perhitungan:' : 'Calculation Breakdown:'}
                          </div>
                          <div className="font-mono text-[11px] text-slate-800 dark:text-slate-200 break-words">
                            {depPreview.allowed ? depPreview.formulaText : depPreview.reason}
                          </div>
                          {depPreview.allowed && (
                            <div className="pt-1.5 border-t border-slate-200 dark:border-slate-700 space-y-0.5 font-mono text-[11px]">
                              {depPreview.journalLines.map((l, idx) => (
                                <div key={idx} className="flex justify-between">
                                  <span className={l.credit > 0 ? 'pl-4 text-slate-500' : 'font-semibold'}>
                                    {l.debit > 0 ? 'Dr' : 'Cr'} {l.accountCode} {l.accountName}
                                  </span>
                                  <span>{formatCurrency(l.debit > 0 ? l.debit : l.credit)}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={!depPreview?.allowed}
                        className="w-full py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 dark:disabled:bg-slate-700 rounded-lg cursor-pointer"
                      >
                        {selectedAsset.category === 'NATURAL_RESOURCE'
                          ? language === 'id'
                            ? 'Posting Deplesi ke Jurnal'
                            : 'Post Depletion Entry'
                          : selectedAsset.category === 'INTANGIBLE'
                          ? language === 'id'
                            ? 'Posting Amortisasi ke Jurnal'
                            : 'Post Amortization Entry'
                          : language === 'id'
                          ? 'Posting Beban Penyusutan ke Jurnal'
                          : 'Post Depreciation Entry'}
                      </button>
                    </form>
                  )}
                </div>
              )}

              {/* TAB 2: IMPROVEMENT / CAPITALIZATION */}
              {actionTab === 'IMPROVEMENT' && (
                selectedAsset.status === 'DISPOSED' ? (
                  <div className="p-3 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs text-slate-600 dark:text-slate-300">
                    {language === 'id' ? 'Aset sudah dihentikan.' : 'Asset already disposed.'}
                  </div>
                ) : (
                  <form onSubmit={handleRunImprovement} className="space-y-3">
                    <input
                      type="text"
                      required
                      value={impDesc}
                      onChange={(e) => setImpDesc(e.target.value)}
                      placeholder={language === 'id' ? 'Deskripsi perbaikan/kapitalisasi' : 'Improvement description'}
                      className="w-full px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                    />
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                          {language === 'id' ? 'Biaya Perbaikan (Rp)' : 'Improvement Cost'}
                        </label>
                        <input
                          type="number"
                          min={1}
                          required
                          value={impCost}
                          onChange={(e) => setImpCost(Number(e.target.value) || 0)}
                          className="w-full px-2.5 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        />
                      </div>

                      {selectedAsset.category !== 'LAND' && (
                        selectedAsset.depreciationMethod === 'WORKING_HOURS' ||
                        selectedAsset.depreciationMethod === 'DEPLETION' ? (
                          <div>
                            <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                              {selectedAsset.depreciationMethod === 'DEPLETION'
                                ? language === 'id'
                                  ? 'Tambah Cadangan (Ton)'
                                  : 'Add Reserves (Tons)'
                                : language === 'id'
                                ? 'Tambah Kapasitas (Jam)'
                                : 'Add Hours Capacity'}
                            </label>
                            <input
                              type="number"
                              min={0}
                              value={impAddedUnits}
                              onChange={(e) => setImpAddedUnits(Number(e.target.value) || 0)}
                              className="w-full px-2.5 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                            />
                          </div>
                        ) : (
                          <div>
                            <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                              {language === 'id' ? 'Tambah Umur (Tahun)' : 'Add Useful Years'}
                            </label>
                            <input
                              type="number"
                              min={0}
                              value={impAddedYears}
                              onChange={(e) => setImpAddedYears(Number(e.target.value) || 0)}
                              className="w-full px-2.5 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                            />
                          </div>
                        )
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                          {language === 'id' ? 'Tanggal' : 'Date'}
                        </label>
                        <input
                          type="date"
                          value={impDate}
                          onChange={(e) => setImpDate(e.target.value)}
                          className="w-full px-2.5 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                          {language === 'id' ? 'Sumber Dana' : 'Funding'}
                        </label>
                        <select
                          value={impPaymentSource}
                          onChange={(e) => setImpPaymentSource(e.target.value as 'CASH' | 'BANK' | 'CREDIT')}
                          className="w-full px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        >
                          <option value="BANK">Bank BCA (1-1002)</option>
                          <option value="CASH">Kas Tunai (1-1001)</option>
                          <option value="CREDIT">Utang Aset (2-1003)</option>
                        </select>
                      </div>
                    </div>

                    {impPreview && (
                      <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs space-y-1 font-mono">
                        <div>
                          NB Lama {formatCurrency(impPreview.oldNBV)} + {formatCurrency(impCost)} ={' '}
                          <b>{formatCurrency(impPreview.newNBV)}</b>
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 font-sans">
                          {impPreview.note}
                        </div>
                      </div>
                    )}

                    <button
                      type="submit"
                      className="w-full py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg cursor-pointer"
                    >
                      {language === 'id'
                        ? 'Kapitalisasi Perbaikan & Perbarui Tarif'
                        : 'Capitalize Improvement & Update Rate'}
                    </button>
                  </form>
                )
              )}

              {/* TAB 3: ASSET PAYABLE SETTLEMENT + VENDOR LATE PENALTY */}
              {actionTab === 'PAYABLE' && selectedAsset.payableRemaining > 0 && (
                <form onSubmit={handleRunPayableSettlement} className="space-y-3">
                  <div className="p-3 rounded-lg bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200">
                    {language === 'id'
                      ? `Saldo Utang Pembelian Aset (2-1003): ${formatCurrency(selectedAsset.payableRemaining)}. Jika terlambat melunasi, denda dari penjual dicatat ke Beban Denda (6-1007) dan TIDAK dikapitalisasi.`
                      : `Asset Payable Balance (2-1003): ${formatCurrency(selectedAsset.payableRemaining)}. Vendor late penalties expense directly to 6-1007 (not capitalized).`}
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                        {language === 'id' ? 'Pokok Utang Dibayar (Rp)' : 'Principal Paid'}
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={selectedAsset.payableRemaining}
                        value={payPrincipal}
                        onChange={(e) => setPayPrincipal(Number(e.target.value) || 0)}
                        className="w-full px-2.5 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                        {language === 'id' ? 'Denda dari Penjual (Beban 6-1007)' : 'Vendor Late Penalty'}
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={payPenalty}
                        onChange={(e) => setPayPenalty(Number(e.target.value) || 0)}
                        className="w-full px-2.5 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      type="date"
                      value={payDate}
                      onChange={(e) => setPayDate(e.target.value)}
                      className="px-2.5 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                    />
                    <select
                      value={paySource}
                      onChange={(e) => setPaySource(e.target.value as 'CASH' | 'BANK')}
                      className="px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                    >
                      <option value="BANK">Bank BCA (1-1002)</option>
                      <option value="CASH">Kas Tunai (1-1001)</option>
                    </select>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2 text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 rounded-lg cursor-pointer"
                  >
                    {language === 'id'
                      ? `Bayar Utang + Denda (${formatCurrency(payPrincipal + payPenalty)})`
                      : `Settle Payable + Penalty (${formatCurrency(payPrincipal + payPenalty)})`}
                  </button>
                </form>
              )}

              {/* TAB 4: DISPOSAL / RETIREMENT */}
              {actionTab === 'DISPOSAL' && (
                selectedAsset.status === 'DISPOSED' ? (
                  <div className="p-3 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs text-slate-600 dark:text-slate-300 space-y-1 font-mono">
                    <div>
                      {language === 'id' ? 'Dihentikan pada:' : 'Disposed on:'}{' '}
                      {formatDate(selectedAsset.disposalInfo?.date || '')} ({selectedAsset.disposalInfo?.refNo})
                    </div>
                    <div>
                      {language === 'id' ? 'Hasil Pelepasan:' : 'Proceeds:'}{' '}
                      {formatCurrency(selectedAsset.disposalInfo?.proceeds || 0)} &middot; Laba/Rugi:{' '}
                      {formatCurrency(selectedAsset.disposalInfo?.gainOrLoss || 0)}
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleRunDisposal} className="space-y-3">
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                          {language === 'id' ? 'Jenis Penghentian' : 'Disposal Type'}
                        </label>
                        <select
                          value={dispType}
                          onChange={(e) => setDispType(e.target.value as 'SALE' | 'RETIREMENT')}
                          className="w-full px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        >
                          <option value="SALE">{language === 'id' ? 'Penjualan / Pelepasan Aset' : 'Asset Sale'}</option>
                          <option value="RETIREMENT">{language === 'id' ? 'Penghapusan Permanen (Write-Off)' : 'Retirement / Scrap'}</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                          {language === 'id' ? 'Tanggal Penghentian' : 'Disposal Date'}
                        </label>
                        <input
                          type="date"
                          value={dispDate}
                          onChange={(e) => setDispDate(e.target.value)}
                          className="w-full px-2.5 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>

                    {dispType === 'SALE' && (
                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                            {language === 'id' ? 'Harga Jual Pelepasan (Rp)' : 'Sale Proceeds'}
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={dispProceeds}
                            onChange={(e) => setDispProceeds(Number(e.target.value) || 0)}
                            className="w-full px-2.5 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                            {language === 'id' ? 'Penerimaan Dana' : 'Receipt Account'}
                          </label>
                          <select
                            value={dispTarget}
                            onChange={(e) => setDispTarget(e.target.value as 'CASH' | 'BANK' | 'RECEIVABLE')}
                            className="w-full px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                          >
                            <option value="BANK">Bank BCA (1-1002)</option>
                            <option value="CASH">Kas Tunai (1-1001)</option>
                            <option value="RECEIVABLE">Piutang (1-1003)</option>
                          </select>
                        </div>
                      </div>
                    )}

                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                        {language === 'id'
                          ? 'Denda Keterlambatan kepada Pembeli — Entitas sbg Penjual (Opsional)'
                          : 'Late Penalty Paid to Buyer as Seller (Optional)'}
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={dispBuyerPenalty}
                        onChange={(e) => setDispBuyerPenalty(Number(e.target.value) || 0)}
                        className="w-full px-2.5 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>

                    {(() => {
                      const nbv = Math.max(
                        0,
                        selectedAsset.totalAcquisitionCost - selectedAsset.accumulatedDepreciation
                      );
                      const proc = dispType === 'SALE' ? dispProceeds : 0;
                      const diff = proc - nbv;
                      return (
                        <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs font-mono space-y-1">
                          <div>
                            Hasil {formatCurrency(proc)} - Nilai Buku {formatCurrency(nbv)} ={' '}
                            <b className={diff >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}>
                              {diff >= 0 ? `Laba ${formatCurrency(diff)}` : `Rugi ${formatCurrency(Math.abs(diff))}`}
                            </b>
                          </div>
                        </div>
                      );
                    })()}

                    <button
                      type="submit"
                      className="w-full py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg cursor-pointer"
                    >
                      {language === 'id'
                        ? 'Proses Penghentian Aset & Posting Jurnal'
                        : 'Dispose Asset & Post Journal'}
                    </button>
                  </form>
                )
              )}

              {/* Asset Audit History */}
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
                <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  {language === 'id' ? 'Riwayat Transaksi & Perhitungan Aset' : 'Asset Transaction & Audit History'}
                </div>
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {selectedAsset.history.map((h) => (
                    <div
                      key={h.id}
                      className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/80 text-[11px] space-y-0.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-semibold text-blue-600 dark:text-blue-400">
                          {h.refNo} &middot; {formatDate(h.date)}
                        </span>
                        <span className="font-mono font-bold text-slate-900 dark:text-white">
                          {formatCurrency(h.amount)}
                        </span>
                      </div>
                      <div className="font-semibold text-slate-800 dark:text-slate-200">
                        {h.description}
                      </div>
                      <div className="font-mono text-slate-500 dark:text-slate-400">
                        {h.calculationDetail}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Asset Procurement Modal */}
      <AssetProcurementModal
        isOpen={isProcureOpen}
        onClose={() => setIsProcureOpen(false)}
        onSuccess={(newId) => {
          setSelectedAssetId(newId);
          setActiveFilter('ALL');
          onRefreshData();
        }}
      />
    </div>
  );
};
