'use strict';

const express = require('express');
const { isAuth } = require('../middleware/auth');
const {
  workspaceAccess,
  requireWorkspaceRole,
} = require('../middleware/workspaceAccess');
const {
  workspaceFormValidationRules,
  addMemberValidationRules,
  memberUserIdParamRules,
} = require('../validators/workspaceValidators');
const {
  taskFormValidationRules,
  taskIdParamRules,
  taskStatusValidationRules,
} = require('../validators/taskValidators');
const workspaceController = require('../controllers/workspaceController');
const taskController = require('../controllers/taskController');

const router = express.Router();

// Çift katmanlı koruma (ARCHITECTURE.md §1): app.js koruma bloğuna ek olarak router içinde de isAuth zorunludur.
router.use(isAuth);

// Çalışma alanları listesi ve yeni çalışma alanı oluşturma (/yeni rotaları /:slug'dan önce gelmelidir)
router.get('/', workspaceController.listWorkspaces);
router.get('/yeni', workspaceController.getNewWorkspacePage);
router.post(
  '/yeni',
  workspaceFormValidationRules,
  workspaceController.postCreateWorkspace
);

// Çalışma alanı detay, düzenleme (kurucu/yönetici) ve silme (yalnızca kurucu)
router.get('/:slug', workspaceAccess, workspaceController.getWorkspaceDetail);

router.get(
  '/:slug/duzenle',
  workspaceAccess,
  requireWorkspaceRole('kurucu', 'yonetici'),
  workspaceController.getEditWorkspacePage
);
router.post(
  '/:slug/duzenle',
  workspaceAccess,
  requireWorkspaceRole('kurucu', 'yonetici'),
  workspaceFormValidationRules,
  workspaceController.postUpdateWorkspace
);

router.post(
  '/:slug/sil',
  workspaceAccess,
  requireWorkspaceRole('kurucu'),
  workspaceController.postDeleteWorkspace
);

// B Aşaması — Üye yönetimi rotaları
router.post(
  '/:slug/uyeler',
  workspaceAccess,
  requireWorkspaceRole('kurucu', 'yonetici'),
  addMemberValidationRules,
  workspaceController.postAddMember
);

router.post(
  '/:slug/uyeler/:userId/rol',
  workspaceAccess,
  requireWorkspaceRole('kurucu'),
  memberUserIdParamRules,
  workspaceController.postChangeMemberRole
);

router.post(
  '/:slug/uyeler/:userId/cikar',
  workspaceAccess,
  requireWorkspaceRole('kurucu', 'yonetici'),
  memberUserIdParamRules,
  workspaceController.postRemoveMember
);

router.post(
  '/:slug/ayril',
  workspaceAccess,
  workspaceController.postLeaveWorkspace
);

// C Aşaması — Çalışma alanı görev rotaları (/yeni rotası /:id'den önce gelmelidir)
router.get(
  '/:slug/gorevler/yeni',
  workspaceAccess,
  requireWorkspaceRole('kurucu', 'yonetici'),
  taskController.getNewTaskPage
);

router.post(
  '/:slug/gorevler',
  workspaceAccess,
  requireWorkspaceRole('kurucu', 'yonetici'),
  taskFormValidationRules,
  taskController.postCreateTask
);

router.get(
  '/:slug/gorevler/:id/duzenle',
  workspaceAccess,
  taskIdParamRules,
  taskController.getEditTaskPage
);

router.post(
  '/:slug/gorevler/:id/duzenle',
  workspaceAccess,
  taskIdParamRules,
  taskFormValidationRules,
  taskController.postUpdateTask
);

router.post(
  '/:slug/gorevler/:id/sil',
  workspaceAccess,
  taskIdParamRules,
  taskController.postDeleteTask
);

router.post(
  '/:slug/gorevler/:id/durum',
  workspaceAccess,
  taskIdParamRules,
  taskStatusValidationRules,
  taskController.postChangeTaskStatus
);

module.exports = router;
