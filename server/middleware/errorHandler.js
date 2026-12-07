'use strict';

const AppError = require('../utils/AppError');
const localsMiddleware = require('./locals');

/**
 * Hata middleware'i localsMiddleware'den önce tetiklenirse (ör. EBADCSRFTOKEN veya gövde boyutu aşımı)
 * şablonların çökmemesi ve oturum durumunun korunması için res.locals alanlarını hazırlar.
 */
function ensureTemplateLocals(res, req) {
  localsMiddleware.populateTemplateLocals(req, res);
}

/**
 * Eşleşmeyen tüm adresler için 404 yedek middleware'i (ARCHITECTURE.md §8, API.md).
 * Express 5'te joker karakter yerine en sonda app.use(notFoundHandler) olarak bağlanır.
 */
function notFoundHandler(req, res) {
  ensureTemplateLocals(res, req);
  return res.status(404).render('errors/404', {
    pageTitle: 'Sayfa Bulunamadı',
    message: 'Sayfa bulunamadı.',
  });
}

/**
 * Merkezi hata yakalayıcı (SECURITY.md §4, §13, §14).
 * Sayfaya hiçbir zaman stack trace, SQL hatası, dosya yolu veya sunucu ayrıntısı basılmaz.
 */
function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  ensureTemplateLocals(res, req);

  let statusCode = 500;
  let userMessage = 'Beklenmeyen bir hata oluştu.';

  if (err && err.code === 'EBADCSRFTOKEN') {
    // csurf doğrulama hatası -> 403 sayfası, iç detay gösterilmez (SECURITY.md §4, A2)
    statusCode = 403;
    userMessage = 'Güvenlik doğrulaması (CSRF) başarısız oldu. Lütfen sayfayı yenileyip tekrar deneyin.';
  } else if (err && err.type === 'entity.too.large') {
    // Gövde okuyucu 100 KB sınırı aşıldığında
    statusCode = 413;
    userMessage = 'Gönderilen veri boyutu izin verilen sınırı aşıyor.';
  } else if (err instanceof AppError) {
    statusCode = err.statusCode || 400;
    userMessage = err.message;
  } else if (err && err.name === 'SequelizeUniqueConstraintError') {
    statusCode = 409;
    userMessage = 'Bu kayıt zaten mevcut.';
  }

  // Güvenli sunucu logu: parola, body, cookie, header veya tüm hata nesnesi basılmaz (SECURITY.md §13)
  const timestamp = new Date().toISOString();
  const userIdInfo = req.session && req.session.userId ? `user:${req.session.userId}` : 'misafir';
  const safeErrMessage = err && err.message ? err.message : 'bilinmeyen hata';
  console.error(`[HATA] ${timestamp} ${req.method} ${req.originalUrl} -> ${statusCode} (${userIdInfo}): ${safeErrMessage}`);

  if (statusCode >= 500 && process.env.NODE_ENV !== 'production' && err && err.stack) {
    console.error(err.stack);
  }

  if (statusCode === 404) {
    return res.status(404).render('errors/404', {
      pageTitle: 'Sayfa Bulunamadı',
      message: userMessage,
    });
  }

  if (
    statusCode === 401 ||
    statusCode === 403 ||
    statusCode === 409 ||
    statusCode === 413 ||
    statusCode === 429
  ) {
    return res.status(statusCode).render('errors/403', {
      pageTitle: statusCode === 401 ? 'Giriş Gerekli' : 'İşlem Reddedildi',
      message: userMessage,
    });
  }

  // 500 ve diğer beklenmeyen durumlar: iç hata mesajı şablona gönderilmez
  return res.status(500).render('errors/500', {
    pageTitle: 'Sunucu Hatası',
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
