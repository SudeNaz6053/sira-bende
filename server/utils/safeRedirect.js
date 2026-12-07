'use strict';

/**
 * Açık yönlendirme (Open Redirect) saldırılarını engeller (SECURITY.md §3, V40).
 * Yalnızca uygulama içi güvenli adreslere izin verir:
 * - "/" ile başlamalı
 * - "//" ile başlamamalı (protokol-bağıl dış adres: //google.com)
 * - "/\" ile başlamamalı (tarayıcıların "//" olarak yorumlayabildiği ters eğik çizgi)
 * - ":" içermemeli (şema enjeksiyonu: https:, javascript: vb.)
 * - Kontrol karakteri içermemeli
 *
 * Koşullardan biri bile sağlanmazsa güvenli varsayılan olarak "/" döner.
 *
 * @param {unknown} rawUrl
 * @returns {string}
 */
function getSafeRedirectUrl(rawUrl) {
  if (typeof rawUrl !== 'string') {
    return '/';
  }

  const candidate = rawUrl.trim();
  if (!candidate) {
    return '/';
  }

  // Satır sonu / kontrol karakterleriyle HTTP başlığı bozulmasını engelle
  if (/[\u0000-\u001F\u007F]/.test(candidate)) {
    return '/';
  }

  if (
    candidate.startsWith('/') &&
    !candidate.startsWith('//') &&
    !candidate.startsWith('/\\') &&
    !candidate.includes(':')
  ) {
    return candidate;
  }

  return '/';
}

module.exports = {
  getSafeRedirectUrl,
};
