'use strict';

const express = require('express');
const { isAuth, isAdmin } = require('../middleware/auth');
const { announcementFormValidationRules } = require('../validators/announcementValidators');
const adminController = require('../controllers/adminController');
const announcementController = require('../controllers/announcementController');
const faqController = require('../controllers/faqController');
const { faqFormValidationRules } = require('../validators/faqValidators');
const galleryController = require('../controllers/galleryController');
const { galleryFormValidationRules } = require('../validators/galleryValidators');
const { handleUpload } = require('../middleware/upload');
const { uploadLimiter } = require('../middleware/rateLimiters');

const router = express.Router();

// Çift katmanlı koruma (ARCHITECTURE.md §1): app.js'te '/admin' önekinde isAuth + isAdmin var,
// aynı koruma router içinde de tekrarlanır. Biri yanlışlıkla kaldırılsa bile admin sayfaları açılmaz.
router.use(isAuth, isAdmin);

router.get('/', adminController.getAdminHome);

// --- Duyurular (/yeni rotaları /:id'den ÖNCE gelmelidir) ---
router.get('/duyurular', announcementController.adminListAnnouncements);
router.get('/duyurular/yeni', announcementController.adminNewAnnouncementPage);
router.post(
  '/duyurular',
  announcementFormValidationRules,
  announcementController.adminCreateAnnouncement
);
router.get('/duyurular/:id/duzenle', announcementController.adminEditAnnouncementPage);
router.post(
  '/duyurular/:id/yayin',
  announcementController.adminTogglePublish
);
router.post('/duyurular/:id/sil', announcementController.adminDeleteAnnouncement);
router.post(
  '/duyurular/:id',
  announcementFormValidationRules,
  announcementController.adminUpdateAnnouncement
);

// --- SSS (/yeni rotası /:id'den ÖNCE) ---
router.get('/sss', faqController.adminListFaqs);
router.get('/sss/yeni', faqController.adminNewFaqPage);
router.post('/sss', faqFormValidationRules, faqController.adminCreateFaq);
router.get('/sss/:id/duzenle', faqController.adminEditFaqPage);
router.post('/sss/:id/aktif', faqController.adminToggleFaqActive);
router.post('/sss/:id/sil', faqController.adminDeleteFaq);
router.post('/sss/:id', faqFormValidationRules, faqController.adminUpdateFaq);

// --- Galeri (görsel yükleme) ---
// Sıra: isAuth+isAdmin (router.use) -> uploadLimiter -> multer(bellek) -> magic bytes -> CSRF -> doğrulama -> controller
router.get('/galeri', galleryController.adminListGallery);
router.post(
  '/galeri',
  uploadLimiter,
  ...handleUpload('gallery', 'image'),
  galleryFormValidationRules,
  galleryController.adminCreateGalleryImage
);
router.post('/galeri/:id/sil', galleryController.adminDeleteGalleryImage);

module.exports = router;
