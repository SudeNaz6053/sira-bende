'use strict';

const express = require('express');
const homeController = require('../controllers/homeController');
const sitemapController = require('../controllers/sitemapController');

const router = express.Router();

// GET / -> Herkese açık ana sayfa / girişli kullanıcı için Dashboard (API.md)
router.get('/', homeController.getHomePage);

// GET /site-haritasi (HTML) ve GET /sitemap.xml (Dinamik XML) — 🔓 Herkese açık (API.md, V1)
router.get('/site-haritasi', sitemapController.getSitemapHtml);
router.get('/sitemap.xml', sitemapController.getSitemapXml);

module.exports = router;
