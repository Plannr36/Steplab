import React, { useState, useMemo } from 'react';
import { X, Building2, CheckCircle2, Info } from 'lucide-react';
import { AssetCategory, DepreciationMethod } from '../types/erp';
import { erpService } from '../services/erpStore';
import { useApp } from '../context/AppContext';

interface AssetProcurementModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (assetId: string) => void;
}

export const AssetProcurementModal: React.FC<AssetProcurementModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const { formatCurrency, language } = useApp();

  const [category, setCategory] = useState<AssetCategory>('EQUIPMENT');
  const [name, setName] = useState('');
  const [assetCode, setAssetCode] = useState('');
  const [acquisitionDate, setAcquisitionDate] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [depreciationMethod, setDepreciationMethod] =
    useState<DepreciationMethod>('STRAIGHT_LINE');

  const [basePurchasePrice, setBasePurchasePrice] = useState<number>(80000000);
  const [notaryFee, setNotaryFee] = useState<number>(0);
  const [permitFee, setPermitFee] = useState<number>(0);
  const [shippingFee, setShippingFee] = useState<number>(4000000);
  const [landPrepFee, setLandPrepFee] = useState<number>(0);
  const [otherInstallationFee, setOtherInstallationFee] = useState<number>(2000000);
  const [restorationProvision, setRestorationProvision] = useState<number>(0);

  const [residualValue, setResidualValue] = useState<number>(6000000);
  const [usefulLifeYears, setUsefulLifeYears] = useState<number>(5);
  const [totalEstimatedHoursOrUnits, setTotalEstimatedHoursOrUnits] = useState<number>(10000);

  const [paymentSource, setPaymentSource] = useState<'CASH' | 'BANK' | 'CREDIT'>('BANK');
  const [includeInsurance3Yr, setIncludeInsurance3Yr] = useState<boolean>(false);
  const [insurance3YearPremium, setInsurance3YearPremium] = useState<number>(18000000);
  const [insurancePaymentSource, setInsurancePaymentSource] = useState<'CASH' | 'BANK'>('BANK');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const effectiveMethod: DepreciationMethod = useMemo(() => {
    if (category === 'LAND') return 'NON_DEPRECIABLE';
    if (category === 'NATURAL_RESOURCE') return 'DEPLETION';
    if (category === 'INTANGIBLE') return 'AMORTIZATION';
    if (
      depreciationMethod === 'NON_DEPRECIABLE' ||
      depreciationMethod === 'DEPLETION' ||
      depreciationMethod === 'AMORTIZATION'
    ) {
      return 'STRAIGHT_LINE';
    }
    return depreciationMethod;
  }, [category, depreciationMethod]);

  const handleCategoryChange = (nextCat: AssetCategory) => {
    setCategory(nextCat);
    setErrorMsg(null);
    if (nextCat === 'LAND') {
      setNotaryFee(10000000);
      setLandPrepFee(25000000);
      setShippingFee(0);
      setOtherInstallationFee(0);
      setPermitFee(0);
      setRestorationProvision(0);
      setResidualValue(0);
    } else if (nextCat === 'BUILDING') {
      setPermitFee(15000000);
      setNotaryFee(5000000);
      setLandPrepFee(0);
      setShippingFee(0);
      setOtherInstallationFee(0);
      setRestorationProvision(0);
      setUsefulLifeYears(20);
      setResidualValue(25000000);
    } else if (nextCat === 'NATURAL_RESOURCE') {
      setPermitFee(15000000);
      setRestorationProvision(15000000);
      setNotaryFee(0);
      setLandPrepFee(0);
      setShippingFee(0);
      setOtherInstallationFee(0);
      setTotalEstimatedHoursOrUnits(50000);
      setResidualValue(20000000);
    } else if (nextCat === 'INTANGIBLE') {
      setNotaryFee(4000000);
      setPermitFee(6000000);
      setLandPrepFee(0);
      setShippingFee(0);
      setOtherInstallationFee(0);
      setRestorationProvision(0);
      setUsefulLifeYears(6);
      setResidualValue(0);
    } else {
      setNotaryFee(0);
      setPermitFee(0);
      setLandPrepFee(0);
      setShippingFee(3500000);
      setOtherInstallationFee(1500000);
      setRestorationProvision(0);
      setUsefulLifeYears(5);
      setResidualValue(5000000);
    }
  };

  const totalAssetCost = useMemo(() => {
    const lp = category === 'LAND' ? Math.max(0, landPrepFee) : 0;
    const rst = category === 'NATURAL_RESOURCE' ? Math.max(0, restorationProvision) : 0;
    return (
      Math.max(0, basePurchasePrice) +
      Math.max(0, notaryFee) +
      Math.max(0, permitFee) +
      Math.max(0, shippingFee) +
      lp +
      Math.max(0, otherInstallationFee) +
      rst
    );
  }, [
    category,
    basePurchasePrice,
    notaryFee,
    permitFee,
    shippingFee,
    landPrepFee,
    otherInstallationFee,
    restorationProvision,
  ]);

  const assetAccountLabel = useMemo(() => {
    switch (category) {
      case 'LAND':
        return '1-2001 · Tanah';
      case 'BUILDING':
        return '1-2002 · Gedung dan Bangunan';
      case 'EQUIPMENT':
        return '1-2004 · Peralatan dan Mesin';
      case 'OFFICE_EQUIPMENT':
        return '1-2006 · Perlengkapan Kantor (Aset Tetap)';
      case 'NATURAL_RESOURCE':
        return '1-2201 · Aset Sumber Daya Alam';
      case 'INTANGIBLE':
        return '1-2301 · Aset Tak Berwujud';
    }
  }, [category]);

  const fundingLabel =
    paymentSource === 'CASH'
      ? '1-1001 · Kas Tunai'
      : paymentSource === 'BANK'
      ? '1-1002 · Rekening Bank BCA'
      : '2-1003 · Utang Pembelian Aset Tetap';

  const cashOrPayableAmount =
    totalAssetCost - (category === 'NATURAL_RESOURCE' ? Math.max(0, restorationProvision) : 0);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    try {
      const res = erpService.procureAsset({
        assetCode: assetCode.trim() || undefined,
        name,
        category,
        depreciationMethod: effectiveMethod,
        acquisitionDate,
        basePurchasePrice,
        capitalizedCosts: {
          notaryFee,
          permitFee,
          shippingFee,
          landPrepFee: category === 'LAND' ? landPrepFee : 0,
          otherInstallationFee,
          restorationProvision: category === 'NATURAL_RESOURCE' ? restorationProvision : 0,
        },
        residualValue: category === 'LAND' ? totalAssetCost : residualValue,
        usefulLifeYears,
        totalEstimatedHoursOrUnits,
        paymentSource,
        insurance3YearPremium: includeInsurance3Yr ? insurance3YearPremium : 0,
        insurancePaymentSource,
      });
      setName('');
      setAssetCode('');
      onSuccess(res.asset.id);
      onClose();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan pengadaan aset.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 max-w-3xl w-full shadow-2xl overflow-hidden my-6">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Building2 className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {language === 'id'
                  ? 'Pengadaan & Pengakuan Awal Aset Baru'
                  : 'New Asset Procurement & Initial Recognition'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {language === 'id'
                  ? 'Komponen biaya langsung dikapitalisasi ke aset; asuransi 3 tahun dicatat dibayar di muka.'
                  : 'Direct acquisition costs capitalize into asset cost; 3-year insurance records as prepaid asset.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          {errorMsg && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 font-medium">
              {errorMsg}
            </div>
          )}

          {/* Category & Basic Identity */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {language === 'id' ? 'Kategori Aset' : 'Asset Category'}
              </label>
              <select
                value={category}
                onChange={(e) => handleCategoryChange(e.target.value as AssetCategory)}
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-semibold"
              >
                <option value="LAND">{language === 'id' ? 'Plant Asset — Tanah' : 'Plant Asset — Land'}</option>
                <option value="BUILDING">{language === 'id' ? 'Plant Asset — Gedung & Bangunan' : 'Plant Asset — Buildings'}</option>
                <option value="EQUIPMENT">{language === 'id' ? 'Plant Asset — Peralatan & Mesin' : 'Plant Asset — Equipment'}</option>
                <option value="OFFICE_EQUIPMENT">{language === 'id' ? 'Plant Asset — Perlengkapan Kantor' : 'Plant Asset — Office Equipment'}</option>
                <option value="NATURAL_RESOURCE">{language === 'id' ? 'Natural Resources (SDA)' : 'Natural Resources'}</option>
                <option value="INTANGIBLE">{language === 'id' ? 'Aset Tak Berwujud' : 'Intangible Asset'}</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {language === 'id' ? 'Nama Aset' : 'Asset Name'}
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={
                  category === 'LAND'
                    ? 'Contoh: Tanah Ekspansi Gudang Timur'
                    : category === 'NATURAL_RESOURCE'
                    ? 'Contoh: Hak Tambang Karet & Silika'
                    : category === 'INTANGIBLE'
                    ? 'Contoh: Lisensi ERP & Paten Desain'
                    : 'Contoh: Mesin Jahit Sol Otomatis Seri X'
                }
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  {language === 'id' ? 'Kode Aset' : 'Asset Code'}
                </label>
                <input
                  type="text"
                  value={assetCode}
                  onChange={(e) => setAssetCode(e.target.value)}
                  placeholder="Auto"
                  className="w-full px-2.5 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  {language === 'id' ? 'Tgl Perolehan' : 'Acq. Date'}
                </label>
                <input
                  type="date"
                  value={acquisitionDate}
                  onChange={(e) => setAcquisitionDate(e.target.value)}
                  className="w-full px-2 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>
            </div>
          </div>

          {/* Cost Components Grid */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                {language === 'id'
                  ? 'Komponen Biaya Perolehan (Kapitalisasi ke Nilai Aset)'
                  : 'Acquisition Cost Components (Capitalized)'}
              </span>
              <span className="text-xs font-mono font-bold text-blue-700 dark:text-blue-400">
                Total: {formatCurrency(totalAssetCost)}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                  {language === 'id' ? 'Harga Beli / Akuisisi Dasar (Rp)' : 'Base Purchase Price'}
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={basePurchasePrice}
                  onChange={(e) => setBasePurchasePrice(Number(e.target.value) || 0)}
                  className="w-full px-3 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                  {language === 'id' ? 'Beban Notaris (Kapitalisasi)' : 'Notary Fee (Cap.)'}
                </label>
                <input
                  type="number"
                  min={0}
                  value={notaryFee}
                  onChange={(e) => setNotaryFee(Number(e.target.value) || 0)}
                  className="w-full px-3 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                  {language === 'id' ? 'Beban Perijinan Awal (Kapitalisasi)' : 'Permit / Reg. Fee (Cap.)'}
                </label>
                <input
                  type="number"
                  min={0}
                  value={permitFee}
                  onChange={(e) => setPermitFee(Number(e.target.value) || 0)}
                  className="w-full px-3 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                  {language === 'id' ? 'Beban Pengiriman (Kapitalisasi)' : 'Shipping / Freight-in (Cap.)'}
                </label>
                <input
                  type="number"
                  min={0}
                  value={shippingFee}
                  onChange={(e) => setShippingFee(Number(e.target.value) || 0)}
                  className="w-full px-3 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                  {language === 'id' ? 'Biaya Instalasi / Uji Coba' : 'Installation & Testing'}
                </label>
                <input
                  type="number"
                  min={0}
                  value={otherInstallationFee}
                  onChange={(e) => setOtherInstallationFee(Number(e.target.value) || 0)}
                  className="w-full px-3 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              {category === 'LAND' && (
                <div>
                  <label className="block text-[11px] font-semibold text-amber-700 dark:text-amber-400 mb-1">
                    {language === 'id' ? 'Beban Pengolahan Tanah Siap Pakai' : 'Land Prep / Clearing Cost'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={landPrepFee}
                    onChange={(e) => setLandPrepFee(Number(e.target.value) || 0)}
                    className="w-full px-3 py-1.5 text-xs font-mono bg-amber-50/50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
              )}

              {category === 'NATURAL_RESOURCE' && (
                <div>
                  <label className="block text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 mb-1">
                    {language === 'id' ? 'Provisi Restorasi Lingkungan (ARO)' : 'Restoration Provision (ARO)'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={restorationProvision}
                    onChange={(e) => setRestorationProvision(Number(e.target.value) || 0)}
                    className="w-full px-3 py-1.5 text-xs font-mono bg-emerald-50/50 dark:bg-emerald-950/30 border border-emerald-300 dark:border-emerald-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Depreciation / Depletion / Amortization Parameters */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <span className="block text-xs font-bold text-slate-800 dark:text-slate-200">
              {language === 'id'
                ? 'Kebijakan Penyusutan / Deplesi / Amortisasi & Sumber Dana'
                : 'Depreciation / Depletion / Amortization & Funding'}
            </span>

            {category === 'LAND' ? (
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300 flex items-start gap-2">
                <Info className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                <span>
                  {language === 'id'
                    ? 'Aturan PSAK 16: Tanah memiliki masa manfaat tidak terbatas sehingga TIDAK DISUSUTKAN. Seluruh beban notaris dan pengolahan tanah agar siap pakai tetap melekat pada Nilai Tanah.'
                    : 'PSAK 16 / IAS 16 Rule: Land has an indefinite useful life and is NOT depreciated. Notary and land-prep costs remain capitalized in Land.'}
                </span>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                    {language === 'id' ? 'Metode Alokasi' : 'Method'}
                  </label>
                  {category === 'NATURAL_RESOURCE' ? (
                    <div className="px-3 py-2 text-xs font-semibold bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200">
                      {language === 'id' ? 'Deplesi Unit (Ton/m³)' : 'Unit Depletion'}
                    </div>
                  ) : category === 'INTANGIBLE' ? (
                    <div className="px-3 py-2 text-xs font-semibold bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200">
                      {language === 'id' ? 'Amortisasi Garis Lurus' : 'Straight-Line Amortization'}
                    </div>
                  ) : (
                    <select
                      value={effectiveMethod}
                      onChange={(e) => setDepreciationMethod(e.target.value as DepreciationMethod)}
                      className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-medium"
                    >
                      <option value="STRAIGHT_LINE">
                        {language === 'id' ? 'Garis Lurus (Straight-Line)' : 'Straight-Line'}
                      </option>
                      <option value="WORKING_HOURS">
                        {language === 'id' ? 'Jam Pemakaian (Working Hours)' : 'Working Hours'}
                      </option>
                      <option value="DOUBLE_DECLINING">
                        {language === 'id' ? 'Dipercepat — Saldo Menurun Ganda (DDB)' : 'Accelerated — Double Declining'}
                      </option>
                      <option value="SUM_OF_YEARS">
                        {language === 'id' ? 'Dipercepat — Jumlah Angka Tahun (SYD)' : 'Accelerated — Sum of Years'}
                      </option>
                    </select>
                  )}
                </div>

                {effectiveMethod === 'WORKING_HOURS' || effectiveMethod === 'DEPLETION' ? (
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                      {effectiveMethod === 'DEPLETION'
                        ? language === 'id'
                          ? 'Estimasi Cadangan (Ton)'
                          : 'Estimated Reserves (Ton)'
                        : language === 'id'
                        ? 'Total Estimasi Jam Pakai'
                        : 'Total Estimated Hours'}
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={totalEstimatedHoursOrUnits}
                      onChange={(e) => setTotalEstimatedHoursOrUnits(Number(e.target.value) || 1)}
                      className="w-full px-3 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                      {language === 'id' ? 'Umur Manfaat (Tahun)' : 'Useful Life (Years)'}
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={50}
                      value={usefulLifeYears}
                      onChange={(e) => setUsefulLifeYears(Number(e.target.value) || 1)}
                      className="w-full px-3 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                    {language === 'id' ? 'Estimasi Nilai Residu (Rp)' : 'Salvage / Residual Value'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={residualValue}
                    onChange={(e) => setResidualValue(Number(e.target.value) || 0)}
                    className="w-full px-3 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                  {language === 'id' ? 'Metode Pembayaran Pengadaan' : 'Acquisition Payment'}
                </label>
                <select
                  value={paymentSource}
                  onChange={(e) => setPaymentSource(e.target.value as 'CASH' | 'BANK' | 'CREDIT')}
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-medium"
                >
                  <option value="BANK">{language === 'id' ? 'Transfer Bank BCA (1-1002)' : 'Bank Transfer (1-1002)'}</option>
                  <option value="CASH">{language === 'id' ? 'Kas Tunai (1-1001)' : 'Cash (1-1001)'}</option>
                  <option value="CREDIT">{language === 'id' ? 'Kredit / Utang Pembelian Aset (2-1003)' : 'Credit / Asset Payable (2-1003)'}</option>
                </select>
              </div>

              <div className="flex flex-col justify-end">
                <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer py-2">
                  <input
                    type="checkbox"
                    checked={includeInsurance3Yr}
                    onChange={(e) => setIncludeInsurance3Yr(e.target.checked)}
                    className="rounded border-slate-300 text-blue-600"
                  />
                  <span>
                    {language === 'id'
                      ? 'Sekaligus Bayar Polis Asuransi 3 Tahun (Dibayar Di Muka)'
                      : 'Include 3-Year Prepaid Insurance Policy'}
                  </span>
                </label>
              </div>
            </div>

            {includeInsurance3Yr && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                    {language === 'id'
                      ? 'Total Premi Asuransi 3 Tahun / 36 Bulan (Rp)'
                      : '3-Year Insurance Premium (Total)'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={insurance3YearPremium}
                    onChange={(e) => setInsurance3YearPremium(Number(e.target.value) || 0)}
                    className="w-full px-3 py-1.5 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 block">
                    {language === 'id'
                      ? `Bukan kapitalisasi aset · Beban tahunan: ${formatCurrency(insurance3YearPremium / 3)}/thn`
                      : `Not capitalized into asset · Annual expense: ${formatCurrency(insurance3YearPremium / 3)}/yr`}
                  </span>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                    {language === 'id' ? 'Sumber Dana Premi Asuransi' : 'Insurance Funding'}
                  </label>
                  <select
                    value={insurancePaymentSource}
                    onChange={(e) => setInsurancePaymentSource(e.target.value as 'CASH' | 'BANK')}
                    className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  >
                    <option value="BANK">Bank BCA (1-1002)</option>
                    <option value="CASH">Kas Tunai (1-1001)</option>
                  </select>
                </div>
              </div>
            )}
          </div>

          {/* Real-time Double-Entry Journal Preview */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>
                {language === 'id'
                  ? 'Pratinjau Jurnal Otomatis (Debit = Kredit):'
                  : 'Automatic Double-Entry Preview:'}
              </span>
            </div>
            <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-700">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                  <tr>
                    <th className="py-1.5 px-3 font-semibold">{language === 'id' ? 'Akun' : 'Account'}</th>
                    <th className="py-1.5 px-3 text-right font-semibold">Debit</th>
                    <th className="py-1.5 px-3 text-right font-semibold">Kredit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono">
                  <tr>
                    <td className="py-1.5 px-3 font-sans font-semibold text-slate-900 dark:text-white">
                      {assetAccountLabel}
                    </td>
                    <td className="py-1.5 px-3 text-right">{formatCurrency(totalAssetCost)}</td>
                    <td className="py-1.5 px-3 text-right">-</td>
                  </tr>
                  <tr>
                    <td className="py-1.5 px-3 pl-6 font-sans text-slate-600 dark:text-slate-400">
                      {fundingLabel}
                    </td>
                    <td className="py-1.5 px-3 text-right">-</td>
                    <td className="py-1.5 px-3 text-right">{formatCurrency(cashOrPayableAmount)}</td>
                  </tr>
                  {category === 'NATURAL_RESOURCE' && restorationProvision > 0 && (
                    <tr>
                      <td className="py-1.5 px-3 pl-6 font-sans text-slate-600 dark:text-slate-400">
                        2-2001 · Provisi Restorasi Lingkungan (ARO)
                      </td>
                      <td className="py-1.5 px-3 text-right">-</td>
                      <td className="py-1.5 px-3 text-right">{formatCurrency(restorationProvision)}</td>
                    </tr>
                  )}
                  {includeInsurance3Yr && insurance3YearPremium > 0 && (
                    <>
                      <tr>
                        <td className="py-1.5 px-3 font-sans font-semibold text-slate-900 dark:text-white">
                          1-1005 · Asuransi Dibayar Di Muka (3 Tahun)
                        </td>
                        <td className="py-1.5 px-3 text-right">{formatCurrency(insurance3YearPremium)}</td>
                        <td className="py-1.5 px-3 text-right">-</td>
                      </tr>
                      <tr>
                        <td className="py-1.5 px-3 pl-6 font-sans text-slate-600 dark:text-slate-400">
                          {insurancePaymentSource === 'BANK' ? '1-1002 · Rekening Bank BCA' : '1-1001 · Kas Tunai'}
                        </td>
                        <td className="py-1.5 px-3 text-right">-</td>
                        <td className="py-1.5 px-3 text-right">{formatCurrency(insurance3YearPremium)}</td>
                      </tr>
                    </>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
            >
              {language === 'id' ? 'Batal' : 'Cancel'}
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
            >
              {language === 'id' ? 'Simpan Pengadaan & Posting Jurnal' : 'Save Asset & Post Journal'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
