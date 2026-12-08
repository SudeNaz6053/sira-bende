'use strict';

const {
  getCommunityHighlights,
  getUserDashboardData,
} = require('../services/dashboardService');

/**
 * Kullanıcının tam adından (örn. "Sude Naz Yılmaz") karşılama başlığında
 * gösterilecek ön adı ("Sude Naz") üretir.
 */
function extractGreetingName(fullName) {
  if (!fullName || typeof fullName !== 'string') {
    return 'Kullanıcı';
  }
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) {
    return parts[0] || 'Kullanıcı';
  }
  return parts.slice(0, -1).join(' ');
}

/**
 * GET /
 * - Giriş yapmış kullanıcı için kişisel Dashboard (puan/seviye halkası, çalışma alanları,
 *   Unutma! notu, son etkinlikler, maskot, günlük motivasyon sözü ve Topluluk satırı).
 * - Ziyaretçi için açılış sayfası (tanıtım, Giriş/Kayıt, puzzle-hero, Nasıl Çalışır? 3 adım ve Topluluk satırı).
 */
async function getHomePage(req, res) {
  if (req.session && req.session.userId) {
    const dashboard = await getUserDashboardData(req.session.userId);

    return res.render('index', {
      pageTitle: 'Ana Sayfa',
      isDashboard: true,
      greetingName: extractGreetingName(req.session.name),
      dashboard,
      community: dashboard.community,
    });
  }

  const community = await getCommunityHighlights();

  return res.render('index', {
    pageTitle: 'Ana Sayfa',
    isDashboard: false,
    greetingName: '',
    dashboard: null,
    community,
  });
}

module.exports = {
  getHomePage,
};
