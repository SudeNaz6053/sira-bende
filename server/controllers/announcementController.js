'use strict';

const { sequelize, Announcement, User } = require('../models');
const AppError = require('../utils/AppError');
const { setFlash } = require('../utils/flash');
const { generateUniqueSlug } = require('../utils/slug');
const { formatDateTr } = require('../utils/taskHelpers');
const {
  collectFieldErrors,
  parsePositiveId,
  makeExcerpt,
} = require('../utils/validation');

const PAGE_SIZE = 10;
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Duyuruyu şablonun kullanacağı sade nesneye çevirir (e-posta gibi alanlar taşınmaz).
 */
function toView(item, withExcerpt = false) {
  return {
    id: item.id,
    title: item.title,
    slug: item.slug,
    content: item.content,
    excerpt: withExcerpt ? makeExcerpt(item.content, 160) : '',
    isPublished: item.isPublished,
    dateFormatted: formatDateTr(item.createdAt),
    updatedFormatted: formatDateTr(item.updatedAt),
    authorName: item.author
      ? `${item.author.firstName} ${item.author.lastName}`.trim()
      : '',
  };
}

/**
 * Form gövdesinden YALNIZCA izin verilen alanları ayıklar (mass assignment engeli).
 * userId, slug, id gibi alanlar body'den asla alınmaz.
 */
function extractFormFields(body) {
  const safe = body && typeof body === 'object' ? body : {};
  return {
    title: typeof safe.title === 'string' ? safe.title.replace(/\s+/g, ' ').trim() : '',
    content: typeof safe.content === 'string' ? safe.content.replace(/\r\n?/g, '\n').trim() : '',
    isPublished: safe.isPublished === '1',
  };
}

/* ======================== HERKESE AÇIK SAYFALAR ======================== */

/**
 * GET /duyurular — yayınlanmış duyurular, en yeni üstte, sayfa başı 10.
 * ?sayfa=N yalnızca pozitif tam sayı kabul edilir; geçersizse 1 olur.
 */
async function listPublicAnnouncements(req, res) {
  const rawPage = typeof req.query.sayfa === 'string' ? req.query.sayfa : '';
  let page = /^[1-9]\d{0,5}$/.test(rawPage) ? Number(rawPage) : 1;

  const total = await Announcement.count({ where: { isPublished: true } });
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  if (page > totalPages) {
    page = totalPages;
  }

  const rows = await Announcement.findAll({
    where: { isPublished: true },
    order: [
      ['createdAt', 'DESC'],
      ['id', 'DESC'],
    ],
    limit: PAGE_SIZE,
    offset: (page - 1) * PAGE_SIZE,
  });

  return res.render('announcements/index', {
    pageTitle: 'Duyurular',
    announcements: rows.map((row) => toView(row, true)),
    page,
    totalPages,
    total,
  });
}

/**
 * Önizleme yetkisi: yalnızca ?onizleme=1 VE gerçekten aktif admin olan oturum.
 * Rol session'dan değil veritabanından doğrulanır (rol sonradan değişmiş olabilir).
 */
async function canPreviewDrafts(req) {
  if (req.query.onizleme !== '1' || !req.session || !req.session.userId) {
    return false;
  }
  const user = await User.findByPk(req.session.userId, {
    attributes: ['id', 'role', 'isActive'],
  });
  return Boolean(user && user.isActive && user.role === 'admin');
}

/**
 * GET /duyurular/:slug — duyuru detayı. Taslak ise (admin önizlemesi hariç) 404.
 */
async function showPublicAnnouncement(req, res) {
  const slug = typeof req.params.slug === 'string' ? req.params.slug : '';
  if (!SLUG_PATTERN.test(slug) || slug.length > 170) {
    throw new AppError('Sayfa bulunamadı.', 404);
  }

  const announcement = await Announcement.findOne({
    where: { slug },
    include: [
      {
        model: User,
        as: 'author',
        attributes: ['firstName', 'lastName'], // e-posta çekilmez (G7)
        required: false,
      },
    ],
  });

  const previewAllowed = announcement && !announcement.isPublished
    ? await canPreviewDrafts(req)
    : false;

  if (!announcement || (!announcement.isPublished && !previewAllowed)) {
    throw new AppError('Sayfa bulunamadı.', 404);
  }

  const others = await Announcement.findAll({
    where: { isPublished: true },
    attributes: ['id', 'title', 'slug', 'createdAt'],
    order: [
      ['createdAt', 'DESC'],
      ['id', 'DESC'],
    ],
    limit: 4,
  });

  return res.render('announcements/show', {
    pageTitle: announcement.title,
    announcement: toView(announcement),
    isPreview: !announcement.isPublished,
    otherAnnouncements: others
      .filter((item) => item.id !== announcement.id)
      .slice(0, 3)
      .map((item) => toView(item)),
  });
}

/* ============================ ADMIN YÖNETİMİ ============================ */

async function findAnnouncementOr404(rawId) {
  const id = parsePositiveId(rawId);
  if (!id) {
    throw new AppError('Duyuru bulunamadı.', 404);
  }
  const announcement = await Announcement.findByPk(id);
  if (!announcement) {
    throw new AppError('Duyuru bulunamadı.', 404);
  }
  return announcement;
}

/** GET /admin/duyurular */
async function adminListAnnouncements(req, res) {
  const rows = await Announcement.findAll({
    include: [
      {
        model: User,
        as: 'author',
        attributes: ['firstName', 'lastName'],
        required: false,
      },
    ],
    order: [
      ['createdAt', 'DESC'],
      ['id', 'DESC'],
    ],
  });

  return res.render('admin/announcements/index', {
    pageTitle: 'Duyuruları Yönet',
    announcements: rows.map((row) => toView(row)),
  });
}

/** GET /admin/duyurular/yeni */
function adminNewAnnouncementPage(req, res) {
  return res.render('admin/announcements/form', {
    pageTitle: 'Yeni Duyuru',
    mode: 'create',
    formAction: '/admin/duyurular',
    announcement: null,
    errors: {},
    formData: { title: '', content: '', isPublished: true },
  });
}

/**
 * POST /admin/duyurular — yeni duyuru.
 * Yazar (userId) session'dan, slug başlıktan sunucuda üretilir; ikisi de body'den alınmaz.
 */
async function adminCreateAnnouncement(req, res) {
  const formData = extractFormFields(req.body);
  const errors = collectFieldErrors(req);

  if (errors) {
    return res.status(422).render('admin/announcements/form', {
      pageTitle: 'Yeni Duyuru',
      mode: 'create',
      formAction: '/admin/duyurular',
      announcement: null,
      errors,
      formData,
    });
  }

  const created = await sequelize.transaction(async (transaction) => {
    // Çakışmada -2, -3... eklenir (slug.js, V4)
    const slug = await generateUniqueSlug(Announcement, formData.title, {
      transaction,
      fallback: 'duyuru',
    });

    return Announcement.create(
      {
        userId: req.session.userId,
        title: formData.title,
        slug,
        content: formData.content,
        isPublished: formData.isPublished,
      },
      { transaction }
    );
  });

  setFlash(
    req,
    'success',
    created.isPublished
      ? `"${created.title}" duyurusu yayınlandı.`
      : `"${created.title}" taslak olarak kaydedildi.`
  );
  return res.redirect('/admin/duyurular');
}

/** GET /admin/duyurular/:id/duzenle */
async function adminEditAnnouncementPage(req, res) {
  const announcement = await findAnnouncementOr404(req.params.id);

  return res.render('admin/announcements/form', {
    pageTitle: 'Duyuruyu Düzenle',
    mode: 'edit',
    formAction: `/admin/duyurular/${announcement.id}`,
    announcement: toView(announcement),
    errors: {},
    formData: {
      title: announcement.title,
      content: announcement.content,
      isPublished: announcement.isPublished,
    },
  });
}

/**
 * POST /admin/duyurular/:id — güncelle.
 * Slug SABİT kalır (paylaşılmış bağlantılar ve arama motoru kayıtları bozulmasın).
 */
async function adminUpdateAnnouncement(req, res) {
  const announcement = await findAnnouncementOr404(req.params.id);
  const formData = extractFormFields(req.body);
  const errors = collectFieldErrors(req);

  if (errors) {
    return res.status(422).render('admin/announcements/form', {
      pageTitle: 'Duyuruyu Düzenle',
      mode: 'edit',
      formAction: `/admin/duyurular/${announcement.id}`,
      announcement: toView(announcement),
      errors,
      formData,
    });
  }

  announcement.title = formData.title;
  announcement.content = formData.content;
  announcement.isPublished = formData.isPublished;
  await announcement.save();

  setFlash(req, 'success', `"${announcement.title}" duyurusu güncellendi.`);
  return res.redirect('/admin/duyurular');
}

/** POST /admin/duyurular/:id/yayin — yayınla / taslağa al (aç-kapa). */
async function adminTogglePublish(req, res) {
  const announcement = await findAnnouncementOr404(req.params.id);
  announcement.isPublished = !announcement.isPublished;
  await announcement.save();

  setFlash(
    req,
    'success',
    announcement.isPublished
      ? `"${announcement.title}" yayına alındı.`
      : `"${announcement.title}" taslağa alındı; artık herkese görünmez.`
  );
  return res.redirect('/admin/duyurular');
}

/** POST /admin/duyurular/:id/sil */
async function adminDeleteAnnouncement(req, res) {
  const announcement = await findAnnouncementOr404(req.params.id);
  const title = announcement.title;
  await announcement.destroy();

  setFlash(req, 'success', `"${title}" duyurusu silindi.`);
  return res.redirect('/admin/duyurular');
}

module.exports = {
  listPublicAnnouncements,
  showPublicAnnouncement,
  adminListAnnouncements,
  adminNewAnnouncementPage,
  adminCreateAnnouncement,
  adminEditAnnouncementPage,
  adminUpdateAnnouncement,
  adminTogglePublish,
  adminDeleteAnnouncement,
};
