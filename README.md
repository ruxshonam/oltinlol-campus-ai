# CAMPUS AI ACADEMY

Oltinko'l tumani, Andijon viloyatidagi zamonaviy IT akademiya boshqaruv va ta'lim platformasi.

## Asosiy imkoniyatlar

- **Boshqaruv paneli** — talabalar, ustozlar va kurslar bo'yicha jonli statistika
- **Talabalar boshqaruvi** — qo'shish, tahrirlash, o'chirish, qidirish, filtrlash va ixtiyoriy ota-ona ma'lumotlari
- **O'qituvchilar tarkibi** — Nurasyit (Robototexnika & Grafik Dizayn), Ruxshona (Canva & Veb Dasturlash), Javlonbek (Qabul qiluvchi)
- **Kurslar va darslar** — 5 ta yo'nalish, amaliy darslar va progress kuzatuvi
- **3D Akademiya** — interaktiv 3D bino, kirish animatsiyasi, 12 ta partali darsxona xaritasi va o'quvchilar joylashuvi
- **Reyting (Leaderboard)** — XP ballari, imtihon natijalari va darslar bo'yicha Top 3 podium hamda jadval
- **Imtihonlar va 1 Oylik Test** — 120 ta savol, 22 ta mavzu, 1 oyda o'rganilgan mavzulardan AI test tuzish, tahlil va yuklab olinadigan sertifikat (PNG/PDF)
- **Guruhlar, Davomat va Hisobot** — Dushanba (1, 2, 3, 5) va Seshanba (1, 2, 3, 4, 5) guruhlari, Enter bilan ro'yxatdan o'tish, "Bugun nima qildim?" jurnali, kunlik davomat va SMS xabarnoma shlyuzi
- **Joylashuv va Google Xarita** — Andijon viloyati, Oltinko'l tumani interaktiv xaritasi va akademiya bog'lanish raqamlari (`+998 93 038 25 24`, `+998 93 263 34 56`)
- **Tekin Flow AI** — brauzerda bepul ishlaydigan animatsion video studiya (gapiruvchi odam, urush sahnasi, rasm/video, mikrofon va yuklab olish)
- **5 ta AI ustoz** — ovozli va matnli interaktiv yordamchilar
- **Muallif belgisi** — Egamberdiyev Isroyil (Campus AI Academy o'quvchisi)

## Mahalliy ishga tushirish

```bash
npm install
cp .env.example .env
# .env fayliga o'z kalitlaringizni kiriting
npm run dev
```

Ilova `http://localhost:3000` manzilida ochiladi.

## Vercel ga joylash

Loyihada `vercel.json` va `api/index.ts` (Express serverless API) tayyorlangan:

1. Loyihani GitHub ga yuklang.
2. Vercel da **New Project** -> GitHub repozitoriyingizni tanlang.
3. **Environment Variables** bo'limiga quyidagilarni qo'shing:
   - `GEMINI_API_KEY` — Gemini API kalitingiz (AI ustoz va 1 oylik test tuzish uchun)
   - `JWT_SECRET` — login tokenlari uchun maxfiy kalit
   - `VITE_GOOGLE_MAPS_API_KEY` — Oltinko'l Google xarita uchun (ixtiyoriy, xarita ishlashi uchun kerak)
   - `ESKIZ_EMAIL`, `ESKIZ_PASSWORD`, `ESKIZ_FROM` — Eskiz.uz orqali haqiqiy fon SMS yuborish uchun (ixtiyoriy)
   - `SMS_WEBHOOK_URL` — muqobil SMS webhook manzili (ixtiyoriy)
4. **Deploy** tugmasini bosing.

> **Eslatma**: Vercel serverless muhitida fayl tizimi vaqtinchalik (`/tmp`) bo'lgani uchun yangi qo'shilgan o'quvchilar/guruhlar/natijalar server qayta ishga tushganda (cold start) tozalanishi mumkin. Doimiy saqlash uchun tashqi ma'lumotlar bazasi ulash tavsiya etiladi.

## Google ga qo'shish (SEO va Search Console)

Saytda Google qidiruvi uchun `index.html` SEO meta teglari, OpenGraph/Twitter kartochkalari (`og-image.jpg`), Schema.org JSON-LD ma'lumotlari, `robots.txt` va dinamik `sitemap.xml` tayyorlangan:

1. Saytni **Publish** yoki **Vercel** orqali internetga chiqarib, ommaviy URL oling.
2. [Google Search Console](https://search.google.com/search-console) ga kiring va **Add property -> URL prefix** bo'limiga sayt manzilingizni kiriting.
3. Agar HTML teg bilan tasdiqlash so'ralsa, berilgan `<meta name="google-site-verification" ... />` tegni `index.html` fayliga qo'yib qayta yuklang.
4. **Sitemaps** bo'limiga `sitemap.xml` deb yozib yuboring (Submit).

## Build va Lint

```bash
npm run build
npm run lint
npm start
```
