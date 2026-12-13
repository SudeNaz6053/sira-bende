'use strict';

const bcrypt = require('bcryptjs');
const { validationResult } = require('express-validator');
const { User } = require('../models');
const { setFlash } = require('../utils/flash');
const { getSafeRedirectUrl } = require('../utils/safeRedirect');
const {
  SESSION_COOKIE_NAME,
  SESSION_COOKIE_CLEAR_OPTIONS,
} = require('../middleware/auth');
const { removeOnlineSession } = require('../middleware/visitorTracker');

const REGISTER_SALT_ROUNDS = 12;
const REMEMBER_ME_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 gün
const INVALID_CREDENTIALS_MESSAGE = 'E-posta veya şifre hatalı.';

// Zamanlama saldırısı (timing attack) önlemi:
// Modül yüklenirken asenkron olarak bir kez sahte bcrypt hash'i üretilir (hashSync kullanılmaz).
// Kullanıcı bulunamadığında veya pasif olduğunda da bcrypt.compare çalıştırılarak yanıt süresi eşitlenir.
const dummyPasswordHashPromise = bcrypt.hash('sira-bende-sahte', REGISTER_SALT_ROUNDS);

/**
 * User kaydından arayüzde ve session'da kullanılacak tam adı üretir.
 */
function formatUserDisplayName(user) {
  const parts = [user.firstName, user.lastName]
    .map((part) => (typeof part === 'string' ? part.trim() : ''))
    .filter(Boolean);

  return parts.join(' ') || 'Kullanıcı';
}

/**
 * express-validator sonuçlarını { alanAdi: 'ilk hata mesajı' } nesnesine dönüştürür.
 */
function collectFieldErrors(req) {
  const result = validationResult(req);
  if (result.isEmpty()) {
    return null;
  }

  const errors = {};
  for (const err of result.array()) {
    const key = err.path || 'general';
    if (!errors[key]) {
      errors[key] = err.msg;
    }
  }
  return errors;
}

/**
 * Oturum sabitleme (Session Fixation) saldırısına karşı önce req.session.regenerate() çağırır,
 * ardından session'a YALNIZCA userId, role ve name yazar (SECURITY.md §3, V36) ve kaydeder.
 */
function establishAuthenticatedSession(req, user, welcomeFlashMessage, rememberMe) {
  const displayName = formatUserDisplayName(user);

  return new Promise((resolve, reject) => {
    req.session.regenerate((regenErr) => {
      if (regenErr) {
        return reject(regenErr);
      }

      req.session.userId = user.id;
      req.session.role = user.role;
      req.session.name = displayName;
      req.session.avatar = user.avatar || null; // yalnızca dosya adı; hassas değil

      // "Beni hatırla" (yalnızca girişte; rememberMe === undefined ise çerez ayarına dokunulmaz).
      // Yalnızca maxAge/expires değişir; httpOnly, sameSite ve secure ayarları aynen kalır.
      if (rememberMe === true) {
        req.session.cookie.maxAge = REMEMBER_ME_MAX_AGE_MS; // 7 gün
      } else if (rememberMe === false) {
        req.session.cookie.expires = false; // tarayıcı kapanınca biten oturum çerezi
      }

      if (welcomeFlashMessage) {
        setFlash(req, 'success', welcomeFlashMessage);
      }

      return req.session.save((saveErr) => {
        if (saveErr) {
          return reject(saveErr);
        }
        return resolve(displayName);
      });
    });
  });
}

/**
 * GET /kayit
 */
async function getRegisterPage(req, res) {
  return res.render('auth/kayit', {
    pageTitle: 'Kayıt Ol',
    errors: {},
    formData: {
      firstName: '',
      lastName: '',
      email: '',
    },
  });
}

/**
 * POST /kayit
 */
async function postRegister(req, res) {
  const preservedFirstName =
    req.body && typeof req.body.firstName === 'string'
      ? req.body.firstName.trim().replace(/\s+/g, ' ')
      : '';
  const preservedLastName =
    req.body && typeof req.body.lastName === 'string'
      ? req.body.lastName.trim().replace(/\s+/g, ' ')
      : '';
  const preservedEmail =
    req.body && typeof req.body.email === 'string'
      ? req.body.email.trim().toLowerCase()
      : '';

  const preservedFormData = {
    firstName: preservedFirstName,
    lastName: preservedLastName,
    email: preservedEmail,
  };

  const fieldErrors = collectFieldErrors(req);
  if (fieldErrors) {
    return res.status(422).render('auth/kayit', {
      pageTitle: 'Kayıt Ol',
      errors: fieldErrors,
      formData: preservedFormData,
    });
  }

  const existingUser = await User.findOne({
    where: { email: preservedEmail },
    attributes: ['id'],
  });

  if (existingUser) {
    return res.status(409).render('auth/kayit', {
      pageTitle: 'Kayıt Ol',
      errors: {
        email: 'Bu e-posta ile kayıtlı bir hesap var.',
      },
      formData: preservedFormData,
    });
  }

  // Asenkron bcrypt hash (salt rounds: 12 — hashSync kesinlikle kullanılmaz, SECURITY.md §2)
  const passwordHash = await bcrypt.hash(req.body.password, REGISTER_SALT_ROUNDS);

  // Toplu alan atama (mass assignment) engeli: req.body doğrudan verilmez; role her zaman 'user'
  let createdUser;
  try {
    createdUser = await User.create({
      firstName: preservedFirstName,
      lastName: preservedLastName,
      email: preservedEmail,
      passwordHash,
      role: 'user',
      isActive: true,
    });
  } catch (err) {
    if (err && err.name === 'SequelizeUniqueConstraintError') {
      return res.status(409).render('auth/kayit', {
        pageTitle: 'Kayıt Ol',
        errors: {
          email: 'Bu e-posta ile kayıtlı bir hesap var.',
        },
        formData: preservedFormData,
      });
    }
    throw err;
  }

  const displayName = formatUserDisplayName(createdUser);
  await establishAuthenticatedSession(
    req,
    createdUser,
    `Hoş geldin, ${displayName}!`
  );

  return res.redirect('/');
}

/**
 * GET /giris
 */
async function getLoginPage(req, res) {
  const safeUrl = getSafeRedirectUrl(req.query && req.query.url);

  return res.render('auth/giris', {
    pageTitle: 'Giriş Yap',
    errors: {},
    formData: {
      email: '',
      url: safeUrl,
    },
  });
}

/**
 * POST /giris
 */
async function postLogin(req, res) {
  const rawReturnUrl =
    (req.body && req.body.url) || (req.query && req.query.url) || '/';
  const safeUrl = getSafeRedirectUrl(rawReturnUrl);
  const preservedEmail =
    req.body && typeof req.body.email === 'string'
      ? req.body.email.trim().toLowerCase()
      : '';

  const fieldErrors = collectFieldErrors(req);
  if (fieldErrors) {
    return res.status(422).render('auth/giris', {
      pageTitle: 'Giriş Yap',
      errors: fieldErrors,
      formData: {
        email: preservedEmail,
        url: safeUrl,
      },
    });
  }

  const user = await User.scope('withPassword').findOne({
    where: { email: preservedEmail },
  });

  // Kullanıcı yoksa veya pasifse dahi bcrypt.compare mutlaka çalışır (zamanlama farkını kapatır)
  const hashToCompare = user ? user.passwordHash : await dummyPasswordHashPromise;
  const isPasswordValid = await bcrypt.compare(req.body.password, hashToCompare);

  // Kullanıcı yoksa, pasifse veya şifre yanlışsa aynı mesaj verilir (kullanıcı sızdırma engeli — SECURITY.md §9)
  if (!user || !user.isActive || !isPasswordValid) {
    return res.status(401).render('auth/giris', {
      pageTitle: 'Giriş Yap',
      errors: {
        general: INVALID_CREDENTIALS_MESSAGE,
      },
      formData: {
        email: preservedEmail,
        url: safeUrl,
      },
    });
  }

  const displayName = formatUserDisplayName(user);
  await establishAuthenticatedSession(
    req,
    user,
    `Tekrar hoş geldin, ${displayName}!`,
    // Yalnızca tam olarak "on" değeri kabul edilir; başka her şey işaretsiz sayılır
    req.body && req.body.rememberMe === 'on'
  );

  return res.redirect(safeUrl);
}

/**
 * POST /cikis (CSRF korumalı; GET ile çıkış yoktur — SECURITY.md §1, §3, §4)
 */
async function postLogout(req, res, next) {
  await removeOnlineSession(req);

  if (!req.session) {
    res.clearCookie(SESSION_COOKIE_NAME, SESSION_COOKIE_CLEAR_OPTIONS);
    return res.redirect('/?cikis=1');
  }

  return req.session.destroy((err) => {
    if (err) {
      return next(err);
    }
    res.clearCookie(SESSION_COOKIE_NAME, SESSION_COOKIE_CLEAR_OPTIONS);
    return res.redirect('/?cikis=1');
  });
}

module.exports = {
  getRegisterPage,
  postRegister,
  getLoginPage,
  postLogin,
  postLogout,
};
