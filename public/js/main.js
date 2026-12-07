'use strict';

// Satır içi <script> kullanılmadığı için (Helmet CSP),
// sayfadaki Bootstrap bileşenleri (toast vb.) bu harici dosyadan başlatılır.
document.addEventListener('DOMContentLoaded', () => {
  if (!window.bootstrap || !window.bootstrap.Toast) {
    return;
  }

  const toastElements = document.querySelectorAll('.toast');
  toastElements.forEach((toastEl) => {
    const toast = new window.bootstrap.Toast(toastEl, {
      autohide: true,
      delay: 4500,
    });
    toast.show();
  });
});
