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
const session = require('express-session');

const { csrfUnlessMultipart } = require('./middleware/csrf');
const localsMiddleware = require('./middleware/locals');
const { visitorTracker } = require('./middleware/visitorTracker');
const { isAuth, isAdmin, SESSION_COOKIE_NAME } = require('./middleware/auth');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const authRoutes = require('./routes/authRoutes');
const homeRoutes = require('./routes/homeRoutes');
const workspaceRoutes = require('./routes/workspaceRoutes');
const myTasksRoutes = require('./routes/myTasksRoutes');
const taskPoolRoutes = require('./routes/taskPoolRoutes');
const calendarRoutes = require('./routes/calendarRoutes');
const publicContentRoutes = require('./routes/publicContentRoutes');
const questionRoutes = require('./routes/questionRoutes');
const adminRoutes = require('./routes/adminRoutes');
const profileRoutes = require('./routes/profileRoutes');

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
  'public/avatars',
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

// 7) Statik dosyalar (/static -> public/ ve /uploads -> uploads/public; gerçek klasör yapısı adreste görünmez)
app.use('/static', express.static(path.resolve(__dirname, '..', 'public')));
app.use('/uploads', express.static(path.resolve(__dirname, '..', 'uploads', 'public')));

// Tarayıcının otomatik /favicon.ico isteği 404 sayfasına düşmesin ve konsolda hata üretmesin
app.get('/favicon.ico', (req, res) => res.status(204).end());

// 8) Middleware sırası (A1, SECURITY.md §3, §4):
//    body okuyucular -> cookie-parser -> session -> csurf -> locals -> rotalar
app.use(express.urlencoded({ extended: false, limit: '100kb' }));
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());

// Oturum yönetimi:
// - Varsayılan MemoryStore kullanılır (canlıda Redis/MySQL gibi kalıcı store kullanılır).
// - Session içinde SADECE userId, role, name ve avatar (yalnızca dosya adı; hassas değil) tutulur; şifre, e-posta vb. kişisel veri tutulmaz.
app.use(
  session({
    name: SESSION_COOKIE_NAME, // 'sb.sid'
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: false, // Yerel HTTP geliştirme ortamı; canlıda (HTTPS) true olmalıdır
      maxAge: 2 * 60 * 60 * 1000, // 2 saat
    },
  })
);

// Session tabanlı CSRF koruması (cookie: false).
// Dosya yükleme (multipart) rotalarında token gövdede olduğu için genel csurf yalnızca o iki POST adresini atlar;
// o rotalar kendi zincirinde multer'dan SONRA csurf çalıştırır (middleware/upload.js -> handleUpload).
app.use(csrfUnlessMultipart);

// Ortak şablon değişkenleri (res.locals.currentUser, csrfToken, flash, sidebarTasks)
app.use(localsMiddleware);

// Ziyaretçi sayacı (sb_visited çerezi) ve çevrimiçi kullanıcı takibi (user_sessions)
app.use(visitorTracker);

// 9) Rotalar
// ÖNCE korumalı alan öneklerinin güvenlik duvarı bağlanır (çift katmanlı savunma).
// Yeni korumalı rotalar her zaman bu bloktan SONRA bağlanır ve kendi router'ında da isAuth / isAdmin kullanır.
app.use(
  [
    '/profil',
    '/ayarlar',
    '/calisma-alanlari',
    '/gorevlerim',
    '/gorev-havuzu',
    '/takvim',
    '/sorular/sor',
    '/cevaplar',
  ],
  isAuth
);
app.use('/admin', isAuth, isAdmin);

app.use('/', authRoutes);
app.use('/', homeRoutes);
app.use('/calisma-alanlari', workspaceRoutes);
app.use('/gorevlerim', myTasksRoutes);
app.use('/gorev-havuzu', taskPoolRoutes);
app.use('/takvim', calendarRoutes);
app.use('/', publicContentRoutes); // /duyurular, /duyurular/:slug, /sss (herkese açık)
app.use('/', questionRoutes); // /sorular, /sorular/sor, /sorular/:slug, cevap ve silme rotaları
app.use('/admin', adminRoutes); // isAuth + isAdmin router içinde de tekrarlanır
app.use('/profil', profileRoutes); // isAuth router içinde de tekrarlanır

// 10) Eşleşmeyen adresler (404) ve merkezi hata yakalayıcı (403 / 500)
app.use(notFoundHandler);
app.use(errorHandler);

// 11) Sunucuyu başlat
// Yalnızca 127.0.0.1 (bu bilgisayar) dinlenir; aynı ağdaki diğer cihazlar erişemez (V32).
const PORT = Number(process.env.PORT) || 3000;
const HOST = '127.0.0.1';
app.listen(PORT, HOST, () => {
  console.log(`Sıra Bende sunucusu http://localhost:${PORT} adresinde çalışıyor (yalnızca bu bilgisayardan erişilebilir).`);
});
