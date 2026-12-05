'use strict';

const path = require('path');
const fs = require('fs');

// 1) Ortam değişkenlerini .env dosyasından yükle.
// quiet: true -> dotenv@18'in konsola bilgi mesajı basmasını kapatır.
// Yol, uygulama hangi klasörden başlatılırsa başlatılsın proje kökündeki .env'yi bulsun diye açıkça verilir.
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env'), quiet: true });

const express = require('express');

// 2) Zorunlu ortam değişkenleri kontrolü (SECURITY.md §3, §5, §13).
// Hata mesajına YALNIZCA değişken adları yazılır; değerler asla yazılmaz (SECURITY.md §14).
const REQUIRED_ENV = [
  'JWT_SECRET',
  'CSRF_SECRET',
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

// Aynı anahtar iki işte kullanılırsa biri sızınca diğer koruma da çöker (SECURITY.md §3).
if (process.env.JWT_SECRET === process.env.CSRF_SECRET) {
  console.error('[HATA] JWT_SECRET ve CSRF_SECRET birbirinden FARKLI olmalıdır. Uygulama başlatılmadı.');
  process.exit(1);
}

// 3) Süreç düzeyindeki beklenmeyen hatalar (SECURITY.md §15).
// Yalnızca mesaj loglanır; tüm hata nesnesi basılmaz.
process.on('unhandledRejection', (reason) => {
  console.error('[HATA] İşlenmeyen promise reddi:', reason instanceof Error ? reason.message : 'bilinmeyen neden');
  process.exit(1);
});
process.on('uncaughtException', (err) => {
  console.error('[HATA] Yakalanmayan hata:', err.message);
  process.exit(1);
});

// 4) Yükleme klasörleri yoksa oluştur (uploads/ Git'e girmediği için temiz kurulumda bulunmaz).
const UPLOAD_DIRS = [
  'public/avatars',
  'public/announcements',
  'public/gallery',
  'private/workspace-covers',
  'private/workspace-gallery',
  'private/workspace-announcements',
  'private/task-attachments',
];
for (const dir of UPLOAD_DIRS) {
  fs.mkdirSync(path.resolve(__dirname, '..', 'uploads', dir), { recursive: true });
}

// 5) Express uygulaması
const app = express();

// Sunucunun Express kullandığını başlıkla ilan etmeyelim (SECURITY.md §11).
app.disable('x-powered-by');

// Minimal test ucu (adım 0.6). Gerçek rotalar sonraki fazlarda routes/ altına gelecek.
app.get('/', (req, res) => {
  res.json({
    success: true,
    data: { app: 'Sıra Bende', env: process.env.NODE_ENV || 'development' },
    message: 'Sunucu çalışıyor.',
  });
});

// 6) Sunucuyu başlat
// Yalnızca 127.0.0.1 (bu bilgisayar) dinlenir; aynı ağdaki diğer cihazlar erişemez (V32).
const PORT = Number(process.env.PORT) || 3000;
const HOST = '127.0.0.1';
app.listen(PORT, HOST, () => {
  console.log(`Sıra Bende sunucusu http://localhost:${PORT} adresinde çalışıyor (yalnızca bu bilgisayardan erişilebilir).`);
});
