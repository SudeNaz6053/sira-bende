'use strict';

const slugify = require('slugify');

/**
 * Metinden Türkçe karakter uyumlu (ç->c, ğ->g, ı->i, ö->o, ş->s, ü->u) temel slug üretir.
 * Sonuç boş kalırsa güvenli yedek değer (fallback) döner.
 */
function makeBaseSlug(text, fallback = 'calisma-alani', maxBaseLength = 96) {
  const raw = typeof text === 'string' ? text : '';
  let base = slugify(raw, {
    lower: true,
    strict: true,
    locale: 'tr',
  });

  if (base.length > maxBaseLength) {
    base = base.slice(0, maxBaseLength).replace(/-+$/g, '');
  }

  if (!base) {
    base = fallback;
  }

  return base;
}

/**
 * Verilen Sequelize modeli içinde çakışmayan benzersiz slug üretir (V4).
 * İlk aday doluysa veya ayrılmış (reserved) bir rota kelimesiyse -2, -3... ekler.
 *
 * @param {import('sequelize').ModelStatic<any>} Model
 * @param {string} text
 * @param {{ transaction?: import('sequelize').Transaction, reservedSlugs?: string[], fallback?: string }} [options]
 */
async function generateUniqueSlug(Model, text, options = {}) {
  const {
    transaction,
    reservedSlugs = [],
    fallback = 'calisma-alani',
  } = options;

  const reservedSet = new Set(
    reservedSlugs.map((item) => String(item).trim().toLowerCase())
  );

  const baseSlug = makeBaseSlug(text, fallback);
  let suffix = 1;

  while (true) {
    const candidate = suffix === 1 ? baseSlug : `${baseSlug}-${suffix}`;

    if (!reservedSet.has(candidate)) {
      const existing = await Model.findOne({
        where: { slug: candidate },
        attributes: ['id'],
        transaction,
      });

      if (!existing) {
        return candidate;
      }
    }

    suffix += 1;
  }
}

module.exports = {
  makeBaseSlug,
  generateUniqueSlug,
};
