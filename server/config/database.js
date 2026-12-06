'use strict';

const path = require('path');

// Ortam değişkenlerini proje kökündeki .env dosyasından yükle.
// Dosya doğrudan bir script veya test komutuyla çağrılsa bile .env bulunsun diye tam yol verilir.
// quiet: true -> dotenv@18 bilgi çıktısını kapatır.
require('dotenv').config({
  path: path.resolve(__dirname, '..', '..', '.env'),
  quiet: true,
});

const { Sequelize } = require('sequelize');

// Zorunlu veritabanı ortam değişkenleri kontrolü (SECURITY.md §12, §13).
// Yedek değer kullanılmaz; eksik varsa YALNIZCA değişken adı yazılır, değer asla basılmaz.
const REQUIRED_DB_ENV = [
  'DB_HOST',
  'DB_PORT',
  'DB_USER',
  'DB_PASSWORD',
  'DB_NAME',
];

const missingDbEnv = REQUIRED_DB_ENV.filter((name) => !process.env[name]);
if (missingDbEnv.length > 0) {
  console.error(`[HATA] Zorunlu veritabanı ortam değişkenleri eksik: ${missingDbEnv.join(', ')}`);
  console.error('Çözüm: .env dosyasını .env.example dosyasına bakarak doldurun.');
  process.exit(1);
}

const dbPort = Number(process.env.DB_PORT);
if (!Number.isInteger(dbPort) || dbPort <= 0) {
  console.error('[HATA] DB_PORT geçerli bir port numarası olmalıdır.');
  process.exit(1);
}

// Uygulama genelinde kullanılacak tek Sequelize bağlantı örneği (DATABASE.md, V23).
const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASSWORD,
  {
    host: process.env.DB_HOST,
    port: dbPort,
    dialect: 'mysql',
    timezone: '+03:00', // Türkiye saati (Europe/Istanbul)
    logging: false, // SQL sorguları ve parametreler konsola basılmaz
    define: {
      underscored: true, // createdAt -> created_at, snake_case sütun uyumu
      timestamps: true, // created_at ve updated_at otomatik yönetilir
      charset: 'utf8mb4',
      collate: 'utf8mb4_unicode_ci',
    },
  }
);

/**
 * Veritabanı bağlantısını authenticate() ile doğrular.
 * Hata durumunda şifre, process.env veya ham hata nesnesi basılmaz;
 * yalnızca güvenli ve anlaşılır Türkçe hata mesajı üretilir (SECURITY.md §13, §14).
 */
async function testConnection() {
  try {
    await sequelize.authenticate();
    console.log('Veritabanı bağlantısı başarılı.');
  } catch (err) {
    const errorCode = err && (err.original?.code || err.parent?.code);

    let safeMessage = 'Veritabanı bağlantısı başarısız: Bağlantı kurulamadı.';
    if (errorCode === 'ER_ACCESS_DENIED_ERROR') {
      safeMessage = 'Veritabanı bağlantısı başarısız: Kullanıcı adı veya şifre hatalı.';
    } else if (errorCode === 'ER_BAD_DB_ERROR') {
      safeMessage = 'Veritabanı bağlantısı başarısız: Belirtilen veritabanı bulunamadı.';
    } else if (errorCode === 'ECONNREFUSED') {
      safeMessage = 'Veritabanı bağlantısı başarısız: MySQL sunucusuna ulaşılamadı (servis kapalı veya port hatalı olabilir).';
    } else if (errorCode === 'ENOTFOUND' || errorCode === 'ETIMEDOUT') {
      safeMessage = 'Veritabanı bağlantısı başarısız: Veritabanı sunucu adresine ulaşılamadı.';
    }

    throw new Error(safeMessage);
  }
}

module.exports = {
  sequelize,
  testConnection,
};
