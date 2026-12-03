// Arrow finder: ranks every shaft of the database against the archer's set-up.
import {
  t, addStrings, translatePage, $, $$, esc, icon, isNum, loadArrows, CATEGORY_ICONS,
  categoriesHtml, colorsHtml, linkHtml, straightnessHtml, lang,
} from './common.js';
import { BOW_TYPES, rate, arrowMetrics, idealSpine } from './spine.js';

addStrings({
  en: {
    'f.bow': 'Your bow',
    'f.bowType': 'Bow type',
    'bow.olympic': 'Olympic recurve',
    'bow.barebow': 'Barebow',
    'bow.hyper': 'Hyper-recurve',
    'bow.trad_recurve': 'Traditional recurve',
    'bow.longbow': 'Longbow',
    'bow.compound': 'Compound',
    'bow.hyper.hint': 'Limbs with a pronounced recurve (Border CV2 and above, Uukha VX…)',
    'f.drawWeight': 'Draw weight on the fingers',
    'f.drawWeight.peak': 'Peak draw weight',
    'f.drawWeight.hint': 'Measured at your own draw length',
    'f.drawWeight.peakHint': 'As set on the bow, before let-off',
    'f.drawLength': 'Draw length (AMO)',
    'f.braceHeight': 'Brace height',
    'f.cam': 'Cam profile',
    'f.cam.soft': 'Soft / smooth',
    'f.cam.medium': 'Medium',
    'f.cam.hard': 'Hard / speed cam',
    'f.string': 'String',
    'f.string.dacron': 'Dacron (B-50)',
    'f.string.modern': 'Modern (Fast Flight, 8125…)',
    'f.centershot': 'Arrow shelf',
    'f.centershot.past': 'Cut past centre',
    'f.centershot.center': 'Cut to centre',
    'f.centershot.before': 'Not cut to centre',
    'f.arrow': 'Your arrow',
    'f.arrowLength': 'Arrow length',
    'f.arrowLength.hint': 'Nock throat to end of shaft',
    'f.point': 'Point weight',
    'f.insert': 'Insert',
    'f.insert.hint': 'Empty: the shaft\'s own insert',
    'f.nock': 'Nock',
    'f.nock.hint': 'Empty: the shaft\'s own nock',
    'f.fletching': 'Fletching (total)',
    'f.fletching.hint': 'e.g. 3 vanes × 6 gr = 18',
    'f.auto': 'auto',
    'f.prefs': 'Preferences',
    'f.allCats': 'All',
    'f.innerDia': 'Inner diameter',
    'f.innerDia.any': 'All diameters',
    'f.innerDia.option': '{inch}" · {mm} mm ({n} {n|shaft|shafts})',
    'f.innerDia.hint': 'Close sizes (±0.002") are grouped: they take the same points and inserts',
    'f.brands': 'Brands',
    'f.brands.hint': 'Narrow the matching arrows to one or more brands',
    'f.sort': 'Sort results by',
    'f.sort.fit': 'Best spine match',
    'f.sort.light': 'Lightest arrow',
    'f.sort.heavy': 'Heaviest arrow',
    'f.sort.foc': 'Highest FOC',
    'f.reset': 'Reset to defaults',
    'f.share': 'Copy link to this set-up',
    'f.copied': 'Link copied',
    'f.more': 'Show more',
    'f.jump': 'See the {n} results ↓',
    'f.invalid': 'Fill in the bow and arrow fields to see recommendations.',
    'f.idealSpine': 'Ideal static spine',
    'f.equivWeight': 'Equivalent bow weight',
    'f.idealFor': 'for a {gpi} gpi shaft cut at {len}"',
    'f.factors': 'Adjustments',
    'factor.bowType': 'Bow type',
    'factor.cam': 'Cam profile',
    'factor.string': 'String material',
    'factor.centershot': 'Centre shot',
    'factor.powerStroke': 'Power stroke (draw length − brace height)',
    'factor.frontMass': 'Front mass (point + insert)',
    'f.count': '{n} {n|model matches|models match} your set-up',
    'f.none': 'No shaft in the database matches this set-up. Try another category or diameter limit, or check the draw weight and arrow length.',
    'grade.good': 'Good match',
    'grade.tunable': 'Tunable',
    'fit.stiffer': 'stiffer',
    'fit.weaker': 'weaker',
    'fit.exact': 'right on',
    'fit.label': '{pct} {dir} than ideal',
    'gauge.stiff': 'Stiff',
    'gauge.weak': 'Weak',
    'r.spine': 'Spine',
    'r.total': 'Total weight',
    'r.foc': 'FOC',
    'r.gpp': 'gr/lb',
    'r.od': 'O.D.',
    'r.also': 'Also',
    'r.gppWarn': 'Under 5 gr per lb: check your bow maker\'s minimum arrow weight before shooting.',
    'r.cut': 'Shaft {len}" long: too short for your arrow length',
    'f.about': 'How does it work?',
    'f.about.body': `
      <p>ArrowDB estimates the <strong>dynamic spine</strong> your set-up needs, then ranks each shaft in the database by how close its static spine is to that ideal, for your own arrow length and components. This is an original model. It is not Stu Miller's spreadsheet or OnTarget's algorithm.</p>
      <ol>
        <li><strong>Physics.</strong> During the shot the string pushes the nock while the arrow's mass resists. The shaft behaves like a slender column under load: how much it flexes depends on that load compared with its bending stiffness. This is the mechanism described by Klopsteg (1943), modelled by Pekalski (1990), Kooi &amp; Sparenberg (1997) and Park (2013).</li>
        <li><strong>Static spine.</strong> The spine number (ASTM F2031: deflection in thousandths of an inch under 1.94 lb on a 28" span) is inversely proportional to the shaft's bending stiffness.</li>
        <li><strong>Arrow length.</strong> Required stiffness grows with length to the power 2.5, between Euler buckling (2) and static bending (3). Williams (Bristol, 2025), using Park's model, found that manufacturer charts recommend shafts that are too stiff for long arrows.</li>
        <li><strong>Front mass.</strong> A heavier point and insert increase the load carried by the shaft: the arrow acts weaker. The effect is computed from the share of the arrow's mass in front of the shaft's middle.</li>
        <li><strong>Bow.</strong> The draw weight is scaled by the bow type (efficiency and how the string is released), the cam profile, the string material, the centre shot and the power stroke.</li>
        <li><strong>Calibration.</strong> The model is set so that its results agree with manufacturers' selection charts for reference set-ups (for example, an Olympic recurve at 40 lb with a 28" arrow needs a spine of about 600).</li>
      </ol>
      <p><strong>Limits.</strong> Tapered or barrelled shafts (X10, A/C/E…) are treated as parallel shafts of the same spine. Release quality, plunger setting and bow tuning are not modelled. Treat the result as a starting point and confirm it with bare-shaft or paper tuning. On a compound, recent tests show that a slightly stiffer shaft is easier to tune than a weaker one, so the stiff side tolerance is wider.</p>
      <p class="refs"><strong>References.</strong> Klopsteg P.E., <em>Physics of bows and arrows</em>, Am. J. Phys. 11 (1943). Pekalski R., <em>Experimental and theoretical research in archery</em>, J. Sports Sci. 8 (1990). Kooi B.W. &amp; Sparenberg J.A., <em>On the mechanics of the arrow: Archer's Paradox</em>, J. Eng. Math. (1997). Park J.L., <em>Arrow behaviour in the lateral plane during and immediately following the power stroke of a recurve archery bow</em>, Proc. IMechE P 227 (2013). Williams A., <em>Modelling arrow dynamics for optimised recurve archery arrow selection</em>, University of Bristol (2025). ASTM F2031, <em>Standard test method for measurement of arrow shaft static spine</em>.</p>`,
  },
  fr: {
    'f.bow': 'Votre arc',
    'f.bowType': 'Type d\'arc',
    'bow.olympic': 'Classique olympique',
    'bow.barebow': 'Barebow',
    'bow.hyper': 'Hyper-recurve',
    'bow.trad_recurve': 'Recurve traditionnel',
    'bow.longbow': 'Longbow',
    'bow.compound': 'Poulies',
    'bow.hyper.hint': 'Branches à forte courbure (Border CV2 et plus, Uukha VX…)',
    'f.drawWeight': 'Puissance aux doigts',
    'f.drawWeight.peak': 'Puissance maximale',
    'f.drawWeight.hint': 'Mesurée à votre allonge',
    'f.drawWeight.peakHint': 'Réglée sur l\'arc, avant le let-off',
    'f.drawLength': 'Allonge (AMO)',
    'f.braceHeight': 'Band (brace height)',
    'f.cam': 'Profil des cames',
    'f.cam.soft': 'Doux',
    'f.cam.medium': 'Moyen',
    'f.cam.hard': 'Agressif',
    'f.string': 'Corde',
    'f.string.dacron': 'Dacron (B-50)',
    'f.string.modern': 'Moderne (Fast Flight, 8125…)',
    'f.centershot': 'Fenêtre',
    'f.centershot.past': 'Au-delà du centre',
    'f.centershot.center': 'Au centre',
    'f.centershot.before': 'En deçà du centre',
    'f.arrow': 'Votre flèche',
    'f.arrowLength': 'Longueur de flèche',
    'f.arrowLength.hint': 'Du fond d\'encoche au bout du tube',
    'f.point': 'Poids de pointe',
    'f.insert': 'Insert',
    'f.insert.hint': 'Vide : l\'insert du tube',
    'f.nock': 'Encoche',
    'f.nock.hint': 'Vide : l\'encoche du tube',
    'f.fletching': 'Empennage (total)',
    'f.fletching.hint': 'ex. 3 plumes × 6 gr = 18',
    'f.auto': 'auto',
    'f.prefs': 'Préférences',
    'f.allCats': 'Toutes',
    'f.innerDia': 'Diamètre intérieur',
    'f.innerDia.any': 'Tous les diamètres',
    'f.innerDia.option': '{inch}" · {mm} mm ({n} {n|tube|tubes})',
    'f.innerDia.hint': 'Les tailles proches (±0,002") sont regroupées : elles acceptent les mêmes pointes et inserts',
    'f.brands': 'Marques',
    'f.brands.hint': 'Restreindre les flèches adaptées à une ou plusieurs marques',
    'f.sort': 'Trier les résultats par',
    'f.sort.fit': 'Meilleur spine',
    'f.sort.light': 'Flèche la plus légère',
    'f.sort.heavy': 'Flèche la plus lourde',
    'f.sort.foc': 'FOC le plus élevé',
    'f.reset': 'Valeurs par défaut',
    'f.share': 'Copier le lien de ce réglage',
    'f.copied': 'Lien copié',
    'f.more': 'Voir plus',
    'f.jump': 'Voir les {n} résultats ↓',
    'f.invalid': 'Renseignez l\'arc et la flèche pour voir les recommandations.',
    'f.idealSpine': 'Spine statique idéal',
    'f.equivWeight': 'Puissance équivalente',
    'f.idealFor': 'pour un tube de {gpi} gpi coupé à {len}"',
    'f.factors': 'Ajustements',
    'factor.bowType': 'Type d\'arc',
    'factor.cam': 'Profil des cames',
    'factor.string': 'Matériau de corde',
    'factor.centershot': 'Fenêtre (centre shot)',
    'factor.powerStroke': 'Course de propulsion (allonge − band)',
    'factor.frontMass': 'Masse à l\'avant (pointe + insert)',
    'f.count': '{n} {n|modèle correspond|modèles correspondent} à votre réglage',
    'f.none': 'Aucun tube de la base ne convient à ce réglage. Essayez une autre catégorie ou limite de diamètre, ou vérifiez la puissance et la longueur de flèche.',
    'grade.good': 'Bon accord',
    'grade.tunable': 'Réglable',
    'fit.stiffer': 'plus raide',
    'fit.weaker': 'plus souple',
    'fit.exact': 'idéal',
    'fit.label': '{pct} {dir} que l\'idéal',
    'gauge.stiff': 'Raide',
    'gauge.weak': 'Souple',
    'r.spine': 'Spine',
    'r.total': 'Poids total',
    'r.foc': 'FOC',
    'r.gpp': 'gr/lb',
    'r.od': 'D.E.',
    'r.also': 'Aussi',
    'r.gppWarn': 'Moins de 5 gr par livre : vérifiez le poids de flèche minimal imposé par le fabricant de l\'arc avant de tirer.',
    'r.cut': 'Tube de {len}" : trop court pour votre longueur de flèche',
    'f.about': 'Comment ça marche ?',
    'f.about.body': `
      <p>ArrowDB estime le <strong>spine dynamique</strong> dont votre réglage a besoin, puis classe chaque tube de la base selon l'écart entre son spine statique et cet idéal, pour votre longueur de flèche et vos composants. C'est un modèle original : ce n'est ni le tableur de Stu Miller ni l'algorithme d'OnTarget.</p>
      <ol>
        <li><strong>Physique.</strong> Pendant le tir, la corde pousse l'encoche tandis que la masse de la flèche résiste. Le tube se comporte comme une colonne élancée sous charge : sa flexion dépend du rapport entre cette charge et sa rigidité en flexion. C'est le mécanisme décrit par Klopsteg (1943) et modélisé par Pekalski (1990), Kooi &amp; Sparenberg (1997) et Park (2013).</li>
        <li><strong>Spine statique.</strong> Le spine (ASTM F2031 : flèche en millièmes de pouce sous 1,94 lb sur un entraxe de 28") est inversement proportionnel à la rigidité en flexion du tube.</li>
        <li><strong>Longueur.</strong> La rigidité nécessaire croît avec la longueur à la puissance 2,5, entre le flambage d'Euler (2) et la flexion statique (3). Williams (Bristol, 2025), avec le modèle de Park, montre que les tables des fabricants recommandent des tubes trop raides pour les flèches longues.</li>
        <li><strong>Masse à l'avant.</strong> Une pointe et un insert plus lourds augmentent la charge supportée par le tube : la flèche se comporte plus souple. L'effet est calculé à partir de la part de la masse située en avant du milieu du tube.</li>
        <li><strong>Arc.</strong> La puissance est corrigée selon le type d'arc (rendement et mode de lâcher), le profil des cames, la corde, la fenêtre et la course de propulsion.</li>
        <li><strong>Calibrage.</strong> Le modèle est réglé pour concorder avec les tables des fabricants sur des réglages de référence (par exemple un classique olympique de 40 lb avec une flèche de 28" demande un spine d'environ 600).</li>
      </ol>
      <p><strong>Limites.</strong> Les tubes coniques ou en tonneau (X10, A/C/E…) sont traités comme des tubes droits de même spine. La qualité du lâcher, le réglage du berger button et le réglage de l'arc ne sont pas modélisés. Prenez le résultat comme point de départ et confirmez-le par un réglage tube nu ou au papier. Sur un arc à poulies, des essais récents montrent qu'un tube un peu plus raide se règle plus facilement qu'un tube trop souple : la tolérance côté raide est donc plus large.</p>
      <p class="refs"><strong>Références.</strong> Klopsteg P.E., <em>Physics of bows and arrows</em>, Am. J. Phys. 11 (1943). Pekalski R., <em>Experimental and theoretical research in archery</em>, J. Sports Sci. 8 (1990). Kooi B.W. &amp; Sparenberg J.A., <em>On the mechanics of the arrow: Archer's Paradox</em>, J. Eng. Math. (1997). Park J.L., <em>Arrow behaviour in the lateral plane during and immediately following the power stroke of a recurve archery bow</em>, Proc. IMechE P 227 (2013). Williams A., <em>Modelling arrow dynamics for optimised recurve archery arrow selection</em>, University of Bristol (2025). ASTM F2031, <em>Standard test method for measurement of arrow shaft static spine</em>.</p>`,
  },
});

// Defaults by bow type: draw weight, brace height, point, fletching, arrow length offset from draw length.
const DEFAULTS = {
  olympic:      { drawWeight: 38, drawLength: 28, braceHeight: 8.75, point: 110, fletching: 6,  lengthOffset: 0.5, cats: ['target'] },
  barebow:      { drawWeight: 36, drawLength: 28, braceHeight: 8.5,  point: 150, fletching: 6,  lengthOffset: 0.5, cats: ['target'] },
  hyper:        { drawWeight: 40, drawLength: 28, braceHeight: 8.75, point: 110, fletching: 6,  lengthOffset: 0.5, cats: ['target'] },
  trad_recurve: { drawWeight: 45, drawLength: 28, braceHeight: 7.75, point: 125, fletching: 15, lengthOffset: 1, cats: [], string: 'modern', centershot: 'past' },
  longbow:      { drawWeight: 45, drawLength: 28, braceHeight: 7,    point: 125, fletching: 15, lengthOffset: 1, cats: [], string: 'dacron', centershot: 'before' },
  compound:     { drawWeight: 60, drawLength: 29, braceHeight: 6.5,  point: 100, fletching: 18, lengthOffset: -1, cats: ['target', 'hunting'], cam: 'medium' },
};
const TRAD = ['trad_recurve', 'longbow'];
const FIELDS = ['drawWeight', 'drawLength', 'braceHeight', 'cam', 'string', 'centershot', 'arrowLength', 'point', 'insert', 'nock', 'fletching', 'innerDia', 'sort'];
const DEFAULT_INSERT = 12;
const DEFAULT_NOCK = 8;
const PAGE = 15;
const STORE_KEY = 'arrowdb.finder';

const form = $('#setup');
let rows = [];
let models = [];
let results = [];
let shown = 0;
let state = {};

// ---------- State ----------
function defaultsFor(type) {
  const d = DEFAULTS[type];
  return {
    type,
    drawWeight: d.drawWeight,
    drawLength: d.drawLength,
    braceHeight: d.braceHeight,
    cam: d.cam || 'medium',
    string: d.string || 'modern',
    centershot: d.centershot || 'past',
    arrowLength: d.drawLength + d.lengthOffset,
    point: d.point,
    insert: '',
    nock: '',
    fletching: d.fletching,
    innerDia: '',
    sort: 'fit',
    cats: [...d.cats],
    brands: [],
  };
}

function loadState() {
  const fromHash = new URLSearchParams(location.hash.slice(1));
  let saved = {};
  if (fromHash.get('type')) {
    fromHash.forEach((v, k) => { saved[k] = v; });
    saved.cats = saved.cats ? saved.cats.split(',') : [];
    saved.brands = saved.brands ? saved.brands.split(',') : [];
  } else {
    try { saved = JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch { saved = {}; }
  }
  const type = BOW_TYPES[saved.type] ? saved.type : 'olympic';
  state = { ...defaultsFor(type), ...pick(saved, [...FIELDS, 'cats', 'brands']), type };
  state.cats = (state.cats || []).filter(c => CATEGORY_ICONS[c]);
  state.brands = Array.isArray(state.brands) ? state.brands : [];
}

const pick = (obj, keys) => Object.fromEntries(keys.filter(k => obj[k] !== undefined && obj[k] !== null).map(k => [k, obj[k]]));

function saveState() {
  localStorage.setItem(STORE_KEY, JSON.stringify(state));
  history.replaceState(null, '', location.pathname + location.search);
}

function shareUrl() {
  const p = new URLSearchParams();
  p.set('type', state.type);
  FIELDS.forEach(k => { if (state[k] !== '' && state[k] !== undefined) p.set(k, state[k]); });
  if (state.cats.length) p.set('cats', state.cats.join(','));
  if (state.brands.length) p.set('brands', state.brands.join(','));
  return `${location.origin}${location.pathname}#${p}`;
}

// ---------- Form ----------
function buildForm() {
  const types = $('#bowTypes');
  Object.keys(BOW_TYPES).forEach(type => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.dataset.type = type;
    b.textContent = t('bow.' + type);
    if (type === 'hyper') b.title = t('bow.hyper.hint');
    b.addEventListener('click', () => {
      if (state.type === type) return;
      // Keep what the archer typed for their body (draw length); reset bow-specific values.
      const keep = { drawLength: state.drawLength, innerDia: state.innerDia, sort: state.sort, brands: state.brands };
      const lengthOffset = DEFAULTS[type].lengthOffset;
      state = { ...defaultsFor(type), ...keep, arrowLength: Number(keep.drawLength) + lengthOffset };
      fillForm();
      update();
    });
    types.append(b);
  });

  const cats = $('#prefCats');
  const all = document.createElement('button');
  all.type = 'button';
  all.className = 'chip';
  all.dataset.cat = '';
  all.textContent = t('f.allCats');
  all.addEventListener('click', () => { state.cats = []; fillForm(); update(); });
  cats.append(all);
  Object.entries(CATEGORY_ICONS).forEach(([key, paths]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.dataset.cat = key;
    b.innerHTML = `${icon(paths)}${t('cat.' + key)}`;
    b.addEventListener('click', () => {
      state.cats = state.cats.includes(key) ? state.cats.filter(c => c !== key) : [...state.cats, key];
      fillForm();
      update();
    });
    cats.append(b);
  });

  form.addEventListener('input', e => {
    const name = e.target.name;
    if (!name) return;
    state[name] = e.target.value;
    // Arrow length follows draw length until the archer edits it.
    if (name === 'drawLength' && !form.arrowLength.dataset.touched) {
      const v = Number(e.target.value) + DEFAULTS[state.type].lengthOffset;
      if (Number.isFinite(v)) { state.arrowLength = v; form.arrowLength.value = v; }
    }
    if (name === 'arrowLength') form.arrowLength.dataset.touched = '1';
    updateMetricHints();
    scheduleUpdate();
  });
  form.addEventListener('submit', e => e.preventDefault());

  $('#resetSetup').addEventListener('click', () => {
    state = defaultsFor(state.type);
    delete form.arrowLength.dataset.touched;
    fillForm();
    update();
  });

  $('#share').addEventListener('click', async () => {
    const url = shareUrl();
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      window.prompt('', url);
      return;
    }
    const btn = $('#share');
    btn.textContent = t('f.copied');
    setTimeout(() => { btn.textContent = t('f.share'); }, 2000);
  });

  $('#more').addEventListener('click', () => renderResults(false));

  // Mobile: the form comes first, so offer a shortcut to the results while they are below the fold.
  const jump = $('#jump');
  jump.addEventListener('click', () => $('#summary').scrollIntoView({ behavior: 'smooth', block: 'start' }));
  new IntersectionObserver(([e]) => {
    jump.hidden = e.isIntersecting || e.boundingClientRect.top < 0;
  }).observe($('#summary'));
}

function fillForm() {
  FIELDS.forEach(k => { if (form[k]) form[k].value = state[k] ?? ''; });
  $$('#bowTypes [data-type]').forEach(b => b.setAttribute('aria-pressed', b.dataset.type === state.type));
  $$('#prefCats [data-cat]').forEach(b => {
    const on = b.dataset.cat === '' ? state.cats.length === 0 : state.cats.includes(b.dataset.cat);
    b.setAttribute('aria-pressed', on);
  });
  const compound = state.type === 'compound';
  $$('[data-only="compound"]').forEach(n => { n.hidden = !compound; });
  $$('[data-only="trad"]').forEach(n => { n.hidden = !TRAD.includes(state.type); });
  $('#drawWeightLabel').textContent = t(compound ? 'f.drawWeight.peak' : 'f.drawWeight');
  $('#drawWeightHint').textContent = t(compound ? 'f.drawWeight.peakHint' : 'f.drawWeight.hint');
  updateMetricHints();
}

function updateMetricHints() {
  const fmt = (v, digits) => v.toLocaleString(lang, { maximumFractionDigits: digits });
  $$('[data-metric]').forEach(n => {
    const v = Number(state[n.dataset.metric]);
    if (!Number.isFinite(v) || state[n.dataset.metric] === '') { n.textContent = ''; return; }
    n.textContent = n.dataset.metric === 'point' ? `${fmt(v * 0.0648, 1)} g` : `${fmt(v * 2.54, 1)} cm`;
  });
}

// ---------- Computation ----------
function bowFromState() {
  return {
    type: state.type,
    drawWeight: Number(state.drawWeight),
    drawLength: Number(state.drawLength),
    braceHeight: Number(state.braceHeight),
    cam: state.cam,
    string: state.string,
    centershot: state.centershot,
  };
}

function valid(bow) {
  const len = Number(state.arrowLength);
  return bow.drawWeight >= 10 && bow.drawWeight <= 90
    && bow.drawLength >= 20 && bow.drawLength <= 34
    && bow.braceHeight >= 4 && bow.braceHeight <= 11
    && len >= 20 && len <= 34
    && Number(state.point) >= 0 && state.point !== ''
    && Number(state.fletching) >= 0 && state.fletching !== '';
}

function groupModels(list) {
  const map = new Map();
  list.forEach(r => {
    if (!isNum(r._spine) || !isNum(r.weight)) return;
    if (!map.has(r._group)) map.set(r._group, []);
    map.get(r._group).push(r);
  });
  return [...map.values()];
}

function buildFor(spec) {
  const num = (v, fallback) => (v === '' || v === undefined || !Number.isFinite(Number(v)) ? fallback : Number(v));
  return {
    gpi: spec.weight,
    length: Number(state.arrowLength),
    point: Number(state.point),
    insert: num(state.insert, isNum(spec.insert) ? spec.insert : DEFAULT_INSERT),
    nock: num(state.nock, isNum(spec.nock) ? spec.nock : DEFAULT_NOCK),
    fletching: Number(state.fletching),
  };
}

function compute() {
  const bow = bowFromState();
  if (!valid(bow)) return null;
  const family = state.innerDia ? idFamilies.byValue : null;
  const len = Number(state.arrowLength);
  const out = [];
  models.forEach(specs => {
    const first = specs[0];
    if (state.cats.length && !first._cats.some(c => state.cats.includes(c))) return;
    const candidates = specs
      .filter(s => !family || (isNum(s.inner_diameter) && family.get(idKey(s.inner_diameter)) === state.innerDia))
      .filter(s => !isNum(s.length) || s.length + 1e-6 >= len)
      .map(s => {
        const build = buildFor(s);
        return { spec: s, build, fit: rate(bow, build, s._spine), metrics: arrowMetrics(bow, build) };
      })
      .filter(c => c.fit.grade !== 'out')
      .sort((a, b) => a.fit.score - b.fit.score);
    if (!candidates.length) return;
    out.push({ best: candidates[0], others: candidates.slice(1, 3) });
  });
  const sorters = {
    fit: (a, b) => a.best.fit.score - b.best.fit.score,
    light: (a, b) => a.best.metrics.total - b.best.metrics.total,
    heavy: (a, b) => b.best.metrics.total - a.best.metrics.total,
    foc: (a, b) => b.best.metrics.foc - a.best.metrics.foc,
  };
  out.sort((a, b) => sorters[state.sort](a, b) || a.best.fit.score - b.best.fit.score);
  // Brand counts are taken before the brand filter so every brand stays selectable.
  const brandCounts = {};
  out.forEach(r => { brandCounts[r.best.spec.maker] = (brandCounts[r.best.spec.maker] || 0) + 1; });
  const shown = state.brands.length ? out.filter(r => state.brands.includes(r.best.spec.maker)) : out;
  return { bow, results: shown, brandCounts };
}

// ---------- Rendering ----------
const num = (v, d = 0) => v.toLocaleString(lang, { minimumFractionDigits: d, maximumFractionDigits: d });
const signedPct = f => `${f >= 1 ? '+' : '−'}${num(Math.abs(f - 1) * 100, 0)} %`;

function renderBrands(data) {
  const box = $('#brandFilter');
  if (!data) { box.hidden = true; return; }
  const counts = { ...data.brandCounts };
  state.brands.forEach(b => { if (!(b in counts)) counts[b] = 0; });
  const names = Object.keys(counts).sort((a, b) => a.localeCompare(b));
  box.hidden = names.length === 0;
  const chip = (value, label, n, on) => `<button type="button" class="chip" data-brand="${esc(value)}" aria-pressed="${on}">${esc(label)}${n === null ? '' : ` <small>${n}</small>`}</button>`;
  box.innerHTML = `<div class="brand-head"><h2>${esc(t('f.brands'))}</h2><small class="muted">${esc(t('f.brands.hint'))}</small></div>
    <div class="chips">${chip('', t('f.allCats'), null, state.brands.length === 0)}${names.map(n => chip(n, n, counts[n], state.brands.includes(n))).join('')}</div>`;
}

const idFamilies = { byValue: new Map() };
const idKey = v => Math.round(v * 1000) / 1000;
const fmtInch = v => v.toFixed(3).replace(/^0/, '');

function buildDiameterOptions() {
  // Inner diameters of the catalogue grouped into families: sizes within
  // 0.002" of each other (.165/.166, .244/.245/.246…) take the same components.
  const counts = new Map();
  rows.forEach(r => {
    if (!isNum(r.inner_diameter)) return;
    const k = idKey(r.inner_diameter);
    counts.set(k, (counts.get(k) || 0) + 1);
  });
  const values = [...counts.keys()].sort((a, b) => a - b);
  const families = [];
  values.forEach(v => {
    const last = families[families.length - 1];
    if (last && v - last.min <= 0.002 + 1e-9) last.values.push(v);
    else families.push({ min: v, values: [v] });
  });
  idFamilies.byValue = new Map();
  const sel = form.innerDia;
  [...sel.options].slice(1).forEach(o => o.remove());
  families.forEach(f => {
    // The family is named after its most common size.
    const main = f.values.reduce((a, b) => (counts.get(b) > counts.get(a) ? b : a));
    const key = main.toFixed(3);
    f.values.forEach(v => idFamilies.byValue.set(v, key));
    const n = f.values.reduce((sum, v) => sum + counts.get(v), 0);
    const inch = f.values.length > 1
      ? `${fmtInch(f.values[0])}–${fmtInch(f.values[f.values.length - 1])}`
      : fmtInch(main);
    sel.append(new Option(t('f.innerDia.option', { inch, mm: num(main * 25.4, 2), n }), key));
  });
  if (![...sel.options].some(o => o.value === state.innerDia)) state.innerDia = '';
  sel.value = state.innerDia;
}

function renderSummary(data) {
  const box = $('#summary');
  if (!data) {
    box.innerHTML = `<p class="muted">${esc(t('f.invalid'))}</p>`;
    return;
  }
  const { bow, results: res } = data;
  // Ideal spine shown for the best result's shaft, or a typical 8 gpi shaft.
  const ref = res[0]?.best.build || buildFor({ weight: 8 });
  const ideal = idealSpine(bow, ref);
  const factors = ideal.factors
    .filter(([, f]) => Math.abs(f - 1) >= 0.005)
    .map(([k, f]) => `<li><span>${esc(t('factor.' + k))}</span><b>${signedPct(f)}</b></li>`)
    .join('');
  box.innerHTML = `
    <div class="kpis">
      <div class="kpi"><span>${esc(t('f.idealSpine'))}</span><strong>${num(ideal.spine)}</strong><small>${esc(t('f.idealFor', { gpi: num(ref.gpi, 1), len: num(ref.length, 2).replace(/[.,]?0+$/, '') }))}</small></div>
      <div class="kpi"><span>${esc(t('f.equivWeight'))}</span><strong>${num(ideal.weight, 1)} lb</strong><small>${num(bow.drawWeight, 1)} lb × ${num(ideal.weight / bow.drawWeight, 2)}</small></div>
    </div>
    ${factors ? `<details class="factors"><summary>${esc(t('f.factors'))}</summary><ul>${factors}</ul></details>` : ''}
    <p class="count">${t('f.count', { n: res.length })}</p>`;
  $('#jump').textContent = t('f.jump', { n: res.length });
}

function gauge(bow, fit) {
  const [stiffTol, weakTol] = BOW_TYPES[bow.type].tolerance;
  const lo = 1 - 2 * stiffTol;
  const hi = 1 + 2 * weakTol;
  const pos = v => ((Math.min(hi, Math.max(lo, v)) - lo) / (hi - lo)) * 100;
  const goodA = pos(1 - stiffTol);
  const goodB = pos(1 + weakTol);
  const dir = Math.abs(fit.ratio - 1) < 0.005 ? t('fit.exact') : t(fit.ratio < 1 ? 'fit.stiffer' : 'fit.weaker');
  const label = Math.abs(fit.ratio - 1) < 0.005 ? dir : t('fit.label', { pct: `${num(Math.abs(fit.ratio - 1) * 100)} %`, dir });
  return `<div class="gauge" role="img" aria-label="${esc(label)}">
      <div class="gauge-track" style="--ga:${goodA}%;--gb:${goodB}%;--gc:${pos(1)}%"><span class="gauge-mark" style="left:${pos(fit.ratio)}%"></span></div>
      <div class="gauge-legend"><span>${esc(t('gauge.stiff'))}</span><span>${esc(label)}</span><span>${esc(t('gauge.weak'))}</span></div>
    </div>`;
}

function resultCard(bow, item, rank) {
  const { best, others } = item;
  const s = best.spec;
  const m = best.metrics;
  const od = isNum(s.outer_diameter) ? `${num(s.outer_diameter * 25.4, 2)} mm` : '–';
  const lowGpp = bow.type === 'compound' && m.gpp < 5;
  const alt = others.map(o => `<span class="alt grade-${o.fit.grade}" title="${esc(t('grade.' + o.fit.grade))}">${esc(o.spec._spine)} <small>${esc(signedPct(o.fit.ratio))}</small></span>`).join('');
  return `<article class="card result">
    <div class="card-head">
      <span class="rank">${rank}</span>
      <div class="card-title">
        <h3>${esc(s.model)} <span class="spine-tag">${esc(s._spine)}</span></h3>
        <p>${esc(s.maker)} · <span class="grade grade-${best.fit.grade}">${esc(t('grade.' + best.fit.grade))}</span></p>
      </div>
      ${linkHtml(s)}
    </div>
    <div class="result-body">
      ${gauge(bow, best.fit)}
      <dl class="stats">
        <div><dt>${esc(t('r.total'))}</dt><dd>${num(m.total)} gr</dd></div>
        <div><dt>${esc(t('r.foc'))}</dt><dd>${num(m.foc, 1)} %</dd></div>
        <div><dt>${esc(t('r.gpp'))}</dt><dd class="${lowGpp ? 'warn' : ''}">${num(m.gpp, 1)}</dd></div>
        <div><dt>GPI</dt><dd>${num(s.weight, 1)}</dd></div>
        <div><dt>${esc(t('r.od'))}</dt><dd>${od}</dd></div>
      </dl>
      ${lowGpp ? `<p class="warning">${esc(t('r.gppWarn'))}</p>` : ''}
      <div class="card-meta">
        ${s._cats.length ? categoriesHtml(s._cats) : ''}
        ${s._colors.length ? colorsHtml(s._colors) : ''}
        ${s._straightness.length ? straightnessHtml(s._straightness) : ''}
        ${alt ? `<span class="alts">${esc(t('r.also'))} ${alt}</span>` : ''}
      </div>
    </div>
  </article>`;
}

let current = null;

function renderResults(reset) {
  const list = $('#results');
  if (reset) { list.innerHTML = ''; shown = 0; }
  if (!current) { $('#more').hidden = true; return; }
  const res = current.results;
  if (!res.length) {
    list.innerHTML = `<p class="state">${esc(t('f.none'))}</p>`;
    $('#more').hidden = true;
    return;
  }
  const next = Math.min(res.length, shown + PAGE);
  list.insertAdjacentHTML('beforeend', res.slice(shown, next).map((item, i) => resultCard(current.bow, item, shown + i + 1)).join(''));
  shown = next;
  $('#more').hidden = shown >= res.length;
}

function update() {
  current = compute();
  renderSummary(current);
  renderBrands(current);
  renderResults(true);
  saveState();
}

let timer;
function scheduleUpdate() {
  clearTimeout(timer);
  timer = setTimeout(update, 150);
}

// ---------- Boot ----------
async function init() {
  translatePage();
  loadState();
  buildForm();
  fillForm();
  try {
    rows = await loadArrows();
  } catch (err) {
    console.error(err);
    $('#loading').innerHTML = `<p>${esc(t('error.load'))}</p>`;
    return;
  }
  models = groupModels(rows);
  buildDiameterOptions();
  $('#brandFilter').addEventListener('click', e => {
    const b = e.target.closest('[data-brand]');
    if (!b) return;
    const name = b.dataset.brand;
    state.brands = name === '' ? [] : state.brands.includes(name) ? state.brands.filter(x => x !== name) : [...state.brands, name];
    update();
  });
  $('#loading').hidden = true;
  update();
}

init();
