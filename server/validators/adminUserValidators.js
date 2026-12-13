'use strict';

const { body } = require('express-validator');

/**
 * Admin kullanıcı durum değiştirme formu doğrulaması (SECURITY.md §6).
 * Yalnızca 'aktif' veya 'pasif' kabul edilir.
 */
const adminUserStatusValidationRules = [
  body('status')
    .isString()
    .withMessage('Geçersiz durum değeri.')
    .bail()
    .trim()
    .isIn(['aktif', 'pasif'])
    .withMessage('Durum yalnızca aktif veya pasif olabilir.'),
];

/**
 * Admin kullanıcı platform rolü değiştirme formu doğrulaması (SECURITY.md §6).
 * Yalnızca 'user' veya 'admin' kabul edilir.
 */
const adminUserRoleValidationRules = [
  body('role')
    .isString()
    .withMessage('Geçersiz rol değeri.')
    .bail()
    .trim()
    .isIn(['user', 'admin'])
    .withMessage('Platform rolü yalnızca kullanıcı veya yönetici olabilir.'),
];

module.exports = {
  adminUserStatusValidationRules,
  adminUserRoleValidationRules,
};
