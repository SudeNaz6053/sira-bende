'use strict';

const { Announcement, Question } = require('../models');
const { formatDateTr } = require('../utils/taskHelpers');

const ISTANBUL_TZ = 'Europe/Istanbul';

/**
 * Herkese açık sabit sayfalar (SECURITY.md §15, API.md).
 * Çalışma alanı, görev, profil ve admin adresleri gizlilik kuralı gereği kesinlikle eklenmez.
 */
const STATIC_PUBLIC_PAGES = Object.freeze([
  {
    path: '/',
    label: 'Ana Sayfa',
    description: 'Platform tanıtımı, çalışma sistemi ve topluluk özetleri',
    icon: 'bi-house-door',
    changefreq: 'daily',
    priority: '1.0',
    group: 'general',
  },
  {
    path: '/duyurular',
    label: 'Duyurular',
    description: 'Yayınlanmış tüm platform haberleri ve duyurular',
    icon: 'bi-megaphone',
    changefreq: 'daily',
    priority: '0.8',
    group: 'general',
  },
  {
    path: '/galeri',
    label: 'Resim Galerisi',
    description: 'Platform görselleri ve tam ekran galeri görüntüleyici',
    icon: 'bi-images',
    changefreq: 'weekly',
    priority: '0.8',
    group: 'general',
  },
  {
    path: '/sorular',
    label: 'Soru-Cevap',
    description: 'Kullanıcı soruları ve topluluk yanıtları',
    icon: 'bi-chat-left-quote',
    changefreq: 'daily',
    priority: '0.8',
    group: 'general',
  },
  {
    path: '/sss',
    label: 'Sıkça Sorulan Sorular (SSS)',
    description: 'Platform kullanımıyla ilgili sık sorulan sorular ve açıklamalar',
    icon: 'bi-question-circle',
    changefreq: 'monthly',
    priority: '0.7',
    group: 'general',
  },
  {
    path: '/site-haritasi',
    label: 'Site Haritası',
    description: 'Herkese açık tüm sayfaların ve içeriklerin dizini',
    icon: 'bi-diagram-3',
    changefreq: 'weekly',
    priority: '0.5',
    group: 'general',
  },
  {
    path: '/giris',
    label: 'Giriş Yap',
    description: 'Mevcut hesapla oturum açma sayfası',
    icon: 'bi-box-arrow-in-right',
    changefreq: 'monthly',
    priority: '0.5',
    group: 'account',
  },
  {
    path: '/kayit',
    label: 'Kayıt Ol',
    description: 'Yeni kullanıcı hesabı oluşturma sayfası',
    icon: 'bi-person-plus',
    changefreq: 'monthly',
    priority: '0.5',
    group: 'account',
  },
]);

/**
 * XML özel karakterlerini güvenli biçimde escape eder (SECURITY.md §7).
 */
function escapeXml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Host Header Injection riskine karşı req.headers.host değerine güvenmez;
 * yalnızca doğrulanmış APP_URL ortam değişkenini veya güvenli localhost yedeğini kullanır.
 */
function resolveBaseUrl() {
  const fallbackPort = Number(process.env.PORT) || 3000;
  const fallbackOrigin = `http://localhost:${fallbackPort}`;

  const rawAppUrl =
    typeof process.env.APP_URL === 'string' ? process.env.APP_URL.trim() : '';
  if (!rawAppUrl) {
    return fallbackOrigin;
  }

  try {
    const parsed = new URL(rawAppUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return fallbackOrigin;
    }
    return parsed.origin;
  } catch (_err) {
    return fallbackOrigin;
  }
}

/**
 * Tarihi Europe/Istanbul saat diliminde W3C YYYY-MM-DD biçimine çevirir.
 */
function formatIsoDateIstanbul(dateVal) {
  const target = dateVal instanceof Date ? dateVal : new Date(dateVal || Date.now());
  const safeDate = Number.isNaN(target.getTime()) ? new Date() : target;

  return new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: ISTANBUL_TZ,
  }).format(safeDate);
}

/**
 * Site haritasında listelenecek herkese açık dinamik içerikleri getirir:
 * - Yalnızca yayınlanmış (isPublished: true) duyurular
 * - Topluluk soruları
 */
async function fetchPublicSitemapContent() {
  const [announcements, questions] = await Promise.all([
    Announcement.findAll({
      where: { isPublished: true },
      attributes: ['id', 'title', 'slug', 'createdAt', 'updatedAt'],
      order: [['createdAt', 'DESC']],
    }),
    Question.findAll({
      attributes: ['id', 'title', 'slug', 'createdAt', 'updatedAt'],
      order: [['createdAt', 'DESC']],
    }),
  ]);

  return {
    announcements: announcements.filter(
      (a) => typeof a.slug === 'string' && a.slug.trim().length > 0
    ),
    questions: questions.filter(
      (q) => typeof q.slug === 'string' && q.slug.trim().length > 0
    ),
  };
}

/**
 * GET /site-haritasi (HTML Site Haritası — 🔓 Herkese açık)
 */
async function getSitemapHtml(req, res) {
  const { announcements, questions } = await fetchPublicSitemapContent();

  const generalPages = STATIC_PUBLIC_PAGES.filter((p) => p.group === 'general');
  const accountPages = STATIC_PUBLIC_PAGES.filter((p) => p.group === 'account');

  const announcementItems = announcements.map((a) => ({
    title: a.title,
    slug: a.slug.trim(),
    dateFormatted: formatDateTr(a.updatedAt || a.createdAt),
  }));

  const questionItems = questions.map((q) => ({
    title: q.title,
    slug: q.slug.trim(),
    dateFormatted: formatDateTr(q.updatedAt || q.createdAt),
  }));

  return res.render('site-haritasi', {
    pageTitle: 'Site Haritası',
    generalPages,
    accountPages,
    announcements: announcementItems,
    questions: questionItems,
    totalPublicUrlCount:
      STATIC_PUBLIC_PAGES.length + announcementItems.length + questionItems.length,
  });
}

/**
 * GET /sitemap.xml (Dinamik XML Site Haritası — 🔓 Herkese açık)
 * Çalışma alanı ve görev adresleri kesinlikle dahil edilmez (SECURITY.md §15).
 */
async function getSitemapXml(req, res) {
  const baseUrl = resolveBaseUrl();
  const todayIso = formatIsoDateIstanbul(new Date());
  const { announcements, questions } = await fetchPublicSitemapContent();

  const entries = [];

  for (const page of STATIC_PUBLIC_PAGES) {
    entries.push({
      loc: `${baseUrl}${page.path}`,
      lastmod: todayIso,
      changefreq: page.changefreq,
      priority: page.priority,
    });
  }

  for (const ann of announcements) {
    const encodedSlug = encodeURIComponent(ann.slug.trim());
    entries.push({
      loc: `${baseUrl}/duyurular/${encodedSlug}`,
      lastmod: formatIsoDateIstanbul(ann.updatedAt || ann.createdAt),
      changefreq: 'weekly',
      priority: '0.7',
    });
  }

  for (const q of questions) {
    const encodedSlug = encodeURIComponent(q.slug.trim());
    entries.push({
      loc: `${baseUrl}/sorular/${encodedSlug}`,
      lastmod: formatIsoDateIstanbul(q.updatedAt || q.createdAt),
      changefreq: 'weekly',
      priority: '0.6',
    });
  }

  const urlNodesXml = entries
    .map(
      (entry) =>
        [
          '  <url>',
          `    <loc>${escapeXml(entry.loc)}</loc>`,
          `    <lastmod>${escapeXml(entry.lastmod)}</lastmod>`,
          `    <changefreq>${escapeXml(entry.changefreq)}</changefreq>`,
          `    <priority>${escapeXml(entry.priority)}</priority>`,
          '  </url>',
        ].join('\n')
    )
    .join('\n');

  const xmlDocument = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    urlNodesXml,
    '</urlset>',
    '',
  ].join('\n');

  res.set('Content-Type', 'application/xml; charset=utf-8');
  res.set('Cache-Control', 'no-cache');
  return res.status(200).send(xmlDocument);
}

module.exports = {
  STATIC_PUBLIC_PAGES,
  escapeXml,
  resolveBaseUrl,
  getSitemapHtml,
  getSitemapXml,
};
