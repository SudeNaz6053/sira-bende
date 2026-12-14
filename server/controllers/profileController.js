'use strict';

const bcrypt = require('bcryptjs');
const { Op } = require('sequelize');
const { User, WorkspaceMember, Task } = require('../models');
const AppError = require('../utils/AppError');
const { setFlash } = require('../utils/flash');
const { formatDateTr } = require('../utils/taskHelpers');
const { collectFieldErrors } = require('../utils/validation');
const { calculatePointsByUser, calculateLevel, LEVEL_STEP } = require('../utils/points');
const { buildInitials, pickMemberColorIndex } = require('../middleware/locals');
const {
  saveUploadedFile,
  deleteStoredFile,
  buildPublicUrl,
} = require('../middleware/upload');

const SALT_ROUNDS = 12;

/** Giriş yapmış kullanıcıyı (şifre özeti HARİÇ) getirir; yoksa 404. */
async function loadCurrentUser(req) {
  const user = await User.findByPk(req.session.userId);
  if (!user) {
    throw new AppError('Kullanıcı bulunamadı.', 404);
  }
  return user;
}

/** Profil sayfasının tüm verisini hazırlar. E-posta yalnızca kendi profilinde gösterilir (G7). */
async function buildProfileView(user) {
  const memberships = await WorkspaceMember.findAll({
    where: { userId: user.id },
    attributes: ['workspaceId'],
  });
  const workspaceIds = memberships.map((m) => Number(m.workspaceId));

  // Puan ayrı tabloda tutulmaz; tamamlanan görevlerin zorluğundan hesaplanır (V43)
  let totalPoints = 0;
  if (workspaceIds.length > 0) {
    const completed = await Task.findAll({
      where: {
        workspaceId: workspaceIds,
        assignedTo: user.id,
        status: 'tamamlandi',
        completedAt: { [Op.ne]: null },
      },
      attributes: ['id', 'assignedTo', 'status', 'difficulty'],
    });
    totalPoints = calculatePointsByUser(completed).get(Number(user.id)) || 0;
  }

  const fullName = `${user.firstName} ${user.lastName}`.trim();
  return {
    fullName,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    roleLabel: user.role === 'admin' ? 'Sistem Yöneticisi' : 'Kullanıcı',
    isAdmin: user.role === 'admin',
    memberSince: formatDateTr(user.createdAt),
    totalPoints,
    totalPointsFormatted: totalPoints.toLocaleString('tr-TR'),
    level: calculateLevel(totalPoints),
    pointsToNextLevel: LEVEL_STEP - (totalPoints % LEVEL_STEP),
    workspaceCount: workspaceIds.length,
    initials: buildInitials(fullName),
    colorIndex: pickMemberColorIndex(user.id),
    avatarUrl: buildPublicUrl('avatar', user.avatar),
    hasAvatar: Boolean(buildPublicUrl('avatar', user.avatar)),
  };
}

async function renderProfile(req, res, { status = 200, errors = {}, formData = null } = {}) {
  const user = await loadCurrentUser(req);
  const profile = await buildProfileView(user);
  return res.status(status).render('profil/index', {
    pageTitle: 'Profilim',
    profile,
    errors,
    formData: formData || { firstName: user.firstName, lastName: user.lastName },
    pageScripts: ['/static/js/profile.js'],
  });
}

/** GET /profil */
async function getProfile(req, res) {
  return renderProfile(req, res);
}

/** POST /profil/bilgiler — ad ve soyad. Body'den yalnızca bu iki alan alınır. */
async function updateInfo(req, res) {
  const formData = {
    firstName: typeof req.body.firstName === 'string' ? req.body.firstName.replace(/\s+/g, ' ').trim() : '',
    lastName: typeof req.body.lastName === 'string' ? req.body.lastName.replace(/\s+/g, ' ').trim() : '',
  };

  const errors = collectFieldErrors(req);
  if (errors) {
    return renderProfile(req, res, { status: 422, errors, formData });
  }

  const user = await loadCurrentUser(req);
  user.firstName = formData.firstName;
  user.lastName = formData.lastName;
  await user.save();

  // Üst çubuk ve listeler session'daki adı kullanır
  req.session.name = `${user.firstName} ${user.lastName}`.trim();

  setFlash(req, 'success', 'Bilgilerin güncellendi.');
  return res.redirect('/profil');
}

/**
 * POST /profil/sifre — mevcut şifre bcrypt.compare ile doğrulanır; başarılıysa yeni hash yazılır
 * ve oturum kimliği yenilenir (session.regenerate), kullanıcı girişli kalır.
 */
async function changePassword(req, res) {
  const errors = collectFieldErrors(req);
  if (errors) {
    return renderProfile(req, res, { status: 422, errors });
  }

  const user = await User.scope('withPassword').findByPk(req.session.userId);
  if (!user) {
    throw new AppError('Kullanıcı bulunamadı.', 404);
  }

  const isCurrentValid = await bcrypt.compare(req.body.currentPassword, user.passwordHash);
  if (!isCurrentValid) {
    return renderProfile(req, res, {
      status: 422,
      errors: { currentPassword: 'Mevcut şifre hatalı.' },
    });
  }

  if (req.body.newPassword === req.body.currentPassword) {
    return renderProfile(req, res, {
      status: 422,
      errors: { newPassword: 'Yeni şifre mevcut şifreyle aynı olamaz.' },
    });
  }

  user.passwordHash = await bcrypt.hash(req.body.newPassword, SALT_ROUNDS);
  await user.save();

  // Yeni oturum kimliği: eski kimlikle ele geçirilmiş bir oturum geçersiz olur.
  // "Beni hatırla" süresi korunur (originalMaxAge: 7 gün ya da null = tarayıcı kapanana kadar).
  const keepMaxAge = req.session.cookie.originalMaxAge;
  const sessionData = {
    userId: user.id,
    role: user.role,
    name: `${user.firstName} ${user.lastName}`.trim(),
    avatar: user.avatar || null,
  };

  await new Promise((resolve, reject) => {
    req.session.regenerate((regenErr) => {
      if (regenErr) {
        return reject(regenErr);
      }
      Object.assign(req.session, sessionData);
      if (keepMaxAge) {
        req.session.cookie.maxAge = keepMaxAge;
      } else {
        req.session.cookie.expires = false;
      }
      setFlash(req, 'success', 'Şifren başarıyla değiştirildi.');
      return req.session.save((saveErr) => (saveErr ? reject(saveErr) : resolve()));
    });
  });

  return res.redirect('/profil');
}

/**
 * POST /profil/fotograf — zincir: isAuth -> uploadLimiter -> multer(bellek) -> magic bytes -> CSRF -> bu fonksiyon.
 * Yeni dosya diske yazılır, veritabanı güncellenir, sonra eski dosya silinir.
 */
async function uploadAvatar(req, res) {
  if (req.uploadError) {
    return renderProfile(req, res, { status: 422, errors: { avatar: req.uploadError } });
  }
  if (!req.file) {
    return renderProfile(req, res, { status: 422, errors: { avatar: 'Lütfen bir fotoğraf seç.' } });
  }

  const user = await loadCurrentUser(req);
  const oldAvatar = user.avatar;

  const newFileName = await saveUploadedFile('avatar', req.file);
  try {
    user.avatar = newFileName;
    await user.save();
  } catch (err) {
    await deleteStoredFile('avatar', newFileName); // yetim dosya kalmasın
    throw err;
  }

  if (oldAvatar) {
    await deleteStoredFile('avatar', oldAvatar);
  }
  req.session.avatar = newFileName;

  setFlash(req, 'success', 'Profil fotoğrafın güncellendi.');
  return res.redirect('/profil');
}

/** POST /profil/fotograf/sil */
async function removeAvatar(req, res) {
  const user = await loadCurrentUser(req);
  const oldAvatar = user.avatar;

  user.avatar = null;
  await user.save();
  if (oldAvatar) {
    await deleteStoredFile('avatar', oldAvatar);
  }
  req.session.avatar = null;

  setFlash(req, 'success', 'Profil fotoğrafın kaldırıldı.');
  return res.redirect('/profil');
}

module.exports = {
  getProfile,
  updateInfo,
  changePassword,
  uploadAvatar,
  removeAvatar,
};
