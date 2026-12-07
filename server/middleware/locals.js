'use strict';

/**
 * Her EJS şablonuna ortak değişkenleri hazırlar (ARCHITECTURE.md §7, UI_GUIDELINES.md).
 * Session, flash, CSRF ve sayaç adımları eklendikçe buradaki değerler otomatik dolar;
 * henüz bağlı olmayan adımlarda şablonların hata vermemesi için güvenli varsayılanlar atanır.
 */
function localsMiddleware(req, res, next) {
  // Oturum açmış kullanıcı bilgisi (yalnızca userId, role, name taşır — V36)
  if (req.session && req.session.userId) {
    res.locals.currentUser = {
      id: req.session.userId,
      role: req.session.role,
      name: req.session.name,
    };
  } else {
    res.locals.currentUser = null;
  }

  // Tek kullanımlık bildirim mesajı (flash -> Bootstrap toast)
  if (req.session && req.session.flash) {
    res.locals.flash = req.session.flash;
    delete req.session.flash;
  } else {
    res.locals.flash = null;
  }

  // CSRF token alanı (csurf bağlandığında req.csrfToken() üzerinden doldurulacak)
  res.locals.csrfToken = '';

  // Footer sayaçları için güvenli başlangıç değerleri (Gün 3'te veritabanından dolacak)
  res.locals.stats = res.locals.stats || {
    todayVisitors: 0,
    totalVisitors: 0,
    onlineTotal: 0,
    onlineMembers: 0,
    onlineGuests: 0,
  };

  next();
}

module.exports = localsMiddleware;
