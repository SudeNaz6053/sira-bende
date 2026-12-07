'use strict';

const { body } = require('express-validator');
const { WORKSPACE_CATEGORY_KEYS } = require('../utils/workspaceCategories');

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

module.exports = {
  workspaceFormValidationRules,
};
