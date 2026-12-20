import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TARMOQ_KUTISHI, TelegramXatosi, telegramMijozi, xatoMatni } from './telegram.js';

const tarmoqXatosi = () => new TypeError('fetch failed', { cause: Object.assign(new Error('read ECONNRESET'), { code: 'ECONNRESET' }) });
const jsonJavob = (status, tana) => ({ status, json: async () => tana });

// javoblar: har bir so'rovga navbatdagi javob (Error bo'lsa, fetch shu xatoni tashlaydi).
function soxtaMijoz(javoblar) {
  const kutilgan = [];
  let sorovlar = 0;
  const mijoz = telegramMijozi('TOKEN', {
    kutish: async (ms) => { kutilgan.push(ms); },
    log: () => {},
    fetch: async () => {
      const javob = javoblar[sorovlar++];
      if (javob instanceof Error) throw javob;
      return javob;
    },
  });
  return { mijoz, kutilgan, sorovlar: () => sorovlar };
}

test('tarmoq uzilsa, kutib qayta uriniladi va xabar yuboriladi', async () => {
  const { mijoz, kutilgan, sorovlar } = soxtaMijoz([
    tarmoqXatosi(), tarmoqXatosi(), jsonJavob(200, { ok: true, result: { message_id: 7 } }),
  ]);
  assert.deepEqual(await mijoz.xabarYubor('@kanal', 'salom'), { message_id: 7 });
  assert.equal(sorovlar(), 3);
  assert.deepEqual(kutilgan, [TARMOQ_KUTISHI[0] * 1000, TARMOQ_KUTISHI[1] * 1000]);
});

test('tarmoq butunlay ishlamasa, bir necha urinishdan keyin xato beradi', async () => {
  const { mijoz, sorovlar } = soxtaMijoz(Array.from({ length: 10 }, tarmoqXatosi));
  await assert.rejects(mijoz.xabarYubor('@kanal', 'salom'), /fetch failed/);
  assert.equal(sorovlar(), TARMOQ_KUTISHI.length + 1);
});

test('Telegram 502 bersa, qayta uriniladi', async () => {
  const { mijoz, sorovlar } = soxtaMijoz([
    jsonJavob(502, null), jsonJavob(200, { ok: true, result: true }),
  ]);
  assert.equal(await mijoz.testYubor('@kanal', { savol: 'S', variantlar: ['a', 'b'], togriIndeks: 0, izoh: 'i' }), true);
  assert.equal(sorovlar(), 2);
});

test('400 kabi xatoda qayta urinilmaydi (token yoki kanal xato bo\'lsa darhol to\'xtaydi)', async () => {
  const { mijoz, sorovlar } = soxtaMijoz([
    jsonJavob(400, { ok: false, error_code: 400, description: 'Bad Request: chat not found' }),
  ]);
  await assert.rejects(mijoz.xabarYubor('@kanal', 'salom'), TelegramXatosi);
  assert.equal(sorovlar(), 1);
});

test('vaqt tugasa (timeout) qayta yuborilmaydi: xabar ikki marta chiqmasin', async () => {
  const vaqtTugadi = new DOMException('The operation was aborted due to timeout', 'TimeoutError');
  const { mijoz, sorovlar } = soxtaMijoz([vaqtTugadi, jsonJavob(200, { ok: true, result: true })]);
  await assert.rejects(mijoz.xabarYubor('@kanal', 'salom'), /timeout/);
  assert.equal(sorovlar(), 1);
});

test('429 da Telegram aytgan vaqtcha kutiladi', async () => {
  const { mijoz, kutilgan } = soxtaMijoz([
    jsonJavob(429, { ok: false, error_code: 429, description: 'Too Many Requests', parameters: { retry_after: 3 } }),
    jsonJavob(200, { ok: true, result: true }),
  ]);
  assert.equal(await mijoz.xabarYubor('@kanal', 'salom'), true);
  assert.deepEqual(kutilgan, [3500]);
});

test('xato matnida asl sabab ham ko\'rinadi', () => {
  assert.equal(xatoMatni(tarmoqXatosi()), 'fetch failed (ECONNRESET: read ECONNRESET)');
  assert.equal(xatoMatni(new Error('oddiy')), 'oddiy');
});
