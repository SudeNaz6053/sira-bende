'use strict';

const express = require('express');
const authController = require('../controllers/authController');
const { isGuest } = require('../middleware/auth');
const { loginLimiter, registerLimiter } = require('../middleware/rateLimiters');
const {
  registerValidationRules,
  loginValidationRules,
} = require('../validators/authValidators');

const router = express.Router();

// Kayıt sayfaları (yalnızca giriş yapmamış ziyaretçilere açık; POST /kayit üzerinde 15 dakikada 5 deneme sınırı vardır)
router.get('/kayit', isGuest, authController.getRegisterPage);
router.post(
  '/kayit',
  isGuest,
  registerLimiter,
  registerValidationRules,
  authController.postRegister
);

// Giriş sayfaları (POST /giris üzerinde 15 dakikada 10 deneme sınırı vardır)
router.get('/giris', isGuest, authController.getLoginPage);
router.post(
  '/giris',
  isGuest,
  loginLimiter,
  loginValidationRules,
  authController.postLogin
);

// Güvenli çıkış (yalnızca CSRF korumalı POST; GET ile çıkış yoktur)
router.post('/cikis', authController.postLogout);

module.exports = router;
