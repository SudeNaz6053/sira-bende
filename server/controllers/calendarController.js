'use strict';

const {
  buildCalendarHref,
  loadUserCalendarData,
} = require('../utils/calendar');

/**
 * GET /takvim (Gün 9 — 2. kısım)
 * Kullanıcının üyesi olduğu çalışma alanlarındaki görevleri Europe/Istanbul saat dilimine göre
 * aylık takvim tablosunda, dar ekranda gün gün listede ve sağdaki "Günün Görevleri" panelinde gösterir.
 */
async function getCalendarPage(req, res) {
  const currentUserId = Number(req.session.userId);

  const { calendar, memberWorkspaceCount, hasExplicitDay } =
    await loadUserCalendarData(currentUserId, {
      query: req.query || {},
      referenceDate: new Date(),
    });

  const activeDayParam = hasExplicitDay ? calendar.selectedDay.dateKey : '';

  const scopeChips = [
    {
      key: 'benim',
      label: 'Bana Atananlar',
      icon: 'bi-person-check',
      href: buildCalendarHref({
        year: calendar.year,
        month: calendar.month,
        scope: 'benim',
        dayKey: activeDayParam,
      }),
    },
    {
      key: 'tum',
      label: 'Tüm Alan Görevleri',
      icon: 'bi-people',
      href: buildCalendarHref({
        year: calendar.year,
        month: calendar.month,
        scope: 'tum',
        dayKey: activeDayParam,
      }),
    },
  ];

  return res.render('calendar/index', {
    pageTitle: `Takvim — ${calendar.monthTitle}`,
    calendar,
    scopeChips,
    memberWorkspaceCount,
  });
}

module.exports = {
  getCalendarPage,
};
