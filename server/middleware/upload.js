'use strict';

// Dosya yükleme güvenliği — TEK YER (SECURITY.md §11, G6, V48).
// Galeri görseli ve profil fotoğrafı yüklemeleri bu dosyadaki kurallardan geçer.
//
// Akış (route'larda): isAuth/isAdmin -> uploadLimiter -> receiveUpload (multer, bellekte)
//                     -> csrf (multer'dan SONRA) -> controller (saveUploadedFile ile diske yazar)

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const csrf = require('csurf');

// Yüklemelerin herkese açık kök klasörü (app.js bunu /uploads adresiyle sunar)
const UPLOAD_ROOT = path.resolve(__dirname, '..', '..', 'uploads', 'public');

// Yükleme türleri: klasör, boyut sınırı ve herkese açık URL öneki
const KINDS = Object.freeze({
  gallery: {
    dirName: 'gallery',
    maxBytes: 3 * 1024 * 1024,
    maxLabel: '3 MB',
    urlPrefix: '/uploads/gallery/',
  },
  avatar: {
    dirName: 'avatars',
    maxBytes: 1 * 1024 * 1024,
    maxLabel: '1 MB',
    urlPrefix: '/uploads/avatars/',
  },
});

// İzin verilen türler (SVG, GIF vb. yok). Uzantı ve MIME birbiriyle ve magic bytes ile uyuşmalı.
const IMAGE_TYPES = Object.freeze({
  jpeg: { ext: '.jpg', inputExts: ['.jpg', '.jpeg'], mimes: ['image/jpeg'] },
  png: { ext: '.png', inputExts: ['.png'], mimes: ['image/png'] },
  webp: { ext: '.webp', inputExts: ['.webp'], mimes: ['image/webp'] },
});

const TYPE_ERROR_MESSAGE = 'Yalnızca JPG, PNG veya WEBP görseli yükleyebilirsin.';

// Diskteki dosya adı biçimi: UUID + doğrulanmış uzantı (silerken de bu biçim aranır)
const STORED_NAME_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$/;

/** Kullanıcıya gösterilecek Türkçe yükleme hatası. */
class UploadError extends Error {
  constructor(message) {
    super(message);
    this.name = 'UploadError';
  }
}

/**
 * Dosyanın İLK BAYTLARINA bakarak gerçek türünü bulur (tarayıcının bildirdiği MIME'a güvenilmez).
 * JPEG: FF D8 FF | PNG: 89 50 4E 47 0D 0A 1A 0A | WEBP: "RIFF" .... "WEBP"
 */
function detectImageType(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) {
    return null;
  }
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'jpeg';
  }
  const pngSignature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (pngSignature.every((byte, i) => buffer[i] === byte)) {
    return 'png';
  }
  if (
    buffer.toString('latin1', 0, 4) === 'RIFF' &&
    buffer.toString('latin1', 8, 12) === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
}

/** Uzantıdan tür anahtarı bulur (yalnızca kontrol içindir; dosya adına ASLA yazılmaz). */
function findTypeByExtension(originalName) {
  const ext = path.extname(typeof originalName === 'string' ? originalName : '').toLowerCase();
  return Object.keys(IMAGE_TYPES).find((key) => IMAGE_TYPES[key].inputExts.includes(ext)) || null;
}

/** 1. katman (multer fileFilter): uzantı VE MIME birlikte izin listesinde olmalı. Dosya henüz okunmaz. */
function fileFilter(req, file, cb) {
  const typeKey = findTypeByExtension(file.originalname);
  if (!typeKey || !IMAGE_TYPES[typeKey].mimes.includes(file.mimetype)) {
    return cb(new UploadError(TYPE_ERROR_MESSAGE));
  }
  return cb(null, true);
}

/** multer / yükleme hatalarını Türkçe kullanıcı mesajına çevirir. */
function toUploadMessage(err, kind) {
  if (err instanceof UploadError) {
    return err.message;
  }
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return `Dosya çok büyük. En fazla ${KINDS[kind].maxLabel} olabilir.`;
    }
    if (err.code === 'LIMIT_UNEXPECTED_FILE' || err.code === 'LIMIT_FILE_COUNT') {
      return 'Yalnızca tek bir dosya yükleyebilirsin.';
    }
  }
  return 'Dosya yüklenemedi. Lütfen geçerli bir görsel seçip tekrar dene.';
}

/**
 * multer'ı çalıştırır (memoryStorage: dosya yalnızca RAM'de, diske YAZILMAZ),
 * ardından magic bytes kontrolünü yapar. Hata olursa req.uploadError'a Türkçe mesaj yazar
 * ve isteği DURDURMAZ: CSRF kontrolü hâlâ çalışmalıdır (sahte istek önce 403 almalı).
 */
function receiveUpload(kind, fieldName) {
  const config = KINDS[kind];
  const uploader = multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: config.maxBytes,
      files: 1,
      fields: 10,
      fieldSize: 20 * 1024,
      parts: 12,
    },
    fileFilter,
  }).single(fieldName);

  return (req, res, next) => {
    uploader(req, res, (err) => {
      req.uploadError = null;

      if (err) {
        req.file = undefined;
        req.uploadError = toUploadMessage(err, kind);
        return next();
      }

      if (req.file) {
        // 2. katman: gerçek içerik. Uzantı/MIME'ın söylediği tür ile baytların türü aynı olmalı.
        const detected = detectImageType(req.file.buffer);
        const declared = findTypeByExtension(req.file.originalname);
        if (!detected || detected !== declared) {
          req.file = undefined;
          req.uploadError = TYPE_ERROR_MESSAGE;
        }
      }
      return next();
    });
  };
}

/**
 * Yükleme rotaları için CSRF kontrolü. Genel csurf multipart gövdeyi okuyamaz (token form
 * gövdesindedir, multer çözmeden görünmez); bu yüzden bu rotalarda multer'dan SONRA çalışır.
 * Token yalnızca form GÖVDESİNDEN (_csrf) okunur; URL'deki (?_csrf=) token kabul edilmez.
 */
const csrfAfterUpload = csrf({
  cookie: false,
  value: (req) => (req.body && typeof req.body._csrf === 'string' ? req.body._csrf : ''),
});

/** CSRF geçince, hata durumunda yeniden çizilecek formlar için token'ı şablona verir. */
function exposeCsrfToken(req, res, next) {
  res.locals.csrfToken = req.csrfToken();
  return next();
}

/** Yükleme rotası için tek satırlık zincir: multer (bellek) -> magic bytes -> CSRF -> token. */
function handleUpload(kind, fieldName) {
  return [receiveUpload(kind, fieldName), csrfAfterUpload, exposeCsrfToken];
}

/** Bir türün klasörünün mutlak yolu. */
function getKindDir(kind) {
  return path.resolve(UPLOAD_ROOT, KINDS[kind].dirName);
}

/**
 * Bellekteki doğrulanmış dosyayı diske yazar. Ad: crypto.randomUUID() + doğrulanmış uzantı.
 * Orijinal dosya adı hiçbir yerde kullanılmaz. Dönen değer: diskteki dosya adı.
 */
async function saveUploadedFile(kind, file) {
  const typeKey = detectImageType(file.buffer);
  if (!typeKey) {
    throw new UploadError(TYPE_ERROR_MESSAGE);
  }

  const dir = getKindDir(kind);
  const fileName = `${crypto.randomUUID()}${IMAGE_TYPES[typeKey].ext}`;
  const target = path.resolve(dir, fileName);
  if (!target.startsWith(dir + path.sep)) {
    throw new Error('Geçersiz yükleme yolu.');
  }

  // flag 'wx': aynı ad varsa üzerine yazmaz (UUID çakışması pratikte imkânsız, yine de güvenli)
  await fs.promises.writeFile(target, file.buffer, { flag: 'wx' });
  return fileName;
}

/**
 * Kayıtlı dosyayı diskten siler. Yol veritabanındaki değerden üretilir, istemciden alınmaz.
 * path.basename + UUID deseni + path.resolve ile uploads klasörünün İÇİNDE olduğu doğrulanır
 * (path traversal engeli: "../../app.js" gibi değerler asla silinmez).
 */
async function deleteStoredFile(kind, storedValue) {
  if (typeof storedValue !== 'string' || storedValue === '') {
    return false;
  }

  const fileName = path.basename(storedValue);
  if (!STORED_NAME_PATTERN.test(fileName)) {
    return false;
  }

  const dir = getKindDir(kind);
  const target = path.resolve(dir, fileName);
  if (!target.startsWith(dir + path.sep) || !target.startsWith(UPLOAD_ROOT + path.sep)) {
    return false;
  }

  try {
    await fs.promises.unlink(target);
    return true;
  } catch (err) {
    // Dosya zaten yoksa sorun değil; diğer hatalarda yalnızca hata kodu loglanır (yol/ayrıntı yazılmaz)
    if (err && err.code !== 'ENOENT') {
      console.error(`[UYARI] Yüklenen dosya silinemedi (kod: ${err.code || 'bilinmiyor'}).`);
    }
    return false;
  }
}

/** Diskteki dosya adından herkese açık adres üretir (geçersiz ad için boş metin). */
function buildPublicUrl(kind, fileName) {
  if (typeof fileName !== 'string' || !STORED_NAME_PATTERN.test(fileName)) {
    return '';
  }
  return `${KINDS[kind].urlPrefix}${fileName}`;
}

module.exports = {
  UploadError,
  detectImageType,
  handleUpload,
  saveUploadedFile,
  deleteStoredFile,
  buildPublicUrl,
};
