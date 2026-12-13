'use strict';

const express = require('express');
const { isAuth } = require('../middleware/auth');
const { taskIdParamRules } = require('../validators/taskValidators');
const taskController = require('../controllers/taskController');

const router = express.Router();

// Çift katmanlı koruma (ARCHITECTURE.md §1): app.js koruma bloğundan sonra bağlanır + router içinde isAuth.
router.use(isAuth);

router.get('/', taskController.getTaskPool);
router.post('/:id/al', taskIdParamRules, taskController.postClaimPoolTask);

module.exports = router;
