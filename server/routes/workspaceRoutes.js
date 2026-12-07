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
const workspaceController = require('../controllers/workspaceController');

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

module.exports = router;
