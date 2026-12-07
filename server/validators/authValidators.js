'use strict';

const { body } = require('express-validator');

const NORMALIZE_EMAIL_OPTIONS = {
  gmail_remove_dots: false,
  gmail_remove_subaddress: false,
  outlookdotcom_remove_subaddress: false,
  yahoo_remove_subaddress: false,
  icloud_remove_subaddress: false,
};

/**
 * POST /kayit doğrulama kuralları (SECURITY.md §2, §6, G1).
 * - Ad (firstName): trim, 2-50 karakter
 * - Soyad (lastName): trim, 2-50 karakter
 * - E-posta: geçerli biçim ve küçük harfe normalize
 * - Şifre: 8-64 karakter, en az bir harf ve en az bir rakam (trim yapılmaz)
 * - Şifre tekrarı: şifre ile birebir eşleşmeli
 */
const registerValidationRules = [
  body('firstName')
    .trim()
    .customSanitizer((val) => (typeof val === 'string' ? val.replace(/\s+/g, ' ') : ''))
    .notEmpty()
    .withMessage('Ad alanı boş bırakılamaz.')
    .bail()
    .isLength({ min: 2, max: 50 })
    .withMessage('Ad 2 ile 50 karakter arasında olmalıdır.'),

  body('lastName')
    .trim()
    .customSanitizer((val) => (typeof val === 'string' ? val.replace(/\s+/g, ' ') : ''))
    .notEmpty()
    .withMessage('Soyad alanı boş bırakılamaz.')
    .bail()
    .isLength({ min: 2, max: 50 })
    .withMessage('Soyad 2 ile 50 karakter arasında olmalıdır.'),

  body('email')
    .trim()
    .notEmpty()
    .withMessage('E-posta adresi boş bırakılamaz.')
    .bail()
    .isEmail()
    .withMessage('Geçerli bir e-posta adresi girin.')
    .bail()
    .normalizeEmail(NORMALIZE_EMAIL_OPTIONS)
    .toLowerCase()
    .isLength({ max: 255 })
    .withMessage('E-posta en fazla 255 karakter olabilir.'),

  body('password')
    .notEmpty()
    .withMessage('Şifre alanı boş bırakılamaz.')
    .bail()
    .isLength({ min: 8, max: 64 })
    .withMessage('Şifre 8 ile 64 karakter arasında olmalıdır.')
    .bail()
    .matches(/[a-zA-ZçğıöşüÇĞİÖŞÜ]/)
    .withMessage('Şifre en az bir harf içermelidir.')
    .bail()
    .matches(/\d/)
    .withMessage('Şifre en az bir rakam içermelidir.'),

  body('passwordConfirm')
    .notEmpty()
    .withMessage('Şifre tekrarı boş bırakılamaz.')
    .bail()
    .custom((value, { req }) => value === req.body.password)
    .withMessage('Şifre ve şifre tekrarı eşleşmiyor.'),
];

/**
 * POST /giris doğrulama kuralları.
 */
const loginValidationRules = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('E-posta adresinizi girin.')
    .bail()
    .isEmail()
    .withMessage('Geçerli bir e-posta adresi girin.')
    .bail()
    .normalizeEmail(NORMALIZE_EMAIL_OPTIONS)
    .toLowerCase(),

  body('password')
    .notEmpty()
    .withMessage('Şifrenizi girin.')
    .bail()
    .isLength({ max: 128 })
    .withMessage('E-posta veya şifre hatalı.'),
];

module.exports = {
  registerValidationRules,
  loginValidationRules,
};
