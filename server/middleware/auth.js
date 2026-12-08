'use strict';

const { User } = require('../models');
const AppError = require('../utils/AppError');
const { removeOnlineSession } = require('./visitorTracker');

const SESSION_COOKIE_NAME = 'sb.sid';
const SESSION_COOKIE_CLEAR_OPTIONS = {
  path: '/',
  httpOnly: true,
  sameSite: 'lax',
  secure: false, // Yerel geliştirmede HTTP; canlıda (HTTPS) true
};

/**
 * Korumalı rotalarda oturum ve aktif hesap kontrolü (SECURITY.md §3, §5).
 * - Oturum yoksa: GET isteklerinde /giris?url=<encodeURIComponent(req.originalUrl)> adresine yönlendirir;
 *   GET dışı isteklerde 401 AppError fırlatır.
 * - Kullanıcı veritabanında pasifleştirilmişse (is_active = false) açık oturumu sonlandırır.
 */
async function isAuth(req, res, next) {
  if (!req.session || !req.session.userId) {
    if (req.method === 'GET') {
      const returnUrl = encodeURIComponent(req.originalUrl || '/');
      return res.redirect(`/giris?url=${returnUrl}`);
    }
    return next(new AppError('Bu işlemi yapmak için giriş yapmanız gerekiyor.', 401));
  }

  const activeUser = await User.findByPk(req.session.userId, {
    attributes: ['id', 'role', 'isActive'],
  });

  if (!activeUser || !activeUser.isActive) {
    await removeOnlineSession(req);
    return req.session.destroy(() => {
      res.clearCookie(SESSION_COOKIE_NAME, SESSION_COOKIE_CLEAR_OPTIONS);
      if (req.method === 'GET') {
        return res.redirect('/giris');
      }
      return next(new AppError('Hesabınız pasif durumda veya oturumunuz sona erdi.', 403));
    });
  }

  // Oturumdaki rol bilgisini veritabanıyla güncel tut
  req.session.role = activeUser.role;
  return next();
}

/**
 * Yalnızca giriş yapmamış ziyaretçilere açık sayfalar (/giris, /kayit) için koruma.
 * Giriş yapmış kullanıcı gelirse ana sayfaya ("/") yönlendirir.
 */
function isGuest(req, res, next) {
  if (req.session && req.session.userId) {
    return res.redirect('/');
  }
  return next();
}

/**
 * Platform yöneticisi kontrolü (SECURITY.md §5).
 * isAuth middleware'inden sonra çalışır; role 'admin' değilse 403 döner.
 */
function isAdmin(req, res, next) {
  if (!req.session || !req.session.userId || req.session.role !== 'admin') {
    return next(new AppError('Bu sayfayı görüntüleme yetkiniz bulunmuyor.', 403));
  }
  return next();
}

module.exports = {
  isAuth,
  isGuest,
  isAdmin,
  SESSION_COOKIE_NAME,
  SESSION_COOKIE_CLEAR_OPTIONS,
};
