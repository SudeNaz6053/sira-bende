'use strict';

const express = require('express');
const homeController = require('../controllers/homeController');
const AppError = require('../utils/AppError');

const router = express.Router();

// GET / -> Herkese açık ana sayfa (API.md)
router.get('/', homeController.getHomePage);

// GEÇİCİ TEST ROTALARI (Adım 2.2 doğrulaması için; yalnızca production dışında aktif, test sonrası kaldırılacak)
if (process.env.NODE_ENV !== 'production') {
  router.get('/__test/403', () => {
    throw new AppError('Bu sayfayı görüntülemek için yetkiniz bulunmuyor (403 testi).', 403);
  });

  router.get('/__test/500', () => {
    throw new Error('GIZLI_IC_DETAY: SELECT * FROM users hatasi - bu metin sayfada gorunmemeli!');
  });
}

module.exports = router;
