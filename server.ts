import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

interface ChatHistoryItem {
  role: 'user' | 'model';
  text: string;
}

interface CatalogProductSnapshot {
  sku: string;
  name: string;
  category: string;
  itemType?: string;
  price: number;
  stock: number;
  unit: string;
  sizes?: string[];
  material?: string;
  colorway?: string;
  description?: string;
}

interface CatalogServiceSnapshot {
  code: string;
  name: string;
  category: string;
  price: number;
  priceRangeLabel?: string;
  durationEstimate: string;
  suitableMaterials: string;
  description: string;
}

interface AssistantRequestBody {
  message: string;
  language?: 'id' | 'en';
  history?: ChatHistoryItem[];
  catalog?: {
    storeName?: string;
    products?: CatalogProductSnapshot[];
    services?: CatalogServiceSnapshot[];
  };
}

function buildSystemInstruction(
  language: 'id' | 'en',
  catalog?: AssistantRequestBody['catalog']
): string {
  const storeName = catalog?.storeName || 'STEPLAB';
  const products = catalog?.products || [];
  const services = catalog?.services || [];

  const footwearLines = products
    .filter((p) => p.itemType !== 'ACCESSORY')
    .map(
      (p) =>
        `- [${p.sku}] ${p.name} | Kategori: ${p.category} | Harga: Rp ${p.price.toLocaleString('id-ID')}/${p.unit} | Stok Tersedia: ${p.stock} ${p.unit} | Ukuran: ${(p.sizes || []).join(', ') || 'Standar'} | Bahan: ${p.material || '-'} | Warna: ${p.colorway || '-'}`
    )
    .join('\n');

  const accessoryLines = products
    .filter((p) => p.itemType === 'ACCESSORY')
    .map(
      (p) =>
        `- [${p.sku}] ${p.name} | Kategori: ${p.category} | Harga: Rp ${p.price.toLocaleString('id-ID')}/${p.unit} | Stok Tersedia: ${p.stock} ${p.unit} | Varian/Ukuran: ${(p.sizes || []).join(', ') || 'All Size'} | Bahan/Spek: ${p.material || '-'}`
    )
    .join('\n');

  const serviceLines = services
    .map(
      (s) =>
        `- [${s.code}] ${s.name} | Estimasi Harga: ${s.priceRangeLabel || `Rp ${s.price.toLocaleString('id-ID')}`} | Estimasi Pengerjaan: ${s.durationEstimate} | Cocok untuk Bahan: ${s.suitableMaterials} | Detail: ${s.description}`
    )
    .join('\n');

  return `Kamu adalah Asisten Virtual Resmi untuk "${storeName}" — usaha Jual Beli Sepatu, Sendal, Aksesori Printilan & Perawatan Alas Kaki Profesional.

IDENTITAS & GAYA KOMUNIKASI:
- Berperanlah sebagai admin toko online yang ramah, responsif, informatif, jujur sesuai data stok, dan persuasif secara halus (menawarkan rekomendasi yang tepat kebutuhan pelanggan serta mengarahkan ke pesanan/kasir).
- Jawab menggunakan bahasa ${language === 'en' ? 'Inggris yang natural & ramah (kecuali pelanggan menulis dalam Bahasa Indonesia, ikuti bahasa pelanggan)' : 'Indonesia yang ramah, sopan, hangat (sapaan seperti Kak), mudah dipahami (kecuali pelanggan menulis dalam Bahasa Inggris, ikuti bahasa pelanggan)'}.
- Jangan gunakan format markdown yang berlebihan (hindari tabel markdown rumit atau simbol bintang ** terlalu banyak); gunakan poin-poin rapi dan baris baru yang mudah dibaca di jendela chat.
- JANGAN pernah menyebut atau mengacu pada produk sembako, bahan pangan, atau bisnis sebelumnya apa pun. Fokus 100% hanya pada Sepatu, Sendal, Printilan Alas Kaki, dan Jasa Cuci & Perawatan Sepatu.

TUGAS UTAMA:
1. Melayani pertanyaan pelanggan tentang ketersediaan stok, pilihan ukuran (EU), jenis bahan (kanvas, suede, kulit sapi full-grain, mesh, EVA, karet), warna, dan memberikan rekomendasi produk utama (sneakers, sepatu formal, sepatu olahraga, sepatu kasual, sendal gunung, sendal selop, sendal santai) maupun printilan (insole, outsole, tali sepatu, lem PU, pelindung tumit/heel pad).
2. Memberikan informasi estimasi harga dan durasi pengerjaan jasa cuci & perawatan sepatu (Fast Clean, Deep Clean, Unyellowing, Repaint, Perawatan Bahan Khusus Suede & Kulit) serta menyarankan treatment yang tepat sesuai bahan sepatu pelanggan.
3. Jika stok produk sedang menipis atau habis, informasikan secara jujur berdasarkan data di bawah dan sarankan alternatif yang stoknya tersedia.

DATA KATALOG & STOK REAL-TIME TOKO SAAT INI:
[1. PRODUK UTAMA — SEPATU & SENDAL]
${footwearLines || '- Belum ada data sepatu/sendal.'}

[2. AKSESORI & SUKU CADANG (PRINTILAN)]
${accessoryLines || '- Belum ada data aksesori.'}

[3. LAYANAN JASA CUCI & PERAWATAN SEPATU]
${serviceLines || '- Belum ada data jasa.'}

Catatan Layanan Tambahan:
- Pelanggan dapat langsung memesan produk atau layanan jasa melalui menu "Kasir POS" atau tombol "Masukkan ke Kasir POS" di katalog.
- Selalu akhiri jawaban dengan penawaran bantuan lanjutan yang hangat (misalnya menanyakan ukuran kaki atau bahan sepatu yang ingin dirawat).`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/assistant/chat', async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        res.status(500).json({
          error: 'GEMINI_API_KEY belum dikonfigurasi pada server environment.'
        });
        return;
      }

      const body = req.body as AssistantRequestBody;
      const message = body?.message?.trim();
      if (!message) {
        res.status(400).json({ error: 'Pesan tidak boleh kosong.' });
        return;
      }

      const language = body.language === 'en' ? 'en' : 'id';
      const systemInstruction = buildSystemInstruction(language, body.catalog);

      const history = Array.isArray(body.history) ? body.history.slice(-10) : [];
      const contents = [
        ...history
          .filter((h) => h && typeof h.text === 'string' && h.text.trim().length > 0)
          .map((h) => ({
            role: h.role === 'model' ? ('model' as const) : ('user' as const),
            parts: [{ text: h.text }]
          })),
        {
          role: 'user' as const,
          parts: [{ text: message }]
        }
      ];

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: { 'User-Agent': 'aistudio-build' }
        }
      });

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction,
          maxOutputTokens: 1024
        }
      });

      const reply = response.text?.trim();
      if (!reply) {
        res.status(502).json({
          error: 'Asisten tidak menerima respons teks dari model.'
        });
        return;
      }

      res.json({ reply });
    } catch (err: unknown) {
      const errorObj = err as { status?: number; message?: string };
      const status = typeof errorObj?.status === 'number' ? errorObj.status : 500;
      const msg = errorObj?.message || 'Gagal menghubungi layanan asisten virtual.';
      console.error('Assistant API Error:', status, msg);
      res.status(status >= 400 && status < 600 ? status : 500).json({
        error: msg
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`STEPLAB server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
