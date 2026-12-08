'use strict';

/**
 * Çalışma alanı kategorileri, 3 boyutlu kategori renk çiftleri (UI_GUIDELINES.md, V52, V54)
 * ve üyelik rolü etiketleri.
 */
const ACCENT_SHADES = Object.freeze({
  coral: Object.freeze({
    top: '#ffa38a',
    main: '#ff7a59',
    bottom: '#e05634',
  }),
  turquoise: Object.freeze({
    top: '#67ebe0',
    main: '#2ec4b6',
    bottom: '#1b9e92',
  }),
  purple: Object.freeze({
    top: '#b7acff',
    main: '#8b7cf6',
    bottom: '#6756de',
  }),
  yellow: Object.freeze({
    top: '#ffd98a',
    main: '#ffb547',
    bottom: '#e3901b',
  }),
  blue: Object.freeze({
    top: '#8eb6ff',
    main: '#5b8def',
    bottom: '#3b6cd4',
  }),
  green: Object.freeze({
    top: '#80e8b6',
    main: '#4cc38a',
    bottom: '#2f9e68',
  }),
});

const WORKSPACE_CATEGORIES = Object.freeze([
  {
    key: 'ev',
    label: 'Ev & Yaşam',
    shortLabel: 'Ev',
    icon: 'bi-house',
    cssClass: 'sb-cat-ev',
    chipClass: 'sb-chip--coral',
    hint: 'Ev arkadaşları, temizlik ve mutfak işleri',
    pair: [ACCENT_SHADES.coral, ACCENT_SHADES.turquoise],
  },
  {
    key: 'proje',
    label: 'Proje & Ekip',
    shortLabel: 'Proje',
    icon: 'bi-briefcase',
    cssClass: 'sb-cat-proje',
    chipClass: 'sb-chip--blue',
    hint: 'Üniversite projesi veya çalışma grubu',
    pair: [ACCENT_SHADES.blue, ACCENT_SHADES.purple],
  },
  {
    key: 'ders',
    label: 'Ders & Çalışma',
    shortLabel: 'Ders',
    icon: 'bi-book',
    cssClass: 'sb-cat-ders',
    chipClass: 'sb-chip--purple',
    hint: 'Ders notları, ödev ve sınav hazırlığı',
    pair: [ACCENT_SHADES.purple, ACCENT_SHADES.yellow],
  },
  {
    key: 'seyahat',
    label: 'Seyahat & Etkinlik',
    shortLabel: 'Seyahat',
    icon: 'bi-airplane',
    cssClass: 'sb-cat-seyahat',
    chipClass: 'sb-chip--turquoise',
    hint: 'Gezi planı, kamp ve kulüp organizasyonu',
    pair: [ACCENT_SHADES.turquoise, ACCENT_SHADES.yellow],
  },
  {
    key: 'spor',
    label: 'Spor & Kulüp',
    shortLabel: 'Spor',
    icon: 'bi-bicycle',
    cssClass: 'sb-cat-spor',
    chipClass: 'sb-chip--green',
    hint: 'Antrenman, turnuva ve ekipman paylaşımı',
    pair: [ACCENT_SHADES.green, ACCENT_SHADES.turquoise],
  },
  {
    key: 'diger',
    label: 'Diğer',
    shortLabel: 'Diğer',
    icon: 'bi-puzzle',
    cssClass: 'sb-cat-diger',
    chipClass: 'sb-chip--purple',
    hint: 'Her türlü ortak görev ve sorumluluk alanı',
    pair: [ACCENT_SHADES.purple, ACCENT_SHADES.blue],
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
  ACCENT_SHADES,
  WORKSPACE_CATEGORIES,
  WORKSPACE_CATEGORY_KEYS,
  WORKSPACE_ROLE_META,
  getCategoryMeta,
  getWorkspaceRoleMeta,
};
