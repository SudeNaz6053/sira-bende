'use strict';

const crypto = require('crypto');
const { Op } = require('sequelize');
const { VisitorLog, UserSession } = require('../models');

/**
 * Ziyaretçi sayacı (C1 — çerez yöntemi) ve Çevrimiçi kullanıcı takibi (C2 — user_sessions).
 *
 * Gizlilik ve güvenlik ilkeleri (SECURITY.md §3, §15):
 * - IP adresi veya User-Agent kesinlikle okunmaz, işlenmez ve veritabanında saklanmaz.
 * - Ziyaretçi sayacı "sb_visited=<YYYY-MM-DD>" (Europe/Istanbul) çereziyle günde 1 kez sayar.
 * - Sadece başarılı (2xx) HTML sayfa GET render'ları sayılır; statik dosyalar (/css, /js, /img,
 *   /uploads, /favicon), XML (/sitemap.xml), POST istekleri, yönlendirmeler ve 4xx/5xx hata sayfaları sayılmaz.
 * - Çevrimiçi takibinde aynı oturum için veritabanına en fazla dakikada 1 kez last_seen_at yazılır.
 * - Footer sayıları her istekte ağır sorgu atmaması için 60 saniye bellekte önbelleklenir.
 */

const ISTANBUL_TZ = 'Europe/Istanbul';
const VISITED_COOKIE_NAME = 'sb_visited';
const ONLINE_COOKIE_NAME = 'visitor_id';

const STATS_CACHE_TTL_MS = 60 * 1000; // 60 saniye
const SESSION_TOUCH_INTERVAL_MS = 60 * 1000; // Aynı oturum için en fazla dakikada 1 güncelleme
const ONLINE_WINDOW_MS = 5 * 60 * 1000; // Son 5 dakika

const UUID_V4_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const EXCLUDED_PREFIXES = [
  '/css/',
  '/js/',
  '/img/',
  '/uploads/',
  '/favicon',
];

const EXCLUDED_EXTENSIONS = [
  '.css',
  '.js',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.gif',
  '.svg',
  '.ico',
  '.xml',
  '.json',
  '.map',
  '.woff',
  '.woff2',
];

// 60 saniyelik bellek içi istatistik önbelleği
const statsCache = {
  cachedAtMs: 0,
  todayStr: '',
  data: {
    todayVisitors: 0,
    totalVisitors: 0,
    onlineTotal: 0,
    onlineMembers: 0,
    onlineGuests: 0,
  },
};

// Oturum başına son last_seen_at güncelleme zamanı: Map<visitorId, { touchedAtMs: number, userId: number|null }>
const lastSessionTouchMap = new Map();

/**
 * Europe/Istanbul saat dilimine göre bugünün YYYY-MM-DD tarih dizgesini döner.
 */
function getIstanbulTodayString(referenceDate = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: ISTANBUL_TZ,
  }).format(referenceDate);
}

/**
 * Europe/Istanbul (+03:00) gün sonunu (23:59:59.999) Date nesnesi olarak döner.
 */
function getIstanbulMidnightExpiry(todayStr) {
  return new Date(`${todayStr}T23:59:59.999+03:00`);
}

function invalidateStatsCache() {
  statsCache.cachedAtMs = 0;
}

function getLastCachedStatsSnapshot() {
  return { ...statsCache.data };
}

/**
 * Bellek haritasının sınırsız büyümemesi için 10 dakikadan eski zaman damgalarını temizler.
 */
function pruneStaleTouchEntries(nowMs) {
  if (lastSessionTouchMap.size < 400) {
    return;
  }
  const cutoff = nowMs - 10 * 60 * 1000;
  for (const [key, entry] of lastSessionTouchMap.entries()) {
    if (entry.touchedAtMs < cutoff) {
      lastSessionTouchMap.delete(key);
    }
  }
}

/**
 * İsteğin izlemeye aday bir HTML GET isteği olup olmadığını kontrol eder.
 */
function isCandidateHtmlGetRequest(req) {
  if (!req || req.method !== 'GET') {
    return false;
  }
  const reqPath = (req.path || '/').toLowerCase();
  if (reqPath === '/sitemap.xml') {
    return false;
  }
  for (const prefix of EXCLUDED_PREFIXES) {
    if (reqPath === prefix.slice(0, -1) || reqPath.startsWith(prefix)) {
      return false;
    }
  }
  for (const ext of EXCLUDED_EXTENSIONS) {
    if (reqPath.endsWith(ext)) {
      return false;
    }
  }
  return true;
}

/**
 * Ziyaretçi ve çevrimiçi sayılarını 60 saniyelik önbellekle veritabanından getirir.
 */
async function getSiteStats() {
  const now = new Date();
  const nowMs = now.getTime();
  const todayStr = getIstanbulTodayString(now);

  if (
    statsCache.cachedAtMs > 0 &&
    statsCache.todayStr === todayStr &&
    nowMs - statsCache.cachedAtMs < STATS_CACHE_TTL_MS
  ) {
    return { ...statsCache.data };
  }

  const fiveMinutesAgo = new Date(nowMs - ONLINE_WINDOW_MS);

  const [todayVisitors, totalVisitors, activeSessions] = await Promise.all([
    VisitorLog.count({
      where: { visitDate: todayStr },
    }),
    VisitorLog.count(),
    UserSession.findAll({
      where: {
        lastSeenAt: { [Op.gte]: fiveMinutesAgo },
      },
      attributes: ['visitorId', 'userId'],
    }),
  ]);

  const onlineMemberIds = new Set();
  let onlineGuests = 0;

  for (const row of activeSessions) {
    if (row.userId !== null && typeof row.userId !== 'undefined') {
      onlineMemberIds.add(Number(row.userId));
    } else {
      onlineGuests += 1;
    }
  }

  const onlineMembers = onlineMemberIds.size;
  const onlineTotal = onlineMembers + onlineGuests;

  statsCache.cachedAtMs = nowMs;
  statsCache.todayStr = todayStr;
  statsCache.data = {
    todayVisitors,
    totalVisitors,
    onlineTotal,
    onlineMembers,
    onlineGuests,
  };

  return { ...statsCache.data };
}

/**
 * C1: "sb_visited" çerezi yoksa veya bugünün tarihi değilse visitor_logs'a satır ekler
 * ve gece yarısına kadar geçerli çerezi ayarlar (IP veya user-agent saklanmaz).
 */
async function recordDailyVisitIfNeeded(req, res, todayStr) {
  const visitedCookie =
    req.cookies && typeof req.cookies[VISITED_COOKIE_NAME] === 'string'
      ? req.cookies[VISITED_COOKIE_NAME].trim()
      : '';

  if (visitedCookie === todayStr) {
    return false;
  }

  await VisitorLog.create({
    visitorId: crypto.randomUUID(),
    visitDate: todayStr,
  });

  if (!res.headersSent) {
    res.cookie(VISITED_COOKIE_NAME, todayStr, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.COOKIE_SECURE === 'true',
      path: '/',
      expires: getIstanbulMidnightExpiry(todayStr),
    });
  }

  invalidateStatsCache();
  return true;
}

/**
 * C2: Çevrimiçi kullanıcı takibi (user_sessions.last_seen_at).
 * Aynı oturum için veritabanını en fazla dakikada 1 kez günceller (durum değişimi hariç).
 */
async function touchOnlineSessionIfNeeded(req, res, now) {
  const nowMs = now.getTime();
  pruneStaleTouchEntries(nowMs);

  const cookieVal =
    req.cookies && typeof req.cookies[ONLINE_COOKIE_NAME] === 'string'
      ? req.cookies[ONLINE_COOKIE_NAME].trim()
      : '';

  let visitorId = UUID_V4_REGEX.test(cookieVal) ? cookieVal : '';
  const isNewCookie = !visitorId;

  if (isNewCookie) {
    visitorId = crypto.randomUUID();
    if (!res.headersSent) {
      res.cookie(ONLINE_COOKIE_NAME, visitorId, {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.COOKIE_SECURE === 'true',
        path: '/',
        maxAge: 365 * 24 * 60 * 60 * 1000, // 1 yıl (kişisel veri taşımaz, yalnızca rastgele UUID)
      });
    }
  }

  const currentUserId =
    req.session && req.session.userId ? Number(req.session.userId) : null;

  const prevTouch = lastSessionTouchMap.get(visitorId);
  const authChanged = !prevTouch || prevTouch.userId !== currentUserId;
  const intervalElapsed =
    !prevTouch || nowMs - prevTouch.touchedAtMs >= SESSION_TOUCH_INTERVAL_MS;

  if (!authChanged && !intervalElapsed) {
    return false;
  }

  const existingSession = await UserSession.findOne({
    where: { visitorId },
  });

  if (existingSession) {
    await existingSession.update({
      userId: currentUserId,
      lastSeenAt: now,
    });
  } else {
    try {
      await UserSession.create({
        visitorId,
        userId: currentUserId,
        lastSeenAt: now,
      });
    } catch (err) {
      if (err && err.name === 'SequelizeUniqueConstraintError') {
        await UserSession.update(
          { userId: currentUserId, lastSeenAt: now },
          { where: { visitorId } }
        );
      } else {
        throw err;
      }
    }
  }

  lastSessionTouchMap.set(visitorId, {
    touchedAtMs: nowMs,
    userId: currentUserId,
  });

  if (authChanged || isNewCookie) {
    invalidateStatsCache();
    return true;
  }

  return false;
}

/**
 * Çıkış (POST /cikis) yapıldığında ilgili oturumun çevrimiçi kaydını siler ve önbelleği sıfırlar (C2).
 */
async function removeOnlineSession(req) {
  try {
    const cookieVal =
      req && req.cookies && typeof req.cookies[ONLINE_COOKIE_NAME] === 'string'
        ? req.cookies[ONLINE_COOKIE_NAME].trim()
        : '';

    if (UUID_V4_REGEX.test(cookieVal)) {
      lastSessionTouchMap.delete(cookieVal);
      await UserSession.destroy({
        where: { visitorId: cookieVal },
      });
      invalidateStatsCache();
    }
  } catch (_err) {
    // Çıkış akışını hiçbir durumda kesme
  }
}

/**
 * Express middleware:
 * 1) Her sayfada footer istatistiklerini (res.locals.stats) 60 sn önbellekle hazırlar.
 * 2) Yalnızca başarılı (2xx/3xx, errors/* olmayan) HTML GET sayfa render'larında
 *    ziyaretçi sayacını ve çevrimiçi oturumu günceller.
 */
async function visitorTracker(req, res, next) {
  try {
    res.locals.stats = await getSiteStats();
  } catch (_err) {
    res.locals.stats = getLastCachedStatsSnapshot();
  }

  if (!isCandidateHtmlGetRequest(req)) {
    return next();
  }

  const origRender = res.render.bind(res);
  let trackedForThisRequest = false;

  res.render = async function trackedRender(view, options, callback) {
    const viewName = String(view || '');
    const statusCode = Number(res.statusCode) || 200;
    const isSuccessHtmlPage =
      !trackedForThisRequest &&
      statusCode >= 200 &&
      statusCode < 400 &&
      !viewName.startsWith('errors/') &&
      !res.headersSent;

    if (isSuccessHtmlPage) {
      trackedForThisRequest = true;
      try {
        const now = new Date();
        const todayStr = getIstanbulTodayString(now);

        await recordDailyVisitIfNeeded(req, res, todayStr);
        await touchOnlineSessionIfNeeded(req, res, now);

        res.locals.stats = await getSiteStats();
      } catch (_err) {
        // Sayaç veritabanı hatası sayfa gösterimini engellemez
      }
    }

    return origRender(view, options, callback);
  };

  return next();
}

module.exports = {
  VISITED_COOKIE_NAME,
  ONLINE_COOKIE_NAME,
  visitorTracker,
  getSiteStats,
  getLastCachedStatsSnapshot,
  invalidateStatsCache,
  removeOnlineSession,
};
