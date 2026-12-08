'use strict';

const express = require('express');
const { isAuth } = require('../middleware/auth');
const { questionLimiter, answerLimiter } = require('../middleware/rateLimiters');
const {
  questionFormValidationRules,
  answerFormValidationRules,
} = require('../validators/questionValidators');
const questionController = require('../controllers/questionController');

const router = express.Router();

// 1) Herkese açık soru listesi (🔓)
router.get('/sorular', questionController.listQuestions);

// 2) Soru sorma (🔐 — /:slug rotasından ÖNCE tanımlanmalıdır)
router.get('/sorular/sor', isAuth, questionController.newQuestionPage);
router.post(
  '/sorular/sor',
  isAuth,
  questionLimiter,
  questionFormValidationRules,
  questionController.createQuestion
);

// 3) Soru ve cevap silme (🔐 — yalnızca kayıt sahibi veya admin, aksi halde 403)
router.post('/sorular/:id/sil', isAuth, questionController.deleteQuestion);
router.post('/cevaplar/:id/sil', isAuth, questionController.deleteAnswer);

// 4) Cevap yazma (🔐 — 15 dakikada en fazla 15 cevap sınırı)
router.post(
  '/sorular/:slug/cevap',
  isAuth,
  answerLimiter,
  answerFormValidationRules,
  questionController.createAnswer
);

// 5) Herkese açık soru detayı ve cevaplar (🔓)
router.get('/sorular/:slug', questionController.showQuestion);

module.exports = router;
