'use strict';

const csrf = require('csurf');

/**
 * Session tabanlı CSRF koruması (SECURITY.md §4, V38).
 * cookie: false -> Gizli anahtar ayrı bir cookie'de değil, doğrudan sunucudaki req.session içinde tutulur.
 * Varsayılan olarak GET, HEAD ve OPTIONS dışındaki bütün isteklerde (POST, PUT, DELETE, PATCH)
 * geçerli _csrf token'ı zorunludur; aksi halde EBADCSRFTOKEN hatası üretilir ve errorHandler 403 döner.
 */
const csrfProtection = csrf({ cookie: false });

/**
 * Multipart (dosya yükleme) rotaları: token form gövdesindedir ve gövde multer çözülmeden okunamaz.
 * Bu yüzden YALNIZCA aşağıdaki POST adreslerinde genel csurf atlanır; bu rotalar kendi zincirlerinde
 * multer'dan SONRA csurf çalıştırır (server/middleware/upload.js -> handleUpload).
 * Yeni bir yükleme rotası eklenirse hem buraya yazılır hem rotada handleUpload kullanılır.
 * Tam eşleşme kullanılır: listede olmayan (ör. sonu "/" ile biten) adresler genel csurf'e takılır ve reddedilir.
 */
const MULTIPART_POST_PATHS = new Set(['/admin/galeri', '/profil/fotograf']);

function csrfUnlessMultipart(req, res, next) {
  if (req.method === 'POST' && MULTIPART_POST_PATHS.has(req.path)) {
    return next();
  }
  return csrfProtection(req, res, next);
}

module.exports = {
  csrfProtection,
  csrfUnlessMultipart,
};
