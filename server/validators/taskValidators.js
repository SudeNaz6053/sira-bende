'use strict';

const { body, param } = require('express-validator');
const { parseDueDateInput } = require('../utils/taskHelpers');

const ALLOWED_DIFFICULTIES = ['kolay', 'orta', 'zor', 'cok_zor'];

/**
 * Görev oluşturma ve düzenleme formu doğrulama kuralları (C2, C3, SECURITY.md §6).
 * - title: zorunlu, 2-100 karakter
 * - description: opsiyonel, en fazla 500 karakter
 * - difficulty: zorunlu, kolay/orta/zor/cok_zor
 * - dueDate: opsiyonel, geçerli YYYY-MM-DD tarihi
 * - assignedTo: opsiyonel (boş = Havuza bırak / NULL), doluysa pozitif tam sayı
 */
const taskFormValidationRules = [
  body('title')
    .trim()
    .customSanitizer((val) => (typeof val === 'string' ? val.replace(/\s+/g, ' ') : ''))
    .notEmpty()
    .withMessage('Görev başlığı boş bırakılamaz.')
    .bail()
    .isLength({ min: 2, max: 100 })
    .withMessage('Görev başlığı 2 ile 100 karakter arasında olmalıdır.'),

  body('description')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 500 })
    .withMessage('Görev açıklaması en fazla 500 karakter olabilir.'),

  body('difficulty')
    .trim()
    .notEmpty()
    .withMessage('Lütfen görev zorluğunu seçin.')
    .bail()
    .isIn(ALLOWED_DIFFICULTIES)
    .withMessage('Geçersiz görev zorluk derecesi seçildi.'),

  body('dueDate')
    .optional({ values: 'falsy' })
    .trim()
    .custom((value) => {
      const parsed = parseDueDateInput(value);
      if (!parsed) {
        throw new Error('Geçerli bir son tarih girin.');
      }
      const year = parsed.getUTCFullYear();
      if (year < 2000 || year > 2100) {
        throw new Error('Son tarih 2000 ile 2100 yılları arasında olmalıdır.');
      }
      return true;
    }),

  body('assignedTo')
    .optional({ values: 'falsy' })
    .trim()
    .isInt({ min: 1 })
    .withMessage('Geçersiz üye seçimi yapıldı.'),
];

/**
 * Görev :id parametresi doğrulaması.
 */
const taskIdParamRules = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('Geçersiz görev kimliği.'),
];

/**
 * Görev durum geçişi yönü doğrulaması ('ileri' veya 'geri', boşsa 'ileri' kabul edilir).
 */
const taskStatusValidationRules = [
  body('direction')
    .optional({ values: 'falsy' })
    .trim()
    .isIn(['ileri', 'geri'])
    .withMessage('Geçersiz durum geçiş işlemi.'),
];

module.exports = {
  ALLOWED_DIFFICULTIES,
  taskFormValidationRules,
  taskIdParamRules,
  taskStatusValidationRules,
};
