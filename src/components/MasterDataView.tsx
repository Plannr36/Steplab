import React, { useMemo, useState } from 'react';
import {
  Database,
  Building2,
  Package,
  Users,
  Search,
  Plus,
  X,
  Check,
  AlertTriangle,
  CheckCircle2,
  ShoppingCart,
  PlusCircle,
} from 'lucide-react';
import { CustomerTier, ERPData, ValuationMethod } from '../types/erp';
import { erpService } from '../services/erpStore';
import { useApp } from '../context/AppContext';

interface MasterDataViewProps {
  data: ERPData;
  onRefreshData: () => void;
  onOpenRestock: () => void;
  onAddProductToPOS?: (productId: string) => void;
  onAddServiceToPOS?: (serviceId: string) => void;
}

type MasterTab = 'VENDORS' | 'INVENTORY' | 'CUSTOMERS';

export const MasterDataView: React.FC<MasterDataViewProps> = ({
  data,
  onRefreshData,
  onOpenRestock,
  onAddProductToPOS,
  onAddServiceToPOS,
}) => {
  const { formatCurrency, language } = useApp();

  const [activeTab, setActiveTab] = useState<MasterTab>('VENDORS');
  const [searchTerm, setSearchTerm] = useState('');
  const [valuationFilter, setValuationFilter] = useState<'ALL' | ValuationMethod>('ALL');
  const [customerTierFilter, setCustomerTierFilter] = useState<'ALL' | CustomerTier>('ALL');
  const [vendorTermFilter, setVendorTermFilter] = useState<'ALL' | 'DISCOUNT' | 'NET' | 'COD'>('ALL');
  const [toast, setToast] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Add Vendor Modal State
  const [isVendorModalOpen, setIsVendorModalOpen] = useState(false);
  const [vCode, setVCode] = useState('');
  const [vName, setVName] = useState('');
  const [vCategory, setVCategory] = useState('');
  const [vAddress, setVAddress] = useState('');
  const [vPhone, setVPhone] = useState('');
  const [vTerms, setVTerms] = useState('2/10, n/30');
  const [vCreditDays, setVCreditDays] = useState('30');
  const [vDiscPct, setVDiscPct] = useState('2');
  const [vDiscDays, setVDiscDays] = useState('10');

  // Add Item / Service Modal State
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [itemKind, setItemKind] = useState<'GOODS' | 'SERVICE'>('GOODS');
  const [iCode, setICode] = useState('');
  const [iName, setIName] = useState('');
  const [iCategory, setICategory] = useState('Sneakers');
  const [iUnit, setIUnit] = useState('Pasang');
  const [iMethod, setIMethod] = useState<ValuationMethod>('FIFO');
  const [iInitCost, setIInitCost] = useState('250000');
  const [iSellPrice, setISellPrice] = useState('450000');
  const [iMinStock, setIMinStock] = useState('5');
  const [iMaterial, setIMaterial] = useState('');
  const [iDuration, setIDuration] = useState('2-3 Hari Kerja');

  // Add Customer Modal State
  const [isCustomerModalOpen, setIsCustomerModalOpen] = useState(false);
  const [cCode, setCCode] = useState('');
  const [cName, setCName] = useState('');
  const [cTier, setCTier] = useState<CustomerTier>('RETAIL');
  const [cAddress, setCAddress] = useState('');
  const [cPhone, setCPhone] = useState('');
  const [cCreditLimit, setCCreditLimit] = useState('5000000');

  const [modalError, setModalError] = useState<string | null>(null);

  const vendors = useMemo(() => data.vendors || [], [data.vendors]);
  const services = useMemo(() => data.services || [], [data.services]);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToast({ text, type });
    setTimeout(() => setToast(null), 3500);
  };

  // Live stock & value per product
  const stockSummaryMap = useMemo(() => {
    const map: Record<string, { qty: number; bookValue: number }> = {};
    for (const p of data.products) {
      const batches = data.inventoryBatches.filter((b) => b.productId === p.id && b.qtyRemaining > 0);
      map[p.id] = {
        qty: batches.reduce((s, b) => s + b.qtyRemaining, 0),
        bookValue: batches.reduce((s, b) => s + b.qtyRemaining * b.unitCost, 0),
      };
    }
    return map;
  }, [data.products, data.inventoryBatches]);

  // Live open AR exposure per customer
  const customerOpenArMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const ar of data.receivables || []) {
      const rem = erpService.getReceivableRemaining(ar);
      if (rem > 0) {
        map[ar.customerId] = (map[ar.customerId] || 0) + rem;
      }
    }
    return map;
  }, [data.receivables]);

  const unifiedInventoryRows = useMemo(() => {
    const goodsRows = data.products.map((p) => {
      const st = stockSummaryMap[p.id] || { qty: 0, bookValue: 0 };
      const method: ValuationMethod = p.valuationMethod || 'FIFO';
      const initialCost =
        p.initialCost ??
        (data.inventoryBatches.find((b) => b.productId === p.id)?.unitCost || Math.round(p.defaultPrice * 0.6));
      const initialStock = p.initialStock ?? st.qty;
      return {
        id: p.id,
        kind: 'PRODUCT' as const,
        code: p.itemCode || p.sku,
        sku: p.sku,
        name: p.name,
        category: p.category,
        unit: p.unit,
        valuationMethod: method,
        initialCost,
        sellingPrice: p.defaultPrice,
        initialStock,
        currentStock: st.qty,
        bookValue: st.bookValue,
        material: p.material || '-',
      };
    });

    const serviceRows = services.map((s) => ({
      id: s.id,
      kind: 'SERVICE' as const,
      code: s.code,
      sku: s.code,
      name: language === 'en' ? s.nameEn : s.name,
      category: s.category,
      unit: language === 'id' ? 'Layanan' : 'Service',
      valuationMethod: 'NON_STOCK' as ValuationMethod,
      initialCost: 0,
      sellingPrice: s.price,
      initialStock: 0,
      currentStock: 0,
      bookValue: 0,
      material: language === 'en' ? s.durationEstimateEn : s.durationEstimate,
    }));

    return [...goodsRows, ...serviceRows];
  }, [data.products, data.inventoryBatches, services, stockSummaryMap, language]);

  const filteredVendors = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return vendors.filter((v) => {
      const matchesQ =
        !q ||
        v.code.toLowerCase().includes(q) ||
        v.name.toLowerCase().includes(q) ||
        v.category.toLowerCase().includes(q) ||
        v.address.toLowerCase().includes(q);
      const matchesTerm =
        vendorTermFilter === 'ALL' ||
        (vendorTermFilter === 'DISCOUNT' && (v.defaultDiscountPct || 0) > 0) ||
        (vendorTermFilter === 'NET' && (v.defaultCreditDays || 0) > 0 && (v.defaultDiscountPct || 0) === 0) ||
        (vendorTermFilter === 'COD' && (v.defaultCreditDays || 0) === 0);
      return matchesQ && matchesTerm;
    });
  }, [vendors, searchTerm, vendorTermFilter]);

  const filteredInventory = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return unifiedInventoryRows.filter((item) => {
      const matchesQ =
        !q ||
        item.code.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      const matchesMethod = valuationFilter === 'ALL' || item.valuationMethod === valuationFilter;
      return matchesQ && matchesMethod;
    });
  }, [unifiedInventoryRows, searchTerm, valuationFilter]);

  const filteredCustomers = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return data.customers.filter((c) => {
      const tier: CustomerTier = c.customerTier || (c.type === 'COMMUNITY' ? 'GROSIR' : 'RETAIL');
      const matchesQ =
        !q ||
        (c.code || c.id).toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        (c.address || '').toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q);
      const matchesTier = customerTierFilter === 'ALL' || tier === customerTierFilter;
      return matchesQ && matchesTier;
    });
  }, [data.customers, searchTerm, customerTierFilter]);

  const getMethodLabel = (m: ValuationMethod) => {
    switch (m) {
      case 'FIFO':
        return 'FIFO';
      case 'MOVING_AVERAGE':
        return 'Moving Average';
      case 'SELECTIVE':
        return 'Selective';
      case 'NON_STOCK':
        return language === 'id' ? 'Non-Stok (Jasa)' : 'Non-Stock (Service)';
    }
  };

  const getMethodBadgeStyle = (m: ValuationMethod) => {
    switch (m) {
      case 'FIFO':
        return 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800';
      case 'MOVING_AVERAGE':
        return 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800';
      case 'SELECTIVE':
        return 'bg-violet-50 dark:bg-violet-950/50 text-violet-700 dark:text-violet-300 border-violet-200 dark:border-violet-800';
      case 'NON_STOCK':
        return 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800';
    }
  };

  const handleSaveVendor = (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    if (!vName.trim() || !vCategory.trim() || !vAddress.trim() || !vPhone.trim()) {
      setModalError(language === 'id' ? 'Semua data wajib vendor harus diisi.' : 'All required vendor fields must be filled.');
      return;
    }
    try {
      const created = erpService.addVendor({
        code: vCode.trim() || undefined,
        name: vName.trim(),
        category: vCategory.trim(),
        address: vAddress.trim(),
        phone: vPhone.trim(),
        paymentTerms: vTerms.trim() || 'n/30',
        defaultCreditDays: Math.max(0, parseInt(vCreditDays, 10) || 0),
        defaultDiscountPct: Math.max(0, parseFloat(vDiscPct) || 0),
        defaultDiscountDays: Math.max(0, parseInt(vDiscDays, 10) || 0),
      });
      onRefreshData();
      setIsVendorModalOpen(false);
      setVCode('');
      setVName('');
      setVCategory('');
      setVAddress('');
      setVPhone('');
      showToast(
        language === 'id'
          ? `Vendor "${created.name}" (${created.code}) berhasil ditambahkan.`
          : `Vendor "${created.name}" (${created.code}) added.`
      );
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Gagal menyimpan vendor.');
    }
  };

  const handleSaveItem = (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    if (!iName.trim()) {
      setModalError(language === 'id' ? 'Nama item/jasa wajib diisi.' : 'Item/service name is required.');
      return;
    }
    const sellPrice = Math.max(0, parseFloat(iSellPrice) || 0);
    if (sellPrice <= 0) {
      setModalError(language === 'id' ? 'Harga jual harus lebih besar dari 0.' : 'Selling price must be greater than 0.');
      return;
    }
    try {
      if (itemKind === 'SERVICE') {
        const created = erpService.addService({
          code: iCode.trim() || undefined,
          name: iName.trim(),
          category: iCategory.trim() || 'Jasa Perawatan Sepatu',
          price: sellPrice,
          durationEstimate: iDuration.trim() || '2-3 Hari Kerja',
          suitableMaterials: iMaterial.trim() || 'Semua bahan alas kaki',
        });
        onRefreshData();
        setIsItemModalOpen(false);
        setICode('');
        setIName('');
        showToast(
          language === 'id'
            ? `Layanan jasa "${created.name}" (${created.code}) ditambahkan ke katalog.`
            : `Service "${created.name}" (${created.code}) added.`
        );
      } else {
        const created = erpService.addProduct({
          itemCode: iCode.trim() || undefined,
          sku: iCode.trim() || undefined,
          name: iName.trim(),
          category: iCategory.trim() || 'Sneakers',
          unit: iUnit.trim() || 'Pasang',
          valuationMethod: iMethod === 'NON_STOCK' ? 'FIFO' : iMethod,
          initialCost: Math.max(0, parseFloat(iInitCost) || 0),
          initialStock: 0,
          defaultPrice: sellPrice,
          minStockAlert: Math.max(0, parseInt(iMinStock, 10) || 5),
          material: iMaterial.trim() || undefined,
        });
        onRefreshData();
        setIsItemModalOpen(false);
        setICode('');
        setIName('');
        showToast(
          language === 'id'
            ? `Item "${created.name}" (${created.itemCode || created.sku}) didaftarkan. Gunakan Restock untuk menambah saldo batch awal.`
            : `Item "${created.name}" registered. Use Restock to record initial batch purchase.`
        );
      }
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Gagal menyimpan item.');
    }
  };

  const handleSaveCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    if (!cName.trim()) {
      setModalError(language === 'id' ? 'Nama pelanggan wajib diisi.' : 'Customer name is required.');
      return;
    }
    try {
      const created = erpService.addCustomer({
        code: cCode.trim() || undefined,
        name: cName.trim(),
        customerTier: cTier,
        address: cAddress.trim() || '-',
        phone: cPhone.trim() || '-',
        creditLimit: Math.max(0, parseFloat(cCreditLimit) || 0),
      });
      onRefreshData();
      setIsCustomerModalOpen(false);
      setCCode('');
      setCName('');
      setCAddress('');
      setCPhone('');
      showToast(
        language === 'id'
          ? `Customer "${created.name}" (${created.code}) berhasil ditambahkan.`
          : `Customer "${created.name}" (${created.code}) added.`
      );
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Gagal menyimpan customer.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-neutral-200 dark:border-neutral-800">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-black uppercase text-neutral-900 dark:text-white tracking-tight flex items-center gap-2">
            <Database className="w-5 h-5 text-[#ED1C24]" />
            <span>{language === 'id' ? 'Master Data Vendor, Inventory & Customer' : 'Master Data Management'}</span>
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
            <span className="font-mono font-semibold text-neutral-800 dark:text-neutral-200">{vendors.length}</span> Vendor
            {' · '}
            <span className="font-mono font-semibold text-neutral-800 dark:text-neutral-200">
              {unifiedInventoryRows.length}
            </span>{' '}
            {language === 'id' ? 'Item Barang & Jasa' : 'Goods & Services'} ({data.products.length}{' '}
            {language === 'id' ? 'Barang' : 'Goods'}, {services.length}{' '}
            {language === 'id' ? 'Jasa' : 'Services'})
            {' · '}
            <span className="font-mono font-semibold text-neutral-800 dark:text-neutral-200">
              {data.customers.length}
            </span>{' '}
            Customer
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeTab === 'VENDORS' && (
            <button
              type="button"
              onClick={() => {
                setModalError(null);
                setIsVendorModalOpen(true);
              }}
              className="px-3.5 py-2 text-xs font-bold bg-[#ED1C24] hover:bg-[#C81018] text-white rounded-xl transition-colors inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{language === 'id' ? 'Tambah Vendor' : 'Add Vendor'}</span>
            </button>
          )}
          {activeTab === 'INVENTORY' && (
            <>
              <button
                type="button"
                onClick={() => {
                  setModalError(null);
                  setIsItemModalOpen(true);
                }}
                className="px-3.5 py-2 text-xs font-bold bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 hover:bg-neutral-800 dark:hover:bg-white rounded-xl transition-colors inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{language === 'id' ? 'Daftar Item / Jasa' : 'Register Item / Service'}</span>
              </button>
              <button
                type="button"
                onClick={onOpenRestock}
                className="px-3.5 py-2 text-xs font-bold bg-[#ED1C24] hover:bg-[#C81018] text-white rounded-xl transition-colors inline-flex items-center gap-1.5 cursor-pointer"
              >
                <PlusCircle className="w-4 h-4" />
                <span>{language === 'id' ? 'Restock / Beli Batch' : 'Restock / Purchase'}</span>
              </button>
            </>
          )}
          {activeTab === 'CUSTOMERS' && (
            <button
              type="button"
              onClick={() => {
                setModalError(null);
                setIsCustomerModalOpen(true);
              }}
              className="px-3.5 py-2 text-xs font-bold bg-[#ED1C24] hover:bg-[#C81018] text-white rounded-xl transition-colors inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{language === 'id' ? 'Tambah Customer' : 'Add Customer'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Sub Tabs & Search Filter Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-neutral-100 dark:bg-neutral-800 rounded-xl w-fit">
          <button
            type="button"
            onClick={() => setActiveTab('VENDORS')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'VENDORS'
                ? 'bg-white dark:bg-neutral-700 text-neutral-900 dark:text-white shadow-xs'
                : 'text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white'
            }`}
          >
            <Building2 className="w-3.5 h-3.5 text-[#ED1C24]" />
            <span>Vendor / Supplier ({vendors.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('INVENTORY')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'INVENTORY'
                ? 'bg-white dark:bg-neutral-700 text-neutral-900 dark:text-white shadow-xs'
                : 'text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white'
            }`}
          >
            <Package className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            <span>
              {language === 'id' ? 'Inventory Barang & Jasa' : 'Inventory & Services'} ({unifiedInventoryRows.length})
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('CUSTOMERS')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'CUSTOMERS'
                ? 'bg-white dark:bg-neutral-700 text-neutral-900 dark:text-white shadow-xs'
                : 'text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white'
            }`}
          >
            <Users className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Customer / Pelanggan ({data.customers.length})</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 top-2.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={
                activeTab === 'VENDORS'
                  ? language === 'id'
                    ? 'Cari kode, vendor, kategori...'
                    : 'Search code, vendor, category...'
                  : activeTab === 'INVENTORY'
                  ? language === 'id'
                    ? 'Cari kode, item, kategori...'
                    : 'Search code, item, category...'
                  : language === 'id'
                  ? 'Cari kode, customer, telepon...'
                  : 'Search code, customer, phone...'
              }
              className="pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-white focus:outline-none focus:border-neutral-900 dark:focus:border-neutral-400 w-56"
            />
          </div>

          {activeTab === 'VENDORS' && (
            <select
              value={vendorTermFilter}
              onChange={(e) => setVendorTermFilter(e.target.value as typeof vendorTermFilter)}
              className="text-xs bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-lg px-2.5 py-1.5 text-neutral-700 dark:text-neutral-200 font-medium"
            >
              <option value="ALL">{language === 'id' ? 'Semua Termin' : 'All Terms'}</option>
              <option value="DISCOUNT">{language === 'id' ? 'Dengan Diskon Termin' : 'With Term Discount'}</option>
              <option value="NET">{language === 'id' ? 'Kredit Reguler (n/Hari)' : 'Regular Net Credit'}</option>
              <option value="COD">{language === 'id' ? 'Tunai / COD' : 'Cash / COD'}</option>
            </select>
          )}

          {activeTab === 'INVENTORY' && (
            <select
              value={valuationFilter}
              onChange={(e) => setValuationFilter(e.target.value as typeof valuationFilter)}
              className="text-xs bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-lg px-2.5 py-1.5 text-neutral-700 dark:text-neutral-200 font-medium"
            >
              <option value="ALL">{language === 'id' ? 'Semua Metode' : 'All Methods'}</option>
              <option value="FIFO">FIFO</option>
              <option value="MOVING_AVERAGE">Moving Average</option>
              <option value="SELECTIVE">Selective</option>
              <option value="NON_STOCK">{language === 'id' ? 'Non-Stok (Jasa)' : 'Non-Stock (Service)'}</option>
            </select>
          )}

          {activeTab === 'CUSTOMERS' && (
            <select
              value={customerTierFilter}
              onChange={(e) => setCustomerTierFilter(e.target.value as typeof customerTierFilter)}
              className="text-xs bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-lg px-2.5 py-1.5 text-neutral-700 dark:text-neutral-200 font-medium"
            >
              <option value="ALL">{language === 'id' ? 'Semua Tipe' : 'All Tiers'}</option>
              <option value="RETAIL">Retail</option>
              <option value="GROSIR">Grosir</option>
              <option value="JASA">Jasa</option>
            </select>
          )}
        </div>
      </div>

      {/* TAB 1: VENDORS TABLE */}
      {activeTab === 'VENDORS' && (
        <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse min-w-[820px]">
              <thead>
                <tr className="bg-neutral-50 dark:bg-neutral-800/80 text-neutral-600 dark:text-neutral-300 font-semibold border-b border-neutral-200 dark:border-neutral-700 text-[11px] uppercase tracking-wider">
                  <th className="py-3 px-4">Kode Vendor</th>
                  <th className="py-3 px-4">Nama Vendor</th>
                  <th className="py-3 px-4">Kategori / Produk Utama</th>
                  <th className="py-3 px-4">Alamat</th>
                  <th className="py-3 px-4">No. Telepon</th>
                  <th className="py-3 px-4 text-center">Termin Pembayaran</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800 text-neutral-700 dark:text-neutral-300">
                {filteredVendors.map((v) => (
                  <tr key={v.id} className="hover:bg-neutral-50/80 dark:hover:bg-neutral-800/40 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-neutral-900 dark:text-white whitespace-nowrap">
                      {v.code}
                    </td>
                    <td className="py-3 px-4 font-semibold text-neutral-900 dark:text-white">
                      {v.name}
                    </td>
                    <td className="py-3 px-4 text-neutral-600 dark:text-neutral-300">{v.category}</td>
                    <td className="py-3 px-4 text-neutral-500 dark:text-neutral-400 max-w-xs">{v.address}</td>
                    <td className="py-3 px-4 font-mono tabular-nums whitespace-nowrap text-neutral-700 dark:text-neutral-300">
                      {v.phone}
                    </td>
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      <span className="inline-block px-2 py-0.5 text-[11px] font-mono font-semibold rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200">
                        {v.paymentTerms}
                      </span>
                    </td>
                  </tr>
                ))}
                {filteredVendors.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-neutral-400">
                      {language === 'id' ? 'Tidak ada vendor yang sesuai filter.' : 'No matching vendors.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: INVENTORY ITEMS (GOODS + SERVICES) TABLE */}
      {activeTab === 'INVENTORY' && (
        <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse min-w-[980px]">
              <thead>
                <tr className="bg-neutral-50 dark:bg-neutral-800/80 text-neutral-600 dark:text-neutral-300 font-semibold border-b border-neutral-200 dark:border-neutral-700 text-[11px] uppercase tracking-wider">
                  <th className="py-3 px-4">Kode Item</th>
                  <th className="py-3 px-4">Nama Item</th>
                  <th className="py-3 px-4">Kategori</th>
                  <th className="py-3 px-4">Satuan</th>
                  <th className="py-3 px-4">Metode Penilaian</th>
                  <th className="py-3 px-4 text-right">Harga Beli Awal</th>
                  <th className="py-3 px-4 text-right">Harga Jual</th>
                  <th className="py-3 px-4 text-right">Stok Awal / Kini</th>
                  <th className="py-3 px-4 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800 text-neutral-700 dark:text-neutral-300">
                {filteredInventory.map((item) => (
                  <tr key={item.id} className="hover:bg-neutral-50/80 dark:hover:bg-neutral-800/40 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-neutral-900 dark:text-white whitespace-nowrap">
                      {item.code}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-neutral-900 dark:text-white">{item.name}</div>
                      <div className="text-[11px] text-neutral-500 dark:text-neutral-400">{item.material}</div>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">{item.category}</td>
                    <td className="py-3 px-4 whitespace-nowrap">{item.unit}</td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-block px-2 py-0.5 text-[11px] font-semibold rounded-md border ${getMethodBadgeStyle(
                          item.valuationMethod
                        )}`}
                      >
                        {getMethodLabel(item.valuationMethod)}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                      {item.kind === 'SERVICE' ? '—' : formatCurrency(item.initialCost)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-neutral-900 dark:text-white whitespace-nowrap">
                      {formatCurrency(item.sellingPrice)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                      {item.kind === 'SERVICE' ? (
                        <span className="text-neutral-400">Non-Stok</span>
                      ) : (
                        <div>
                          <span className="text-neutral-500 dark:text-neutral-400">{item.initialStock}</span>
                          {' / '}
                          <span className="font-bold text-blue-700 dark:text-blue-400">{item.currentStock}</span>
                          <div className="text-[10px] text-neutral-400">{formatCurrency(item.bookValue)}</div>
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      {item.kind === 'SERVICE' ? (
                        onAddServiceToPOS && (
                          <button
                            type="button"
                            onClick={() => onAddServiceToPOS(item.id)}
                            className="px-2.5 py-1 text-[11px] font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-lg hover:bg-amber-100 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <ShoppingCart className="w-3 h-3" />
                            <span>POS</span>
                          </button>
                        )
                      ) : (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={onOpenRestock}
                            className="px-2 py-1 text-[11px] font-semibold text-neutral-700 dark:text-neutral-200 bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg hover:bg-neutral-200 dark:hover:bg-neutral-700 cursor-pointer"
                          >
                            Restock
                          </button>
                          {onAddProductToPOS && item.currentStock > 0 && (
                            <button
                              type="button"
                              onClick={() => onAddProductToPOS(item.id)}
                              className="px-2 py-1 text-[11px] font-semibold text-white bg-[#ED1C24] hover:bg-[#C81018] rounded-lg inline-flex items-center gap-1 cursor-pointer"
                            >
                              <ShoppingCart className="w-3 h-3" />
                              <span>Jual</span>
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
                {filteredInventory.length === 0 && (
                  <tr>
                    <td colSpan={9} className="py-8 text-center text-neutral-400">
                      {language === 'id' ? 'Tidak ada item inventory yang sesuai filter.' : 'No matching inventory items.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: CUSTOMERS TABLE */}
      {activeTab === 'CUSTOMERS' && (
        <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse min-w-[860px]">
              <thead>
                <tr className="bg-neutral-50 dark:bg-neutral-800/80 text-neutral-600 dark:text-neutral-300 font-semibold border-b border-neutral-200 dark:border-neutral-700 text-[11px] uppercase tracking-wider">
                  <th className="py-3 px-4">Kode Customer</th>
                  <th className="py-3 px-4">Nama Customer</th>
                  <th className="py-3 px-4">Tipe</th>
                  <th className="py-3 px-4">Alamat</th>
                  <th className="py-3 px-4">No. Telepon</th>
                  <th className="py-3 px-4 text-right">Limit Kredit &amp; Sisa Plafon</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800 text-neutral-700 dark:text-neutral-300">
                {filteredCustomers.map((c) => {
                  const tier: CustomerTier = c.customerTier || (c.type === 'COMMUNITY' ? 'GROSIR' : 'RETAIL');
                  const openAr = customerOpenArMap[c.id] || 0;
                  const limit = c.creditLimit || 0;
                  const remainingLimit = Math.max(0, limit - openAr);
                  return (
                    <tr key={c.id} className="hover:bg-neutral-50/80 dark:hover:bg-neutral-800/40 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-neutral-900 dark:text-white whitespace-nowrap">
                        {c.code || c.id}
                      </td>
                      <td className="py-3 px-4 font-semibold text-neutral-900 dark:text-white">{c.name}</td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`inline-block px-2 py-0.5 text-[11px] font-semibold rounded-md border ${
                            tier === 'GROSIR'
                              ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800'
                              : tier === 'JASA'
                              ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                              : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700'
                          }`}
                        >
                          {tier}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-neutral-500 dark:text-neutral-400 max-w-xs">{c.address || '-'}</td>
                      <td className="py-3 px-4 font-mono tabular-nums whitespace-nowrap">{c.phone}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                        <div className="font-bold text-neutral-900 dark:text-white">{formatCurrency(limit)}</div>
                        <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
                          {openAr > 0 ? (
                            <span>
                              Piutang: <b className="text-amber-600 dark:text-amber-400">{formatCurrency(openAr)}</b> · Sisa:{' '}
                              {formatCurrency(remainingLimit)}
                            </span>
                          ) : limit > 0 ? (
                            <span className="text-emerald-600 dark:text-emerald-400">Plafon Tersedia 100%</span>
                          ) : (
                            <span>Tunai / Non-Kredit</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredCustomers.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-neutral-400">
                      {language === 'id' ? 'Tidak ada customer yang sesuai filter.' : 'No matching customers.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ADD VENDOR MODAL */}
      {isVendorModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-950/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-neutral-900 rounded-2xl max-w-md w-full p-5 shadow-2xl border border-neutral-200 dark:border-neutral-800 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100 dark:border-neutral-800">
              <h3 className="text-sm font-bold text-neutral-900 dark:text-white">
                {language === 'id' ? 'Tambah Master Vendor / Supplier' : 'Add Master Vendor'}
              </h3>
              <button
                type="button"
                onClick={() => setIsVendorModalOpen(false)}
                className="p-1 text-neutral-400 hover:text-neutral-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {modalError && (
              <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-200 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{modalError}</span>
              </div>
            )}

            <form onSubmit={handleSaveVendor} className="space-y-3 text-xs">
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-semibold mb-1">Kode Vendor</label>
                  <input
                    type="text"
                    placeholder={`VND-${String(vendors.length + 1).padStart(3, '0')}`}
                    value={vCode}
                    onChange={(e) => setVCode(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 font-mono"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block font-semibold mb-1">Nama Vendor *</label>
                  <input
                    type="text"
                    required
                    value={vName}
                    onChange={(e) => setVName(e.target.value)}
                    placeholder="cth: PT Sol Sepatu Prima"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">Kategori / Produk Utama *</label>
                <input
                  type="text"
                  required
                  value={vCategory}
                  onChange={(e) => setVCategory(e.target.value)}
                  placeholder="cth: Sneakers Kanvas & Outsole Karet"
                  className="w-full px-2.5 py-1.5 rounded-lg bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Alamat *</label>
                <input
                  type="text"
                  required
                  value={vAddress}
                  onChange={(e) => setVAddress(e.target.value)}
                  placeholder="Jl. Industri No. 10, Bandung"
                  className="w-full px-2.5 py-1.5 rounded-lg bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold mb-1">No. Telepon *</label>
                  <input
                    type="text"
                    required
                    value={vPhone}
                    onChange={(e) => setVPhone(e.target.value)}
                    placeholder="022-5401-990"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Label Termin Pembayaran</label>
                  <input
                    type="text"
                    value={vTerms}
                    onChange={(e) => setVTerms(e.target.value)}
                    placeholder="2/10, n/30"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Jatuh Tempo (Hari)</label>
                  <input
                    type="number"
                    min="0"
                    value={vCreditDays}
                    onChange={(e) => setVCreditDays(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Diskon (%)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={vDiscPct}
                    onChange={(e) => setVDiscPct(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Batas Diskon (Hari)</label>
                  <input
                    type="number"
                    min="0"
                    value={vDiscDays}
                    onChange={(e) => setVDiscDays(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 font-mono"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsVendorModalOpen(false)}
                  className="px-3.5 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#ED1C24] hover:bg-[#C81018] text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>Simpan Vendor</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD INVENTORY ITEM / SERVICE MODAL */}
      {isItemModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-950/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-neutral-900 rounded-2xl max-w-md w-full p-5 shadow-2xl border border-neutral-200 dark:border-neutral-800 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100 dark:border-neutral-800">
              <h3 className="text-sm font-bold text-neutral-900 dark:text-white">
                {language === 'id' ? 'Daftar Item Inventory / Jasa Baru' : 'Register Inventory Item / Service'}
              </h3>
              <button
                type="button"
                onClick={() => setIsItemModalOpen(false)}
                className="p-1 text-neutral-400 hover:text-neutral-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1 p-1 bg-neutral-100 dark:bg-neutral-800 rounded-xl text-xs">
              <button
                type="button"
                onClick={() => setItemKind('GOODS')}
                className={`py-1.5 font-semibold rounded-lg cursor-pointer ${
                  itemKind === 'GOODS'
                    ? 'bg-white dark:bg-neutral-700 text-neutral-900 dark:text-white shadow-xs'
                    : 'text-neutral-500'
                }`}
              >
                Barang Dagang (Stok)
              </button>
              <button
                type="button"
                onClick={() => setItemKind('SERVICE')}
                className={`py-1.5 font-semibold rounded-lg cursor-pointer ${
                  itemKind === 'SERVICE'
                    ? 'bg-white dark:bg-neutral-700 text-amber-700 dark:text-amber-300 shadow-xs'
                    : 'text-neutral-500'
                }`}
              >
                Jasa Workshop (Non-Stok)
              </button>
            </div>

            {modalError && (
              <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-200 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{modalError}</span>
              </div>
            )}

            <form onSubmit={handleSaveItem} className="space-y-3 text-xs">
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-semibold mb-1">Kode Item</label>
                  <input
                    type="text"
                    value={iCode}
                    onChange={(e) => setICode(e.target.value)}
                    placeholder={itemKind === 'SERVICE' ? 'JASA-06' : 'FTW-16'}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 font-mono"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block font-semibold mb-1">Nama Item / Layanan *</label>
                  <input
                    type="text"
                    required
                    value={iName}
                    onChange={(e) => setIName(e.target.value)}
                    placeholder={itemKind === 'SERVICE' ? 'Reglue Full Outsole' : 'Sneakers Suede Retro'}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold mb-1">Kategori</label>
                  <input
                    type="text"
                    value={iCategory}
                    onChange={(e) => setICategory(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700"
                  />
                </div>
                {itemKind === 'GOODS' ? (
                  <div>
                    <label className="block font-semibold mb-1">Metode Penilaian</label>
                    <select
                      value={iMethod}
                      onChange={(e) => setIMethod(e.target.value as ValuationMethod)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700"
                    >
                      <option value="FIFO">FIFO</option>
                      <option value="MOVING_AVERAGE">Moving Average</option>
                      <option value="SELECTIVE">Selective (Per Batch)</option>
                    </select>
                  </div>
                ) : (
                  <div>
                    <label className="block font-semibold mb-1">Estimasi Pengerjaan</label>
                    <input
                      type="text"
                      value={iDuration}
                      onChange={(e) => setIDuration(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700"
                    />
                  </div>
                )}
              </div>

              {itemKind === 'GOODS' ? (
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block font-semibold mb-1">Satuan</label>
                    <select
                      value={iUnit}
                      onChange={(e) => setIUnit(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700"
                    >
                      <option value="Pasang">Pasang</option>
                      <option value="Pcs">Pcs</option>
                      <option value="Botol">Botol</option>
                      <option value="Tube">Tube</option>
                      <option value="Set">Set</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Harga Beli Ref (Rp)</label>
                    <input
                      type="number"
                      min="0"
                      value={iInitCost}
                      onChange={(e) => setIInitCost(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Harga Jual (Rp) *</label>
                    <input
                      type="number"
                      min="0"
                      value={iSellPrice}
                      onChange={(e) => setISellPrice(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 font-mono font-bold"
                    />
                  </div>
                </div>
              ) : (
                <div>
                  <label className="block font-semibold mb-1">Tarif Jasa (Rp) *</label>
                  <input
                    type="number"
                    min="0"
                    value={iSellPrice}
                    onChange={(e) => setISellPrice(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 font-mono font-bold"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <div className={itemKind === 'SERVICE' ? 'col-span-2' : ''}>
                  <label className="block font-semibold mb-1">
                    {itemKind === 'SERVICE' ? 'Cocok untuk Bahan' : 'Spesifikasi Bahan'}
                  </label>
                  <input
                    type="text"
                    value={iMaterial}
                    onChange={(e) => setIMaterial(e.target.value)}
                    placeholder="Kulit, Suede, Mesh"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700"
                  />
                </div>
                {itemKind === 'GOODS' && (
                  <div>
                    <label className="block font-semibold mb-1">Batas Min. Stok</label>
                    <input
                      type="number"
                      min="0"
                      value={iMinStock}
                      onChange={(e) => setIMinStock(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 font-mono"
                    />
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsItemModalOpen(false)}
                  className="px-3.5 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#ED1C24] hover:bg-[#C81018] text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>Simpan Master</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD CUSTOMER MODAL */}
      {isCustomerModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-950/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-neutral-900 rounded-2xl max-w-md w-full p-5 shadow-2xl border border-neutral-200 dark:border-neutral-800 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100 dark:border-neutral-800">
              <h3 className="text-sm font-bold text-neutral-900 dark:text-white">
                {language === 'id' ? 'Tambah Master Customer / Pelanggan' : 'Add Master Customer'}
              </h3>
              <button
                type="button"
                onClick={() => setIsCustomerModalOpen(false)}
                className="p-1 text-neutral-400 hover:text-neutral-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {modalError && (
              <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-200 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{modalError}</span>
              </div>
            )}

            <form onSubmit={handleSaveCustomer} className="space-y-3 text-xs">
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-semibold mb-1">Kode Customer</label>
                  <input
                    type="text"
                    value={cCode}
                    onChange={(e) => setCCode(e.target.value)}
                    placeholder={`CST-${String(data.customers.length + 1).padStart(3, '0')}`}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 font-mono"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block font-semibold mb-1">Nama Customer *</label>
                  <input
                    type="text"
                    required
                    value={cName}
                    onChange={(e) => setCName(e.target.value)}
                    placeholder="cth: Klub Basket Menteng"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold mb-1">Tipe Pelanggan</label>
                  <select
                    value={cTier}
                    onChange={(e) => setCTier(e.target.value as CustomerTier)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700"
                  >
                    <option value="RETAIL">Retail</option>
                    <option value="GROSIR">Grosir</option>
                    <option value="JASA">Jasa</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">No. Telepon</label>
                  <input
                    type="text"
                    value={cPhone}
                    onChange={(e) => setCPhone(e.target.value)}
                    placeholder="0812-8800-1122"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">Alamat</label>
                <input
                  type="text"
                  value={cAddress}
                  onChange={(e) => setCAddress(e.target.value)}
                  placeholder="Jl. Sudirman No. 45, Jakarta"
                  className="w-full px-2.5 py-1.5 rounded-lg bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Limit Kredit (Rp)</label>
                <input
                  type="number"
                  min="0"
                  step="500000"
                  value={cCreditLimit}
                  onChange={(e) => setCCreditLimit(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 font-mono font-bold"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCustomerModalOpen(false)}
                  className="px-3.5 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#ED1C24] hover:bg-[#C81018] text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>Simpan Customer</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Toast Feedback */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl shadow-lg border flex items-center gap-2 text-xs font-semibold ${
            toast.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/90 text-emerald-800 dark:text-emerald-200 border-emerald-200 dark:border-emerald-800'
              : 'bg-rose-50 dark:bg-rose-950/90 text-rose-800 dark:text-rose-200 border-rose-200 dark:border-rose-800'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span>{toast.text}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="ml-2 text-neutral-400 hover:text-neutral-600 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
