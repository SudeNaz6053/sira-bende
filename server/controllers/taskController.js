'use strict';

const { validationResult } = require('express-validator');
const {
  User,
  Workspace,
  WorkspaceMember,
  Task,
} = require('../models');
const AppError = require('../utils/AppError');
const { setFlash } = require('../utils/flash');
const { getSafeRedirectUrl } = require('../utils/safeRedirect');
const {
  DIFFICULTY_META,
  getDifficultyMeta,
} = require('../utils/points');
const { getCategoryMeta } = require('../utils/workspaceCategories');
const {
  getTaskStatusMeta,
  parseDueDateInput,
  formatDateTr,
  formatDateInputValue,
  isTaskOverdue,
} = require('../utils/taskHelpers');
const { ALLOWED_DIFFICULTIES } = require('../validators/taskValidators');

const DIFFICULTY_OPTIONS = Object.freeze([
  DIFFICULTY_META.kolay,
  DIFFICULTY_META.orta,
  DIFFICULTY_META.zor,
  DIFFICULTY_META.cok_zor,
]);

const ALLOWED_MY_TASK_FILTERS = ['tumu', 'atandi', 'devam_ediyor', 'tamamlandi', 'gecikti'];

function formatUserFullName(user) {
  if (!user) {
    return 'Kullanıcı';
  }
  const parts = [user.firstName, user.lastName]
    .map((part) => (typeof part === 'string' ? part.trim() : ''))
    .filter(Boolean);
  return parts.join(' ') || 'Kullanıcı';
}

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
 * İstek gövdesinden yalnızca izin verilen görev formu alanlarını ayıklar (mass assignment engeli).
 * status, completedAt, workspaceId, createdBy gibi alanlar asla body'den alınmaz.
 */
function extractTaskFormFields(body) {
  const safeBody = body && typeof body === 'object' ? body : {};
  const title =
    typeof safeBody.title === 'string'
      ? safeBody.title.trim().replace(/\s+/g, ' ')
      : '';
  const description =
    typeof safeBody.description === 'string' ? safeBody.description.trim() : '';
  const rawDifficulty =
    typeof safeBody.difficulty === 'string' ? safeBody.difficulty.trim() : '';
  const difficulty = ALLOWED_DIFFICULTIES.includes(rawDifficulty)
    ? rawDifficulty
    : rawDifficulty || 'orta';
  const dueDate =
    typeof safeBody.dueDate === 'string' ? safeBody.dueDate.trim() : '';
  const assignedTo =
    typeof safeBody.assignedTo === 'string' ? safeBody.assignedTo.trim() : '';

  return {
    title,
    description,
    difficulty,
    dueDate,
    assignedTo,
  };
}

/**
 * Görev formundaki "Atanan Kişi" seçimi için çalışma alanının üyelerini getirir (e-posta çekilmez — G7).
 */
async function loadWorkspaceMemberOptions(workspaceId) {
  const rows = await WorkspaceMember.findAll({
    where: { workspaceId },
    include: [
      {
        model: User,
        as: 'user',
        attributes: ['id', 'firstName', 'lastName'],
        required: true,
      },
    ],
    order: [['createdAt', 'ASC']],
  });

  return rows
    .map((row) => ({
      userId: Number(row.user.id),
      fullName: formatUserFullName(row.user),
      role: row.role,
    }))
    .sort((a, b) => a.fullName.localeCompare(b.fullName, 'tr-TR'));
}

/**
 * IDOR engeli (SECURITY.md §5.2): Görev yalnızca id VE adresteki çalışma alanının id'si ile aranır.
 * Başka çalışma alanına ait bir görev id'si gönderilirse bulunamaz ve 404 döner.
 */
async function findWorkspaceTaskOr404(workspaceId, rawTaskId) {
  const numericTaskId = Number(rawTaskId);
  if (!Number.isInteger(numericTaskId) || numericTaskId < 1) {
    throw new AppError('Sayfa bulunamadı.', 404);
  }

  const task = await Task.findOne({
    where: {
      id: numericTaskId,
      workspaceId,
    },
  });

  if (!task) {
    throw new AppError('Sayfa bulunamadı.', 404);
  }

  return task;
}

/**
 * Görev düzenleme / silme yetkisi kontrolü (C3):
 * Yalnızca kurucu, yönetici veya görevi oluşturan kişi düzenleyip silebilir.
 */
function canMemberManageTask(membership, task, currentUserId) {
  if (!membership || !task) {
    return false;
  }
  if (membership.role === 'kurucu' || membership.role === 'yonetici') {
    return true;
  }
  return (
    task.createdBy !== null &&
    typeof task.createdBy !== 'undefined' &&
    Number(task.createdBy) === Number(currentUserId)
  );
}

function assertCanManageTask(membership, task, currentUserId) {
  if (!canMemberManageTask(membership, task, currentUserId)) {
    throw new AppError('Bu görevi düzenleme veya silme yetkiniz bulunmuyor.', 403);
  }
}

/**
 * Görev durumunu İLERİ alma yetkisi (Başla: atandi -> devam_ediyor, Tamamla: devam_ediyor -> tamamlandi):
 * Adil puan kuralı gereği SADECE görevin atandığı kişi ilerletebilir.
 * Havuzdaki (assignedTo === null) görevler ve başkasına atanmış görevler ilerletilemez.
 */
function canMemberAdvanceTask(task, currentUserId) {
  if (!task || task.status === 'tamamlandi') {
    return false;
  }
  if (task.assignedTo === null || typeof task.assignedTo === 'undefined') {
    return false;
  }
  return Number(task.assignedTo) === Number(currentUserId);
}

/**
 * Görev durumunu GERİ alma yetkisi (tamamlandi -> devam_ediyor, devam_ediyor -> atandi):
 * Hatalı işaretlemeyi düzeltmek için görevin atandığı kişi VEYA kurucu/yönetici geri alabilir.
 * Havuzdaki (assignedTo === null) görevlerde durum butonu bulunmaz ve durum değiştirilemez.
 */
function canMemberRevertTask(membership, task, currentUserId) {
  if (!membership || !task || task.status === 'atandi') {
    return false;
  }
  if (task.assignedTo === null || typeof task.assignedTo === 'undefined') {
    return false;
  }
  if (membership.role === 'kurucu' || membership.role === 'yonetici') {
    return true;
  }
  return Number(task.assignedTo) === Number(currentUserId);
}

/**
 * Atanacak kişinin gerçekten bu çalışma alanının üyesi olduğunu doğrular (boşsa NULL = Havuza bırak).
 */
async function resolveVerifiedAssignee(workspaceId, rawAssignedTo) {
  if (!rawAssignedTo) {
    return { valid: true, assigneeId: null };
  }

  const numericUserId = Number(rawAssignedTo);
  if (!Number.isInteger(numericUserId) || numericUserId < 1) {
    return {
      valid: false,
      error: 'Geçersiz üye seçimi yapıldı.',
    };
  }

  const memberRow = await WorkspaceMember.findOne({
    where: {
      workspaceId,
      userId: numericUserId,
    },
    attributes: ['id'],
  });

  if (!memberRow) {
    return {
      valid: false,
      error: 'Seçilen kişi bu çalışma alanının üyesi değil.',
    };
  }

  return {
    valid: true,
    assigneeId: numericUserId,
  };
}

/**
 * GET /calisma-alanlari/:slug/gorevler/yeni
 * Kurucu ve yönetici için tam sayfa görev oluşturma formu.
 */
async function getNewTaskPage(req, res) {
  const workspace = req.workspace;
  const memberOptions = await loadWorkspaceMemberOptions(workspace.id);

  return res.render('workspaces/gorev-form', {
    pageTitle: `Yeni Görev — ${workspace.name}`,
    mode: 'create',
    workspace,
    formAction: `/calisma-alanlari/${workspace.slug}/gorevler`,
    cancelHref: `/calisma-alanlari/${workspace.slug}`,
    difficultyOptions: DIFFICULTY_OPTIONS,
    memberOptions,
    errors: {},
    formData: {
      title: '',
      description: '',
      difficulty: 'orta',
      dueDate: '',
      assignedTo: '',
    },
  });
}

/**
 * POST /calisma-alanlari/:slug/gorevler (C2)
 * Kurucu ve yönetici yeni görev oluşturur; created_by giriş yapan kullanıcıdır.
 */
async function postCreateTask(req, res) {
  const workspace = req.workspace;
  const formData = extractTaskFormFields(req.body);
  const fieldErrors = collectFieldErrors(req) || {};

  let verifiedAssigneeId = null;
  if (!fieldErrors.assignedTo) {
    const assigneeCheck = await resolveVerifiedAssignee(
      workspace.id,
      formData.assignedTo
    );
    if (!assigneeCheck.valid) {
      fieldErrors.assignedTo = assigneeCheck.error;
    } else {
      verifiedAssigneeId = assigneeCheck.assigneeId;
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    const memberOptions = await loadWorkspaceMemberOptions(workspace.id);
    return res.status(422).render('workspaces/gorev-form', {
      pageTitle: `Yeni Görev — ${workspace.name}`,
      mode: 'create',
      workspace,
      formAction: `/calisma-alanlari/${workspace.slug}/gorevler`,
      cancelHref: `/calisma-alanlari/${workspace.slug}`,
      difficultyOptions: DIFFICULTY_OPTIONS,
      memberOptions,
      errors: fieldErrors,
      formData,
    });
  }

  const parsedDueDate = formData.dueDate
    ? parseDueDateInput(formData.dueDate)
    : null;

  // Mass assignment engeli: yalnızca izin verilen alanlar açıkça atanır.
  await Task.create({
    workspaceId: workspace.id,
    createdBy: req.session.userId,
    assignedTo: verifiedAssigneeId,
    title: formData.title,
    description: formData.description || null,
    difficulty: formData.difficulty,
    status: 'atandi',
    dueDate: parsedDueDate,
    completedAt: null,
  });

  setFlash(req, 'success', `"${formData.title}" görevi oluşturuldu.`);
  return res.redirect(`/calisma-alanlari/${workspace.slug}`);
}

/**
 * GET /calisma-alanlari/:slug/gorevler/:id/duzenle (C3)
 * Kurucu, yönetici veya görevi oluşturan kişi düzenleyebilir.
 */
async function getEditTaskPage(req, res) {
  const workspace = req.workspace;
  const task = await findWorkspaceTaskOr404(workspace.id, req.params.id);
  assertCanManageTask(req.membership, task, req.session.userId);

  const memberOptions = await loadWorkspaceMemberOptions(workspace.id);

  return res.render('workspaces/gorev-form', {
    pageTitle: `Görevi Düzenle — ${workspace.name}`,
    mode: 'edit',
    workspace,
    task,
    formAction: `/calisma-alanlari/${workspace.slug}/gorevler/${task.id}/duzenle`,
    cancelHref: `/calisma-alanlari/${workspace.slug}`,
    difficultyOptions: DIFFICULTY_OPTIONS,
    memberOptions,
    errors: {},
    formData: {
      title: task.title,
      description: task.description || '',
      difficulty: task.difficulty,
      dueDate: formatDateInputValue(task.dueDate),
      assignedTo: task.assignedTo ? String(task.assignedTo) : '',
    },
  });
}

/**
 * POST /calisma-alanlari/:slug/gorevler/:id/duzenle (C3)
 */
async function postUpdateTask(req, res) {
  const workspace = req.workspace;
  const task = await findWorkspaceTaskOr404(workspace.id, req.params.id);
  assertCanManageTask(req.membership, task, req.session.userId);

  const formData = extractTaskFormFields(req.body);
  const fieldErrors = collectFieldErrors(req) || {};

  let verifiedAssigneeId = null;
  if (!fieldErrors.assignedTo) {
    const assigneeCheck = await resolveVerifiedAssignee(
      workspace.id,
      formData.assignedTo
    );
    if (!assigneeCheck.valid) {
      fieldErrors.assignedTo = assigneeCheck.error;
    } else {
      verifiedAssigneeId = assigneeCheck.assigneeId;
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    const memberOptions = await loadWorkspaceMemberOptions(workspace.id);
    return res.status(422).render('workspaces/gorev-form', {
      pageTitle: `Görevi Düzenle — ${workspace.name}`,
      mode: 'edit',
      workspace,
      task,
      formAction: `/calisma-alanlari/${workspace.slug}/gorevler/${task.id}/duzenle`,
      cancelHref: `/calisma-alanlari/${workspace.slug}`,
      difficultyOptions: DIFFICULTY_OPTIONS,
      memberOptions,
      errors: fieldErrors,
      formData,
    });
  }

  const parsedDueDate = formData.dueDate
    ? parseDueDateInput(formData.dueDate)
    : null;

  // Mass assignment engeli: status, completedAt, workspaceId, createdBy değiştirilmez.
  await task.update({
    title: formData.title,
    description: formData.description || null,
    difficulty: formData.difficulty,
    dueDate: parsedDueDate,
    assignedTo: verifiedAssigneeId,
  });

  setFlash(req, 'success', 'Görev bilgileri güncellendi.');
  return res.redirect(`/calisma-alanlari/${workspace.slug}`);
}

/**
 * POST /calisma-alanlari/:slug/gorevler/:id/sil (C3)
 * Kurucu, yönetici veya görevi oluşturan kişi silebilir.
 */
async function postDeleteTask(req, res) {
  const workspace = req.workspace;
  const task = await findWorkspaceTaskOr404(workspace.id, req.params.id);
  assertCanManageTask(req.membership, task, req.session.userId);

  const deletedTitle = task.title;
  await task.destroy();

  setFlash(req, 'success', `"${deletedTitle}" görevi silindi.`);
  return res.redirect(`/calisma-alanlari/${workspace.slug}`);
}

/**
 * POST /calisma-alanlari/:slug/gorevler/:id/durum (C4)
 * Adil puan kuralı:
 * - İLERİ alma (atandi -> devam_ediyor -> tamamlandi): SADECE görevin atandığı kişi (kurucu/yönetici başkasının görevini ilerletemez -> 403).
 * - GERİ alma (tamamlandi -> devam_ediyor -> atandi): Görevin atandığı kişi VEYA kurucu/yönetici (hatalı işaretlemeyi düzeltmek için).
 * - Havuzdaki (assignedTo === null) görevlerin durumu değiştirilemez (-> 403).
 * Tamamlanınca completed_at = şimdi; geri alınırsa completed_at = NULL.
 */
async function postChangeTaskStatus(req, res) {
  const workspace = req.workspace;
  const task = await findWorkspaceTaskOr404(workspace.id, req.params.id);

  if (task.assignedTo === null || typeof task.assignedTo === 'undefined') {
    throw new AppError('Atanmamış (havuzdaki) görevlerin durumu değiştirilemez.', 403);
  }

  const fieldErrors = collectFieldErrors(req);
  if (fieldErrors) {
    throw new AppError(fieldErrors.direction || 'Geçersiz durum geçiş işlemi.', 400);
  }

  const direction =
    req.body && req.body.direction === 'geri' ? 'geri' : 'ileri';

  const currentUserId = Number(req.session.userId);
  const isAssignee = Number(task.assignedTo) === currentUserId;
  const isFounderOrManager =
    req.membership &&
    (req.membership.role === 'kurucu' || req.membership.role === 'yonetici');

  if (direction === 'ileri') {
    if (!isAssignee) {
      throw new AppError(
        'Görev durumunu yalnızca görevin atandığı kişi ilerletebilir.',
        403
      );
    }
  } else if (!isAssignee && !isFounderOrManager) {
    throw new AppError(
      'Bu görevin durumunu geri alma yetkiniz bulunmuyor.',
      403
    );
  }

  const defaultReturnUrl = `/calisma-alanlari/${workspace.slug}`;
  const requestedReturn =
    req.body && typeof req.body.returnTo === 'string'
      ? getSafeRedirectUrl(req.body.returnTo)
      : '';
  const redirectUrl =
    requestedReturn &&
    (requestedReturn.startsWith('/gorevlerim') ||
      requestedReturn === defaultReturnUrl)
      ? requestedReturn
      : defaultReturnUrl;

  let nextStatus = null;
  let nextCompletedAt = null;

  if (direction === 'ileri') {
    if (task.status === 'atandi') {
      nextStatus = 'devam_ediyor';
      nextCompletedAt = null;
    } else if (task.status === 'devam_ediyor') {
      nextStatus = 'tamamlandi';
      nextCompletedAt = new Date();
    } else {
      setFlash(req, 'error', 'Bu görev zaten tamamlanmış durumda.');
      return res.redirect(redirectUrl);
    }
  } else if (task.status === 'tamamlandi') {
    nextStatus = 'devam_ediyor';
    nextCompletedAt = null;
  } else if (task.status === 'devam_ediyor') {
    nextStatus = 'atandi';
    nextCompletedAt = null;
  } else {
    setFlash(req, 'error', 'Bu görev zaten başlangıç (Atandı) durumunda.');
    return res.redirect(redirectUrl);
  }

  await task.update({
    status: nextStatus,
    completedAt: nextCompletedAt,
  });

  const nextStatusLabel = getTaskStatusMeta(nextStatus).label;
  setFlash(
    req,
    'success',
    `"${task.title}" görevinin durumu "${nextStatusLabel}" olarak güncellendi.`
  );
  return res.redirect(redirectUrl);
}

/**
 * GET /gorevlerim (C5)
 * Giriş yapan kullanıcıya atanmış bütün görevleri (üyesi olduğu tüm çalışma alanlarından)
 * durum filtre çipleriyle (Tümü / Atandı / Devam Ediyor / Tamamlandı / Gecikti) listeler.
 */
async function getMyTasks(req, res) {
  const currentUserId = Number(req.session.userId);
  const rawFilter =
    req.query && typeof req.query.durum === 'string'
      ? req.query.durum.trim().toLowerCase()
      : 'tumu';
  const activeFilter = ALLOWED_MY_TASK_FILTERS.includes(rawFilter)
    ? rawFilter
    : 'tumu';

  const rows = await Task.findAll({
    where: { assignedTo: currentUserId },
    include: [
      {
        model: Workspace,
        as: 'workspace',
        required: true,
        include: [
          {
            model: WorkspaceMember,
            as: 'memberships',
            where: { userId: currentUserId },
            attributes: ['id', 'role'],
            required: true,
          },
        ],
      },
    ],
    order: [['createdAt', 'DESC']],
  });

  const now = new Date();

  const mappedTasks = rows
    .map((task) => {
      const overdue = isTaskOverdue(task, now);
      const difficultyMeta = getDifficultyMeta(task.difficulty);
      const statusMeta = getTaskStatusMeta(task.status);
      const categoryMeta = getCategoryMeta(task.workspace.category);

      return {
        id: task.id,
        title: task.title,
        description: task.description || '',
        status: task.status,
        statusMeta,
        difficultyMeta,
        dueDate: task.dueDate,
        dueDateFormatted: formatDateTr(task.dueDate),
        completedAtFormatted: formatDateTr(task.completedAt),
        isOverdue: overdue,
        canMoveForward: task.status !== 'tamamlandi',
        canMoveBackward: task.status !== 'atandi',
        forwardLabel:
          task.status === 'atandi' ? 'Başla' : 'Tamamla',
        backwardLabel: 'Geri Al',
        workspace: {
          id: task.workspace.id,
          name: task.workspace.name,
          slug: task.workspace.slug,
          categoryMeta,
        },
      };
    })
    .sort((a, b) => {
      // Önce tamamlanmamışlar, kendi içinde son tarihi yakın/gecikmiş olanlar üste
      const aDone = a.status === 'tamamlandi' ? 1 : 0;
      const bDone = b.status === 'tamamlandi' ? 1 : 0;
      if (aDone !== bDone) {
        return aDone - bDone;
      }
      const aTime = a.dueDate ? new Date(a.dueDate).getTime() : Number.MAX_SAFE_INTEGER;
      const bTime = b.dueDate ? new Date(b.dueDate).getTime() : Number.MAX_SAFE_INTEGER;
      return aTime - bTime;
    });

  const counts = {
    tumu: mappedTasks.length,
    atandi: mappedTasks.filter((t) => t.status === 'atandi').length,
    devam_ediyor: mappedTasks.filter((t) => t.status === 'devam_ediyor').length,
    tamamlandi: mappedTasks.filter((t) => t.status === 'tamamlandi').length,
    gecikti: mappedTasks.filter((t) => t.isOverdue).length,
  };

  const filteredTasks = mappedTasks.filter((task) => {
    if (activeFilter === 'tumu') return true;
    if (activeFilter === 'gecikti') return task.isOverdue;
    return task.status === activeFilter;
  });

  const filterChips = [
    { key: 'tumu', label: 'Tümü', count: counts.tumu, href: '/gorevlerim' },
    { key: 'atandi', label: 'Atandı', count: counts.atandi, href: '/gorevlerim?durum=atandi' },
    { key: 'devam_ediyor', label: 'Devam Ediyor', count: counts.devam_ediyor, href: '/gorevlerim?durum=devam_ediyor' },
    { key: 'tamamlandi', label: 'Tamamlandı', count: counts.tamamlandi, href: '/gorevlerim?durum=tamamlandi' },
    { key: 'gecikti', label: 'Gecikti', count: counts.gecikti, href: '/gorevlerim?durum=gecikti' },
  ];

  const currentReturnUrl =
    activeFilter === 'tumu'
      ? '/gorevlerim'
      : `/gorevlerim?durum=${activeFilter}`;

  return res.render('tasks/gorevlerim', {
    pageTitle: 'Görevlerim',
    tasks: filteredTasks,
    totalAssignedCount: mappedTasks.length,
    activeFilter,
    filterChips,
    currentReturnUrl,
  });
}

module.exports = {
  DIFFICULTY_OPTIONS,
  canMemberManageTask,
  canMemberAdvanceTask,
  canMemberRevertTask,
  getNewTaskPage,
  postCreateTask,
  getEditTaskPage,
  postUpdateTask,
  postDeleteTask,
  postChangeTaskStatus,
  getMyTasks,
};
