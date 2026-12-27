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
| `.github/workflows/dars.yml` | Actions jadvali: 08:07–23:37 har 30 daqiqada urinish, oxirida holatni commit qiladi |
| `telegram.js` | Telegram API so'rovlari (`sendMessage`, `sendPoll`), 429 da qayta urinish; tarmoq uzilsa yoki 5xx bo'lsa 5, 20, 60 soniyadan keyin qayta urinish (timeout da emas: xabar ikki marta chiqmasin) |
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
- O'zbekcha maydonlar (tarjima, birikma tarjimasi, gap tarjimasi) yangi alifboda: ş, ç, ğ, ö; tutuq belgisi oddiy `'`. Bitta darajada eski va yangi alifbo aralashmasin: testda boshqa variantlardan ajralib qolib, javobni oshkor qiladi.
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
- Bot o'chiq bo'lib qolsa yoki Actions kechiksa, ertalabki dars 19:59 gacha, kechki dars 23:59 gacha kechikib yuboriladi, keyin o'tkazib yuboriladi (tunda post ketmaydi; `DARS_KECHIKISHI`, `jadval.js`). Bitta dars ikki marta yuborilmaydi; uzilib qolsa, qolgan joyidan davom etadi.

## Rasm (10:00)

- Rasm maqolaning bosh rasmi (yarim ehtimol) yoki maqoladagi fayl nomida `kalit` bor boshqa foto. Faqat JPEG, eni ≥1400 px, gorizontal, 1950-yildan keyingi (eski kartinalar olinmaydi).
- Rasm tagida muallif va litsenziya ko'rsatiladi (Commons litsenziyalari shuni talab qiladi). Matn `parse_mode: HTML`.
- Wikimedia so'rovlarda `User-Agent` talab qiladi va tez-tez so'ralsa vaqtincha bloklaydi; `tekshir` so'rovlar orasida pauza qiladi.
- Yangi joy qo'shilsa, AQSh va UK navbat bilan kelsin, keyin `npm test` va `node rasm.js tekshir`.

## Kontent reja

- YouTube videosi chiqqach (yoki Studio'da rejalashtirilgach) uning havolasini `reja.json` dagi o'sha videoning `havola` maydoniga yozing: Telegram kanalga video vaqtidan 5 daqiqa keyin avtomatik e'lon ketadi. Havolasiz videolar e'lon qilinmaydi, faqat adminga eslatmada ko'rinadi.
- YouTube Shorts va Instagram'ga avtomatik joylash yo'q: YouTube API orqali tasdiqlanmagan loyihadan yuklangan videolar yopiq (private) bo'lib qoladi. Shorts Studio'da oldindan rejalashtiriladi, Instagram qo'lda.
- Reja tugashidan oldin keyingi 30 kunni `reja.json` ga qo'shing, keyin `node reja-md.js` va `npm test`.

- Kun xatosi 14:00 dan 22:00 gacha kechikib yuboriladi (`XATO_OXIRI`, `reja.js`): GitHub `reja.yml` ni ko'pincha 16:00 dan keyin ishga tushiradi. YouTube havolasi va admin eslatmasi uchun oyna 2 soat.

## Ishga tushirish usullari

- **Asosiy usul: GitHub Actions.** `dars.yml` 08:07 dan 23:37 gacha har 30 daqiqada (Toshkent) `bir-marta.js` ni ishga tushiradi. Dars faqat bir marta yuboriladi. GitHub jadvalni soatlab kechiktirishi yoki tashlab ketishi mumkin (2026-yil dekabrda shunday bo'ldi), shuning uchun urinishlar ko'p va oyna keng.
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

## Maxfiylik

- `BOT_TOKEN` faqat `.env` da turadi. Uni kodga, logga yoki javoblarga chiqarmang.
- `.env` va `soz.db` Git'ga qo'shilmaydi. Yangi sozlama qo'shilsa, `.env.example` ham yangilanadi.

## Tekshirish

- O'zgarishdan keyin `npm test` ishlatiladi. Testlar tarmoqqa chiqmaydi va vaqtinchalik (`:memory:`) bazada ishlaydi.
- Kompyuterda ishga tushirish: `npm start`. GitHub'da: Actions → «Dars yuborish» → Run workflow. Rejim: `dars` (vaqti kelgan bo'lsa), `sinov` (hozir ADMIN_ID ga), `sinov-kanal` (hozir kanalga); sinov holatga tegmaydi.

## Tashqi taymer (cron-job.org)

GitHub `schedule` ni ishonchsiz bajaradi: dekabrda `dars.yml` 32 ta urinish o'rniga kuniga 2–3 marta ishga tushgan va darslarning yarmi ketmagan. Shuning uchun darslarni bepul cron-job.org ishga tushiradi, `schedule` esa zaxira bo'lib qoladi.

- So'rov: `POST https://api.github.com/repos/sagdullayevdoniyor20-lgtm/soz-bot/actions/workflows/dars.yml/dispatches`
- Sarlavhalar: `Authorization: Bearer <token>`, `Accept: application/vnd.github+json`, `X-GitHub-Api-Version: 2022-11-28`
- Tana: `{"ref":"main","inputs":{"rejim":"dars"}}`
- Vaqt: 08:05, 08:35, 20:05, 20:35, vaqt mintaqasi `Asia/Tashkent`. Ikkinchi urinish faqat zaxira: dars bir marta ketadi (`concurrency` va baza).
- Token: GitHub fine-grained token, faqat `soz-bot` repozitoriyasi, ruxsat `Actions: Read and write`. Token kodga yoki repozitoriyga yozilmaydi, faqat cron-job.org da turadi. Muddati tugasa, yangisini yaratib, cron-job.org dagi sarlavhani almashtirish kerak.
