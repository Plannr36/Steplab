import {
  Account,
  AllowanceProvisionRecord,
  Customer,
  DiscountAnalysisRecord,
  InventoryBatch,
  InventoryMovement,
  JournalEntry,
  JournalCategory,
  JournalLine,
  PayableInvoice,
  Product,
  PurchaseOrderRecord,
  PurchaseReturnRecord,
  ReceivableInvoice,
  SalesOrder,
  SalesOrderItem,
  SalesReturnRecord,
  ShoeCareService,
  UserRole,
  ValuationMethod,
  Vendor,
  FIFOLayerAllocation,
} from '../types/erp';

export const STEPLAB_SEED_VERSION = 'STEPLAB_2026_V3';

export function getDefaultVendors(): Vendor[] {
  return [
    {
      id: 'V01',
      code: 'VND-001',
      name: 'PT Karya Alas Nusantara',
      category: 'Sneakers & Sepatu Olahraga',
      address: 'Jl. Raya Cikupa Km 14, Kab. Tangerang, Banten',
      phone: '021-5940-8811',
      paymentTerms: '2/10, n/30',
      defaultCreditDays: 30,
      defaultDiscountPct: 2,
      defaultDiscountDays: 10,
      isActive: true,
    },
    {
      id: 'V02',
      code: 'VND-002',
      name: 'Pengrajin Kulit Garut Jaya',
      category: 'Sepatu Formal & Kulit Asli',
      address: 'Jl. Ahmad Yani No. 88, Sukaregang, Garut, Jawa Barat',
      phone: '0262-234-910',
      paymentTerms: '2/10, n/30',
      defaultCreditDays: 30,
      defaultDiscountPct: 2,
      defaultDiscountDays: 10,
      isActive: true,
    },
    {
      id: 'V03',
      code: 'VND-003',
      name: 'Studio Sol Bandung',
      category: 'Outsole Karet & Phylon',
      address: 'Jl. Cibaduyut Raya No. 142, Bandung, Jawa Barat',
      phone: '022-5401-772',
      paymentTerms: '2/15, n/30',
      defaultCreditDays: 30,
      defaultDiscountPct: 2,
      defaultDiscountDays: 15,
      isActive: true,
    },
    {
      id: 'V04',
      code: 'VND-004',
      name: 'Outdoor Gear Indonesia',
      category: 'Sendal Gunung & Webbing',
      address: 'Jl. Soekarno-Hatta No. 412, Bandung, Jawa Barat',
      phone: '022-7309-445',
      paymentTerms: 'n/30',
      defaultCreditDays: 30,
      defaultDiscountPct: 0,
      defaultDiscountDays: 0,
      isActive: true,
    },
    {
      id: 'V05',
      code: 'VND-005',
      name: 'ChemCare & Material Jakarta',
      category: 'Lem PU, Cleaner & Chemical Care',
      address: 'Kawasan Pergudangan Sunter Agung Blok C-12, Jakarta Utara',
      phone: '021-6510-332',
      paymentTerms: 'COD / Transfer Bank',
      defaultCreditDays: 0,
      defaultDiscountPct: 0,
      defaultDiscountDays: 0,
      isActive: true,
    },
    {
      id: 'V06',
      code: 'VND-006',
      name: 'CV Sentosa Kanvas Tekstil',
      category: 'Bahan Kanvas 12oz & Mesh',
      address: 'Jl. Cigondewah Kidul No. 27, Bandung, Jawa Barat',
      phone: '022-6078-219',
      paymentTerms: '2/10, n/30',
      defaultCreditDays: 30,
      defaultDiscountPct: 2,
      defaultDiscountDays: 10,
      isActive: true,
    },
    {
      id: 'V07',
      code: 'VND-007',
      name: 'PT Elastis Karet Mojokerto',
      category: 'Midsole EVA & Insole Busa',
      address: 'Jl. Bypass Mojokerto Km 48, Jawa Timur',
      phone: '0321-329-884',
      paymentTerms: '3/15, n/45',
      defaultCreditDays: 45,
      defaultDiscountPct: 3,
      defaultDiscountDays: 15,
      isActive: true,
    },
    {
      id: 'V08',
      code: 'VND-008',
      name: 'Sentra Alas Kaki Sidoarjo',
      category: 'Sneakers Casual & Slip-On',
      address: 'Jl. Raya Tanggulangin No. 55, Sidoarjo, Jawa Timur',
      phone: '031-8962-410',
      paymentTerms: '2/10, n/30',
      defaultCreditDays: 30,
      defaultDiscountPct: 2,
      defaultDiscountDays: 10,
      isActive: true,
    },
    {
      id: 'V09',
      code: 'VND-009',
      name: 'UD Tali & Aglet Nusantara',
      category: 'Tali Sepatu, Aglet & Eyelet',
      address: 'Jl. Kopo Bihbul No. 19, Kab. Bandung, Jawa Barat',
      phone: '022-5422-118',
      paymentTerms: 'COD / Tunai',
      defaultCreditDays: 0,
      defaultDiscountPct: 0,
      defaultDiscountDays: 0,
      isActive: true,
    },
    {
      id: 'V10',
      code: 'VND-010',
      name: 'PT Kulit Nusantara Magetan',
      category: 'Suede, Nubuck & Pull-Up Leather',
      address: 'Jl. Sawo No. 14, Magetan, Jawa Timur',
      phone: '0351-891-225',
      paymentTerms: '2/15, n/30',
      defaultCreditDays: 30,
      defaultDiscountPct: 2,
      defaultDiscountDays: 15,
      isActive: true,
    },
    {
      id: 'V11',
      code: 'VND-011',
      name: 'Mitra Foam Orthopedic',
      category: 'Insole Memory Foam & Arch Support',
      address: 'Jl. Raya Serpong Km 8, Tangerang Selatan, Banten',
      phone: '021-5398-774',
      paymentTerms: 'n/30',
      defaultCreditDays: 30,
      defaultDiscountPct: 0,
      defaultDiscountDays: 0,
      isActive: true,
    },
    {
      id: 'V12',
      code: 'VND-012',
      name: 'Atelier Sepatu Cibaduyut',
      category: 'Boots Chelsea & Goodyear Welt',
      address: 'Jl. Terusan Cibaduyut No. 92, Bandung, Jawa Barat',
      phone: '022-5411-603',
      paymentTerms: '2/10, n/30',
      defaultCreditDays: 30,
      defaultDiscountPct: 2,
      defaultDiscountDays: 10,
      isActive: true,
    },
    {
      id: 'V13',
      code: 'VND-013',
      name: 'PT Prima Phylon Mandiri',
      category: 'Sendal Selop EVA & Slide',
      address: 'Jl. Jababeka IX Blok E-4, Cikarang, Bekasi',
      phone: '021-8934-550',
      paymentTerms: '2/10, n/30',
      defaultCreditDays: 30,
      defaultDiscountPct: 2,
      defaultDiscountDays: 10,
      isActive: true,
    },
    {
      id: 'V14',
      code: 'VND-014',
      name: 'CV Warna & Pigmen Alas',
      category: 'Cat Sepatu Acrylic & Finisher',
      address: 'Jl. Peta Selatan No. 31, Kalideres, Jakarta Barat',
      phone: '021-5439-109',
      paymentTerms: 'COD / Transfer Bank',
      defaultCreditDays: 0,
      defaultDiscountPct: 0,
      defaultDiscountDays: 0,
      isActive: true,
    },
    {
      id: 'V15',
      code: 'VND-015',
      name: 'Sinar Packing & Dustbag',
      category: 'Box Sepatu Kraft & Silica Gel',
      address: 'Jl. Raya Bekasi Km 21, Cakung, Jakarta Timur',
      phone: '021-4602-887',
      paymentTerms: 'n/14',
      defaultCreditDays: 14,
      defaultDiscountPct: 0,
      defaultDiscountDays: 0,
      isActive: true,
    },
    {
      id: 'V16',
      code: 'VND-016',
      name: 'PT Sikat & Perawatan Alas',
      category: 'Sikat Bulu Kuda, Microfiber & Kit',
      address: 'Jl. Majapahit No. 118, Semarang, Jawa Tengah',
      phone: '024-6714-390',
      paymentTerms: '2/10, n/30',
      defaultCreditDays: 30,
      defaultDiscountPct: 2,
      defaultDiscountDays: 10,
      isActive: true,
    },
    {
      id: 'V17',
      code: 'VND-017',
      name: 'Workshop Sol & Jahit Solo',
      category: 'Benang Waxed & Outsole Kulit',
      address: 'Jl. Slamet Riyadi No. 304, Surakarta, Jawa Tengah',
      phone: '0271-718-442',
      paymentTerms: 'n/30',
      defaultCreditDays: 30,
      defaultDiscountPct: 0,
      defaultDiscountDays: 0,
      isActive: true,
    },
    {
      id: 'V18',
      code: 'VND-018',
      name: 'CV Aero Mesh Importindo',
      category: 'Engineered Mesh & Knit Upper',
      address: 'Jl. Pluit Karang Selatan No. 16, Jakarta Utara',
      phone: '021-6660-712',
      paymentTerms: '3/10, n/30',
      defaultCreditDays: 30,
      defaultDiscountPct: 3,
      defaultDiscountDays: 10,
      isActive: true,
    },
    {
      id: 'V19',
      code: 'VND-019',
      name: 'Bintang Karet Vulkanisir',
      category: 'Heel Pad, Anti-Slip & Outsole Gum',
      address: 'Jl. Raya Bogor Km 29, Cimanggis, Depok',
      phone: '021-8710-229',
      paymentTerms: 'COD / Tunai',
      defaultCreditDays: 0,
      defaultDiscountPct: 0,
      defaultDiscountDays: 0,
      isActive: true,
    },
    {
      id: 'V20',
      code: 'VND-020',
      name: 'PT Ekspedisi Kargo Jawa-Bali',
      category: 'Logistik & Angkutan Bahan Alas',
      address: 'Jl. Daan Mogot Km 11, Cengkareng, Jakarta Barat',
      phone: '021-5440-900',
      paymentTerms: 'n/15',
      defaultCreditDays: 15,
      defaultDiscountPct: 0,
      defaultDiscountDays: 0,
      isActive: true,
    },
  ];
}

export function getDefaultProducts15(): Product[] {
  return [
    {
      id: 'P01',
      itemCode: 'ITM-001',
      name: 'Sneakers Urban Low Canvas-Suede',
      sku: 'SNK-01',
      category: 'Sneakers',
      unit: 'Pasang',
      valuationMethod: 'FIFO',
      initialCost: 280000,
      initialStock: 18,
      defaultPrice: 425000,
      minStockAlert: 5,
      itemType: 'FOOTWEAR',
      sizes: ['38', '39', '40', '41', '42', '43', '44'],
      material: 'Kanvas 12oz & Suede Premium, Sol Karet Gum',
      colorway: 'Putih Tulang / Abu Slate',
      description: 'Sneakers low-top harian dengan panel suede lembut dan sol karet anti-selip.',
      imageKey: 'sneakers',
    },
    {
      id: 'P02',
      itemCode: 'ITM-002',
      name: 'Sepatu Formal Oxford Kulit Sapi Asli',
      sku: 'FRM-01',
      category: 'Sepatu Formal',
      unit: 'Pasang',
      valuationMethod: 'SELECTIVE',
      initialCost: 450000,
      initialStock: 10,
      defaultPrice: 690000,
      minStockAlert: 4,
      itemType: 'FOOTWEAR',
      sizes: ['39', '40', '41', '42', '43', '44'],
      material: 'Full-Grain Leather & Sol Karet Jahit Blake',
      colorway: 'Espresso Brown',
      description: 'Sepatu pantofel Oxford elegan untuk kantor dan acara resmi.',
      imageKey: 'oxford',
    },
    {
      id: 'P03',
      itemCode: 'ITM-003',
      name: 'Sepatu Olahraga AeroRun Mesh Pro',
      sku: 'SPT-01',
      category: 'Sepatu Olahraga',
      unit: 'Pasang',
      valuationMethod: 'FIFO',
      initialCost: 350000,
      initialStock: 14,
      defaultPrice: 540000,
      minStockAlert: 5,
      itemType: 'FOOTWEAR',
      sizes: ['38', '39', '40', '41', '42', '43', '44'],
      material: 'Engineered Breathable Mesh & Midsole Phylon',
      colorway: 'Hitam / Merah / Putih',
      description: 'Sepatu lari ringan dengan sirkulasi udara maksimal dan bantalan empuk.',
      imageKey: 'running',
    },
    {
      id: 'P04',
      itemCode: 'ITM-004',
      name: 'Sepatu Kasual Slip-On Suede Moc',
      sku: 'KSL-01',
      category: 'Sepatu Kasual',
      unit: 'Pasang',
      valuationMethod: 'FIFO',
      initialCost: 230000,
      initialStock: 12,
      defaultPrice: 365000,
      minStockAlert: 4,
      itemType: 'FOOTWEAR',
      sizes: ['38', '39', '40', '41', '42', '43'],
      material: 'Soft Suede & Insole Busa Memory Foam',
      colorway: 'Cokelat Pasir (Sand)',
      description: 'Sepatu kasual praktis tanpa tali, ringan untuk pemakaian harian.',
      imageKey: 'court',
    },
    {
      id: 'P05',
      itemCode: 'ITM-005',
      name: 'Sendal Gunung Trail Grip Strap',
      sku: 'SDG-01',
      category: 'Sendal Gunung',
      unit: 'Pasang',
      valuationMethod: 'FIFO',
      initialCost: 130000,
      initialStock: 20,
      defaultPrice: 215000,
      minStockAlert: 6,
      itemType: 'FOOTWEAR',
      sizes: ['38', '39', '40', '41', '42', '43', '44'],
      material: 'Webbing Nylon Quick-Dry & Outsole Rubber Lug',
      colorway: 'Hijau Olive / Charcoal',
      description: 'Sendal gunung tangguh dengan tali webbing cepat kering dan tapak kuat.',
      imageKey: 'sandals',
    },
    {
      id: 'P06',
      itemCode: 'ITM-006',
      name: 'Sendal Selop CloudSlide Comfort EVA',
      sku: 'SDS-01',
      category: 'Sendal Selop',
      unit: 'Pasang',
      valuationMethod: 'MOVING_AVERAGE',
      initialCost: 75000,
      initialStock: 24,
      defaultPrice: 135000,
      minStockAlert: 8,
      itemType: 'FOOTWEAR',
      sizes: ['37', '38', '39', '40', '41', '42', '43'],
      material: 'EVA Phylon Ultra-Ringan Tahan Air',
      colorway: 'Hitam Matte',
      description: 'Sendal selop empuk tahan air dan anti-bau.',
      imageKey: 'sandals',
    },
    {
      id: 'P07',
      itemCode: 'ITM-007',
      name: 'Sendal Santai Kulit Sintetis Cross',
      sku: 'SDT-01',
      category: 'Sendal Santai',
      unit: 'Pasang',
      valuationMethod: 'FIFO',
      initialCost: 95000,
      initialStock: 16,
      defaultPrice: 165000,
      minStockAlert: 6,
      itemType: 'FOOTWEAR',
      sizes: ['37', '38', '39', '40', '41', '42'],
      material: 'Microfiber Leather & Cork Footbed',
      colorway: 'Tan Natural',
      description: 'Sendal santai model silang dengan alas ergonomis.',
      imageKey: 'sandals',
    },
    {
      id: 'P08',
      itemCode: 'ITM-008',
      name: 'Insole Orthopedic Memory Foam',
      sku: 'ACC-INS',
      category: 'Aksesori & Sol',
      unit: 'Pasang',
      valuationMethod: 'MOVING_AVERAGE',
      initialCost: 35000,
      initialStock: 30,
      defaultPrice: 65000,
      minStockAlert: 10,
      itemType: 'ACCESSORY',
      sizes: ['S (36-38)', 'M (39-41)', 'L (42-45)'],
      material: 'Memory Foam 8mm + Mesh Penyerap Keringat',
      colorway: 'Abu Gelap',
      description: 'Sol dalam empuk pengganti insole bawaan yang tipis.',
      imageKey: 'care',
    },
    {
      id: 'P09',
      itemCode: 'ITM-009',
      name: 'Outsole Karet Cupsole Anti-Slip',
      sku: 'ACC-OUT',
      category: 'Aksesori & Sol',
      unit: 'Pasang',
      valuationMethod: 'FIFO',
      initialCost: 55000,
      initialStock: 20,
      defaultPrice: 95000,
      minStockAlert: 8,
      itemType: 'ACCESSORY',
      sizes: ['39-40', '41-42', '43-44'],
      material: 'Vulcanized Natural Rubber',
      colorway: 'Putih / Gum',
      description: 'Suku cadang outsole karet siap jahit untuk mengganti sol aus.',
      imageKey: 'care',
    },
    {
      id: 'P10',
      itemCode: 'ITM-010',
      name: 'Tali Sepatu Waxed & Flat Cotton',
      sku: 'ACC-LCE',
      category: 'Aksesori & Tali',
      unit: 'Pasang',
      valuationMethod: 'MOVING_AVERAGE',
      initialCost: 12000,
      initialStock: 50,
      defaultPrice: 28000,
      minStockAlert: 15,
      itemType: 'ACCESSORY',
      sizes: ['120 cm', '140 cm'],
      material: 'Katun Tenun Berlapis Lilin (Waxed)',
      colorway: 'Putih, Hitam, Cokelat',
      description: 'Tali sepatu pengganti berujung aglet kuat.',
      imageKey: 'care',
    },
    {
      id: 'P11',
      itemCode: 'ITM-011',
      name: 'Lem Khusus Sepatu Waterproof PU (60ml)',
      sku: 'ACC-GLU',
      category: 'Perawatan & Lem',
      unit: 'Botol',
      valuationMethod: 'MOVING_AVERAGE',
      initialCost: 22000,
      initialStock: 25,
      defaultPrice: 45000,
      minStockAlert: 10,
      itemType: 'ACCESSORY',
      sizes: ['60 ml'],
      material: 'Polyurethane Adhesive Bening & Lentur',
      colorway: 'Bening Transparan',
      description: 'Lem khusus sol sepatu berdaya rekat tinggi dan tahan air.',
      imageKey: 'care',
    },
    {
      id: 'P12',
      itemCode: 'ITM-012',
      name: 'Pelindung Tumit Heel Pad Anti-Lecet',
      sku: 'ACC-HEL',
      category: 'Aksesori & Sol',
      unit: 'Pasang',
      valuationMethod: 'FIFO',
      initialCost: 14000,
      initialStock: 35,
      defaultPrice: 32000,
      minStockAlert: 12,
      itemType: 'ACCESSORY',
      sizes: ['All Size (5mm)'],
      material: 'Spons Empuk & Kain Suede Halus + Perekat 3M',
      colorway: 'Hitam / Beige',
      description: 'Bantalan pelindung tumit untuk mencegah lecet.',
      imageKey: 'care',
    },
    {
      id: 'P13',
      itemCode: 'ITM-013',
      name: 'Sneakers High-Top Retro Leather',
      sku: 'SNK-02',
      category: 'Sneakers',
      unit: 'Pasang',
      valuationMethod: 'SELECTIVE',
      initialCost: 390000,
      initialStock: 10,
      defaultPrice: 595000,
      minStockAlert: 4,
      itemType: 'FOOTWEAR',
      sizes: ['39', '40', '41', '42', '43', '44'],
      material: 'Corrected-Grain Leather & Cupsole Karet',
      colorway: 'Merah / Putih / Hitam',
      description: 'Sneakers high-top klasik seri kolektor dengan panel kulit berlapis.',
      imageKey: 'sneakers',
    },
    {
      id: 'P14',
      itemCode: 'ITM-014',
      name: 'Boots Chelsea Kulit Pull-Up',
      sku: 'BTS-01',
      category: 'Sepatu Formal',
      unit: 'Pasang',
      valuationMethod: 'SELECTIVE',
      initialCost: 520000,
      initialStock: 8,
      defaultPrice: 825000,
      minStockAlert: 3,
      itemType: 'FOOTWEAR',
      sizes: ['39', '40', '41', '42', '43'],
      material: 'Pull-Up Cowhide Leather & Commando Sole',
      colorway: 'Cokelat Mahogany',
      description: 'Boots Chelsea kerajinan Cibaduyut dengan konstruksi Goodyear Welt.',
      imageKey: 'oxford',
    },
    {
      id: 'P15',
      itemCode: 'ITM-015',
      name: 'Shoe Care Kit Cleaner & Brush Set',
      sku: 'ACC-KIT',
      category: 'Perawatan & Lem',
      unit: 'Set',
      valuationMethod: 'FIFO',
      initialCost: 65000,
      initialStock: 20,
      defaultPrice: 125000,
      minStockAlert: 6,
      itemType: 'ACCESSORY',
      sizes: ['150 ml + 2 Sikat'],
      material: 'Natural Castile Cleaner, Sikat Bulu Kuda & Microfiber',
      colorway: 'Box Hitam STEPLAB',
      description: 'Paket lengkap pembersih sepatu harian untuk kanvas, mesh, dan kulit.',
      imageKey: 'care',
    },
  ];
}

export function getDefaultCustomers20(): Customer[] {
  return [
    { id: 'C01', code: 'CUS-001', name: 'Pelanggan Umum (Walk-in)', phone: '-', type: 'WALK_IN', customerTier: 'RETAIL', address: 'Transaksi Langsung Counter STEPLAB', creditLimit: 0 },
    { id: 'C02', code: 'CUS-002', name: 'Komunitas Lari Senayan', phone: '0812-7788-4411', type: 'COMMUNITY', customerTier: 'GROSIR', address: 'Pintu 1 GBK Senayan, Jakarta Pusat', creditLimit: 35000000 },
    { id: 'C03', code: 'CUS-003', name: 'Kolektor Sneakers Jakarta', phone: '0813-9090-2233', type: 'RETAIL', customerTier: 'RETAIL', address: 'Jl. Kemang Raya No. 45, Jakarta Selatan', creditLimit: 15000000 },
    { id: 'C04', code: 'CUS-004', name: 'Pelanggan Korporat Sudirman', phone: '0857-3344-8899', type: 'RETAIL', customerTier: 'JASA', address: 'Gedung Summitmas Lt. 12, Jl. Jend. Sudirman, Jakarta', creditLimit: 30000000 },
    { id: 'C05', code: 'CUS-005', name: 'Toko Langkah Maju Depok', phone: '0812-8811-2244', type: 'RETAIL', customerTier: 'GROSIR', address: 'Jl. Margonda Raya No. 210, Depok', creditLimit: 40000000 },
    { id: 'C06', code: 'CUS-006', name: 'Urban Kicks Reseller Bekasi', phone: '0813-4422-7788', type: 'RETAIL', customerTier: 'GROSIR', address: 'Ruko Grand Galaxy Blok RGC-7, Bekasi Selatan', creditLimit: 30000000 },
    { id: 'C07', code: 'CUS-007', name: 'Andi Wijaya (Member Gold)', phone: '0815-7700-1122', type: 'RETAIL', customerTier: 'RETAIL', address: 'Jl. Tebet Timur Dalam No. 18, Jakarta Selatan', creditLimit: 8000000 },
    { id: 'C08', code: 'CUS-008', name: 'Nadia Kusuma Studio', phone: '0817-6633-5544', type: 'RETAIL', customerTier: 'JASA', address: 'Jl. Cipete Raya No. 9, Jakarta Selatan', creditLimit: 12000000 },
    { id: 'C09', code: 'CUS-009', name: 'Klub Sepeda & Trail Bogor', phone: '0818-2211-9900', type: 'COMMUNITY', customerTier: 'GROSIR', address: 'Jl. Pajajaran No. 74, Bogor, Jawa Barat', creditLimit: 25000000 },
    { id: 'C10', code: 'CUS-010', name: 'PT Mandiri Hospitality Group', phone: '021-5290-4412', type: 'RETAIL', customerTier: 'JASA', address: 'Kawasan Mega Kuningan Lot 8, Jakarta Selatan', creditLimit: 45000000 },
    { id: 'C11', code: 'CUS-011', name: 'Bima Pratama', phone: '0819-3344-6611', type: 'RETAIL', customerTier: 'RETAIL', address: 'Jl. Kelapa Gading Boulevard Blok K-2, Jakarta Utara', creditLimit: 6000000 },
    { id: 'C12', code: 'CUS-012', name: 'Sari Dewi Boutique', phone: '0812-3040-5060', type: 'RETAIL', customerTier: 'GROSIR', address: 'Jl. Dago No. 112, Bandung, Jawa Barat', creditLimit: 35000000 },
    { id: 'C13', code: 'CUS-013', name: 'Klinik Kaki & Ortho Bintaro', phone: '0811-9888-7711', type: 'RETAIL', customerTier: 'GROSIR', address: 'Bintaro Jaya Sektor 7 Blok B-9, Tangerang Selatan', creditLimit: 25000000 },
    { id: 'C14', code: 'CUS-014', name: 'Komunitas Basket Kuningan', phone: '0856-7711-2233', type: 'COMMUNITY', customerTier: 'RETAIL', address: 'GOR Soemantri Brodjonegoro, Kuningan, Jakarta', creditLimit: 15000000 },
    { id: 'C15', code: 'CUS-015', name: 'Bagas Ramadhan', phone: '0821-4455-8800', type: 'RETAIL', customerTier: 'RETAIL', address: 'Jl. Rawamangun Muka No. 14, Jakarta Timur', creditLimit: 5000000 },
    { id: 'C16', code: 'CUS-016', name: 'Hotel Santika Premiere Slipi (Uniform Care)', phone: '021-5330-350', type: 'RETAIL', customerTier: 'JASA', address: 'Jl. Aipda K.S. Tubun No. 7, Jakarta Barat', creditLimit: 30000000 },
    { id: 'C17', code: 'CUS-017', name: 'Distro Kaki Lima Tangerang', phone: '0812-6565-4343', type: 'RETAIL', customerTier: 'GROSIR', address: 'Jl. Kisamaun No. 41, Pasar Lama, Tangerang', creditLimit: 28000000 },
    { id: 'C18', code: 'CUS-018', name: 'Rina Lestari', phone: '0878-9191-2020', type: 'RETAIL', customerTier: 'RETAIL', address: 'Jl. Pondokan Indah Sektor 2 No. 5, Jakarta Selatan', creditLimit: 7500000 },
    { id: 'C19', code: 'CUS-019', name: 'PT Garuda Fleet Services', phone: '021-5501-8899', type: 'RETAIL', customerTier: 'JASA', address: 'Area Perkantoran Bandara Soekarno-Hatta, Tangerang', creditLimit: 50000000 },
    { id: 'C20', code: 'CUS-020', name: 'Komunitas Hiking Nusantara', phone: '0813-2020-8877', type: 'COMMUNITY', customerTier: 'GROSIR', address: 'Jl. Pejaten Barat No. 32, Jakarta Selatan', creditLimit: 25000000 },
  ];
}

export interface ChronologicalSeedResult {
  vendors: Vendor[];
  products: Product[];
  customers: Customer[];
  inventoryBatches: InventoryBatch[];
  inventoryMovements: InventoryMovement[];
  purchaseOrders: PurchaseOrderRecord[];
  purchaseReturns: PurchaseReturnRecord[];
  payables: PayableInvoice[];
  salesOrders: SalesOrder[];
  salesReturns: SalesReturnRecord[];
  receivables: ReceivableInvoice[];
  journalEntries: JournalEntry[];
  allowanceRecords: AllowanceProvisionRecord[];
  discountAnalyses: DiscountAnalysisRecord[];
  initialCapital: number;
}

function addDaysIso(dateIso: string, days: number): string {
  const d = new Date(dateIso + 'T00:00:00Z');
  if (isNaN(d.getTime())) return dateIso;
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().split('T')[0];
}

function formatRp(amount: number): string {
  const abs = Math.abs(Math.round(amount));
  return 'Rp ' + abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function buildChronologicalSeedState(
  services: ShoeCareService[],
  chartOfAccounts: Account[]
): ChronologicalSeedResult {
  const vendors = getDefaultVendors();
  const products = getDefaultProducts15();
  const customers = getDefaultCustomers20();

  const vendorMap = new Map(vendors.map((v) => [v.id, v]));
  const productMap = new Map(products.map((p) => [p.id, p]));
  const serviceMap = new Map(services.map((s) => [s.id, s]));
  const customerMap = new Map(customers.map((c) => [c.id, c]));
  const coaName = (code: string, fallback: string) =>
    chartOfAccounts.find((a) => a.code === code)?.name || fallback;

  const inventoryBatches: InventoryBatch[] = [];
  const inventoryMovements: InventoryMovement[] = [];
  const purchaseOrders: PurchaseOrderRecord[] = [];
  const purchaseReturns: PurchaseReturnRecord[] = [];
  const payables: PayableInvoice[] = [];
  const salesOrders: SalesOrder[] = [];
  const salesReturns: SalesReturnRecord[] = [];
  const receivables: ReceivableInvoice[] = [];
  const journalEntries: JournalEntry[] = [];
  const allowanceRecords: AllowanceProvisionRecord[] = [];
  const discountAnalyses: DiscountAnalysisRecord[] = [];

  let batchSeq = 1;
  let movSeq = 1;
  let poSeq = 1;
  let apSeq = 1;
  let retPbSeq = 1;
  let invSeq = 1;
  let arSeq = 1;
  let retPjSeq = 1;
  let jeSeq = 1;

  const ownerStamp = {
    createdByUserId: 'USR-OWNER-01',
    createdByName: 'Hafizh Fadhlurrohman',
    createdByRole: 'OWNER' as UserRole,
  };
  const cashierStamp = {
    createdByUserId: 'USR-STAFF-01',
    createdByName: 'Raka Pratama',
    createdByRole: 'STAFF' as UserRole,
  };
  const warehouseStamp = {
    createdByUserId: 'USR-STAFF-02',
    createdByName: 'Sinta Maharani',
    createdByRole: 'STAFF' as UserRole,
  };

  const pushJE = (
    date: string,
    refNo: string,
    memo: string,
    lines: JournalLine[],
    actor = warehouseStamp,
    journalCategory?: JournalCategory,
    eventTitle?: string
  ): JournalEntry => {
    const je: JournalEntry = {
      id: `JE-${String(jeSeq++).padStart(4, '0')}`,
      date,
      refNo,
      memo,
      journalCategory,
      eventTitle: eventTitle || memo,
      lines,
      ...actor,
    };
    journalEntries.push(je);
    return je;
  };

  // Re-normalize Moving Average carrying unitCost across active batches of a product
  const syncMovingAvgCost = (productId: string, targetTotalBookValue?: number) => {
    const prod = productMap.get(productId);
    if (!prod || prod.valuationMethod !== 'MOVING_AVERAGE') return;
    const active = inventoryBatches.filter((b) => b.productId === productId && b.qtyRemaining > 0);
    const totalQty = active.reduce((s, b) => s + b.qtyRemaining, 0);
    if (totalQty <= 0) return;
    const val =
      targetTotalBookValue !== undefined
        ? targetTotalBookValue
        : active.reduce((s, b) => s + b.qtyRemaining * b.unitCost, 0);
    const avgCost = val / totalQty;
    for (const b of active) {
      b.unitCost = avgCost;
    }
  };

  // ------------------------------------------------------------------
  // 1. SALDO AWAL (2026-09-01 & 2026-09-02)
  // ------------------------------------------------------------------
  let openingInventoryTotal = 0;
  for (let i = 0; i < products.length; i++) {
    const p = products[i];
    const qty = p.initialStock || 0;
    const cost = p.initialCost || 0;
    const batchId = `B-${String(batchSeq++).padStart(3, '0')}`;
    const batchCode = `${p.sku}-09A`;
    const total = qty * cost;
    openingInventoryTotal += total;
    const defaultVendor = vendors[i % 5];

    inventoryBatches.push({
      id: batchId,
      productId: p.id,
      batchCode,
      date: '2026-09-01',
      qtyIn: qty,
      qtyRemaining: qty,
      unitCost: cost,
      grossUnitCost: cost,
      freightCost: 0,
      vendorId: defaultVendor.id,
      supplier: defaultVendor.name,
      valuationMethod: p.valuationMethod || 'FIFO',
    });

    inventoryMovements.push({
      id: `MOV-${String(movSeq++).padStart(3, '0')}`,
      date: '2026-09-01',
      type: 'IN_PURCHASE',
      productId: p.id,
      batchId,
      batchCode,
      refNo: 'SALDO-AWAL',
      qty,
      unitCost: cost,
      totalCost: total,
      note: `Stok Awal (${p.valuationMethod || 'FIFO'})`,
    });
  }

  const openingCash = 35000000;
  const openingBank = 85000000;
  const modalKasPersediaan = openingCash + openingBank + openingInventoryTotal;

  pushJE(
    '2026-09-01',
    'MODAL-AWAL',
    'Pendirian perusahaan & penyetoran modal awal kas, bank, serta persediaan (15 Item Barang)',
    [
      { accountCode: '1-1001', accountName: coaName('1-1001', 'Kas Tunai Kasir & Workshop'), debit: openingCash, credit: 0 },
      { accountCode: '1-1002', accountName: coaName('1-1002', 'Rekening Bank BCA Operasional'), debit: openingBank, credit: 0 },
      { accountCode: '1-1004', accountName: coaName('1-1004', 'Persediaan Sepatu & Aksesori (FIFO)'), debit: openingInventoryTotal, credit: 0 },
      { accountCode: '3-1001', accountName: coaName('3-1001', 'Modal Disetor Pemilik'), debit: 0, credit: modalKasPersediaan },
    ],
    ownerStamp,
    'GENERAL',
    'Pendirian perusahaan & penyetoran modal awal kas, bank, dan persediaan'
  );

  // Fixed Assets & Prepaid Insurance (2026-09-01)
  pushJE(
    '2026-09-01',
    'MODAL-ASET-AWAL',
    'Pengakuan Awal Plant Asset, Natural Resources, Aset Tak Berwujud & Asuransi 3 Tahun',
    [
      { accountCode: '1-2001', accountName: 'Tanah', debit: 400000000, credit: 0 },
      { accountCode: '1-2002', accountName: 'Gedung dan Bangunan', debit: 450000000, credit: 0 },
      { accountCode: '1-2004', accountName: 'Peralatan dan Mesin', debit: 140000000, credit: 0 },
      { accountCode: '1-2006', accountName: 'Perlengkapan Kantor (Aset Tetap)', debit: 80000000, credit: 0 },
      { accountCode: '1-2201', accountName: 'Aset Sumber Daya Alam (Natural Resources)', debit: 200000000, credit: 0 },
      { accountCode: '1-2301', accountName: 'Aset Tak Berwujud (Paten & Lisensi)', debit: 60000000, credit: 0 },
      { accountCode: '1-1005', accountName: 'Asuransi Dibayar Di Muka (3 Tahun)', debit: 36000000, credit: 0 },
      { accountCode: '1-2003', accountName: 'Akumulasi Penyusutan — Gedung & Bangunan', debit: 0, credit: 43000000 },
      { accountCode: '1-2005', accountName: 'Akumulasi Penyusutan — Peralatan & Mesin', debit: 0, credit: 27000000 },
      { accountCode: '1-2007', accountName: 'Akumulasi Penyusutan — Perlengkapan Kantor', debit: 0, credit: 10000000 },
      { accountCode: '1-2302', accountName: 'Akumulasi Amortisasi Aset Tak Berwujud', debit: 0, credit: 10000000 },
      { accountCode: '2-1003', accountName: 'Utang Pembelian Aset Tetap', debit: 0, credit: 50000000 },
      { accountCode: '2-2001', accountName: 'Provisi Restorasi Lingkungan (ARO)', debit: 0, credit: 15000000 },
      { accountCode: '3-1001', accountName: 'Modal Disetor Pemilik', debit: 0, credit: 1211000000 },
    ],
    ownerStamp,
    'GENERAL',
    'Penyetoran modal awal aset tetap showroom, mesin, paten & asuransi 3 tahun'
  );

  // Petty Cash Establishment (2026-09-02)
  pushJE(
    '2026-09-02',
    'KK-INIT-001',
    'Pembentukan Dana Kas Kecil Toko & Workshop (Metode Imprest)',
    [
      { accountCode: '1-1007', accountName: 'Kas Kecil (Petty Cash)', debit: 2000000, credit: 0 },
      { accountCode: '1-1002', accountName: 'Rekening Bank BCA Operasional', debit: 0, credit: 2000000 },
    ],
    ownerStamp,
    'CASH_BANK',
    'Pembentukan dana tetap kas kecil toko dari Bank BCA (Rp 2.000.000)'
  );

  // ------------------------------------------------------------------
  // 2. EVENT RUNNERS (PURCHASE, PURCHASE RETURN, SALE, SALES RETURN, SETTLEMENTS)
  // ------------------------------------------------------------------
  const recordPurchase = (ev: {
    date: string;
    vendorId: string;
    productId: string;
    batchCode: string;
    qty: number;
    unitCost: number;
    freightCost?: number;
    directDiscountAmount?: number;
    paymentSource: 'CASH' | 'BANK' | 'CREDIT';
    hasDiscountClause?: boolean;
    discountPercent?: number;
    discountDays?: number;
    netDays?: number;
    note?: string;
  }) => {
    const prod = productMap.get(ev.productId)!;
    const vendor = vendorMap.get(ev.vendorId)!;
    const freight = ev.freightCost || 0;
    const grossGoods = ev.qty * ev.unitCost;
    const totalInventoryIn = grossGoods + freight;
    const effectiveUnitCost = totalInventoryIn / ev.qty;
    const directDiscount = ev.directDiscountAmount || 0;
    const netPayable = totalInventoryIn - directDiscount;
    const refNo = `PO-2026-${String(poSeq++).padStart(3, '0')}`;
    const batchId = `B-${String(batchSeq++).padStart(3, '0')}`;

    const isMovingAvg = prod.valuationMethod === 'MOVING_AVERAGE';
    const prevActiveVal = isMovingAvg
      ? inventoryBatches
          .filter((b) => b.productId === prod.id && b.qtyRemaining > 0)
          .reduce((s, b) => s + b.qtyRemaining * b.unitCost, 0)
      : 0;

    inventoryBatches.push({
      id: batchId,
      productId: prod.id,
      batchCode: ev.batchCode,
      date: ev.date,
      qtyIn: ev.qty,
      qtyRemaining: ev.qty,
      unitCost: effectiveUnitCost,
      grossUnitCost: ev.unitCost,
      freightCost: freight,
      directDiscountAmount: directDiscount,
      netPayableAmount: netPayable,
      paymentSource: ev.paymentSource,
      vendorId: vendor.id,
      supplier: vendor.name,
      valuationMethod: prod.valuationMethod || 'FIFO',
    });

    if (isMovingAvg) {
      syncMovingAvgCost(prod.id, prevActiveVal + totalInventoryIn);
    }

    inventoryMovements.push({
      id: `MOV-${String(movSeq++).padStart(3, '0')}`,
      date: ev.date,
      type: 'IN_PURCHASE',
      productId: prod.id,
      batchId,
      batchCode: ev.batchCode,
      refNo,
      qty: ev.qty,
      unitCost: effectiveUnitCost,
      totalCost: totalInventoryIn,
      note:
        freight > 0
          ? `${vendor.name} (incl. Ongkir ${formatRp(freight)})`
          : ev.note || vendor.name,
    });

    const creditCode =
      ev.paymentSource === 'BANK'
        ? '1-1002'
        : ev.paymentSource === 'CREDIT'
        ? '2-1001'
        : '1-1001';
    const creditName =
      ev.paymentSource === 'BANK'
        ? 'Rekening Bank BCA Operasional'
        : ev.paymentSource === 'CREDIT'
        ? 'Utang Usaha Pemasok'
        : 'Kas Tunai Kasir & Workshop';

    const lines: JournalLine[] = [
      { accountCode: '1-1004', accountName: 'Persediaan Sepatu & Aksesori (FIFO)', debit: totalInventoryIn, credit: 0 },
    ];
    if (directDiscount > 0) {
      lines.push({ accountCode: '5-1002', accountName: 'Diskon Pembelian (Kontra HPP)', debit: 0, credit: directDiscount });
    }
    lines.push({ accountCode: creditCode, accountName: creditName, debit: 0, credit: netPayable });

    const je = pushJE(
      ev.date,
      refNo,
      `Pembelian ${prod.name} (${ev.qty} ${prod.unit}) Batch ${ev.batchCode} — ${vendor.name}${
        freight > 0 ? ` · Ongkir ${formatRp(freight)}` : ''
      }${directDiscount > 0 ? ` · Diskon ${formatRp(directDiscount)}` : ''}`,
      lines,
      warehouseStamp,
      'PURCHASE',
      `Pembelian ${ev.qty} ${prod.unit} ${prod.name} dari ${vendor.name} (${ev.paymentSource === 'CREDIT' ? 'Kredit' : ev.paymentSource === 'BANK' ? 'Transfer BCA' : 'Tunai'})`
    );

    const hasClause = ev.paymentSource === 'CREDIT' && Boolean(ev.hasDiscountClause);
    const dPct = hasClause ? ev.discountPercent || 0 : 0;
    const dDays = hasClause ? ev.discountDays || 0 : 0;
    const nDays = ev.netDays || 30;
    const termsLabel =
      ev.paymentSource === 'CREDIT'
        ? hasClause
          ? `${dPct}/${dDays}, n/${nDays}`
          : `n/${nDays} (Tanpa Diskon)`
        : ev.paymentSource === 'BANK'
        ? 'Transfer Bank (Lunas)'
        : 'Tunai (Lunas)';

    let payableId: string | undefined;
    if (ev.paymentSource === 'CREDIT') {
      payableId = `AP-${String(apSeq++).padStart(3, '0')}`;
      payables.unshift({
        id: payableId,
        billNo: refNo,
        supplierName: vendor.name,
        issueDate: ev.date,
        dueDate: addDaysIso(ev.date, nDays),
        description: `${ev.qty} ${prod.unit} ${prod.name} (Batch ${ev.batchCode})${
          freight > 0 ? ` + Beban Angkut ${formatRp(freight)}` : ''
        }`,
        productId: prod.id,
        batchId,
        batchCode: ev.batchCode,
        grossAmount: totalInventoryIn,
        directDiscountAmount: directDiscount,
        originalAmount: netPayable,
        hasDiscountClause: hasClause,
        discountPercent: dPct,
        discountDays: dDays,
        netDays: nDays,
        termsLabel,
        discountDeadlineDate: hasClause ? addDaysIso(ev.date, dDays) : undefined,
        paidAmount: 0,
        discountReceivedAmount: 0,
        status: 'OPEN',
        payments: [],
        history: [
          {
            id: `APH-${payableId}-1`,
            date: ev.date,
            refNo,
            actionType: 'CREDIT_PURCHASE',
            description: `Pembelian kredit ${prod.name} (${termsLabel})`,
            calculationDetail: `Tagihan Bersih ${formatRp(netPayable)}`,
            amount: netPayable,
          },
        ],
      });
    }

    const po: PurchaseOrderRecord = {
      id: `PO-REC-${poSeq - 1}`,
      refNo,
      date: ev.date,
      vendorId: vendor.id,
      supplierName: vendor.name,
      productId: prod.id,
      productName: prod.name,
      batchId,
      batchCode: ev.batchCode,
      qty: ev.qty,
      unitCost: effectiveUnitCost,
      grossTotal: grossGoods,
      freightCost: freight,
      directDiscountAmount: directDiscount,
      discountMode: directDiscount > 0 ? 'AMOUNT' : undefined,
      discountValue: directDiscount > 0 ? directDiscount : undefined,
      netTotal: netPayable,
      paymentSource: ev.paymentSource,
      termsLabel,
      payableId,
      journalEntryId: je.id,
      ...warehouseStamp,
    };
    purchaseOrders.unshift(po);
    return { po, batchId, payableId };
  };

  const recordPurchaseReturn = (ev: {
    date: string;
    batchCode: string;
    qty: number;
    refundTarget: 'PAYABLE' | 'CASH' | 'BANK';
    reason: string;
  }) => {
    const batch = inventoryBatches.find((b) => b.batchCode === ev.batchCode)!;
    const prod = productMap.get(batch.productId)!;
    const refNo = `RET-PB-${String(retPbSeq++).padStart(3, '0')}`;
    const prevActiveVal =
      prod.valuationMethod === 'MOVING_AVERAGE'
        ? inventoryBatches
            .filter((b) => b.productId === prod.id && b.qtyRemaining > 0)
            .reduce((s, b) => s + b.qtyRemaining * b.unitCost, 0)
        : 0;

    const unitCost = batch.unitCost;
    const totalReturnCost = Math.round(ev.qty * unitCost);
    batch.qtyRemaining -= ev.qty;

    if (prod.valuationMethod === 'MOVING_AVERAGE') {
      syncMovingAvgCost(prod.id, Math.max(0, prevActiveVal - totalReturnCost));
    }

    inventoryMovements.push({
      id: `MOV-${String(movSeq++).padStart(3, '0')}`,
      date: ev.date,
      type: 'OUT_RETURN_PURCHASE',
      productId: prod.id,
      batchId: batch.id,
      batchCode: batch.batchCode,
      refNo,
      qty: ev.qty,
      unitCost,
      totalCost: totalReturnCost,
      note: ev.reason,
    });

    const linkedPayable =
      ev.refundTarget === 'PAYABLE'
        ? payables.find(
            (p) =>
              (p.batchId === batch.id || p.supplierName === batch.supplier) &&
              p.originalAmount - p.paidAmount - p.discountReceivedAmount > 0
          )
        : undefined;

    let payableReduction = 0;
    let cashRefund = totalReturnCost;
    if (linkedPayable) {
      const rem = linkedPayable.originalAmount - linkedPayable.paidAmount - linkedPayable.discountReceivedAmount;
      payableReduction = Math.min(rem, totalReturnCost);
      cashRefund = totalReturnCost - payableReduction;
      linkedPayable.originalAmount -= payableReduction;
      if (linkedPayable.originalAmount - linkedPayable.paidAmount - linkedPayable.discountReceivedAmount <= 0) {
        linkedPayable.status = 'PAID';
      }
      linkedPayable.history.push({
        id: `APH-RET-${retPbSeq}`,
        date: ev.date,
        refNo,
        actionType: 'PAYMENT',
        description: `Retur Pembelian (${ev.qty} ${prod.unit} ${batch.batchCode}): ${ev.reason}`,
        calculationDetail: `Pengurangan Utang ${formatRp(payableReduction)}`,
        amount: payableReduction,
      });
    }

    const lines: JournalLine[] = [];
    if (payableReduction > 0) {
      lines.push({ accountCode: '2-1001', accountName: 'Utang Usaha Pemasok', debit: payableReduction, credit: 0 });
    }
    if (cashRefund > 0) {
      const refundCode = ev.refundTarget === 'CASH' ? '1-1001' : '1-1002';
      lines.push({
        accountCode: refundCode,
        accountName: coaName(refundCode, 'Rekening Bank BCA Operasional'),
        debit: cashRefund,
        credit: 0,
      });
    }
    lines.push({
      accountCode: '1-1004',
      accountName: 'Persediaan Sepatu & Aksesori (FIFO)',
      debit: 0,
      credit: totalReturnCost,
    });

    const je = pushJE(
      ev.date,
      refNo,
      `Retur Pembelian ${ev.qty} ${prod.unit} ${prod.name} (${batch.batchCode}) — ${ev.reason}`,
      lines,
      warehouseStamp,
      'PURCHASE',
      `Retur pembelian ${ev.qty} ${prod.unit} ${prod.name} (${batch.batchCode}) kepada ${batch.supplier || 'vendor'}`
    );

    purchaseReturns.unshift({
      id: `PRET-${retPbSeq - 1}`,
      refNo,
      date: ev.date,
      batchId: batch.id,
      batchCode: batch.batchCode,
      productId: prod.id,
      productName: prod.name,
      supplierName: batch.supplier || '-',
      qty: ev.qty,
      unitCost,
      totalReturnCost,
      refundTarget: ev.refundTarget,
      reason: ev.reason,
      journalEntryId: je.id,
      ...warehouseStamp,
    });
  };

  const recordPayablePayment = (ev: {
    date: string;
    billNo: string;
    withDiscount: boolean;
    sourceCode: '1-1001' | '1-1002';
  }) => {
    const inv = payables.find((p) => p.billNo === ev.billNo)!;
    const rem = inv.originalAmount - inv.paidAmount - inv.discountReceivedAmount;
    const disc = ev.withDiscount && inv.hasDiscountClause ? Math.round(rem * (inv.discountPercent / 100)) : 0;
    const cashPaid = rem - disc;
    const refNo = `BYR-AP-${inv.billNo.slice(-3)}`;

    const lines: JournalLine[] = [
      { accountCode: '2-1001', accountName: 'Utang Usaha Pemasok', debit: rem, credit: 0 },
    ];
    if (disc > 0) {
      lines.push({ accountCode: '5-1002', accountName: 'Diskon Pembelian (Kontra HPP)', debit: 0, credit: disc });
    }
    lines.push({
      accountCode: ev.sourceCode,
      accountName: coaName(ev.sourceCode, 'Rekening Bank BCA Operasional'),
      debit: 0,
      credit: cashPaid,
    });

    const je = pushJE(
      ev.date,
      refNo,
      `Pelunasan Utang ${inv.billNo} (${inv.supplierName})${disc > 0 ? ` · Diskon Termin ${formatRp(disc)}` : ''}`,
      lines,
      ownerStamp,
      'CASH_OUT',
      `Pembayaran utang usaha ${inv.billNo} ke ${inv.supplierName}${disc > 0 ? ` (diskon ${inv.discountPercent}%)` : ''}`
    );

    inv.paidAmount += cashPaid;
    inv.discountReceivedAmount += disc;
    inv.status = 'PAID';
    inv.payments.push({
      id: `APP-${inv.id}-1`,
      refNo,
      date: ev.date,
      paymentType: disc > 0 ? 'WITH_DISCOUNT' : 'NO_DISCOUNT_REGULAR',
      cashPaid,
      discountReceived: disc,
      totalSettled: rem,
      sourceAccountCode: ev.sourceCode,
      notes: disc > 0 ? `Lunas dengan diskon ${inv.discountPercent}%` : 'Lunas reguler',
      journalEntryId: je.id,
    });
    inv.history.push({
      id: `APH-${inv.id}-2`,
      date: ev.date,
      refNo,
      actionType: disc > 0 ? 'DISCOUNT_PAYMENT' : 'PAYMENT',
      description: disc > 0 ? 'Pelunasan Utang dengan Diskon Pembelian' : 'Pelunasan Utang Reguler',
      calculationDetail: `Dibayar ${formatRp(cashPaid)}${disc > 0 ? ` + Diskon ${formatRp(disc)}` : ''}`,
      amount: rem,
    });
  };

  const allocateForSale = (
    productId: string,
    qty: number,
    preferredBatchCode?: string
  ): { allocations: FIFOLayerAllocation[]; totalCOGS: number } => {
    const prod = productMap.get(productId)!;
    const method: ValuationMethod = prod.valuationMethod || 'FIFO';
    let candidates = inventoryBatches
      .filter((b) => b.productId === productId && b.qtyRemaining > 0)
      .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));

    if (method === 'SELECTIVE' && preferredBatchCode) {
      const pref = candidates.find((b) => b.batchCode === preferredBatchCode);
      if (pref) {
        candidates = [pref, ...candidates.filter((b) => b.id !== pref.id)];
      }
    }

    if (method === 'MOVING_AVERAGE') {
      const totalQty = candidates.reduce((s, b) => s + b.qtyRemaining, 0);
      const totalVal = candidates.reduce((s, b) => s + b.qtyRemaining * b.unitCost, 0);
      const avg = totalQty > 0 ? totalVal / totalQty : 0;
      const totalCOGS = qty === totalQty ? Math.round(totalVal) : Math.round(qty * avg);

      let need = qty;
      const allocations: FIFOLayerAllocation[] = [];
      let allocatedCostSum = 0;

      for (let idx = 0; idx < candidates.length; idx++) {
        const b = candidates[idx];
        if (need <= 0) break;
        const take = Math.min(b.qtyRemaining, need);
        const before = b.qtyRemaining;
        b.qtyRemaining -= take;
        need -= take;
        const isLast = need === 0;
        const subCost = isLast ? totalCOGS - allocatedCostSum : Math.round(take * avg);
        allocatedCostSum += subCost;

        allocations.push({
          batchId: b.id,
          batchCode: b.batchCode,
          date: b.date,
          unitCost: avg,
          qtyTaken: take,
          subtotalCost: subCost,
          remainingBefore: before,
          remainingAfter: b.qtyRemaining,
        });
      }

      syncMovingAvgCost(productId, Math.max(0, totalVal - totalCOGS));
      return { allocations, totalCOGS };
    }

    // FIFO or SELECTIVE
    let need = qty;
    let totalCOGS = 0;
    const allocations: FIFOLayerAllocation[] = [];
    for (const b of candidates) {
      if (need <= 0) break;
      const take = Math.min(b.qtyRemaining, need);
      const before = b.qtyRemaining;
      const cost = Math.round(take * b.unitCost);
      b.qtyRemaining -= take;
      need -= take;
      totalCOGS += cost;
      allocations.push({
        batchId: b.id,
        batchCode: b.batchCode,
        date: b.date,
        unitCost: b.unitCost,
        qtyTaken: take,
        subtotalCost: cost,
        remainingBefore: before,
        remainingAfter: b.qtyRemaining,
      });
    }
    return { allocations, totalCOGS };
  };

  const recordSale = (ev: {
    date: string;
    customerId: string;
    paymentMethod: 'CASH' | 'BANK' | 'CREDIT';
    items: {
      productId: string;
      itemKind: 'PRODUCT' | 'SERVICE';
      qty: number;
      unitPrice?: number;
      preferredBatchCode?: string;
    }[];
    tradeDiscountAmount?: number;
    tradeDiscountNote?: string;
    hasDiscountClause?: boolean;
    discountPercent?: number;
    discountDays?: number;
    netDays?: number;
  }) => {
    const cust = customerMap.get(ev.customerId)!;
    const invoiceNo = `INV-2026-${String(invSeq++).padStart(3, '0')}`;
    let goodsGross = 0;
    let serviceGross = 0;
    let totalCOGS = 0;
    const orderItems: SalesOrderItem[] = [];

    for (const item of ev.items) {
      if (item.itemKind === 'SERVICE') {
        const srv = serviceMap.get(item.productId)!;
        const price = item.unitPrice ?? srv.price;
        const sub = item.qty * price;
        serviceGross += sub;
        orderItems.push({
          productId: srv.id,
          productName: srv.name,
          itemKind: 'SERVICE',
          qty: item.qty,
          unitPrice: price,
          subtotal: sub,
          cogs: 0,
          allocations: [],
        });
      } else {
        const prod = productMap.get(item.productId)!;
        const price = item.unitPrice ?? prod.defaultPrice;
        const sub = item.qty * price;
        const { allocations, totalCOGS: itemCogs } = allocateForSale(
          prod.id,
          item.qty,
          item.preferredBatchCode
        );
        goodsGross += sub;
        totalCOGS += itemCogs;
        orderItems.push({
          productId: prod.id,
          productName: prod.name,
          itemKind: 'PRODUCT',
          qty: item.qty,
          preferredBatchId: allocations[0]?.batchId,
          unitPrice: price,
          subtotal: sub,
          cogs: itemCogs,
          allocations,
        });

        for (const alloc of allocations) {
          inventoryMovements.push({
            id: `MOV-${String(movSeq++).padStart(3, '0')}`,
            date: ev.date,
            type: 'OUT_SALE',
            productId: prod.id,
            batchId: alloc.batchId,
            batchCode: alloc.batchCode,
            refNo: invoiceNo,
            qty: alloc.qtyTaken,
            unitCost: alloc.unitCost,
            totalCost: alloc.subtotalCost,
            note: `Penjualan (${prod.valuationMethod || 'FIFO'}) — ${cust.name}`,
          });
        }
      }
    }

    const grossSale = goodsGross + serviceGross;
    const tradeDisc = ev.tradeDiscountAmount || 0;
    const netSale = grossSale - tradeDisc;

    const debitCode =
      ev.paymentMethod === 'BANK'
        ? '1-1002'
        : ev.paymentMethod === 'CREDIT'
        ? '1-1003'
        : '1-1001';

    const lines: JournalLine[] = [
      { accountCode: debitCode, accountName: coaName(debitCode, 'Kas / Bank / Piutang'), debit: netSale, credit: 0 },
    ];
    if (tradeDisc > 0) {
      lines.push({ accountCode: '4-1003', accountName: 'Diskon & Potongan Penjualan', debit: tradeDisc, credit: 0 });
    }
    if (goodsGross > 0) {
      lines.push({ accountCode: '4-1001', accountName: 'Pendapatan Penjualan Sepatu & Aksesori', debit: 0, credit: goodsGross });
    }
    if (serviceGross > 0) {
      lines.push({ accountCode: '4-1002', accountName: 'Pendapatan Jasa Cuci & Perawatan Sepatu', debit: 0, credit: serviceGross });
    }
    if (totalCOGS > 0) {
      lines.push({ accountCode: '5-1001', accountName: 'Beban Pokok Penjualan (HPP)', debit: totalCOGS, credit: 0 });
      lines.push({ accountCode: '1-1004', accountName: 'Persediaan Sepatu & Aksesori (FIFO)', debit: 0, credit: totalCOGS });
    }

    const hasClause = ev.paymentMethod === 'CREDIT' && Boolean(ev.hasDiscountClause);
    const dPct = hasClause ? ev.discountPercent || 0 : 0;
    const dDays = hasClause ? ev.discountDays || 0 : 0;
    const nDays = ev.netDays || 30;
    const termsLabel =
      ev.paymentMethod === 'CREDIT'
        ? hasClause
          ? `${dPct}/${dDays}, n/${nDays}`
          : `n/${nDays} (Tanpa Diskon)`
        : undefined;

    pushJE(
      ev.date,
      invoiceNo,
      `Penjualan ${invoiceNo} kpd ${cust.name} (${ev.paymentMethod})${
        tradeDisc > 0 ? ` · Diskon ${formatRp(tradeDisc)}` : ''
      }`,
      lines,
      cashierStamp,
      'SALES',
      `Penjualan ${orderItems.map((i) => `${i.qty}x ${i.productName}`).slice(0, 2).join(', ')}${orderItems.length > 2 ? ` +${orderItems.length - 2} item` : ''} kepada ${cust.name}`
    );

    const order: SalesOrder = {
      invoiceNo,
      date: ev.date,
      customerId: cust.id,
      customerName: cust.name,
      paymentMethod: ev.paymentMethod,
      items: orderItems,
      grossSale,
      tradeDiscountMode: tradeDisc > 0 ? 'AMOUNT' : undefined,
      tradeDiscountValue: tradeDisc > 0 ? tradeDisc : undefined,
      tradeDiscountAmount: tradeDisc,
      tradeDiscountNote: ev.tradeDiscountNote,
      paymentTermsLabel: termsLabel,
      totalSale: netSale,
      totalCOGS,
      grossProfit: netSale - totalCOGS,
      ...cashierStamp,
    };
    salesOrders.push(order);

    if (ev.paymentMethod === 'CREDIT') {
      const arId = `AR-${String(arSeq++).padStart(3, '0')}`;
      receivables.unshift({
        id: arId,
        invoiceNo,
        customerId: cust.id,
        customerName: cust.name,
        issueDate: ev.date,
        dueDate: addDaysIso(ev.date, nDays),
        description: orderItems.map((i) => `${i.productName} x${i.qty}`).join(', '),
        hasDiscountClause: hasClause,
        discountPercent: dPct,
        discountDays: dDays,
        netDays: nDays,
        termsLabel: termsLabel || `n/${nDays}`,
        discountDeadlineDate: hasClause ? addDaysIso(ev.date, dDays) : undefined,
        revenueAccountCode: goodsGross >= serviceGross ? '4-1001' : '4-1002',
        grossAmount: grossSale,
        tradeDiscountAmount: tradeDisc,
        tradeDiscountNote: ev.tradeDiscountNote,
        originalAmount: netSale,
        paidAmount: 0,
        discountTakenAmount: 0,
        writtenOffAmount: 0,
        recoveredAmount: 0,
        status: 'OPEN',
        payments: [],
        history: [
          {
            id: `ARH-${arId}-1`,
            date: ev.date,
            refNo: invoiceNo,
            actionType: 'CREDIT_SALE',
            description: `Penjualan kredit ${cust.name} (${termsLabel})`,
            calculationDetail: `Tagihan Bersih ${formatRp(netSale)}`,
            amount: netSale,
          },
        ],
      });
    }
    return order;
  };

  const recordSalesReturn = (ev: {
    date: string;
    invoiceNo: string;
    productId: string;
    qty: number;
    refundMethod: 'RECEIVABLE' | 'CASH' | 'BANK';
    reason: string;
  }) => {
    const order = salesOrders.find((o) => o.invoiceNo === ev.invoiceNo)!;
    const item = order.items.find((i) => i.productId === ev.productId && i.itemKind !== 'SERVICE')!;
    const prod = productMap.get(ev.productId)!;
    const refNo = `RET-PJ-${String(retPjSeq++).padStart(3, '0')}`;

    const netRatio = order.grossSale && order.grossSale > 0 ? order.totalSale / order.grossSale : 1;
    const unitReturnPrice = Math.round(item.unitPrice * netRatio);
    const totalRefundAmount = ev.qty * unitReturnPrice;

    const prevActiveVal =
      prod.valuationMethod === 'MOVING_AVERAGE'
        ? inventoryBatches
            .filter((b) => b.productId === prod.id && b.qtyRemaining > 0)
            .reduce((s, b) => s + b.qtyRemaining * b.unitCost, 0)
        : 0;

    let remainingToRestore = ev.qty;
    let totalRestoredCogs = 0;
    let restoredBatchCode = '';

    const allocsReversed = [...item.allocations].reverse();
    for (const alloc of allocsReversed) {
      if (remainingToRestore <= 0) break;
      const restoreQty = Math.min(alloc.qtyTaken, remainingToRestore);
      const restoreCost =
        restoreQty === alloc.qtyTaken
          ? alloc.subtotalCost
          : Math.round(restoreQty * alloc.unitCost);
      const batch = inventoryBatches.find((b) => b.id === alloc.batchId);
      if (batch) {
        batch.qtyRemaining += restoreQty;
        restoredBatchCode = restoredBatchCode || batch.batchCode;
      }
      totalRestoredCogs += restoreCost;
      remainingToRestore -= restoreQty;

      inventoryMovements.push({
        id: `MOV-${String(movSeq++).padStart(3, '0')}`,
        date: ev.date,
        type: 'IN_RETURN_SALE',
        productId: prod.id,
        batchId: alloc.batchId,
        batchCode: alloc.batchCode,
        refNo,
        qty: restoreQty,
        unitCost: restoreQty > 0 ? restoreCost / restoreQty : 0,
        totalCost: restoreCost,
        note: `Retur Penjualan ${ev.invoiceNo}: ${ev.reason}`,
      });
    }

    if (prod.valuationMethod === 'MOVING_AVERAGE') {
      syncMovingAvgCost(prod.id, prevActiveVal + totalRestoredCogs);
    }

    item.returnedQty = (item.returnedQty || 0) + ev.qty;
    order.returnedAmount = (order.returnedAmount || 0) + totalRefundAmount;

    const linkedAr =
      ev.refundMethod === 'RECEIVABLE'
        ? receivables.find((r) => r.invoiceNo === ev.invoiceNo)
        : undefined;
    let arReduction = 0;
    let cashRefund = totalRefundAmount;
    if (linkedAr) {
      const rem = linkedAr.originalAmount - linkedAr.paidAmount - linkedAr.discountTakenAmount - linkedAr.writtenOffAmount;
      arReduction = Math.min(rem, totalRefundAmount);
      cashRefund = totalRefundAmount - arReduction;
      linkedAr.originalAmount -= arReduction;
      if (linkedAr.originalAmount - linkedAr.paidAmount - linkedAr.discountTakenAmount - linkedAr.writtenOffAmount <= 0) {
        linkedAr.status = 'PAID';
      }
      linkedAr.history.push({
        id: `ARH-RET-${retPjSeq}`,
        date: ev.date,
        refNo,
        actionType: 'PAYMENT',
        description: `Retur Penjualan (${ev.qty} ${prod.unit} ${prod.name}): ${ev.reason}`,
        calculationDetail: `Pengurangan Piutang ${formatRp(arReduction)}`,
        amount: arReduction,
      });
    }

    const lines: JournalLine[] = [
      { accountCode: '4-1003', accountName: 'Diskon & Potongan Penjualan', debit: totalRefundAmount, credit: 0 },
    ];
    if (arReduction > 0) {
      lines.push({ accountCode: '1-1003', accountName: 'Piutang Usaha Pelanggan', debit: 0, credit: arReduction });
    }
    if (cashRefund > 0) {
      const refundAcc = ev.refundMethod === 'CASH' ? '1-1001' : '1-1002';
      lines.push({ accountCode: refundAcc, accountName: coaName(refundAcc, 'Kas / Bank'), debit: 0, credit: cashRefund });
    }
    if (totalRestoredCogs > 0) {
      lines.push({ accountCode: '1-1004', accountName: 'Persediaan Sepatu & Aksesori (FIFO)', debit: totalRestoredCogs, credit: 0 });
      lines.push({ accountCode: '5-1001', accountName: 'Beban Pokok Penjualan (HPP)', debit: 0, credit: totalRestoredCogs });
    }

    const je = pushJE(
      ev.date,
      refNo,
      `Retur Penjualan ${ev.invoiceNo} (${ev.qty} ${prod.unit} ${prod.name}) — ${ev.reason}`,
      lines,
      cashierStamp,
      'SALES',
      `Retur penjualan ${ev.qty} ${prod.unit} ${prod.name} dari ${order.customerName} (${ev.invoiceNo})`
    );

    salesReturns.unshift({
      id: `SRET-${retPjSeq - 1}`,
      refNo,
      date: ev.date,
      invoiceNo: ev.invoiceNo,
      customerId: order.customerId,
      customerName: order.customerName,
      productId: prod.id,
      productName: prod.name,
      qty: ev.qty,
      unitPrice: unitReturnPrice,
      totalRefundAmount,
      totalRestoredCogs,
      refundMethod: ev.refundMethod,
      reason: ev.reason,
      restoredBatchCode,
      journalEntryId: je.id,
      ...cashierStamp,
    });
  };

  const recordReceivableSettlement = (ev: {
    date: string;
    invoiceNo: string;
    amountToSettle?: number;
    withDiscount: boolean;
    targetCode: '1-1001' | '1-1002';
  }) => {
    const inv = receivables.find((r) => r.invoiceNo === ev.invoiceNo)!;
    const rem = inv.originalAmount - inv.paidAmount - inv.discountTakenAmount - inv.writtenOffAmount;
    const principal = ev.amountToSettle ? Math.min(rem, ev.amountToSettle) : rem;
    const disc = ev.withDiscount && inv.hasDiscountClause ? Math.round(principal * (inv.discountPercent / 100)) : 0;
    const cashReceived = principal - disc;
    const seqSuffix = inv.payments.length > 0 ? `-${inv.payments.length + 1}` : '';
    const refNo = `BYR-AR-${inv.invoiceNo.slice(-3)}${seqSuffix}`;

    const lines: JournalLine[] = [
      { accountCode: ev.targetCode, accountName: coaName(ev.targetCode, 'Rekening Bank BCA Operasional'), debit: cashReceived, credit: 0 },
    ];
    if (disc > 0) {
      lines.push({ accountCode: '4-1003', accountName: 'Diskon & Potongan Penjualan', debit: disc, credit: 0 });
    }
    lines.push({ accountCode: '1-1003', accountName: 'Piutang Usaha Pelanggan', debit: 0, credit: principal });

    const je = pushJE(
      ev.date,
      refNo,
      `Pelunasan Piutang ${inv.invoiceNo} (${inv.customerName})${disc > 0 ? ` · Diskon Termin ${formatRp(disc)}` : ''}`,
      lines,
      ownerStamp,
      'CASH_IN',
      `Penerimaan pelunasan piutang ${inv.invoiceNo} dari ${inv.customerName}${disc > 0 ? ` (diskon ${inv.discountPercent}%)` : ''}`
    );

    inv.paidAmount += cashReceived;
    inv.discountTakenAmount += disc;
    const after = inv.originalAmount - inv.paidAmount - inv.discountTakenAmount - inv.writtenOffAmount;
    inv.status = after <= 0 ? 'PAID' : 'PARTIAL';
    inv.payments.push({
      id: `ARP-${inv.id}-${inv.payments.length + 1}`,
      refNo,
      date: ev.date,
      paymentType: disc > 0 ? 'WITH_DISCOUNT' : 'NO_DISCOUNT_REGULAR',
      cashReceived,
      discountGiven: disc,
      totalSettled: principal,
      targetAccountCode: ev.targetCode,
      notes: disc > 0 ? `Pelunasan cepat dengan diskon ${inv.discountPercent}%` : 'Pelunasan piutang reguler',
      journalEntryId: je.id,
    });
    inv.history.push({
      id: `ARH-${inv.id}-${inv.history.length + 1}`,
      date: ev.date,
      refNo,
      actionType: disc > 0 ? 'DISCOUNT_PAYMENT' : 'PAYMENT',
      description: disc > 0 ? 'Pelunasan Piutang dengan Diskon' : 'Pembayaran Piutang Reguler',
      calculationDetail: `Diterima ${formatRp(cashReceived)}${disc > 0 ? ` + Diskon ${formatRp(disc)}` : ''}`,
      amount: principal,
    });
  };

  // ==================================================================
  // 3. CHRONOLOGICAL 3-MONTH TRANSACTIONS: SEPTEMBER – NOVEMBER 2026
  // (20 Purchases + 2 Purchase Returns + 20 Sales + 2 Sales Returns + Settlements)
  // ==================================================================

  // --- SEPTEMBER 2026 ---
  // PB-01 (Sep 03): Sneakers Urban Low via Bank + Beban Angkut
  recordPurchase({ date: '2026-09-03', vendorId: 'V01', productId: 'P01', batchCode: 'SNK-01-09B', qty: 10, unitCost: 290000, freightCost: 100000, paymentSource: 'BANK' });
  // PB-02 (Sep 05): Sendal Selop EVA (Moving Average) via Cash
  recordPurchase({ date: '2026-09-05', vendorId: 'V13', productId: 'P06', batchCode: 'SDS-01-09B', qty: 16, unitCost: 85000, paymentSource: 'CASH' });
  // PJ-01 (Sep 06): Penjualan Tunai Sneakers + Insole + Fast Clean (Walk-in)
  recordSale({
    date: '2026-09-06', customerId: 'C01', paymentMethod: 'CASH',
    items: [
      { productId: 'P01', itemKind: 'PRODUCT', qty: 6 },
      { productId: 'P08', itemKind: 'PRODUCT', qty: 4 },
      { productId: 'SRV-FC', itemKind: 'SERVICE', qty: 3 },
    ],
  });
  // PB-03 (Sep 08): Sepatu Olahraga AeroRun Kredit + Diskon Termin 3/10, n/30
  const po03 = recordPurchase({ date: '2026-09-08', vendorId: 'V18', productId: 'P03', batchCode: 'SPT-01-09B', qty: 12, unitCost: 360000, freightCost: 120000, paymentSource: 'CREDIT', hasDiscountClause: true, discountPercent: 3, discountDays: 10, netDays: 30 });
  // PJ-02 (Sep 10): Penjualan Kredit Komunitas Lari Senayan (2/10, n/30)
  const inv002 = recordSale({
    date: '2026-09-10', customerId: 'C02', paymentMethod: 'CREDIT',
    items: [
      { productId: 'P03', itemKind: 'PRODUCT', qty: 8 },
      { productId: 'P05', itemKind: 'PRODUCT', qty: 6 },
    ],
    hasDiscountClause: true, discountPercent: 2, discountDays: 10, netDays: 30,
  });
  // PB-04 (Sep 12): Tali Sepatu Waxed (Moving Avg) Tunai + Diskon Faktur Langsung
  recordPurchase({ date: '2026-09-12', vendorId: 'V09', productId: 'P10', batchCode: 'LCE-01-09B', qty: 30, unitCost: 14000, directDiscountAmount: 20000, paymentSource: 'CASH' });
  // PJ-03 (Sep 14): Penjualan Bank Kolektor Sneakers (SELECTIVE High-Top & Oxford + Jasa Deep Clean)
  const inv003 = recordSale({
    date: '2026-09-14', customerId: 'C03', paymentMethod: 'BANK',
    items: [
      { productId: 'P13', itemKind: 'PRODUCT', qty: 3, preferredBatchCode: 'SNK-02-09A' },
      { productId: 'P02', itemKind: 'PRODUCT', qty: 2, preferredBatchCode: 'FRM-01-09A' },
      { productId: 'SRV-DC', itemKind: 'SERVICE', qty: 2 },
    ],
  });
  // PB-05 (Sep 16): Boots Chelsea (Selective) Kredit + Beban Angkut
  const po05 = recordPurchase({ date: '2026-09-16', vendorId: 'V12', productId: 'P14', batchCode: 'BTS-01-09B', qty: 6, unitCost: 540000, freightCost: 60000, paymentSource: 'CREDIT', hasDiscountClause: true, discountPercent: 2, discountDays: 10, netDays: 30 });
  // Pelunasan Utang PB-03 dengan diskon 3% (Sep 17)
  recordPayablePayment({ date: '2026-09-17', billNo: po03.po.refNo, withDiscount: true, sourceCode: '1-1002' });
  // Pelunasan Piutang PJ-02 dengan diskon 2% (Sep 18)
  recordReceivableSettlement({ date: '2026-09-18', invoiceNo: inv002.invoiceNo, withDiscount: true, targetCode: '1-1002' });
  // PB-06 (Sep 19): Insole Orthopedic (Moving Average) Kredit n/30
  const po06 = recordPurchase({ date: '2026-09-19', vendorId: 'V11', productId: 'P08', batchCode: 'INS-01-09B', qty: 20, unitCost: 40000, paymentSource: 'CREDIT', hasDiscountClause: false, netDays: 30 });
  // PJ-04 (Sep 21): Penjualan Jasa Korporat Sudirman Kredit (n/30)
  const inv004 = recordSale({
    date: '2026-09-21', customerId: 'C04', paymentMethod: 'CREDIT',
    items: [
      { productId: 'SRV-DC', itemKind: 'SERVICE', qty: 30 },
      { productId: 'SRV-RP', itemKind: 'SERVICE', qty: 10 },
    ],
    hasDiscountClause: false, netDays: 30,
  });
  // PB-07 (Sep 23): Lem PU & Shoe Care Kit via Bank
  recordPurchase({ date: '2026-09-23', vendorId: 'V05', productId: 'P11', batchCode: 'GLU-01-09B', qty: 20, unitCost: 24000, paymentSource: 'BANK' });
  recordPurchase({ date: '2026-09-24', vendorId: 'V16', productId: 'P15', batchCode: 'KIT-01-09B', qty: 15, unitCost: 70000, paymentSource: 'BANK' });
  // RET-PJ-01 (Sep 25): Retur Penjualan 1 psg Sneakers High-Top dr INV-2026-003 (ukuran tidak pas, refund Bank)
  recordSalesReturn({ date: '2026-09-25', invoiceNo: inv003.invoiceNo, productId: 'P13', qty: 1, refundMethod: 'BANK', reason: 'Tukar ukuran EU 43 kosong, dana dikembalikan via BCA' });
  // PJ-05 (Sep 26): Penjualan Grosir Toko Langkah Maju Depok (Kredit 2/10, n/30 + Diskon Dagang)
  const inv005 = recordSale({
    date: '2026-09-26', customerId: 'C05', paymentMethod: 'CREDIT',
    items: [
      { productId: 'P01', itemKind: 'PRODUCT', qty: 10 },
      { productId: 'P06', itemKind: 'PRODUCT', qty: 15 },
      { productId: 'P10', itemKind: 'PRODUCT', qty: 20 },
    ],
    tradeDiscountAmount: 250000,
    tradeDiscountNote: 'Diskon Pembelian Grosir Depok',
    hasDiscountClause: true, discountPercent: 2, discountDays: 10, netDays: 30,
  });
  // PB-08 (Sep 28): Outsole Karet Anti-Slip Kredit + Diskon Faktur
  const po08 = recordPurchase({ date: '2026-09-28', vendorId: 'V03', productId: 'P09', batchCode: 'OUT-01-09B', qty: 20, unitCost: 58000, directDiscountAmount: 60000, paymentSource: 'CREDIT', hasDiscountClause: true, discountPercent: 2, discountDays: 15, netDays: 30 });
  // PJ-06 (Sep 29): Penjualan Bank Urban Kicks Bekasi
  recordSale({
    date: '2026-09-29', customerId: 'C06', paymentMethod: 'BANK',
    items: [
      { productId: 'P04', itemKind: 'PRODUCT', qty: 6 },
      { productId: 'P15', itemKind: 'PRODUCT', qty: 8 },
    ],
  });

  // --- OKTOBER 2026 ---
  // PB-09 (Oct 02): Sendal Gunung Trail Grip Kredit + Ongkir
  const po09 = recordPurchase({ date: '2026-10-02', vendorId: 'V04', productId: 'P05', batchCode: 'SDG-01-10A', qty: 18, unitCost: 135000, freightCost: 90000, paymentSource: 'CREDIT', hasDiscountClause: false, netDays: 30 });
  // PJ-07 (Oct 04): Penjualan Tunai Andi Wijaya (Sepatu Kasual + Care Kit + Unyellowing)
  recordSale({
    date: '2026-10-04', customerId: 'C07', paymentMethod: 'CASH',
    items: [
      { productId: 'P04', itemKind: 'PRODUCT', qty: 2 },
      { productId: 'P15', itemKind: 'PRODUCT', qty: 2 },
      { productId: 'SRV-UY', itemKind: 'SERVICE', qty: 2 },
    ],
  });
  // Pelunasan Piutang INV-2026-005 (Oct 05, dalam masa diskon)
  recordReceivableSettlement({ date: '2026-10-05', invoiceNo: inv005.invoiceNo, withDiscount: true, targetCode: '1-1002' });
  // PB-10 (Oct 06): Sepatu Formal Oxford (Selective) Kredit + Diskon Faktur
  const po10 = recordPurchase({ date: '2026-10-06', vendorId: 'V02', productId: 'P02', batchCode: 'FRM-01-10A', qty: 8, unitCost: 470000, directDiscountAmount: 120000, paymentSource: 'CREDIT', hasDiscountClause: true, discountPercent: 2, discountDays: 10, netDays: 30 });
  // RET-PB-01 (Oct 08): Retur Pembelian 2 psg Boots Chelsea dr BTS-01-09B (jahitan sol kurang rapi, kurangi utang)
  recordPurchaseReturn({ date: '2026-10-08', batchCode: 'BTS-01-09B', qty: 2, refundTarget: 'PAYABLE', reason: 'Cacat jahitan welt pada 2 pasang ukuran 41' });
  // PJ-08 (Oct 10): Penjualan Kredit Klub Sepeda & Trail Bogor (n/30)
  const inv008 = recordSale({
    date: '2026-10-10', customerId: 'C09', paymentMethod: 'CREDIT',
    items: [
      { productId: 'P05', itemKind: 'PRODUCT', qty: 12 },
      { productId: 'P12', itemKind: 'PRODUCT', qty: 15 },
    ],
    hasDiscountClause: false, netDays: 30,
  });
  // PB-11 (Oct 12): Sendal Santai Kulit Sintetis Tunai + Diskon Faktur
  recordPurchase({ date: '2026-10-12', vendorId: 'V10', productId: 'P07', batchCode: 'SDT-01-10A', qty: 14, unitCost: 98000, directDiscountAmount: 42000, paymentSource: 'BANK' });
  // PJ-09 (Oct 14): Penjualan Jasa Nadia Studio & Mandiri Hospitality (Bank)
  recordSale({
    date: '2026-10-14', customerId: 'C08', paymentMethod: 'BANK',
    items: [
      { productId: 'SRV-SC', itemKind: 'SERVICE', qty: 8 },
      { productId: 'SRV-RP', itemKind: 'SERVICE', qty: 4 },
    ],
  });
  // PB-12 (Oct 16): Sneakers High-Top (Selective) via Bank
  recordPurchase({ date: '2026-10-16', vendorId: 'V08', productId: 'P13', batchCode: 'SNK-02-10A', qty: 8, unitCost: 410000, freightCost: 80000, paymentSource: 'BANK' });
  // Pelunasan Utang PB-09 (Oct 17, regular without discount)
  recordPayablePayment({ date: '2026-10-17', billNo: po09.po.refNo, withDiscount: false, sourceCode: '1-1002' });
  // PJ-10 (Oct 18): Penjualan Kredit PT Mandiri Hospitality Group (Jasa + Oxford Selective)
  const inv010 = recordSale({
    date: '2026-10-18', customerId: 'C10', paymentMethod: 'CREDIT',
    items: [
      { productId: 'P02', itemKind: 'PRODUCT', qty: 5, preferredBatchCode: 'FRM-01-10A' },
      { productId: 'SRV-DC', itemKind: 'SERVICE', qty: 20 },
    ],
    hasDiscountClause: true, discountPercent: 3, discountDays: 15, netDays: 30,
  });
  // PB-13 & PB-14 (Oct 20-22)
  recordPurchase({ date: '2026-10-20', vendorId: 'V06', productId: 'P01', batchCode: 'SNK-01-10B', qty: 14, unitCost: 295000, freightCost: 70000, paymentSource: 'BANK' });
  const po14 = recordPurchase({ date: '2026-10-22', vendorId: 'V08', productId: 'P04', batchCode: 'KSL-01-10A', qty: 12, unitCost: 240000, paymentSource: 'CREDIT', hasDiscountClause: true, discountPercent: 2, discountDays: 10, netDays: 30 });
  // PJ-11 (Oct 24): Penjualan Tunai Bima Pratama
  recordSale({
    date: '2026-10-24', customerId: 'C11', paymentMethod: 'CASH',
    items: [
      { productId: 'P01', itemKind: 'PRODUCT', qty: 2 },
      { productId: 'P10', itemKind: 'PRODUCT', qty: 4 },
      { productId: 'SRV-FC', itemKind: 'SERVICE', qty: 2 },
    ],
  });
  // PJ-12 (Oct 26): Penjualan Kredit Sari Dewi Boutique (2/10, n/30)
  const inv012 = recordSale({
    date: '2026-10-26', customerId: 'C12', paymentMethod: 'CREDIT',
    items: [
      { productId: 'P07', itemKind: 'PRODUCT', qty: 10 },
      { productId: 'P14', itemKind: 'PRODUCT', qty: 4, preferredBatchCode: 'BTS-01-09A' },
    ],
    hasDiscountClause: true, discountPercent: 2, discountDays: 10, netDays: 30,
  });
  // PB-15 (Oct 28): Pelindung Tumit Heel Pad via Cash
  recordPurchase({ date: '2026-10-28', vendorId: 'V19', productId: 'P12', batchCode: 'HEL-01-10A', qty: 30, unitCost: 15000, paymentSource: 'CASH' });
  // PJ-13 (Oct 30): Penjualan Bank Klinik Kaki & Ortho Bintaro (Insole + AeroRun)
  recordSale({
    date: '2026-10-30', customerId: 'C13', paymentMethod: 'BANK',
    items: [
      { productId: 'P08', itemKind: 'PRODUCT', qty: 16 },
      { productId: 'P03', itemKind: 'PRODUCT', qty: 5 },
    ],
  });

  // --- NOVEMBER 2026 ---
  // PB-16 (Nov 02): Sendal Selop EVA (Moving Average) Kredit + Ongkir
  recordPurchase({ date: '2026-11-02', vendorId: 'V13', productId: 'P06', batchCode: 'SDS-01-11A', qty: 20, unitCost: 80000, freightCost: 100000, paymentSource: 'CREDIT', hasDiscountClause: true, discountPercent: 2, discountDays: 10, netDays: 30 });
  // Pelunasan Piutang INV-2026-010 penuh dengan diskon (Nov 01) + INV-2026-008 cicilan (Nov 04)
  recordReceivableSettlement({ date: '2026-11-01', invoiceNo: inv010.invoiceNo, withDiscount: true, targetCode: '1-1002' });
  recordReceivableSettlement({ date: '2026-11-04', invoiceNo: inv008.invoiceNo, amountToSettle: 1500000, withDiscount: false, targetCode: '1-1002' });
  // PJ-14 (Nov 05): Penjualan Kredit Komunitas Basket Kuningan
  const inv014 = recordSale({
    date: '2026-11-05', customerId: 'C14', paymentMethod: 'CREDIT',
    items: [
      { productId: 'P13', itemKind: 'PRODUCT', qty: 6, preferredBatchCode: 'SNK-02-10A' },
      { productId: 'P08', itemKind: 'PRODUCT', qty: 8 },
    ],
    tradeDiscountAmount: 150000,
    tradeDiscountNote: 'Promo Tim Basket Kuningan',
    hasDiscountClause: true, discountPercent: 2, discountDays: 10, netDays: 30,
  });
  // PB-17 (Nov 07): Insole Orthopedic (Moving Average) Kredit + Diskon Faktur
  recordPurchase({ date: '2026-11-07', vendorId: 'V07', productId: 'P08', batchCode: 'INS-01-11A', qty: 25, unitCost: 38000, directDiscountAmount: 50000, paymentSource: 'CREDIT', hasDiscountClause: true, discountPercent: 3, discountDays: 15, netDays: 45 });
  // RET-PJ-02 (Nov 09): Retur Penjualan 2 psg Sendal Santai dr INV-2026-012 (kurangi Piutang Sari Dewi)
  recordSalesReturn({ date: '2026-11-09', invoiceNo: inv012.invoiceNo, productId: 'P07', qty: 2, refundMethod: 'RECEIVABLE', reason: 'Ukuran 37 tidak sesuai pesanan butik' });
  // PJ-15 (Nov 11): Penjualan Tunai Bagas Ramadhan (Lem + Tali + Jasa)
  recordSale({
    date: '2026-11-11', customerId: 'C15', paymentMethod: 'CASH',
    items: [
      { productId: 'P11', itemKind: 'PRODUCT', qty: 6 },
      { productId: 'P10', itemKind: 'PRODUCT', qty: 8 },
      { productId: 'SRV-SC', itemKind: 'SERVICE', qty: 2 },
    ],
  });
  // PB-18 (Nov 13): Outsole Karet Cupsole Kredit + Ongkir
  recordPurchase({ date: '2026-11-13', vendorId: 'V03', productId: 'P09', batchCode: 'OUT-01-11A', qty: 18, unitCost: 60000, freightCost: 72000, paymentSource: 'CREDIT', hasDiscountClause: true, discountPercent: 2, discountDays: 15, netDays: 30 });
  // RET-PB-02 (Nov 15): Retur Pembelian 4 psg Sendal Selop dr SDS-01-11A (warna pudar, kurangi utang)
  recordPurchaseReturn({ date: '2026-11-15', batchCode: 'SDS-01-11A', qty: 4, refundTarget: 'PAYABLE', reason: 'Cacat warna belang pada batch cetak EVA' });
  // PJ-16 (Nov 16): Penjualan Kredit Hotel Santika Premiere Slipi (Jasa Perawatan + Oxford)
  const inv016 = recordSale({
    date: '2026-11-16', customerId: 'C16', paymentMethod: 'CREDIT',
    items: [
      { productId: 'SRV-DC', itemKind: 'SERVICE', qty: 35 },
      { productId: 'SRV-SC', itemKind: 'SERVICE', qty: 15 },
      { productId: 'P02', itemKind: 'PRODUCT', qty: 4, preferredBatchCode: 'FRM-01-09A' },
    ],
    hasDiscountClause: true, discountPercent: 3, discountDays: 15, netDays: 30,
  });
  // PB-19 (Nov 18): Sepatu Olahraga AeroRun via Bank + Ongkir
  recordPurchase({ date: '2026-11-18', vendorId: 'V01', productId: 'P03', batchCode: 'SPT-01-11A', qty: 10, unitCost: 370000, freightCost: 100000, paymentSource: 'BANK' });
  // PJ-17 (Nov 20): Penjualan Kredit Distro Kaki Lima Tangerang (Grosir)
  const inv017 = recordSale({
    date: '2026-11-20', customerId: 'C17', paymentMethod: 'CREDIT',
    items: [
      { productId: 'P01', itemKind: 'PRODUCT', qty: 12 },
      { productId: 'P06', itemKind: 'PRODUCT', qty: 15 },
      { productId: 'P15', itemKind: 'PRODUCT', qty: 6 },
    ],
    hasDiscountClause: true, discountPercent: 2, discountDays: 10, netDays: 30,
  });
  // PB-20 & PB-21 (Nov 22-24)
  recordPurchase({ date: '2026-11-22', vendorId: 'V16', productId: 'P15', batchCode: 'KIT-01-11A', qty: 12, unitCost: 72000, paymentSource: 'BANK' });
  recordPurchase({ date: '2026-11-24', vendorId: 'V14', productId: 'P11', batchCode: 'GLU-01-11A', qty: 15, unitCost: 23000, paymentSource: 'CASH' });
  // PJ-18 (Nov 25): Penjualan Tunai Rina Lestari
  recordSale({
    date: '2026-11-25', customerId: 'C18', paymentMethod: 'CASH',
    items: [
      { productId: 'P07', itemKind: 'PRODUCT', qty: 2 },
      { productId: 'P12', itemKind: 'PRODUCT', qty: 5 },
      { productId: 'SRV-UY', itemKind: 'SERVICE', qty: 1 },
    ],
  });
  // PJ-19 (Nov 27): Penjualan Kredit PT Garuda Fleet Services (Jasa + Sepatu Olahraga)
  const inv019 = recordSale({
    date: '2026-11-27', customerId: 'C19', paymentMethod: 'CREDIT',
    items: [
      { productId: 'P03', itemKind: 'PRODUCT', qty: 8 },
      { productId: 'SRV-DC', itemKind: 'SERVICE', qty: 25 },
    ],
    hasDiscountClause: false, netDays: 30,
  });
  // PJ-20 (Nov 29): Penjualan Bank Komunitas Hiking Nusantara (Sendal Gunung + Boots + Outsole)
  recordSale({
    date: '2026-11-29', customerId: 'C20', paymentMethod: 'BANK',
    items: [
      { productId: 'P05', itemKind: 'PRODUCT', qty: 10 },
      { productId: 'P14', itemKind: 'PRODUCT', qty: 3, preferredBatchCode: 'BTS-01-09B' },
      { productId: 'P09', itemKind: 'PRODUCT', qty: 8 },
    ],
    tradeDiscountAmount: 180000,
    tradeDiscountNote: 'Diskon Paket Komunitas Hiking',
  });

  // ------------------------------------------------------------------
  // 4. TAMBAHAN KAS MASUK (CASH_IN — Genap 20 Transaksi)
  // ------------------------------------------------------------------
  // 10 tambahan pelunasan piutang (total 14 BYR-AR)
  recordReceivableSettlement({ date: '2026-10-03', invoiceNo: inv004.invoiceNo, amountToSettle: 2000000, withDiscount: false, targetCode: '1-1002' });
  recordReceivableSettlement({ date: '2026-10-19', invoiceNo: inv004.invoiceNo, amountToSettle: 2050000, withDiscount: false, targetCode: '1-1002' });
  recordReceivableSettlement({ date: '2026-11-13', invoiceNo: inv014.invoiceNo, amountToSettle: 1940000, withDiscount: true, targetCode: '1-1002' });
  recordReceivableSettlement({ date: '2026-11-14', invoiceNo: inv012.invoiceNo, amountToSettle: 2000000, withDiscount: false, targetCode: '1-1002' });
  recordReceivableSettlement({ date: '2026-11-18', invoiceNo: inv008.invoiceNo, amountToSettle: 1000000, withDiscount: false, targetCode: '1-1001' });
  recordReceivableSettlement({ date: '2026-11-24', invoiceNo: inv014.invoiceNo, amountToSettle: 1000000, withDiscount: false, targetCode: '1-1002' });
  recordReceivableSettlement({ date: '2026-11-25', invoiceNo: inv016.invoiceNo, amountToSettle: 3000000, withDiscount: true, targetCode: '1-1002' });
  recordReceivableSettlement({ date: '2026-11-26', invoiceNo: inv012.invoiceNo, amountToSettle: 1500000, withDiscount: false, targetCode: '1-1001' });
  recordReceivableSettlement({ date: '2026-11-28', invoiceNo: inv017.invoiceNo, amountToSettle: 3000000, withDiscount: true, targetCode: '1-1002' });
  recordReceivableSettlement({ date: '2026-11-30', invoiceNo: inv019.invoiceNo, amountToSettle: 2445000, withDiscount: false, targetCode: '1-1002' });

  // 6 penerimaan kas non-POS lainnya (total CASH_IN = 20)
  const cashInExtras: { date: string; ref: string; accCode: string; accName: string; targetCode: '1-1001' | '1-1002'; amount: number; memo: string; ev: string }[] = [
    { date: '2026-09-20', ref: 'KM-001', accCode: '4-2003', accName: 'Pendapatan Denda Keterlambatan', targetCode: '1-1001', amount: 150000, memo: 'Penerimaan denda keterlambatan pembayaran kontrak komunitas lari', ev: 'Penerimaan kas denda keterlambatan pelunasan pelanggan' },
    { date: '2026-10-09', ref: 'KM-002', accCode: '4-2002', accName: 'Pendapatan Pemulihan Piutang Dihapus', targetCode: '1-1002', amount: 850000, memo: 'Penerimaan kembali piutang periode lama yang pernah dihapuskan via BCA', ev: 'Penerimaan pemulihan piutang pelanggan lama via Bank BCA' },
    { date: '2026-10-21', ref: 'KM-003', accCode: '4-2003', accName: 'Pendapatan Denda Keterlambatan', targetCode: '1-1002', amount: 225000, memo: 'Penerimaan denda administrasi keterlambatan faktur korporat Oktober', ev: 'Penerimaan transfer denda keterlambatan piutang korporat' },
    { date: '2026-11-06', ref: 'KM-004', accCode: '4-2001', accName: 'Laba Pelepasan Aset Tetap', targetCode: '1-1001', amount: 450000, memo: 'Penerimaan kas hasil penjualan rak display kayu lama showroom', ev: 'Penerimaan kas pelepasan rak display kayu lama' },
    { date: '2026-11-17', ref: 'KM-005', accCode: '4-2002', accName: 'Pendapatan Pemulihan Piutang Dihapus', targetCode: '1-1002', amount: 620000, memo: 'Pelunasan tak terduga eks pelanggan grosir Tangerang via transfer', ev: 'Penerimaan pemulihan piutang eks grosir Tangerang' },
    { date: '2026-11-29', ref: 'KM-006', accCode: '4-2003', accName: 'Pendapatan Denda Keterlambatan', targetCode: '1-1001', amount: 175000, memo: 'Penerimaan kas denda keterlambatan kontrak perawatan November', ev: 'Penerimaan denda keterlambatan tagihan November' },
  ];
  for (const km of cashInExtras) {
    pushJE(
      km.date,
      km.ref,
      km.memo,
      [
        { accountCode: km.targetCode, accountName: coaName(km.targetCode, 'Kas / Bank'), debit: km.amount, credit: 0 },
        { accountCode: km.accCode, accountName: km.accName, debit: 0, credit: km.amount },
      ],
      ownerStamp,
      'CASH_IN',
      km.ev
    );
  }

  // ------------------------------------------------------------------
  // 5. KAS KELUAR (CASH_OUT — Pelunasan Utang + Beban Operasional = 20 Transaksi)
  // ------------------------------------------------------------------
  // 5 tambahan pelunasan utang usaha (total 7 BYR-AP termasuk po03 & po09)
  recordPayablePayment({ date: '2026-10-11', billNo: po08.po.refNo, withDiscount: true, sourceCode: '1-1002' });
  recordPayablePayment({ date: '2026-10-14', billNo: po05.po.refNo, withDiscount: false, sourceCode: '1-1002' });
  recordPayablePayment({ date: '2026-10-15', billNo: po10.po.refNo, withDiscount: true, sourceCode: '1-1002' });
  recordPayablePayment({ date: '2026-10-18', billNo: po06.po.refNo, withDiscount: false, sourceCode: '1-1001' });
  recordPayablePayment({ date: '2026-10-31', billNo: po14.po.refNo, withDiscount: true, sourceCode: '1-1002' });

  // 13 pengeluaran kas/bank operasional (total CASH_OUT = 20)
  const cashOutExpenses: { date: string; ref: string; accCode: string; accName: string; payCode: '1-1001' | '1-1002'; amount: number; memo: string; ev: string }[] = [
    { date: '2026-09-04', ref: 'BBN-001', accCode: '6-1003', accName: 'Beban Sewa Toko & Pemeliharaan', payCode: '1-1002', amount: 3500000, memo: 'Pembayaran sewa ruko showroom & workshop bulan September 2026', ev: 'Pembayaran sewa ruko showroom September via Bank BCA' },
    { date: '2026-09-09', ref: 'BBN-002', accCode: '6-1004', accName: 'Beban Bahan Cuci, Cat & Operasional', payCode: '1-1001', amount: 425000, memo: 'Pembelian bahan sabun castile, pewangi & kotak kardus pengiriman', ev: 'Pengeluaran tunai pembelian sabun cuci & kemasan toko' },
    { date: '2026-09-18', ref: 'BBN-003', accCode: '6-1011', accName: 'Beban Perijinan & Legal Operasional', payCode: '1-1002', amount: 650000, memo: 'Biaya perpanjangan izin usaha NIB & legal administrasi toko', ev: 'Pembayaran biaya administrasi legal & perijinan usaha' },
    { date: '2026-09-25', ref: 'BBN-004', accCode: '6-1004', accName: 'Beban Bahan Cuci, Cat & Operasional', payCode: '1-1001', amount: 310000, memo: 'Ongkos kurir ekspedisi antar-jemput sepatu pelanggan bulan September', ev: 'Pengeluaran kas ongkos kurir antar-jemput workshop' },
    { date: '2026-09-30', ref: 'BBN-005', accCode: '6-1002', accName: 'Beban Listrik, Air & Mesin Pengering', payCode: '1-1001', amount: 850000, memo: 'Pembayaran listrik, air & mesin pengering sepatu September 2026', ev: 'Pembayaran tagihan listrik, air & pengering September' },
    { date: '2026-10-03', ref: 'BBN-006', accCode: '6-1003', accName: 'Beban Sewa Toko & Pemeliharaan', payCode: '1-1002', amount: 3500000, memo: 'Pembayaran sewa ruko showroom & workshop bulan Oktober 2026', ev: 'Pembayaran sewa ruko showroom Oktober via Bank BCA' },
    { date: '2026-10-12', ref: 'BBN-007', accCode: '6-1004', accName: 'Beban Bahan Cuci, Cat & Operasional', payCode: '1-1001', amount: 540000, memo: 'Pembelian cat suede & finisher acrylic kebutuhan workshop Oktober', ev: 'Pengeluaran kas pembelian cat suede & bahan finishing' },
    { date: '2026-10-23', ref: 'BBN-008', accCode: '6-1003', accName: 'Beban Sewa Toko & Pemeliharaan', payCode: '1-1001', amount: 380000, memo: 'Biaya servis ringan blower UV & pembersihan saluran air cuci', ev: 'Pembayaran pemeliharaan rutin ruang cuci & blower UV' },
    { date: '2026-10-30', ref: 'BBN-009', accCode: '6-1002', accName: 'Beban Listrik, Air & Mesin Pengering', payCode: '1-1002', amount: 890000, memo: 'Pembayaran tagihan listrik, air & Wi-Fi kasir Oktober 2026', ev: 'Pembayaran tagihan listrik, air & Wi-Fi Oktober' },
    { date: '2026-11-03', ref: 'BBN-010', accCode: '6-1003', accName: 'Beban Sewa Toko & Pemeliharaan', payCode: '1-1002', amount: 3500000, memo: 'Pembayaran sewa ruko showroom & workshop bulan November 2026', ev: 'Pembayaran sewa ruko showroom November via Bank BCA' },
    { date: '2026-11-12', ref: 'BBN-011', accCode: '6-1011', accName: 'Beban Perijinan & Legal Operasional', payCode: '1-1002', amount: 550000, memo: 'Biaya retribusi kebersihan, parkir & keamanan kawasan toko', ev: 'Pembayaran retribusi keamanan & legalitas November' },
    { date: '2026-11-21', ref: 'BBN-012', accCode: '6-1004', accName: 'Beban Bahan Cuci, Cat & Operasional', payCode: '1-1001', amount: 480000, memo: 'Pembelian dustbag, silica gel & plastik kemasan sepatu bersih', ev: 'Pengeluaran kas pembelian dustbag & kemasan workshop' },
    { date: '2026-11-28', ref: 'BBN-013', accCode: '6-1002', accName: 'Beban Listrik, Air & Mesin Pengering', payCode: '1-1002', amount: 920000, memo: 'Pembayaran tagihan listrik, air & mesin pengering November 2026', ev: 'Pembayaran tagihan listrik, air & pengering November' },
  ];
  for (const ko of cashOutExpenses) {
    pushJE(
      ko.date,
      ko.ref,
      ko.memo,
      [
        { accountCode: ko.accCode, accountName: ko.accName, debit: ko.amount, credit: 0 },
        { accountCode: ko.payCode, accountName: coaName(ko.payCode, 'Kas / Bank'), debit: 0, credit: ko.amount },
      ],
      ownerStamp,
      'CASH_OUT',
      ko.ev
    );
  }

  // ------------------------------------------------------------------
  // 6. KAS & BANK (CASH_BANK — 19 Mutasi Internal + 1 KK-INIT-001 = 20 Transaksi)
  // ------------------------------------------------------------------
  const cashBankTransfers: { date: string; ref: string; from: '1-1001' | '1-1002'; to: '1-1001' | '1-1002'; amount: number; memo: string; ev: string }[] = [
    { date: '2026-09-07', ref: 'TRF-001', from: '1-1001', to: '1-1002', amount: 3000000, memo: 'Setoran tunai hasil penjualan kasir minggu I ke Bank BCA', ev: 'Setoran tunai kasir ke rekening Bank BCA (Minggu I Sep)' },
    { date: '2026-09-11', ref: 'TRF-002', from: '1-1002', to: '1-1001', amount: 1500000, memo: 'Tarik tunai Bank BCA untuk uang kembalian & kas kasir', ev: 'Penarikan tunai Bank BCA untuk operasional kas kasir' },
    { date: '2026-09-14', ref: 'TRF-003', from: '1-1001', to: '1-1002', amount: 2500000, memo: 'Setoran tunai brankas toko ke rekening Bank BCA', ev: 'Setoran kas toko ke Bank BCA pertengahan September' },
    { date: '2026-09-21', ref: 'TRF-004', from: '1-1002', to: '1-1001', amount: 1800000, memo: 'Tarik tunai Bank BCA untuk kas workshop & kembalian kasir', ev: 'Penarikan dana kas dari Bank BCA ke kasir' },
    { date: '2026-09-25', ref: 'TRF-005', from: '1-1001', to: '1-1002', amount: 2200000, memo: 'Setoran kas penjualan tunai minggu IV September ke BCA', ev: 'Setoran tunai penjualan minggu IV September ke Bank BCA' },
    { date: '2026-09-29', ref: 'TRF-006', from: '1-1002', to: '1-1001', amount: 1200000, memo: 'Penarikan dana operasional awal Oktober dari Bank BCA', ev: 'Penarikan tunai Bank BCA persiapan operasional Oktober' },
    { date: '2026-10-04', ref: 'TRF-007', from: '1-1001', to: '1-1002', amount: 2400000, memo: 'Setoran penerimaan kas tunai ke Bank BCA awal Oktober', ev: 'Setoran kas tunai awal Oktober ke rekening Bank BCA' },
    { date: '2026-10-09', ref: 'TRF-008', from: '1-1002', to: '1-1001', amount: 1600000, memo: 'Penarikan tunai ATM BCA untuk kebutuhan kas harian toko', ev: 'Penarikan tunai Bank BCA untuk kebutuhan kas harian' },
    { date: '2026-10-14', ref: 'TRF-009', from: '1-1001', to: '1-1002', amount: 2000000, memo: 'Setoran kas toko pertengahan Oktober ke Bank BCA', ev: 'Setoran uang kas pertengahan Oktober ke Bank BCA' },
    { date: '2026-10-19', ref: 'TRF-010', from: '1-1002', to: '1-1001', amount: 1500000, memo: 'Tarik tunai Bank BCA untuk dana kas kasir akhir pekan', ev: 'Penarikan tunai Bank BCA untuk saldo kas kasir' },
    { date: '2026-10-24', ref: 'TRF-011', from: '1-1001', to: '1-1002', amount: 2100000, memo: 'Setoran hasil penjualan tunai akhir Oktober ke BCA', ev: 'Setoran tunai penjualan akhir Oktober ke Bank BCA' },
    { date: '2026-10-29', ref: 'TRF-012', from: '1-1002', to: '1-1001', amount: 1400000, memo: 'Penarikan tunai Bank BCA untuk persiapan kas awal November', ev: 'Penarikan tunai Bank BCA untuk saldo kas awal November' },
    { date: '2026-11-03', ref: 'TRF-013', from: '1-1001', to: '1-1002', amount: 2600000, memo: 'Setoran tunai kasir awal November ke rekening Bank BCA', ev: 'Setoran kas kasir awal November ke rekening Bank BCA' },
    { date: '2026-11-08', ref: 'TRF-014', from: '1-1002', to: '1-1001', amount: 1700000, memo: 'Penarikan tunai Bank BCA untuk pembayaran harian workshop', ev: 'Penarikan tunai Bank BCA ke kas kasir November' },
    { date: '2026-11-13', ref: 'TRF-015', from: '1-1001', to: '1-1002', amount: 2300000, memo: 'Setoran penjualan tunai pertengahan November ke BCA', ev: 'Setoran kas tunai pertengahan November ke Bank BCA' },
    { date: '2026-11-17', ref: 'TRF-016', from: '1-1002', to: '1-1001', amount: 1500000, memo: 'Tarik tunai Bank BCA untuk pengisian kas laci kasir', ev: 'Penarikan tunai Bank BCA ke kas laci kasir' },
    { date: '2026-11-22', ref: 'TRF-017', from: '1-1001', to: '1-1002', amount: 2800000, memo: 'Setoran kas hasil pelunasan piutang tunai ke Bank BCA', ev: 'Setoran kas tunai ke Bank BCA minggu III November' },
    { date: '2026-11-26', ref: 'TRF-018', from: '1-1002', to: '1-1001', amount: 1300000, memo: 'Penarikan tunai Bank BCA untuk kas operasional tutup bulan', ev: 'Penarikan tunai Bank BCA untuk kas tutup bulan November' },
    { date: '2026-11-30', ref: 'TRF-019', from: '1-1001', to: '1-1002', amount: 3100000, memo: 'Setoran tutup buku kas tunai November ke rekening Bank BCA', ev: 'Setoran kas tutup buku akhir November ke Bank BCA' },
  ];
  for (const tr of cashBankTransfers) {
    pushJE(
      tr.date,
      tr.ref,
      tr.memo,
      [
        { accountCode: tr.to, accountName: coaName(tr.to, 'Kas / Bank'), debit: tr.amount, credit: 0 },
        { accountCode: tr.from, accountName: coaName(tr.from, 'Kas / Bank'), debit: 0, credit: tr.amount },
      ],
      ownerStamp,
      'CASH_BANK',
      tr.ev
    );
  }

  // ------------------------------------------------------------------
  // 7. PENGGAJIAN (PAYROLL — Genap 20 Transaksi Sep–Nov 2026)
  // ------------------------------------------------------------------
  const payrollEvents: { date: string; ref: string; drCode: string; crCode: string; amount: number; memo: string; ev: string }[] = [
    { date: '2026-09-06', ref: 'GAJI-001', drCode: '6-1014', crCode: '1-1001', amount: 600000, memo: 'Pembayaran upah harian lepas tukang cuci & jahit sol minggu I Sep', ev: 'Pembayaran upah mingguan tenaga lepas workshop (Minggu I Sep)' },
    { date: '2026-09-13', ref: 'GAJI-002', drCode: '6-1014', crCode: '1-1001', amount: 650000, memo: 'Pembayaran upah harian lepas tukang cuci & jahit sol minggu II Sep', ev: 'Pembayaran upah mingguan tenaga lepas workshop (Minggu II Sep)' },
    { date: '2026-09-20', ref: 'GAJI-003', drCode: '6-1014', crCode: '1-1001', amount: 625000, memo: 'Pembayaran upah harian lepas tukang cuci & jahit sol minggu III Sep', ev: 'Pembayaran upah mingguan tenaga lepas workshop (Minggu III Sep)' },
    { date: '2026-09-26', ref: 'GAJI-004', drCode: '6-1014', crCode: '1-1001', amount: 700000, memo: 'Pembayaran upah lembur & weekend workshop akhir September', ev: 'Pembayaran upah lembur & insentif weekend September' },
    { date: '2026-09-27', ref: 'GAJI-005', drCode: '6-1014', crCode: '1-1001', amount: 650000, memo: 'Pembayaran upah harian lepas tukang cuci & jahit sol minggu IV Sep', ev: 'Pembayaran upah mingguan tenaga lepas workshop (Minggu IV Sep)' },
    { date: '2026-09-30', ref: 'GAJI-006', drCode: '6-1001', crCode: '1-1002', amount: 4500000, memo: 'Pembayaran gaji pokok teknisi perawatan & admin kasir September 2026', ev: 'Pembayaran gaji bulanan teknisi & kasir September 2026' },
    { date: '2026-10-04', ref: 'GAJI-007', drCode: '6-1014', crCode: '1-1001', amount: 650000, memo: 'Pembayaran upah harian lepas tukang cuci & jahit sol minggu I Okt', ev: 'Pembayaran upah mingguan tenaga lepas workshop (Minggu I Okt)' },
    { date: '2026-10-11', ref: 'GAJI-008', drCode: '6-1014', crCode: '1-1001', amount: 700000, memo: 'Pembayaran upah harian lepas tukang cuci & jahit sol minggu II Okt', ev: 'Pembayaran upah mingguan tenaga lepas workshop (Minggu II Okt)' },
    { date: '2026-10-18', ref: 'GAJI-009', drCode: '6-1014', crCode: '1-1001', amount: 680000, memo: 'Pembayaran upah harian lepas tukang cuci & jahit sol minggu III Okt', ev: 'Pembayaran upah mingguan tenaga lepas workshop (Minggu III Okt)' },
    { date: '2026-10-24', ref: 'GAJI-010', drCode: '6-1014', crCode: '1-1001', amount: 750000, memo: 'Pembayaran upah lembur proyek jasa korporat Oktober', ev: 'Pembayaran lembur teknisi proyek jasa korporat Oktober' },
    { date: '2026-10-25', ref: 'GAJI-011', drCode: '6-1014', crCode: '1-1001', amount: 675000, memo: 'Pembayaran upah harian lepas tukang cuci & jahit sol minggu IV Okt', ev: 'Pembayaran upah mingguan tenaga lepas workshop (Minggu IV Okt)' },
    { date: '2026-10-31', ref: 'GAJI-012', drCode: '6-1001', crCode: '1-1002', amount: 4500000, memo: 'Pembayaran gaji pokok teknisi perawatan & admin kasir Oktober 2026', ev: 'Pembayaran gaji bulanan teknisi & kasir Oktober 2026' },
    { date: '2026-10-31', ref: 'GAJI-013', drCode: '6-1001', crCode: '2-1002', amount: 850000, memo: 'Pengakuan akrual bonus pencapaian target cuci sepatu Oktober', ev: 'Pengakuan akrual bonus kinerja tim workshop Oktober' },
    { date: '2026-11-02', ref: 'GAJI-014', drCode: '2-1002', crCode: '1-1002', amount: 850000, memo: 'Pencairan bonus pencapaian target tim workshop Oktober via BCA', ev: 'Pembayaran bonus kinerja tim workshop Oktober via BCA' },
    { date: '2026-11-08', ref: 'GAJI-015', drCode: '6-1014', crCode: '1-1001', amount: 700000, memo: 'Pembayaran upah harian lepas tukang cuci & jahit sol minggu I Nov', ev: 'Pembayaran upah mingguan tenaga lepas workshop (Minggu I Nov)' },
    { date: '2026-11-15', ref: 'GAJI-016', drCode: '6-1014', crCode: '1-1001', amount: 720000, memo: 'Pembayaran upah harian lepas tukang cuci & jahit sol minggu II Nov', ev: 'Pembayaran upah mingguan tenaga lepas workshop (Minggu II Nov)' },
    { date: '2026-11-22', ref: 'GAJI-017', drCode: '6-1014', crCode: '1-1001', amount: 720000, memo: 'Pembayaran upah harian lepas tukang cuci & jahit sol minggu III Nov', ev: 'Pembayaran upah mingguan tenaga lepas workshop (Minggu III Nov)' },
    { date: '2026-11-26', ref: 'GAJI-018', drCode: '6-1014', crCode: '1-1001', amount: 800000, memo: 'Pembayaran uang lembur pengerjaan kontrak Hotel Santika November', ev: 'Pembayaran lembur teknisi kontrak perhotelan November' },
    { date: '2026-11-29', ref: 'GAJI-019', drCode: '6-1014', crCode: '1-1001', amount: 740000, memo: 'Pembayaran upah harian lepas tukang cuci & jahit sol minggu IV Nov', ev: 'Pembayaran upah mingguan tenaga lepas workshop (Minggu IV Nov)' },
    { date: '2026-11-30', ref: 'GAJI-020', drCode: '6-1001', crCode: '1-1002', amount: 4800000, memo: 'Pembayaran gaji pokok & tunjangan teknisi serta kasir November 2026', ev: 'Pembayaran gaji bulanan teknisi & kasir November 2026' },
  ];
  for (const g of payrollEvents) {
    pushJE(
      g.date,
      g.ref,
      g.memo,
      [
        { accountCode: g.drCode, accountName: coaName(g.drCode, 'Beban Gaji / Akrual'), debit: g.amount, credit: 0 },
        { accountCode: g.crCode, accountName: coaName(g.crCode, 'Kas / Bank / Akrual'), debit: 0, credit: g.amount },
      ],
      ownerStamp,
      'PAYROLL',
      g.ev
    );
  }

  // ------------------------------------------------------------------
  // 8. AKTIVA TETAP (FIXED_ASSET — Genap 20 Transaksi Sep–Nov 2026)
  // ------------------------------------------------------------------
  const fixedAssetEvents: { date: string; ref: string; drCode: string; crCode: string; amount: number; memo: string; ev: string }[] = [
    { date: '2026-09-05', ref: 'AST-001', drCode: '1-2004', crCode: '1-1002', amount: 8500000, memo: 'Pembelian Cabinet Pengering UV Sepatu 12-Slot via Bank BCA', ev: 'Pengadaan aset tetap Cabinet Pengering UV Sepatu 12-Slot' },
    { date: '2026-09-12', ref: 'AST-002', drCode: '1-2004', crCode: '2-1003', amount: 6000000, memo: 'Pembelian kredit Kompresor Angin & Airbrush Repaint Kit workshop', ev: 'Pengadaan kredit Kompresor Angin & Airbrush Repaint Kit' },
    { date: '2026-09-24', ref: 'AST-003', drCode: '2-1003', crCode: '1-1002', amount: 5000000, memo: 'Pembayaran angsuran ke-1 utang pembelian aset tetap Gudang Baja', ev: 'Pembayaran angsuran utang pembelian aktiva tetap bulan Sep' },
    { date: '2026-09-30', ref: 'AST-004', drCode: '6-1005', crCode: '1-2003', amount: 3583333, memo: 'Penyusutan bulanan Gedung Showroom & Gudang Logistik (September)', ev: 'Pencatatan penyusutan bulanan Gedung & Bangunan (September)' },
    { date: '2026-09-30', ref: 'AST-005', drCode: '6-1005', crCode: '1-2005', amount: 1850000, memo: 'Penyusutan bulanan Mesin Press Sol, Boiler & Cabinet UV (September)', ev: 'Pencatatan penyusutan bulanan Peralatan & Mesin (September)' },
    { date: '2026-09-30', ref: 'AST-006', drCode: '6-1005', crCode: '1-2007', amount: 833333, memo: 'Penyusutan bulanan Furnitur Display & Genset Kantor (September)', ev: 'Pencatatan penyusutan bulanan Perlengkapan Kantor (September)' },
    { date: '2026-09-30', ref: 'AST-007', drCode: '6-1010', crCode: '1-2302', amount: 833333, memo: 'Amortisasi bulanan Hak Paten Formula Lem PU & Desain (September)', ev: 'Pencatatan amortisasi bulanan Hak Paten & Lisensi (September)' },
    { date: '2026-10-07', ref: 'AST-008', drCode: '1-2006', crCode: '1-1002', amount: 5500000, memo: 'Pengadaan Rak Display Besi Industrial Showroom via Bank BCA', ev: 'Pengadaan aset tetap Rak Display Besi Industrial Showroom' },
    { date: '2026-10-16', ref: 'AST-009', drCode: '1-2006', crCode: '1-1001', amount: 3200000, memo: 'Pembelian tunai Scanner Barcode & Printer Struk Thermal Kasir', ev: 'Pembelian tunai perangkat Scanner Barcode & Printer Thermal' },
    { date: '2026-10-23', ref: 'AST-010', drCode: '2-1003', crCode: '1-1002', amount: 6000000, memo: 'Pelunasan utang pembelian Kompresor Angin & Airbrush Kit via BCA', ev: 'Pelunasan utang pembelian Kompresor Angin & Airbrush Kit' },
    { date: '2026-10-31', ref: 'AST-011', drCode: '6-1005', crCode: '1-2003', amount: 3583333, memo: 'Penyusutan bulanan Gedung Showroom & Gudang Logistik (Oktober)', ev: 'Pencatatan penyusutan bulanan Gedung & Bangunan (Oktober)' },
    { date: '2026-10-31', ref: 'AST-012', drCode: '6-1005', crCode: '1-2005', amount: 1850000, memo: 'Penyusutan bulanan Peralatan & Mesin Workshop (Oktober)', ev: 'Pencatatan penyusutan bulanan Peralatan & Mesin (Oktober)' },
    { date: '2026-10-31', ref: 'AST-013', drCode: '6-1005', crCode: '1-2007', amount: 940000, memo: 'Penyusutan bulanan Furnitur, Rak Display & POS (Oktober)', ev: 'Pencatatan penyusutan bulanan Perlengkapan Kantor (Oktober)' },
    { date: '2026-10-31', ref: 'AST-014', drCode: '6-1009', crCode: '1-2202', amount: 1500000, memo: 'Deplesi konsesi bahan karet alam kuari sebanyak 500 ton (Oktober)', ev: 'Pencatatan deplesi aset sumber daya alam (500 ton karet alam)' },
    { date: '2026-11-06', ref: 'AST-015', drCode: '1-2004', crCode: '2-1003', amount: 7500000, memo: 'Pengadaan kredit Mesin Poles Kulit & Buffing Elektrik Cibaduyut', ev: 'Pengadaan kredit Mesin Poles Kulit & Buffing Elektrik' },
    { date: '2026-11-20', ref: 'AST-016', drCode: '2-1003', crCode: '1-1002', amount: 5000000, memo: 'Pembayaran angsuran utang pembelian aktiva tetap bulan November', ev: 'Pembayaran angsuran utang pembelian aktiva tetap bulan Nov' },
    { date: '2026-11-30', ref: 'AST-017', drCode: '6-1005', crCode: '1-2003', amount: 3583334, memo: 'Penyusutan bulanan Gedung Showroom & Gudang Logistik (November)', ev: 'Pencatatan penyusutan bulanan Gedung & Bangunan (November)' },
    { date: '2026-11-30', ref: 'AST-018', drCode: '6-1005', crCode: '1-2005', amount: 1975000, memo: 'Penyusutan bulanan Mesin Workshop & Mesin Poles (November)', ev: 'Pencatatan penyusutan bulanan Peralatan & Mesin (November)' },
    { date: '2026-11-30', ref: 'AST-019', drCode: '6-1005', crCode: '1-2007', amount: 940000, memo: 'Penyusutan bulanan Perlengkapan Toko & POS (November)', ev: 'Pencatatan penyusutan bulanan Perlengkapan Kantor (November)' },
    { date: '2026-11-30', ref: 'AST-020', drCode: '6-1010', crCode: '1-2302', amount: 1666667, memo: 'Amortisasi Hak Paten Formula Lem PU & Desain (Oktober–November)', ev: 'Pencatatan amortisasi Hak Paten & Lisensi (Oktober–November)' },
  ];
  for (const ast of fixedAssetEvents) {
    pushJE(
      ast.date,
      ast.ref,
      ast.memo,
      [
        { accountCode: ast.drCode, accountName: coaName(ast.drCode, 'Aktiva Tetap / Beban'), debit: ast.amount, credit: 0 },
        { accountCode: ast.crCode, accountName: coaName(ast.crCode, 'Kas / Utang / Akumulasi'), debit: 0, credit: ast.amount },
      ],
      ownerStamp,
      'FIXED_ASSET',
      ast.ev
    );
  }

  // ------------------------------------------------------------------
  // 9. PINJAMAN & OBLIGASI (LOAN_BOND — Genap 20 Transaksi Sep–Nov 2026)
  // ------------------------------------------------------------------
  const loanBondEvents: { date: string; ref: string; drCode: string; crCode: string; amount: number; memo: string; ev: string }[] = [
    { date: '2026-09-02', ref: 'PNJ-001', drCode: '1-1002', crCode: '2-2002', amount: 100000000, memo: 'Pencairan Kredit Modal Kerja Bank BCA tenor 24 bulan masuk rekening', ev: 'Pencairan fasilitas Kredit Modal Kerja Bank BCA (Rp 100.000.000)' },
    { date: '2026-09-10', ref: 'OBL-001', drCode: '1-1002', crCode: '2-2002', amount: 60000000, memo: 'Penerbitan Obligasi Ekspansi Workshop STEPLAB Seri A (kupon 10%/thn)', ev: 'Penerbitan Obligasi Ekspansi Workshop Seri A (Rp 60.000.000)' },
    { date: '2026-09-11', ref: 'PNJ-002', drCode: '6-1015', crCode: '1-1002', amount: 750000, memo: 'Pembayaran biaya provisi & administrasi pencairan kredit investasi', ev: 'Pembayaran biaya provisi & administrasi kredit investasi BCA' },
    { date: '2026-09-25', ref: 'PNJ-003', drCode: '2-2002', crCode: '1-1002', amount: 4000000, memo: 'Pembayaran angsuran pokok ke-1 Kredit Modal Kerja Bank BCA', ev: 'Pembayaran angsuran pokok ke-1 Kredit Bank BCA' },
    { date: '2026-09-25', ref: 'PNJ-004', drCode: '6-1015', crCode: '1-1002', amount: 850000, memo: 'Pembayaran beban bunga kredit bank bulan September 2026', ev: 'Pembayaran bunga bulanan Kredit Bank BCA (September)' },
    { date: '2026-09-28', ref: 'OBL-002', drCode: '6-1015', crCode: '1-1002', amount: 500000, memo: 'Pembayaran kupon bunga obligasi Seri A bulan September 2026', ev: 'Pembayaran kupon bunga Obligasi Seri A (September)' },
    { date: '2026-09-30', ref: 'PNJ-005', drCode: '6-1015', crCode: '2-1002', amount: 250000, memo: 'Akrual bunga berjalan pinjaman & obligasi akhir September 2026', ev: 'Pengakuan akrual bunga pinjaman akhir September 2026' },
    { date: '2026-10-02', ref: 'PNJ-006', drCode: '2-1002', crCode: '1-1002', amount: 250000, memo: 'Pelunasan utang bunga akrual periode September via Bank BCA', ev: 'Pembayaran utang bunga akrual bulan September' },
    { date: '2026-10-15', ref: 'OBL-003', drCode: '2-2002', crCode: '1-1002', amount: 5000000, memo: 'Pelunasan bertahap sebagian pokok Obligasi Seri A tahap I', ev: 'Penebusan sebagian pokok Obligasi Seri A Tahap I (Rp 5.000.000)' },
    { date: '2026-10-25', ref: 'PNJ-007', drCode: '2-2002', crCode: '1-1002', amount: 4000000, memo: 'Pembayaran angsuran pokok ke-2 Kredit Modal Kerja Bank BCA', ev: 'Pembayaran angsuran pokok ke-2 Kredit Bank BCA' },
    { date: '2026-10-25', ref: 'PNJ-008', drCode: '6-1015', crCode: '1-1002', amount: 820000, memo: 'Pembayaran beban bunga kredit bank bulan Oktober 2026', ev: 'Pembayaran bunga bulanan Kredit Bank BCA (Oktober)' },
    { date: '2026-10-28', ref: 'OBL-004', drCode: '6-1015', crCode: '1-1002', amount: 460000, memo: 'Pembayaran kupon bunga obligasi Seri A bulan Oktober 2026', ev: 'Pembayaran kupon bunga Obligasi Seri A (Oktober)' },
    { date: '2026-10-31', ref: 'PNJ-009', drCode: '6-1015', crCode: '2-1002', amount: 240000, memo: 'Akrual bunga berjalan pinjaman & obligasi akhir Oktober 2026', ev: 'Pengakuan akrual bunga pinjaman akhir Oktober 2026' },
    { date: '2026-11-02', ref: 'PNJ-010', drCode: '2-1002', crCode: '1-1002', amount: 240000, memo: 'Pelunasan utang bunga akrual periode Oktober via Bank BCA', ev: 'Pembayaran utang bunga akrual bulan Oktober' },
    { date: '2026-11-15', ref: 'OBL-005', drCode: '2-2002', crCode: '1-1002', amount: 5000000, memo: 'Pelunasan bertahap sebagian pokok Obligasi Seri A tahap II', ev: 'Penebusan sebagian pokok Obligasi Seri A Tahap II (Rp 5.000.000)' },
    { date: '2026-11-25', ref: 'PNJ-011', drCode: '2-2002', crCode: '1-1002', amount: 4000000, memo: 'Pembayaran angsuran pokok ke-3 Kredit Modal Kerja Bank BCA', ev: 'Pembayaran angsuran pokok ke-3 Kredit Bank BCA' },
    { date: '2026-11-25', ref: 'PNJ-012', drCode: '6-1015', crCode: '1-1002', amount: 790000, memo: 'Pembayaran beban bunga kredit bank bulan November 2026', ev: 'Pembayaran bunga bulanan Kredit Bank BCA (November)' },
    { date: '2026-11-28', ref: 'OBL-006', drCode: '6-1015', crCode: '1-1002', amount: 420000, memo: 'Pembayaran kupon bunga obligasi Seri A bulan November 2026', ev: 'Pembayaran kupon bunga Obligasi Seri A (November)' },
    { date: '2026-11-30', ref: 'PNJ-013', drCode: '6-1015', crCode: '2-1002', amount: 230000, memo: 'Akrual beban bunga pinjaman & obligasi akhir November 2026', ev: 'Pengakuan akrual bunga pinjaman akhir November 2026' },
    { date: '2026-11-30', ref: 'PNJ-014', drCode: '2-1002', crCode: '1-1002', amount: 230000, memo: 'Pelunasan utang bunga akrual akhir November via Bank BCA', ev: 'Pembayaran utang bunga akrual akhir November 2026' },
  ];
  for (const lb of loanBondEvents) {
    pushJE(
      lb.date,
      lb.ref,
      lb.memo,
      [
        { accountCode: lb.drCode, accountName: coaName(lb.drCode, 'Pinjaman / Bunga'), debit: lb.amount, credit: 0 },
        { accountCode: lb.crCode, accountName: coaName(lb.crCode, 'Bank / Utang Obligasi'), debit: 0, credit: lb.amount },
      ],
      ownerStamp,
      'LOAN_BOND',
      lb.ev
    );
  }

  // ------------------------------------------------------------------
  // 10. JURNAL UMUM TAMBAHAN (GENERAL — 18 + 2 Saldo Awal = 20 Transaksi)
  // ------------------------------------------------------------------
  const generalExtras: { date: string; ref: string; lines: JournalLine[]; memo: string; ev: string }[] = [
    {
      date: '2026-09-07',
      ref: 'MDL-001',
      memo: 'Setoran modal tambahan pemilik untuk ekspansi peralatan workshop Sep 2026',
      ev: 'Penyetoran modal tambahan pemilik tahap I ke Bank BCA',
      lines: [
        { accountCode: '1-1002', accountName: 'Rekening Bank BCA Operasional', debit: 15000000, credit: 0 },
        { accountCode: '3-1001', accountName: 'Modal Disetor Pemilik', debit: 0, credit: 15000000 },
      ],
    },
    {
      date: '2026-09-15',
      ref: 'AJP-001',
      memo: 'Penyesuaian amortisasi asuransi dibayar di muka bulan September (1/36 bln)',
      ev: 'Penyesuaian beban asuransi dibayar di muka bulan September',
      lines: [
        { accountCode: '6-1006', accountName: 'Beban Asuransi Aset', debit: 1000000, credit: 0 },
        { accountCode: '1-1005', accountName: 'Asuransi Dibayar Di Muka (3 Tahun)', debit: 0, credit: 1000000 },
      ],
    },
    {
      date: '2026-09-22',
      ref: 'PRV-001',
      memo: 'Penarikan dana prive keperluan pribadi pemilik bulan September 2026',
      ev: 'Penarikan prive pemilik usaha bulan September 2026',
      lines: [
        { accountCode: '3-1003', accountName: 'Prive Penarikan Pemilik', debit: 1500000, credit: 0 },
        { accountCode: '1-1002', accountName: 'Rekening Bank BCA Operasional', debit: 0, credit: 1500000 },
      ],
    },
    {
      date: '2026-09-27',
      ref: 'AJP-002',
      memo: 'Penyesuaian beban bahan cuci, cat & kemasan terpakai bulan September',
      ev: 'Penyesuaian beban operasional & pemakaian bahan cuci September',
      lines: [
        { accountCode: '6-1004', accountName: 'Beban Bahan Cuci, Cat & Operasional', debit: 450000, credit: 0 },
        { accountCode: '2-1002', accountName: 'Utang Biaya & Beban Akrual', debit: 0, credit: 450000 },
      ],
    },
    {
      date: '2026-09-30',
      ref: 'CKP-001',
      memo: 'Pembentukan penyisihan cadangan kerugian piutang (CKP) akhir September 2026',
      ev: 'Pembentukan Cadangan Kerugian Piutang (CKP) bulan September',
      lines: [
        { accountCode: '6-1012', accountName: 'Beban Kerugian Piutang Tak Tertagih', debit: 500000, credit: 0 },
        { accountCode: '1-1008', accountName: 'Cadangan Kerugian Piutang (CKP)', debit: 0, credit: 500000 },
      ],
    },
    {
      date: '2026-09-30',
      ref: 'AJP-003',
      memo: 'Reklasifikasi salah catat beban listrik menjadi beban bahan cuci workshop',
      ev: 'Jurnal koreksi reklasifikasi beban listrik ke beban bahan workshop',
      lines: [
        { accountCode: '6-1004', accountName: 'Beban Bahan Cuci, Cat & Operasional', debit: 200000, credit: 0 },
        { accountCode: '6-1002', accountName: 'Beban Listrik, Air & Mesin Pengering', debit: 0, credit: 200000 },
      ],
    },
    {
      date: '2026-10-05',
      ref: 'MDL-002',
      memo: 'Setoran modal tambahan pemilik tahap II untuk persediaan musim akhir tahun',
      ev: 'Penyetoran modal tambahan pemilik tahap II ke Bank BCA',
      lines: [
        { accountCode: '1-1002', accountName: 'Rekening Bank BCA Operasional', debit: 10000000, credit: 0 },
        { accountCode: '3-1001', accountName: 'Modal Disetor Pemilik', debit: 0, credit: 10000000 },
      ],
    },
    {
      date: '2026-10-15',
      ref: 'AJP-004',
      memo: 'Penyesuaian amortisasi asuransi dibayar di muka bulan Oktober (1/36 bln)',
      ev: 'Penyesuaian beban asuransi dibayar di muka bulan Oktober',
      lines: [
        { accountCode: '6-1006', accountName: 'Beban Asuransi Aset', debit: 1000000, credit: 0 },
        { accountCode: '1-1005', accountName: 'Asuransi Dibayar Di Muka (3 Tahun)', debit: 0, credit: 1000000 },
      ],
    },
    {
      date: '2026-10-20',
      ref: 'PRV-002',
      memo: 'Penarikan prive kas tunai pemilik usaha bulan Oktober 2026',
      ev: 'Penarikan prive pemilik usaha bulan Oktober 2026',
      lines: [
        { accountCode: '3-1003', accountName: 'Prive Penarikan Pemilik', debit: 1500000, credit: 0 },
        { accountCode: '1-1001', accountName: 'Kas Tunai Kasir & Workshop', debit: 0, credit: 1500000 },
      ],
    },
    {
      date: '2026-10-25',
      ref: 'AJP-005',
      memo: 'Pengakuan akrual biaya pemeliharaan ruko & kanopi showroom Oktober',
      ev: 'Penyesuaian akrual beban pemeliharaan showroom Oktober',
      lines: [
        { accountCode: '6-1003', accountName: 'Beban Sewa Toko & Pemeliharaan', debit: 1250000, credit: 0 },
        { accountCode: '2-1002', accountName: 'Utang Biaya & Beban Akrual', debit: 0, credit: 1250000 },
      ],
    },
    {
      date: '2026-10-31',
      ref: 'CKP-002',
      memo: 'Penyesuaian penambahan cadangan kerugian piutang (CKP) akhir Oktober 2026',
      ev: 'Penambahan penyisihan Cadangan Kerugian Piutang (CKP) Oktober',
      lines: [
        { accountCode: '6-1012', accountName: 'Beban Kerugian Piutang Tak Tertagih', debit: 500000, credit: 0 },
        { accountCode: '1-1008', accountName: 'Cadangan Kerugian Piutang (CKP)', debit: 0, credit: 500000 },
      ],
    },
    {
      date: '2026-10-31',
      ref: 'AJP-006',
      memo: 'Penyesuaian selisih hitung fisik kas operasional (Cash Short) akhir Oktober',
      ev: 'Penyesuaian selisih kas operasional akhir Oktober 2026',
      lines: [
        { accountCode: '6-1013', accountName: 'Beban Selisih Kas Kecil (Cash Short/Over)', debit: 50000, credit: 0 },
        { accountCode: '1-1001', accountName: 'Kas Tunai Kasir & Workshop', debit: 0, credit: 50000 },
      ],
    },
    {
      date: '2026-11-05',
      ref: 'MDL-003',
      memo: 'Setoran modal tambahan pemilik tahap III untuk penguatan likuiditas',
      ev: 'Penyetoran modal tambahan pemilik tahap III ke Bank BCA',
      lines: [
        { accountCode: '1-1002', accountName: 'Rekening Bank BCA Operasional', debit: 12000000, credit: 0 },
        { accountCode: '3-1001', accountName: 'Modal Disetor Pemilik', debit: 0, credit: 12000000 },
      ],
    },
    {
      date: '2026-11-12',
      ref: 'AJP-007',
      memo: 'Reklasifikasi biaya kebersihan kawasan dari akun legal ke akun pemeliharaan toko',
      ev: 'Jurnal koreksi reklasifikasi beban kebersihan & pemeliharaan toko',
      lines: [
        { accountCode: '6-1003', accountName: 'Beban Sewa Toko & Pemeliharaan', debit: 300000, credit: 0 },
        { accountCode: '6-1011', accountName: 'Beban Perijinan & Legal Operasional', debit: 0, credit: 300000 },
      ],
    },
    {
      date: '2026-11-15',
      ref: 'AJP-008',
      memo: 'Penyesuaian amortisasi asuransi dibayar di muka bulan November (1/36 bln)',
      ev: 'Penyesuaian beban asuransi dibayar di muka bulan November',
      lines: [
        { accountCode: '6-1006', accountName: 'Beban Asuransi Aset', debit: 1000000, credit: 0 },
        { accountCode: '1-1005', accountName: 'Asuransi Dibayar Di Muka (3 Tahun)', debit: 0, credit: 1000000 },
      ],
    },
    {
      date: '2026-11-22',
      ref: 'PRV-003',
      memo: 'Penarikan prive pemilik usaha bulan November 2026 via transfer BCA',
      ev: 'Penarikan prive pemilik usaha bulan November 2026',
      lines: [
        { accountCode: '3-1003', accountName: 'Prive Penarikan Pemilik', debit: 2000000, credit: 0 },
        { accountCode: '1-1002', accountName: 'Rekening Bank BCA Operasional', debit: 0, credit: 2000000 },
      ],
    },
    {
      date: '2026-11-29',
      ref: 'AJP-009',
      memo: 'Pengakuan akrual beban kemasan & kurir akhir bulan November 2026',
      ev: 'Penyesuaian akrual beban kemasan & logistik akhir November',
      lines: [
        { accountCode: '6-1004', accountName: 'Beban Bahan Cuci, Cat & Operasional', debit: 650000, credit: 0 },
        { accountCode: '2-1002', accountName: 'Utang Biaya & Beban Akrual', debit: 0, credit: 650000 },
      ],
    },
    {
      date: '2026-11-30',
      ref: 'CKP-003',
      memo: 'Penyesuaian akhir periode Cadangan Kerugian Piutang (CKP) November 2026',
      ev: 'Penyesuaian akhir Cadangan Kerugian Piutang (CKP) November',
      lines: [
        { accountCode: '6-1012', accountName: 'Beban Kerugian Piutang Tak Tertagih', debit: 500000, credit: 0 },
        { accountCode: '1-1008', accountName: 'Cadangan Kerugian Piutang (CKP)', debit: 0, credit: 500000 },
      ],
    },
  ];
  for (const g of generalExtras) {
    pushJE(g.date, g.ref, g.memo, g.lines, ownerStamp, 'GENERAL', g.ev);
  }

  // Sort all journal entries chronologically and assign sequential JE-0001.. IDs
  journalEntries.sort((a, b) => {
    const cmp = a.date.localeCompare(b.date);
    if (cmp !== 0) return cmp;
    return a.id.localeCompare(b.id);
  });
  const oldToNewId = new Map<string, string>();
  journalEntries.forEach((je, idx) => {
    const newId = `JE-${String(idx + 1).padStart(4, '0')}`;
    oldToNewId.set(je.id, newId);
    je.id = newId;
  });
  for (const po of purchaseOrders) {
    const mapped = po.journalEntryId ? oldToNewId.get(po.journalEntryId) : undefined;
    if (mapped) po.journalEntryId = mapped;
  }
  for (const pr of purchaseReturns) {
    const mapped = pr.journalEntryId ? oldToNewId.get(pr.journalEntryId) : undefined;
    if (mapped) pr.journalEntryId = mapped;
  }
  for (const sr of salesReturns) {
    const mapped = sr.journalEntryId ? oldToNewId.get(sr.journalEntryId) : undefined;
    if (mapped) sr.journalEntryId = mapped;
  }
  for (const ap of payables) {
    for (const p of ap.payments) {
      const mapped = p.journalEntryId ? oldToNewId.get(p.journalEntryId) : undefined;
      if (mapped) p.journalEntryId = mapped;
    }
  }
  for (const ar of receivables) {
    for (const p of ar.payments) {
      const mapped = p.journalEntryId ? oldToNewId.get(p.journalEntryId) : undefined;
      if (mapped) p.journalEntryId = mapped;
    }
  }

  const ckp1 = journalEntries.find((j) => j.refNo === 'CKP-001');
  const ckp2 = journalEntries.find((j) => j.refNo === 'CKP-002');
  const ckp3 = journalEntries.find((j) => j.refNo === 'CKP-003');
  if (ckp1) {
    allowanceRecords.push({
      id: 'CKP-001',
      refNo: 'CKP-001',
      date: '2026-09-30',
      basis: 'RECEIVABLES_PCT',
      basisDetail: 'Penyisihan cadangan piutang tak tertagih bulan September 2026',
      targetAllowanceBalance: 500000,
      previousAllowanceBalance: 0,
      adjustmentAmount: 500000,
      journalEntryId: ckp1.id,
    });
  }
  if (ckp2) {
    allowanceRecords.push({
      id: 'CKP-002',
      refNo: 'CKP-002',
      date: '2026-10-31',
      basis: 'RECEIVABLES_PCT',
      basisDetail: 'Penambahan cadangan piutang tak tertagih bulan Oktober 2026',
      targetAllowanceBalance: 1000000,
      previousAllowanceBalance: 500000,
      adjustmentAmount: 500000,
      journalEntryId: ckp2.id,
    });
  }
  if (ckp3) {
    allowanceRecords.push({
      id: 'CKP-003',
      refNo: 'CKP-003',
      date: '2026-11-30',
      basis: 'RECEIVABLES_PCT',
      basisDetail: 'Penyesuaian akhir cadangan piutang tak tertagih periode Sep–Nov 2026',
      targetAllowanceBalance: 1500000,
      previousAllowanceBalance: 1000000,
      adjustmentAmount: 500000,
      journalEntryId: ckp3.id,
    });
  }

  discountAnalyses.push({
    id: 'DA-001',
    date: '2026-11-25',
    invoiceNo: receivables[0]?.invoiceNo || 'AR-2026-001',
    customerName: receivables[0]?.customerName || 'Distro Kaki Lima Tangerang',
    invoiceAmount: receivables[0]?.originalAmount || 5000000,
    discountPercent: 2,
    discountDays: 10,
    netDays: 30,
    opportunityReturnAnnualPct: 24,
    opportunityDescription: 'Peluang restock promo Sneakers Fast-Moving (estimasi return 24%/thn)',
    impliedAnnualDiscountCostPct: 37.24,
    discountRupiahValue: Math.round((receivables[0]?.originalAmount || 5000000) * 0.02),
    opportunityRupiahValue: Math.round((receivables[0]?.originalAmount || 5000000) * 0.98 * 0.24 * (20 / 365)),
    netBenefitTakingDiscount:
      Math.round((receivables[0]?.originalAmount || 5000000) * 0.02) -
      Math.round((receivables[0]?.originalAmount || 5000000) * 0.98 * 0.24 * (20 / 365)),
    recommendation: 'TAKE_DISCOUNT',
    explanation: 'Imbal hasil implisit diskon termin 2/10, n/30 (37,24%/thn) lebih besar dibanding imbal hasil peluang kas lain (24%/thn).',
  });

  return {
    vendors,
    products,
    customers,
    inventoryBatches,
    inventoryMovements,
    purchaseOrders,
    purchaseReturns,
    payables,
    salesOrders,
    salesReturns,
    receivables,
    journalEntries,
    allowanceRecords,
    discountAnalyses,
    initialCapital: modalKasPersediaan + 1211000000,
  };
}
