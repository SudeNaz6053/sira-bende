'use strict';

const express = require('express');
const homeController = require('../controllers/homeController');

const router = express.Router();

// GET / -> Herkese açık ana sayfa (API.md)
router.get('/', homeController.getHomePage);

module.exports = router;
