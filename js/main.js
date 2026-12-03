'use strict';

(() => {
  // ---------- Configuration ----------
  const MM_PER_INCH = 25.4;

  const CATEGORIES = {
    target: { label: 'Target', icon: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>' },
    hunting: { label: 'Hunting', icon: '<path d="M12 3 5 13h4l-3 5h12l-3-5h4z"/><path d="M12 18v3"/>' },
    traditional: { label: 'Traditional', icon: '<path d="M20 4C10 4 5 10 5 19"/><path d="M5 19c5-1 9-4 11-9"/><path d="M4 20l3-3"/>' },
  };

  // Ranges shown as dual sliders. `get` returns the value(s) of a row for this filter.
  const RANGES = [
    { key: 'spine', label: 'Spine', step: 5, get: r => r._spine, fmt: v => String(Math.round(v)) },
    { key: 'gpi', label: 'Weight (GPI)', step: 0.1, get: r => r.weight, fmt: v => v.toFixed(1) },
    { key: 'id', label: 'Inner diameter', step: 0.001, get: r => r.inner_diameter, diameter: true },
    { key: 'od', label: 'Outer diameter', step: 0.001, get: r => r.outer_diameter, diameter: true },
    { key: 'str', label: 'Straightness', step: 0.0005, get: r => r._straightness, fmt: v => '±' + trimZeros(v.toFixed(4)) },
  ];

  const SORTS = [
    { key: 'model', label: 'Model', get: r => r.model.toLowerCase(), then: r => r._spine },
    { key: 'maker', label: 'Brand', get: r => r.maker.toLowerCase(), then: r => r.model.toLowerCase() },
    { key: 'spine', label: 'Spine', get: r => r._spine },
    { key: 'weight', label: 'GPI', get: r => r.weight },
    { key: 'inner_diameter', label: 'Inner diameter', get: r => r.inner_diameter },
    { key: 'outer_diameter', label: 'Outer diameter', get: r => r.outer_diameter },
    { key: 'straightness', label: 'Straightness', get: r => (r._straightness.length ? Math.min(...r._straightness) : undefined) },
    { key: 'weight_tolerance', label: 'Weight tolerance', get: r => r.weight_tolerance },
    { key: 'length', label: 'Length', get: r => r.length },
  ];

  // Real photos for the finishes we have; plain CSS colours for the rest.
  const SWATCH_IMAGES = {
    'black carbon': 'black carbon', black: 'black carbon', 'carbon weave': 'black carbon weave',
    'black carbon weave': 'black carbon weave', wood: 'wood', bamboo: 'wood', camo: 'camo',
    green: 'green', white: 'white', gray: 'gray', grey: 'gray',
  };
  const SWATCH_COLORS = { silver: '#c0c4c8', yellow: '#facc15', 'fluo yellow': '#d9f99d', orange: '#fb923c', pink: '#f472b6' };

  const DESKTOP_PAGE = 80;
  const MOBILE_PAGE = 20;
  const mobileQuery = window.matchMedia('(max-width: 759px)');

  // ---------- State ----------
  const rows = [];
  const bounds = {};
  const state = {
    q: '',
    brands: new Set(),
    cats: new Set(),
    ranges: {},
    sort: 'model',
    dir: 'asc',
    unit: 'in',
  };
  let filtered = [];
  let renderedCount = 0;

  // ---------- Helpers ----------
  const $ = sel => document.querySelector(sel);
  const el = (tag, attrs = {}, html) => {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    if (html !== undefined) node.innerHTML = html;
    return node;
  };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const icon = paths => `<svg viewBox="0 0 24 24" aria-hidden="true">${paths}</svg>`;
  const splitList = v => (v ? String(v).split(/[/,]/).map(s => s.trim().toLowerCase()).filter(Boolean) : []);
  const trimZeros = s => s.replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
  const isNum = v => typeof v === 'number' && !Number.isNaN(v);
  const fmtDiameter = v => {
    if (!isNum(v)) return '';
    return state.unit === 'mm' ? (v * MM_PER_INCH).toFixed(2) : v.toFixed(3);
  };
  const unitLabel = () => (state.unit === 'mm' ? 'mm' : 'in');
  const rangeFmt = (cfg, v) => (cfg.diameter ? `${fmtDiameter(v)}` : cfg.fmt(v));
  const roundTo = (v, step) => Math.round(v / step) * step;

  // ---------- Data loading ----------
  async function load() {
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
  }

  function normalize(r, group) {
    r.model = String(r.model || '').trim();
    r.maker = String(r.maker || '').trim();
    const spineNum = Number(r.spine);
    r._spine = Number.isFinite(spineNum) ? spineNum : undefined;
    r._cats = splitList(r.category).filter(c => CATEGORIES[c]);
    r._colors = splitList(r.color);
    const s = r.straightness;
    r._straightness = (Array.isArray(s) ? s : s != null ? [s] : []).map(Number).filter(Number.isFinite).sort((a, b) => a - b);
    r._group = group;
    r._search = `${r.model} ${r.maker}`.toLowerCase();
    return r;
  }

  function computeBounds() {
    RANGES.forEach(cfg => {
      let min = Infinity;
      let max = -Infinity;
      rows.forEach(r => {
        [].concat(cfg.get(r)).forEach(v => {
          if (isNum(v)) { min = Math.min(min, v); max = Math.max(max, v); }
        });
      });
      bounds[cfg.key] = [Math.floor(min / cfg.step) * cfg.step, Math.ceil(max / cfg.step) * cfg.step];
    });
  }

  // ---------- URL state (shareable links) ----------
  function readHash() {
    const p = new URLSearchParams(location.hash.slice(1));
    state.q = p.get('q') || '';
    state.brands = new Set(p.get('brand') ? p.get('brand').split(',') : []);
    state.cats = new Set(p.get('cat') ? p.get('cat').split(',') : []);
    state.unit = p.get('unit') === 'mm' ? 'mm' : 'in';
    const [sort, dir] = (p.get('sort') || '').split(':');
    state.sort = SORTS.some(s => s.key === sort) ? sort : 'model';
    state.dir = dir === 'desc' ? 'desc' : 'asc';
    state.ranges = {};
    RANGES.forEach(cfg => {
      const raw = p.get(cfg.key);
      if (!raw) return;
      const [a, b] = raw.split('~').map(Number);
      if (Number.isFinite(a) && Number.isFinite(b)) state.ranges[cfg.key] = [a, b];
    });
  }

  function writeHash() {
    const p = new URLSearchParams();
    if (state.q) p.set('q', state.q);
    if (state.brands.size) p.set('brand', [...state.brands].join(','));
    if (state.cats.size) p.set('cat', [...state.cats].join(','));
    RANGES.forEach(cfg => {
      const r = activeRange(cfg.key);
      if (r) p.set(cfg.key, `${trimZeros(r[0].toFixed(4))}~${trimZeros(r[1].toFixed(4))}`);
    });
    if (state.sort !== 'model' || state.dir !== 'asc') p.set('sort', `${state.sort}:${state.dir}`);
    if (state.unit === 'mm') p.set('unit', 'mm');
    const hash = p.toString();
    history.replaceState(null, '', hash ? `#${hash}` : location.pathname + location.search);
  }

  // A range filter is "active" only when it is narrower than the data bounds.
  function activeRange(key) {
    const r = state.ranges[key];
    const b = bounds[key];
    if (!r || !b) return null;
    const eps = 1e-9;
    return r[0] > b[0] + eps || r[1] < b[1] - eps ? r : null;
  }

  // ---------- Filtering & sorting ----------
  function matches(r) {
    if (state.q) {
      const terms = state.q.toLowerCase().split(/\s+/).filter(Boolean);
      if (!terms.every(t => r._search.includes(t))) return false;
    }
    if (state.brands.size && !state.brands.has(r.maker)) return false;
    if (state.cats.size && !r._cats.some(c => state.cats.has(c))) return false;
    for (const cfg of RANGES) {
      const range = activeRange(cfg.key);
      if (!range) continue;
      const values = [].concat(cfg.get(r)).filter(isNum);
      // Missing data never matches an active filter; lists match if any value is in range.
      if (!values.some(v => v >= range[0] - 1e-9 && v <= range[1] + 1e-9)) return false;
    }
    return true;
  }

  function compare(a, b) {
    if (a === b) return 0;
    if (a === undefined || a === null) return 1;
    if (b === undefined || b === null) return -1;
    return a < b ? -1 : 1;
  }

  function applyFilters() {
    const sort = SORTS.find(s => s.key === state.sort);
    const sign = state.dir === 'desc' ? -1 : 1;
    filtered = rows.filter(matches).sort((x, y) => {
      const ax = sort.get(x);
      const ay = sort.get(y);
      // Missing values always go last, whatever the direction.
      if (ax == null || ay == null) return compare(ax, ay);
      return sign * compare(ax, ay)
        || compare(sort.then ? sort.then(x) : x.model.toLowerCase(), sort.then ? sort.then(y) : y.model.toLowerCase())
        || compare(x._spine, y._spine);
    });
    writeHash();
    updateFilterUi();
    render(true);
  }

  // ---------- Filter UI ----------
  function buildFilters() {
    // Categories
    const catBox = $('#categories');
    Object.entries(CATEGORIES).forEach(([key, c]) => {
      const n = rows.filter(r => r._cats.includes(key)).length;
      const btn = el('button', { type: 'button', class: 'chip', 'data-cat': key, 'aria-pressed': 'false' },
        `${icon(c.icon)}${c.label} <small>${n}</small>`);
      btn.addEventListener('click', () => toggle(state.cats, key));
      catBox.append(btn);
    });

    // Brands
    const counts = {};
    rows.forEach(r => { counts[r.maker] = (counts[r.maker] || 0) + 1; });
    const brandBox = $('#brands');
    Object.keys(counts).sort((a, b) => a.localeCompare(b)).forEach(name => {
      const btn = el('button', { type: 'button', class: 'chip', 'data-brand': name, 'aria-pressed': 'false' },
        `${esc(name)} <small>${counts[name]}</small>`);
      btn.addEventListener('click', () => toggle(state.brands, name));
      brandBox.append(btn);
    });

    // Range sliders
    const box = $('#ranges');
    RANGES.forEach(cfg => {
      const [min, max] = bounds[cfg.key];
      const fs = el('fieldset', { 'data-range': cfg.key });
      fs.innerHTML = `
        <div class="range-head"><legend>${cfg.label}</legend><span class="range-val"></span></div>
        <div class="dual">
          <input type="range" min="${min}" max="${max}" step="${cfg.step}" aria-label="${cfg.label} minimum">
          <input type="range" min="${min}" max="${max}" step="${cfg.step}" aria-label="${cfg.label} maximum">
        </div>`;
      const [lo, hi] = fs.querySelectorAll('input');
      const onInput = e => {
        let a = Number(lo.value);
        let b = Number(hi.value);
        if (a > b) {
          if (e.target === lo) { a = b; lo.value = a; } else { b = a; hi.value = b; }
        }
        state.ranges[cfg.key] = [roundTo(a, cfg.step), roundTo(b, cfg.step)];
        updateRangeUi(cfg);
        scheduleApply();
      };
      lo.addEventListener('input', onInput);
      hi.addEventListener('input', onInput);
      box.append(fs);
    });

    // Units
    document.querySelectorAll('[data-unit]').forEach(btn => btn.addEventListener('click', () => {
      state.unit = btn.dataset.unit;
      applyFilters();
    }));

    // Sort select
    const sortSel = $('#sort');
    SORTS.forEach(s => sortSel.append(new Option(s.label, s.key)));
    sortSel.addEventListener('change', () => { state.sort = sortSel.value; applyFilters(); });
    $('#sortDir').addEventListener('click', () => { state.dir = state.dir === 'asc' ? 'desc' : 'asc'; applyFilters(); });

    // Search
    const q = $('#q');
    q.addEventListener('input', () => { state.q = q.value.trim(); scheduleApply(); });

    // Reset
    document.querySelectorAll('#reset, [data-reset]').forEach(b => b.addEventListener('click', resetFilters));
  }

  function toggle(set, value) {
    if (set.has(value)) set.delete(value); else set.add(value);
    applyFilters();
  }

  function resetFilters() {
    state.q = '';
    state.brands.clear();
    state.cats.clear();
    state.ranges = {};
    applyFilters();
  }

  let applyTimer;
  function scheduleApply() {
    clearTimeout(applyTimer);
    applyTimer = setTimeout(applyFilters, 120);
  }

  function updateRangeUi(cfg) {
    const fs = document.querySelector(`[data-range="${cfg.key}"]`);
    const [min, max] = bounds[cfg.key];
    const [a, b] = state.ranges[cfg.key] || [min, max];
    const [lo, hi] = fs.querySelectorAll('input');
    if (Number(lo.value) !== a) lo.value = a;
    if (Number(hi.value) !== b) hi.value = b;
    const pct = v => `${((v - min) / (max - min || 1)) * 100}%`;
    const dual = fs.querySelector('.dual');
    dual.style.setProperty('--a', pct(a));
    dual.style.setProperty('--b', pct(b));
    const label = fs.querySelector('.range-val');
    const unit = cfg.diameter ? ` ${unitLabel()}` : '';
    label.textContent = `${rangeFmt(cfg, a)} – ${rangeFmt(cfg, b)}${unit}`;
    label.classList.toggle('active', !!activeRange(cfg.key));
  }

  function updateFilterUi() {
    const q = $('#q');
    if (document.activeElement !== q && q.value.trim() !== state.q) q.value = state.q;
    document.querySelectorAll('[data-cat]').forEach(b => b.setAttribute('aria-pressed', state.cats.has(b.dataset.cat)));
    document.querySelectorAll('[data-brand]').forEach(b => b.setAttribute('aria-pressed', state.brands.has(b.dataset.brand)));
    document.querySelectorAll('[data-unit]').forEach(b => b.setAttribute('aria-checked', b.dataset.unit === state.unit));
    RANGES.forEach(updateRangeUi);
    $('#sort').value = state.sort;
    $('#sortDir').dataset.dir = state.dir;
    $('#sortDir').setAttribute('aria-label', state.dir === 'asc' ? 'Ascending order, switch to descending' : 'Descending order, switch to ascending');

    const active = state.brands.size + state.cats.size + RANGES.filter(c => activeRange(c.key)).length;
    const badge = $('#filterBadge');
    badge.hidden = active === 0;
    badge.textContent = active;
  }

  // ---------- Rendering ----------
  function straightnessHtml(values) {
    if (!values.length) return '<span class="muted">–</span>';
    return values.map(v => {
      const cls = v <= 0.0015 ? 'good' : v <= 0.003 ? 'mid' : 'low';
      return `<span class="pill ${cls}">±${trimZeros(v.toFixed(4))}</span>`;
    }).join('');
  }

  function categoriesHtml(cats) {
    return `<span class="cats">${cats.map(c => `<span title="${CATEGORIES[c].label}" role="img" aria-label="${CATEGORIES[c].label}">${icon(CATEGORIES[c].icon)}</span>`).join('')}</span>`;
  }

  function colorsHtml(colors) {
    return `<span class="swatches">${colors.map(c => {
      const img = SWATCH_IMAGES[c];
      const style = img ? `background-image:url('img/${encodeURIComponent(img)}.jfif')` : `background:${SWATCH_COLORS[c] || c}`;
      return `<span class="swatch" style="${esc(style)}" title="${esc(c)}"></span>`;
    }).join('')}</span>`;
  }

  function linkHtml(r) {
    if (!r.link) return '';
    return `<a class="ext" href="${esc(r.link)}" target="_blank" rel="noopener" title="Manufacturer page" aria-label="${esc(r.model)} on the manufacturer's website">${icon('<path d="M14 4h6v6"/><path d="M20 4 10 14"/><path d="M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"/>')}</a>`;
  }

  const spineText = r => esc(r._spine !== undefined ? r._spine : r.spine ?? '–');
  const gpiText = r => (isNum(r.weight) ? r.weight.toFixed(1) : '–');
  const dia = v => fmtDiameter(v) || '–';
  const tolText = r => (isNum(r.weight_tolerance) ? `±${r.weight_tolerance} gr` : '–');
  const lenText = r => (isNum(r.length) ? `${r.length}"` : '–');

  const TABLE_COLS = [
    { label: 'Model', sort: 'model' },
    { label: 'Brand', sort: 'maker' },
    { label: 'Spine', sort: 'spine', num: true },
    { label: 'GPI', sort: 'weight', num: true },
    { label: 'I.D.', sort: 'inner_diameter', num: true, unit: true },
    { label: 'O.D.', sort: 'outer_diameter', num: true, unit: true },
    { label: 'Straightness', sort: 'straightness' },
    { label: 'Weight tol.', sort: 'weight_tolerance', num: true },
    { label: 'Length', sort: 'length', num: true },
    { label: 'Use · Finish' },
  ];

  function tableShell() {
    const ths = TABLE_COLS.map(c => {
      const cls = c.num ? ' class="num"' : '';
      const label = c.unit ? `${c.label} <span class="sub">(${unitLabel()})</span>` : c.label;
      if (!c.sort) return `<th${cls}>${label}</th>`;
      const sorted = state.sort === c.sort ? ` aria-sort="${state.dir === 'asc' ? 'ascending' : 'descending'}"` : '';
      return `<th${cls}${sorted}><button type="button" data-sort="${c.sort}">${label}</button></th>`;
    }).join('');
    const wrap = el('div', { class: 'table-wrap' }, `<table><thead><tr>${ths}</tr></thead><tbody></tbody></table>`);
    wrap.querySelectorAll('[data-sort]').forEach(b => b.addEventListener('click', () => {
      const key = b.dataset.sort;
      if (state.sort === key) state.dir = state.dir === 'asc' ? 'desc' : 'asc';
      else { state.sort = key; state.dir = 'asc'; }
      applyFilters();
    }));
    return wrap;
  }

  function tableRow(r) {
    return `<tr>
      <td class="model">${esc(r.model)}</td>
      <td>${esc(r.maker)}</td>
      <td class="num">${spineText(r)}</td>
      <td class="num">${gpiText(r)}</td>
      <td class="num">${dia(r.inner_diameter)}</td>
      <td class="num">${dia(r.outer_diameter)}</td>
      <td>${straightnessHtml(r._straightness)}</td>
      <td class="num">${tolText(r)}</td>
      <td class="num">${lenText(r)}</td>
      <td><span class="info">${categoriesHtml(r._cats)}${colorsHtml(r._colors)}${linkHtml(r)}</span></td>
    </tr>`;
  }

  // On mobile, specs are grouped into one card per model.
  function groupRows(list) {
    const groups = new Map();
    list.forEach(r => {
      if (!groups.has(r._group)) groups.set(r._group, []);
      groups.get(r._group).push(r);
    });
    return [...groups.values()];
  }

  function card(specs) {
    const r = specs[0];
    const hasId = specs.some(s => isNum(s.inner_diameter));
    const hasLen = specs.some(s => isNum(s.length));
    const straight = [...new Set(specs.flatMap(s => s._straightness))].sort((a, b) => a - b);
    const tol = [...new Set(specs.map(s => s.weight_tolerance).filter(isNum))];
    const meta = [
      r._cats.length ? categoriesHtml(r._cats) : '',
      r._colors.length ? colorsHtml(r._colors) : '',
      straight.length ? `<span>Straightness ${straightnessHtml(straight)}</span>` : '',
      tol.length ? `<span>Weight <b>±${tol.join('/')} gr</b></span>` : '',
    ].filter(Boolean).join('');
    const unit = unitLabel();
    return `<article class="card">
      <div class="card-head">
        <div class="card-title"><h3>${esc(r.model)}</h3><p>${esc(r.maker)}</p></div>
        ${linkHtml(r)}
      </div>
      ${meta ? `<div class="card-meta">${meta}</div>` : ''}
      <table>
        <thead><tr>
          <th>Spine</th><th class="num">GPI</th>${hasId ? `<th class="num">I.D. ${unit}</th>` : ''}<th class="num">O.D. ${unit}</th>${hasLen ? '<th class="num">Length</th>' : ''}
        </tr></thead>
        <tbody>${specs.map(s => `<tr>
          <td class="spine">${spineText(s)}</td>
          <td class="num">${gpiText(s)}</td>
          ${hasId ? `<td class="num">${dia(s.inner_diameter)}</td>` : ''}
          <td class="num">${dia(s.outer_diameter)}</td>
          ${hasLen ? `<td class="num">${lenText(s)}</td>` : ''}
        </tr>`).join('')}</tbody>
      </table>
    </article>`;
  }

  let groups = [];

  function render(reset) {
    const out = $('#output');
    const mobile = mobileQuery.matches;
    if (reset) {
      out.innerHTML = '';
      renderedCount = 0;
      groups = mobile ? groupRows(filtered) : [];
      out.append(mobile ? el('div', { class: 'cards' }) : tableShell());
    }
    const total = mobile ? groups.length : filtered.length;
    const next = Math.min(total, renderedCount + (mobile ? MOBILE_PAGE : DESKTOP_PAGE));
    if (next > renderedCount) {
      const html = mobile
        ? groups.slice(renderedCount, next).map(card).join('')
        : filtered.slice(renderedCount, next).map(tableRow).join('');
      (mobile ? out.querySelector('.cards') : out.querySelector('tbody')).insertAdjacentHTML('beforeend', html);
      renderedCount = next;
    }

    const models = new Set(filtered.map(r => r._group)).size;
    $('#count').innerHTML = `<strong>${filtered.length}</strong> arrow${filtered.length === 1 ? '' : 's'} · ${models} model${models === 1 ? '' : 's'}`;
    $('#empty').hidden = filtered.length > 0;
    out.hidden = filtered.length === 0;
  }

  // Infinite scroll: render the next page when the sentinel comes into view.
  function setupInfiniteScroll() {
    const io = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) render(false);
    }, { rootMargin: '600px' });
    io.observe($('#sentinel'));
    // The desktop table scrolls inside its own box: watch that scroll too.
    $('#output').addEventListener('scroll', e => {
      const t = e.target;
      if (t.classList && t.classList.contains('table-wrap') && t.scrollTop + t.clientHeight > t.scrollHeight - 600) render(false);
    }, true);
  }

  // ---------- Mobile filter drawer ----------
  function setupDrawer() {
    const panel = $('#filters');
    const backdrop = $('#backdrop');
    const openBtn = $('#openFilters');
    const open = () => {
      panel.classList.add('open');
      backdrop.hidden = false;
      openBtn.setAttribute('aria-expanded', 'true');
      document.body.style.overflow = 'hidden';
    };
    const close = () => {
      panel.classList.remove('open');
      backdrop.hidden = true;
      openBtn.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
    };
    openBtn.addEventListener('click', open);
    $('#closeFilters').addEventListener('click', close);
    $('#applyFilters').addEventListener('click', () => { close(); window.scrollTo({ top: 0 }); });
    backdrop.addEventListener('click', close);
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && panel.classList.contains('open')) close(); });
  }

  // ---------- Boot ----------
  async function init() {
    setupDrawer();
    try {
      await load();
    } catch (err) {
      console.error(err);
      $('#loading').innerHTML = '<p>Could not load the arrow database. Please try again later.</p>';
      $('#count').textContent = '';
      return;
    }
    computeBounds();
    readHash();
    buildFilters();
    $('#loading').hidden = true;
    setupInfiniteScroll();
    mobileQuery.addEventListener('change', () => render(true));
    window.addEventListener('hashchange', () => { readHash(); applyFilters(); });
    applyFilters();
  }

  init();
})();
