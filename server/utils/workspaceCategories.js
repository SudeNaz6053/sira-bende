'use strict';

/**
 * Çalışma alanı kategorileri (UI_GUIDELINES.md, V52, V54) ve üyelik rolü etiketleri.
 */
const WORKSPACE_CATEGORIES = Object.freeze([
  {
    key: 'ev',
    label: 'Ev & Yaşam',
    shortLabel: 'Ev',
    icon: 'bi-house',
    cssClass: 'sb-cat-ev',
    chipClass: 'sb-chip--coral',
    hint: 'Ev arkadaşları, temizlik ve mutfak işleri',
  },
  {
    key: 'proje',
    label: 'Proje & Ekip',
    shortLabel: 'Proje',
    icon: 'bi-briefcase',
    cssClass: 'sb-cat-proje',
    chipClass: 'sb-chip--blue',
    hint: 'Üniversite projesi veya çalışma grubu',
  },
  {
    key: 'ders',
    label: 'Ders & Çalışma',
    shortLabel: 'Ders',
    icon: 'bi-book',
    cssClass: 'sb-cat-ders',
    chipClass: 'sb-chip--purple',
    hint: 'Ders notları, ödev ve sınav hazırlığı',
  },
  {
    key: 'seyahat',
    label: 'Seyahat & Etkinlik',
    shortLabel: 'Seyahat',
    icon: 'bi-airplane',
    cssClass: 'sb-cat-seyahat',
    chipClass: 'sb-chip--turquoise',
    hint: 'Gezi planı, kamp ve kulüp organizasyonu',
  },
  {
    key: 'spor',
    label: 'Spor & Kulüp',
    shortLabel: 'Spor',
    icon: 'bi-bicycle',
    cssClass: 'sb-cat-spor',
    chipClass: 'sb-chip--green',
    hint: 'Antrenman, turnuva ve ekipman paylaşımı',
  },
  {
    key: 'diger',
    label: 'Diğer',
    shortLabel: 'Diğer',
    icon: 'bi-puzzle',
    cssClass: 'sb-cat-diger',
    chipClass: 'sb-chip--purple',
    hint: 'Her türlü ortak görev ve sorumluluk alanı',
  },
]);

const WORKSPACE_CATEGORY_KEYS = Object.freeze(
  WORKSPACE_CATEGORIES.map((cat) => cat.key)
);

const CATEGORY_MAP = new Map(
  WORKSPACE_CATEGORIES.map((cat) => [cat.key, cat])
);

const WORKSPACE_ROLE_META = Object.freeze({
  kurucu: {
    key: 'kurucu',
    label: 'Kurucu',
    chipClass: 'sb-chip--purple',
    icon: 'bi-stars',
  },
  yonetici: {
    key: 'yonetici',
    label: 'Yönetici',
    chipClass: 'sb-chip--turquoise',
    icon: 'bi-shield-check',
  },
  uye: {
    key: 'uye',
    label: 'Üye',
    chipClass: '',
    icon: 'bi-person',
  },
});

function getCategoryMeta(categoryKey) {
  return CATEGORY_MAP.get(categoryKey) || CATEGORY_MAP.get('diger');
}

function getWorkspaceRoleMeta(roleKey) {
  return WORKSPACE_ROLE_META[roleKey] || WORKSPACE_ROLE_META.uye;
}

module.exports = {
  WORKSPACE_CATEGORIES,
  WORKSPACE_CATEGORY_KEYS,
  WORKSPACE_ROLE_META,
  getCategoryMeta,
  getWorkspaceRoleMeta,
};
