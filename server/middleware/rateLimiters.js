'use strict';

const rateLimit = require('express-rate-limit');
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

module.exports = {
  loginLimiter,
};
