'use strict';

const path = require('path');
const fs = require('fs');

// 1) Ortam değişkenlerini .env dosyasından yükle.
// quiet: true -> dotenv@18'in konsola bilgi mesajı basmasını kapatır.
// Yol, uygulama hangi klasörden başlatılırsa başlatılsın proje kökündeki .env'yi bulsun diye açıkça verilir.
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env'), quiet: true });

const express = require('express');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');

const localsMiddleware = require('./middleware/locals');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const homeRoutes = require('./routes/homeRoutes');

// 2) Zorunlu ortam değişkenleri kontrolü (SECURITY.md §3, §12).
// Hata mesajına YALNIZCA değişken adları yazılır; değerler asla yazılmaz (SECURITY.md §13).
const REQUIRED_ENV = [
  'SESSION_SECRET',
  'DB_HOST',
  'DB_PORT',
  'DB_USER',
  'DB_PASSWORD',
  'DB_NAME',
];

const missing = REQUIRED_ENV.filter((name) => !process.env[name]);
if (missing.length > 0) {
  console.error(`[HATA] Zorunlu ortam değişkenleri eksik: ${missing.join(', ')}`);
  console.error('Çözüm: .env dosyasını .env.example\'a bakarak doldurun. Uygulama başlatılmadı.');
  process.exit(1);
}

// 3) Süreç düzeyindeki beklenmeyen hatalar (SECURITY.md §14).
// Yalnızca mesaj loglanır; tüm hata nesnesi basılmaz.
process.on('unhandledRejection', (reason) => {
  console.error('[HATA] İşlenmeyen promise reddi:', reason instanceof Error ? reason.message : 'bilinmeyen neden');
  process.exit(1);
});
process.on('uncaughtException', (err) => {
  console.error('[HATA] Yakalanmayan hata:', err.message);
  process.exit(1);
});

// 4) Yükleme klasörleri yoksa oluştur (uploads/ Git'e girmediği için temiz kurulumda bulunmaz; V48).
const UPLOAD_DIRS = [
  'public/announcements',
  'public/gallery',
];
for (const dir of UPLOAD_DIRS) {
  fs.mkdirSync(path.resolve(__dirname, '..', 'uploads', dir), { recursive: true });
}

// 5) Express uygulaması ve görünüm motoru (EJS)
const app = express();

// Sunucunun Express kullandığını başlıkla ilan etmeyelim (SECURITY.md §10).
app.disable('x-powered-by');

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// 6) Güvenlik başlıkları ve İçerik Güvenlik Politikası — CSP (SECURITY.md §10, V53)
// Yalnızca kendi sunucumuz ('self'), Bootstrap / Bootstrap Icons CDN adresi
// ve Google Fonts (Plus Jakarta Sans, Caveat) kabul edilir.
// 'unsafe-inline' ve 'unsafe-eval' kapalıdır.
const CDN_ORIGIN = 'https://cdn.jsdelivr.net';
const GOOGLE_FONTS_STYLE = 'https://fonts.googleapis.com';
const GOOGLE_FONTS_FONT = 'https://fonts.gstatic.com';
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", CDN_ORIGIN],
        styleSrc: ["'self'", CDN_ORIGIN, GOOGLE_FONTS_STYLE],
        imgSrc: ["'self'", 'data:'],
        fontSrc: ["'self'", CDN_ORIGIN, GOOGLE_FONTS_FONT],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
        frameAncestors: ["'none'"],
        // Yerel geliştirmede HTTP kullanıldığı için yalnızca COOKIE_SECURE=true iken HTTPS'e zorla
        upgradeInsecureRequests: process.env.COOKIE_SECURE === 'true' ? [] : null,
      },
    },
  })
);

// 7) Statik dosyalar (/css, /js, /img -> public/ ve /uploads -> uploads/public)
app.use(express.static(path.resolve(__dirname, '..', 'public')));
app.use('/uploads', express.static(path.resolve(__dirname, '..', 'uploads', 'public')));

// Tarayıcının otomatik /favicon.ico isteği 404 sayfasına düşmesin ve konsolda hata üretmesin
app.get('/favicon.ico', (req, res) => res.status(204).end());

// 8) Cookie ve gövde (body) okuyucular — 100 KB sınırı (SECURITY.md §10)
app.use(cookieParser());
app.use(express.urlencoded({ extended: false, limit: '100kb' }));
app.use(express.json({ limit: '100kb' }));

// 9) Ortak şablon değişkenleri (res.locals)
app.use(localsMiddleware);

// 10) Rotalar
app.use('/', homeRoutes);

// 11) Eşleşmeyen adresler (404) ve merkezi hata yakalayıcı (403 / 500)
app.use(notFoundHandler);
app.use(errorHandler);

// 12) Sunucuyu başlat
// Yalnızca 127.0.0.1 (bu bilgisayar) dinlenir; aynı ağdaki diğer cihazlar erişemez (V32).
const PORT = Number(process.env.PORT) || 3000;
const HOST = '127.0.0.1';
app.listen(PORT, HOST, () => {
  console.log(`Sıra Bende sunucusu http://localhost:${PORT} adresinde çalışıyor (yalnızca bu bilgisayardan erişilebilir).`);
});
