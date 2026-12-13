'use strict';

// Galeri tam ekran görüntüleyicisi (UI_GUIDELINES.md — Galeri).
// - Küçük resme tıklayınca büyük görsel + başlık + açıklama açılır.
// - Önceki/Sonraki butonları, klavyede ← → ve Esc; dışarı (koyu alana) tıklayınca kapanır.
// - Açıkken odak görüntüleyicide kalır (Tab döngüsü); kapanınca odak tıklanan küçük resme döner.
// - Metinler textContent ile yazılır (XSS yok); satır içi script/style kullanılmaz (CSP).
(function initGalleryViewer() {
  const lightbox = document.getElementById('sbLightbox');
  const items = Array.from(document.querySelectorAll('[data-gallery-item]'));
  if (!lightbox || items.length === 0) {
    return;
  }

  const imgEl = document.getElementById('sbLightboxImg');
  const titleEl = document.getElementById('sbLightboxTitle');
  const descEl = document.getElementById('sbLightboxDesc');
  const countEl = document.getElementById('sbLightboxCount');
  const closeBtn = lightbox.querySelector('[data-lightbox-close]');
  const prevBtn = lightbox.querySelector('[data-lightbox-prev]');
  const nextBtn = lightbox.querySelector('[data-lightbox-next]');

  let currentIndex = 0;
  let lastTrigger = null;

  // Tek görsel varsa oklar gereksizdir
  if (items.length < 2) {
    prevBtn.hidden = true;
    nextBtn.hidden = true;
  }

  function show(index) {
    const count = items.length;
    currentIndex = (index + count) % count; // sondan başa / baştan sona geçiş
    const item = items[currentIndex];
    const title = item.dataset.title || 'Galeri görseli';

    imgEl.src = item.dataset.full || '';
    imgEl.alt = title; // alt metin başlıktan
    titleEl.textContent = title;
    descEl.textContent = item.dataset.description || '';
    descEl.hidden = !item.dataset.description;
    countEl.textContent = `${currentIndex + 1} / ${count}`;
  }

  function getFocusable() {
    return Array.from(lightbox.querySelectorAll('button')).filter((btn) => !btn.hidden);
  }

  function open(index, trigger) {
    lastTrigger = trigger || null;
    show(index);
    lightbox.hidden = false;
    document.body.classList.add('sb-lightbox-open');
    closeBtn.focus();
  }

  function close() {
    lightbox.hidden = true;
    document.body.classList.remove('sb-lightbox-open');
    imgEl.removeAttribute('src');
    if (lastTrigger) {
      lastTrigger.focus(); // odak tıklanan görsele döner
    }
  }

  items.forEach((item, index) => {
    item.addEventListener('click', () => open(index, item));
  });

  closeBtn.addEventListener('click', close);
  prevBtn.addEventListener('click', () => show(currentIndex - 1));
  nextBtn.addEventListener('click', () => show(currentIndex + 1));

  // Dışarı tıklama: yalnızca koyu zemin veya figür boşluğu (görsel, yazı ve butonlar hariç)
  lightbox.addEventListener('click', (event) => {
    if (event.target === lightbox || event.target.classList.contains('sb-lightbox__figure')) {
      close();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (lightbox.hidden) {
      return;
    }

    if (event.key === 'Escape') {
      event.preventDefault();
      close();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      show(currentIndex - 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      show(currentIndex + 1);
    } else if (event.key === 'Tab') {
      // Odak tuzağı: Tab/Shift+Tab görüntüleyicinin dışına çıkmaz
      const focusable = getFocusable();
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      } else if (!lightbox.contains(document.activeElement)) {
        event.preventDefault();
        first.focus();
      }
    }
  });
})();
