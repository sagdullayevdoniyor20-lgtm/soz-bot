# So'z bot: loyiha qoidalari

Telegram bot ingliz tilini o'rganuvchilar uchun kanalga har kuni 2 marta (08:00 va 20:00, Toshkent) dars yuboradi: 10 ta yangi so'z (birikmasi bilan) va shu so'zlar bo'yicha 10 ta test (quiz, 4 variant).

Bundan tashqari har kuni 10:00 da AQSh yoki Buyuk Britaniyadagi bir joy haqida rasm yuboradi: inglizcha va o'zbekcha qisqa matn bilan.

Yana `reja.json` (30 kunlik kontent reja: YouTube, Instagram, Telegram) bo'yicha kanalga 14:00 da «kun xatosi» va YouTube havolalarini, ADMIN_ID ga 09:00 da kunlik eslatma yuboradi.

## Texnik cheklovlar

- Faqat Node.js (22.13 yoki yangiroq) va uning ichki modullari. **Kutubxona o'rnatilmaydi:** `package.json` da `dependencies` bo'lmaydi.
- Baza: `node:sqlite`, `soz.db` fayli, `darslar` va `sozlar_tarixi` jadvallari.
- Telegram API bilan ichki `fetch` orqali ishlanadi. Bot faqat yuboradi, xabar qabul qilmaydi (`admin-id.js` bundan mustasno).
- Kod ES modul (`import`) ko'rinishida yoziladi. Nomlar va foydalanuvchiga chiqadigan matnlar o'zbekcha (lotin).

## Fayllar

| Fayl | Vazifasi |
|---|---|
| `bot.js` | Kompyuterda doimiy ishlash: har 30 soniyada jadvalni tekshiradi (`npm start`, baza `soz.db`) |
| `bir-marta.js` | GitHub Actions: vaqti kelgan darsni yuboradi va chiqadi (baza `holat/darslar.db`) |
| `.github/workflows/dars.yml` | Actions jadvali: har bir darsga 3 ta urinish, oxirida holatni commit qiladi |
| `telegram.js` | Telegram API so'rovlari (`sendMessage`, `sendPoll`), 429 da qayta urinish |
| `baza.js` | Barcha SQL shu yerda |
| `jadval.js` | Toshkent vaqti va qaysi dars yuborilishi kerakligi |
| `sozlar.js` | `sozlar/*.json` ni yuklash |
| `savollar.js` | Dars so'zlari, so'zlar xabari va testlarni tuzish; tarmoqqa chiqmaydi |
| `yuborish.js` | Bitta darsni ketma-ket yuborish va qayerga yetganini saqlash |
| `xabarnoma.js` | So'zlar tugab qolayotgani haqida adminga xabar matni; tarmoqqa chiqmaydi |
| `admin-id.js` | `npm run admin-id`: botga /start bosgan odamlarning Telegram ID sini chiqaradi |
| `sinov.js` | `npm run sinov`: bitta darsni hozir ADMIN_ID ga (`-- kanal` bilan kanalga) yuboradi; vaqtinchalik bazada |
| `rasm.js` | 10:00 dagi rasm: `node rasm.js` (jadval), `sinov` (ADMIN_ID ga), `kanal`, `tekshir` (Telegram'siz, 30 ta joyning rasmini tekshiradi). Navbat va aylana `holat/rasm.json` da |
| `joylar.json` | AQSh/UK joylari navbat bilan: nomi, `matnlar` (3 ta `{en, uz}`: har 30 kunlik aylanishda keyingisi), `maqola` (inglizcha Wikipedia sarlavhasi), `kalit` (maqoladagi qaysi fayllar mos: regex) |
| `joylar.js` | Joylar navbati, rasm tagidagi matn, yaroqli rasmlarni ajratish; tarmoqqa chiqmaydi |
| `commons.js` | Wikipedia maqolasi orqali Wikimedia Commons'dan rasm topish va yuklab olish |
| `.github/workflows/rasm.yml` | Rasm jadvali: 10:07, 10:37, 11:17 (Toshkent), oxirida navbatni commit qiladi |
| `app/` | Telegram mini ilova (GitHub Pages): so'z kartochkalari va testlar. So'zlarni `../sozlar/*.json` dan oladi; natijalar Telegram CloudStorage'da. Tarmoqdagi bot kodiga tegmaydi |
| `namuna.js` | Darsni tarmoqsiz ekranga chiqarish: `npm run namuna -- 5` |
| `brend/` | Logotip: `logo.svg` (asl vektor, "e" harfi shriftsiz chizilgan) va `logo.png` (1080×1080). `app/logo.png` shu logoning nusxasi |
| `reja.json` | 30 kunlik kontent reja: har kun uchun `youtube` (vaqt, nomi, holat, ixtiyoriy `havola`), `instagram` (Reels/story), `xato` (kun xatosi: `notogri`, `togri`, `izoh`). Matnlar yangi alifboda (ş, ç, ğ, ö) |
| `reja.js` | Reja bo'yicha kanal postlari, admin eslatmasi va REJA.md matnini tuzish; tarmoqqa chiqmaydi |
| `reja-yubor.js` | `node reja-yubor.js` (jadval), `sinov [sana]` (hozir ADMIN_ID ga), `korish [sana]` (Telegram'siz ekranga). Yuborilganlar `holat/reja.json` da |
| `reja-md.js` | `REJA.md` ni `reja.json` dan qayta yaratadi. `reja.json` o'zgarsa, shuni ishga tushiring (`npm test` tekshiradi) |
| `.github/workflows/reja.yml` | Reja jadvali: 09:00, 10:05, 12:05, 14:00, 19:05 atrofida (Toshkent), oxirida holatni commit qiladi |
| `video/chat-video.html` | Shorts/Reels uchun «Inglizlar buni eshitsa kuladi» rubrikasi: Telegram uslubidagi chat-video shabloni (brauzerda ochiladi, 9:16). Botga tegmaydi |

## So'zlar bazasi

- `sozlar/a2.json`, `b1.json`, `b2.json`. Har bir qator: `[so'z, turkum, tarjima, birikma, birikma tarjimasi, gap, gap tarjimasi]`.
- Turkum: `n`, `v`, `adj`, `adv`. Gapda so'z shakli kvadrat qavsda bo'ladi: `She [lost] her keys.`
- Qavsdan oldin `a`/`an` turmasin (javobni oshkor qiladi). Tarjimalar 100 belgidan oshmasin (Telegram variant chegarasi).
- Darslar A2 → B1 → B2 tartibida, har bir daraja ichida turkumlar aralash keladi.
- Har bir darsga hali yuborilmagan so'zlar (bazadagi tartibda) olinadi; yuborilgan so'zlar `sozlar_tarixi` da saqlanadi. Yangi so'zlar tugasa, eng uzoq vaqt oldin yuborilgan so'zlar takrorlanadi.
- So'zlar har bir dars oldidan qayta o'qiladi: faylga qo'shilgan so'z botni qayta ishga tushirmasdan keyingi darsga tushadi.
- Yangi so'z qo'shilsa, `npm test` bazani to'liq tekshiradi.

## Xulq-atvor qoidalari

- Dars: avval 10 ta so'z ro'yxati (oddiy matn, `parse_mode` siz), keyin 10 ta test. Test turlari navbat bilan: bo'sh joyni to'ldirish, birikma tarjimasi, gap tarjimasi.
- Kanalda testlar anonim (`is_anonymous: true`).
- Xabarlar orasida 4 soniya pauza (Telegram: bitta chatga daqiqasiga ~20 xabar).
- `ADMIN_ID` (ixtiyoriy) ga xabar: yangi so'zlar 60 tadan (3 kun) kamayganda bir marta, tugaganda bir marta, takrorlash davrida har kuni ertalabki darsdan keyin. Adminga yuborib bo'lmasa, faqat logga yoziladi, dars to'xtamaydi.
- Bot o'chiq bo'lib qolsa, dars 2 soat ichida kechikib yuboriladi, keyin o'tkazib yuboriladi. Bitta dars ikki marta yuborilmaydi; uzilib qolsa, qolgan joyidan davom etadi.

## Rasm (10:00)

- Rasm maqolaning bosh rasmi (yarim ehtimol) yoki maqoladagi fayl nomida `kalit` bor boshqa foto. Faqat JPEG, eni ≥1400 px, gorizontal, 1950-yildan keyingi (eski kartinalar olinmaydi).
- Rasm tagida muallif va litsenziya ko'rsatiladi (Commons litsenziyalari shuni talab qiladi). Matn `parse_mode: HTML`.
- Wikimedia so'rovlarda `User-Agent` talab qiladi va tez-tez so'ralsa vaqtincha bloklaydi; `tekshir` so'rovlar orasida pauza qiladi.
- Yangi joy qo'shilsa, AQSh va UK navbat bilan kelsin, keyin `npm test` va `node rasm.js tekshir`.

## Kontent reja

- YouTube videosi chiqqach (yoki Studio'da rejalashtirilgach) uning havolasini `reja.json` dagi o'sha videoning `havola` maydoniga yozing: Telegram kanalga video vaqtidan 5 daqiqa keyin avtomatik e'lon ketadi. Havolasiz videolar e'lon qilinmaydi, faqat adminga eslatmada ko'rinadi.
- YouTube Shorts va Instagram'ga avtomatik joylash yo'q: YouTube API orqali tasdiqlanmagan loyihadan yuklangan videolar yopiq (private) bo'lib qoladi. Shorts Studio'da oldindan rejalashtiriladi, Instagram qo'lda.
- Reja tugashidan oldin keyingi 30 kunni `reja.json` ga qo'shing, keyin `node reja-md.js` va `npm test`.

## Ishga tushirish usullari

- **Asosiy usul: GitHub Actions.** `dars.yml` 08:07, 08:37, 09:17 va 20:07, 20:37, 21:17 da (Toshkent) `bir-marta.js` ni ishga tushiradi. Dars faqat bir marta yuboriladi. GitHub jadvalni kechiktirishi mumkin, shuning uchun urinishlar 2 soatlik oyna ichida.
- Sozlamalar GitHub Secrets'da: `BOT_TOKEN`, `KANAL_ID`, `ADMIN_ID`.
- `holat/darslar.db` repozitoriyda saqlanadi va uni faqat workflow o'zgartiradi. Qo'lda tahrirlanmaydi.
- **Ikki usulni bir vaqtda ishlatmang:** Actions yoqiq bo'lsa, kompyuterda `npm start` ishlamasin, aks holda darslar ikki marta boradi.

## Brend va ijtimoiy tarmoqlar

- Nomi: «Ingliz tili 0 dan». Brend: orifienglish.uz.
- Telegram kanal: https://t.me/ingliztiliorif
- YouTube: https://www.youtube.com/@orifienglishuz
- Instagram: https://www.instagram.com/orifienglishuz/
- Ranglar: binafsha `#a21caf` (asosiy), sariq `#ffc83d` (urg'u), oq. Logoda nutq pufakchasi ichida "e" harfi.
- Logoni o'zgartirsangiz, `brend/` va `app/logo.png` ni birga yangilang.

## Kurs boti (`kurs/`)

«Ingliz tili 0 dan» onlayn kursi: o'quvchi bilan suhbatlashadigan **alohida** bot (o'z tokeni `KURS_BOT_TOKEN`). Kanal botiga tegmaydi. «Bot faqat yuboradi» qoidasi kurs botiga taalluqli emas: u xabar va tugmalarni qabul qiladi (long polling). Foydalanuvchiga chiqadigan matnlar yangi alifboda (ş, ç, ğ, ö).

| Fayl | Vazifasi |
|---|---|
| `kurs/bot.js` | `npm run kurs`: doimiy ishlaydi (Railway, `railway.json`). Baza `KURS_BAZA` (standart `kurs.db`) |
| `kurs/ishlov.js` | Suhbat mantiqi: menyu, placement test, darslar, diagnostika, mandarin, ota-ona, tarif va chek. Tarmoqqa o'zi chiqmaydi |
| `kurs/mantiq.js` | Qoidalar va raqamlar: tariflar, narx, mandarin, diagnostika chegaralari, bepul darslar soni |
| `kurs/baza.js` | Kurs bazasi: `foydalanuvchilar`, `darslar_holati`, `javoblar`, `tolovlar` |
| `kurs/telegram.js` | getUpdates, inline tugmalar, xabarni tahrirlash, rasm (chek) yuborish |
| `kurs/kontent.js` | `kurs/kontent/*.json` ni yuklab tekshiradi |
| `kurs/kontent/placement.json` | Daraja testi: 40 savol va ball oraliqlari |
| `kurs/kontent/bosqich1.json` | 1-bosqich: 40 dars ro'yxati; tayyorlari (`konspekt` bor) — konspekt, 12 so'z, 10 test, 5 mashq, 8 diagnostika savoli |

Qoidalar:

- Savol: `{ s, v: [4 variant], t: to'g'ri indeks }`. To'g'ri javob o'rni har xil bo'lsin (hammasi «B» bo'lmasin).
- Bepul tarif: birinchi 5 dars. Pullik obunada hammasi ochiq. Tariflar va narxlar `mantiq.js` da (Google Sheets'dagi «Tariflar» bilan bir xil).
- Mandarin: dars testida har to'g'ri javob 1 ta, faqat birinchi urinishga (`javoblar` jadvali). To'lovda 1 🍊 = 12 so'm, ko'pi bilan 50%.
- Diagnostika: 8 savoldan 7–8 — dars o'tkaziladi, 5–6 — faqat test, 4 va kam — to'liq dars.
- Ota-ona o'zi botga kirib, farzand kodini yuboradi va «Roziman» bosadi. Rozilik bo'lmasa voice va pullik obuna yopiq.
- To'lov: o'quvchi chek rasmini yuboradi → `KURS_ADMIN_ID` ga tasdiqlash tugmalari bilan boradi. Faqat admin tasdiqlay oladi, ikki marta bosish obunani ikki marta qo'shmaydi.
- Yangi dars qo'shilsa, `bosqich1.json` dagi o'sha darsga `konspekt`, `testlar`, `mashqlar`, `diagnostika` yoziladi, keyin `npm test`.

Railway: repo ulanadi, Variables'ga `KURS_BOT_TOKEN`, `KURS_ADMIN_ID`, `KURS_KARTA`, `KURS_BAZA=/data/kurs.db` yoziladi va `/data` ga Volume ulanadi (aks holda qayta ishga tushganda baza o'chadi).

## Maxfiylik

- `BOT_TOKEN` faqat `.env` da turadi. Uni kodga, logga yoki javoblarga chiqarmang.
- `.env` va `soz.db` Git'ga qo'shilmaydi. Yangi sozlama qo'shilsa, `.env.example` ham yangilanadi.

## Tekshirish

- O'zgarishdan keyin `npm test` ishlatiladi. Testlar tarmoqqa chiqmaydi va vaqtinchalik (`:memory:`) bazada ishlaydi.
- Kompyuterda ishga tushirish: `npm start`. GitHub'da: Actions → «Dars yuborish» → Run workflow. Rejim: `dars` (vaqti kelgan bo'lsa), `sinov` (hozir ADMIN_ID ga), `sinov-kanal` (hozir kanalga); sinov holatga tegmaydi.
