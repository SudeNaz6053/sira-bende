'use strict';

const { validationResult } = require('express-validator');

/**
 * express-validator sonuçlarını { alanAdi: 'ilk hata mesajı' } nesnesine çevirir.
 * Hata yoksa null döner. (workspaceController'daki kalıpla aynıdır; yeni controller'lar paylaşsın diye ayrıldı.)
 */
function collectFieldErrors(req) {
  const result = validationResult(req);
  if (result.isEmpty()) {
    return null;
  }

  const errors = {};
  for (const err of result.array()) {
    const key = err.path || 'general';
    if (!errors[key]) {
      errors[key] = err.msg;
    }
  }
  return errors;
}

/**
 * Adres parametresindeki :id değerini güvenli tam sayıya çevirir.
 * Geçersizse (harf, 0, negatif, çok büyük) null döner; çağıran taraf 404 fırlatır.
 */
function parsePositiveId(raw) {
  if (typeof raw !== 'string' || !/^[1-9]\d{0,9}$/.test(raw)) {
    return null;
  }
  const num = Number(raw);
  return Number.isSafeInteger(num) ? num : null;
}

/**
 * Düz metinden kısa özet üretir (kart önizlemesi için).
 * Satır sonları/boşluklar tek boşluğa indirilir; sınır aşılırsa kelime ortasında kesmemek için
 * son boşlukta kesilip "…" eklenir. Çıktı yine düz metindir ve şablonda <%= %> ile basılır.
 */
function makeExcerpt(text, maxLength = 160) {
  const flat = typeof text === 'string' ? text.replace(/\s+/g, ' ').trim() : '';
  if (flat.length <= maxLength) {
    return flat;
  }
  const cut = flat.slice(0, maxLength);
  const lastSpace = cut.lastIndexOf(' ');
  const safeCut = lastSpace > maxLength * 0.6 ? cut.slice(0, lastSpace) : cut;
  return `${safeCut.replace(/[\s.,;:!?-]+$/u, '')}…`;
}

module.exports = {
  collectFieldErrors,
  parsePositiveId,
  makeExcerpt,
};
