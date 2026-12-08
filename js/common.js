// Shared code: translations, data loading and small helpers.

const STRINGS = {
  en: {
    'nav.browse': 'Browse',
    'nav.finder': 'Arrow finder',
    'lang.switch': 'Français',
    'search.placeholder': 'Search a model or brand…',
    'filters.title': 'Filters',
    'filters.button': 'Filters',
    'filters.reset': 'Reset',
    'filters.close': 'Close filters',
    'filters.apply': 'Show results',
    'filters.category': 'Category',
    'filters.brand': 'Brand',
    'filters.units': 'Diameter units',
    'units.in': 'inches',
    'units.mm': 'mm',
    'range.spine': 'Spine',
    'range.gpi': 'Weight (GPI)',
    'range.id': 'Inner diameter',
    'range.od': 'Outer diameter',
    'range.str': 'Straightness',
    'range.min': '{label} minimum',
    'range.max': '{label} maximum',
    'sort.by': 'Sort by',
    'sort.toggle': 'Toggle sort direction',
    'sort.asc': 'Ascending order, switch to descending',
    'sort.desc': 'Descending order, switch to ascending',
    'col.model': 'Model',
    'col.brand': 'Brand',
    'col.spine': 'Spine',
    'col.gpi': 'GPI',
    'col.id': 'I.D.',
    'col.od': 'O.D.',
    'col.straightness': 'Straightness',
    'col.tolerance': 'Weight tol.',
    'col.length': 'Length',
    'col.info': 'Use · Finish',
    'sort.inner_diameter': 'Inner diameter',
    'sort.outer_diameter': 'Outer diameter',
    'sort.weight_tolerance': 'Weight tolerance',
    'card.straightness': 'Straightness',
    'card.weight': 'Weight',
    'cat.target': 'Target',
    'cat.hunting': 'Hunting',
    'cat.traditional': 'Traditional',
    'count': '<strong>{n}</strong> {n|arrow|arrows} · {m} {m|model|models}',
    'loading': 'Loading arrows…',
    'error.load': 'Could not load the arrow database. Please try again later.',
    'empty': 'No arrow matches these filters.',
    'empty.reset': 'Reset filters',
    'link.title': 'Manufacturer page',
    'link.aria': '{model} on the manufacturer\'s website',
    'footer': 'Specifications come from manufacturers\' websites and may change. Spotted a mistake or a missing arrow?',
    'footer.contribute': 'Contribute on GitHub',
  },
  fr: {
    'nav.browse': 'Catalogue',
    'nav.finder': 'Choisir mes flèches',
    'lang.switch': 'English',
    'search.placeholder': 'Rechercher un modèle ou une marque…',
    'filters.title': 'Filtres',
    'filters.button': 'Filtres',
    'filters.reset': 'Réinitialiser',
    'filters.close': 'Fermer les filtres',
    'filters.apply': 'Voir les résultats',
    'filters.category': 'Catégorie',
    'filters.brand': 'Marque',
    'filters.units': 'Unité des diamètres',
    'units.in': 'pouces',
    'units.mm': 'mm',
    'range.spine': 'Spine',
    'range.gpi': 'Poids (GPI)',
    'range.id': 'Diamètre intérieur',
    'range.od': 'Diamètre extérieur',
    'range.str': 'Rectitude',
    'range.min': '{label} minimum',
    'range.max': '{label} maximum',
    'sort.by': 'Trier par',
    'sort.toggle': 'Inverser le tri',
    'sort.asc': 'Ordre croissant, passer en décroissant',
    'sort.desc': 'Ordre décroissant, passer en croissant',
    'col.model': 'Modèle',
    'col.brand': 'Marque',
    'col.spine': 'Spine',
    'col.gpi': 'GPI',
    'col.id': 'D.I.',
    'col.od': 'D.E.',
    'col.straightness': 'Rectitude',
    'col.tolerance': 'Tol. poids',
    'col.length': 'Longueur',
    'col.info': 'Usage · Finition',
    'sort.inner_diameter': 'Diamètre intérieur',
    'sort.outer_diameter': 'Diamètre extérieur',
    'sort.weight_tolerance': 'Tolérance de poids',
    'card.straightness': 'Rectitude',
    'card.weight': 'Poids',
    'cat.target': 'Cible',
    'cat.hunting': 'Chasse',
    'cat.traditional': 'Traditionnel',
    'count': '<strong>{n}</strong> {n|flèche|flèches} · {m} {m|modèle|modèles}',
    'loading': 'Chargement des flèches…',
    'error.load': 'Impossible de charger la base de flèches. Réessayez plus tard.',
    'empty': 'Aucune flèche ne correspond à ces filtres.',
    'empty.reset': 'Réinitialiser les filtres',
    'link.title': 'Page du fabricant',
    'link.aria': '{model} sur le site du fabricant',
    'footer': 'Les caractéristiques proviennent des sites des fabricants et peuvent évoluer. Une erreur ou une flèche manquante ?',
    'footer.contribute': 'Contribuer sur GitHub',
  },
};

export const lang = (() => {
  const saved = localStorage.getItem('arrowdb.lang');
  if (saved === 'fr' || saved === 'en') return saved;
  return (navigator.language || 'en').toLowerCase().startsWith('fr') ? 'fr' : 'en';
})();
document.documentElement.lang = lang;

const extra = { en: {}, fr: {} };

/** Register page-specific strings. */
export function addStrings(dict) {
  Object.assign(extra.en, dict.en);
  Object.assign(extra.fr, dict.fr);
}

/**
 * Translate a key. `{name}` is replaced by vars.name; `{name|one|many}` picks a
 * plural form from vars.name.
 */
export function t(key, vars = {}) {
  const s = extra[lang][key] ?? STRINGS[lang][key] ?? extra.en[key] ?? STRINGS.en[key] ?? key;
  return s.replace(/\{(\w+)(?:\|([^|}]*)\|([^}]*))?\}/g, (_, name, one, many) => {
    const v = vars[name];
    if (one !== undefined) return Number(v) === 1 || (lang === 'fr' && Number(v) === 0) ? one : many;
    return v ?? '';
  });
}

/** Apply translations to [data-i18n], [data-i18n-placeholder], [data-i18n-aria] and [data-i18n-html]. */
export function translatePage(root = document) {
  root.querySelectorAll('[data-i18n]').forEach(n => { n.textContent = t(n.dataset.i18n); });
  root.querySelectorAll('[data-i18n-html]').forEach(n => { n.innerHTML = t(n.dataset.i18nHtml); });
  root.querySelectorAll('[data-i18n-placeholder]').forEach(n => { n.placeholder = t(n.dataset.i18nPlaceholder); });
  root.querySelectorAll('[data-i18n-aria]').forEach(n => { n.setAttribute('aria-label', t(n.dataset.i18nAria)); });
  root.querySelectorAll('[data-i18n-title]').forEach(n => { n.title = t(n.dataset.i18nTitle); });
  const btn = document.getElementById('langSwitch');
  if (btn) {
    btn.textContent = t('lang.switch');
    btn.onclick = () => {
      localStorage.setItem('arrowdb.lang', lang === 'fr' ? 'en' : 'fr');
      location.reload();
    };
  }
}

// ---------- Helpers ----------
export const $ = sel => document.querySelector(sel);
export const $$ = sel => [...document.querySelectorAll(sel)];
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const icon = paths => `<svg viewBox="0 0 24 24" aria-hidden="true">${paths}</svg>`;
export const isNum = v => typeof v === 'number' && !Number.isNaN(v);
export const trimZeros = s => s.replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
const splitList = v => (v ? String(v).split(/[/,]/).map(s => s.trim().toLowerCase()).filter(Boolean) : []);

export const CATEGORY_ICONS = {
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  hunting: '<path d="M12 3 5 13h4l-3 5h12l-3-5h4z"/><path d="M12 18v3"/>',
  traditional: '<path d="M20 4C10 4 5 10 5 19"/><path d="M5 19c5-1 9-4 11-9"/><path d="M4 20l3-3"/>',
};
const EXTERNAL_ICON = '<path d="M14 4h6v6"/><path d="M20 4 10 14"/><path d="M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"/>';

// Real photos for the finishes we have; plain CSS colours for the rest.
const SWATCH_IMAGES = {
  'black carbon': 'black carbon', black: 'black carbon', 'carbon weave': 'black carbon weave',
  'black carbon weave': 'black carbon weave', wood: 'wood', bamboo: 'wood', camo: 'camo',
  green: 'green', white: 'white', gray: 'gray', grey: 'gray',
};
const SWATCH_COLORS = { silver: '#c0c4c8', yellow: '#facc15', 'fluo yellow': '#d9f99d', orange: '#fb923c', pink: '#f472b6' };

export function categoriesHtml(cats) {
  return `<span class="cats">${cats.map(c => `<span title="${t('cat.' + c)}" role="img" aria-label="${t('cat.' + c)}">${icon(CATEGORY_ICONS[c])}</span>`).join('')}</span>`;
}

export function colorsHtml(colors) {
  return `<span class="swatches">${colors.map(c => {
    const img = SWATCH_IMAGES[c];
    const style = img ? `background-image:url('img/${encodeURIComponent(img)}.jfif')` : `background:${SWATCH_COLORS[c] || c}`;
    return `<span class="swatch" style="${esc(style)}" title="${esc(c)}"></span>`;
  }).join('')}</span>`;
}

export function linkHtml(r) {
  if (!r.link) return '';
  return `<a class="ext" href="${esc(r.link)}" target="_blank" rel="noopener" title="${esc(t('link.title'))}" aria-label="${esc(t('link.aria', { model: r.model }))}">${icon(EXTERNAL_ICON)}</a>`;
}

export function straightnessHtml(values) {
  if (!values.length) return '<span class="muted">–</span>';
  return values.map(v => {
    const cls = v <= 0.0015 ? 'good' : v <= 0.003 ? 'mid' : 'low';
    return `<span class="pill ${cls}">±${trimZeros(v.toFixed(4))}</span>`;
  }).join('');
}

// ---------- Data ----------
/**
 * Load every brand file. Returns one row per (model, spec). A brand file that
 * is missing or invalid is skipped so it cannot block the page.
 */
export async function loadArrows() {
  const rows = [];
  const brands = await fetch('resources/brands.json').then(r => r.json());
  const results = await Promise.allSettled(
    brands.map(brand => fetch(`resources/brands/${encodeURIComponent(brand)}.json`).then(r => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json();
    }))
  );
  let modelIndex = 0;
  results.forEach((res, i) => {
    if (res.status === 'rejected') {
      console.warn(`ArrowDB: could not load brand "${brands[i]}"`, res.reason);
      return;
    }
    res.value.forEach(model => {
      const { specs = [], ...common } = model;
      const group = `${brands[i]}#${modelIndex++}`;
      specs.forEach(spec => rows.push(normalize({ ...common, ...spec }, group)));
    });
  });
  return rows;
}

function normalize(r, group) {
  r.model = String(r.model || '').trim();
  r.maker = String(r.maker || '').trim();
  const spineNum = Number(r.spine);
  r._spine = Number.isFinite(spineNum) ? spineNum : undefined;
  r._cats = splitList(r.category).filter(c => CATEGORY_ICONS[c]);
  r._colors = splitList(r.color);
  const s = r.straightness;
  r._straightness = (Array.isArray(s) ? s : s != null ? [s] : []).map(Number).filter(Number.isFinite).sort((a, b) => a - b);
  r._group = group;
  r._search = `${r.model} ${r.maker} ${r.size || ''}`.toLowerCase();
  return r;
}
