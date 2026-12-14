'use strict';

const { Op } = require('sequelize');
const { User, Workspace, WorkspaceMember, Task } = require('../models');
const { getDifficultyMeta } = require('./points');
const {
  getTaskStatusMeta,
  formatDateTr,
  isTaskOverdue,
} = require('./taskHelpers');
const { getCategoryMeta } = require('./workspaceCategories');
const { buildPublicUrl } = require('../middleware/upload');
const {
  buildInitials,
  pickMemberColorIndex,
} = require('../middleware/locals');

const ISTANBUL_TZ = 'Europe/Istanbul';
const MIN_CALENDAR_YEAR = 2000;
const MAX_CALENDAR_YEAR = 2100;
const ALLOWED_SCOPES = Object.freeze(['benim', 'tum']);

// Intl biçimlendiricileri modül açılışında bir kez oluşturulur (performans + kütüphanesiz tarih).
const istanbulDatePartsFmt = new Intl.DateTimeFormat('en-CA', {
  timeZone: ISTANBUL_TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const istanbulDateTimePartsFmt = new Intl.DateTimeFormat('en-CA', {
  timeZone: ISTANBUL_TZ,
  hour12: false,
  hourCycle: 'h23',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

const monthTitleFmt = new Intl.DateTimeFormat('tr-TR', {
  timeZone: ISTANBUL_TZ,
  month: 'long',
  year: 'numeric',
});

const fullDateFmt = new Intl.DateTimeFormat('tr-TR', {
  timeZone: ISTANBUL_TZ,
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

const weekdayLongFmt = new Intl.DateTimeFormat('tr-TR', {
  timeZone: ISTANBUL_TZ,
  weekday: 'long',
});

const weekdayShortFmt = new Intl.DateTimeFormat('tr-TR', {
  timeZone: ISTANBUL_TZ,
  weekday: 'short',
});

/**
 * Pazartesi'den (2026-01-05) Pazar'a (2026-01-11) Türkçe gün başlıklarını Intl ile üretir.
 */
const WEEKDAY_HEADERS = Object.freeze(
  Array.from({ length: 7 }, (_, idx) => {
    const sampleUtc = new Date(Date.UTC(2026, 0, 5 + idx, 12, 0, 0));
    const longName = weekdayLongFmt.format(sampleUtc);
    const shortName = weekdayShortFmt.format(sampleUtc).replace(/\.$/, '');
    return Object.freeze({
      index: idx,
      short: shortName,
      long: longName,
      isWeekend: idx >= 5,
    });
  })
);

function pad2(num) {
  return String(num).padStart(2, '0');
}

function buildDateKey(year, month, day) {
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

/**
 * Bir yıl ve ayın (1..12) gün sayısını kütüphanesiz hesaplar (artık yıllar dahil).
 */
function getDaysInMonth(year, month) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/**
 * Verilen Date nesnesini Europe/Istanbul saat diliminde { year, month, day, dateKey } olarak çözer.
 */
function getIstanbulDateParts(dateVal = new Date()) {
  const dateObj = dateVal instanceof Date ? dateVal : new Date(dateVal);
  if (Number.isNaN(dateObj.getTime())) {
    return null;
  }

  const parts = istanbulDatePartsFmt.formatToParts(dateObj);
  let year = 0;
  let month = 0;
  let day = 0;

  for (const part of parts) {
    if (part.type === 'year') year = Number(part.value);
    else if (part.type === 'month') month = Number(part.value);
    else if (part.type === 'day') day = Number(part.value);
  }

  if (!year || !month || !day) {
    return null;
  }

  return {
    year,
    month,
    day,
    dateKey: buildDateKey(year, month, day),
  };
}

/**
 * Veritabanından gelen tarihi Europe/Istanbul gün anahtarına (YYYY-MM-DD) çevirir.
 */
function getIstanbulDateKey(dateVal) {
  const parts = getIstanbulDateParts(dateVal);
  return parts ? parts.dateKey : '';
}

/**
 * Europe/Istanbul yerel tarih-saat bileşenlerini gerçek UTC Date nesnesine çevirir.
 * Sabit ofset varsaymak yerine Intl üzerinden saat dilimi farkını hesaplar.
 */
function makeIstanbulDate(year, month, day, hour = 0, minute = 0, second = 0, ms = 0) {
  const targetUtcLikeMs = Date.UTC(year, month - 1, day, hour, minute, second, ms);
  // İlk tahmin: İstanbul UTC+3
  let guessMs = targetUtcLikeMs - 3 * 60 * 60 * 1000;

  for (let i = 0; i < 2; i += 1) {
    const parts = istanbulDateTimePartsFmt.formatToParts(new Date(guessMs));
    const map = {};
    for (const p of parts) {
      if (p.type !== 'literal') {
        map[p.type] = Number(p.value);
      }
    }
    const observedHour = map.hour === 24 ? 0 : map.hour;
    const observedUtcLikeMs = Date.UTC(
      map.year,
      map.month - 1,
      map.day,
      observedHour,
      map.minute,
      map.second,
      ms
    );
    const diffMs = targetUtcLikeMs - observedUtcLikeMs;
    if (diffMs === 0) {
      break;
    }
    guessMs += diffMs;
  }

  return new Date(guessMs);
}

/**
 * Verilen yıl ve ayın Europe/Istanbul başlangıç (00:00:00.000) ve bitiş (23:59:59.999) aralığını döner.
 */
function getIstanbulMonthRange(year, month) {
  const lastDay = getDaysInMonth(year, month);
  return {
    start: makeIstanbulDate(year, month, 1, 0, 0, 0, 0),
    end: makeIstanbulDate(year, month, lastDay, 23, 59, 59, 999),
  };
}

/**
 * Tek bir Europe/Istanbul takvim gününün başlangıç ve bitiş aralığını döner.
 */
function getIstanbulDayRange(year, month, day) {
  return {
    start: makeIstanbulDate(year, month, day, 0, 0, 0, 0),
    end: makeIstanbulDate(year, month, day, 23, 59, 59, 999),
  };
}

/**
 * YYYY-MM-DD dizgesini doğrular; geçerli bir takvim günüyse { year, month, day, dateKey } döner.
 */
function parseValidDateKey(rawDateKey) {
  if (typeof rawDateKey !== 'string') {
    return null;
  }
  const trimmed = rawDateKey.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return null;
  }

  const [yStr, mStr, dStr] = trimmed.split('-');
  const year = Number(yStr);
  const month = Number(mStr);
  const day = Number(dStr);

  if (
    !Number.isInteger(year) ||
    year < MIN_CALENDAR_YEAR ||
    year > MAX_CALENDAR_YEAR ||
    !Number.isInteger(month) ||
    month < 1 ||
    month > 12
  ) {
    return null;
  }

  const maxDay = getDaysInMonth(year, month);
  if (!Number.isInteger(day) || day < 1 || day > maxDay) {
    return null;
  }

  return {
    year,
    month,
    day,
    dateKey: buildDateKey(year, month, day),
  };
}

function parseStrictInt(rawVal) {
  if (typeof rawVal !== 'string' && typeof rawVal !== 'number') {
    return null;
  }
  const str = String(rawVal).trim();
  if (!/^\d+$/.test(str)) {
    return null;
  }
  const num = Number(str);
  return Number.isSafeInteger(num) ? num : null;
}

/**
 * GET /takvim sorgu parametrelerini (?yil, ?ay, ?kapsam, ?gun) güvenli biçimde doğrular.
 * - yil: 2000..2100, ay: 1..12; herhangi biri geçersiz veya eksikse bugünün ayı (Europe/Istanbul) kullanılır.
 * - kapsam: 'benim' (varsayılan) veya 'tum'.
 * - gun: YYYY-MM-DD; görüntülenen ayın geçerli bir günüyse seçilir, aksi halde bugün gösterilir.
 */
function parseCalendarQuery(query = {}, referenceDate = new Date()) {
  const today = getIstanbulDateParts(referenceDate);

  const hasYearParam =
    typeof query.yil !== 'undefined' && String(query.yil).trim() !== '';
  const hasMonthParam =
    typeof query.ay !== 'undefined' && String(query.ay).trim() !== '';

  const parsedYear = parseStrictInt(query.yil);
  const parsedMonth = parseStrictInt(query.ay);

  const isYearValid =
    parsedYear !== null &&
    parsedYear >= MIN_CALENDAR_YEAR &&
    parsedYear <= MAX_CALENDAR_YEAR;
  const isMonthValid =
    parsedMonth !== null && parsedMonth >= 1 && parsedMonth <= 12;

  const parsedGun = parseValidDateKey(query.gun);

  let year = today.year;
  let month = today.month;

  if (hasYearParam || hasMonthParam) {
    // Her iki parametre de geçerli aralıktaysa uygula; biri bile geçersizse bugünün ayına dön
    if (isYearValid && isMonthValid) {
      year = parsedYear;
      month = parsedMonth;
    }
  } else if (parsedGun) {
    // Yıl/ay verilmemiş ancak geçerli bir ?gun=YYYY-MM-DD verilmişse ilgili ayı göster
    year = parsedGun.year;
    month = parsedGun.month;
  }

  const rawScope =
    typeof query.kapsam === 'string' ? query.kapsam.trim().toLowerCase() : '';
  const scope = ALLOWED_SCOPES.includes(rawScope) ? rawScope : 'benim';

  // Seçili gün görüntülenen ayın içindeyse onu kullan; yoksa veya geçersizse bugünü göster
  const selectedParts =
    parsedGun && parsedGun.year === year && parsedGun.month === month
      ? parsedGun
      : today;

  return {
    year,
    month,
    scope,
    today,
    selectedParts,
    hasExplicitDay: Boolean(
      parsedGun && parsedGun.year === year && parsedGun.month === month
    ),
  };
}

/**
 * Türkçe ay + yıl başlığı üretir (ör. "Aralık 2026").
 */
function formatMonthTitleTr(year, month) {
  const sample = new Date(Date.UTC(year, month - 1, 15, 12, 0, 0));
  return monthTitleFmt.format(sample);
}

/**
 * Türkçe tam tarih ve gün adı üretir (ör. fullLabel: "14 Aralık 2026", weekdayLong: "Pazartesi").
 */
function formatDayLabelsTr(year, month, day) {
  const sample = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  return {
    fullLabel: fullDateFmt.format(sample),
    weekdayLong: weekdayLongFmt.format(sample),
  };
}

/**
 * /takvim sayfası içi güvenli bağlantı üretir.
 */
function buildCalendarHref({ year, month, scope = 'benim', dayKey = '' } = {}) {
  const params = [];
  if (
    Number.isInteger(year) &&
    Number.isInteger(month) &&
    year >= MIN_CALENDAR_YEAR &&
    year <= MAX_CALENDAR_YEAR &&
    month >= 1 &&
    month <= 12
  ) {
    params.push(`yil=${year}`);
    params.push(`ay=${month}`);
  }
  if (scope === 'tum') {
    params.push('kapsam=tum');
  }
  if (dayKey && /^\d{4}-\d{2}-\d{2}$/.test(dayKey)) {
    params.push(`gun=${dayKey}`);
  }
  return params.length > 0 ? `/takvim?${params.join('&')}` : '/takvim';
}

function formatAssigneeInfo(assignee, currentUserId) {
  if (!assignee) {
    return null;
  }
  const assigneeId = Number(assignee.id);
  const parts = [assignee.firstName, assignee.lastName]
    .map((p) => (typeof p === 'string' ? p.trim() : ''))
    .filter(Boolean);
  const fullName = parts.join(' ') || 'Üye';
  const isSelf = assigneeId === Number(currentUserId);

  return {
    id: assigneeId,
    fullName,
    displayName: isSelf ? `${fullName} (Sen)` : fullName,
    shortName: isSelf ? 'Sen' : assignee.firstName || fullName,
    isSelf,
    initials: buildInitials(fullName),
    colorIndex: pickMemberColorIndex(assigneeId),
    avatarUrl: buildPublicUrl('avatar', assignee.avatar),
  };
}

/**
 * Sequelize Task satırını takvim görünümlerinde (tam sayfa, mobil liste, ana sayfa mini kart)
 * ortak kullanılacak güvenli görünüm nesnesine dönüştürür.
 */
function mapCalendarTask(task, currentUserId, now) {
  const isCompleted = task.status === 'tamamlandi';
  const overdue = isTaskOverdue(task, now);
  const difficultyMeta = getDifficultyMeta(task.difficulty);
  const statusMeta = getTaskStatusMeta(task.status);
  const categoryMeta = getCategoryMeta(task.workspace.category);
  const dateKey = getIstanbulDateKey(task.dueDate);

  return {
    id: Number(task.id),
    title: task.title,
    status: task.status,
    isCompleted,
    isOverdue: overdue,
    dateKey,
    dueDateFormatted: formatDateTr(task.dueDate),
    difficultyMeta,
    statusMeta,
    assignee: formatAssigneeInfo(task.assignee, currentUserId),
    workspace: {
      id: Number(task.workspace.id),
      name: task.workspace.name,
      slug: task.workspace.slug,
      categoryMeta,
    },
  };
}

/**
 * Aynı güne ait görevleri sıralar:
 * 1) Tamamlanmamış görevler üstte (gecikmiş olanlar en üstte),
 * 2) Tamamlanmış görevler altta (soluk gösterilir).
 */
function sortDayTasks(tasks) {
  return tasks.slice().sort((a, b) => {
    if (a.isCompleted !== b.isCompleted) {
      return a.isCompleted ? 1 : -1;
    }
    if (a.isOverdue !== b.isOverdue) {
      return a.isOverdue ? -1 : 1;
    }
    if (b.difficultyMeta.points !== a.difficultyMeta.points) {
      return b.difficultyMeta.points - a.difficultyMeta.points;
    }
    return a.id - b.id;
  });
}

/**
 * Hazır görev listesinden ay ızgarasını, önceki/sonraki ay bağlantılarını,
 * seçili gün panelini, bugünün özetini ve dar ekran (<=576px) gün listesini üretir.
 */
function buildMonthCalendarData({
  year,
  month,
  scope = 'benim',
  today,
  selectedParts,
  tasks = [],
}) {
  const daysInMonth = getDaysInMonth(year, month);
  const monthTitle = formatMonthTitleTr(year, month);
  const isCurrentMonth = year === today.year && month === today.month;

  // Görevleri Europe/Istanbul YYYY-MM-DD anahtarına göre grupla
  const tasksByDateKey = new Map();
  for (const task of tasks) {
    if (!task.dateKey) continue;
    if (!tasksByDateKey.has(task.dateKey)) {
      tasksByDateKey.set(task.dateKey, []);
    }
    tasksByDateKey.get(task.dateKey).push(task);
  }

  for (const [key, list] of tasksByDateKey.entries()) {
    tasksByDateKey.set(key, sortDayTasks(list));
  }

  // Haftanın ilk günü Pazartesi: JS getUTCDay() (0=Paz..6=Cmt) -> (jsDay + 6) % 7 (0=Pzt..6=Paz)
  const firstJsDay = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const leadingEmptyCount = (firstJsDay + 6) % 7;
  const totalCells =
    Math.ceil((leadingEmptyCount + daysInMonth) / 7) * 7;

  const weeks = [];
  const daysWithTasks = [];
  let monthTaskCount = 0;
  let monthOverdueCount = 0;

  let currentWeek = [];

  for (let cellIdx = 0; cellIdx < totalCells; cellIdx += 1) {
    const dayNumber = cellIdx - leadingEmptyCount + 1;

    if (dayNumber < 1 || dayNumber > daysInMonth) {
      currentWeek.push({ inMonth: false });
    } else {
      const dateKey = buildDateKey(year, month, dayNumber);
      const dayTasks = tasksByDateKey.get(dateKey) || [];
      const totalCount = dayTasks.length;
      const openTasks = dayTasks.filter((t) => !t.isCompleted);
      const hasOverdue = openTasks.some((t) => t.isOverdue);
      const allCompleted = totalCount > 0 && openTasks.length === 0;
      const isToday = dateKey === today.dateKey;
      const isSelected = dateKey === selectedParts.dateKey;
      const { fullLabel, weekdayLong } = formatDayLabelsTr(
        year,
        month,
        dayNumber
      );

      monthTaskCount += totalCount;
      if (hasOverdue) {
        monthOverdueCount += openTasks.filter((t) => t.isOverdue).length;
      }

      const markers = dayTasks.slice(0, 3).map((t) => ({
        id: t.id,
        title: t.title,
        workspaceName: t.workspace.name,
        categoryCssClass: t.workspace.categoryMeta.cssClass,
        isCompleted: t.isCompleted,
      }));
      const extraCount = Math.max(0, totalCount - 3);

      const dayCell = {
        inMonth: true,
        day: dayNumber,
        dateKey,
        fullLabel,
        weekdayLong,
        isToday,
        isSelected,
        href: buildCalendarHref({ year, month, scope, dayKey: dateKey }),
        ariaLabel: `${fullLabel}, ${totalCount} görev`,
        tasks: dayTasks,
        totalCount,
        openCount: openTasks.length,
        hasOverdue,
        allCompleted,
        markers,
        extraCount,
      };

      currentWeek.push(dayCell);

      if (totalCount > 0) {
        daysWithTasks.push(dayCell);
      }
    }

    if (currentWeek.length === 7) {
      weeks.push(currentWeek);
      currentWeek = [];
    }
  }

  // Önceki / sonraki ay hesapları (2000..2100 sınırları korunur)
  const prevYear = month === 1 ? year - 1 : year;
  const prevMonth = month === 1 ? 12 : month - 1;
  const prevDisabled = prevYear < MIN_CALENDAR_YEAR;

  const nextYear = month === 12 ? year + 1 : year;
  const nextMonth = month === 12 ? 1 : month + 1;
  const nextDisabled = nextYear > MAX_CALENDAR_YEAR;

  const nav = {
    prevDisabled,
    prevHref: prevDisabled
      ? '#'
      : buildCalendarHref({ year: prevYear, month: prevMonth, scope }),
    prevLabel: prevDisabled
      ? 'Önceki ay (sınır)'
      : `Önceki ay: ${formatMonthTitleTr(prevYear, prevMonth)}`,
    nextDisabled,
    nextHref: nextDisabled
      ? '#'
      : buildCalendarHref({ year: nextYear, month: nextMonth, scope }),
    nextLabel: nextDisabled
      ? 'Sonraki ay (sınır)'
      : `Sonraki ay: ${formatMonthTitleTr(nextYear, nextMonth)}`,
    todayHref:
      scope === 'tum'
        ? '/takvim?kapsam=tum'
        : '/takvim',
  };

  // Sağdaki "Günün Görevleri" paneli verisi (seçili gün yoksa bugün)
  const selectedLabels = formatDayLabelsTr(
    selectedParts.year,
    selectedParts.month,
    selectedParts.day
  );
  const selectedTasks = tasksByDateKey.get(selectedParts.dateKey) || [];
  const selectedDay = {
    dateKey: selectedParts.dateKey,
    day: selectedParts.day,
    fullLabel: selectedLabels.fullLabel,
    weekdayLong: selectedLabels.weekdayLong,
    isToday: selectedParts.dateKey === today.dateKey,
    tasks: selectedTasks,
  };

  // Ana sayfa mini takvim kartındaki "Bugünün görevleri" (en fazla 3 önizleme)
  const todayLabels = formatDayLabelsTr(today.year, today.month, today.day);
  const todayAllTasks = tasksByDateKey.get(today.dateKey) || [];
  const todaySummary = {
    dateKey: today.dateKey,
    fullLabel: todayLabels.fullLabel,
    weekdayLong: todayLabels.weekdayLong,
    totalCount: todayAllTasks.length,
    previewTasks: todayAllTasks.slice(0, 3),
    remainingCount: Math.max(0, todayAllTasks.length - 3),
    href: buildCalendarHref({
      year: today.year,
      month: today.month,
      scope: 'benim',
      dayKey: today.dateKey,
    }),
  };

  return {
    year,
    month,
    monthTitle,
    scope,
    isCurrentMonth,
    todayKey: today.dateKey,
    weekdayHeaders: WEEKDAY_HEADERS,
    weeks,
    daysWithTasks,
    monthTaskCount,
    monthOverdueCount,
    nav,
    selectedDay,
    todaySummary,
  };
}

/**
 * Kullanıcının üyesi olduğu çalışma alanlarındaki görevleri TEK sorguda çekerek
 * hem GET /takvim sayfası hem de Dashboard mini takvim kartı için ortak veriyi hazırlar.
 * Güvenlik: Yalnızca üyesi olunan çalışma alanları sorgulanır; e-posta alanı çekilmez (G7).
 */
async function loadUserCalendarData(
  userId,
  {
    query = {},
    preloadedWorkspaceIds = null,
    referenceDate = new Date(),
  } = {}
) {
  const numericUserId = Number(userId);
  const parsed = parseCalendarQuery(query, referenceDate);

  let workspaceIds = preloadedWorkspaceIds;
  if (!Array.isArray(workspaceIds)) {
    const memberships = await WorkspaceMember.findAll({
      where: { userId: numericUserId },
      attributes: ['workspaceId'],
    });
    workspaceIds = memberships.map((m) => Number(m.workspaceId));
  }

  let mappedTasks = [];

  if (workspaceIds.length > 0) {
    const monthRange = getIstanbulMonthRange(parsed.year, parsed.month);
    const isSelectedOutsideMonth =
      parsed.selectedParts.year !== parsed.year ||
      parsed.selectedParts.month !== parsed.month;

    let dueDateCondition = {
      [Op.between]: [monthRange.start, monthRange.end],
    };

    // Başka bir aya bakılırken ?gun seçilmemişse sağ panel "bugün"ü göstereceği için
    // tek sorgu kuralını bozmadan bugünün aralığını da aynı WHERE koşuluna dahil ederiz.
    if (isSelectedOutsideMonth) {
      const selectedRange = getIstanbulDayRange(
        parsed.selectedParts.year,
        parsed.selectedParts.month,
        parsed.selectedParts.day
      );
      dueDateCondition = {
        [Op.or]: [
          { [Op.between]: [monthRange.start, monthRange.end] },
          { [Op.between]: [selectedRange.start, selectedRange.end] },
        ],
      };
    }

    const whereClause = {
      workspaceId: { [Op.in]: workspaceIds },
      dueDate: dueDateCondition,
    };

    if (parsed.scope === 'benim') {
      whereClause.assignedTo = numericUserId;
    }

    const rows = await Task.findAll({
      where: whereClause,
      attributes: [
        'id',
        'workspaceId',
        'assignedTo',
        'title',
        'difficulty',
        'status',
        'dueDate',
        'completedAt',
      ],
      include: [
        {
          model: Workspace,
          as: 'workspace',
          attributes: ['id', 'name', 'slug', 'category'],
          required: true,
        },
        {
          model: User,
          as: 'assignee',
          attributes: ['id', 'firstName', 'lastName', 'avatar'],
          required: false,
        },
      ],
      order: [
        ['dueDate', 'ASC'],
        ['id', 'ASC'],
      ],
    });

    mappedTasks = rows.map((row) =>
      mapCalendarTask(row, numericUserId, referenceDate)
    );
  }

  const calendar = buildMonthCalendarData({
    year: parsed.year,
    month: parsed.month,
    scope: parsed.scope,
    today: parsed.today,
    selectedParts: parsed.selectedParts,
    tasks: mappedTasks,
  });

  return {
    calendar,
    memberWorkspaceCount: workspaceIds.length,
    hasExplicitDay: parsed.hasExplicitDay,
  };
}

module.exports = {
  ISTANBUL_TZ,
  MIN_CALENDAR_YEAR,
  MAX_CALENDAR_YEAR,
  ALLOWED_SCOPES,
  WEEKDAY_HEADERS,
  getDaysInMonth,
  getIstanbulDateParts,
  getIstanbulDateKey,
  getIstanbulMonthRange,
  getIstanbulDayRange,
  parseValidDateKey,
  parseCalendarQuery,
  formatMonthTitleTr,
  formatDayLabelsTr,
  buildCalendarHref,
  buildMonthCalendarData,
  loadUserCalendarData,
};
