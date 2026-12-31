# Renesans Tadbirlar 2.0

Universitet tadbirlari, QR chiptalar va check-in, aqlli kutish ro‘yxati, shaxsiy Code-128 shtrix-kodli NB PDF hujjatlari, 128-D AI yuz tanishli **Rasmlar → Siz tushgan rasmlar** galereyasi hamda yillik ijtimoiy faollik portfeli platformasi.

- **Jonli Web / PWA:** https://muqimovdavronbek.github.io/renesans-tadbirlar/
- **Android APK (v2.0.0):** [Renesans_Tadbir_v2.apk yuklab olish](https://github.com/Muqimovdavronbek/renesans-tadbirlar/releases/latest)
- **REST API Hujjatlari:** [docs/API.md](docs/API.md) · OpenAPI 3.1: `GET /api/openapi.json`

---

## Asosiy Imkoniyatlar

- **Tadbirlar va Tyutor arizalari:** Talaba, tyutor va tashkilotchilar tadbir arizasi yuboradi; mas’ul tasdiqlaydi/rad etadi; maxsus muqova afishasi, jamoaviy format, `.ics` / Google Calendar va Telegram ulashish.
- **QR Chipta va Jonli Check-in:** Har bir ro‘yxatga ISO QR chipta beriladi; tashkilotchilar kamera (`BarcodeDetector`) yoki chipta kodi bilan davomatni tasdiqlaydi.
- **Aqlli Kutish Ro‘yxati (Waitlist):** Tadbir to‘lganda navbatga yozilish va bo‘shagan joyga 1-navbatdagi talabani avtomatik ko‘tarish.
- **Rasmlar → Siz tushgan rasmlar (AI Yuz Tanish):** Mahalliy ResNet-34 (`128-D`) neyrotarmoq yordamida boshqalar yuklagan guruh rasmlaridan siz tushgan kadrlarni avtomatik topadi va tasdiqlaganingizda portfelingizga qo‘shadi.
- **Shaxsiy Shtrix-Kodli NB PDF:** Har bir talaba IDsiga qat’iy bog‘langan Code-128 shtrix-kodli bir martalik NB ko‘chirmasi — boshqa talaba foydalana olmaydi.
- **Yillik Ijtimoiy Faollik Portfeli PDF:** Yil oxirida grant va stipendiyalar uchun rasmiy yig‘ma PDF hisobot.
- **Haqiqiy RBAC va Foydalanuvchilar Boshqaruvi:** `scrypt` parol xeshlash, `HttpOnly` cookie + `Authorization: Bearer` token, Mas’ul panelida rollarni tasdiqlash.

---

## Tezkor Ishga Tushirish (Backend API + Web)

Talab: **Node.js 24+** (tashqi `npm` paketlari talab qilinmaydi — built-in `node:sqlite`).

```bash
git clone https://github.com/Muqimovdavronbek/renesans-tadbirlar.git
cd renesans-tadbirlar
npm start
```

Server **`http://localhost:3080`** da ishga tushadi:
- Health check: `GET http://localhost:3080/api/health`
- OpenAPI 3.1: `GET http://localhost:3080/api/openapi.json`

### Testlarni Ishga Tushirish
```bash
npm test
```

### Docker Orqali Ishga Tushirish
```bash
docker build -t renesans-tadbirlar .
docker run -p 3080:3080 -e DATA_ROOT=/app/storage -v renesans_data:/app/storage renesans-tadbirlar
```

### Render.com’ga 1-Klik Deploy (24/7 Bepul HTTPS Backend API)
[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/Muqimovdavronbek/renesans-tadbirlar)

Server ishga tushgach, Web (GitHub Pages) yoki Android APK’da **Sozlamalar → Backend API Serveri** maydoniga server URL’ini (masalan, `https://renesans-tadbirlar.onrender.com`) kiriting — barcha qurilmalar yagona umumiy bazaga ulanadi!

---

## Android APK Yig‘ish

`android/` papkasida to‘liq native Android WebView (virtual HTTPS `appassets.renesans.local`, kamera ruxsati, fayl tanlagich va PDF `Downloads/Renesans` saqlagich) loyihasi joylashgan:

```bash
npm run build:apk
# Natija: dist/Renesans_Tadbir_v2.apk
```

---

## Boshlang‘ich Hisoblar (Birinchi ishga tushirishda)

| Rol | Login | Parol |
|---|---|---|
| Mas’ul (Admin) | `admin` | `Renesans2026!` |
| Tyutor | `tutor` | `Renesans2026!` |
| Tashkilotchi | `organizer` | `Renesans2026!` |
| Talaba | `student` | `Renesans2026!` |

> Production muhitda kirishingiz bilan **Sozlamalar → Parolni o‘zgartirish** orqali parollarni almashtiring.
