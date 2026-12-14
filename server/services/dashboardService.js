'use strict';

const fs = require('fs');
const path = require('path');
const { Op } = require('sequelize');
const {
  User,
  Workspace,
  WorkspaceMember,
  Task,
  Announcement,
  GalleryImage,
  Question,
} = require('../models');
const {
  LEVEL_STEP,
  getDifficultyPoints,
  calculateLevel,
} = require('../utils/points');
const {
  formatDateTr,
  formatDateInputValue,
  isTaskOverdue,
} = require('../utils/taskHelpers');
const { getDailyQuote } = require('../utils/quotes');
const { loadUserCalendarData } = require('../utils/calendar');
const { buildPublicUrl } = require('./../middleware/upload');
const { getUserWorkspaceCards } = require('../controllers/workspaceController');
const {
  buildInitials,
  pickMemberColorIndex,
} = require('../middleware/locals');

// Maskot dosya kontrolü uygulama açılışında YALNIZCA BİR KEZ yapılır (her istekte fs çağrılmaz — Gün 4 B1).
const MASCOT_PUBLIC_PATH = '/static/img/maskot.png';
const MASCOT_DISK_PATH = path.resolve(
  __dirname,
  '..',
  '..',
  'public',
  'img',
  'maskot.png'
);
const HAS_MASCOT_IMAGE = fs.existsSync(MASCOT_DISK_PATH);

// Seviye halkası SVG çember çevresi (r = 42 -> 2 * PI * 42 = 263.89)
const LEVEL_RING_RADIUS = 42;
const LEVEL_RING_CIRCUMFERENCE = Number(
  (2 * Math.PI * LEVEL_RING_RADIUS).toFixed(2)
);

function formatUserFullName(user) {
  if (!user) {
    return 'Bir üye';
  }
  const parts = [user.firstName, user.lastName]
    .map((p) => (typeof p === 'string' ? p.trim() : ''))
    .filter(Boolean);
  return parts.join(' ') || 'Bir üye';
}

function formatUserShortName(user) {
  if (!user) {
    return 'Bir üye';
  }
  if (typeof user.firstName === 'string' && user.firstName.trim()) {
    return user.firstName.trim();
  }
  return formatUserFullName(user);
}

/**
 * Tarihi Türkçe göreli zamana çevirir ("az önce", "12 dk önce", "3 saat önce", "dün", "4 gün önce").
 */
function formatRelativeTimeTr(dateVal, referenceDate = new Date()) {
  if (!dateVal) {
    return '';
  }
  const target = dateVal instanceof Date ? dateVal : new Date(dateVal);
  if (Number.isNaN(target.getTime())) {
    return '';
  }

  const diffMs = Math.max(0, referenceDate.getTime() - target.getTime());
  const diffSec = Math.floor(diffMs / 1000);
  if (diffSec < 60) {
    return 'az önce';
  }

  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) {
    return `${diffMin} dk önce`;
  }

  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) {
    return `${diffHours} saat önce`;
  }

  // Takvim gününe göre "dün" kontrolü
  const yesterday = new Date(referenceDate.getTime() - 24 * 60 * 60 * 1000);
  if (formatDateInputValue(target) === formatDateInputValue(yesterday)) {
    return 'dün';
  }

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) {
    return 'dün';
  }
  if (diffDays < 7) {
    return `${diffDays} gün önce`;
  }

  return formatDateTr(target);
}

/**
 * Görsel yolunun yalnızca uygulama içi güvenli yol ('/' ile başlayan ve '//' olmayan) olduğunu doğrular (SECURITY.md §7).
 */
function sanitizeLocalImagePath(rawPath) {
  if (typeof rawPath !== 'string') {
    return '';
  }
  const trimmed = rawPath.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) {
    return '';
  }
  return trimmed;
}

/**
 * Yan menüdeki "Bugün X görevin var (ve Y gecikmiş)" kartı için kullanıcının
 * üyesi olduğu çalışma alanlarındaki tamamlanmamış görev sayılarını hesaplar.
 */
async function getSidebarTaskSummary(userId, preloadedWorkspaceIds = null) {
  const numericUserId = Number(userId);
  if (!Number.isInteger(numericUserId) || numericUserId < 1) {
    return { todayCount: 0, overdueCount: 0 };
  }

  let workspaceIds = preloadedWorkspaceIds;
  if (!Array.isArray(workspaceIds)) {
    const memberships = await WorkspaceMember.findAll({
      where: { userId: numericUserId },
      attributes: ['workspaceId'],
    });
    workspaceIds = memberships.map((m) => Number(m.workspaceId));
  }

  if (workspaceIds.length === 0) {
    return { todayCount: 0, overdueCount: 0 };
  }

  const myOpenTasks = await Task.findAll({
    where: {
      workspaceId: workspaceIds,
      assignedTo: numericUserId,
      status: { [Op.ne]: 'tamamlandi' },
      dueDate: { [Op.ne]: null },
    },
    attributes: ['id', 'status', 'dueDate'],
  });

  const now = new Date();
  const todayStr = formatDateInputValue(now);
  let todayCount = 0;
  let overdueCount = 0;

  for (const task of myOpenTasks) {
    if (isTaskOverdue(task, now)) {
      overdueCount += 1;
    } else if (formatDateInputValue(task.dueDate) === todayStr) {
      todayCount += 1;
    }
  }

  return { todayCount, overdueCount };
}

/**
 * Hem giriş yapmış kullanıcı dashboard'unda hem de ziyaretçi açılış sayfasında
 * en altta gösterilen zorunlu "Topluluk" satırı verilerini getirir (Hoca kriteri — Gün 4 B2).
 * Güvenlik kuralı G7: Soru yazarlarında e-posta alanı çekilmez.
 */
async function getCommunityHighlights() {
  const [announcements, galleryImages, questions] = await Promise.all([
    Announcement.findAll({
      where: { isPublished: true },
      attributes: ['id', 'title', 'slug', 'createdAt'],
      order: [['createdAt', 'DESC']],
      limit: 3,
    }),
    GalleryImage.findAll({
      attributes: ['id', 'title', 'imagePath', 'createdAt'],
      order: [['createdAt', 'DESC']],
      limit: 4,
    }),
    Question.findAll({
      attributes: ['id', 'title', 'slug', 'createdAt'],
      include: [
        {
          model: User,
          as: 'author',
          attributes: ['id', 'firstName', 'lastName'],
          required: false,
        },
      ],
      order: [['createdAt', 'DESC']],
      limit: 3,
    }),
  ]);

  return {
    announcements: announcements.map((a) => ({
      id: a.id,
      title: a.title,
      slug: a.slug,
      dateFormatted: formatDateTr(a.createdAt),
    })),
    galleryImages: galleryImages
      .map((img) => ({
        id: img.id,
        title: img.title || 'Galeri görseli',
        imagePath: sanitizeLocalImagePath(img.imagePath),
      }))
      .filter((img) => Boolean(img.imagePath)),
    questions: questions.map((q) => ({
      id: q.id,
      title: q.title,
      slug: q.slug,
      authorName: q.author ? formatUserFullName(q.author) : 'Kullanıcı',
      dateFormatted: formatDateTr(q.createdAt),
    })),
  };
}

/**
 * Giriş yapmış kullanıcının Dashboard (GET /) verilerini tek seferde hazırlar.
 * Güvenlik: Kullanıcıya YALNIZCA üyesi olduğu çalışma alanlarının verisi gösterilir.
 */
async function getUserDashboardData(userId) {
  const numericUserId = Number(userId);
  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const memberships = await WorkspaceMember.findAll({
    where: { userId: numericUserId },
    attributes: ['workspaceId'],
  });
  const memberWorkspaceIds = memberships.map((m) => Number(m.workspaceId));
  const totalWorkspaceCount = memberWorkspaceIds.length;

  // Çalışma alanları kartları (en fazla 3 adet — A aşamasındaki kart bileşeniyle uyumlu)
  const workspaceCardsPromise =
    totalWorkspaceCount > 0
      ? getUserWorkspaceCards(numericUserId, { limit: 3, uidPrefix: 'dash' })
      : Promise.resolve([]);

  // Bana atanmış tamamlanmış görevler (toplam puan ve bu hafta +X için)
  const myCompletedTasksPromise =
    totalWorkspaceCount > 0
      ? Task.findAll({
          where: {
            workspaceId: memberWorkspaceIds,
            assignedTo: numericUserId,
            status: 'tamamlandi',
          },
          attributes: ['id', 'difficulty', 'completedAt', 'updatedAt'],
        })
      : Promise.resolve([]);

  // "Unutma!" kartı için bana atanmış, tamamlanmamış ve son tarihi olan görevler
  const myUpcomingCandidatesPromise =
    totalWorkspaceCount > 0
      ? Task.findAll({
          where: {
            workspaceId: memberWorkspaceIds,
            assignedTo: numericUserId,
            status: { [Op.ne]: 'tamamlandi' },
            dueDate: { [Op.ne]: null },
          },
          include: [
            {
              model: Workspace,
              as: 'workspace',
              attributes: ['id', 'name', 'slug'],
              required: true,
            },
          ],
          order: [['dueDate', 'ASC']],
        })
      : Promise.resolve([]);

  // Son Etkinlikler için üyesi olduğum alanlardaki en son eklenen ve en son tamamlanan görevler (G7: email çekilmez)
  const recentCreatedTasksPromise =
    totalWorkspaceCount > 0
      ? Task.findAll({
          where: { workspaceId: memberWorkspaceIds },
          attributes: ['id', 'title', 'createdAt', 'workspaceId', 'createdBy'],
          include: [
            {
              model: User,
              as: 'creator',
              attributes: ['id', 'firstName', 'lastName', 'avatar'],
              required: false,
            },
            {
              model: Workspace,
              as: 'workspace',
              attributes: ['id', 'name', 'slug'],
              required: true,
            },
          ],
          order: [['createdAt', 'DESC']],
          limit: 8,
        })
      : Promise.resolve([]);

  const recentClaimedTasksPromise =
    totalWorkspaceCount > 0
      ? Task.findAll({
          where: {
            workspaceId: memberWorkspaceIds,
            assignedTo: { [Op.ne]: null },
            claimedAt: { [Op.ne]: null },
          },
          attributes: ['id', 'title', 'claimedAt', 'workspaceId', 'assignedTo'],
          include: [
            {
              model: User,
              as: 'assignee',
              attributes: ['id', 'firstName', 'lastName', 'avatar'],
              required: false,
            },
            {
              model: Workspace,
              as: 'workspace',
              attributes: ['id', 'name', 'slug'],
              required: true,
            },
          ],
          order: [['claimedAt', 'DESC']],
          limit: 8,
        })
      : Promise.resolve([]);

  const recentCompletedTasksPromise =
    totalWorkspaceCount > 0
      ? Task.findAll({
          where: {
            workspaceId: memberWorkspaceIds,
            status: 'tamamlandi',
            completedAt: { [Op.ne]: null },
          },
          attributes: ['id', 'title', 'completedAt', 'workspaceId', 'assignedTo'],
          include: [
            {
              model: User,
              as: 'assignee',
              attributes: ['id', 'firstName', 'lastName', 'avatar'],
              required: false,
            },
            {
              model: Workspace,
              as: 'workspace',
              attributes: ['id', 'name', 'slug'],
              required: true,
            },
          ],
          order: [['completedAt', 'DESC']],
          limit: 8,
        })
      : Promise.resolve([]);

  const [
    workspaceCards,
    myCompletedTasks,
    myUpcomingCandidates,
    recentCreatedTasks,
    recentClaimedTasks,
    recentCompletedTasks,
    miniCalendarResult,
    community,
  ] = await Promise.all([
    workspaceCardsPromise,
    myCompletedTasksPromise,
    myUpcomingCandidatesPromise,
    recentCreatedTasksPromise,
    recentClaimedTasksPromise,
    recentCompletedTasksPromise,
    loadUserCalendarData(numericUserId, {
      query: { kapsam: 'benim' },
      preloadedWorkspaceIds: memberWorkspaceIds,
      referenceDate: now,
    }),
    getCommunityHighlights(),
  ]);

  // 1) Toplam puan, bu hafta +X, seviye ve seviye halkası hesabı
  let totalPoints = 0;
  let weeklyPoints = 0;
  for (const task of myCompletedTasks) {
    const pts = getDifficultyPoints(task.difficulty);
    totalPoints += pts;
    const completedDate = task.completedAt ? new Date(task.completedAt) : null;
    if (
      completedDate &&
      !Number.isNaN(completedDate.getTime()) &&
      completedDate.getTime() >= sevenDaysAgo.getTime()
    ) {
      weeklyPoints += pts;
    }
  }

  const level = calculateLevel(totalPoints);
  const levelPoints = totalPoints % LEVEL_STEP;
  const levelProgressRatio = levelPoints / LEVEL_STEP;
  const levelProgressPercent = Math.round(levelProgressRatio * 100);
  const ringDashOffset = Number(
    (LEVEL_RING_CIRCUMFERENCE * (1 - levelProgressRatio)).toFixed(2)
  );

  const score = {
    totalPoints,
    totalPointsFormatted: totalPoints.toLocaleString('tr-TR'),
    weeklyPoints,
    weeklyPointsFormatted: weeklyPoints.toLocaleString('tr-TR'),
    level,
    levelStep: LEVEL_STEP,
    levelPoints,
    pointsToNextLevel: LEVEL_STEP - levelPoints,
    levelProgressPercent,
    ringRadius: LEVEL_RING_RADIUS,
    ringCircumference: LEVEL_RING_CIRCUMFERENCE,
    ringDashOffset,
  };

  // 2) "Unutma!" kartı: bana atanmış, tamamlanmamış ve son tarihi olan görevler (dueDate ASC).
  // Gecikmiş (son tarihi geçmiş) görevler de dahildir ve en acil görev olarak "Gecikti" etiketiyle gösterilir.
  const chosenReminder = myUpcomingCandidates[0] || null;

  let reminderTask = null;
  if (chosenReminder) {
    const overdue = isTaskOverdue(chosenReminder, now);
    const isToday =
      !overdue && formatDateInputValue(chosenReminder.dueDate) === formatDateInputValue(now);
    reminderTask = {
      id: chosenReminder.id,
      title: chosenReminder.title,
      workspaceName: chosenReminder.workspace.name,
      workspaceSlug: chosenReminder.workspace.slug,
      dueDateFormatted: formatDateTr(chosenReminder.dueDate),
      isOverdue: overdue,
      isToday,
    };
  }

  // 3) Son Etkinlikler (created_at, claimed_at ve completed_at olaylarını birleştirip en yeni 5 olayı seç)
  const rawEvents = [];

  for (const t of recentCreatedTasks) {
    if (!t.createdAt) continue;
    const actor = t.creator || null;
    const actorId = actor ? Number(actor.id) : null;
    const isSelf = actorId === numericUserId;
    const fullName = actor ? formatUserFullName(actor) : 'Bir üye';
    rawEvents.push({
      type: 'created',
      isSelf,
      timestamp: new Date(t.createdAt),
      actorShortName: isSelf ? 'Sen' : formatUserShortName(actor),
      actionText: isSelf ? 'yeni bir görev ekledin' : 'yeni bir görev ekledi',
      initials: actor ? buildInitials(fullName) : '+',
      colorIndex: actorId ? pickMemberColorIndex(actorId) : 3,
      avatarUrl: actor ? buildPublicUrl('avatar', actor.avatar) : '',
      taskTitle: t.title,
      workspaceName: t.workspace.name,
      workspaceSlug: t.workspace.slug,
      relativeTime: formatRelativeTimeTr(t.createdAt, now),
    });
  }

  for (const t of recentClaimedTasks) {
    if (!t.claimedAt) continue;
    const actor = t.assignee || null;
    const actorId = actor ? Number(actor.id) : null;
    const isSelf = actorId === numericUserId;
    const fullName = actor ? formatUserFullName(actor) : 'Bir üye';
    rawEvents.push({
      type: 'claimed',
      isSelf,
      timestamp: new Date(t.claimedAt),
      actorShortName: isSelf ? 'Sen' : formatUserShortName(actor),
      actionText: isSelf ? 'havuzdan görev aldın' : 'havuzdan görev aldı',
      initials: actor ? buildInitials(fullName) : 'SB',
      colorIndex: actorId ? pickMemberColorIndex(actorId) : 2,
      avatarUrl: actor ? buildPublicUrl('avatar', actor.avatar) : '',
      taskTitle: t.title,
      workspaceName: t.workspace.name,
      workspaceSlug: t.workspace.slug,
      relativeTime: formatRelativeTimeTr(t.claimedAt, now),
    });
  }

  for (const t of recentCompletedTasks) {
    if (!t.completedAt) continue;
    const actor = t.assignee || null;
    const actorId = actor ? Number(actor.id) : null;
    const isSelf = actorId === numericUserId;
    const fullName = actor ? formatUserFullName(actor) : 'Bir üye';
    rawEvents.push({
      type: 'completed',
      timestamp: new Date(t.completedAt),
      actorShortName: isSelf ? 'Sen' : formatUserShortName(actor),
      actionText: isSelf ? 'bir görevi tamamladın' : 'görev tamamladı',
      initials: actor ? buildInitials(fullName) : '✓',
      colorIndex: actorId ? pickMemberColorIndex(actorId) : 6,
      avatarUrl: actor ? buildPublicUrl('avatar', actor.avatar) : '',
      taskTitle: t.title,
      workspaceName: t.workspace.name,
      workspaceSlug: t.workspace.slug,
      relativeTime: formatRelativeTimeTr(t.completedAt, now),
    });
  }

  rawEvents.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  const recentActivities = rawEvents.slice(0, 5);

  return {
    score,
    workspaces: workspaceCards,
    totalWorkspaceCount,
    reminderTask,
    miniCalendar: miniCalendarResult.calendar,
    recentActivities,
    dailyQuote: getDailyQuote(now),
    mascot: {
      exists: HAS_MASCOT_IMAGE,
      src: MASCOT_PUBLIC_PATH,
      alt: 'Elinde renkli yapboz parçası tutan Sıra Bende maskotu',
      message: 'Harika gidiyorsun!',
    },
    community,
  };
}

module.exports = {
  HAS_MASCOT_IMAGE,
  formatRelativeTimeTr,
  getSidebarTaskSummary,
  getCommunityHighlights,
  getUserDashboardData,
};
