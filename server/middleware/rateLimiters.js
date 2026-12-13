'use strict';

const rateLimit = require('express-rate-limit');
const AppError = require('../utils/AppError');
const { getSafeRedirectUrl } = require('../utils/safeRedirect');

/**
 * POST /giris rotası için kaba kuvvet (brute-force) koruması (SECURITY.md §9, V40).
 * 15 dakikada en fazla 10 giriş denemesine izin verir; aşılırsa 429 durum kodu ve Türkçe uyarı döner.
 */
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 dakika
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    const rateLimitMessage = 'Çok fazla deneme yaptın, 15 dakika sonra tekrar dene.';
    const safeUrl = getSafeRedirectUrl(req.body && req.body.url);
    const preservedEmail =
      req.body && typeof req.body.email === 'string'
        ? req.body.email.trim().slice(0, 255)
        : '';

    res.locals.flash = {
      type: 'error',
      message: rateLimitMessage,
    };

    return res.status(429).render('auth/giris', {
      pageTitle: 'Giriş Yap',
      errors: {
        general: rateLimitMessage,
      },
      formData: {
        email: preservedEmail,
        url: safeUrl,
      },
    });
  },
});

/**
 * POST /kayit rotası için kötüye kullanım ve e-posta yoklama koruması (SECURITY.md §9).
 * Aynı IP'den 15 dakikada en fazla 5 kayıt denemesine izin verir; aşılırsa 429 döner.
 */
const registerLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 dakika
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    const rateLimitMessage = 'Çok fazla kayıt denemesi yaptın, 15 dakika sonra tekrar dene.';
    const preservedFirstName =
      req.body && typeof req.body.firstName === 'string'
        ? req.body.firstName.trim().slice(0, 50)
        : '';
    const preservedLastName =
      req.body && typeof req.body.lastName === 'string'
        ? req.body.lastName.trim().slice(0, 50)
        : '';
    const preservedEmail =
      req.body && typeof req.body.email === 'string'
        ? req.body.email.trim().toLowerCase().slice(0, 255)
        : '';

    res.locals.flash = {
      type: 'error',
      message: rateLimitMessage,
    };

    return res.status(429).render('auth/kayit', {
      pageTitle: 'Kayıt Ol',
      errors: {
        general: rateLimitMessage,
      },
      formData: {
        firstName: preservedFirstName,
        lastName: preservedLastName,
        email: preservedEmail,
      },
    });
  },
});

/**
 * POST /sorular/sor rotası için spam koruması (Gün 7).
 * 15 dakikada en fazla 5 soru gönderimine izin verir; aşılırsa 429 durum kodu ve Türkçe mesaj döner.
 */
const questionLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 dakika
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    const rateLimitMessage = 'Çok fazla soru gönderdin, 15 dakika sonra tekrar dene.';
    const preservedTitle =
      req.body && typeof req.body.title === 'string'
        ? req.body.title.replace(/\s+/g, ' ').trim().slice(0, 150)
        : '';
    const preservedContent =
      req.body && typeof req.body.content === 'string'
        ? req.body.content.replace(/\r\n?/g, '\n').trim().slice(0, 3000)
        : '';

    res.locals.flash = {
      type: 'error',
      message: rateLimitMessage,
    };

    return res.status(429).render('questions/form', {
      pageTitle: 'Soru Sor',
      errors: {
        general: rateLimitMessage,
      },
      formData: {
        title: preservedTitle,
        content: preservedContent,
      },
    });
  },
});

/**
 * POST /sorular/:slug/cevap rotası için spam koruması (Gün 7).
 * 15 dakikada en fazla 15 cevap gönderimine izin verir; aşılırsa 429 durum kodu ve Türkçe mesaj döner.
 */
const answerLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 dakika
  limit: 15,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res, next) => {
    return next(
      new AppError('Çok fazla cevap gönderdin, 15 dakika sonra tekrar dene.', 429)
    );
  },
});

/**
 * Dosya yükleme rotaları için kötüye kullanım koruması (Gün 6).
 * Giriş yapmış kullanıcı başına değil IP başına 15 dakikada en fazla 30 yükleme isteği; aşılırsa 429.
 * multer'dan ÖNCE çalışır, böylece sınır aşılınca dosya belleğe hiç alınmaz.
 */
const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 dakika
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res, next) => {
    return next(
      new AppError('Çok fazla dosya yükleme denemesi yaptın, 15 dakika sonra tekrar dene.', 429)
    );
  },
});

/**
 * POST /profil/sifre için kaba kuvvet koruması (Gün 6).
 * Oturum açmış kullanıcı başına 15 dakikada en fazla 5 deneme (mevcut şifreyi tahmin etmeyi zorlaştırır).
 */
const passwordChangeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 dakika
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => `pwd-user-${req.session && req.session.userId ? req.session.userId : 'anon'}`,
  handler: (req, res, next) => {
    return next(
      new AppError('Çok fazla şifre değiştirme denemesi yaptın, 15 dakika sonra tekrar dene.', 429)
    );
  },
});

module.exports = {
  passwordChangeLimiter,
  uploadLimiter,
  loginLimiter,
  registerLimiter,
  questionLimiter,
  answerLimiter,
};
