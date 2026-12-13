'use strict';

const { Op } = require('sequelize');
const {
  sequelize,
  User,
  Workspace,
  WorkspaceMember,
  Task,
  Announcement,
  GalleryImage,
  Faq,
  Question,
  Answer,
  UserSession,
  VisitorLog,
} = require('../models');
const AppError = require('../utils/AppError');
const { setFlash } = require('../utils/flash');
const { formatDateTr } = require('../utils/taskHelpers');
const { collectFieldErrors, parsePositiveId } = require('../utils/validation');
const {
  buildInitials,
  pickMemberColorIndex,
} = require('../middleware/locals');
const { buildPublicUrl } = require('../middleware/upload');
const {
  getSiteStats,
  invalidateStatsCache,
} = require('../middleware/visitorTracker');

const ISTANBUL_TZ = 'Europe/Istanbul';
const USERS_PAGE_SIZE = 20;
const QUESTIONS_PAGE_SIZE = 20;
const ONLINE_WINDOW_MS = 5 * 60 * 1000; // Son 5 dakika

/**
 * Sayfa numarasını (?sayfa= veya gizli form alanını) pozitif tam sayıya çevirir; geçersizse 1 döner.
 */
function parsePageNumber(raw) {
  const str = typeof raw === 'string' ? raw.trim() : '';
  return /^[1-9]\d{0,5}$/.test(str) ? Number(str) : 1;
}

/**
 * Arama terimini (?q= veya gizli form alanını) temizler ve en fazla 100 karakterle sınırlar.
 */
function sanitizeSearchQuery(raw) {
  if (typeof raw !== 'string') {
    return '';
  }
  return raw.replace(/\s+/g, ' ').trim().slice(0, 100);
}

/**
 * SQL LIKE sorgusunda kullanıcının girdiği %, _ ve \ karakterlerinin joker olarak çalışmasını engeller.
 * Değer yine Sequelize üzerinden parametreli gönderilir (SECURITY.md §8).
 */
function escapeLikeWildcards(text) {
  return text.replace(/[\\%_]/g, '\\$&');
}

/**
 * Kullanıcı listesi işlemlerinden sonra aynı sayfa/arama görünümüne dönmek için
 * YALNIZCA '/admin/kullanicilar' ile başlayan güvenli uygulama içi adres üretir.
 */
function buildAdminUsersReturnUrl(body) {
  const safe = body && typeof body === 'object' ? body : {};
  const q = sanitizeSearchQuery(safe.q);
  const page = parsePageNumber(safe.page);
  const params = new URLSearchParams();
  if (q) {
    params.set('q', q);
  }
  if (page > 1) {
    params.set('sayfa', String(page));
  }
  const qs = params.toString();
  return qs ? `/admin/kullanicilar?${qs}` : '/admin/kullanicilar';
}

/**
 * Kullanıcı ad-soyad metnini güvenli biçimde birleştirir.
 */
function formatFullName(user) {
  if (!user) {
    return 'Kullanıcı';
  }
  const full = `${user.firstName || ''} ${user.lastName || ''}`.replace(/\s+/g, ' ').trim();
  return full || 'Kullanıcı';
}

/**
 * Ortak avatar.ejs partial'ının beklediği kişi görünüm nesnesini üretir.
 */
function buildAvatarPerson(user, fallbackId = null) {
  const fullName = formatFullName(user);
  const userId = user && user.id ? Number(user.id) : Number(fallbackId) || null;
  return {
    initials: buildInitials(fullName),
    colorIndex: pickMemberColorIndex(userId),
    avatarUrl: user && user.avatar ? buildPublicUrl('avatar', user.avatar) : null,
  };
}

/**
 * Europe/Istanbul saat dilimine göre YYYY-MM-DD tarih anahtarı üretir.
 */
function formatIstanbulDateKey(dateVal) {
  const d = dateVal instanceof Date ? dateVal : new Date(dateVal);
  return new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: ISTANBUL_TZ,
  }).format(d);
}

/**
 * Son 7 günün (6 gün öncesinden bugüne) günlük ziyaretçi sayılarını ve
 * satır içi style gerektirmeyen SVG çubuk genişlik yüzdelerini (0..100) hesaplar.
 */
async function getLast7DaysVisitorSeries() {
  const todayKey = formatIstanbulDateKey(new Date());
  const [yearStr, monthStr, dayStr] = todayKey.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);

  const dayFormatter = new Intl.DateTimeFormat('tr-TR', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: ISTANBUL_TZ,
  });

  const shortDateFormatter = new Intl.DateTimeFormat('tr-TR', {
    day: 'numeric',
    month: 'short',
    timeZone: ISTANBUL_TZ,
  });

  const days = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    // Öğle UTC (15:00 İstanbul) kullanılarak gün sınırı kaymaları önlenir
    const refDate = new Date(Date.UTC(year, month - 1, day - offset, 12, 0, 0));
    const dateKey = formatIstanbulDateKey(refDate);
    const isToday = offset === 0;
    const label = isToday
      ? `Bugün · ${shortDateFormatter.format(refDate)}`
      : dayFormatter.format(refDate);

    days.push({
      dateKey,
      label,
      isToday,
      count: 0,
      barWidth: 0,
    });
  }

  const dateKeys = days.map((d) => d.dateKey);
  const grouped = await VisitorLog.findAll({
    attributes: [
      'visitDate',
      [sequelize.fn('COUNT', sequelize.col('id')), 'cnt'],
    ],
    where: {
      visitDate: { [Op.in]: dateKeys },
    },
    group: ['visitDate'],
    raw: true,
  });

  const countByDate = new Map();
  for (const row of grouped) {
    const rawDate = row.visitDate ?? row.visit_date;
    if (!rawDate) continue;
    const normalizedKey =
      typeof rawDate === 'string'
        ? rawDate.slice(0, 10)
        : formatIstanbulDateKey(rawDate);
    countByDate.set(normalizedKey, Number(row.cnt) || 0);
  }

  let maxCount = 0;
  for (const item of days) {
    item.count = countByDate.get(item.dateKey) || 0;
    if (item.count > maxCount) {
      maxCount = item.count;
    }
  }

  for (const item of days) {
    if (maxCount === 0 || item.count === 0) {
      item.barWidth = 0;
    } else {
      // Sıfırdan büyük günler görselde kaybolmasın diye en az %4 genişlik alır
      item.barWidth = Math.max(4, Math.round((item.count / maxCount) * 100));
    }
  }

  return {
    days,
    maxCount,
    weekTotal: days.reduce((sum, item) => sum + item.count, 0),
  };
}

/**
 * Son görülme tarihini Türkçe göreli zamana ("az önce", "2 dk önce") çevirir.
 */
function formatRelativeLastSeenTr(dateVal, referenceDate = new Date()) {
  if (!dateVal) {
    return '';
  }
  const target = dateVal instanceof Date ? dateVal : new Date(dateVal);
  if (Number.isNaN(target.getTime())) {
    return '';
  }
  const diffSec = Math.max(0, Math.floor((referenceDate.getTime() - target.getTime()) / 1000));
  if (diffSec < 45) {
    return 'az önce';
  }
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 1) {
    return '1 dk önce';
  }
  if (diffMin < 60) {
    return `${diffMin} dk önce`;
  }
  const diffHours = Math.floor(diffMin / 60);
  return `${diffHours} saat önce`;
}

/**
 * Son görülme saatini Europe/Istanbul saat diliminde HH:DD:SS olarak biçimlendirir.
 */
function formatClockTimeTr(dateVal) {
  if (!dateVal) {
    return '';
  }
  const target = dateVal instanceof Date ? dateVal : new Date(dateVal);
  if (Number.isNaN(target.getTime())) {
    return '';
  }
  return new Intl.DateTimeFormat('tr-TR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    timeZone: ISTANBUL_TZ,
  }).format(target);
}

/* ============================ 1) GENEL ÖZET (/admin) ============================ */

/**
 * GET /admin — Sayı kartları, son 7 günün ziyaretçi çubukları ve yönetim kartları.
 * Gizlilik (SECURITY.md §15): Çalışma alanlarının adları ve görev içerikleri çekilmez; yalnızca sayılar alınır.
 */
async function getAdminHome(req, res) {
  invalidateStatsCache();

  const [
    siteStats,
    userTotal,
    userActive,
    workspaceTotal,
    taskTotal,
    taskCompleted,
    announcementTotal,
    announcementDrafts,
    faqTotal,
    faqInactive,
    galleryTotal,
    questionTotal,
    answerTotal,
    visitorChart,
  ] = await Promise.all([
    getSiteStats(),
    User.count(),
    User.count({ where: { isActive: true } }),
    Workspace.count(),
    Task.count(),
    Task.count({ where: { status: 'tamamlandi' } }),
    Announcement.count(),
    Announcement.count({ where: { isPublished: false } }),
    Faq.count(),
    Faq.count({ where: { isActive: false } }),
    GalleryImage.count(),
    Question.count(),
    Answer.count(),
    getLast7DaysVisitorSeries(),
  ]);

  // Sayfadaki çevrimiçi/ziyaretçi sayıları ile footer birebir aynı olsun
  res.locals.stats = siteStats;

  const userInactive = Math.max(0, userTotal - userActive);

  return res.render('admin/index', {
    pageTitle: 'Admin Paneli',
    counts: {
      userTotal,
      userActive,
      userInactive,
      workspaceTotal,
      taskTotal,
      taskCompleted,
      todayVisitors: siteStats.todayVisitors,
      totalVisitors: siteStats.totalVisitors,
      onlineTotal: siteStats.onlineTotal,
      onlineMembers: siteStats.onlineMembers,
      onlineGuests: siteStats.onlineGuests,
      announcementTotal,
      announcementDrafts,
      faqTotal,
      faqInactive,
      galleryTotal,
      questionTotal,
      answerTotal,
    },
    visitorChart,
  });
}

/* ============================ 2) KULLANICILAR (/admin/kullanicilar) ============================ */

/**
 * GET /admin/kullanicilar — Arama (?q=), sayfalama (sayfa başı 20) ve üye olunan çalışma alanı sayısı.
 * E-posta yalnızca kendi profilinde ve admin panelinde gösterilir (G7, SECURITY.md §15).
 * Çalışma alanı adları veya görev içerikleri gösterilmez; yalnızca üyelik sayısı hesaplanır.
 */
async function adminListUsers(req, res) {
  const searchQuery = sanitizeSearchQuery(req.query.q);
  let page = parsePageNumber(req.query.sayfa);

  let where = {};
  if (searchQuery) {
    const likePattern = `%${escapeLikeWildcards(searchQuery)}%`;
    where = {
      [Op.or]: [
        { firstName: { [Op.like]: likePattern } },
        { lastName: { [Op.like]: likePattern } },
        { email: { [Op.like]: likePattern } },
        sequelize.where(
          sequelize.fn(
            'CONCAT',
            sequelize.col('first_name'),
            ' ',
            sequelize.col('last_name')
          ),
          { [Op.like]: likePattern }
        ),
      ],
    };
  }

  const [total, activeAdminCount] = await Promise.all([
    User.count({ where }),
    User.count({ where: { role: 'admin', isActive: true } }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / USERS_PAGE_SIZE));
  if (page > totalPages) {
    page = totalPages;
  }

  // defaultScope zaten passwordHash'i hariç tutar; burada izin verilen sütunlar açıkça seçilir
  const rows = await User.findAll({
    where,
    attributes: [
      'id',
      'firstName',
      'lastName',
      'email',
      'role',
      'avatar',
      'isActive',
      'createdAt',
    ],
    order: [
      ['createdAt', 'DESC'],
      ['id', 'DESC'],
    ],
    limit: USERS_PAGE_SIZE,
    offset: (page - 1) * USERS_PAGE_SIZE,
  });

  const userIds = rows.map((u) => u.id);
  const membershipCountMap = new Map();

  if (userIds.length > 0) {
    const groupedMemberships = await WorkspaceMember.findAll({
      where: { userId: userIds },
      attributes: [
        'userId',
        [sequelize.fn('COUNT', sequelize.col('id')), 'cnt'],
      ],
      group: ['userId'],
      raw: true,
    });

    for (const item of groupedMemberships) {
      const uid = Number(item.userId ?? item.user_id);
      membershipCountMap.set(uid, Number(item.cnt) || 0);
    }
  }

  const currentAdminId = Number(req.session.userId);
  const users = rows.map((u) => {
    const isSelf = u.id === currentAdminId;
    const isLastActiveAdmin =
      u.role === 'admin' && u.isActive && activeAdminCount <= 1;

    return {
      id: u.id,
      fullName: formatFullName(u),
      email: u.email,
      role: u.role,
      roleLabel: u.role === 'admin' ? 'Yönetici' : 'Kullanıcı',
      isActive: Boolean(u.isActive),
      createdFormatted: formatDateTr(u.createdAt),
      workspaceCount: membershipCountMap.get(u.id) || 0,
      isSelf,
      isLastActiveAdmin,
      avatarPerson: buildAvatarPerson(u),
    };
  });

  return res.render('admin/users/index', {
    pageTitle: 'Kullanıcıları Yönet',
    users,
    searchQuery,
    page,
    totalPages,
    total,
    activeAdminCount,
  });
}

/**
 * POST /admin/kullanicilar/:id/durum — Kullanıcıyı aktif/pasif yapar.
 * Sunucu kuralları:
 * 1) Admin kendi hesabını pasife alamaz.
 * 2) Sistemdeki son aktif admin pasife alınamaz (transaction kilidiyle korunur).
 * 3) Pasife alınan kullanıcının çevrimiçi kaydı silinir; açık oturumu da ilk korumalı istekte isAuth tarafından düşürülür.
 */
async function adminUpdateUserStatus(req, res) {
  const id = parsePositiveId(req.params.id);
  if (!id) {
    throw new AppError('Kullanıcı bulunamadı.', 404);
  }

  const returnUrl = buildAdminUsersReturnUrl(req.body);
  const errors = collectFieldErrors(req);
  if (errors) {
    setFlash(req, 'error', errors.status || 'Geçersiz durum işlemi.');
    return res.redirect(returnUrl);
  }

  // Mass assignment engeli: body'den yalnızca doğrulanmış status okunur
  const targetActive = req.body.status === 'aktif';
  const currentAdminId = Number(req.session.userId);

  if (id === currentAdminId && !targetActive) {
    setFlash(req, 'error', 'Kendi hesabını pasife alamazsın.');
    return res.redirect(returnUrl);
  }

  const outcome = await sequelize.transaction(async (transaction) => {
    const targetUser = await User.findByPk(id, {
      attributes: ['id', 'firstName', 'lastName', 'role', 'isActive'],
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!targetUser) {
      return { notFound: true };
    }

    if (targetUser.id === currentAdminId && !targetActive) {
      return { error: 'Kendi hesabını pasife alamazsın.' };
    }

    if (!targetActive && targetUser.isActive && targetUser.role === 'admin') {
      const activeAdmins = await User.findAll({
        where: { role: 'admin', isActive: true },
        attributes: ['id'],
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (activeAdmins.length <= 1) {
        return { error: 'Sistemdeki son aktif yönetici pasife alınamaz.' };
      }
    }

    targetUser.isActive = targetActive;
    await targetUser.save({ fields: ['isActive'], transaction });

    if (!targetActive) {
      await UserSession.destroy({
        where: { userId: targetUser.id },
        transaction,
      });
    }

    return {
      fullName: formatFullName(targetUser),
      isActive: targetActive,
    };
  });

  if (outcome.notFound) {
    throw new AppError('Kullanıcı bulunamadı.', 404);
  }

  if (outcome.error) {
    setFlash(req, 'error', outcome.error);
    return res.redirect(returnUrl);
  }

  if (!outcome.isActive) {
    invalidateStatsCache();
  }

  setFlash(
    req,
    'success',
    outcome.isActive
      ? `${outcome.fullName} hesabı yeniden aktif edildi.`
      : `${outcome.fullName} hesabı pasife alındı; açık oturumu ilk istekte sonlandırılacak.`
  );
  return res.redirect(returnUrl);
}

/**
 * POST /admin/kullanicilar/:id/rol — Platform rolünü değiştirir (user <-> admin).
 * Sunucu kuralları:
 * 1) Admin kendi yönetici yetkisini düşüremez.
 * 2) Sistemdeki son aktif admin 'user' rolüne düşürülemez (transaction kilidiyle korunur).
 */
async function adminUpdateUserRole(req, res) {
  const id = parsePositiveId(req.params.id);
  if (!id) {
    throw new AppError('Kullanıcı bulunamadı.', 404);
  }

  const returnUrl = buildAdminUsersReturnUrl(req.body);
  const errors = collectFieldErrors(req);
  if (errors) {
    setFlash(req, 'error', errors.role || 'Geçersiz rol seçimi.');
    return res.redirect(returnUrl);
  }

  // Mass assignment engeli: body'den yalnızca doğrulanmış role okunur
  const targetRole = req.body.role === 'admin' ? 'admin' : 'user';
  const currentAdminId = Number(req.session.userId);

  if (id === currentAdminId && targetRole !== 'admin') {
    setFlash(req, 'error', 'Kendi yönetici yetkini kaldıramazsın.');
    return res.redirect(returnUrl);
  }

  const outcome = await sequelize.transaction(async (transaction) => {
    const targetUser = await User.findByPk(id, {
      attributes: ['id', 'firstName', 'lastName', 'role', 'isActive'],
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!targetUser) {
      return { notFound: true };
    }

    if (targetUser.id === currentAdminId && targetRole !== 'admin') {
      return { error: 'Kendi yönetici yetkini kaldıramazsın.' };
    }

    if (
      targetRole === 'user' &&
      targetUser.role === 'admin' &&
      targetUser.isActive
    ) {
      const activeAdmins = await User.findAll({
        where: { role: 'admin', isActive: true },
        attributes: ['id'],
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (activeAdmins.length <= 1) {
        return { error: 'Sistemdeki son aktif yöneticinin rolü kullanıcı yapılamaz.' };
      }
    }

    targetUser.role = targetRole;
    await targetUser.save({ fields: ['role'], transaction });

    return {
      fullName: formatFullName(targetUser),
      role: targetRole,
    };
  });

  if (outcome.notFound) {
    throw new AppError('Kullanıcı bulunamadı.', 404);
  }

  if (outcome.error) {
    setFlash(req, 'error', outcome.error);
    return res.redirect(returnUrl);
  }

  setFlash(
    req,
    'success',
    outcome.role === 'admin'
      ? `${outcome.fullName} kullanıcısına sistem yöneticisi yetkisi verildi.`
      : `${outcome.fullName} kullanıcısının rolü standart kullanıcı olarak güncellendi.`
  );
  return res.redirect(returnUrl);
}

/* ============================ 3) SORU-CEVAP (/admin/sorular) ============================ */

/**
 * GET /admin/sorular — Topluluk soruları moderasyon listesi (sayfa başı 20).
 */
async function adminListQuestions(req, res) {
  let page = parsePageNumber(req.query.sayfa);

  const total = await Question.count();
  const totalPages = Math.max(1, Math.ceil(total / QUESTIONS_PAGE_SIZE));
  if (page > totalPages) {
    page = totalPages;
  }

  const rows = await Question.findAll({
    attributes: ['id', 'userId', 'title', 'slug', 'createdAt'],
    include: [
      {
        model: User,
        as: 'author',
        attributes: ['id', 'firstName', 'lastName', 'avatar'],
        required: false,
      },
    ],
    order: [
      ['createdAt', 'DESC'],
      ['id', 'DESC'],
    ],
    limit: QUESTIONS_PAGE_SIZE,
    offset: (page - 1) * QUESTIONS_PAGE_SIZE,
  });

  const questionIds = rows.map((q) => q.id);
  const answerCountMap = new Map();

  if (questionIds.length > 0) {
    const groupedAnswers = await Answer.findAll({
      where: { questionId: questionIds },
      attributes: [
        'questionId',
        [sequelize.fn('COUNT', sequelize.col('id')), 'cnt'],
      ],
      group: ['questionId'],
      raw: true,
    });

    for (const item of groupedAnswers) {
      const qid = Number(item.questionId ?? item.question_id);
      answerCountMap.set(qid, Number(item.cnt) || 0);
    }
  }

  const questions = rows.map((q) => ({
    id: q.id,
    title: q.title,
    slug: q.slug,
    authorName: formatFullName(q.author),
    authorAvatar: buildAvatarPerson(q.author, q.userId),
    dateFormatted: formatDateTr(q.createdAt),
    answerCount: answerCountMap.get(q.id) || 0,
  }));

  return res.render('admin/questions/index', {
    pageTitle: 'Soru-Cevap Moderasyonu',
    questions,
    page,
    totalPages,
    total,
  });
}

/**
 * POST /admin/sorular/:id/sil — Soruyu siler; bağlı cevaplar ON DELETE CASCADE ile otomatik silinir.
 */
async function adminDeleteQuestion(req, res) {
  const id = parsePositiveId(req.params.id);
  if (!id) {
    throw new AppError('Soru bulunamadı.', 404);
  }

  const question = await Question.findByPk(id);
  if (!question) {
    throw new AppError('Soru bulunamadı.', 404);
  }

  const title = question.title;
  await question.destroy();

  setFlash(req, 'success', `"${title}" sorusu ve bağlı cevapları silindi.`);
  return res.redirect('/admin/sorular');
}

/* ============================ 4) ÇEVRİMİÇİ (/admin/cevrimici) ============================ */

/**
 * GET /admin/cevrimici — Son 5 dakikada aktif üyelerin tekilleştirilmiş listesi + misafir sayısı.
 * Gizlilik (SECURITY.md §15): IP adresi saklanmaz ve gösterilmez; visitor_id çerez değeri de ekrana taşınmaz.
 */
async function adminListOnline(req, res) {
  invalidateStatsCache();

  const now = new Date();
  const fiveMinutesAgo = new Date(now.getTime() - ONLINE_WINDOW_MS);

  const [siteStats, activeRows] = await Promise.all([
    getSiteStats(),
    UserSession.findAll({
      where: {
        lastSeenAt: { [Op.gte]: fiveMinutesAgo },
      },
      attributes: ['userId', 'lastSeenAt'],
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'firstName', 'lastName', 'role', 'avatar', 'isActive'],
          required: false,
        },
      ],
      order: [['lastSeenAt', 'DESC']],
    }),
  ]);

  res.locals.stats = siteStats;

  const seenMemberIds = new Set();
  const onlineMembers = [];
  let guestCount = 0;

  for (const row of activeRows) {
    if (row.userId !== null && typeof row.userId !== 'undefined') {
      const uid = Number(row.userId);
      if (seenMemberIds.has(uid)) {
        continue;
      }
      seenMemberIds.add(uid);

      onlineMembers.push({
        id: uid,
        fullName: formatFullName(row.user),
        role: row.user && row.user.role === 'admin' ? 'admin' : 'user',
        roleLabel: row.user && row.user.role === 'admin' ? 'Yönetici' : 'Kullanıcı',
        isSelf: uid === Number(req.session.userId),
        lastSeenClock: formatClockTimeTr(row.lastSeenAt),
        lastSeenDate: formatDateTr(row.lastSeenAt),
        lastSeenRelative: formatRelativeLastSeenTr(row.lastSeenAt, now),
        avatarPerson: buildAvatarPerson(row.user, uid),
      });
    } else {
      guestCount += 1;
    }
  }

  return res.render('admin/online/index', {
    pageTitle: 'Çevrimiçi Kullanıcılar',
    onlineMembers,
    guestCount,
    totalOnline: onlineMembers.length + guestCount,
  });
}

module.exports = {
  getAdminHome,
  adminListUsers,
  adminUpdateUserStatus,
  adminUpdateUserRole,
  adminListQuestions,
  adminDeleteQuestion,
  adminListOnline,
};
