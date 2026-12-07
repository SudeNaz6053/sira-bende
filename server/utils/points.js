'use strict';

/**
 * Görev zorluk puanları ve seviye hesaplama merkezi (DATABASE.md, BUSINESS_RULES.md §3, V43).
 * Puan veritabanında ayrı tabloda tutulmaz; yalnızca durumu 'tamamlandi' olan ve
 * bir kişiye atanmış (assignedTo !== null) görevlerden hesaplanır.
 */
const DIFFICULTY_POINTS = Object.freeze({
  kolay: 5,
  orta: 10,
  zor: 20,
  cok_zor: 30,
});

const DIFFICULTY_META = Object.freeze({
  kolay: { key: 'kolay', label: 'Kolay', points: 5, chipClass: 'sb-chip--green' },
  orta: { key: 'orta', label: 'Orta', points: 10, chipClass: 'sb-chip--turquoise' },
  zor: { key: 'zor', label: 'Zor', points: 20, chipClass: 'sb-chip--yellow' },
  cok_zor: { key: 'cok_zor', label: 'Çok Zor', points: 30, chipClass: 'sb-chip--coral' },
});

const LEVEL_STEP = 300;

/**
 * Zorluk anahtarına karşılık gelen ham puanı döner (ör. 'zor' -> 20).
 */
function getDifficultyPoints(difficulty) {
  if (!difficulty || typeof difficulty !== 'string') {
    return 0;
  }
  return DIFFICULTY_POINTS[difficulty] || 0;
}

/**
 * Zorluk görünüm bilgisini (etiket, puan, chip sınıfı) döner.
 */
function getDifficultyMeta(difficulty) {
  return (
    DIFFICULTY_META[difficulty] || {
      key: 'kolay',
      label: 'Kolay',
      points: 5,
      chipClass: 'sb-chip--green',
    }
  );
}

/**
 * Tek bir görevden kazanılan puanı döner.
 * Kural: Yalnızca durumu 'tamamlandi' olan ve bir üyeye atanmış görevler puan kazandırır.
 */
function getEarnedTaskPoints(task) {
  if (!task || task.status !== 'tamamlandi') {
    return 0;
  }
  const assigneeId =
    typeof task.assignedTo !== 'undefined' ? task.assignedTo : task.assigned_to;
  if (assigneeId === null || typeof assigneeId === 'undefined') {
    return 0;
  }
  return getDifficultyPoints(task.difficulty);
}

/**
 * Verilen görev listesinden kullanıcı bazlı kazanılmış puan haritası (Map<number, number>) üretir.
 */
function calculatePointsByUser(tasks) {
  const pointsMap = new Map();
  if (!Array.isArray(tasks)) {
    return pointsMap;
  }

  for (const task of tasks) {
    const earned = getEarnedTaskPoints(task);
    if (earned <= 0) {
      continue;
    }
    const rawUserId =
      typeof task.assignedTo !== 'undefined' ? task.assignedTo : task.assigned_to;
    const userId = Number(rawUserId);
    if (!Number.isInteger(userId) || userId < 1) {
      continue;
    }
    pointsMap.set(userId, (pointsMap.get(userId) || 0) + earned);
  }

  return pointsMap;
}

/**
 * Belirli bir kullanıcının verilen görev listesinden kazandığı toplam puanı hesaplar.
 */
function calculateUserPoints(tasks, userId) {
  const numericId = Number(userId);
  if (!Number.isInteger(numericId) || numericId < 1 || !Array.isArray(tasks)) {
    return 0;
  }
  const map = calculatePointsByUser(tasks);
  return map.get(numericId) || 0;
}

/**
 * Puan değerinden kullanıcı seviyesini hesaplar: Seviye = Math.floor(puan / 300) + 1.
 */
function calculateLevel(points) {
  const safePoints = Math.max(0, Number(points) || 0);
  return Math.floor(safePoints / LEVEL_STEP) + 1;
}

module.exports = {
  DIFFICULTY_POINTS,
  DIFFICULTY_META,
  LEVEL_STEP,
  getDifficultyPoints,
  getDifficultyMeta,
  getEarnedTaskPoints,
  calculatePointsByUser,
  calculateUserPoints,
  calculateLevel,
};
