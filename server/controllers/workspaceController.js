'use strict';

const { Op } = require('sequelize');
const { validationResult } = require('express-validator');
const {
  sequelize,
  User,
  Workspace,
  WorkspaceMember,
  Task,
} = require('../models');
const AppError = require('../utils/AppError');
const { setFlash } = require('../utils/flash');
const { generateUniqueSlug } = require('../utils/slug');
const {
  calculatePointsByUser,
  calculateLevel,
  getDifficultyMeta,
} = require('../utils/points');
const {
  getTaskStatusMeta,
  formatDateTr,
  isTaskOverdue,
} = require('../utils/taskHelpers');
const {
  DIFFICULTY_OPTIONS,
  canMemberManageTask,
  canMemberAdvanceTask,
  canMemberRevertTask,
} = require('./taskController');
const {
  buildInitials,
  pickMemberColorIndex,
} = require('../middleware/locals');
const {
  WORKSPACE_CATEGORIES,
  WORKSPACE_CATEGORY_KEYS,
  getCategoryMeta,
  getWorkspaceRoleMeta,
} = require('../utils/workspaceCategories');
const { buildPuzzleCover } = require('../utils/puzzle');
const { buildPublicUrl } = require('../middleware/upload');

// /calisma-alanlari/yeni rotasıyla çakışmaması için ayrılmış slug listesi
const RESERVED_WORKSPACE_SLUGS = ['yeni'];

const ROLE_SORT_PRIORITY = Object.freeze({
  kurucu: 1,
  yonetici: 2,
  uye: 3,
});

/**
 * Kullanıcı nesnesinden tam adı (Ad Soyad) üretir.
 */
function formatUserFullName(user) {
  if (!user) {
    return 'Kullanıcı';
  }
  const parts = [user.firstName, user.lastName]
    .map((part) => (typeof part === 'string' ? part.trim() : ''))
    .filter(Boolean);
  return parts.join(' ') || 'Kullanıcı';
}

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
 * Kullanıcının üye olduğu çalışma alanlarını yapboz kapak ve üye yuvarlaklarıyla birlikte
 * kart görünüm modeline dönüştürür (hem /calisma-alanlari hem Dashboard için yeniden kullanılır).
 * Güvenlik kuralı G7: Üyelerin e-posta adresi sorgulanmaz ve şablona taşınmaz.
 */
async function getUserWorkspaceCards(userId, options = {}) {
  const queryOptions = {
    where: { userId },
    include: [
      {
        model: Workspace,
        as: 'workspace',
        required: true,
      },
    ],
    order: [['createdAt', 'DESC']],
  };

  if (Number.isInteger(options.limit) && options.limit > 0) {
    queryOptions.limit = options.limit;
  }

  const userMemberships = await WorkspaceMember.findAll(queryOptions);
  const workspaceIds = userMemberships.map((m) => m.workspace.id);

  const membersByWorkspace = new Map();
  const taskStatsMap = new Map();
  // Anahtar: `${workspaceId}:${memberUserId}` -> { assigned: number, completed: number }
  const memberTaskCounters = new Map();

  if (workspaceIds.length > 0) {
    const [allMemberships, allTasks] = await Promise.all([
      WorkspaceMember.findAll({
        where: { workspaceId: workspaceIds },
        include: [
          {
            model: User,
            as: 'user',
            attributes: ['id', 'firstName', 'lastName', 'avatar'],
            required: true,
          },
        ],
        order: [['createdAt', 'ASC']],
      }),
      Task.findAll({
        where: { workspaceId: workspaceIds },
        attributes: ['workspaceId', 'assignedTo', 'status'],
      }),
    ]);

    for (const taskRow of allTasks) {
      const wsId = Number(taskRow.workspaceId);
      const current = taskStatsMap.get(wsId) || { total: 0, completed: 0 };
      current.total += 1;
      if (taskRow.status === 'tamamlandi') {
        current.completed += 1;
      }
      taskStatsMap.set(wsId, current);

      if (taskRow.assignedTo !== null && typeof taskRow.assignedTo !== 'undefined') {
        const key = `${wsId}:${Number(taskRow.assignedTo)}`;
        const mStat = memberTaskCounters.get(key) || { assigned: 0, completed: 0 };
        mStat.assigned += 1;
        if (taskRow.status === 'tamamlandi') {
          mStat.completed += 1;
        }
        memberTaskCounters.set(key, mStat);
      }
    }

    for (const memberRow of allMemberships) {
      const wsId = Number(memberRow.workspaceId);
      const memberUserId = Number(memberRow.user.id);
      const fullName = formatUserFullName(memberRow.user);
      const firstName =
        (typeof memberRow.user.firstName === 'string' &&
          memberRow.user.firstName.trim()) ||
        fullName.split(/\s+/)[0];
      const mStat = memberTaskCounters.get(`${wsId}:${memberUserId}`) || {
        assigned: 0,
        completed: 0,
      };

      const list = membersByWorkspace.get(wsId) || [];
      list.push({
        userId: memberUserId,
        firstName,
        fullName,
        initials: buildInitials(fullName),
        colorIndex: pickMemberColorIndex(memberUserId),
        avatarUrl: buildPublicUrl('avatar', memberRow.user.avatar),
        role: memberRow.role,
        assignedTaskCount: mStat.assigned,
        completedTaskCount: mStat.completed,
      });
      membersByWorkspace.set(wsId, list);
    }

    for (const [wsId, list] of membersByWorkspace.entries()) {
      list.sort((a, b) => {
        const roleDiff =
          (ROLE_SORT_PRIORITY[a.role] || 99) - (ROLE_SORT_PRIORITY[b.role] || 99);
        if (roleDiff !== 0) {
          return roleDiff;
        }
        return a.fullName.localeCompare(b.fullName, 'tr-TR');
      });
      membersByWorkspace.set(wsId, list);
    }
  }

  const uidPrefix = typeof options.uidPrefix === 'string' ? options.uidPrefix : 'ws';

  return userMemberships.map((membership) => {
    const ws = membership.workspace;
    const wsMembers = membersByWorkspace.get(ws.id) || [];
    const memberCount = wsMembers.length || 1;
    const taskStats = taskStatsMap.get(ws.id) || { total: 0, completed: 0 };
    const progressPercent =
      taskStats.total > 0
        ? Math.round((taskStats.completed / taskStats.total) * 100)
        : 0;

    const puzzle = buildPuzzleCover({
      workspaceId: ws.id,
      workspaceName: ws.name,
      category: ws.category,
      variant: 'card',
      uid: `${uidPrefix}-${ws.id}`,
      members: wsMembers,
    });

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
      puzzle,
      avatarMembers: wsMembers.slice(0, 3),
      extraAvatarCount: Math.max(0, wsMembers.length - 3),
    };
  });
}

/**
 * GET /calisma-alanlari
 * Kullanıcının üye olduğu çalışma alanlarını kart ızgarası olarak listeler.
 */
async function listWorkspaces(req, res) {
  const workspaceCards = await getUserWorkspaceCards(req.session.userId, {
    uidPrefix: 'list',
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
 * Çalışma alanı detay sayfası: başlık kartı + 3 sütun görev panosu (C1) + üye puan sıralaması (C6) + Üyeler (B1).
 * Güvenlik kuralı G7: Üye listesinde ve görev atamalarında e-posta çekilmez ve şablona gönderilmez.
 */
async function getWorkspaceDetail(req, res) {
  const workspace = req.workspace;
  const membership = req.membership;
  const currentUserId = Number(req.session.userId);

  const [memberRows, tasks] = await Promise.all([
    WorkspaceMember.findAll({
      where: { workspaceId: workspace.id },
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'firstName', 'lastName', 'avatar'],
          required: true,
        },
      ],
      order: [['createdAt', 'ASC']],
    }),
    Task.findAll({
      where: { workspaceId: workspace.id },
      include: [
        {
          model: User,
          as: 'assignee',
          attributes: ['id', 'firstName', 'lastName', 'avatar'],
          required: false,
        },
      ],
      order: [['createdAt', 'DESC']],
    }),
  ]);

  const pointsByUser = calculatePointsByUser(tasks);
  const assignedCountByUser = new Map();
  const completedCountByUser = new Map();
  for (const t of tasks) {
    if (t.assignedTo !== null && typeof t.assignedTo !== 'undefined') {
      const uid = Number(t.assignedTo);
      assignedCountByUser.set(uid, (assignedCountByUser.get(uid) || 0) + 1);
      if (t.status === 'tamamlandi') {
        completedCountByUser.set(uid, (completedCountByUser.get(uid) || 0) + 1);
      }
    }
  }

  const members = memberRows
    .map((row) => {
      const memberUserId = Number(row.user.id);
      const fullName = formatUserFullName(row.user);
      const firstName =
        (typeof row.user.firstName === 'string' && row.user.firstName.trim()) ||
        fullName.split(/\s+/)[0];
      const isSelf = memberUserId === currentUserId;
      const earnedPoints = pointsByUser.get(memberUserId) || 0;

      const canToggleRole =
        membership.role === 'kurucu' && row.role !== 'kurucu';

      let canRemove = false;
      if (!isSelf && row.role !== 'kurucu') {
        if (membership.role === 'kurucu') {
          canRemove = true;
        } else if (membership.role === 'yonetici' && row.role === 'uye') {
          canRemove = true;
        }
      }

      return {
        userId: memberUserId,
        firstName,
        fullName,
        initials: buildInitials(fullName),
        colorIndex: pickMemberColorIndex(memberUserId),
        avatarUrl: buildPublicUrl('avatar', row.user.avatar),
        role: row.role,
        roleMeta: getWorkspaceRoleMeta(row.role),
        points: earnedPoints,
        level: calculateLevel(earnedPoints),
        assignedTaskCount: assignedCountByUser.get(memberUserId) || 0,
        completedTaskCount: completedCountByUser.get(memberUserId) || 0,
        isSelf,
        canToggleRole,
        canRemove,
      };
    })
    .sort((a, b) => {
      const roleDiff =
        (ROLE_SORT_PRIORITY[a.role] || 99) - (ROLE_SORT_PRIORITY[b.role] || 99);
      if (roleDiff !== 0) {
        return roleDiff;
      }
      return a.fullName.localeCompare(b.fullName, 'tr-TR');
    });

  // Üye puan sıralaması (C6): en çok puanlıdan aza, eşitlikte tamamlanan görev sayısı ve ad sırası
  const leaderboard = [...members]
    .sort((a, b) => {
      if (b.points !== a.points) {
        return b.points - a.points;
      }
      if (b.completedTaskCount !== a.completedTaskCount) {
        return b.completedTaskCount - a.completedTaskCount;
      }
      return a.fullName.localeCompare(b.fullName, 'tr-TR');
    })
    .map((member, index) => ({
      ...member,
      rank: index + 1,
    }));

  // Görev oluşturma formundaki atanan kişi dropdown seçenekleri
  const memberOptions = [...members]
    .map((m) => ({
      userId: m.userId,
      fullName: m.fullName,
    }))
    .sort((a, b) => a.fullName.localeCompare(b.fullName, 'tr-TR'));

  // Görev kartlarını hazırla ve 3 sütuna ayır (C1)
  const now = new Date();
  const mappedTasks = tasks.map((task) => {
    const overdue = isTaskOverdue(task, now);
    const difficultyMeta = getDifficultyMeta(task.difficulty);
    const statusMeta = getTaskStatusMeta(task.status);
    const canMoveForward = canMemberAdvanceTask(task, currentUserId);
    const canMoveBackward = canMemberRevertTask(
      membership,
      task,
      currentUserId
    );
    const canManageTask = canMemberManageTask(
      membership,
      task,
      currentUserId
    );
    const canClaimFromPool =
      (task.assignedTo === null || typeof task.assignedTo === 'undefined') &&
      task.status !== 'tamamlandi';

    let assigneeInfo = null;
    if (task.assignee) {
      const assigneeId = Number(task.assignee.id);
      const assigneeName = formatUserFullName(task.assignee);
      assigneeInfo = {
        userId: assigneeId,
        fullName: assigneeName,
        initials: buildInitials(assigneeName),
        colorIndex: pickMemberColorIndex(assigneeId),
        avatarUrl: buildPublicUrl('avatar', task.assignee.avatar),
      };
    }

    return {
      id: task.id,
      title: task.title,
      description: task.description || '',
      status: task.status,
      statusMeta,
      difficultyMeta,
      dueDateFormatted: formatDateTr(task.dueDate),
      completedAtFormatted: formatDateTr(task.completedAt),
      isOverdue: overdue,
      assignee: assigneeInfo,
      canClaimFromPool,
      canMoveForward,
      canMoveBackward,
      forwardLabel: task.status === 'atandi' ? 'Başla' : 'Tamamla',
      canManageTask,
    };
  });

  const boardColumns = [
    {
      key: 'atandi',
      title: 'Atandı',
      chipClass: 'sb-chip--blue',
      emptyText: 'Atandı durumunda görev yok.',
      tasks: mappedTasks.filter((t) => t.status === 'atandi'),
    },
    {
      key: 'devam_ediyor',
      title: 'Devam Ediyor',
      chipClass: 'sb-chip--purple',
      emptyText: 'Devam eden görev yok.',
      tasks: mappedTasks.filter((t) => t.status === 'devam_ediyor'),
    },
    {
      key: 'tamamlandi',
      title: 'Tamamlandı',
      chipClass: 'sb-chip--green',
      emptyText: 'Henüz tamamlanan görev yok.',
      tasks: mappedTasks.filter((t) => t.status === 'tamamlandi'),
    },
  ];

  const deletableTasks = mappedTasks.filter((t) => t.canManageTask);

  const memberCount = members.length;
  const totalTasks = mappedTasks.length;
  const completedTasks = mappedTasks.filter(
    (t) => t.status === 'tamamlandi'
  ).length;
  const progressPercent =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const canEditWorkspace =
    membership.role === 'kurucu' || membership.role === 'yonetici';
  const canDeleteWorkspace = membership.role === 'kurucu';
  const canAddMember =
    membership.role === 'kurucu' || membership.role === 'yonetici';
  const canLeaveWorkspace = membership.role !== 'kurucu';
  const canCreateTask =
    membership.role === 'kurucu' || membership.role === 'yonetici';

  const heroPuzzle = buildPuzzleCover({
    workspaceId: workspace.id,
    workspaceName: workspace.name,
    category: workspace.category,
    variant: 'hero',
    uid: `hero-${workspace.id}`,
    members,
  });

  return res.render('workspaces/detay', {
    pageTitle: workspace.name,
    workspace,
    membership,
    categoryMeta: getCategoryMeta(workspace.category),
    myRoleMeta: getWorkspaceRoleMeta(membership.role),
    heroPuzzle,
    members,
    leaderboard,
    memberOptions,
    difficultyOptions: DIFFICULTY_OPTIONS,
    boardColumns,
    deletableTasks,
    memberCount,
    totalTasks,
    completedTasks,
    progressPercent,
    canEditWorkspace,
    canDeleteWorkspace,
    canAddMember,
    canLeaveWorkspace,
    canCreateTask,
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

/**
 * POST /calisma-alanlari/:slug/uyeler (B2)
 * Kurucu ve yönetici, kayıtlı ve aktif bir kullanıcıyı e-posta ile 'uye' rolünde ekler.
 */
async function postAddMember(req, res) {
  const workspace = req.workspace;
  const detailUrl = `/calisma-alanlari/${workspace.slug}`;

  const fieldErrors = collectFieldErrors(req);
  if (fieldErrors) {
    setFlash(
      req,
      'error',
      fieldErrors.email || 'Geçerli bir e-posta adresi girin.'
    );
    return res.redirect(detailUrl);
  }

  const cleanEmail =
    req.body && typeof req.body.email === 'string'
      ? req.body.email.trim().toLowerCase()
      : '';

  const targetUser = await User.findOne({
    where: { email: cleanEmail },
    attributes: ['id', 'firstName', 'lastName', 'isActive'],
  });

  if (!targetUser || !targetUser.isActive) {
    setFlash(
      req,
      'error',
      'Bu e-posta adresiyle kayıtlı aktif bir kullanıcı bulunamadı.'
    );
    return res.redirect(detailUrl);
  }

  const existingMembership = await WorkspaceMember.findOne({
    where: {
      workspaceId: workspace.id,
      userId: targetUser.id,
    },
    attributes: ['id'],
  });

  if (existingMembership) {
    setFlash(req, 'error', 'Bu kullanıcı zaten bu çalışma alanının üyesi.');
    return res.redirect(detailUrl);
  }

  // Mass assignment engeli: rol her zaman sunucuda sabit 'uye' atanır.
  try {
    await WorkspaceMember.create({
      workspaceId: workspace.id,
      userId: targetUser.id,
      role: 'uye',
    });
  } catch (err) {
    if (err && err.name === 'SequelizeUniqueConstraintError') {
      setFlash(req, 'error', 'Bu kullanıcı zaten bu çalışma alanının üyesi.');
      return res.redirect(detailUrl);
    }
    throw err;
  }

  const targetFullName = formatUserFullName(targetUser);
  setFlash(
    req,
    'success',
    `${targetFullName} çalışma alanına üye olarak eklendi.`
  );
  return res.redirect(detailUrl);
}

/**
 * POST /calisma-alanlari/:slug/uyeler/:userId/rol (B3)
 * Sadece kurucu değiştirebilir: 'yonetici' <-> 'uye'. Kurucu rolü değiştirilemez.
 */
async function postChangeMemberRole(req, res) {
  const workspace = req.workspace;
  const fieldErrors = collectFieldErrors(req);
  if (fieldErrors) {
    throw new AppError('Üye bulunamadı.', 404);
  }

  const targetUserId = Number(req.params.userId);

  // IDOR engeli: üyelik mutlaka bu çalışma alanının id'si (workspace.id) ile birlikte aranır.
  const targetMembership = await WorkspaceMember.findOne({
    where: {
      workspaceId: workspace.id,
      userId: targetUserId,
    },
    include: [
      {
        model: User,
        as: 'user',
        attributes: ['id', 'firstName', 'lastName'],
        required: true,
      },
    ],
  });

  if (!targetMembership) {
    throw new AppError('Üye bulunamadı.', 404);
  }

  if (targetMembership.role === 'kurucu') {
    throw new AppError('Çalışma alanı kurucusunun rolü değiştirilemez.', 403);
  }

  // Mass assignment engeli: rol req.body'den alınmaz, yalnızca 'yonetici' <-> 'uye' arasında değiştirilir.
  const nextRole = targetMembership.role === 'yonetici' ? 'uye' : 'yonetici';
  await targetMembership.update({ role: nextRole });

  const targetFullName = formatUserFullName(targetMembership.user);
  const nextRoleLabel = getWorkspaceRoleMeta(nextRole).label;
  setFlash(
    req,
    'success',
    `${targetFullName} adlı üyenin rolü "${nextRoleLabel}" olarak güncellendi.`
  );
  return res.redirect(`/calisma-alanlari/${workspace.slug}`);
}

/**
 * POST /calisma-alanlari/:slug/uyeler/:userId/cikar (B4)
 * Kurucu kendisi hariç herkesi, yönetici sadece 'uye' rolündekileri çıkarabilir.
 * Çıkarılan kişinin bu alandaki tamamlanmamış görevleri havuza düşer (assigned_to = NULL).
 */
async function postRemoveMember(req, res) {
  const workspace = req.workspace;
  const actorMembership = req.membership;

  const fieldErrors = collectFieldErrors(req);
  if (fieldErrors) {
    throw new AppError('Üye bulunamadı.', 404);
  }

  const targetUserId = Number(req.params.userId);

  if (targetUserId === Number(req.session.userId)) {
    throw new AppError(
      'Kendinizi bu işlemle çıkaramazsınız. Kurucu değilseniz "Alandan Ayrıl" seçeneğini kullanın.',
      403
    );
  }

  // IDOR engeli: hedef kullanıcı gerçekten bu çalışma alanının üyesi mi?
  const targetMembership = await WorkspaceMember.findOne({
    where: {
      workspaceId: workspace.id,
      userId: targetUserId,
    },
    include: [
      {
        model: User,
        as: 'user',
        attributes: ['id', 'firstName', 'lastName'],
        required: true,
      },
    ],
  });

  if (!targetMembership) {
    throw new AppError('Üye bulunamadı.', 404);
  }

  if (targetMembership.role === 'kurucu') {
    throw new AppError('Çalışma alanı kurucusu alandan çıkarılamaz.', 403);
  }

  if (
    actorMembership.role === 'yonetici' &&
    targetMembership.role !== 'uye'
  ) {
    throw new AppError(
      'Yöneticiler yalnızca "Üye" rolündeki kişileri çalışma alanından çıkarabilir.',
      403
    );
  }

  await sequelize.transaction(async (transaction) => {
    await Task.update(
      { assignedTo: null, status: 'atandi', claimedAt: null },
      {
        where: {
          workspaceId: workspace.id,
          assignedTo: targetUserId,
          status: { [Op.ne]: 'tamamlandi' },
        },
        transaction,
      }
    );

    await targetMembership.destroy({ transaction });
  });

  const targetFullName = formatUserFullName(targetMembership.user);
  setFlash(
    req,
    'success',
    `${targetFullName} çalışma alanından çıkarıldı; tamamlanmamış görevleri havuza aktarıldı.`
  );
  return res.redirect(`/calisma-alanlari/${workspace.slug}`);
}

/**
 * POST /calisma-alanlari/:slug/ayril (B5)
 * Kurucu hariç üyeler ('yonetici' veya 'uye') çalışma alanından ayrılabilir.
 * Ayrılan kişinin bu alandaki tamamlanmamış görevleri havuza düşer (assigned_to = NULL).
 */
async function postLeaveWorkspace(req, res) {
  const workspace = req.workspace;
  const membership = req.membership;

  if (membership.role === 'kurucu') {
    throw new AppError(
      'Çalışma alanı kurucusu alandan ayrılamaz. Alanı kapatmak isterseniz silebilirsiniz.',
      403
    );
  }

  const leavingUserId = Number(req.session.userId);

  await sequelize.transaction(async (transaction) => {
    await Task.update(
      { assignedTo: null, status: 'atandi', claimedAt: null },
      {
        where: {
          workspaceId: workspace.id,
          assignedTo: leavingUserId,
          status: { [Op.ne]: 'tamamlandi' },
        },
        transaction,
      }
    );

    await membership.destroy({ transaction });
  });

  setFlash(
    req,
    'success',
    `"${workspace.name}" çalışma alanından ayrıldın.`
  );
  return res.redirect('/calisma-alanlari');
}

module.exports = {
  getUserWorkspaceCards,
  listWorkspaces,
  getNewWorkspacePage,
  postCreateWorkspace,
  getWorkspaceDetail,
  getEditWorkspacePage,
  postUpdateWorkspace,
  postDeleteWorkspace,
  postAddMember,
  postChangeMemberRole,
  postRemoveMember,
  postLeaveWorkspace,
};
