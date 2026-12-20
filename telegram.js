const API = 'https://api.telegram.org';
const QAYTA_URINISHLAR = 3;
// Tarmoq uzilsa (GitHub serveridan Telegram'ga ulanib bo'lmasa), shuncha soniyadan keyin qayta uriniladi.
export const TARMOQ_KUTISHI = [5, 20, 60];

export class TelegramXatosi extends Error {
  constructor(kod, tavsif, kutishSoniyasi) {
    super(`Telegram xatosi ${kod}: ${tavsif}`);
    this.kod = kod;
    this.kutishSoniyasi = kutishSoniyasi;
  }
}

const kutish = (ms) => new Promise((tugadi) => setTimeout(tugadi, ms));

// "fetch failed" faqat xabarni chiqaradi; asl sabab (masalan, ECONNRESET) cause ichida bo'ladi.
export function xatoMatni(xato) {
  const sabab = xato?.cause;
  if (!sabab) return xato?.message ?? String(xato);
  const kod = sabab.code ?? sabab.name;
  return `${xato.message} (${[kod, sabab.message].filter(Boolean).join(': ')})`;
}

// Ulanishning o'zi bo'lmagan xatolar: fetch "fetch failed" (TypeError) beradi.
// Vaqt tugashi (timeout) bu yerga kirmaydi: so'rov Telegram'ga yetib borgan bo'lishi mumkin,
// qayta yuborilsa kanalda xabar ikki marta chiqadi.
function tarmoqXatosimi(xato) {
  return xato instanceof TypeError && xato.message === 'fetch failed';
}

// sozlama.kutish va sozlama.fetch faqat testlar uchun.
export function telegramMijozi(token, { kutish: kut = kutish, fetch: soraydi = fetch, log = console.error } = {}) {
  // malumot oddiy obyekt (JSON) yoki FormData (fayl yuborish uchun) bo'lishi mumkin.
  async function sorov(metod, malumot) {
    const forma = malumot instanceof FormData;
    for (let urinish = 0, tarmoqUrinish = 0; ; urinish++) {
      try {
        const javob = await soraydi(`${API}/bot${token}/${metod}`, {
          method: 'POST',
          headers: forma ? undefined : { 'Content-Type': 'application/json' },
          body: forma ? malumot : JSON.stringify(malumot),
          signal: AbortSignal.timeout(forma ? 60_000 : 20_000),
        });
        if (javob.status >= 500) {
          // 502/503/504: Telegram serveri vaqtincha javob bermadi, xabar qabul qilinmagan.
          throw new TelegramXatosi(javob.status, 'Telegram serveri vaqtincha ishlamayapti', undefined);
        }
        const natija = await javob.json();
        if (!natija.ok) {
          throw new TelegramXatosi(natija.error_code, natija.description, natija.parameters?.retry_after);
        }
        return natija.result;
      } catch (xato) {
        // 429 (juda ko'p so'rov) bo'lsa, Telegram aytgan vaqtcha kutib, qayta uriniladi.
        if (xato instanceof TelegramXatosi && xato.kutishSoniyasi && urinish < QAYTA_URINISHLAR) {
          await kut(xato.kutishSoniyasi * 1000 + 500);
          continue;
        }
        const vaqtinchalik = tarmoqXatosimi(xato) || (xato instanceof TelegramXatosi && xato.kod >= 500);
        if (vaqtinchalik && tarmoqUrinish < TARMOQ_KUTISHI.length) {
          const soniya = TARMOQ_KUTISHI[tarmoqUrinish++];
          log(`${metod}: ${xatoMatni(xato)}. ${soniya} soniyadan keyin qayta urinaman.`);
          await kut(soniya * 1000);
          continue;
        }
        throw xato;
      }
    }
  }

  return {
    botniOl: () => sorov('getMe', {}),
    chatniOl: (chatId) => sorov('getChat', { chat_id: chatId }),
    // korinish: true bo'lsa, havolaning oldindan ko'rinishi (preview) chiqadi.
    xabarYubor: (chatId, matn, { korinish = false } = {}) =>
      sorov('sendMessage', { chat_id: chatId, text: matn, link_preview_options: { is_disabled: !korinish } }),
    // rasm: Uint8Array (JPEG), izoh: HTML matn.
    rasmYubor(chatId, rasm, izoh) {
      const forma = new FormData();
      forma.append('chat_id', String(chatId));
      forma.append('caption', izoh);
      forma.append('parse_mode', 'HTML');
      forma.append('photo', new Blob([rasm], { type: 'image/jpeg' }), 'rasm.jpg');
      return sorov('sendPhoto', forma);
    },
    // Kanalda testlar faqat anonim bo'ladi.
    testYubor: (chatId, savol) =>
      sorov('sendPoll', {
        chat_id: chatId,
        question: savol.savol,
        options: savol.variantlar.map((text) => ({ text })),
        type: 'quiz',
        correct_option_id: savol.togriIndeks,
        explanation: savol.izoh,
        is_anonymous: true,
      }),
  };
}
