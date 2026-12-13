'use strict';

const { body } = require('express-validator');

const collapseSpaces = (val) => (typeof val === 'string' ? val.replace(/\s+/g, ' ').trim() : '');

/** POST /profil/bilgiler: ad ve soyad 2-50 karakter. */
const profileInfoValidationRules = [
  body('firstName')
    .customSanitizer(collapseSpaces)
    .notEmpty()
    .withMessage('Ad alanı boş bırakılamaz.')
    .bail()
    .isLength({ min: 2, max: 50 })
    .withMessage('Ad 2 ile 50 karakter arasında olmalıdır.'),

  body('lastName')
    .customSanitizer(collapseSpaces)
    .notEmpty()
    .withMessage('Soyad alanı boş bırakılamaz.')
    .bail()
    .isLength({ min: 2, max: 50 })
    .withMessage('Soyad 2 ile 50 karakter arasında olmalıdır.'),
];

/**
 * POST /profil/sifre: mevcut şifre (doğrulaması controller'da bcrypt.compare ile),
 * yeni şifre 8-64 karakter + harf + rakam (kayıttaki kuralla aynı), tekrar eşleşmeli.
 */
const passwordChangeValidationRules = [
  body('currentPassword')
    .isString()
    .notEmpty()
    .withMessage('Mevcut şifreni gir.')
    .bail()
    .isLength({ max: 128 })
    .withMessage('Mevcut şifre hatalı.'),

  body('newPassword')
    .isString()
    .notEmpty()
    .withMessage('Yeni şifre boş bırakılamaz.')
    .bail()
    .isLength({ min: 8, max: 64 })
    .withMessage('Şifre 8 ile 64 karakter arasında olmalıdır.')
    .bail()
    .matches(/[a-zA-ZçğıöşüÇĞİÖŞÜ]/)
    .withMessage('Şifre en az bir harf içermelidir.')
    .bail()
    .matches(/\d/)
    .withMessage('Şifre en az bir rakam içermelidir.'),

  body('newPasswordConfirm')
    .isString()
    .notEmpty()
    .withMessage('Yeni şifre tekrarı boş bırakılamaz.')
    .bail()
    .custom((value, { req }) => value === req.body.newPassword)
    .withMessage('Yeni şifre ve tekrarı eşleşmiyor.'),
];

module.exports = { profileInfoValidationRules, passwordChangeValidationRules };
