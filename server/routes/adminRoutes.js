'use strict';

const express = require('express');
const { isAuth, isAdmin } = require('../middleware/auth');
const { announcementFormValidationRules } = require('../validators/announcementValidators');
const { faqFormValidationRules } = require('../validators/faqValidators');
const { galleryFormValidationRules } = require('../validators/galleryValidators');
const {
  adminUserStatusValidationRules,
  adminUserRoleValidationRules,
} = require('../validators/adminUserValidators');
const adminController = require('../controllers/adminController');
const announcementController = require('../controllers/announcementController');
const faqController = require('../controllers/faqController');
const galleryController = require('../controllers/galleryController');
const { handleUpload } = require('../middleware/upload');
const { uploadLimiter } = require('../middleware/rateLimiters');

const router = express.Router();

// Çift katmanlı koruma (ARCHITECTURE.md §1, SECURITY.md §5):
// 1. katman: app.js içinde app.use('/admin', isAuth, isAdmin)
// 2. katman: bu router içindeki tüm rotalarda router.use(isAuth, isAdmin)
// Biri yanlışlıkla kaldırılsa bile admin sayfaları korumasız kalmaz.
router.use(isAuth, isAdmin);

// --- Genel Özet ---
router.get('/', adminController.getAdminHome);

// --- Kullanıcılar (silme yoktur; aktif/pasif ve platform rolü yönetimi vardır) ---
router.get('/kullanicilar', adminController.adminListUsers);
router.post(
  '/kullanicilar/:id/durum',
  adminUserStatusValidationRules,
  adminController.adminUpdateUserStatus
);
router.post(
  '/kullanicilar/:id/rol',
  adminUserRoleValidationRules,
  adminController.adminUpdateUserRole
);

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

// --- Soru-Cevap Moderasyonu (soru silinince bağlı cevaplar CASCADE ile silinir) ---
router.get('/sorular', adminController.adminListQuestions);
router.post('/sorular/:id/sil', adminController.adminDeleteQuestion);

// --- Çevrimiçi Takibi (son 5 dk aktif üyeler + misafir sayısı; IP gösterilmez/saklanmaz) ---
router.get('/cevrimici', adminController.adminListOnline);

module.exports = router;
