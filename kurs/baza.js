import { DatabaseSync } from 'node:sqlite';

// Kurs bazasi (kanal botining bazasidan alohida).
// `foydalanuvchilar`: o'quvchi yoki ota-ona. `holat` — suhbat qayerda turgani (JSON).
// `darslar_holati`: o'quvchi qaysi darsni qanday tugatgani.
// `javoblar`: har bir savolga birinchi javob (mandarin faqat birinchi urinishga beriladi).
// `tolovlar`: chek orqali to'lovlar va admin qarori.
export function kursBazasi(yol) {
  const db = new DatabaseSync(yol);
  db.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS foydalanuvchilar (
      id           INTEGER PRIMARY KEY,
      ism          TEXT,
      rol          TEXT    NOT NULL DEFAULT 'oquvchi',
      kod          TEXT    UNIQUE,
      joriy_dars   INTEGER NOT NULL DEFAULT 1,
      daraja       TEXT,
      mandarin     INTEGER NOT NULL DEFAULT 0,
      tarif        TEXT    NOT NULL DEFAULT 'bepul',
      obuna_tugash TEXT,
      rozilik      INTEGER NOT NULL DEFAULT 0,
      ota_id       INTEGER,
      holat        TEXT,
      yaratilgan   TEXT    NOT NULL
    );
    CREATE TABLE IF NOT EXISTS darslar_holati (
      foydalanuvchi INTEGER NOT NULL,
      dars          INTEGER NOT NULL,
      natija        TEXT    NOT NULL,
      ball          INTEGER,
      sana          TEXT    NOT NULL,
      PRIMARY KEY (foydalanuvchi, dars)
    );
    CREATE TABLE IF NOT EXISTS javoblar (
      foydalanuvchi INTEGER NOT NULL,
      kalit         TEXT    NOT NULL,
      togri         INTEGER NOT NULL,
      PRIMARY KEY (foydalanuvchi, kalit)
    );
    CREATE TABLE IF NOT EXISTS tolovlar (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      foydalanuvchi INTEGER NOT NULL,
      tarif         TEXT    NOT NULL,
      kun           INTEGER NOT NULL,
      narx          INTEGER NOT NULL,
      mandarin      INTEGER NOT NULL DEFAULT 0,
      fayl          TEXT    NOT NULL,
      holat         TEXT    NOT NULL DEFAULT 'kutilmoqda',
      sana          TEXT    NOT NULL
    );
  `);

  const q = {
    ol: db.prepare('SELECT * FROM foydalanuvchilar WHERE id = ?'),
    kodBilan: db.prepare("SELECT * FROM foydalanuvchilar WHERE kod = ? AND rol = 'oquvchi'"),
    qosh: db.prepare('INSERT INTO foydalanuvchilar (id, ism, rol, kod, yaratilgan) VALUES (?, ?, ?, ?, ?)'),
    kodBormi: db.prepare('SELECT 1 FROM foydalanuvchilar WHERE kod = ?'),
    holat: db.prepare('UPDATE foydalanuvchilar SET holat = ? WHERE id = ?'),
    javob: db.prepare('INSERT OR IGNORE INTO javoblar (foydalanuvchi, kalit, togri) VALUES (?, ?, ?)'),
    mandarinQosh: db.prepare('UPDATE foydalanuvchilar SET mandarin = mandarin + ? WHERE id = ?'),
    darsYoz: db.prepare(`
      INSERT INTO darslar_holati (foydalanuvchi, dars, natija, ball, sana) VALUES (?, ?, ?, ?, ?)
      ON CONFLICT (foydalanuvchi, dars) DO UPDATE SET natija = excluded.natija, ball = excluded.ball, sana = excluded.sana
    `),
    keyingiDars: db.prepare('UPDATE foydalanuvchilar SET joriy_dars = MAX(joriy_dars, ?) WHERE id = ?'),
    daraja: db.prepare('UPDATE foydalanuvchilar SET daraja = ? WHERE id = ?'),
    rol: db.prepare('UPDATE foydalanuvchilar SET rol = ? WHERE id = ?'),
    otaUla: db.prepare('UPDATE foydalanuvchilar SET ota_id = ? WHERE id = ?'),
    rozilik: db.prepare('UPDATE foydalanuvchilar SET rozilik = 1 WHERE id = ? AND ota_id = ?'),
    farzandlar: db.prepare('SELECT * FROM foydalanuvchilar WHERE ota_id = ?'),
    tolovQosh: db.prepare(`INSERT INTO tolovlar (foydalanuvchi, tarif, kun, narx, mandarin, fayl, sana)
                           VALUES (?, ?, ?, ?, ?, ?, ?)`),
    tolovOl: db.prepare('SELECT * FROM tolovlar WHERE id = ?'),
    tolovHolat: db.prepare("UPDATE tolovlar SET holat = ? WHERE id = ? AND holat = 'kutilmoqda'"),
    obuna: db.prepare('UPDATE foydalanuvchilar SET tarif = ?, obuna_tugash = ?, mandarin = mandarin - ? WHERE id = ?'),
    darslar: db.prepare('SELECT dars, natija, ball FROM darslar_holati WHERE foydalanuvchi = ? ORDER BY dars'),
  };

  const oqi = (qator) => qator && { ...qator, holat: qator.holat ? JSON.parse(qator.holat) : null };

  function tranzaksiya(fn) {
    db.exec('BEGIN');
    try {
      const natija = fn();
      db.exec('COMMIT');
      return natija;
    } catch (xato) {
      db.exec('ROLLBACK');
      throw xato;
    }
  }

  return {
    ol: (id) => oqi(q.ol.get(id)),
    kodBilanOl: (kod) => oqi(q.kodBilan.get(kod)),
    // Yangi foydalanuvchi. Kod takrorlanmasligi tekshiriladi.
    qosh(id, ism, rol, kodYarat) {
      let kod;
      do kod = kodYarat(); while (q.kodBormi.get(kod));
      q.qosh.run(id, ism ?? null, rol, kod, new Date().toISOString());
      return oqi(q.ol.get(id));
    },
    holatYoz: (id, holat) => q.holat.run(holat ? JSON.stringify(holat) : null, id),
    // Birinchi javobni yozadi. Birinchi bo'lsa va to'g'ri bo'lsa, mandarin qo'shadi. Qo'shilgan mandarinni qaytaradi.
    javobYoz(id, kalit, togri, mandarin) {
      return tranzaksiya(() => {
        const yangi = q.javob.run(id, kalit, togri ? 1 : 0).changes > 0;
        if (yangi && togri && mandarin > 0) {
          q.mandarinQosh.run(mandarin, id);
          return mandarin;
        }
        return 0;
      });
    },
    darsniYoz(id, dars, natija, ball) {
      tranzaksiya(() => {
        q.darsYoz.run(id, dars, natija, ball ?? null, new Date().toISOString());
        q.keyingiDars.run(dars + 1, id);
      });
    },
    darajaYoz: (id, daraja) => q.daraja.run(daraja, id),
    rolYoz: (id, rol) => q.rol.run(rol, id),
    otaniUla: (oquvchiId, otaId) => q.otaUla.run(otaId, oquvchiId),
    roziliknYoz: (oquvchiId, otaId) => q.rozilik.run(oquvchiId, otaId).changes > 0,
    farzandlar: (otaId) => q.farzandlar.all(otaId).map(oqi),
    darslar: (id) => q.darslar.all(id),
    tolovQosh: (id, t) => Number(q.tolovQosh.run(id, t.tarif, t.kun, t.narx, t.mandarin, t.fayl, new Date().toISOString()).lastInsertRowid),
    tolovOl: (tolovId) => q.tolovOl.get(tolovId),
    // Admin qarori: faqat kutilayotgan to'lov o'zgaradi (ikki marta bosilsa ikkinchisi hech narsa qilmaydi).
    tolovniTasdiqla(tolovId, tugash) {
      return tranzaksiya(() => {
        if (q.tolovHolat.run('tasdiqlandi', tolovId).changes === 0) return null;
        const t = q.tolovOl.get(tolovId);
        const f = q.ol.get(t.foydalanuvchi);
        const sarf = Math.min(t.mandarin, f.mandarin);
        q.obuna.run(t.tarif, tugash(f.obuna_tugash), sarf, t.foydalanuvchi);
        return t;
      });
    },
    tolovniRadEt: (tolovId) => (q.tolovHolat.run('rad', tolovId).changes > 0 ? q.tolovOl.get(tolovId) : null),
    yop: () => db.close(),
  };
}
