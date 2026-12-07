'use strict';

// Genel form hata temizleyici (UI_GUIDELINES.md).
// Her sayfada ortak footer üzerinden yüklenir; mevcut ve ileride eklenecek bütün formlarda
// sayfaya özel ek kod gerektirmeden çalışır. Satır içi script veya onclick kullanılmaz (CSP uyumu).
(function initGlobalFormErrorClear() {
  function handleFieldInteraction(event) {
    const target = event.target;
    if (
      !target ||
      !(
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement
      )
    ) {
      return;
    }

    if (target.type === 'hidden') {
      return;
    }

    // 1) İlgili girdinin kırmızı çerçevesini (is-invalid) kaldır
    target.classList.remove('is-invalid');
    target.removeAttribute('aria-invalid');

    // 2) Girdinin kendi alan kapsayıcısındaki eski hata mesajını kaldır
    const fieldWrapper =
      target.closest('.sb-field, [class*="col-"], .mb-2, .mb-3, .mb-4') ||
      target.parentElement;

    if (fieldWrapper) {
      const fieldErrors = fieldWrapper.querySelectorAll(
        '.sb-field-error, .invalid-feedback'
      );
      fieldErrors.forEach((errEl) => errEl.remove());
    }

    // 3) Formun (veya formu saran kartın) üstündeki genel sunucu hata kutusunu gizle/kaldır
    const form = target.closest('form');
    if (form) {
      const cardOrForm = form.closest('.sb-card, section') || form;
      const generalAlerts = cardOrForm.querySelectorAll(
        '.sb-alert-error, [data-form-alert]'
      );
      generalAlerts.forEach((alertEl) => alertEl.remove());
    }
  }

  document.addEventListener('input', handleFieldInteraction);
  document.addEventListener('change', handleFieldInteraction);
})();
