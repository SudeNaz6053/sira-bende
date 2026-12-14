'use strict';

const { GalleryImage } = require('../models');
const AppError = require('../utils/AppError');
const { setFlash } = require('../utils/flash');
const { formatDateTr } = require('../utils/taskHelpers');
const { collectFieldErrors, parsePositiveId } = require('../utils/validation');
const {
  saveUploadedFile,
  deleteStoredFile,
  buildPublicUrl,
} = require('../middleware/upload');

const PAGE_SIZE = 24;
const GALLERY_URL_PREFIX = '/uploads/gallery/';

/** Kayıttaki imagePath'ten ('/uploads/gallery/<uuid>.jpg') diskteki dosya adını ayırır. */
function fileNameOf(image) {
  return typeof image.imagePath === 'string' ? image.imagePath.slice(GALLERY_URL_PREFIX.length) : '';
}

/** Şablonun kullanacağı sade nesne (yükleyenin e-postası vb. taşınmaz). */
function toView(image) {
  const title = image.title || 'Galeri görseli';
  return {
    id: image.id,
    title,
    description: image.description || '',
    url: buildPublicUrl('gallery', fileNameOf(image)),
    dateFormatted: formatDateTr(image.createdAt),
  };
}

/** Form gövdesinden YALNIZCA başlık ve açıklama alınır (mass assignment engeli). */
function extractFormFields(body) {
  const safe = body && typeof body === 'object' ? body : {};
  return {
    title: typeof safe.title === 'string' ? safe.title.replace(/\s+/g, ' ').trim() : '',
    description: typeof safe.description === 'string' ? safe.description.replace(/\r\n?/g, '\n').trim() : '',
  };
}

/* ======================== HERKESE AÇIK ======================== */

/**
 * GET /galeri — görseller en yeni üstte, sayfa başı 24.
 * ?sayfa=N yalnızca pozitif tam sayı kabul edilir; geçersizse 1 olur.
 */
async function listPublicGallery(req, res) {
  const rawPage = typeof req.query.sayfa === 'string' ? req.query.sayfa : '';
  let page = /^[1-9]\d{0,5}$/.test(rawPage) ? Number(rawPage) : 1;

  const total = await GalleryImage.count();
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  if (page > totalPages) {
    page = totalPages;
  }

  const rows = await GalleryImage.findAll({
    attributes: ['id', 'title', 'description', 'imagePath', 'createdAt'],
    order: [
      ['createdAt', 'DESC'],
      ['id', 'DESC'],
    ],
    limit: PAGE_SIZE,
    offset: (page - 1) * PAGE_SIZE,
  });

  return res.render('gallery/index', {
    pageTitle: 'Galeri',
    images: rows.map(toView).filter((img) => Boolean(img.url)),
    page,
    totalPages,
    total,
    pageScripts: ['/static/js/gallery.js'],
  });
}

/* ============================ ADMIN ============================ */

async function loadAdminList() {
  const rows = await GalleryImage.findAll({
    attributes: ['id', 'title', 'description', 'imagePath', 'createdAt'],
    order: [
      ['createdAt', 'DESC'],
      ['id', 'DESC'],
    ],
  });
  return rows.map(toView);
}

/** GET /admin/galeri */
async function adminListGallery(req, res) {
  return res.render('admin/gallery/index', {
    pageTitle: 'Galeriyi Yönet',
    images: await loadAdminList(),
    errors: {},
    formData: { title: '', description: '' },
  });
}

/**
 * POST /admin/galeri — görsel yükle.
 * Zincir: isAuth/isAdmin -> uploadLimiter -> multer(bellek) -> magic bytes -> CSRF -> validator -> bu fonksiyon.
 * Yükleyen (userId) session'dan alınır; dosya adı sunucuda UUID ile üretilir.
 */
async function adminCreateGalleryImage(req, res) {
  const formData = extractFormFields(req.body);
  const errors = collectFieldErrors(req) || {};

  if (req.uploadError) {
    errors.image = req.uploadError;
  } else if (!req.file) {
    errors.image = 'Lütfen bir görsel seç.';
  }

  if (Object.keys(errors).length > 0) {
    return res.status(422).render('admin/gallery/index', {
      pageTitle: 'Galeriyi Yönet',
      images: await loadAdminList(),
      errors,
      formData,
    });
  }

  // Doğrulama geçti: dosya ancak şimdi diske yazılır
  const fileName = await saveUploadedFile('gallery', req.file);
  try {
    await GalleryImage.create({
      userId: req.session.userId,
      title: formData.title,
      description: formData.description || null,
      imagePath: buildPublicUrl('gallery', fileName),
    });
  } catch (err) {
    // Veritabanı hatasında yetim dosya kalmasın
    await deleteStoredFile('gallery', fileName);
    throw err;
  }

  setFlash(req, 'success', `"${formData.title}" galeriye eklendi.`);
  return res.redirect('/admin/galeri');
}

/** POST /admin/galeri/:id/sil — kayıt ve dosya silinir. */
async function adminDeleteGalleryImage(req, res) {
  const id = parsePositiveId(req.params.id);
  const image = id ? await GalleryImage.findByPk(id) : null;
  if (!image) {
    throw new AppError('Görsel bulunamadı.', 404);
  }

  const title = image.title || 'Görsel';
  const fileName = fileNameOf(image);
  await image.destroy();
  // Dosya yolu veritabanındaki kayıttan üretilir; istemciden gelen hiçbir değer kullanılmaz
  await deleteStoredFile('gallery', fileName);

  setFlash(req, 'success', `"${title}" galeriden silindi.`);
  return res.redirect('/admin/galeri');
}

module.exports = {
  listPublicGallery,
  adminListGallery,
  adminCreateGalleryImage,
  adminDeleteGalleryImage,
};
