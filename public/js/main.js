'use strict';

// Satır içi <script> ve onclick= kullanılmadığı için (Helmet CSP),
// ortak arayüz bileşenleri (Bootstrap toast ve mobil yan menü çekmecesi) buradan yönetilir.
document.addEventListener('DOMContentLoaded', () => {
  // 1) Bootstrap Toast bildirimlerini otomatik göster
  if (window.bootstrap && window.bootstrap.Toast) {
    const toastElements = document.querySelectorAll('.toast');
    toastElements.forEach((toastEl) => {
      const toast = new window.bootstrap.Toast(toastEl, {
        autohide: true,
        delay: 4500,
      });
      toast.show();
    });
  }

  // 2) Dar ekranda açılır-kapanır yan menü (sidebar drawer)
  const sidebar = document.getElementById('sbSidebar');
  const backdrop = document.getElementById('sbSidebarBackdrop');
  const toggleBtn = document.getElementById('sbSidebarToggleBtn');
  const closeBtn = document.getElementById('sbSidebarCloseBtn');

  if (!sidebar || !toggleBtn) {
    return;
  }

  function setSidebarOpen(isOpen) {
    sidebar.classList.toggle('sb-sidebar--open', isOpen);
    if (backdrop) {
      backdrop.classList.toggle('sb-sidebar-backdrop--open', isOpen);
    }
    toggleBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
  }

  toggleBtn.addEventListener('click', () => {
    const currentlyOpen = sidebar.classList.contains('sb-sidebar--open');
    setSidebarOpen(!currentlyOpen);
  });

  if (closeBtn) {
    closeBtn.addEventListener('click', () => setSidebarOpen(false));
  }

  if (backdrop) {
    backdrop.addEventListener('click', () => setSidebarOpen(false));
  }

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && sidebar.classList.contains('sb-sidebar--open')) {
      setSidebarOpen(false);
      toggleBtn.focus();
    }
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth >= 992 && sidebar.classList.contains('sb-sidebar--open')) {
      setSidebarOpen(false);
    }
  });
});
