'use strict';

const { body } = require('express-validator');

/**
 * Soru sorma formu doğrulama kuralları (SECURITY.md §6).
 * - title: 10-150 karakter, ardışık boşluklar tek boşluğa indirilir
 * - content: 20-3000 karakter DÜZ METİN (HTML saklanmaz; çıktıda <%= %> ile escape edilir)
 */
const questionFormValidationRules = [
  body('title')
    .isString()
    .withMessage('Soru başlığı metin olmalıdır.')
    .bail()
    .customSanitizer((val) => val.replace(/\s+/g, ' ').trim())
    .notEmpty()
    .withMessage('Soru başlığı boş bırakılamaz.')
    .bail()
    .isLength({ min: 10, max: 150 })
    .withMessage('Soru başlığı 10 ile 150 karakter arasında olmalıdır.'),

  body('content')
    .isString()
    .withMessage('Soru içeriği metin olmalıdır.')
    .bail()
    .customSanitizer((val) => val.replace(/\r\n?/g, '\n').trim())
    .notEmpty()
    .withMessage('Soru içeriği boş bırakılamaz.')
    .bail()
    .isLength({ min: 20, max: 3000 })
    .withMessage('Soru içeriği 20 ile 3000 karakter arasında olmalıdır.'),
];

/**
 * Cevap yazma formu doğrulama kuralları (SECURITY.md §6).
 * - content: 5-2000 karakter DÜZ METİN
 */
const answerFormValidationRules = [
  body('content')
    .isString()
    .withMessage('Cevap metin olmalıdır.')
    .bail()
    .customSanitizer((val) => val.replace(/\r\n?/g, '\n').trim())
    .notEmpty()
    .withMessage('Cevap boş bırakılamaz.')
    .bail()
    .isLength({ min: 5, max: 2000 })
    .withMessage('Cevap 5 ile 2000 karakter arasında olmalıdır.'),
];

module.exports = {
  questionFormValidationRules,
  answerFormValidationRules,
};
