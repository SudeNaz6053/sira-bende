'use strict';

/**
 * POST -> Redirect -> GET akışında bir sonraki sayfada Bootstrap toast olarak
 * gösterilecek tek kullanımlık mesajı session'a yazar (ARCHITECTURE.md §8, UI_GUIDELINES.md).
 *
 * @param {import('express').Request} req
 * @param {'success' | 'error'} type
 * @param {string} message
 */
function setFlash(req, type, message) {
  if (!req.session) {
    return;
  }
  req.session.flash = {
    type: type === 'error' ? 'error' : 'success',
    message: String(message || ''),
  };
}

module.exports = {
  setFlash,
};
