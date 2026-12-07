'use strict';

const csrf = require('csurf');

/**
 * Session tabanlı CSRF koruması (SECURITY.md §4, V38).
 * cookie: false -> Gizli anahtar ayrı bir cookie'de değil, doğrudan sunucudaki req.session içinde tutulur.
 * Varsayılan olarak GET, HEAD ve OPTIONS dışındaki bütün isteklerde (POST, PUT, DELETE, PATCH)
 * geçerli _csrf token'ı zorunludur; aksi halde EBADCSRFTOKEN hatası üretilir ve errorHandler 403 döner.
 *
 * Not: İleride (Gün 5 ve Gün 6) multer ile multipart/form-data dosya yükleme rotaları eklendiğinde
 * ilgili rotalarda upload -> csrfProtection sırası uygulanacaktır (SECURITY.md §4, §11).
 */
const csrfProtection = csrf({ cookie: false });

module.exports = {
  csrfProtection,
};
