'use strict';

const { Announcement, Faq, GalleryImage } = require('../models');

/**
 * GET /admin — Gün 8'de genişleyecek minimal yönetim paneli girişi.
 * Şimdilik "Duyuruları Yönet", "SSS'yi Yönet" ve "Galeriyi Yönet" kartları için yalnızca sayıları gösterir.
 */
async function getAdminHome(req, res) {
  const [announcementTotal, announcementDrafts, faqTotal, faqInactive, galleryTotal] = await Promise.all([
    Announcement.count(),
    Announcement.count({ where: { isPublished: false } }),
    Faq.count(),
    Faq.count({ where: { isActive: false } }),
    GalleryImage.count(),
  ]);

  return res.render('admin/index', {
    pageTitle: 'Admin Paneli',
    counts: { announcementTotal, announcementDrafts, faqTotal, faqInactive, galleryTotal },
  });
}

module.exports = { getAdminHome };
