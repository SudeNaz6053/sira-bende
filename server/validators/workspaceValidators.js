'use strict';

const { body, param } = require('express-validator');
const { WORKSPACE_CATEGORY_KEYS } = require('../utils/workspaceCategories');

const NORMALIZE_EMAIL_OPTIONS = {
  gmail_remove_dots: false,
  gmail_remove_subaddress: false,
  outlookdotcom_remove_subaddress: false,
  yahoo_remove_subaddress: false,
  icloud_remove_subaddress: false,
};

/**
 * Çalışma alanı oluşturma ve düzenleme formu doğrulama kuralları (SECURITY.md §6, UI_GUIDELINES.md).
 * - name: zorunlu, 2-60 karakter
 * - description: opsiyonel, en fazla 300 karakter
 * - category: zorunlu, 6 izinli kategoriden biri
 */
const workspaceFormValidationRules = [
  body('name')
    .trim()
    .customSanitizer((val) => (typeof val === 'string' ? val.replace(/\s+/g, ' ') : ''))
    .notEmpty()
    .withMessage('Çalışma alanı adı boş bırakılamaz.')
    .bail()
    .isLength({ min: 2, max: 60 })
    .withMessage('Çalışma alanı adı 2 ile 60 karakter arasında olmalıdır.'),

  body('description')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 300 })
    .withMessage('Açıklama en fazla 300 karakter olabilir.'),

  body('category')
    .trim()
    .notEmpty()
    .withMessage('Lütfen bir kategori seçin.')
    .bail()
    .isIn(WORKSPACE_CATEGORY_KEYS)
    .withMessage('Geçersiz bir çalışma alanı kategorisi seçildi.'),
];

/**
 * POST /calisma-alanlari/:slug/uyeler — E-posta ile üye ekleme doğrulama kuralları.
 */
const addMemberValidationRules = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Eklenecek kullanıcının e-posta adresini girin.')
    .bail()
    .isEmail()
    .withMessage('Geçerli bir e-posta adresi girin.')
    .bail()
    .normalizeEmail(NORMALIZE_EMAIL_OPTIONS)
    .toLowerCase()
    .isLength({ max: 255 })
    .withMessage('E-posta adresi en fazla 255 karakter olabilir.'),
];

/**
 * :userId parametresi doğrulaması (rol değiştirme ve üye çıkarma rotaları için).
 */
const memberUserIdParamRules = [
  param('userId')
    .isInt({ min: 1 })
    .withMessage('Geçersiz üye kimliği.'),
];

module.exports = {
  workspaceFormValidationRules,
  addMemberValidationRules,
  memberUserIdParamRules,
};
