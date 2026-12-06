'use strict';

// models/index.js tüm 11 modeli ve ilişkilerini (association) belleğe yükler.
const { sequelize, testConnection } = require('../models');

async function syncDatabase() {
  try {
    await testConnection();
    await sequelize.sync({ alter: true });

    const tables = await sequelize.getQueryInterface().showAllTables();
    console.log(`Şema eşitleme tamamlandı. Toplam ${tables.length} tablo hazır: ${tables.join(', ')}`);
  } catch (err) {
    // Güvenlik (SECURITY.md §13, §14): ham hata nesnesi veya ayarlar basılmaz, yalnızca mesaj yazılır.
    console.error('[HATA] Şema eşitleme başarısız:', err instanceof Error ? err.message : 'Bilinmeyen hata');
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
}

syncDatabase();
