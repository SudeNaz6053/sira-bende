'use strict';

const { Workspace, WorkspaceMember } = require('../models');
const AppError = require('../utils/AppError');

const NOT_FOUND_MESSAGE = 'Sayfa bulunamadı.';
const FORBIDDEN_ROLE_MESSAGE = 'Bu işlem için çalışma alanındaki yetkiniz yeterli değil.';

/**
 * Adresteki :slug parametresiyle çalışma alanını bulur ve oturum açmış kullanıcının
 * o çalışma alanına üye olup olmadığını doğrular (SECURITY.md §5.1, G8).
 *
 * - Alan yoksa VEYA kullanıcı o alanın üyesi değilse aynı 404 yanıtı döner (varlık sızdırmaz).
 * - Üyeyse req.workspace ve req.membership (role bilgisiyle) nesnelerini ekler.
 */
async function workspaceAccess(req, res, next) {
  if (!req.session || !req.session.userId) {
    return next(new AppError('Bu işlemi yapmak için giriş yapmanız gerekiyor.', 401));
  }

  const rawSlug = req.params && typeof req.params.slug === 'string' ? req.params.slug.trim() : '';
  if (!rawSlug || rawSlug.length > 120) {
    return next(new AppError(NOT_FOUND_MESSAGE, 404));
  }

  const workspace = await Workspace.findOne({
    where: { slug: rawSlug },
  });

  if (!workspace) {
    return next(new AppError(NOT_FOUND_MESSAGE, 404));
  }

  const membership = await WorkspaceMember.findOne({
    where: {
      workspaceId: workspace.id,
      userId: req.session.userId,
    },
  });

  if (!membership) {
    // Güvenlik kuralı G8: Üye olmayana 403 değil 404 dönülür ki özel çalışma alanlarının varlığı anlaşılmasın.
    return next(new AppError(NOT_FOUND_MESSAGE, 404));
  }

  req.workspace = workspace;
  req.membership = membership;
  return next();
}

/**
 * workspaceAccess sonrasında çalışır; üyenin rolü izin verilen roller arasında değilse 403 döner.
 * Örnek kullanım: requireWorkspaceRole('kurucu') veya requireWorkspaceRole('kurucu', 'yonetici')
 *
 * @param  {...('kurucu' | 'yonetici' | 'uye')} allowedRoles
 */
function requireWorkspaceRole(...allowedRoles) {
  const allowedSet = new Set(allowedRoles.flat());

  return function checkWorkspaceRole(req, res, next) {
    if (!req.membership || !allowedSet.has(req.membership.role)) {
      return next(new AppError(FORBIDDEN_ROLE_MESSAGE, 403));
    }
    return next();
  };
}

module.exports = {
  workspaceAccess,
  requireWorkspaceRole,
};
