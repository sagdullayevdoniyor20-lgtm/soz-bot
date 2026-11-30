import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const PAPKA = join(import.meta.dirname, 'kontent');
const oqi = (fayl) => JSON.parse(readFileSync(join(PAPKA, fayl), 'utf8'));

// Savol: { s: matn, v: [4 ta variant], t: to'g'ri variant indeksi }
export function savolniTekshir(savol, joy) {
  if (typeof savol.s !== 'string' || !savol.s.trim()) throw new Error(`${joy}: savol matni yo'q`);
  if (!Array.isArray(savol.v) || savol.v.length !== 4) throw new Error(`${joy}: 4 ta variant bo'lishi kerak`);
  if (new Set(savol.v).size !== 4) throw new Error(`${joy}: variantlar takrorlangan`);
  if (!Number.isInteger(savol.t) || savol.t < 0 || savol.t > 3) throw new Error(`${joy}: to'g'ri javob indeksi noto'g'ri`);
}

export function kontentniYukla() {
  const placement = oqi('placement.json');
  const bosqich = oqi('bosqich1.json');
  placement.savollar.forEach((s, i) => savolniTekshir(s, `placement ${i + 1}`));
  for (const d of bosqich.darslar) {
    if (!d.konspekt) continue;
    d.testlar.forEach((s, i) => savolniTekshir(s, `${d.n}-dars test ${i + 1}`));
    d.diagnostika.forEach((s, i) => savolniTekshir(s, `${d.n}-dars diagnostika ${i + 1}`));
  }
  return { placement, darslar: bosqich.darslar };
}
