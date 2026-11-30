// Kurs boti uchun Telegram API: xabar qabul qilish (getUpdates) va inline tugmalar.
const API = 'https://api.telegram.org';

export class TelegramXatosi extends Error {
  constructor(kod, tavsif, kutishSoniyasi) {
    super(`Telegram xatosi ${kod}: ${tavsif}`);
    this.kod = kod;
    this.kutishSoniyasi = kutishSoniyasi;
  }
}

const kutish = (ms) => new Promise((tugadi) => setTimeout(tugadi, ms));

// [[{ text, data }]] → Telegram inline_keyboard
const inline = (tugmalar) => tugmalar && { inline_keyboard: tugmalar.map((qator) => qator.map((t) => ({ text: t.text, callback_data: t.data }))) };
const pastki = (menyu) => menyu && { keyboard: menyu.map((qator) => qator.map((text) => ({ text }))), resize_keyboard: true, is_persistent: true };

export function kursTelegrami(token) {
  async function sorov(metod, malumot, soniya = 20) {
    for (let urinish = 0; ; urinish++) {
      try {
        const javob = await fetch(`${API}/bot${token}/${metod}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(malumot),
          signal: AbortSignal.timeout(soniya * 1000),
        });
        const natija = await javob.json();
        if (!natija.ok) throw new TelegramXatosi(natija.error_code, natija.description, natija.parameters?.retry_after);
        return natija.result;
      } catch (xato) {
        if (xato instanceof TelegramXatosi && xato.kutishSoniyasi && urinish < 3) {
          await kutish(xato.kutishSoniyasi * 1000 + 500);
          continue;
        }
        throw xato;
      }
    }
  }

  return {
    botniOl: () => sorov('getMe', {}),
    // Uzoq so'rov (long polling): yangi xabar kelguncha 25 soniyagacha kutadi.
    yangilanishlar: (offset) => sorov('getUpdates', { offset, timeout: 25, allowed_updates: ['message', 'callback_query'] }, 35),
    yubor: (chatId, matn, { tugmalar, menyu } = {}) => sorov('sendMessage', {
      chat_id: chatId,
      text: matn,
      parse_mode: 'HTML',
      link_preview_options: { is_disabled: true },
      reply_markup: inline(tugmalar) ?? pastki(menyu),
    }),
    tahrirla: (chatId, xabarId, matn, { tugmalar } = {}) => sorov('editMessageText', {
      chat_id: chatId,
      message_id: xabarId,
      text: matn,
      parse_mode: 'HTML',
      reply_markup: inline(tugmalar),
    }).catch((xato) => {
      // Xabar o'zgarmagan bo'lsa (tugma ikki marta bosilgan) — xato emas.
      if (!(xato instanceof TelegramXatosi && /not modified/.test(xato.message))) throw xato;
    }),
    tugmaJavobi: (id, matn) => sorov('answerCallbackQuery', { callback_query_id: id, text: matn }),
    rasmYubor: (chatId, faylId, izoh, { tugmalar } = {}) => sorov('sendPhoto', {
      chat_id: chatId,
      photo: faylId,
      caption: izoh,
      parse_mode: 'HTML',
      reply_markup: inline(tugmalar),
    }),
  };
}
