'use strict';

const { Announcement, Faq } = require('../models');

/**
 * GET /admin — Gün 8'de genişleyecek minimal yönetim paneli girişi.
 * Şimdilik "Duyuruları Yönet" ve "SSS'yi Yönet" kartları için yalnızca sayıları gösterir.
 */
async function getAdminHome(req, res) {
  const [announcementTotal, announcementDrafts, faqTotal, faqInactive] = await Promise.all([
    Announcement.count(),
    Announcement.count({ where: { isPublished: false } }),
    Faq.count(),
    Faq.count({ where: { isActive: false } }),
  ]);

  return res.render('admin/index', {
    pageTitle: 'Admin Paneli',
    counts: { announcementTotal, announcementDrafts, faqTotal, faqInactive },
  });
}

module.exports = { getAdminHome };
