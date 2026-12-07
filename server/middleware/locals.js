'use strict';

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
 * Her EJS şablonuna ortak değişkenleri hazırlar (ARCHITECTURE.md §7, UI_GUIDELINES.md).
 * Session, flash, CSRF ve sayaç adımları eklendikçe buradaki değerler otomatik dolar;
 * henüz bağlı olmayan adımlarda şablonların hata vermemesi için güvenli varsayılanlar atanır.
 */
function localsMiddleware(req, res, next) {
  // Aktif menü vurgusu için mevcut sayfa yolu
  res.locals.currentPath = req.path || '/';

  // Oturum açmış kullanıcı bilgisi (session yalnızca userId, role, name taşır — V36)
  if (req.session && req.session.userId) {
    res.locals.currentUser = {
      id: req.session.userId,
      role: req.session.role,
      name: req.session.name,
      initials: buildInitials(req.session.name),
      colorIndex: pickMemberColorIndex(req.session.userId),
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

  // Footer sayaçları için güvenli başlangıç değerleri (Gün 4'te veritabanından dolacak)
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
