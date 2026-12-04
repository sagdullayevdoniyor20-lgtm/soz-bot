import assert from 'node:assert/strict';
import { test } from 'node:test';
import { joriyDars, toshkentVaqti } from './jadval.js';

// Toshkent = UTC+5.
const utc = (matn) => new Date(`${matn}Z`);

test('Toshkent vaqti UTC+5 bo\'yicha hisoblanadi', () => {
  assert.deepEqual(toshkentVaqti(utc('2026-11-07T03:00:00')), { sana: '2026-11-07', daqiqa: 8 * 60 });
  assert.deepEqual(toshkentVaqti(utc('2026-11-07T19:30:00')), { sana: '2026-11-08', daqiqa: 30 });
});

test('dars vaqti kelganda va kechikib ham yuboriladi', () => {
  assert.deepEqual(joriyDars(utc('2026-11-07T03:00:00')), { sana: '2026-11-07', vaqt: '08:00' });
  assert.deepEqual(joriyDars(utc('2026-11-07T05:00:00')), { sana: '2026-11-07', vaqt: '08:00' }); // 10:00
  assert.deepEqual(joriyDars(utc('2026-11-07T14:59:00')), { sana: '2026-11-07', vaqt: '08:00' }); // 19:59
  assert.deepEqual(joriyDars(utc('2026-11-07T15:00:00')), { sana: '2026-11-07', vaqt: '20:00' });
  assert.deepEqual(joriyDars(utc('2026-11-07T17:11:00')), { sana: '2026-11-07', vaqt: '20:00' }); // 22:11
  assert.deepEqual(joriyDars(utc('2026-11-07T18:59:00')), { sana: '2026-11-07', vaqt: '20:00' }); // 23:59
});

test('boshqa paytlarda dars yo\'q', () => {
  assert.equal(joriyDars(utc('2026-11-07T02:59:00')), null); // 07:59
  assert.equal(joriyDars(utc('2026-11-07T19:00:00')), null); // ertasi 00:00, tunda post yo'q
  assert.equal(joriyDars(utc('2026-11-07T19:30:00')), null); // ertasi 00:30
});

test('son berilsa, hamma vaqt uchun bir xil oyna (rasm uchun)', () => {
  assert.deepEqual(joriyDars(utc('2026-11-07T05:00:00'), ['10:00'], 120), { sana: '2026-11-07', vaqt: '10:00' });
  assert.equal(joriyDars(utc('2026-11-07T07:00:00'), ['10:00'], 120), null); // 12:00
});
