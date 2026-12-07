'use strict';

/**
 * Ana sayfa görünümünü döner.
 * Duyuru, galeri ve SSS verileri Gün 3 ve Gün 4'te buraya eklenecektir.
 */
async function getHomePage(req, res) {
  return res.render('index', {
    pageTitle: 'Ana Sayfa',
  });
}

module.exports = {
  getHomePage,
};
