'use strict';

const express = require('express');
const { isAuth } = require('../middleware/auth');
const taskController = require('../controllers/taskController');

const router = express.Router();

// Çift katmanlı koruma (ARCHITECTURE.md §1): app.js koruma bloğundan sonra bağlanır + router içinde isAuth.
router.use(isAuth);

router.get('/', taskController.getMyTasks);

module.exports = router;
