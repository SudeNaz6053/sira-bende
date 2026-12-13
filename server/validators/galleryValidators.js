'use strict';

const { body } = require('express-validator');

/**
 * POST /admin/galeri metin alanları (SECURITY.md §6).
 * Dosyanın kendisi express-validator ile değil, middleware/upload.js içinde doğrulanır.
 * - Başlık: 2-100 karakter (zorunlu; görselin alt metni olarak da kullanılır)
 * - Açıklama: opsiyonel, en fazla 300 karakter
 */
const galleryFormValidationRules = [
  body('title')
    .customSanitizer((val) => (typeof val === 'string' ? val.replace(/\s+/g, ' ').trim() : ''))
    .notEmpty()
    .withMessage('Başlık boş bırakılamaz.')
    .bail()
    .isLength({ min: 2, max: 100 })
    .withMessage('Başlık 2 ile 100 karakter arasında olmalıdır.'),

  body('description')
    .customSanitizer((val) => (typeof val === 'string' ? val.replace(/\r\n?/g, '\n').trim() : ''))
    .isLength({ max: 300 })
    .withMessage('Açıklama en fazla 300 karakter olabilir.'),
];

module.exports = { galleryFormValidationRules };
