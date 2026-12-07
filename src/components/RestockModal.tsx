import React, { useState } from 'react';
import { X, PlusCircle, Check, PackagePlus, Sparkles, Trash2, AlertTriangle, Percent } from 'lucide-react';
import { Product, DiscountInputMode, JournalConfirmationPreview, Vendor, ValuationMethod } from '../types/erp';
import { erpService } from '../services/erpStore';
import { ConfirmDialog } from './ConfirmDialog';
import { TransactionConfirmationModal } from './TransactionConfirmationModal';
import { useApp } from '../context/AppContext';

interface RestockModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: Product[];
  vendors?: Vendor[];
  onSuccess: () => void;
}

export const RestockModal: React.FC<RestockModalProps> = ({
  isOpen,
  onClose,
  products,
  vendors,
  onSuccess,
}) => {
  const { t, formatCurrency, language } = useApp();
  const vendorList = vendors && vendors.length > 0 ? vendors : erpService.getData().vendors || [];

  const [isNewProductMode, setIsNewProductMode] = useState<boolean>(false);
  const [productId, setProductId] = useState<string>(products[0]?.id || '');

  // New product fields tailored to Footwear & Accessories
  const [newProductName, setNewProductName] = useState<string>('');
  const [newProductSku, setNewProductSku] = useState<string>('');
  const [newProductCategory, setNewProductCategory] = useState<string>('Sneakers');
  const [newProductUnit, setNewProductUnit] = useState<string>('Pasang');
  const [newProductMethod, setNewProductMethod] = useState<ValuationMethod>('FIFO');
  const [newProductSellingPrice, setNewProductSellingPrice] = useState<number>(350000);
  const [newProductMinStock, setNewProductMinStock] = useState<number>(5);
  const [newProductMaterial, setNewProductMaterial] = useState<string>('');

  // Restock batch fields
  const [batchCode, setBatchCode] = useState<string>('');
  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [qty, setQty] = useState<number>(10);
  const [unitCost, setUnitCost] = useState<number>(220000);
  const [freightCost, setFreightCost] = useState<number>(0);
  const [paymentSource, setPaymentSource] = useState<'CASH' | 'BANK' | 'CREDIT'>('BANK');
  const [vendorId, setVendorId] = useState<string>(vendorList[0]?.id || '');
  const [supplier, setSupplier] = useState<string>(vendorList[0]?.name || 'PT Karya Alas Nusantara');

  const [deleteTargetProduct, setDeleteTargetProduct] = useState<{ id: string; name: string } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // Direct Purchase Discount & Credit Terms
  const [discountMode, setDiscountMode] = useState<'NONE' | DiscountInputMode>('NONE');
  const [discountValue, setDiscountValue] = useState<string>('0');
  const [discountNote, setDiscountNote] = useState<string>('');
  const [hasDiscountClause, setHasDiscountClause] = useState<boolean>(true);
  const [discountPercent, setDiscountPercent] = useState<string>('2');
  const [discountDays, setDiscountDays] = useState<string>('10');
  const [netDays, setNetDays] = useState<string>('30');

  // Confirmation modal state
  const [confirmPreview, setConfirmPreview] = useState<JournalConfirmationPreview | null>(null);
  const [pendingRestockPayload, setPendingRestockPayload] = useState<
    Parameters<typeof erpService.addRestockBatch>[0] | null
  >(null);

  if (!isOpen) return null;

  const selectedProd = products.find((p) => p.id === productId);
  const totalGoodsAmount = Math.round(qty * unitCost);
  const safeFreightCost = Math.max(0, Math.round(freightCost || 0));
  const totalAmount = totalGoodsAmount + safeFreightCost;
  const directDiscountAmount = erpService.computeDiscountRupiah(
    totalGoodsAmount,
    discountMode,
    Number(discountValue) || 0
  );
  const netPayableAmount = Math.max(0, totalAmount - directDiscountAmount);

  const handleVendorSelect = (selectedVid: string) => {
    setVendorId(selectedVid);
    if (selectedVid === 'CUSTOM') return;
    const v = vendorList.find((x) => x.id === selectedVid);
    if (v) {
      setSupplier(v.name);
      if ((v.defaultDiscountPct || 0) > 0 && (v.defaultDiscountDays || 0) > 0) {
        setHasDiscountClause(true);
        setDiscountPercent(String(v.defaultDiscountPct));
        setDiscountDays(String(v.defaultDiscountDays));
      } else {
        setHasDiscountClause(false);
      }
      if ((v.defaultCreditDays || 0) > 0) {
        setNetDays(String(v.defaultCreditDays));
      }
    }
  };

  const handleDeleteProduct = (pId: string, pName: string) => {
    setDeleteTargetProduct({ id: pId, name: pName });
  };

  const handleConfirmDelete = () => {
    if (!deleteTargetProduct) return;
    const pId = deleteTargetProduct.id;
    const result = erpService.deleteProduct(pId);
    if (result.success) {
      onSuccess();
      const remaining = products.filter((p) => p.id !== pId);
      if (remaining.length > 0) {
        setProductId(remaining[0].id);
        const nextProd = remaining[0];
        setBatchCode(
          `${nextProd.sku}-${new Date().toLocaleDateString('id-ID', { month: '2-digit', day: '2-digit' }).replace('/', '')}`
        );
      } else {
        setIsNewProductMode(true);
        setProductId('');
      }
    } else {
      setFormError(result.message || (language === 'id' ? 'Gagal menghapus produk.' : 'Failed to delete product.'));
    }
    setDeleteTargetProduct(null);
  };

  const handleNameChange = (name: string) => {
    setNewProductName(name);
    if (!newProductSku || newProductSku.startsWith('FTW-') || newProductSku.length <= 4) {
      const words = name.trim().split(/\s+/);
      const code = words.map((w) => w[0]).join('').slice(0, 3).toUpperCase() || 'SNK';
      setNewProductSku(`${code}-${String(Date.now()).slice(-2)}`);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (qty <= 0 || unitCost <= 0) {
      setFormError(
        language === 'id'
          ? 'Kuantitas dan Harga Pokok Beli Satuan harus lebih besar dari 0!'
          : 'Quantity and unit purchase cost must be greater than 0!'
      );
      return;
    }

    if (isNewProductMode) {
      if (!newProductName.trim()) {
        setFormError(
          language === 'id'
            ? 'Mohon isi nama produk sepatu/aksesori baru terlebih dahulu!'
            : 'Please enter a name for the new footwear/accessory item!'
        );
        return;
      }
      if (newProductSellingPrice <= 0) {
        setFormError(
          language === 'id'
            ? 'Harga jual standar untuk kasir harus lebih dari 0!'
            : 'Standard selling price must be greater than 0!'
        );
        return;
      }
    } else if (!productId) {
      setFormError(
        language === 'id'
          ? 'Mohon pilih produk dari katalog atau buat produk baru!'
          : 'Please select a product from catalog or create a new one!'
      );
      return;
    }

    try {
      const payload: Parameters<typeof erpService.addRestockBatch>[0] = isNewProductMode
        ? {
            newProduct: {
              name: newProductName.trim(),
              itemCode: newProductSku.trim() || undefined,
              sku: newProductSku.trim() || undefined,
              category: newProductCategory.trim() || 'Sneakers',
              unit: newProductUnit.trim() || 'Pasang',
              valuationMethod: newProductMethod,
              defaultPrice: newProductSellingPrice,
              minStockAlert: newProductMinStock,
              material: newProductMaterial.trim() || undefined,
            },
            batchCode: batchCode.trim() || undefined,
            date,
            qty,
            unitCost,
            freightCost: safeFreightCost,
            paymentSource,
            vendorId: vendorId && vendorId !== 'CUSTOM' ? vendorId : undefined,
            supplier: supplier.trim() || undefined,
            discountMode,
            discountValue: Number(discountValue) || 0,
            discountNote: discountNote.trim() || undefined,
            hasDiscountClause: paymentSource === 'CREDIT' ? hasDiscountClause : false,
            discountPercent: Number(discountPercent) || 0,
            discountDays: Number(discountDays) || 0,
            netDays: Number(netDays) || 30,
          }
        : {
            productId,
            batchCode: batchCode.trim() || undefined,
            date,
            qty,
            unitCost,
            freightCost: safeFreightCost,
            paymentSource,
            vendorId: vendorId && vendorId !== 'CUSTOM' ? vendorId : undefined,
            supplier: supplier.trim() || undefined,
            discountMode,
            discountValue: Number(discountValue) || 0,
            discountNote: discountNote.trim() || undefined,
            hasDiscountClause: paymentSource === 'CREDIT' ? hasDiscountClause : false,
            discountPercent: Number(discountPercent) || 0,
            discountDays: Number(discountDays) || 0,
            netDays: Number(netDays) || 30,
          };

      const { preview } = erpService.previewRestockBatch(payload);
      setPendingRestockPayload(payload);
      setConfirmPreview(preview);
    } catch (err: unknown) {
      setFormError(
        err instanceof Error
          ? err.message
          : language === 'id'
          ? 'Gagal memvalidasi pembelian stok.'
          : 'Failed to validate purchase.'
      );
    }
  };

  const handleConfirmRestock = () => {
    if (!pendingRestockPayload) return;
    try {
      erpService.addRestockBatch(pendingRestockPayload);
      setConfirmPreview(null);
      setPendingRestockPayload(null);
      setDiscountMode('NONE');
      setDiscountValue('0');
      setDiscountNote('');
      onSuccess();
      onClose();
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan pembelian stok.');
      setConfirmPreview(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 dark:bg-black/70 backdrop-blur-xs">
      <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[92vh] overflow-y-auto transition-colors">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-red-50 dark:bg-red-950/50 text-[#ED1C24] dark:text-red-400 rounded-lg">
              {isNewProductMode ? <PackagePlus className="w-5 h-5" /> : <PlusCircle className="w-5 h-5" />}
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {isNewProductMode
                  ? language === 'id' ? 'Tambah & Restock Sepatu / Aksesori Baru' : 'Purchase & Register New Footwear/Part'
                  : t.modals.restockTitle}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isNewProductMode
                  ? language === 'id'
                    ? 'Mendaftarkan sepatu, sendal, atau printilan baru dan membuat batch FIFO perdana.'
                    : 'Register new footwear or spare part to catalog and post its first FIFO layer.'
                  : t.modals.restockDesc}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl flex items-center gap-1 transition-colors">
          <button
            type="button"
            onClick={() => setIsNewProductMode(false)}
            className={`flex-1 py-1.5 px-3 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
              !isNewProductMode
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {language === 'id' ? 'Pilih Produk Terdaftar' : 'Existing Product'} ({products.length})
          </button>
          <button
            type="button"
            onClick={() => setIsNewProductMode(true)}
            className={`flex-1 py-1.5 px-3 text-xs font-semibold rounded-lg transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer ${
              isNewProductMode
                ? 'bg-[#ED1C24] text-white shadow-xs'
                : 'text-[#ED1C24] dark:text-red-400 hover:text-red-800 dark:hover:text-red-300'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>+ {t.inventory.addProductBtn}</span>
          </button>
        </div>

        {formError && (
          <div className="mt-3 p-3 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 rounded-xl text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {!isNewProductMode ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {t.modals.selectProduct}
                </label>
                {selectedProd && (
                  <button
                    type="button"
                    onClick={() => handleDeleteProduct(selectedProd.id, selectedProd.name)}
                    className="text-[11px] text-rose-600 dark:text-rose-400 hover:text-rose-800 font-semibold inline-flex items-center gap-1 hover:underline cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                    <span>{language === 'id' ? 'Hapus Produk Ini' : 'Delete Product'}</span>
                  </button>
                )}
              </div>

              {products.length === 0 ? (
                <div className="p-4 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 rounded-xl text-xs text-amber-800 dark:text-amber-200 space-y-1">
                  <p className="font-bold">{language === 'id' ? 'Belum ada produk terdaftar.' : 'No products registered.'}</p>
                </div>
              ) : (
                <>
                  <select
                    value={productId}
                    onChange={(e) => {
                      setProductId(e.target.value);
                      const p = products.find((prod) => prod.id === e.target.value);
                      if (p) {
                        setBatchCode(
                          `${p.sku}-${new Date().toLocaleDateString('id-ID', { month: '2-digit', day: '2-digit' }).replace('/', '')}`
                        );
                      }
                    }}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-xs font-medium text-slate-900 dark:text-white focus:outline-blue-500"
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.sku}) &bull; {p.unit}
                      </option>
                    ))}
                  </select>

                  {selectedProd && (
                    <div className="p-2.5 bg-slate-50 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-300">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono font-bold text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-1.5 py-0.5 rounded border border-blue-100 dark:border-blue-900">
                          {selectedProd.sku}
                        </span>
                        <span>&bull;</span>
                        <span><b>{selectedProd.category}</b></span>
                        <span>&bull;</span>
                        <span><b>{selectedProd.unit}</b></span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteProduct(selectedProd.id, selectedProd.name)}
                        className="px-2 py-1 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-rose-200 dark:border-rose-800 font-semibold transition inline-flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{t.inventory.deleteProduct}</span>
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          ) : (
            <div className="p-3.5 bg-blue-50/60 dark:bg-blue-950/30 rounded-xl border border-blue-200/80 dark:border-blue-800/60 space-y-3">
              <div className="flex items-center justify-between text-xs text-blue-900 dark:text-blue-300 font-bold">
                <span>{language === 'id' ? 'Detail Produk Sepatu / Printilan Baru:' : 'New Footwear / Part Info:'}</span>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  {t.inventory.nameLabel} *
                </label>
                <input
                  type="text"
                  required
                  placeholder={language === 'id' ? 'cth: Sneakers Canvas High Black / Tali Sepatu Flat 120cm' : 'e.g., High-Top Canvas Sneakers / Waxed Laces'}
                  value={newProductName}
                  onChange={(e) => handleNameChange(e.target.value)}
                  className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-xs font-medium text-slate-900 dark:text-white focus:outline-blue-500"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    SKU
                  </label>
                  <input
                    type="text"
                    placeholder="SNK-02"
                    value={newProductSku}
                    onChange={(e) => setNewProductSku(e.target.value)}
                    className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-1.5 text-xs font-mono font-bold text-slate-900 dark:text-white focus:outline-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    {t.inventory.categoryLabel}
                  </label>
                  <select
                    value={newProductCategory}
                    onChange={(e) => setNewProductCategory(e.target.value)}
                    className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-1.5 text-xs text-slate-900 dark:text-white focus:outline-blue-500"
                  >
                    <option value="Sneakers">Sneakers</option>
                    <option value="Sepatu Formal">Sepatu Formal</option>
                    <option value="Sepatu Olahraga">Sepatu Olahraga</option>
                    <option value="Sepatu Kasual">Sepatu Kasual</option>
                    <option value="Sendal Gunung">Sendal Gunung</option>
                    <option value="Sendal Selop">Sendal Selop</option>
                    <option value="Sendal Santai">Sendal Santai</option>
                    <option value="Aksesori & Sol">Aksesori &amp; Sol</option>
                    <option value="Aksesori & Tali">Aksesori &amp; Tali</option>
                    <option value="Perawatan & Lem">Perawatan &amp; Lem</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    {t.inventory.unitLabel}
                  </label>
                  <select
                    value={newProductUnit}
                    onChange={(e) => setNewProductUnit(e.target.value)}
                    className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-1.5 text-xs text-slate-900 dark:text-white focus:outline-blue-500"
                  >
                    <option value="Pasang">Pasang</option>
                    <option value="Pcs">Pcs</option>
                    <option value="Set">Set</option>
                    <option value="Botol">Botol</option>
                    <option value="Tube">Tube</option>
                    <option value="Box">Box</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  {language === 'id' ? 'Spesifikasi Bahan' : 'Material Spec'}
                </label>
                <input
                  type="text"
                  placeholder={language === 'id' ? 'cth: Kulit Sapi Full-Grain / Kanvas 12oz & Suede' : 'e.g., Full-Grain Leather / Canvas & Suede'}
                  value={newProductMaterial}
                  onChange={(e) => setNewProductMaterial(e.target.value)}
                  className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-1.5 text-xs text-slate-900 dark:text-white focus:outline-blue-500"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    {t.inventory.priceLabel} *
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={newProductSellingPrice}
                    onChange={(e) => setNewProductSellingPrice(Math.max(0, parseFloat(e.target.value) || 0))}
                    className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-1.5 text-xs font-mono font-bold text-blue-700 dark:text-blue-400 focus:outline-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    {t.inventory.minStockLabel}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={newProductMinStock}
                    onChange={(e) => setNewProductMinStock(Math.max(0, parseInt(e.target.value) || 0))}
                    className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-1.5 text-xs font-mono text-slate-900 dark:text-white focus:outline-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    {language === 'id' ? 'Metode Stok' : 'Valuation'}
                  </label>
                  <select
                    value={newProductMethod}
                    onChange={(e) => setNewProductMethod(e.target.value as ValuationMethod)}
                    className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-1.5 text-xs text-slate-900 dark:text-white focus:outline-blue-500"
                  >
                    <option value="FIFO">FIFO</option>
                    <option value="MOVING_AVERAGE">Moving Avg</option>
                    <option value="SELECTIVE">Selective</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Purchase / Batch Details */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                {language === 'id' ? 'Kode Batch (Lapisan FIFO)' : 'Batch Code (FIFO Layer)'}
              </label>
              <input
                type="text"
                placeholder={isNewProductMode ? 'SNK-02-A' : 'SNK-01-C'}
                value={batchCode}
                onChange={(e) => setBatchCode(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-xs font-mono text-slate-900 dark:text-white focus:outline-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                {language === 'id' ? 'Tanggal Pembelian' : 'Purchase Date'}
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-xs font-medium text-slate-900 dark:text-white focus:outline-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                {t.modals.qtyRestockLabel} ({isNewProductMode ? newProductUnit : selectedProd?.unit || 'Pasang'})
              </label>
              <input
                type="number"
                min="1"
                step="1"
                value={qty}
                onChange={(e) => setQty(Math.max(1, parseInt(e.target.value) || 1))}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-xs font-mono font-bold text-slate-900 dark:text-white focus:outline-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                {t.modals.unitCostLabel}
              </label>
              <input
                type="number"
                step="any"
                min="0"
                value={unitCost}
                onChange={(e) => setUnitCost(Math.max(0, parseFloat(e.target.value) || 0))}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-xs font-mono font-bold text-slate-900 dark:text-white focus:outline-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                {language === 'id' ? 'Beban Angkut (Rp)' : 'Freight-In (Rp)'}
              </label>
              <input
                type="number"
                step="5000"
                min="0"
                value={freightCost}
                onChange={(e) => setFreightCost(Math.max(0, parseFloat(e.target.value) || 0))}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-xs font-mono font-bold text-slate-900 dark:text-white focus:outline-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                {t.modals.paymentSource}
              </label>
              <select
                value={paymentSource}
                onChange={(e) =>
                  setPaymentSource(e.target.value as 'CASH' | 'BANK' | 'CREDIT')
                }
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-xs font-medium text-slate-900 dark:text-white focus:outline-blue-500"
              >
                <option value="BANK">{t.pos.bank} (1-1002)</option>
                <option value="CASH">{t.pos.cash} (1-1001)</option>
                <option value="CREDIT">{language === 'id' ? 'Utang Usaha Pemasok (2-1001)' : 'Accounts Payable (2-1001)'}</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                {language === 'id' ? 'Pilih Vendor Master' : 'Select Master Vendor'}
              </label>
              <select
                value={vendorId}
                onChange={(e) => handleVendorSelect(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-xs font-medium text-slate-900 dark:text-white focus:outline-blue-500"
              >
                {vendorList.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.code} · {v.name} ({v.paymentTerms})
                  </option>
                ))}
                <option value="CUSTOM">{language === 'id' ? '+ Tulis Vendor Lainnya' : '+ Custom Supplier'}</option>
              </select>
            </div>
          </div>

          {vendorId === 'CUSTOM' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                {t.modals.supplierLabel}
              </label>
              <input
                type="text"
                placeholder={language === 'id' ? 'cth: Pengrajin Kulit Garut' : 'Footwear Vendor'}
                value={supplier}
                onChange={(e) => setSupplier(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-xs text-slate-900 dark:text-white focus:outline-blue-500"
              />
            </div>
          )}

          {/* Diskon Pembelian Langsung & Termin Utang Pemasok */}
          <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                <Percent className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>{language === 'id' ? 'Diskon Faktur Pembelian (5-1002)' : 'Purchase Invoice Discount (5-1002)'}</span>
              </span>
              <div className="flex items-center gap-1 p-0.5 bg-slate-200/70 dark:bg-slate-700/60 rounded-lg text-[11px]">
                <button
                  type="button"
                  onClick={() => setDiscountMode('NONE')}
                  className={`px-2 py-0.5 rounded-md font-semibold cursor-pointer ${
                    discountMode === 'NONE'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {language === 'id' ? 'Tanpa Diskon' : 'None'}
                </button>
                <button
                  type="button"
                  onClick={() => setDiscountMode('PERCENT')}
                  className={`px-2 py-0.5 rounded-md font-semibold cursor-pointer ${
                    discountMode === 'PERCENT'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  %
                </button>
                <button
                  type="button"
                  onClick={() => setDiscountMode('AMOUNT')}
                  className={`px-2 py-0.5 rounded-md font-semibold cursor-pointer ${
                    discountMode === 'AMOUNT'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Rp
                </button>
              </div>
            </div>

            {discountMode !== 'NONE' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                    {discountMode === 'PERCENT' ? 'Persentase Diskon (%)' : 'Potongan Faktur (Rp)'}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step={discountMode === 'PERCENT' ? '0.5' : '5000'}
                    value={discountValue}
                    onChange={(e) => setDiscountValue(e.target.value)}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-1.5 text-xs font-mono font-bold text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                    {language === 'id' ? 'Catatan Potongan Supplier' : 'Supplier Discount Note'}
                  </label>
                  <input
                    type="text"
                    placeholder={language === 'id' ? 'cth: Diskon beli grosir 10 psg' : 'e.g., Bulk order discount'}
                    value={discountNote}
                    onChange={(e) => setDiscountNote(e.target.value)}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-1.5 text-xs text-slate-900 dark:text-white"
                  />
                </div>
              </div>
            )}

            {paymentSource === 'CREDIT' && (
              <div className="pt-2.5 border-t border-slate-200 dark:border-slate-700 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-amber-800 dark:text-amber-300">
                    {language === 'id' ? 'Termin Pelunasan Utang Pemasok' : 'Vendor Payable Terms'}
                  </span>
                  <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={hasDiscountClause}
                      onChange={(e) => setHasDiscountClause(e.target.checked)}
                      className="rounded border-slate-300"
                    />
                    <span>{language === 'id' ? 'Ada Diskon Termin (2/10, n/30)' : 'Term Discount Clause'}</span>
                  </label>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {hasDiscountClause && (
                    <>
                      <div>
                        <label className="block text-[10px] text-slate-500 dark:text-slate-400 mb-0.5">Diskon (%)</label>
                        <input
                          type="number"
                          step="0.5"
                          min="0.5"
                          max="40"
                          value={discountPercent}
                          onChange={(e) => setDiscountPercent(e.target.value)}
                          className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-1.5 text-xs font-mono text-slate-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-slate-500 dark:text-slate-400 mb-0.5">Masa Diskon (Hari)</label>
                        <input
                          type="number"
                          min="1"
                          value={discountDays}
                          onChange={(e) => setDiscountDays(e.target.value)}
                          className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-1.5 text-xs font-mono text-slate-900 dark:text-white"
                        />
                      </div>
                    </>
                  )}
                  <div>
                    <label className="block text-[10px] text-slate-500 dark:text-slate-400 mb-0.5">Jatuh Tempo (Hari)</label>
                    <input
                      type="number"
                      min="1"
                      value={netDays}
                      onChange={(e) => setNetDays(e.target.value)}
                      className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-1.5 text-xs font-mono text-slate-900 dark:text-white"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="p-3 bg-slate-50 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700 text-xs space-y-1">
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <span>{language === 'id' ? 'Harga Beli Barang:' : 'Goods Cost:'}</span>
              <span className="font-mono tabular-nums">{formatCurrency(totalGoodsAmount)}</span>
            </div>
            {safeFreightCost > 0 && (
              <div className="flex justify-between text-slate-600 dark:text-slate-400">
                <span>{language === 'id' ? 'Beban Angkut (Dikapitalisasi ke 1-1004):' : 'Freight-In (Capitalized):'}</span>
                <span className="font-mono tabular-nums">+ {formatCurrency(safeFreightCost)}</span>
              </div>
            )}
            <div className="flex justify-between font-semibold text-slate-700 dark:text-slate-300">
              <span>{language === 'id' ? 'Nilai Masuk Persediaan (1-1004):' : 'Total Inventory In (1-1004):'}</span>
              <span className="font-mono tabular-nums">{formatCurrency(totalAmount)}</span>
            </div>
            {directDiscountAmount > 0 && (
              <div className="flex justify-between text-emerald-700 dark:text-emerald-400 font-semibold">
                <span>{language === 'id' ? 'Diskon Pembelian Faktur (5-1002):' : 'Invoice Discount (5-1002):'}</span>
                <span className="font-mono tabular-nums">- {formatCurrency(directDiscountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-slate-800 dark:text-slate-100 pt-1 border-t border-slate-200 dark:border-slate-700">
              <span>
                {paymentSource === 'CREDIT'
                  ? (language === 'id' ? 'Utang Usaha Bersih (2-1001):' : 'Net Payable (2-1001):')
                  : (language === 'id' ? 'Total Dibayar Bersih:' : 'Net Paid:')}
              </span>
              <span className="font-mono tabular-nums text-blue-700 dark:text-blue-400">{formatCurrency(netPayableAmount)}</span>
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              {language === 'id' ? 'Jurnal Otomatis:' : 'Auto Journal:'} <b>Db 1-1004</b> {formatCurrency(totalAmount)} &bull;{' '}
              {directDiscountAmount > 0 && (
                <>
                  <b>Cr 5-1002</b> {formatCurrency(directDiscountAmount)} &bull;{' '}
                </>
              )}
              <b>Cr {paymentSource === 'BANK' ? '1-1002' : paymentSource === 'CREDIT' ? '2-1001' : '1-1001'}</b> {formatCurrency(netPayableAmount)}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-800 dark:hover:text-white bg-slate-100 dark:bg-slate-800 rounded-xl cursor-pointer"
            >
              {t.modals.cancel}
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-bold text-white bg-[#ED1C24] hover:bg-[#C81018] rounded-xl inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>
                {isNewProductMode
                  ? (language === 'id' ? 'Tinjau & Konfirmasi Produk Baru' : 'Review New Product Restock')
                  : (language === 'id' ? 'Tinjau & Konfirmasi Pembelian' : 'Review & Confirm Restock')}
              </span>
            </button>
          </div>
        </form>
      </div>

      <ConfirmDialog
        isOpen={!!deleteTargetProduct}
        title={t.inventory.deleteProductTitle}
        message={
          language === 'id'
            ? `Apakah Anda yakin ingin menghapus produk "${deleteTargetProduct?.name || ''}" dari katalog toko?`
            : `Are you sure you want to delete "${deleteTargetProduct?.name || ''}" from the store catalog?`
        }
        confirmLabel={t.inventory.confirmDeleteBtn}
        cancelLabel={t.inventory.cancelBtn}
        variant="danger"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTargetProduct(null)}
      />

      <TransactionConfirmationModal
        isOpen={!!confirmPreview}
        preview={confirmPreview}
        onCancel={() => {
          setConfirmPreview(null);
          setPendingRestockPayload(null);
        }}
        onConfirm={handleConfirmRestock}
        confirmLabel={language === 'id' ? 'Konfirmasi & Simpan Batch FIFO' : 'Confirm & Save FIFO Batch'}
      />
    </div>
  );
};
