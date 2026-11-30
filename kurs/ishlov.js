// Kurs botining suhbat mantiqi. Tarmoqqa o'zi chiqmaydi: `api` orqali yuboradi (testda soxta api beriladi).
//
// api: yubor(chatId, matn, { tugmalar?, menyu? }) → { message_id }
//      tahrirla(chatId, xabarId, matn, { tugmalar? })
//      tugmaJavobi(callbackId, matn?)
//      rasmYubor(chatId, faylId, izoh, { tugmalar? })
//
// Tugmalar: [[{ text, data }]] — inline tugmalar qatorlari. Matnlar HTML (parse_mode: HTML).

import {
  BEPUL_DARSLAR, MANDARIN, MUDDATLAR, TARIFLAR,
  darsOchiqmi, diagnostikaQarori, kodYarat, mandarinChegirmasi, obunaFaolmi,
  placementNatijasi, somda, tarifNarxi, yangiTugash,
} from './mantiq.js';

const HARFLAR = ['A', 'B', 'C', 'D'];

export const MENYU = [
  ['📚 Dars', '🧪 Daraja testi'],
  ['🍊 Mandarin', '💳 Tarif'],
  ['👨‍👩‍👧 Ota-ona'],
];

export const esc = (s) => String(s ?? '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);

export function kursIshlovchisi({ api, db, kontent, admin, karta, hozir = () => new Date() }) {
  const { placement, darslar } = kontent;
  const dars = (n) => darslar.find((d) => d.n === n);

  // ---------- Yordamchilar ----------

  function foydalanuvchi(from) {
    return db.ol(from.id) ?? db.qosh(from.id, from.first_name, 'oquvchi', kodYarat);
  }

  function savolMatni(sarlavha, i, jami, savol) {
    const variantlar = savol.v.map((v, k) => `${HARFLAR[k]}) ${esc(v)}`).join('\n');
    return `<b>${esc(sarlavha)}</b> · ${i + 1}/${jami}\n\n${esc(savol.s)}\n\n${variantlar}`;
  }

  const savolTugmalari = (prefiks, i) => [HARFLAR.map((h, k) => ({ text: h, data: `${prefiks}:${i}:${k}` }))];

  function javobIzohi(savol, tanlov) {
    const togri = tanlov === savol.t;
    return togri
      ? `✅ Töğri: ${HARFLAR[savol.t]}) ${esc(savol.v[savol.t])}`
      : `❌ Siz: ${HARFLAR[tanlov]}) ${esc(savol.v[tanlov])}\n✅ Töğri: ${HARFLAR[savol.t]}) ${esc(savol.v[savol.t])}`;
  }

  // ---------- Bosh menyu ----------

  async function salom(chat, f) {
    await api.yubor(chat, [
      `Salom, ${esc(f.ism ?? 'döstim')}! 👋`,
      '',
      '<b>Ingliz tili 0 dan</b> kursiga xuş kelibsiz.',
      'Har kuni qisqa dars: qoida, misollar, 12 ta söz va 10 ta test.',
      `Birinçi ${BEPUL_DARSLAR} ta dars bepul. Töğri javoblar uçun 🍊 mandarin yiğasiz.`,
      '',
      'Qayerdan boşlaymiz?',
    ].join('\n'), {
      menyu: MENYU,
      tugmalar: [
        [{ text: '🧪 Darajamni aniqlaş (40 savol)', data: 'plc' }],
        [{ text: '📚 1-darsdan boşlaş', data: 'dars' }],
        [{ text: '👨‍👩‍👧 Men ota-onaman', data: 'ota' }],
      ],
    });
  }

  // ---------- Placement test ----------

  async function placementBoshla(chat, f) {
    db.holatYoz(f.id, { rejim: 'plc', i: 0, ball: 0 });
    await api.yubor(chat, 'Daraja testi: 40 savol, A1 dan B2 gaça. Bilmagan savolingizni taxmin qilmang, ixtiyoriy variantni bosing — natija aniqroq çiqadi.');
    await placementSavol(chat, 0);
  }

  const placementSavol = (chat, i) => api.yubor(chat, savolMatni('Daraja testi', i, placement.savollar.length, placement.savollar[i]), { tugmalar: savolTugmalari('p', i) });

  async function placementJavob(chat, f, xabar, i, tanlov) {
    const h = f.holat;
    if (h?.rejim !== 'plc' || h.i !== i) return;
    const savol = placement.savollar[i];
    const ball = h.ball + (tanlov === savol.t ? 1 : 0);
    await api.tahrirla(chat, xabar, `${savolMatni('Daraja testi', i, placement.savollar.length, savol)}\n\nJavob: ${HARFLAR[tanlov]}`);
    if (i + 1 < placement.savollar.length) {
      db.holatYoz(f.id, { rejim: 'plc', i: i + 1, ball });
      await placementSavol(chat, i + 1);
      return;
    }
    db.holatYoz(f.id, null);
    const n = placementNatijasi(ball, placement.natijalar);
    db.darajaYoz(f.id, n.daraja);
    const keyingi = ball >= 15
      ? 'Sizning darajangiz 1-bosqiçdan yuqori. 2–4-bosqiçlar tayyorlanmoqda. Hozirça 1-bosqiçni diagnostika bilan tez ötib çiqişingiz mumkin: har darsda «⚡ Bilaman» tugmasini bosing.'
      : ball >= 9
        ? '1-bosqiçdan boşlaysiz. Bilgan mavzularingizni «⚡ Bilaman» tugmasi bilan ötkazib yuboring.'
        : '1-darsdan boşlaymiz. Hammasi oddiydan boşlanadi 🙂';
    await api.yubor(chat, `<b>Natija: ${ball}/40</b>\nDaraja: <b>${esc(n.daraja)}</b>\n\n${keyingi}`, { tugmalar: [[{ text: '📚 Darsga ötiş', data: 'dars' }]] });
  }

  // ---------- Darslar ----------

  async function darsMenyusi(chat, f) {
    const n = f.joriy_dars;
    const d = dars(n);
    if (!d) {
      await api.yubor(chat, '🎉 1-bosqiçning barça darslarini tugatdingiz! Keyingi bosqiç tez orada qöşiladi.');
      return;
    }
    if (!darsOchiqmi(f, n, hozir())) {
      await api.yubor(chat, `${n}-dars pullik tarifda oçiladi. Bepul ${BEPUL_DARSLAR} ta darsni tugatdingiz 👏`, { tugmalar: [[{ text: '💳 Tarifni tanlaş', data: 'tarif' }]] });
      return;
    }
    if (!d.konspekt) {
      await api.yubor(chat, `${n}-dars (${esc(d.mavzu)}) tayyorlanmoqda. Tez orada qöşiladi!`);
      return;
    }
    await api.yubor(chat, [
      `<b>${n}-dars: ${esc(d.mavzu)}</b>`,
      `Grammatika: ${esc(d.grammatika)}`,
      '',
      'Bu mavzuni bilasizmi? 8 ta savol bilan tekşirib köring: 7–8 ta töğri bölsa, dars ötkaziladi.',
    ].join('\n'), {
      tugmalar: [
        [{ text: '📖 Darsni boşlaş', data: `bosh:${n}` }],
        [{ text: '⚡ Bilaman — tekşirib köray', data: `diag:${n}` }],
      ],
    });
  }

  function konspektMatni(d) {
    const k = d.konspekt;
    return [
      `<b>${d.n}-dars: ${esc(d.mavzu)}</b>`,
      '',
      `📌 <b>Qoida</b>\n${esc(k.qoida)}`,
      '',
      `✏️ <b>Misollar</b>\n${k.misollar.map((m) => `• ${esc(m)}`).join('\n')}`,
      '',
      `📒 <b>Yangi sözlar</b>\n${k.lugat.map(([en, uz]) => `<b>${esc(en)}</b> — ${esc(uz)}`).join('\n')}`,
      '',
      `🔎 YouTube'da qidiring: <i>${esc(d.kalit)}</i>`,
    ].join('\n');
  }

  async function darsBoshla(chat, f, n, faqatMashq = false) {
    const d = dars(n);
    if (!d?.konspekt || n !== f.joriy_dars || !darsOchiqmi(f, n, hozir())) {
      await darsMenyusi(chat, f);
      return;
    }
    if (!faqatMashq) await api.yubor(chat, konspektMatni(d));
    db.holatYoz(f.id, { rejim: 'dars', dars: n, i: 0, togri: 0, mandarin: 0 });
    await api.yubor(chat, faqatMashq ? 'Mavzuni qisman bilasiz — konspektsiz, töğridan-töğri testga ötamiz.' : 'Konspektni öqib bölgaç, testni boşlang 👇');
    await darsSavol(chat, d, 0);
  }

  const darsSavol = (chat, d, i) => api.yubor(chat, savolMatni(`${d.n}-dars testi`, i, d.testlar.length, d.testlar[i]), { tugmalar: savolTugmalari(`t:${d.n}`, i) });

  async function darsJavob(chat, f, xabar, n, i, tanlov) {
    const h = f.holat;
    if (h?.rejim !== 'dars' || h.dars !== n || h.i !== i) return;
    const d = dars(n);
    const savol = d.testlar[i];
    const togri = tanlov === savol.t;
    const qoshildi = db.javobYoz(f.id, `t:${n}:${i}`, togri, MANDARIN.darsTesti);
    await api.tahrirla(chat, xabar, `${savolMatni(`${n}-dars testi`, i, d.testlar.length, savol)}\n\n${javobIzohi(savol, tanlov)}${qoshildi ? ` +${qoshildi} 🍊` : ''}`);
    const yangi = { ...h, i: i + 1, togri: h.togri + (togri ? 1 : 0), mandarin: h.mandarin + qoshildi };
    if (yangi.i < d.testlar.length) {
      db.holatYoz(f.id, yangi);
      await darsSavol(chat, d, yangi.i);
      return;
    }
    db.holatYoz(f.id, null);
    db.darsniYoz(f.id, n, 'tugadi', yangi.togri);
    const mashqlar = d.mashqlar.map((m, k) => `${k + 1}. <b>${esc(m.tur)}:</b> ${esc(m.topshiriq)}\n   Javob: <tg-spoiler>${esc(m.javob)}</tg-spoiler>`).join('\n');
    await api.yubor(chat, [
      `<b>${n}-dars tugadi!</b> ${yangi.togri}/${d.testlar.length} töğri${yangi.mandarin ? `, +${yangi.mandarin} 🍊` : ''}`,
      '',
      `<b>Maşqlar</b> (javobni körish uçun ustiga bosing):\n${mashqlar}`,
    ].join('\n'), { tugmalar: [[{ text: '➡️ Keyingi dars', data: 'dars' }]] });
  }

  // ---------- Diagnostika ----------

  async function diagBoshla(chat, f, n) {
    const d = dars(n);
    if (!d?.diagnostika || n !== f.joriy_dars || !darsOchiqmi(f, n, hozir())) {
      await darsMenyusi(chat, f);
      return;
    }
    db.holatYoz(f.id, { rejim: 'diag', dars: n, i: 0, togri: 0 });
    await diagSavol(chat, d, 0);
  }

  const diagSavol = (chat, d, i) => api.yubor(chat, savolMatni(`${d.n}-dars diagnostikasi`, i, d.diagnostika.length, d.diagnostika[i]), { tugmalar: savolTugmalari(`d:${d.n}`, i) });

  async function diagJavob(chat, f, xabar, n, i, tanlov) {
    const h = f.holat;
    if (h?.rejim !== 'diag' || h.dars !== n || h.i !== i) return;
    const d = dars(n);
    const savol = d.diagnostika[i];
    await api.tahrirla(chat, xabar, `${savolMatni(`${n}-dars diagnostikasi`, i, d.diagnostika.length, savol)}\n\n${javobIzohi(savol, tanlov)}`);
    const togri = h.togri + (tanlov === savol.t ? 1 : 0);
    if (i + 1 < d.diagnostika.length) {
      db.holatYoz(f.id, { ...h, i: i + 1, togri });
      await diagSavol(chat, d, i + 1);
      return;
    }
    db.holatYoz(f.id, null);
    const qaror = diagnostikaQarori(togri, d.diagnostika.length);
    const jami = d.diagnostika.length;
    if (qaror === 'otkaz') {
      db.darsniYoz(f.id, n, 'otkazildi', togri);
      await api.yubor(chat, `<b>${togri}/${jami}</b> — zör! ${n}-dars ötkazildi ✅\nBu mavzu 2 haftadan keyin haftalik testda yana çiqadi.`, { tugmalar: [[{ text: '➡️ Keyingi dars', data: 'dars' }]] });
    } else if (qaror === 'mashq') {
      await api.yubor(chat, `<b>${togri}/${jami}</b> — yomon emas. Konspektsiz, faqat maşq qilamiz.`, { tugmalar: [[{ text: '✍️ Testga ötiş', data: `mashq:${n}` }]] });
    } else {
      await api.yubor(chat, `<b>${togri}/${jami}</b> — bu mavzuni töliq öqiymiz.`, { tugmalar: [[{ text: '📖 Darsni boşlaş', data: `bosh:${n}` }]] });
    }
  }

  // ---------- Mandarin ----------

  async function mandarinMenyusi(chat, f) {
    await api.yubor(chat, [
      `🍊 Sizda <b>${f.mandarin}</b> ta mandarin bor.`,
      '',
      `• Dars testida har töğri javob: +${MANDARIN.darsTesti} 🍊 (faqat birinçi uriniş)`,
      `• Haftalik test va mockda: +${MANDARIN.mock} 🍊`,
      `• Tölovda çegirma: 1 🍊 = ${MANDARIN.chegirmaNarxi} söm (tölovning köpi bilan 50% i)`,
      '',
      'Mandarin bepul tarifda ham yiğiladi, pullik obunada işlatiladi.',
    ].join('\n'));
  }

  // ---------- Ota-ona ----------

  async function otaMenyusi(chat, f) {
    if (f.rol === 'ota') {
      const bolalar = db.farzandlar(f.id);
      const royxat = bolalar.length
        ? bolalar.map((b) => `• ${esc(b.ism ?? 'Farzand')}: ${b.joriy_dars - 1} ta dars, ${b.mandarin} 🍊, rozilik: ${b.rozilik ? 'bor ✅' : 'yöq'}`).join('\n')
        : 'Hali farzand ulanmagan.';
      await api.yubor(chat, `<b>Farzandlaringiz</b>\n${royxat}\n\nYana farzand ulaş uçun uning kodini yuboring.`);
      db.holatYoz(f.id, { rejim: 'kod' });
      return;
    }
    await api.yubor(chat, [
      `Sizning kodingiz: <code>${f.kod}</code>`,
      '',
      'Ota-onangiz şu botni oçib, «👨‍👩‍👧 Men ota-onaman» tugmasini bossin va kodni yuborsin.',
      'Ota-ona haftalik natijalaringizni köradi. Speaking (voice) va pullik obuna uçun ota-ona roziligi kerak.',
      '',
      `Rozilik: ${f.rozilik ? 'bor ✅' : 'hali yöq'}`,
    ].join('\n'), { tugmalar: f.ota_id ? undefined : [[{ text: '👨‍👩‍👧 Men ota-onaman (kod kiritiş)', data: 'ota' }]] });
  }

  async function otaBoshla(chat, f) {
    if (f.joriy_dars > 1 || f.daraja) {
      await api.yubor(chat, 'Bu akkaunt öquvçi sifatida işlatilgan. Ota-ona öz Telegram akkauntidan kirsin.');
      return;
    }
    db.rolYoz(f.id, 'ota');
    db.holatYoz(f.id, { rejim: 'kod' });
    await api.yubor(chat, 'Assalomu alaykum! Farzandingizning kodini yuboring (6 ta belgi). Kod farzandingiz botida «👨‍👩‍👧 Ota-ona» bölimida turadi.', { menyu: [['👨‍👩‍👧 Ota-ona']] });
  }

  async function kodQabul(chat, f, matn) {
    const kod = matn.trim().toUpperCase();
    const bola = db.kodBilanOl(kod);
    if (!bola || bola.id === f.id) {
      await api.yubor(chat, 'Bunday kod topilmadi. Farzandingizdan kodni qayta sörab yuboring.');
      return;
    }
    if (bola.ota_id && bola.ota_id !== f.id) {
      await api.yubor(chat, 'Bu öquvçiga boşqa ota-ona akkaunti ulangan.');
      return;
    }
    db.otaniUla(bola.id, f.id);
    db.holatYoz(f.id, null);
    await api.yubor(chat, [
      `✅ ${esc(bola.ism ?? 'Farzandingiz')} ulandi.`,
      '',
      '<b>Rozilik</b>',
      'Farzandim kursdan foydalanişi, ovozli (voice) topşiriqlar yuborişi va pullik obunaga yozilişiga roziman. Ovozli yozuvlar faqat tekşiriş uçun işlatiladi va uçinçi tomonga berilmaydi. Rozilikni istalgan payt qaytarib oliş mumkin.',
    ].join('\n'), { tugmalar: [[{ text: '✅ Roziman', data: `roz:${bola.id}` }]] });
    await api.yubor(bola.id, '👨‍👩‍👧 Ota-onangiz akkauntingizga ulandi.').catch(() => {});
  }

  async function rozilik(chat, f, bolaId) {
    if (!db.roziliknYoz(bolaId, f.id)) return;
    await api.yubor(chat, '✅ Rozilik qabul qilindi. Rahmat!');
    await api.yubor(bolaId, '✅ Ota-onangiz rozilik berdi. Endi speaking topşiriqlari va pullik tariflar oçiq.').catch(() => {});
  }

  // ---------- Tarif va to'lov ----------

  async function tarifMenyusi(chat, f) {
    const faol = obunaFaolmi(f, hozir())
      ? `Sizning tarifingiz: <b>${TARIFLAR[f.tarif]?.nomi ?? f.tarif}</b>, ${f.obuna_tugash.slice(0, 10)} gaça.\n\n`
      : '';
    const matn = Object.values(TARIFLAR).map((t) => `<b>${t.nomi}</b> — ${somda(t.narx)}/oy\n${esc(t.izoh)}`).join('\n\n');
    await api.yubor(chat, `${faol}${matn}\n\n3 oylik paketda 15%, 6 oylikda 25% çegirma.`, {
      tugmalar: Object.entries(TARIFLAR).map(([k, t]) => [{ text: t.nomi, data: `tf:${k}` }]),
    });
  }

  async function muddatTanlov(chat, f, tarif) {
    if (!TARIFLAR[tarif]) return;
    if (!f.rozilik) {
      await api.yubor(chat, `Pullik obuna uçun ota-ona roziligi kerak.\nOta-onangiz botni oçib, «Men ota-onaman» tugmasini bossin va kodingizni yuborsin: <code>${f.kod}</code>`);
      return;
    }
    await api.yubor(chat, `<b>${TARIFLAR[tarif].nomi}</b>: muddatni tanlang`, {
      tugmalar: Object.entries(MUDDATLAR).map(([kun, m]) => [{ text: `${m.oy} oy — ${somda(tarifNarxi(tarif, Number(kun)))}`, data: `mk:${tarif}:${kun}` }]),
    });
  }

  async function tolovKorsat(chat, f, tarif, kun, mandarinBilan) {
    if (!TARIFLAR[tarif] || !MUDDATLAR[kun] || !f.rozilik) return;
    const narx = tarifNarxi(tarif, kun);
    const ch = mandarinBilan ? mandarinChegirmasi(narx, f.mandarin) : { sarf: 0, summa: 0 };
    db.holatYoz(f.id, { rejim: 'chek', tarif, kun, narx: narx - ch.summa, mandarin: ch.sarf });
    const tugmalar = !mandarinBilan && f.mandarin > 0
      ? [[{ text: `🍊 Mandarin bilan çegirma (${f.mandarin} ta bor)`, data: `mm:${tarif}:${kun}` }]]
      : undefined;
    await api.yubor(chat, [
      `<b>${TARIFLAR[tarif].nomi}, ${MUDDATLAR[kun].oy} oy</b>`,
      ch.sarf ? `Narx: <s>${somda(narx)}</s> → <b>${somda(narx - ch.summa)}</b> (${ch.sarf} 🍊 işlatiladi)` : `Narx: <b>${somda(narx)}</b>`,
      '',
      karta ? `Karta: <code>${esc(karta)}</code>` : 'Karta raqamini admin yuboradi.',
      'Tölovdan keyin <b>çek rasmini</b> şu yerga yuboring. Admin tekşirib, obunani oçadi.',
    ].join('\n'), { tugmalar });
  }

  async function chekQabul(chat, f, faylId) {
    const h = f.holat;
    const tolovId = db.tolovQosh(f.id, { tarif: h.tarif, kun: h.kun, narx: h.narx, mandarin: h.mandarin, fayl: faylId });
    db.holatYoz(f.id, null);
    await api.yubor(chat, '✅ Çek qabul qilindi. Admin tekşirgaç, obuna oçiladi va sizga xabar keladi.');
    if (!admin) {
      console.warn(`KURS_ADMIN_ID yöq: ${tolovId}-tölov tasdiqlanmay qoldi.`);
      return;
    }
    await api.rasmYubor(admin, faylId, [
      `<b>Yangi tölov #${tolovId}</b>`,
      `${esc(f.ism ?? '')} (ID ${f.id})`,
      `${TARIFLAR[h.tarif].nomi}, ${MUDDATLAR[h.kun].oy} oy — ${somda(h.narx)}${h.mandarin ? `, ${h.mandarin} 🍊` : ''}`,
    ].join('\n'), {
      tugmalar: [[{ text: '✅ Tasdiqlaş', data: `adm:ok:${tolovId}` }, { text: '❌ Rad etiş', data: `adm:rad:${tolovId}` }]],
    });
  }

  async function adminQarori(chat, xabar, amal, tolovId) {
    if (String(chat) !== String(admin)) return;
    if (amal === 'ok') {
      const kutilgan = db.tolovOl(tolovId);
      if (!kutilgan) return;
      const t = db.tolovniTasdiqla(tolovId, (eski) => yangiTugash(eski, kutilgan.kun, hozir()));
      if (!t) return;
      const f = db.ol(t.foydalanuvchi);
      await api.yubor(chat, `#${tolovId} tasdiqlandi ✅`);
      await api.yubor(f.id, `🎉 Tölov tasdiqlandi! <b>${TARIFLAR[t.tarif].nomi}</b> tarifi ${f.obuna_tugash.slice(0, 10)} gaça oçiq.`, { tugmalar: [[{ text: '📚 Darsga ötiş', data: 'dars' }]] }).catch(() => {});
    } else {
      const t = db.tolovniRadEt(tolovId);
      if (!t) return;
      await api.yubor(chat, `#${tolovId} rad etildi ❌`);
      await api.yubor(t.foydalanuvchi, '❌ Çek tasdiqlanmadi. Savol bölsa, adminga yozing.').catch(() => {});
    }
  }

  // ---------- Kirish nuqtalari ----------

  async function xabar(m) {
    const chat = m.chat.id;
    if (m.chat.type !== 'private') return;
    const f = foydalanuvchi(m.from);
    const matn = m.text ?? '';

    if (m.photo?.length) {
      if (f.holat?.rejim === 'chek') return chekQabul(chat, f, m.photo.at(-1).file_id);
      return api.yubor(chat, 'Rasm qabul qilinmadi. Tölov çekini yuboriş uçun avval «💳 Tarif» bölimida tarifni tanlang.');
    }
    if (m.voice) {
      if (!f.rozilik) return api.yubor(chat, `Ovozli topşiriqlar uçun ota-ona roziligi kerak. Kodingiz: <code>${f.kod}</code> («👨‍👩‍👧 Ota-ona» bölimiga qarang).`);
      return api.yubor(chat, '🎙 Speaking tekşiruvi tez orada qöşiladi (Pro va Premium tariflarda).');
    }

    if (matn.startsWith('/start')) return salom(chat, f);
    if (matn === '/ota') return otaBoshla(chat, f);
    if (matn === '📚 Dars' || matn === '/dars') return darsMenyusi(chat, f);
    if (matn === '🧪 Daraja testi') return placementBoshla(chat, f);
    if (matn === '🍊 Mandarin') return mandarinMenyusi(chat, f);
    if (matn === '💳 Tarif') return tarifMenyusi(chat, f);
    if (matn === '👨‍👩‍👧 Ota-ona') return otaMenyusi(chat, f);
    if (f.holat?.rejim === 'kod') return kodQabul(chat, f, matn);
    return api.yubor(chat, 'Quyidagi menyudan tanlang 👇', { menyu: f.rol === 'ota' ? [['👨‍👩‍👧 Ota-ona']] : MENYU });
  }

  async function tugma(c) {
    const chat = c.message?.chat.id;
    await api.tugmaJavobi(c.id).catch(() => {});
    if (!chat) return;
    const f = foydalanuvchi(c.from);
    const xabarId = c.message.message_id;
    const [tur, ...q] = String(c.data).split(':');
    const son = q.map(Number);

    switch (tur) {
      case 'plc': return placementBoshla(chat, f);
      case 'p': return placementJavob(chat, f, xabarId, son[0], son[1]);
      case 'dars': return darsMenyusi(chat, f);
      case 'bosh': return darsBoshla(chat, f, son[0]);
      case 'mashq': return darsBoshla(chat, f, son[0], true);
      case 't': return darsJavob(chat, f, xabarId, son[0], son[1], son[2]);
      case 'diag': return diagBoshla(chat, f, son[0]);
      case 'd': return diagJavob(chat, f, xabarId, son[0], son[1], son[2]);
      case 'ota': return otaBoshla(chat, f);
      case 'roz': return rozilik(chat, f, son[0]);
      case 'tarif': return tarifMenyusi(chat, f);
      case 'tf': return muddatTanlov(chat, f, q[0]);
      case 'mk': return tolovKorsat(chat, f, q[0], son[1], false);
      case 'mm': return tolovKorsat(chat, f, q[0], son[1], true);
      case 'adm': return adminQarori(chat, xabarId, q[0], son[1]);
      default: return undefined;
    }
  }

  return { xabar, tugma };
}
