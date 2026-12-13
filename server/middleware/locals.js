'use strict';

const { buildPublicUrl } = require('./upload');

/**
 * Kullanıcı adından en fazla 2 harflik baş harf üretir (örn. "Sude Naz" -> "SN").
 */
function buildInitials(fullName) {
  if (!fullName || typeof fullName !== 'string') {
    return 'SB';
  }
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return 'SB';
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toLocaleUpperCase('tr-TR');
  }
  return (parts[0][0] + parts[parts.length - 1][0]).toLocaleUpperCase('tr-TR');
}

/**
 * user.id'ye göre 8'li üye imza paletinden deterministik sıra numarası (1..8) döner.
 */
function pickMemberColorIndex(userId) {
  const num = Number(userId);
  if (!Number.isInteger(num) || num < 1) {
    return 3;
  }
  return ((num - 1) % 8) + 1;
}

/**
 * Şablon değişkenlerini (res.locals) veritabanına sorgu atmadan session üzerinden doldurur.
 * Hata yakalayıcı (errorHandler) da localsMiddleware'den önce tetiklenirse bu yardımcıyı kullanır.
 */
function populateTemplateLocals(req, res) {
  res.locals.currentPath = (req && req.path) || '/';

  // Oturum açmış kullanıcı bilgisi (session yalnızca userId, role, name taşır — V36)
  // Her istekte veritabanına gereksiz sorgu atılmaz (A8).
  if (req && req.session && req.session.userId) {
    res.locals.currentUser = {
      id: req.session.userId,
      role: req.session.role,
      name: req.session.name,
      initials: buildInitials(req.session.name),
      colorIndex: pickMemberColorIndex(req.session.userId),
      avatarUrl: buildPublicUrl('avatar', req.session.avatar),
    };
  } else {
    res.locals.currentUser = null;
  }

  // Tek kullanımlık bildirim mesajı (flash -> Bootstrap toast)
  if (typeof res.locals.flash === 'undefined') {
    if (req && req.session && req.session.flash) {
      res.locals.flash = req.session.flash;
      delete req.session.flash;
    } else if (
      req &&
      req.method === 'GET' &&
      req.query &&
      req.query.cikis === '1' &&
      !(req.session && req.session.userId)
    ) {
      // Çıkışta session silindiği için /?cikis=1 parametresiyle güvenli çıkış bildirimi gösterilir (A7)
      res.locals.flash = {
        type: 'success',
        message: 'Güvenli şekilde çıkış yaptın.',
      };
    } else {
      res.locals.flash = null;
    }
  }

  // CSRF token (csurf middleware'inden gelir)
  if (typeof res.locals.csrfToken === 'undefined') {
    if (req && typeof req.csrfToken === 'function') {
      try {
        res.locals.csrfToken = req.csrfToken();
      } catch (_err) {
        res.locals.csrfToken = '';
      }
    } else {
      res.locals.csrfToken = '';
    }
  }

  // Yan menü "Bugün X görevin var" kartı için varsayılan güvenli değerler
  res.locals.sidebarTasks = res.locals.sidebarTasks || {
    todayCount: 0,
    overdueCount: 0,
  };

  // Footer sayaçları için önbellekteki son değer veya güvenli sıfır başlangıç değeri
  if (!res.locals.stats) {
    try {
      const { getLastCachedStatsSnapshot } = require('./visitorTracker');
      res.locals.stats = getLastCachedStatsSnapshot();
    } catch (_err) {
      res.locals.stats = {
        todayVisitors: 0,
        totalVisitors: 0,
        onlineTotal: 0,
        onlineMembers: 0,
        onlineGuests: 0,
      };
    }
  }
}

/**
 * Her EJS şablonuna ortak değişkenleri hazırlar (ARCHITECTURE.md §7, UI_GUIDELINES.md).
 * Giriş yapmış kullanıcının GET sayfa isteklerinde yan menü görev özetini doldurur.
 */
async function localsMiddleware(req, res, next) {
  populateTemplateLocals(req, res);

  if (req && req.method === 'GET' && req.session && req.session.userId) {
    try {
      const { getSidebarTaskSummary } = require('../services/dashboardService');
      res.locals.sidebarTasks = await getSidebarTaskSummary(req.session.userId);
    } catch (_err) {
      // Yan menü özet sorgusu hata üretirse sayfanın kendisini engelleme
    }
  }

  return next();
}

localsMiddleware.populateTemplateLocals = populateTemplateLocals;
localsMiddleware.buildInitials = buildInitials;
localsMiddleware.pickMemberColorIndex = pickMemberColorIndex;

module.exports = localsMiddleware;
