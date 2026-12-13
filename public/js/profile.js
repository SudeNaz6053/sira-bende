'use strict';

// Profil sayfası — Ayarlar bölümündeki tema seçimi.
// Mevcut tema butonuyla (#themeToggleBtn, theme.js) AYNI mantığı kullanır: istenen tema aktif temadan
// farklıysa üst çubuktaki butona tıklar; böylece 'sb_theme' localStorage anahtarı tek yerde yazılır.
(function initProfileSettings() {
  const choiceButtons = Array.from(document.querySelectorAll('[data-theme-choice]'));
  const toggleBtn = document.getElementById('themeToggleBtn');
  if (choiceButtons.length === 0 || !toggleBtn) {
    return;
  }

  function activeTheme() {
    return document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
  }

  function refresh() {
    const current = activeTheme();
    choiceButtons.forEach((btn) => {
      btn.setAttribute('aria-pressed', btn.dataset.themeChoice === current ? 'true' : 'false');
      btn.classList.toggle('sb-btn-ghost--active', btn.dataset.themeChoice === current);
    });
  }

  choiceButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.dataset.themeChoice !== activeTheme()) {
        toggleBtn.click();
      }
      refresh();
    });
  });

  // Üst çubuktaki buton kullanılırsa seçim durumu da güncellensin
  toggleBtn.addEventListener('click', () => window.setTimeout(refresh, 0));
  window.addEventListener('pageshow', refresh);
  refresh();
})();
