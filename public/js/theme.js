'use strict';

// Açık/koyu tema yönetimi (UI_GUIDELINES.md, V52).
// Varsayılan tema KOYU ('dark') olarak başlar; açık tema [data-theme="light"] ile uygulanır.
// Satır içi <script> ve onclick= kullanılmaz (Helmet CSP uyumu).
// LocalStorage ('sb_theme') erişimi gizli sekme veya tarayıcı kısıtlarına karşı try/catch içindedir.
// Geri/İleri önbelleği (bfcache -> pageshow) ve sekmeler arası değişim (storage) olaylarında da senkronize edilir.
(function initTheme() {
  const STORAGE_KEY = 'sb_theme';

  function getSavedTheme() {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === 'dark' || saved === 'light') {
        return saved;
      }
    } catch (_err) {
      // LocalStorage kapalıysa varsayılan koyu temayla devam et
    }
    return 'dark';
  }

  function saveTheme(theme) {
    try {
      window.localStorage.setItem(STORAGE_KEY, theme);
    } catch (_err) {
      // Yazma engelliyse sessizce geç
    }
  }

  function getActiveTheme() {
    const attr =
      document.documentElement.getAttribute('data-theme') ||
      document.documentElement.getAttribute('data-bs-theme');
    return attr === 'light' ? 'light' : 'dark';
  }

  function updateToggleButton(theme) {
    const icon = document.getElementById('themeToggleIcon');
    const button = document.getElementById('themeToggleBtn');
    if (!icon || !button) {
      return;
    }

    const isDark = theme === 'dark';
    const actionLabel = isDark ? 'Açık temaya geç' : 'Koyu temaya geç';
    icon.className = isDark ? 'bi bi-sun' : 'bi bi-moon-stars';
    button.setAttribute('aria-pressed', isDark ? 'true' : 'false');
    button.setAttribute('aria-label', actionLabel);
    button.setAttribute('title', actionLabel);
  }

  function applyTheme(theme) {
    const normalized = theme === 'light' ? 'light' : 'dark';
    // Hem özel tasarım değişkenleri (data-theme) hem Bootstrap bileşenleri (data-bs-theme) eşzamanlı güncellenir
    document.documentElement.setAttribute('data-theme', normalized);
    document.documentElement.setAttribute('data-bs-theme', normalized);
    updateToggleButton(normalized);
  }

  function syncThemeFromStorage() {
    applyTheme(getSavedTheme());
  }

  // 1) İlk yüklemede sayfa çizilmeden hemen önce kayıtlı temayı uygula
  syncThemeFromStorage();

  // 2) Tarayıcı Geri/İleri tuşuyla bfcache'ten (event.persisted) döndüğünde güncel temayı yeniden uygula
  window.addEventListener('pageshow', () => {
    syncThemeFromStorage();
  });

  // 3) Başka bir açık sekmede tema değiştirilirse bu sekmeyi de anında güncelle
  window.addEventListener('storage', (event) => {
    if (!event.key || event.key === STORAGE_KEY) {
      syncThemeFromStorage();
    }
  });

  // 4) DOM hazır olduğunda tema butonunu bağla ve ikon/aria-label durumunu doğrula
  document.addEventListener('DOMContentLoaded', () => {
    syncThemeFromStorage();

    const toggleBtn = document.getElementById('themeToggleBtn');
    if (!toggleBtn) {
      return;
    }

    toggleBtn.addEventListener('click', () => {
      const nextTheme = getActiveTheme() === 'dark' ? 'light' : 'dark';
      saveTheme(nextTheme);
      applyTheme(nextTheme);
    });
  });
})();
