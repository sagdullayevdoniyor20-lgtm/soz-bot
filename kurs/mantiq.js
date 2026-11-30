// Kurs qoidalari: tarmoqqa chiqmaydi, faqat hisoblaydi. Barcha raqamlar shu yerda.

export const BEPUL_DARSLAR = 5;

export const MANDARIN = {
  darsTesti: 1, // dars testida har to'g'ri javob (faqat birinchi urinish)
  mock: 5, // haftalik test va oylik mockda har to'g'ri javob
  chegirmaNarxi: 12, // 1 mandarin = 12 so'm (o'z to'lovida)
  chegirmaUlushi: 0.5, // to'lovning ko'pi bilan 50% i
};

export const TARIFLAR = {
  standart: { nomi: 'Standart', narx: 49_000, izoh: 'Barça darslar, testlar, luğat, reyting' },
  pro: { nomi: 'Pro', narx: 89_000, izoh: 'Standart + AI writing/speaking tekşiruvi + oylik mock' },
  premium: { nomi: 'Premium', narx: 199_000, izoh: 'Pro + ustoz tekşiruvi + speaking club + mentor guruhi' },
};

// Muddat (kun) → necha oylik narx va chegirma.
export const MUDDATLAR = {
  30: { oy: 1, chegirma: 0 },
  90: { oy: 3, chegirma: 0.15 },
  180: { oy: 6, chegirma: 0.25 },
};

// Jadvaldagi formula bilan bir xil: ROUND(narx × oy × (1 − chegirma), −3).
export function tarifNarxi(tarif, kun) {
  const t = TARIFLAR[tarif];
  const m = MUDDATLAR[kun];
  if (!t || !m) throw new Error(`Noma'lum tarif yoki muddat: ${tarif}, ${kun}`);
  return Math.round((t.narx * m.oy * (1 - m.chegirma)) / 1000) * 1000;
}

// Mandarin bilan chegirma: nechta mandarin ishlatiladi va necha so'm kamayadi.
export function mandarinChegirmasi(narx, mandarin) {
  const eng = Math.floor((narx * MANDARIN.chegirmaUlushi) / MANDARIN.chegirmaNarxi);
  const sarf = Math.max(0, Math.min(mandarin, eng));
  return { sarf, summa: sarf * MANDARIN.chegirmaNarxi };
}

// Placement test bali → daraja va qayerdan boshlash.
export function placementNatijasi(ball, natijalar) {
  const n = natijalar.find((q) => ball >= q.dan && ball <= q.gacha);
  if (!n) throw new Error(`Ball oralig'i topilmadi: ${ball}`);
  return n;
}

// Diagnostika: 80% va yuqori — mavzu o'tkaziladi, 60–80% — faqat mashq, undan past — to'liq dars.
export function diagnostikaQarori(togri, jami) {
  const ulush = togri / jami;
  if (ulush >= 0.8) return 'otkaz';
  if (ulush >= 0.6) return 'mashq';
  return 'toliq';
}

export function obunaFaolmi(foydalanuvchi, hozir = new Date()) {
  return foydalanuvchi.tarif !== 'bepul'
    && Boolean(foydalanuvchi.obuna_tugash)
    && new Date(foydalanuvchi.obuna_tugash) > hozir;
}

// Dars ochiqmi: bepul — birinchi 5 ta, pullik obunada — hammasi.
export function darsOchiqmi(foydalanuvchi, n, hozir = new Date()) {
  return n <= BEPUL_DARSLAR || obunaFaolmi(foydalanuvchi, hozir);
}

// Obuna tasdiqlanganda yangi tugash sanasi: amaldagi obuna ustiga qo'shiladi.
export function yangiTugash(eskiTugash, kun, hozir = new Date()) {
  const boshi = eskiTugash && new Date(eskiTugash) > hozir ? new Date(eskiTugash) : hozir;
  return new Date(boshi.getTime() + kun * 86_400_000).toISOString();
}

// Ota-ona uchun kod: 6 ta belgi, adashtiradigan harflarsiz (0/O, 1/I).
const KOD_HARFLARI = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function kodYarat(tasodif = Math.random) {
  let kod = '';
  for (let i = 0; i < 6; i++) kod += KOD_HARFLARI[Math.floor(tasodif() * KOD_HARFLARI.length)];
  return kod;
}

export const somda = (n) => `${n.toLocaleString('ru-RU').replace(/ /g, ' ')} söm`;
