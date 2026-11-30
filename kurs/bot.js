// Kurs boti: o'quvchilar bilan suhbatlashadi (darslar, testlar, mandarin, ota-ona, to'lov).
// Ishga tushirish: `npm run kurs`. Doimiy ishlaydi (Railway), xabarlarni long polling bilan oladi.
import { join } from 'node:path';
import { kursBazasi } from './baza.js';
import { kursIshlovchisi } from './ishlov.js';
import { kontentniYukla } from './kontent.js';
import { kursTelegrami, TelegramXatosi } from './telegram.js';

try {
  process.loadEnvFile(join(import.meta.dirname, '..', '.env'));
} catch (xato) {
  if (xato.code !== 'ENOENT') throw xato;
}

const token = process.env.KURS_BOT_TOKEN?.trim();
if (!token) {
  console.error('.env faylida KURS_BOT_TOKEN bo\'lishi kerak (kurs uchun alohida bot). Namuna: .env.example');
  process.exit(1);
}
const admin = process.env.KURS_ADMIN_ID?.trim() || undefined;
const karta = process.env.KURS_KARTA?.trim() || undefined;
const bazaYoli = process.env.KURS_BAZA?.trim() || join(import.meta.dirname, '..', 'kurs.db');

const api = kursTelegrami(token);
const db = kursBazasi(bazaYoli);
const kontent = kontentniYukla();
const ishlov = kursIshlovchisi({ api, db, kontent, admin, karta });

try {
  const bot = await api.botniOl();
  console.log(`Kurs boti: @${bot.username}. Baza: ${bazaYoli}. Darslar: ${kontent.darslar.filter((d) => d.konspekt).length} ta tayyor.`);
} catch (xato) {
  if (xato instanceof TelegramXatosi && xato.kod === 401) {
    console.error("KURS_BOT_TOKEN noto'g'ri.");
    process.exit(1);
  }
  throw xato;
}
if (!admin) console.warn("KURS_ADMIN_ID ko'rsatilmagan: to'lov cheklari hech kimga bormaydi.");

let toxta = false;
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => { toxta = true; });

let offset;
while (!toxta) {
  let yangilar;
  try {
    yangilar = await api.yangilanishlar(offset);
  } catch (xato) {
    console.error(`Yangilanishlarni olishda xato: ${xato.message}`);
    await new Promise((t) => setTimeout(t, 5000));
    continue;
  }
  for (const y of yangilar) {
    offset = y.update_id + 1;
    try {
      if (y.message) await ishlov.xabar(y.message);
      else if (y.callback_query) await ishlov.tugma(y.callback_query);
    } catch (xato) {
      // Bitta xabardagi xato botni to'xtatmaydi.
      console.error(`Xabarni ishlashda xato (${y.update_id}): ${xato.stack ?? xato.message}`);
    }
  }
}
db.yop();
