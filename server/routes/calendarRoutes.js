'use strict';

const express = require('express');
const { isAuth } = require('../middleware/auth');
const calendarController = require('../controllers/calendarController');

const router = express.Router();

// Çift katmanlı koruma (ARCHITECTURE.md §1, SECURITY.md §5):
// 1) app.js koruma bloğunda '/takvim' için isAuth çalışır,
// 2) router içinde de isAuth tekrarlanır.
router.use(isAuth);

router.get('/', calendarController.getCalendarPage);

module.exports = router;
