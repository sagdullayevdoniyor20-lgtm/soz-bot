import assert from 'node:assert/strict';
import { test } from 'node:test';
import { kursBazasi } from './baza.js';
import { kursIshlovchisi } from './ishlov.js';
import { kontentniYukla } from './kontent.js';
import { diagnostikaQarori, mandarinChegirmasi, placementNatijasi, tarifNarxi, yangiTugash } from './mantiq.js';

const kontent = kontentniYukla();
const ADMIN = 999;

// Soxta Telegram: yuborilgan xabarlarni yozib boradi.
function muhit({ hozir = new Date('2026-12-01T10:00:00Z') } = {}) {
  const yuborilgan = [];
  let id = 1;
  const api = {
    yubor: async (chat, matn, q = {}) => { yuborilgan.push({ chat, matn, ...q }); return { message_id: id++ }; },
    tahrirla: async (chat, xabarId, matn) => { yuborilgan.push({ chat, tahrir: xabarId, matn }); },
    tugmaJavobi: async () => {},
    rasmYubor: async (chat, fayl, matn, q = {}) => { yuborilgan.push({ chat, fayl, matn, ...q }); },
  };
  const db = kursBazasi(':memory:');
  const ishlov = kursIshlovchisi({ api, db, kontent, admin: ADMIN, karta: '8600 0000 0000 0000', hozir: () => hozir });
  const odam = (fid, ism = 'Ali') => ({
    yoz: (text, qosh = {}) => ishlov.xabar({ chat: { id: fid, type: 'private' }, from: { id: fid, first_name: ism }, text, ...qosh }),
    bos: (data) => ishlov.tugma({ id: 'c', data, from: { id: fid, first_name: ism }, message: { message_id: 1, chat: { id: fid } } }),
  });
  const oxirgi = (chat) => yuborilgan.filter((x) => x.chat === chat && !x.tahrir).at(-1);
  return { db, odam, oxirgi, yuborilgan };
}

test('kontent: 40 dars, 1–10 to\'liq, placement 40 savol', () => {
  assert.equal(kontent.darslar.length, 40);
  assert.equal(kontent.darslar.filter((d) => d.konspekt).length, 10);
  assert.equal(kontent.placement.savollar.length, 40);
  for (const d of kontent.darslar.filter((x) => x.konspekt)) {
    assert.equal(d.testlar.length, 10);
    assert.equal(d.diagnostika.length, 8);
    assert.equal(d.mashqlar.length, 5);
    assert.equal(d.konspekt.lugat.length, 12);
  }
});

test('mantiq: narxlar jadval bilan bir xil', () => {
  assert.equal(tarifNarxi('standart', 30), 49_000);
  assert.equal(tarifNarxi('standart', 90), 125_000);
  assert.equal(tarifNarxi('pro', 90), 227_000);
  assert.equal(tarifNarxi('premium', 180), 896_000);
  assert.deepEqual(mandarinChegirmasi(49_000, 10_000), { sarf: 2041, summa: 24_492 });
  assert.deepEqual(mandarinChegirmasi(49_000, 100), { sarf: 100, summa: 1200 });
});

test('mantiq: diagnostika va placement chegaralari', () => {
  assert.equal(diagnostikaQarori(7, 8), 'otkaz');
  assert.equal(diagnostikaQarori(5, 8), 'mashq');
  assert.equal(diagnostikaQarori(4, 8), 'toliq');
  assert.equal(placementNatijasi(0, kontent.placement.natijalar).daraja, 'A0');
  assert.equal(placementNatijasi(40, kontent.placement.natijalar).daraja, 'B2');
  const hozir = new Date('2026-12-01T00:00:00Z');
  assert.equal(yangiTugash(null, 30, hozir), '2026-12-31T00:00:00.000Z');
  assert.equal(yangiTugash('2027-01-10T00:00:00.000Z', 30, hozir), '2027-02-09T00:00:00.000Z');
});

test('dars: hammasi to\'g\'ri — 10 mandarin, keyingi darsga o\'tadi; qayta ishlasa mandarin yo\'q', async () => {
  const { db, odam, oxirgi } = muhit();
  const ali = odam(1);
  await ali.yoz('/start');
  await ali.bos('bosh:1');
  for (const [i, s] of kontent.darslar[0].testlar.entries()) await ali.bos(`t:1:${i}:${s.t}`);
  assert.equal(db.ol(1).mandarin, 10);
  assert.equal(db.ol(1).joriy_dars, 2);
  assert.match(oxirgi(1).matn, /1-dars tugadi!/);
  // Eski xabardagi tugmani qayta bosish hech narsa qilmaydi.
  await ali.bos('t:1:0:0');
  assert.equal(db.ol(1).mandarin, 10);
});

test('diagnostika: 8/8 — dars o\'tkaziladi, 3/8 — to\'liq dars', async () => {
  const { db, odam, oxirgi } = muhit();
  const ali = odam(1);
  await ali.yoz('/start');
  await ali.bos('diag:1');
  for (const [i, s] of kontent.darslar[0].diagnostika.entries()) await ali.bos(`d:1:${i}:${s.t}`);
  assert.equal(db.ol(1).joriy_dars, 2);
  assert.match(oxirgi(1).matn, /ötkazildi/);

  await ali.bos('diag:2');
  for (const [i, s] of kontent.darslar[1].diagnostika.entries()) await ali.bos(`d:2:${i}:${i < 3 ? s.t : (s.t + 1) % 4}`);
  assert.equal(db.ol(1).joriy_dars, 2);
  assert.match(oxirgi(1).matn, /töliq/);
});

test('bepul tarif: 6-dars yopiq', async () => {
  const { db, odam, oxirgi } = muhit();
  const ali = odam(1);
  await ali.yoz('/start');
  for (let n = 1; n <= 5; n++) db.darsniYoz(1, n, 'tugadi', 10);
  await ali.yoz('📚 Dars');
  assert.match(oxirgi(1).matn, /pullik tarifda/);
});

test('placement: 40 savol, natija va daraja yoziladi', async () => {
  const { db, odam, oxirgi } = muhit();
  const ali = odam(1);
  await ali.yoz('/start');
  await ali.bos('plc');
  for (const [i, s] of kontent.placement.savollar.entries()) await ali.bos(`p:${i}:${i < 12 ? s.t : (s.t + 1) % 4}`);
  assert.equal(db.ol(1).daraja, 'A1 (boşlanğiç)');
  assert.match(oxirgi(1).matn, /12\/40/);
});

test('ota-ona: kod, rozilik, keyin to\'lov va admin tasdig\'i', async () => {
  const { db, odam, oxirgi, yuborilgan } = muhit();
  const ali = odam(1);
  const ota = odam(2, 'Karim');
  await ali.yoz('/start');

  // Rozilik yo'q — pullik tarif va voice yopiq.
  await ali.bos('tf:pro');
  assert.match(oxirgi(1).matn, /ota-ona roziligi kerak/);
  await ali.yoz(undefined, { voice: { file_id: 'v' } });
  assert.match(oxirgi(1).matn, /ota-ona roziligi kerak/);

  await ota.yoz('/start');
  await ota.bos('ota');
  await ota.yoz('noto\'g\'ri');
  assert.match(oxirgi(2).matn, /topilmadi/);
  await ota.yoz(db.ol(1).kod.toLowerCase());
  assert.equal(db.ol(1).ota_id, 2);
  await ota.bos('roz:1');
  assert.equal(db.ol(1).rozilik, 1);
  // Begona odam rozilik bera olmaydi.
  assert.equal(db.roziliknYoz(1, 3), false);

  db.javobYoz(1, 'x', true, 100);
  await ali.bos('mm:pro:30');
  assert.match(oxirgi(1).matn, /87 800 söm/);
  await ali.yoz(undefined, { photo: [{ file_id: 'kichik' }, { file_id: 'chek' }] });
  const adminga = yuborilgan.find((x) => x.chat === ADMIN && x.fayl === 'chek');
  assert.ok(adminga, 'chek adminga borishi kerak');

  // Begona odam tasdiqlay olmaydi.
  await ali.bos('adm:ok:1');
  assert.equal(db.ol(1).tarif, 'bepul');

  await odam(ADMIN).bos('adm:ok:1');
  await odam(ADMIN).bos('adm:ok:1');
  const f = db.ol(1);
  assert.equal(f.tarif, 'pro');
  assert.equal(f.mandarin, 0);
  assert.equal(f.obuna_tugash, '2026-12-31T10:00:00.000Z');
  assert.match(oxirgi(1).matn, /Tölov tasdiqlandi/);
});
