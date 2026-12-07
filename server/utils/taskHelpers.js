'use strict';

const ISTANBUL_TZ = 'Europe/Istanbul';

const TASK_STATUS_META = Object.freeze({
  atandi: {
    key: 'atandi',
    label: 'Atandı',
    chipClass: 'sb-chip--blue',
    icon: 'bi-inbox',
  },
  devam_ediyor: {
    key: 'devam_ediyor',
    label: 'Devam Ediyor',
    chipClass: 'sb-chip--purple',
    icon: 'bi-arrow-repeat',
  },
  tamamlandi: {
    key: 'tamamlandi',
    label: 'Tamamlandı',
    chipClass: 'sb-chip--green',
    icon: 'bi-check2-circle',
  },
});

function getTaskStatusMeta(status) {
  return TASK_STATUS_META[status] || TASK_STATUS_META.atandi;
}

/**
 * Formdan gelen YYYY-MM-DD tarih dizgesini Europe/Istanbul saat diliminde
 * gün sonuna (23:59:59+03:00) çevirir. Boşsa null döner.
 * Böylece bugün teslim edilecek bir görev gün içinde yanlışlıkla "Gecikti" görünmez.
 */
function parseDueDateInput(rawDate) {
  if (!rawDate || typeof rawDate !== 'string') {
    return null;
  }
  const trimmed = rawDate.trim();
  if (!trimmed) {
    return null;
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return null;
  }

  const [yearStr, monthStr, dayStr] = trimmed.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);

  // Takvim günü geçerliliği kontrolü (örn. 2026-02-31 reddedilir)
  const utcCheck = new Date(Date.UTC(year, month - 1, day));
  if (
    Number.isNaN(utcCheck.getTime()) ||
    utcCheck.getUTCFullYear() !== year ||
    utcCheck.getUTCMonth() !== month - 1 ||
    utcCheck.getUTCDate() !== day
  ) {
    return null;
  }

  const parsed = new Date(`${trimmed}T23:59:59+03:00`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * Veritabanındaki tarihi Türkçe okunaklı biçime (örn. "10 Ara 2026") çevirir.
 */
function formatDateTr(dateVal) {
  if (!dateVal) {
    return '';
  }
  const dateObj = dateVal instanceof Date ? dateVal : new Date(dateVal);
  if (Number.isNaN(dateObj.getTime())) {
    return '';
  }
  return new Intl.DateTimeFormat('tr-TR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: ISTANBUL_TZ,
  }).format(dateObj);
}

/**
 * Veritabanındaki tarihi <input type="date"> için YYYY-MM-DD biçimine çevirir.
 */
function formatDateInputValue(dateVal) {
  if (!dateVal) {
    return '';
  }
  const dateObj = dateVal instanceof Date ? dateVal : new Date(dateVal);
  if (Number.isNaN(dateObj.getTime())) {
    return '';
  }
  return new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: ISTANBUL_TZ,
  }).format(dateObj);
}

/**
 * Görevin gecikip gecikmediğini sayfa açılırken hesaplar (DATABASE.md, V43):
 * Son tarih dolu, son tarih şu andan küçük ve durum 'tamamlandi' değilse gecikmiştir.
 */
function isTaskOverdue(task, referenceDate = new Date()) {
  if (!task || !task.dueDate || task.status === 'tamamlandi') {
    return false;
  }
  const due = task.dueDate instanceof Date ? task.dueDate : new Date(task.dueDate);
  if (Number.isNaN(due.getTime())) {
    return false;
  }
  return due.getTime() < referenceDate.getTime();
}

module.exports = {
  TASK_STATUS_META,
  getTaskStatusMeta,
  parseDueDateInput,
  formatDateTr,
  formatDateInputValue,
  isTaskOverdue,
};
