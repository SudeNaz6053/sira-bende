'use strict';

const express = require('express');
const { isAuth } = require('../middleware/auth');
const { handleUpload } = require('../middleware/upload');
const { uploadLimiter, passwordChangeLimiter } = require('../middleware/rateLimiters');
const {
  profileInfoValidationRules,
  passwordChangeValidationRules,
} = require('../validators/profileValidators');
const profileController = require('../controllers/profileController');

const router = express.Router();

// Çift katmanlı koruma: app.js'te '/profil' önekinde isAuth var, burada da tekrarlanır.
router.use(isAuth);

router.get('/', profileController.getProfile);
router.post('/bilgiler', profileInfoValidationRules, profileController.updateInfo);
router.post(
  '/sifre',
  passwordChangeLimiter,
  passwordChangeValidationRules,
  profileController.changePassword
);

// Yükleme: isAuth -> uploadLimiter -> multer(bellek) -> magic bytes -> CSRF (multer'dan SONRA) -> controller
router.post(
  '/fotograf',
  uploadLimiter,
  ...handleUpload('avatar', 'avatar'),
  profileController.uploadAvatar
);
router.post('/fotograf/sil', profileController.removeAvatar);

module.exports = router;
