'use strict';

// Genel istemci tarafı form doğrulama ve sunucu hatası temizleme betiği (UI_GUIDELINES.md).
// Ortak footer.ejs üzerinden her sayfada yüklenir; mevcut ve ileride eklenecek bütün formlarda çalışır.
// Tarayıcının varsayılan balonları yerine (novalidate) input.validity üzerinden Türkçe ve erişilebilir
// (aria-invalid, aria-describedby) hata mesajları üretir. Asıl doğrulama her zaman sunucudadır.
// Satır içi <script>, onclick= veya style="" kullanılmaz (Helmet CSP uyumu).
(function initGlobalForms() {
  let autoIdCounter = 0;

  function isValidatableField(el) {
    if (
      !(
        el instanceof HTMLInputElement ||
        el instanceof HTMLTextAreaElement ||
        el instanceof HTMLSelectElement
      )
    ) {
      return false;
    }

    if (el.disabled || el.readOnly) {
      return false;
    }

    const ignoredTypes = ['hidden', 'submit', 'reset', 'button', 'image'];
    if (el instanceof HTMLInputElement && ignoredTypes.includes(el.type)) {
      return false;
    }

    return true;
  }

  function ensureFieldId(field) {
    if (!field.id) {
      autoIdCounter += 1;
      field.id = `sb-auto-field-${autoIdCounter}`;
    }
    return field.id;
  }

  function getFieldWrapper(field) {
    return (
      field.closest('.sb-field, [class*="col-"], .mb-2, .mb-3, .mb-4') ||
      field.parentElement
    );
  }

  function addDescribedByToken(field, tokenId) {
    if (!tokenId) return;
    const current = (field.getAttribute('aria-describedby') || '')
      .split(/\s+/)
      .filter(Boolean);
    if (!current.includes(tokenId)) {
      current.push(tokenId);
      field.setAttribute('aria-describedby', current.join(' '));
    }
  }

  function removeDescribedByToken(field, tokenId) {
    if (!tokenId) return;
    const current = (field.getAttribute('aria-describedby') || '')
      .split(/\s+/)
      .filter((id) => id && id !== tokenId);
    if (current.length > 0) {
      field.setAttribute('aria-describedby', current.join(' '));
    } else {
      field.removeAttribute('aria-describedby');
    }
  }

  function isPasswordConfirmField(field) {
    if (!(field instanceof HTMLInputElement) || field.type !== 'password') {
      return false;
    }
    const confirmNames = ['passwordConfirm', 'newPasswordConfirm', 'confirmPassword'];
    return (
      confirmNames.includes(field.name) ||
      field.hasAttribute('data-password-confirm') ||
      Boolean(field.dataset.matchTarget)
    );
  }

  function findPrimaryPasswordField(confirmField) {
    const form = confirmField.form;
    if (!form) return null;

    if (confirmField.dataset.matchTarget) {
      return form.querySelector(confirmField.dataset.matchTarget);
    }

    return form.querySelector('input[name="newPassword"], input[name="password"]');
  }

  function getFieldErrorMessage(field) {
    const validity = field.validity;
    const isPassword = field instanceof HTMLInputElement && field.type === 'password';
    const rawValue = typeof field.value === 'string' ? field.value : '';
    const trimmedValue = isPassword ? rawValue : rawValue.trim();

    // 1) Zorunlu alan kontrolü (metin alanlarında yalnızca boşluk girilmişse de yakala)
    if (validity.valueMissing || (field.required && rawValue.length > 0 && trimmedValue.length === 0)) {
      return 'Bu alan zorunludur.';
    }

    // Boş ve zorunlu olmayan alanda diğer kuralları çalıştırma
    if (rawValue.length === 0) {
      return '';
    }

    // 2) Tür (type="email", type="url" vb.) kontrolü
    if (validity.typeMismatch) {
      if (field instanceof HTMLInputElement && field.type === 'email') {
        return 'Geçerli bir e-posta adresi girin.';
      }
      if (field instanceof HTMLInputElement && field.type === 'url') {
        return 'Geçerli bir bağlantı adresi girin.';
      }
      return 'Lütfen geçerli bir değer girin.';
    }

    // 3) En az / en fazla karakter uzunluğu (minlength / maxlength)
    const minLen = field.getAttribute('minlength') ? Number(field.getAttribute('minlength')) : -1;
    const maxLen = field.getAttribute('maxlength') ? Number(field.getAttribute('maxlength')) : -1;

    if (validity.tooShort || (minLen > 0 && trimmedValue.length < minLen)) {
      return `En az ${minLen} karakter olmalıdır.`;
    }

    if (validity.tooLong || (maxLen > 0 && rawValue.length > maxLen)) {
      return `En fazla ${maxLen} karakter olabilir.`;
    }

    // 4) Sayı/aralık ve biçim (pattern) kontrolleri
    if (validity.badInput) {
      return 'Lütfen geçerli bir değer girin.';
    }

    if (validity.rangeUnderflow) {
      return `Değer en az ${field.getAttribute('min')} olmalıdır.`;
    }

    if (validity.rangeOverflow) {
      return `Değer en fazla ${field.getAttribute('max')} olmalıdır.`;
    }

    if (validity.stepMismatch) {
      return 'Lütfen geçerli bir adım değeri girin.';
    }

    if (validity.patternMismatch) {
      return field.dataset.patternMessage || 'Lütfen istenen biçimde girin.';
    }

    // 5) Şifre tekrarı eşleşme kontrolü
    if (isPasswordConfirmField(field)) {
      const primaryPassword = findPrimaryPasswordField(field);
      if (primaryPassword && field.value !== primaryPassword.value) {
        return 'Şifreler eşleşmiyor.';
      }
    }

    return '';
  }

  function showFieldError(field, message) {
    const fieldId = ensureFieldId(field);
    const errorId = `${fieldId}-error`;
    const wrapper = getFieldWrapper(field);

    field.classList.add('is-invalid');
    field.setAttribute('aria-invalid', 'true');
    addDescribedByToken(field, errorId);

    if (!wrapper) return;

    // Varsa eski fazla hata düğümlerini tekilleştir
    const existingErrors = wrapper.querySelectorAll('.sb-field-error, .invalid-feedback');
    let errorEl = existingErrors[0];

    for (let i = 1; i < existingErrors.length; i += 1) {
      removeDescribedByToken(field, existingErrors[i].id);
      existingErrors[i].remove();
    }

    if (!errorEl) {
      errorEl = document.createElement('div');
      errorEl.className = 'sb-field-error';
      wrapper.appendChild(errorEl);
    }

    errorEl.id = errorId;
    errorEl.textContent = message;
  }

  function clearFieldError(field) {
    const fieldId = field.id;
    const errorId = fieldId ? `${fieldId}-error` : '';
    const wrapper = getFieldWrapper(field);

    field.classList.remove('is-invalid');
    field.removeAttribute('aria-invalid');
    if (errorId) {
      removeDescribedByToken(field, errorId);
    }

    if (wrapper) {
      const existingErrors = wrapper.querySelectorAll('.sb-field-error, .invalid-feedback');
      existingErrors.forEach((errEl) => {
        if (errEl.id) {
          removeDescribedByToken(field, errEl.id);
        }
        errEl.remove();
      });
    }
  }

  function clearFormGeneralAlert(field) {
    const form = field.form || field.closest('form');
    if (!form) return;

    const cardOrForm = form.closest('.sb-card, section') || form;
    const generalAlerts = cardOrForm.querySelectorAll('.sb-alert-error, [data-form-alert]');
    generalAlerts.forEach((alertEl) => alertEl.remove());
  }

  function validateField(field) {
    const message = getFieldErrorMessage(field);
    if (message) {
      field.dataset.sbClientInvalid = 'true';
      delete field.dataset.sbServerError;
      showFieldError(field, message);
      return false;
    }

    delete field.dataset.sbClientInvalid;
    delete field.dataset.sbServerError;
    clearFieldError(field);
    return true;
  }

  // Sayfa açılışında: tüm formlara novalidate uygula ve sunucudan hatalı dönen alanların ARIA bağlarını kur
  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('form').forEach((form) => {
      form.noValidate = true;
    });

    document.querySelectorAll('.is-invalid').forEach((field) => {
      if (!isValidatableField(field)) return;
      const fieldId = ensureFieldId(field);
      const errorId = `${fieldId}-error`;
      const wrapper = getFieldWrapper(field);
      const serverErrEl = wrapper && wrapper.querySelector('.sb-field-error, .invalid-feedback');

      field.dataset.sbServerError = 'true';
      field.setAttribute('aria-invalid', 'true');

      if (serverErrEl) {
        serverErrEl.id = serverErrEl.id || errorId;
        addDescribedByToken(field, serverErrEl.id);
      }
    });
  });

  // Kutudan çıkınca (blur -> focusout kabarcıklanır) alanı kontrol et
  document.addEventListener('focusout', (event) => {
    const target = event.target;
    if (!isValidatableField(target) || !target.form) {
      return;
    }

    // Sunucudan gelen özel bir hata (örn. "Bu e-posta ile kayıtlı bir hesap var.") henüz kullanıcı
    // tarafından değiştirilmediyse blur anında üzerine basma; olduğu gibi kalsın.
    if (target.dataset.sbServerError === 'true') {
      return;
    }

    validateField(target);
  });

  // Kullanıcı yazarken / seçim değiştirirken:
  // - Üstteki genel sunucu hata kutusunu ("E-posta veya şifre hatalı." vb.) hemen gizle
  // - Sunucu alan hatası varsa hemen temizle
  // - Daha önce istemci hatası gösterildiyse anlık kontrol et, düzelince mesajı kaldır
  function handleLiveInput(event) {
    const target = event.target;
    if (!isValidatableField(target)) {
      return;
    }

    clearFormGeneralAlert(target);

    if (target.dataset.sbServerError === 'true') {
      delete target.dataset.sbServerError;
      clearFieldError(target);
    }

    if (target.dataset.sbClientInvalid === 'true') {
      validateField(target);
    }

    // Ana şifre alanı değiştiğinde, şifre tekrarı alanında hata gösteriliyorsa onu da anlık güncelle
    if (
      target instanceof HTMLInputElement &&
      (target.name === 'password' || target.name === 'newPassword') &&
      target.form
    ) {
      const confirmInput = target.form.querySelector(
        'input[name="passwordConfirm"], input[name="newPasswordConfirm"], input[name="confirmPassword"], [data-password-confirm]'
      );
      if (confirmInput && confirmInput.dataset.sbClientInvalid === 'true') {
        validateField(confirmInput);
      }
    }
  }

  document.addEventListener('input', handleLiveInput);
  document.addEventListener('change', handleLiveInput);

  // Form gönderilirken (submit) tüm alanları kontrol et; hata varsa durdur ve ilk hatalı kutuya odaklan
  document.addEventListener('submit', (event) => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement)) {
      return;
    }

    form.noValidate = true;

    let firstInvalidField = null;
    const elements = Array.from(form.elements);

    for (const el of elements) {
      if (!isValidatableField(el)) {
        continue;
      }

      const isValid = validateField(el);
      if (!isValid && !firstInvalidField) {
        firstInvalidField = el;
      }
    }

    if (firstInvalidField) {
      event.preventDefault();
      event.stopPropagation();
      firstInvalidField.focus();
    }
  });
})();
