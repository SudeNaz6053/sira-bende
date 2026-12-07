'use strict';

const { validationResult } = require('express-validator');
const {
  sequelize,
  Workspace,
  WorkspaceMember,
  Task,
} = require('../models');
const { setFlash } = require('../utils/flash');
const { generateUniqueSlug } = require('../utils/slug');
const {
  WORKSPACE_CATEGORIES,
  WORKSPACE_CATEGORY_KEYS,
  getCategoryMeta,
  getWorkspaceRoleMeta,
} = require('../utils/workspaceCategories');

// /calisma-alanlari/yeni rotasıyla çakışmaması için ayrılmış slug listesi
const RESERVED_WORKSPACE_SLUGS = ['yeni'];

/**
 * express-validator sonuçlarını { alanAdi: 'ilk hata mesajı' } nesnesine çevirir.
 */
function collectFieldErrors(req) {
  const result = validationResult(req);
  if (result.isEmpty()) {
    return null;
  }

  const errors = {};
  for (const err of result.array()) {
    const key = err.path || 'general';
    if (!errors[key]) {
      errors[key] = err.msg;
    }
  }
  return errors;
}

/**
 * İstek gövdesinden yalnızca izin verilen çalışma alanı alanlarını güvenli biçimde ayıklar (mass assignment engeli).
 */
function extractWorkspaceFormFields(body) {
  const safeBody = body && typeof body === 'object' ? body : {};
  const name =
    typeof safeBody.name === 'string'
      ? safeBody.name.trim().replace(/\s+/g, ' ')
      : '';
  const description =
    typeof safeBody.description === 'string' ? safeBody.description.trim() : '';
  const rawCategory =
    typeof safeBody.category === 'string' ? safeBody.category.trim() : '';
  const category = WORKSPACE_CATEGORY_KEYS.includes(rawCategory)
    ? rawCategory
    : rawCategory || 'ev';

  return {
    name,
    description,
    category,
  };
}

/**
 * GET /calisma-alanlari
 * Kullanıcının üye olduğu çalışma alanlarını kart ızgarası olarak listeler.
 */
async function listWorkspaces(req, res) {
  const userMemberships = await WorkspaceMember.findAll({
    where: { userId: req.session.userId },
    include: [
      {
        model: Workspace,
        as: 'workspace',
        required: true,
      },
    ],
    order: [['createdAt', 'DESC']],
  });

  const workspaceIds = userMemberships.map((m) => m.workspace.id);
  const memberCountsMap = new Map();
  const taskStatsMap = new Map();

  if (workspaceIds.length > 0) {
    const [allMemberships, allTasks] = await Promise.all([
      WorkspaceMember.findAll({
        where: { workspaceId: workspaceIds },
        attributes: ['workspaceId'],
      }),
      Task.findAll({
        where: { workspaceId: workspaceIds },
        attributes: ['workspaceId', 'status'],
      }),
    ]);

    for (const memberRow of allMemberships) {
      const wsId = memberRow.workspaceId;
      memberCountsMap.set(wsId, (memberCountsMap.get(wsId) || 0) + 1);
    }

    for (const taskRow of allTasks) {
      const wsId = taskRow.workspaceId;
      const current = taskStatsMap.get(wsId) || { total: 0, completed: 0 };
      current.total += 1;
      if (taskRow.status === 'tamamlandi') {
        current.completed += 1;
      }
      taskStatsMap.set(wsId, current);
    }
  }

  const workspaceCards = userMemberships.map((membership) => {
    const ws = membership.workspace;
    const memberCount = memberCountsMap.get(ws.id) || 1;
    const taskStats = taskStatsMap.get(ws.id) || { total: 0, completed: 0 };
    const progressPercent =
      taskStats.total > 0
        ? Math.round((taskStats.completed / taskStats.total) * 100)
        : 0;

    return {
      id: ws.id,
      name: ws.name,
      slug: ws.slug,
      description: ws.description || '',
      categoryMeta: getCategoryMeta(ws.category),
      roleMeta: getWorkspaceRoleMeta(membership.role),
      memberCount,
      totalTasks: taskStats.total,
      completedTasks: taskStats.completed,
      progressPercent,
    };
  });

  return res.render('workspaces/index', {
    pageTitle: 'Çalışma Alanlarım',
    workspaces: workspaceCards,
  });
}

/**
 * GET /calisma-alanlari/yeni
 */
async function getNewWorkspacePage(req, res) {
  return res.render('workspaces/form', {
    pageTitle: 'Yeni Çalışma Alanı',
    mode: 'create',
    formAction: '/calisma-alanlari/yeni',
    cancelHref: '/calisma-alanlari',
    categories: WORKSPACE_CATEGORIES,
    errors: {},
    formData: {
      name: '',
      description: '',
      category: 'ev',
    },
  });
}

/**
 * POST /calisma-alanlari/yeni
 * Çalışma alanını ve oluşturan kişinin 'kurucu' üyeliğini aynı transaction içinde kaydeder.
 */
async function postCreateWorkspace(req, res) {
  const formData = extractWorkspaceFormFields(req.body);
  const fieldErrors = collectFieldErrors(req);

  if (fieldErrors) {
    return res.status(422).render('workspaces/form', {
      pageTitle: 'Yeni Çalışma Alanı',
      mode: 'create',
      formAction: '/calisma-alanlari/yeni',
      cancelHref: '/calisma-alanlari',
      categories: WORKSPACE_CATEGORIES,
      errors: fieldErrors,
      formData,
    });
  }

  // Mass assignment engeli: req.body doğrudan verilmez; yalnızca doğrulanmış alanlar yazılır.
  const createdWorkspace = await sequelize.transaction(async (transaction) => {
    const uniqueSlug = await generateUniqueSlug(Workspace, formData.name, {
      transaction,
      reservedSlugs: RESERVED_WORKSPACE_SLUGS,
      fallback: 'calisma-alani',
    });

    const workspace = await Workspace.create(
      {
        name: formData.name,
        slug: uniqueSlug,
        description: formData.description || null,
        category: formData.category,
      },
      { transaction }
    );

    await WorkspaceMember.create(
      {
        workspaceId: workspace.id,
        userId: req.session.userId,
        role: 'kurucu',
      },
      { transaction }
    );

    return workspace;
  });

  setFlash(
    req,
    'success',
    `"${createdWorkspace.name}" çalışma alanı oluşturuldu.`
  );
  return res.redirect(`/calisma-alanlari/${createdWorkspace.slug}`);
}

/**
 * GET /calisma-alanlari/:slug
 * Çalışma alanı detay sayfası (A aşamasında başlık kartı, özet bilgiler ve yönetim aksiyonları;
 * B ve C aşamalarında üyeler, puan sıralaması ve 3 sütun görev panosu eklenecek).
 */
async function getWorkspaceDetail(req, res) {
  const workspace = req.workspace;
  const membership = req.membership;

  const [memberCount, tasks] = await Promise.all([
    WorkspaceMember.count({
      where: { workspaceId: workspace.id },
    }),
    Task.findAll({
      where: { workspaceId: workspace.id },
      attributes: ['id', 'status'],
    }),
  ]);

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === 'tamamlandi').length;
  const progressPercent =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const canEditWorkspace =
    membership.role === 'kurucu' || membership.role === 'yonetici';
  const canDeleteWorkspace = membership.role === 'kurucu';

  return res.render('workspaces/detay', {
    pageTitle: workspace.name,
    workspace,
    membership,
    categoryMeta: getCategoryMeta(workspace.category),
    myRoleMeta: getWorkspaceRoleMeta(membership.role),
    memberCount,
    totalTasks,
    completedTasks,
    progressPercent,
    canEditWorkspace,
    canDeleteWorkspace,
  });
}

/**
 * GET /calisma-alanlari/:slug/duzenle
 * Yalnızca kurucu ve yönetici erişebilir (requireWorkspaceRole ile korunur).
 */
async function getEditWorkspacePage(req, res) {
  const workspace = req.workspace;

  return res.render('workspaces/form', {
    pageTitle: `${workspace.name} — Düzenle`,
    mode: 'edit',
    workspace,
    formAction: `/calisma-alanlari/${workspace.slug}/duzenle`,
    cancelHref: `/calisma-alanlari/${workspace.slug}`,
    categories: WORKSPACE_CATEGORIES,
    errors: {},
    formData: {
      name: workspace.name,
      description: workspace.description || '',
      category: workspace.category,
    },
  });
}

/**
 * POST /calisma-alanlari/:slug/duzenle
 * Ad, açıklama ve kategoriyi günceller. Bağlantıların kırılmaması için slug ASLA değiştirilmez (V4).
 */
async function postUpdateWorkspace(req, res) {
  const workspace = req.workspace;
  const formData = extractWorkspaceFormFields(req.body);
  const fieldErrors = collectFieldErrors(req);

  if (fieldErrors) {
    return res.status(422).render('workspaces/form', {
      pageTitle: `${workspace.name} — Düzenle`,
      mode: 'edit',
      workspace,
      formAction: `/calisma-alanlari/${workspace.slug}/duzenle`,
      cancelHref: `/calisma-alanlari/${workspace.slug}`,
      categories: WORKSPACE_CATEGORIES,
      errors: fieldErrors,
      formData,
    });
  }

  // Mass assignment engeli: yalnızca izinli 3 alan güncellenir; slug sabit kalır.
  await workspace.update({
    name: formData.name,
    description: formData.description || null,
    category: formData.category,
  });

  setFlash(req, 'success', 'Çalışma alanı bilgileri güncellendi.');
  return res.redirect(`/calisma-alanlari/${workspace.slug}`);
}

/**
 * POST /calisma-alanlari/:slug/sil
 * Yalnızca kurucu silebilir (requireWorkspaceRole('kurucu') ile korunur).
 */
async function postDeleteWorkspace(req, res) {
  const workspaceName = req.workspace.name;

  await sequelize.transaction(async (transaction) => {
    await req.workspace.destroy({ transaction });
  });

  setFlash(req, 'success', `"${workspaceName}" çalışma alanı silindi.`);
  return res.redirect('/calisma-alanlari');
}

module.exports = {
  listWorkspaces,
  getNewWorkspacePage,
  postCreateWorkspace,
  getWorkspaceDetail,
  getEditWorkspacePage,
  postUpdateWorkspace,
  postDeleteWorkspace,
};
