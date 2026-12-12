import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Search,
  Send,
  ShoppingBag,
  Sparkles,
  Clock,
  ShieldCheck,
  MessageSquare,
  ArrowRight,
  Footprints,
  Wrench,
  Droplets,
  AlertCircle,
  PackageCheck,
} from 'lucide-react';
import { ERPData, Product, ShoeCareService } from '../types/erp';
import { useApp } from '../context/AppContext';
import { catalogImages, getProductImage } from '../assets/catalogImages';

interface StorefrontAssistantViewProps {
  data: ERPData;
  onAddProductToPOS: (productId: string) => void;
  onAddServiceToPOS: (serviceId: string) => void;
  onOpenPOS: () => void;
  isBuyerMode?: boolean;
  buyerCartCount?: number;
  onOpenBuyerCart?: () => void;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
}

export const StorefrontAssistantView: React.FC<StorefrontAssistantViewProps> = ({
  data,
  onAddProductToPOS,
  onAddServiceToPOS,
  onOpenPOS,
  isBuyerMode = false,
  buyerCartCount = 0,
  onOpenBuyerCart,
}) => {
  const { t, formatCurrency, language } = useApp();

  const [catalogFilter, setCatalogFilter] = useState<'ALL' | 'FOOTWEAR' | 'ACCESSORY' | 'SERVICE'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Virtual Assistant Chat state
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'greeting',
      role: 'model',
      text: t.storefront.assistantGreeting,
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  const chatContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Sync initial greeting if user switches language before sending messages
  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].id === 'greeting') {
        return [{ id: 'greeting', role: 'model', text: t.storefront.assistantGreeting }];
      }
      return prev;
    });
  }, [t.storefront.assistantGreeting]);

  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messages, isSending]);

  // Live stock calculation per product
  const stockMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const p of data.products) {
      map[p.id] = data.inventoryBatches
        .filter((b) => b.productId === p.id && b.qtyRemaining > 0)
        .reduce((sum, b) => sum + b.qtyRemaining, 0);
    }
    return map;
  }, [data.products, data.inventoryBatches]);

  const footwearProducts = useMemo(
    () =>
      data.products.filter(
        (p) =>
          p.itemType !== 'ACCESSORY' &&
          (p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            p.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
            (p.material || '').toLowerCase().includes(searchQuery.toLowerCase()))
      ),
    [data.products, searchQuery]
  );

  const accessoryProducts = useMemo(
    () =>
      data.products.filter(
        (p) =>
          p.itemType === 'ACCESSORY' &&
          (p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            p.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
            (p.material || '').toLowerCase().includes(searchQuery.toLowerCase()))
      ),
    [data.products, searchQuery]
  );

  const servicesList = useMemo(
    () =>
      (data.services || []).filter(
        (s) =>
          s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          s.nameEn.toLowerCase().includes(searchQuery.toLowerCase()) ||
          s.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
          s.suitableMaterials.toLowerCase().includes(searchQuery.toLowerCase())
      ),
    [data.services, searchQuery]
  );

  const sendMessageToAssistant = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || isSending) return;

    setChatError(null);
    const userMsg: ChatMessage = {
      id: 'u-' + Date.now(),
      role: 'user',
      text: trimmed,
    };

    const updatedHistory = [...messages, userMsg];
    setMessages(updatedHistory);
    setInputText('');
    setIsSending(true);

    try {
      const catalogSnapshot = {
        storeName: t.brand.name,
        products: data.products.map((p) => ({
          sku: p.sku,
          name: p.name,
          category: p.category,
          itemType: p.itemType,
          price: p.defaultPrice,
          stock: stockMap[p.id] || 0,
          unit: p.unit,
          sizes: p.sizes,
          material: p.material,
          colorway: p.colorway,
          description: p.description,
        })),
        services: (data.services || []).map((s) => ({
          code: s.code,
          name: language === 'en' ? s.nameEn : s.name,
          category: s.category,
          price: s.price,
          priceRangeLabel: s.priceRangeLabel,
          durationEstimate: language === 'en' ? s.durationEstimateEn : s.durationEstimate,
          suitableMaterials: language === 'en' ? s.suitableMaterialsEn : s.suitableMaterials,
          description: language === 'en' ? s.descriptionEn : s.description,
        })),
      };

      const res = await fetch('/api/assistant/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          language,
          history: updatedHistory.slice(1, -1).map((m) => ({ role: m.role, text: m.text })),
          catalog: catalogSnapshot,
        }),
      });

      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload?.error || `HTTP ${res.status}`);
      }

      setMessages((prev) => [
        ...prev,
        {
          id: 'm-' + Date.now(),
          role: 'model',
          text: payload.reply,
        },
      ]);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal terhubung ke asisten.';
      setChatError(msg);
    } finally {
      setIsSending(false);
    }
  };

  const handleAskAboutProduct = (product: Product) => {
    const prompt =
      language === 'id'
        ? `Halo Kak, mau tanya tentang ${product.name}. Apakah ukuran ${product.sizes?.[2] || product.sizes?.[0] || 'standar'} masih ready stok dan perawatannya pakai apa ya?`
        : `Hi, I'd like to ask about ${product.name}. Is size ${product.sizes?.[2] || product.sizes?.[0] || 'standard'} in stock, and how should I care for its material?`;
    sendMessageToAssistant(prompt);
    inputRef.current?.focus();
  };

  const handleAskAboutService = (srv: ShoeCareService) => {
    const prompt =
      language === 'id'
        ? `Halo Kak, berapa estimasi harga dan lama pengerjaan untuk layanan ${srv.name}, dan apakah aman untuk sepatu berbahan ${srv.suitableMaterials}?`
        : `Hi, what is the estimated price and turnaround time for ${srv.nameEn}, and is it safe for ${srv.suitableMaterialsEn}?`;
    sendMessageToAssistant(prompt);
    inputRef.current?.focus();
  };

  const starterPrompts =
    language === 'id'
      ? [
          'Stok sneakers ukuran 42 yang bahannya adem?',
          'Estimasi harga & lama cuci Deep Clean + Unyellowing?',
          'Rekomendasi lem sol & pelindung tumit anti-lecet',
        ]
      : [
          'Any EU 42 breathable sneakers in stock?',
          'Price & turnaround time for Deep Clean + Unyellowing?',
          'Best shoe glue and heel pad for leather shoes?',
        ];

  return (
    <div className="space-y-6">
      {/* Foot Locker Style Athletic Hero Banner */}
      <section className="rounded-xl bg-neutral-950 text-white overflow-hidden border border-neutral-800">
        <div className="h-1.5 w-full steplab-striper" aria-hidden="true" />
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-center space-y-4">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#ED1C24]">
              <Footprints className="w-4 h-4 shrink-0" />
              <span>{t.storefront.heroBadge}</span>
            </div>

            <div className="space-y-2">
              <div className="font-display text-4xl sm:text-5xl font-black italic uppercase tracking-tight text-white leading-[0.92]">
                STEPLAB <span className="text-[#ED1C24]">DROPS</span>
              </div>
              <h1 className="text-lg sm:text-xl font-bold tracking-tight text-neutral-100 leading-snug text-balance">
                {t.storefront.heroTitle}
              </h1>
            </div>

            <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed max-w-xl">
              {t.storefront.heroSubtitle}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={isBuyerMode && onOpenBuyerCart ? onOpenBuyerCart : onOpenPOS}
                className="px-4 py-2.5 text-xs font-bold bg-[#ED1C24] hover:bg-[#C8161D] text-white rounded-md inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>
                  {isBuyerMode
                    ? language === 'id'
                      ? `Keranjang & Checkout (${buyerCartCount})`
                      : `Cart & Checkout (${buyerCartCount})`
                    : t.storefront.openPosCta}
                </span>
              </button>
              <button
                type="button"
                onClick={() => inputRef.current?.focus()}
                className="px-4 py-2.5 text-xs font-semibold bg-neutral-900 hover:bg-neutral-800 text-white border border-neutral-700 rounded-md inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
              >
                <MessageSquare className="w-4 h-4" />
                <span>{t.storefront.askAssistantCta}</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-2 gap-2 p-4 bg-neutral-900/90">
            <div className="aspect-[4/3] rounded-lg overflow-hidden bg-neutral-800">
              <img
                src={catalogImages.sneakers}
                alt="STEPLAB Court & Basketball Sneakers"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="aspect-[4/3] rounded-lg overflow-hidden bg-neutral-800">
              <img
                src={catalogImages.running}
                alt="STEPLAB Running Mesh Pro"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="aspect-[4/3] rounded-lg overflow-hidden bg-neutral-800">
              <img
                src={catalogImages.court}
                alt="STEPLAB Retro Suede Court"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="aspect-[4/3] rounded-lg overflow-hidden bg-neutral-800">
              <img
                src={catalogImages.care}
                alt="STEPLAB Shoe Care Workshop"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Main Split Workspace: Left Catalog & Services (7 cols) | Right Virtual Assistant (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Catalog & Services */}
        <div className="lg:col-span-7 space-y-6 min-w-0">
          {/* Filter & Search Bar */}
          <div className="bg-white dark:bg-neutral-900 rounded-xl p-3.5 border border-neutral-200 dark:border-neutral-800 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-neutral-100 dark:bg-neutral-800 rounded-lg overflow-x-auto no-scrollbar">
              {[
                { id: 'ALL', label: t.storefront.tabAll },
                { id: 'FOOTWEAR', label: t.storefront.tabFootwear },
                { id: 'ACCESSORY', label: t.storefront.tabAccessories },
                { id: 'SERVICE', label: t.storefront.tabServices },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCatalogFilter(tab.id as typeof catalogFilter)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap transition-colors cursor-pointer ${
                    catalogFilter === tab.id
                      ? 'bg-neutral-950 dark:bg-[#ED1C24] text-white'
                      : 'text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative shrink-0">
              <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.pos.searchPlaceholder}
                className="w-full sm:w-52 pl-8 pr-3 py-1.5 text-xs bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-md text-neutral-900 dark:text-white focus:outline-[#ED1C24]"
              />
            </div>
          </div>

          {/* SECTION 1: MAIN FOOTWEAR (SEPATU & SENDAL) */}
          {(catalogFilter === 'ALL' || catalogFilter === 'FOOTWEAR') && footwearProducts.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800 pb-2">
                <h2 className="font-display text-xl font-black italic uppercase tracking-tight text-neutral-950 dark:text-white flex items-center gap-2">
                  <Footprints className="w-4 h-4 text-[#ED1C24]" />
                  <span>{t.storefront.tabFootwear} ({footwearProducts.length})</span>
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {footwearProducts.map((product) => {
                  const stock = stockMap[product.id] || 0;
                  return (
                    <div
                      key={product.id}
                      className="group bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800 overflow-hidden flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5 hover:border-neutral-400 dark:hover:border-neutral-700"
                    >
                      <div>
                        <div className="aspect-[4/3] bg-neutral-100 dark:bg-neutral-800 relative overflow-hidden flex items-center justify-center">
                          <img
                            src={getProductImage(product.imageKey)}
                            alt={product.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </div>

                        <div className="p-4 space-y-2">
                          {/* Clean Zero-Pill Category & Stock Line */}
                          <div className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wider">
                            <span className="text-neutral-500 dark:text-neutral-400 truncate">
                              {product.category} · {product.sku}
                            </span>
                            <span
                              className={`font-mono tabular-nums shrink-0 ${
                                stock > 0
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-[#ED1C24]'
                              }`}
                            >
                              {stock > 0 ? `${t.storefront.stockReady}: ${stock}` : t.storefront.outOfStock}
                            </span>
                          </div>

                          <div className="flex items-start justify-between gap-2">
                            <h3 className="text-sm font-bold text-neutral-950 dark:text-white leading-snug">
                              {product.name}
                            </h3>
                            <span className="font-mono tabular-nums text-sm font-extrabold text-[#ED1C24] shrink-0">
                              {formatCurrency(product.defaultPrice)}
                            </span>
                          </div>

                          {product.description && (
                            <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
                              {product.description}
                            </p>
                          )}

                          <div className="text-[11px] text-neutral-600 dark:text-neutral-300 space-y-1 pt-1">
                            <div>
                              <span className="text-neutral-400">{t.storefront.materialLabel}:</span>{' '}
                              <span className="font-medium">{product.material || '-'}</span>
                            </div>
                            {product.sizes && product.sizes.length > 0 && (
                              <div className="flex items-center gap-1 flex-wrap pt-0.5">
                                <span className="text-neutral-400 mr-1">{t.storefront.sizesAvailable}:</span>
                                <span className="font-mono font-semibold text-neutral-800 dark:text-neutral-200">
                                  EU {product.sizes[0]}–{product.sizes[product.sizes.length - 1]}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="px-4 pb-4 pt-2.5 flex items-center gap-2 border-t border-neutral-100 dark:border-neutral-800">
                        <button
                          type="button"
                          onClick={() => onAddProductToPOS(product.id)}
                          disabled={stock <= 0}
                          className={`flex-1 py-2 px-3 rounded-md text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                            stock > 0
                              ? 'bg-[#ED1C24] hover:bg-[#C8161D] text-white cursor-pointer'
                              : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-400 cursor-not-allowed'
                          }`}
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          <span>
                            {isBuyerMode
                              ? language === 'id'
                                ? 'Tambah ke Keranjang'
                                : 'Add to Cart'
                              : t.storefront.orderInPos}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAskAboutProduct(product)}
                          className="py-2 px-3 rounded-md text-xs font-semibold text-neutral-800 dark:text-neutral-200 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                        >
                          {t.storefront.askAboutItem}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* SECTION 2: ACCESSORIES & SPARE PARTS (PRINTILAN) */}
          {(catalogFilter === 'ALL' || catalogFilter === 'ACCESSORY') && accessoryProducts.length > 0 && (
            <div className="space-y-3">
              <div className="border-b border-neutral-200 dark:border-neutral-800 pb-2">
                <h2 className="font-display text-xl font-black italic uppercase tracking-tight text-neutral-950 dark:text-white flex items-center gap-2">
                  <Wrench className="w-4 h-4 text-[#ED1C24]" />
                  <span>{t.storefront.tabAccessories} ({accessoryProducts.length})</span>
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {accessoryProducts.map((item) => {
                  const stock = stockMap[item.id] || 0;
                  return (
                    <div
                      key={item.id}
                      className="bg-white dark:bg-neutral-900 rounded-xl p-4 border border-neutral-200 dark:border-neutral-800 flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="text-[10px] font-mono font-bold text-neutral-400">
                              {item.sku} · {item.category}
                            </span>
                            <h3 className="text-sm font-bold text-neutral-950 dark:text-white">
                              {item.name}
                            </h3>
                          </div>
                          <span className="font-mono tabular-nums text-sm font-extrabold text-[#ED1C24] shrink-0">
                            {formatCurrency(item.defaultPrice)}
                          </span>
                        </div>

                        <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
                          {item.description}
                        </p>

                        <div className="flex items-center justify-between text-[11px] pt-1 text-neutral-600 dark:text-neutral-300">
                          <span>{item.material}</span>
                          <span
                            className={`font-semibold font-mono tabular-nums inline-flex items-center gap-1 ${
                              stock > 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-[#ED1C24]'
                            }`}
                          >
                            <PackageCheck className="w-3.5 h-3.5" />
                            <span>{stock} {item.unit}</span>
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-2 border-t border-neutral-100 dark:border-neutral-800">
                        <button
                          type="button"
                          onClick={() => onAddProductToPOS(item.id)}
                          disabled={stock <= 0}
                          className={`flex-1 py-1.5 px-3 rounded-md text-xs font-bold transition-colors whitespace-nowrap ${
                            stock > 0
                              ? 'bg-neutral-950 dark:bg-[#ED1C24] text-white hover:bg-[#ED1C24] dark:hover:bg-[#C8161D] cursor-pointer'
                              : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-400 cursor-not-allowed'
                          }`}
                        >
                          {isBuyerMode
                            ? language === 'id'
                              ? 'Tambah ke Keranjang'
                              : 'Add to Cart'
                            : t.storefront.orderInPos}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAskAboutProduct(item)}
                          className="py-1.5 px-2.5 rounded-md text-xs font-semibold text-neutral-700 dark:text-neutral-200 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          {t.storefront.askAboutItem}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* SECTION 3: SHOE CARE & CLEANING SERVICES */}
          {(catalogFilter === 'ALL' || catalogFilter === 'SERVICE') && servicesList.length > 0 && (
            <div className="space-y-3">
              <div className="border-b border-neutral-200 dark:border-neutral-800 pb-2">
                <h2 className="font-display text-xl font-black italic uppercase tracking-tight text-neutral-950 dark:text-white flex items-center gap-2">
                  <Droplets className="w-4 h-4 text-[#ED1C24]" />
                  <span>{t.storefront.tabServices} ({servicesList.length})</span>
                </h2>
              </div>

              <div className="space-y-3">
                {servicesList.map((srv) => (
                  <div
                    key={srv.id}
                    className="bg-white dark:bg-neutral-900 rounded-xl p-4 sm:p-5 border border-neutral-200 dark:border-neutral-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-[11px] font-bold text-[#ED1C24]">
                          {srv.code}
                        </span>
                        <h3 className="text-sm font-bold text-neutral-950 dark:text-white">
                          {language === 'en' ? srv.nameEn : srv.name}
                        </h3>
                      </div>

                      <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                        {language === 'en' ? srv.descriptionEn : srv.description}
                      </p>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-neutral-500 dark:text-neutral-400 pt-1">
                        <span className="inline-flex items-center gap-1 font-semibold text-neutral-700 dark:text-neutral-300">
                          <Clock className="w-3.5 h-3.5 text-[#ED1C24]" />
                          <span>{language === 'en' ? srv.durationEstimateEn : srv.durationEstimate}</span>
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                          <span>{language === 'en' ? srv.suitableMaterialsEn : srv.suitableMaterials}</span>
                        </span>
                      </div>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-neutral-100 dark:border-neutral-800">
                      <div className="text-left sm:text-right">
                        <span className="text-[10px] uppercase tracking-wider text-neutral-400 block">
                          {t.storefront.servicePriceEst}
                        </span>
                        <span className="font-mono tabular-nums text-base font-extrabold text-neutral-950 dark:text-white">
                          {srv.priceRangeLabel || formatCurrency(srv.price)}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleAskAboutService(srv)}
                          className="px-2.5 py-1.5 text-xs font-semibold text-neutral-700 dark:text-neutral-200 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                        >
                          {t.storefront.askAboutItem}
                        </button>
                        <button
                          type="button"
                          onClick={() => onAddServiceToPOS(srv.id)}
                          className="px-3 py-1.5 text-xs font-bold bg-[#ED1C24] hover:bg-[#C8161D] text-white rounded-md inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <span>
                            {isBuyerMode
                              ? language === 'id'
                                ? 'Pesan Jasa'
                                : 'Book Service'
                              : t.storefront.bookServicePos}
                          </span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: Official STEPLAB Virtual Store Assistant Chat (5 cols, sticky on desktop) */}
        <aside className="lg:col-span-5 lg:sticky lg:top-20 bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800 overflow-hidden flex flex-col h-[640px]">
          {/* Assistant Jet-Black Header */}
          <div className="p-4 bg-neutral-950 text-white border-b-2 border-[#ED1C24] flex items-start gap-3">
            <div className="p-2 rounded-md bg-[#ED1C24] text-white shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg font-black italic uppercase tracking-tight text-white leading-tight">
                {t.storefront.assistantTitle}
              </h2>
              <p className="text-[11px] text-neutral-300 mt-0.5 leading-relaxed">
                {t.storefront.assistantSubtitle}
              </p>
            </div>
          </div>

          {/* Starter Customer Questions */}
          <div className="px-3.5 py-2.5 bg-neutral-50 dark:bg-neutral-800/70 border-b border-neutral-200 dark:border-neutral-800 flex flex-wrap gap-1.5">
            {starterPrompts.map((prompt, i) => (
              <button
                key={i}
                type="button"
                disabled={isSending}
                onClick={() => sendMessageToAssistant(prompt)}
                className="text-[11px] font-medium px-2.5 py-1 rounded-md bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 hover:border-[#ED1C24] dark:hover:border-[#ED1C24] transition-colors text-left cursor-pointer disabled:opacity-50"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Messages Scroll Area */}
          <div
            ref={chatContainerRef}
            className="flex-1 overflow-y-auto p-4 space-y-3 bg-neutral-50/60 dark:bg-neutral-950/40"
          >
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line ${
                    msg.role === 'user'
                      ? 'bg-neutral-950 dark:bg-[#ED1C24] text-white font-medium'
                      : 'bg-white dark:bg-neutral-800 text-neutral-800 dark:text-neutral-100 border border-neutral-200 dark:border-neutral-700'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}

            {isSending && (
              <div className="flex justify-start">
                <div className="rounded-xl px-3.5 py-2.5 text-xs bg-white dark:bg-neutral-800 text-neutral-500 dark:text-neutral-400 border border-neutral-200 dark:border-neutral-700 italic">
                  {t.storefront.assistantThinking}
                </div>
              </div>
            )}

            {chatError && (
              <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-200 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-[#ED1C24] shrink-0 mt-0.5" />
                <span>{chatError}</span>
              </div>
            )}
          </div>

          {/* Chat Input Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessageToAssistant(inputText);
            }}
            className="p-3 bg-white dark:bg-neutral-900 border-t border-neutral-200 dark:border-neutral-800 flex items-center gap-2"
          >
            <input
              ref={inputRef}
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={t.storefront.assistantPlaceholder}
              disabled={isSending}
              className="flex-1 min-w-0 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-md px-3 py-2 text-xs text-neutral-900 dark:text-white focus:outline-[#ED1C24] disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={isSending || !inputText.trim()}
              className="px-3.5 py-2 rounded-md text-xs font-bold bg-[#ED1C24] hover:bg-[#C8161D] text-white disabled:opacity-40 inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{t.storefront.assistantSend}</span>
            </button>
          </form>
        </aside>
      </div>
    </div>
  );
};
