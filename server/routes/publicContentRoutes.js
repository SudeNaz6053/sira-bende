'use strict';

const express = require('express');
const announcementController = require('../controllers/announcementController');
const faqController = require('../controllers/faqController');
const galleryController = require('../controllers/galleryController');

const router = express.Router();

// Herkese açık sayfalar (API.md 🔓) — giriş gerekmez, hiçbiri veri değiştirmez (yalnızca GET)
router.get('/duyurular', announcementController.listPublicAnnouncements);
router.get('/duyurular/:slug', announcementController.showPublicAnnouncement);
router.get('/sss', faqController.listPublicFaqs);
router.get('/galeri', galleryController.listPublicGallery);

module.exports = router;
