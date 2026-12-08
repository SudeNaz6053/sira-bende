'use strict';

const { body } = require('express-validator');

/**
 * Admin duyuru formu doğrulama kuralları (SECURITY.md §6, BUSINESS_RULES.md).
 * - title: 3-150 karakter, ardışık boşluklar tek boşluğa indirilir
 * - content: 10-5000 karakter DÜZ METİN (HTML saklanmaz; çıktıda <%= %> ile escape edilir)
 * - isPublished: onay kutusu; işaretliyse '1' gelir (değer controller'da boolean'a çevrilir)
 * Escape doğrulamada değil çıktıda yapılır (SECURITY.md §6).
 */
const announcementFormValidationRules = [
  body('title')
    .isString()
    .withMessage('Başlık metin olmalıdır.')
    .bail()
    .customSanitizer((val) => val.replace(/\s+/g, ' ').trim())
    .notEmpty()
    .withMessage('Başlık boş bırakılamaz.')
    .bail()
    .isLength({ min: 3, max: 150 })
    .withMessage('Başlık 3 ile 150 karakter arasında olmalıdır.'),

  body('content')
    .isString()
    .withMessage('İçerik metin olmalıdır.')
    .bail()
    // Tarayıcılar satır sonunu \r\n gönderir; karakter sayımı şaşmasın diye \n'e çevrilir.
    .customSanitizer((val) => val.replace(/\r\n?/g, '\n').trim())
    .notEmpty()
    .withMessage('İçerik boş bırakılamaz.')
    .bail()
    .isLength({ min: 10, max: 5000 })
    .withMessage('İçerik 10 ile 5000 karakter arasında olmalıdır.'),
];

module.exports = {
  announcementFormValidationRules,
};
