'use strict';

const { body } = require('express-validator');

/**
 * Admin SSS formu doğrulama kuralları (SECURITY.md §6).
 * - question: 5-200 karakter
 * - answer: 5-2000 karakter düz metin
 * - sortOrder: 0-999 arası TAM SAYI (küçük olan listede üstte)
 */
const faqFormValidationRules = [
  body('question')
    .isString()
    .withMessage('Soru metin olmalıdır.')
    .bail()
    .customSanitizer((val) => val.replace(/\s+/g, ' ').trim())
    .notEmpty()
    .withMessage('Soru boş bırakılamaz.')
    .bail()
    .isLength({ min: 5, max: 200 })
    .withMessage('Soru 5 ile 200 karakter arasında olmalıdır.'),

  body('answer')
    .isString()
    .withMessage('Cevap metin olmalıdır.')
    .bail()
    .customSanitizer((val) => val.replace(/\r\n?/g, '\n').trim())
    .notEmpty()
    .withMessage('Cevap boş bırakılamaz.')
    .bail()
    .isLength({ min: 5, max: 2000 })
    .withMessage('Cevap 5 ile 2000 karakter arasında olmalıdır.'),

  body('sortOrder')
    .isString()
    .withMessage('Sıra numarası geçersiz.')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('Sıra numarası boş bırakılamaz.')
    .bail()
    .isInt({ min: 0, max: 999, allow_leading_zeroes: false })
    .withMessage('Sıra numarası 0 ile 999 arasında bir tam sayı olmalıdır.'),
];

module.exports = {
  faqFormValidationRules,
};
