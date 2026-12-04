/*
 * Football rivalries — application code.
 * DATASETS is defined by the data script that is inlined just before this one.
 */
(function () {
  'use strict';

  /* ===================================================================
     1. CONSTANTS AND STATE
     =================================================================== */
  const TYPES = {
    derby:    { color: '#ff6b6b' },
    historic: { color: '#ffc857' },
    modern:   { color: '#4cc9f0' }
  };
  const TYPE_KEYS = ['derby', 'historic', 'modern'];
  const DEFAULT_LABELS = { derby: 'Local derby', historic: 'Historic', modern: 'Modern' };

  const state = {
    minW: 3,
    types: { derby: true, historic: true, modern: true },
    selected: null,      // null | {type:'club', id} | {type:'link', id}
    hoverNode: null,
    hoverLink: null,
    layout: 'force'
  };
  let ds = null;                 // current dataset
  let nodes = [], links = [];    // graph model, rebuilt when the dataset changes
  let nodeById = {}, nodeEls = {}, linkEls = [];
  let visible = [];              // links that pass the current filters
  let size = { w: 900, h: 600 };
  let u = 1;                     // drawing scale, so the graph stays legible in a small pane
  const T = { x: 0, y: 0, k: 1 }; // view transform
  let userMoved = false;
  let epoch = 0;                 // bumped on every dataset switch to cancel running animations

  /* ===================================================================
     2. GRAPH MODEL
     =================================================================== */
  function buildGraph(key) {
    ds = DATASETS.find(d => d.key === key) || DATASETS[0];
    nodes = ds.nodes.map(c => Object.assign({}, c, { total: 0, degree: 0, x: 0, y: 0, vx: 0, vy: 0, pinned: false, nation: !!ds.nation }));
    nodeById = {};
    nodes.forEach(n => { nodeById[n.id] = n; });
    links = ds.links.map((r, i) => {
      const s = nodeById[r.a], t = nodeById[r.b];
      if (!s || !t) throw new Error('Unknown team in rivalry: ' + r.a + ' v ' + r.b);
      s.total += r.w; t.total += r.w; s.degree++; t.degree++;
      return { id: i, source: s, target: t, weight: r.w, type: r.type, name: r.name || '', note: r.note };
    });
    nodes.forEach(n => { n.baseR = 17 + n.total * 0.16; n.r = n.baseR; });
    nodes.forEach(n => {
      const look = clubLook[n.club || fold(n.full)] || {};
      n.pattern = look.pattern; n.pc = look.pc; n.logo = look.logo;
    });
  }

  /* ===================================================================
     3. SCALES AND WORDING
     =================================================================== */
  const widthFor   = w => 0.5 + 0.105 * w * w;            // edge thickness: 3 -> 1.4px, 10 -> 11px
  const opacityFor = w => (0.20 + 0.055 * w).toFixed(3);  // edge opacity: 3 -> .37, 10 -> .75
  const fontFor    = r => Math.max(9, Math.min(13, r * 0.42)).toFixed(1);

  const typeLabel = t => (ds.typeLabels && ds.typeLabels[t]) || DEFAULT_LABELS[t];
  const orphanLabel = () => !ds.rivalScope ? 'no league rivals' : (ds.unit === 'club' ? 'no rival in the list' : 'no rival in the top 30');
  const noRivalText = () => ds.noRival || 'No rival in the league this season';
  const outsideLabel = () => ds.outsideLabel || 'Outside the league';
  const rankLabel = n => {
    if (n.rank === undefined) return esc(n.region);
    const s = n.rank % 10 === 1 && n.rank % 100 !== 11 ? 'st' : n.rank % 10 === 2 && n.rank % 100 !== 12 ? 'nd' : n.rank % 10 === 3 && n.rank % 100 !== 13 ? 'rd' : 'th';
    return n.rank + s + ' · ' + esc(ds.season);
  };

  /* ===================================================================
     4. DOM
     =================================================================== */
  const SVGNS = 'http://www.w3.org/2000/svg';
  const $ = s => document.querySelector(s);
  function S(tag, attrs, parent) {
    const e = document.createElementNS(SVGNS, tag);
    if (attrs) for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  // emblem of a team: its flag for a national team, a crest in the club's colours for a club
  let emblemSeq = 0;
  const SHIELD = 'M3 2.5H37V21C37 32.5 29.5 39.5 20 43.5C10.5 39.5 3 32.5 3 21Z';
  const rect = (x, y, w, h, fill) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + fill + '"/>';
  const luminance = c => {
    const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(c);
    return m ? (0.2126 * parseInt(m[1], 16) + 0.7152 * parseInt(m[2], 16) + 0.0722 * parseInt(m[3], 16)) / 255 : 0;
  };
  const contrast = (a, b) => { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const inkOn = (band, ink) => [ink, '#111111', '#ffffff'].reduce((best, c) => contrast(c, band) > contrast(best, band) ? c : best);

  // a shield in the club's colours: an optional kit pattern (stripes, hoops, halves, sash, band, belt) and the code on a band
  function crestSvg(n) {
    const id = 'crestClip' + (++emblemSeq), pc = n.pc || n.ring, p = n.pattern || 'plain';
    let art = '';
    if (p === 'stripes') art = rect(3, 0, 6, 46, pc) + rect(15, 0, 6, 46, pc) + rect(27, 0, 6, 46, pc);
    else if (p === 'hoops') art = rect(0, 5, 40, 6, pc) + rect(0, 17, 40, 6, pc) + rect(0, 29, 40, 6, pc);
    else if (p === 'halves') art = rect(20, 0, 20, 46, pc);
    else if (p === 'sash') art = '<path d="M-7.43-2.94L-.57-8.66L47.43 48.94L40.57 54.66Z" fill="' + pc + '"/>';
    else if (p === 'band') art = rect(14.4, 0, 11.2, 46, '#ffffff') + rect(16, 0, 8, 46, pc);
    const band = p === 'belt' ? pc : n.color;
    const edges = p === 'belt' ? '' : rect(0, 16.5, 40, 1, n.ring) + rect(0, 26.5, 40, 1, n.ring);
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 46" aria-hidden="true" focusable="false">' +
      '<clipPath id="' + id + '"><path d="' + SHIELD + '"/></clipPath>' +
      '<path d="' + SHIELD + '" fill="none" stroke="rgba(255,255,255,.32)" stroke-width="4.6"/>' +
      '<g clip-path="url(#' + id + ')">' + rect(0, 0, 40, 46, n.color) + art + rect(0, 16.5, 40, 11, band) + edges + '</g>' +
      '<path d="' + SHIELD + '" fill="none" stroke="' + n.ring + '" stroke-width="2.4"/>' +
      '<text x="20" y="22.3" text-anchor="middle" dominant-baseline="central" font-size="11.5" font-weight="800" fill="' + inkOn(band, n.ink) + '">' + esc(n.id) + '</text></svg>';
  }
  function emblemHtml(n, size) {
    if (n.logo) return '<img class="emblem ' + size + '" src="' + esc(n.logo) + '" alt="">';
    const flag = n.nation ? FLAGS[n.id] : null;
    if (flag) return '<span class="emblem flag ' + size + '" style="width:calc(var(--e) * ' + (+(/viewBox="0 0 (\d+) 40"/.exec(flag) || [0, 60])[1] / 40).toFixed(3) + ')">' + flag + '</span>';
    return '<span class="emblem crest ' + size + '" style="width:calc(var(--e) * 0.87)">' + crestSvg(n) + '</span>';
  }
  const badgeHtml = t => '<span class="badge ' + t + '">' + typeLabel(t) + '</span>';
  const pairName = l => l.source.name + ' v ' + l.target.name;

  const svg = $('#graph');
  const stage = $('#stage');
  const tip = $('#tip');
  const panelBody = $('#panelBody');
  const teamSearch = $('#teamSearch'), teamList = $('#teamList'), teamClear = $('#teamClear');
  const tabsEl = $('#dsTabs');

  const defs = S('defs', null, svg);
  const shadow = S('filter', { id: 'shadow', x: '-35%', y: '-35%', width: '170%', height: '170%' }, defs);
  S('feDropShadow', { dx: 0, dy: 2, stdDeviation: 3, 'flood-color': '#000', 'flood-opacity': 0.55 }, shadow);
  const vp = S('g', { class: 'viewport' }, svg);
  const gMap = S('g', { class: 'map' }, vp);              // country outlines, only shown in the Geography layout
  const mapLand = S('path', { class: 'land' }, gMap), mapDetail = S('path', { class: 'land' }, gMap), mapHome = S('path', { class: 'home' }, gMap);
  const gLinks = S('g', { class: 'links' }, vp);
  const gNodes = S('g', { class: 'nodes' }, vp);
  const gLLabels = S('g', { class: 'llabels' }, vp);   // above the nodes so intensity badges are never hidden

  function buildElements() {
    gLinks.textContent = ''; gNodes.textContent = ''; gLLabels.textContent = '';
    // edges: thin first so the big rivalries are drawn on top
    linkEls = new Array(links.length);
    links.slice().sort((p, q) => p.weight - q.weight).forEach(l => {
      const g = S('g', { class: 'link' }, gLinks);
      const hit = S('line', { class: 'hit' }, g);
      const vis = S('line', { class: 'vis', stroke: TYPES[l.type].color, 'stroke-width': widthFor(l.weight).toFixed(2) }, g);
      vis.style.setProperty('--o', opacityFor(l.weight));
      const lg = S('g', { class: 'llabel' }, gLLabels);
      S('rect', { class: 'bg', x: -10, y: -8, width: 20, height: 16, rx: 7 }, lg);
      const num = S('text', { class: 'num', 'text-anchor': 'middle', dy: '0.35em' }, lg);
      num.textContent = l.weight;
      linkEls[l.id] = { g, hit, vis, lg };
      bindLink(l, g);
    });

    nodeEls = {};
    nodes.forEach(n => {
      const g = S('g', { class: 'node', tabindex: 0, role: 'button', 'aria-label': n.full + ': ' + n.degree + (n.degree === 1 ? ' rivalry' : ' rivalries') }, gNodes);
      const halo = S('circle', { class: 'halo', r: n.r + 5 }, g);
      const dot = S('circle', { class: 'dot', r: n.r, fill: n.color, stroke: n.ring }, g);
      const code = S('text', { class: 'code', fill: n.ink, 'font-size': fontFor(n.r), dy: '0.36em' }, g);
      code.textContent = n.id;
      const name = S('text', { class: 'name', y: n.r + 14 }, g);
      name.textContent = n.name;
      let sub = null;
      if (n.degree === 0) {
        sub = S('text', { class: 'sub', y: n.r + 27 }, g);
        sub.textContent = orphanLabel();
      }
      nodeEls[n.id] = { g, halo, dot, code, name, sub };
      bindNode(n, g);
    });
  }

  // legend: sample thicknesses use the same scale as the graph
  function buildLegend() {
    const lg = $('#lgScale');
    lg.textContent = '';
    [10, 8, 6, 4, 3].forEach((v, i) => {
      const x = 4 + i * 45;
      S('line', { x1: x + 3, y1: 12, x2: x + 17, y2: 12, stroke: '#c9d4ea', 'stroke-opacity': opacityFor(v), 'stroke-width': (widthFor(v) * u).toFixed(2), 'stroke-linecap': 'round' }, lg);
      const t = S('text', { x: x + 26, y: 16, fill: '#94a3c0', 'font-size': 11 }, lg);
      t.textContent = v;
    });
  }

  // competition tabs and the team search index are built once, from all datasets
  let allTeams = [], clubLook = {};
  function buildPickers() {
    tabsEl.innerHTML = DATASETS.map(d => '<button class="tab" data-key="' + d.key + '" aria-pressed="false">' + esc(d.tab) + '</button>').join('');
    allTeams = [];
    DATASETS.forEach(d => {
      const totals = {};
      d.links.forEach(l => { totals[l.a] = (totals[l.a] || 0) + l.w; totals[l.b] = (totals[l.b] || 0) + l.w; });
      const list = d.nodes.slice();
      if (list[0].rank !== undefined) list.sort((a, b) => a.rank - b.rank); else list.sort((a, b) => a.full.localeCompare(b.full));
      list.forEach(n => allTeams.push({
        key: d.key, tab: d.tab, id: n.id, full: n.full, region: n.region, color: n.color, ring: n.ring, rank: n.rank, total: totals[n.id] || 0,
        nation: !!d.nation, pattern: n.pattern, pc: n.pc, logo: n.logo,
        club: n.club || fold(n.full),                 // the same club has the same full name in every competition
        own: [n.full, n.name].concat(n.aka || [])
      }));
    });
    // a club that appears in several competitions can be found by every name it has in any of them
    const byClub = {};
    allTeams.forEach(t => { (byClub[t.club] = byClub[t.club] || []).push(t); });
    allTeams.forEach(t => {
      const names = new Set();
      byClub[t.club].forEach(o => o.own.forEach(nm => names.add(fold(nm))));
      t.names = Array.from(names);
      t.hay = fold([t.full, t.name, t.id, t.region, t.tab].concat(t.aka || [], t.names).join(' '));
    });
    // and it looks the same in each of them: the crest pattern and any logo are shared
    clubLook = {};
    Object.keys(byClub).forEach(c => {
      const styled = byClub[c].find(t => t.pattern), logo = byClub[c].find(t => t.logo);
      clubLook[c] = { pattern: styled && styled.pattern, pc: styled && styled.pc, logo: logo && logo.logo };
    });
  }

  function refreshDatasetUi() {
    document.title = ds.title + ' · Football rivalries';
    $('#subtitle').textContent = ds.tab + ' · ' + ds.season + ' · ' + nodes.length + ' ' + ds.unitPlural + ' · ' + links.length + ' rivalries · thicker edge = bigger rivalry';
    svg.setAttribute('aria-label', 'Network graph of ' + ds.tab + ' ' + ds.unitPlural + ' linked by rivalries. Select a team for a text list of its rivalries.');
    TYPE_KEYS.forEach(t => {
      document.querySelectorAll('.chip[data-type="' + t + '"] span').forEach(e => { e.textContent = typeLabel(t); });
      document.querySelectorAll('.lg-row[data-type="' + t + '"] span').forEach(e => { e.textContent = typeLabel(t); });
    });
    tabsEl.querySelectorAll('.tab').forEach(b => {
      const on = b.dataset.key === ds.key;
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
    });
  }

  /* ---- team search: type part of a name, a three-letter code, a city or a competition to find any team ---- */
  let comboOpen = false, comboClubs = [], comboIndex = -1, comboPick = 0;
  const FOLD = { 'ß': 'ss', 'ø': 'o', 'ł': 'l', 'đ': 'd', 'æ': 'ae', 'œ': 'oe', '&': 'and', '’': "'", '‘': "'", '–': '-', '—': '-' };
  const foldChar = c => FOLD[c] || c.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const fold = s => Array.from(String(s), foldChar).join('');          // "São Paulo" -> "sao paulo", "Köln" -> "koln"

  // the box shows the selected team, or is empty when nothing is selected
  function syncSearch() {
    const sel = state.selected && state.selected.type === 'club' ? nodeById[state.selected.id] : null;
    teamSearch.value = sel ? sel.full : '';
    teamClear.hidden = !teamSearch.value;
  }

  // how well a name fits the query: exact, then a prefix, then a whole phrase, then an abbreviation
  function nameScore(f, tokens, whole) {
    if (f === whole) return 100;
    if (f.startsWith(whole)) return 60;
    if (f.includes(whole)) return 45;
    return abbreviates(f.split(/[^a-z0-9]+/).filter(Boolean), tokens) ? 40 : 0;
  }
  // "man u" abbreviates "Manchester United", "man c" does not
  function abbreviates(words, tokens) {
    let from = 0;
    for (const tok of tokens) {
      let k = from;
      while (k < words.length && !words[k].startsWith(tok)) k++;
      if (k === words.length) return false;
      from = k + 1;
    }
    return true;
  }

  // clubs that match, best first; each one comes with every competition it appears in
  function searchTeams(q) {
    const tokens = fold(q).split(/\s+/).filter(Boolean);
    const byClub = new Map();
    if (!tokens.length) {
      // nothing typed: the teams of the competition on screen, in its own order
      allTeams.forEach(t => {
        if (t.key !== ds.key) return;
        const g = byClub.get(t.club);
        if (g) g.entries.push(t); else byClub.set(t.club, { s: 0, entries: [t] });
      });
      byClub.forEach(g => { allTeams.forEach(t => { if (t.club === g.entries[0].club && t.key !== ds.key) g.entries.push(t); }); });
    } else {
      const whole = tokens.join(' ');
      allTeams.forEach(t => {
        let pos = Infinity;
        for (const tok of tokens) { const i = t.hay.indexOf(tok); if (i < 0) return; if (i < pos) pos = i; }
        let best = 0;
        t.names.forEach(f => { const v = nameScore(f, tokens, whole); if (v > best) best = v; });
        const s = best - Math.min(pos, 80) * 0.25 + (t.key === ds.key ? 6 : 0);     // a tie goes to the competition on screen
        const g = byClub.get(t.club);
        if (g) { g.entries.push(t); if (s > g.s) g.s = s; } else byClub.set(t.club, { s, entries: [t] });
      });
    }
    const clubs = Array.from(byClub.values());
    // inside a club: the competition on screen, then the domestic league before the world list, then the bigger rivalries
    clubs.forEach(g => g.entries.sort((p, q) => (q.key === ds.key) - (p.key === ds.key) || (p.key === 'world') - (q.key === 'world') || q.total - p.total || p.key.localeCompare(q.key)));
    if (tokens.length) clubs.sort((p, q) => q.s - p.s || q.entries[0].total - p.entries[0].total || p.entries[0].full.localeCompare(q.entries[0].full));
    return { clubs, total: clubs.length, tokens };
  }

  // bold the letters that matched, keeping the accents of the real name
  function highlight(text, tokens) {
    let f = ''; const map = [];
    for (let i = 0; i < text.length; i++) { const c = foldChar(text[i]); for (let k = 0; k < c.length; k++) map.push(i); f += c; }
    const on = new Array(text.length).fill(false);
    tokens.forEach(tok => {
      if (!tok) return;
      for (let at = f.indexOf(tok); at !== -1; at = f.indexOf(tok, at + tok.length)) {
        for (let j = map[at]; j <= map[at + tok.length - 1]; j++) on[j] = true;
      }
    });
    let out = '', i = 0;
    while (i < text.length) {
      let j = i;
      while (j < text.length && on[j] === on[i]) j++;
      out += on[i] ? '<mark>' + esc(text.slice(i, j)) + '</mark>' : esc(text.slice(i, j));
      i = j;
    }
    return out;
  }

  function renderCombo(q) {
    const res = searchTeams(q);
    comboClubs = res.clubs;
    let html = comboClubs.map((g, ci) => {
      const t = g.entries[0];
      const browse = !res.tokens.length;                      // the competition on screen needs no button, only the others do
      return '<li role="option" id="teamOpt' + ci + '" data-c="' + ci + '" aria-selected="false" aria-label="' + esc(t.full + ': ' + g.entries.map(e => e.tab).join(', ')) + '">' +
        emblemHtml(t, 'e-s') + '<span class="nm">' + highlight(t.full, res.tokens) + '</span>' +
        '<span class="pills">' + g.entries.map((e, ei) => browse && ei === 0 ? '' : '<span class="pill" data-e="' + ei + '" data-key="' + e.key + '">' + esc(e.tab) + (e.rank !== undefined ? ' <i>#' + e.rank + '</i>' : '') + '</span>').join('') + '</span></li>';
    }).join('');
    if (!comboClubs.length) html = '<li class="hint">No team matches “' + esc(q.trim()) + '”</li>';
    else if (res.total > comboClubs.length) html += '<li class="hint">' + comboClubs.length + ' of ' + res.total + ' matches: keep typing</li>';
    else if (!res.tokens.length) html += '<li class="hint">Type to search all ' + allTeams.length + ' teams</li>';
    teamList.innerHTML = html;
    comboIndex = comboClubs.length ? 0 : -1; comboPick = 0;
    markCombo();
  }
  function markCombo() {
    let cur = null;
    teamList.querySelectorAll('li[data-c]').forEach(li => {
      const on = +li.dataset.c === comboIndex;
      li.setAttribute('aria-selected', on); li.classList.toggle('over', on);
      li.querySelectorAll('.pill').forEach(pl => pl.classList.toggle('over', on && +pl.dataset.e === comboPick));
      if (on) cur = li;
    });
    if (cur) {
      teamSearch.setAttribute('aria-activedescendant', cur.id);
      const top = cur.offsetTop, bottom = top + cur.offsetHeight;
      if (top < teamList.scrollTop) teamList.scrollTop = top;
      else if (bottom > teamList.scrollTop + teamList.clientHeight) teamList.scrollTop = bottom - teamList.clientHeight;
    } else teamSearch.removeAttribute('aria-activedescendant');
  }
  function openCombo(q) {
    renderCombo(q === undefined ? teamSearch.value : q);
    comboOpen = true; teamList.hidden = false; teamSearch.setAttribute('aria-expanded', 'true');
  }
  function closeCombo() {
    if (!comboOpen) return;
    comboOpen = false; teamList.hidden = true; teamSearch.setAttribute('aria-expanded', 'false');
    teamSearch.removeAttribute('aria-activedescendant');
  }
  function pickTeam(t) {
    closeCombo();
    if (t.key !== ds.key) switchDataset(t.key);                    // a team from another competition switches to it
    selectClub(t.id);
    teamSearch.blur();
  }

  /* ===================================================================
     5. FILTERS
     =================================================================== */
  const isVisible = l => l.weight >= state.minW && state.types[l.type];
  function refreshVisible() {
    visible = links.filter(isVisible);
    links.forEach(l => linkEls[l.id].g.classList.toggle('hidden', !isVisible(l)));
    const linked = new Set();
    visible.forEach(l => { linked.add(l.source.id); linked.add(l.target.id); });
    nodes.forEach(n => nodeEls[n.id].g.classList.toggle('orphan', !linked.has(n.id)));
    // a pinned rivalry that the filter has just hidden can no longer be shown
    if (state.selected && state.selected.type === 'link' && !isVisible(links[state.selected.id])) {
      state.selected = null; state.hoverLink = null; syncSearch();
      renderPanel();
    }
  }

  /* ===================================================================
     6. FORCE SIMULATION (small, dependency-free)
     =================================================================== */
  let seed = 12345;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const jitter = () => rnd() - 0.5;

  function simulate(alpha, cfg, linkSet) {
    const n = nodes;
    for (let i = 0; i < n.length; i++) {
      const a = n[i];
      const tx = cfg.targets ? cfg.targets[a.id].x : cfg.cx;
      const ty = cfg.targets ? cfg.targets[a.id].y : cfg.cy;
      a.vx += (tx - a.x) * cfg.xK * alpha;
      a.vy += (ty - a.y) * cfg.yK * alpha;
    }
    if (cfg.charge) {
      for (let i = 0; i < n.length; i++) {
        const a = n[i];
        for (let j = i + 1; j < n.length; j++) {
          const b = n[j];
          let dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy;
          if (d2 < 1) { dx = jitter(); dy = jitter(); d2 = dx * dx + dy * dy + 1; }
          const k = cfg.charge * alpha / d2;
          a.vx += dx * k; a.vy += dy * k; b.vx -= dx * k; b.vy -= dy * k;
        }
      }
    }
    if (linkSet) {
      for (let i = 0; i < linkSet.length; i++) {
        const l = linkSet[i], a = l.source, b = l.target;
        const dx = b.x - a.x + jitter() * 0.01, dy = b.y - a.y + jitter() * 0.01;
        const d = Math.sqrt(dx * dx + dy * dy) || 1;
        const rest = a.r + b.r + cfg.gap + (10 - l.weight) * cfg.gapPerW;
        const k = (d - rest) / d * alpha * (0.08 + 0.04 * l.weight);
        const bias = a.degree / (a.degree + b.degree);
        a.vx += dx * k * bias; a.vy += dy * k * bias;
        b.vx -= dx * k * (1 - bias); b.vy -= dy * k * (1 - bias);
      }
    }
    for (let i = 0; i < n.length; i++) {
      const a = n[i];
      if (a.pinned) { a.vx = a.vy = 0; continue; }
      a.vx *= 0.6; a.vy *= 0.6;
      a.x += a.vx; a.y += a.vy;
    }
    for (let it = 0; it < cfg.collideIters; it++) {
      for (let i = 1; i < n.length; i++) {
        for (let j = 0; j < i; j++) {
          const a = n[i], b = n[j];
          let dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy;
          const min = a.r + b.r + cfg.collidePad;
          if (d2 >= min * min) continue;
          if (d2 < 0.01) { dx = jitter(); dy = jitter(); d2 = dx * dx + dy * dy + 0.01; }
          const d = Math.sqrt(d2), push = (min - d) / d;
          const sa = a.pinned ? 0 : (b.pinned ? 1 : 0.5), sb = b.pinned ? 0 : (a.pinned ? 1 : 0.5);
          a.x -= dx * push * sa; a.y -= dy * push * sa;
          b.x += dx * push * sb; b.y += dy * push * sb;
        }
      }
    }
  }

  function forceCfg() {
    // bigger graphs are packed a little tighter so they still fit the window
    const dens = Math.sqrt(20 / Math.max(12, nodes.length));
    return { cx: size.w / 2, cy: size.h / 2, xK: 0.09, yK: 0.13, charge: -1400 * u * u * dens, gap: 58 * u * Math.sqrt(dens), gapPerW: 10 * u * Math.sqrt(dens), collidePad: 24 * u, collideIters: 2 };
  }

  let alpha = 0, raf = 0, pendingFit = false;
  function kick(a, fitAfter) {
    if (fitAfter) pendingFit = true;
    if (state.layout !== 'force') return;
    alpha = Math.max(alpha, a);
    if (!raf) raf = requestAnimationFrame(frame);
  }
  function frame() {
    raf = 0;
    const cfg = forceCfg();
    for (let i = 0; i < 2; i++) { simulate(alpha, cfg, visible); alpha *= 0.985; }
    renderPositions();
    if (alpha > 0.004 && state.layout === 'force') { raf = requestAnimationFrame(frame); return; }
    if (pendingFit) { pendingFit = false; if (!userMoved) fitView(true); }
  }
  function settle() {
    const cfg = forceCfg();
    let a = 1;
    for (let i = 0; i < 420; i++) { simulate(a, cfg, visible); a *= 0.9772; }
  }

  // schematic geography: stadium (or capital) latitude/longitude projected into the stage,
  // then relaxed so neighbouring clubs do not sit on top of each other
  function axisScale(vals, span, mix) {
    const lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals);
    const sorted = vals.slice().sort((a, b) => a - b);
    const n = vals.length;
    const rank = sorted.map(v => (sorted.indexOf(v) + sorted.lastIndexOf(v)) / 2 / (n - 1 || 1));   // ties share the middle rank
    return v => {
      const lin = hi > lo ? (v - lo) / (hi - lo) : 0.5;
      if (!mix || v <= lo || v >= hi) return lin * span;      // beyond the teams the map keeps its true proportions
      let a = 0, b = n - 1;
      while (a < b) { const m = (a + b + 1) >> 1; if (sorted[m] <= v) a = m; else b = m - 1; }
      const r = sorted[a] === v ? rank[a] : rank[a] + (v - sorted[a]) / (sorted[a + 1] - sorted[a]) * (rank[a + 1] - rank[a]);
      // world maps: blend in the rank so a dense continent is not squashed into a corner
      return (lin * (1 - mix) + r * mix) * span;
    };
  }
  function geoScales() {
    const padX = 84 * u, padY = 58 * u, mix = ds.geoRank || 0;
    const sx = axisScale(nodes.map(n => n.lon), size.w - 2 * padX, mix);
    const sy = axisScale(nodes.map(n => -n.lat), size.h - 2 * padY, mix);
    return { x: lon => padX + sx(lon), y: lat => padY + sy(-lat) };
  }
  function geoTargets() {
    const sc = geoScales();
    const targets = {};
    nodes.forEach(n => { targets[n.id] = { x: sc.x(n.lon), y: sc.y(n.lat) }; });
    const cfg = { targets, xK: 0.34, yK: 0.34, charge: 0, gap: 0, gapPerW: 0, collidePad: 34 * u, collideIters: 3 };
    for (let i = 0; i < 260; i++) {           // ease the pull to the map position, then let collisions win
      const k = 0.03 + 0.31 * (1 - i / 260);
      cfg.xK = cfg.yK = k;
      simulate(0.7, cfg, null);
    }
    cfg.xK = cfg.yK = 0;
    for (let i = 0; i < 40; i++) simulate(0, cfg, null);
    const relaxed = {};
    nodes.forEach(n => { relaxed[n.id] = { x: n.x, y: n.y }; });
    return relaxed;
  }

  // map outlines: country rings stored as zigzag base-32 digits (see tools/build-map.js)
  const MAP_LAST = '0123456789ABCDEFGHIJKLMNOPQRSTUV', MAP_MORE = 'abcdefghijklmnopqrstuvwxyz!#%()*';
  const mapRings = {};
  function decodeRings(str) {
    if (mapRings[str]) return mapRings[str];
    const rings = [];
    let ring = null, i = 0, x = 0, y = 0;
    const read = () => {
      let u = 0, sh = 1, c;
      while ((c = MAP_MORE.indexOf(str[i])) >= 0) { i++; u += c * sh; sh *= 32; }
      u += LAST_DIGIT(str[i++]) * sh;
      return u % 2 ? -((u + 1) / 2) : u / 2;
    };
    const LAST_DIGIT = c => MAP_LAST.indexOf(c);
    while (i < str.length) {
      if (str[i] === '~') { if (ring && ring.length >= 3) rings.push(ring); ring = null; x = 0; y = 0; i++; continue; }   // each ring starts from 0,0
      x += read(); y += read();
      (ring = ring || []).push([x / 100, y / 100]);
    }
    if (ring && ring.length >= 3) rings.push(ring);
    return (mapRings[str] = rings);
  }
  function mapPath(str, sc) {
    let d = '';
    decodeRings(str).forEach(ring => {
      for (let i = 0; i < ring.length; i++) d += (i ? 'L' : 'M') + sc.x(ring[i][0]).toFixed(1) + ' ' + sc.y(ring[i][1]).toFixed(1);
      d += 'Z';
    });
    return d;
  }
  function buildMap() {
    const region = MAP.regions[ds.key];
    const sc = geoScales();
    mapLand.setAttribute('d', region.land ? mapPath(MAP[region.land] || region.land, sc) : '');
    mapDetail.setAttribute('d', region.detail ? mapPath(MAP[region.detail] || region.detail, sc) : '');
    mapHome.setAttribute('d', region.home ? mapPath(MAP[region.home] || region.home, sc) : '');
  }
  function showMap(on) { svg.classList.toggle('geo', on); }

  /* ===================================================================
     7. RENDER
     =================================================================== */
  function renderPositions() {
    for (let i = 0; i < links.length; i++) {
      const l = links[i], e = linkEls[l.id];
      const x1 = l.source.x, y1 = l.source.y, x2 = l.target.x, y2 = l.target.y;
      e.hit.setAttribute('x1', x1); e.hit.setAttribute('y1', y1); e.hit.setAttribute('x2', x2); e.hit.setAttribute('y2', y2);
      e.vis.setAttribute('x1', x1); e.vis.setAttribute('y1', y1); e.vis.setAttribute('x2', x2); e.vis.setAttribute('y2', y2);
      // intensity badge sits in the middle of the visible part of the edge
      const dx = x2 - x1, dy = y2 - y1, d = Math.sqrt(dx * dx + dy * dy) || 1;
      const t = Math.max(0.12, Math.min(0.88, (l.source.r + (d - l.source.r - l.target.r) / 2) / d));
      e.lg.setAttribute('transform', 'translate(' + (x1 + dx * t) + ',' + (y1 + dy * t) + ')');
    }
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      nodeEls[n.id].g.setAttribute('transform', 'translate(' + n.x + ',' + n.y + ')');
    }
  }

  function applyTransform() {
    vp.setAttribute('transform', 'translate(' + T.x + ',' + T.y + ') scale(' + T.k + ')');
  }
  function setView(x, y, k, animate) {
    const from = { x: T.x, y: T.y, k: T.k };
    if (!animate) { T.x = x; T.y = y; T.k = k; applyTransform(); return; }
    const mine = epoch, t0 = performance.now(), dur = 420;
    (function step(now) {
      if (mine !== epoch) return;
      const t = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - t, 3);
      T.x = from.x + (x - from.x) * e; T.y = from.y + (y - from.y) * e; T.k = from.k + (k - from.k) * e;
      applyTransform();
      if (t < 1) requestAnimationFrame(step);
    })(t0);
  }
  function fitView(animate) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    nodes.forEach(n => {
      x0 = Math.min(x0, n.x - n.r); x1 = Math.max(x1, n.x + n.r);
      y0 = Math.min(y0, n.y - n.r); y1 = Math.max(y1, n.y + n.r + 34 * u);
    });
    const pad = 30, topPad = 20;
    const botPad = Math.min(size.h * 0.3, $('#legend').offsetHeight + 24);   // keep the legend strip clear
    const k = Math.max(0.3, Math.min(1.4, Math.min((size.w - 2 * pad) / (x1 - x0), (size.h - topPad - botPad) / (y1 - y0))));
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    setView(size.w / 2 - k * cx, topPad + (size.h - topPad - botPad) / 2 - k * cy, k, animate);
  }
  function toGraph(cx, cy) {
    const r = svg.getBoundingClientRect();
    return { x: (cx - r.left - T.x) / T.k, y: (cy - r.top - T.y) / T.k };
  }
  function zoomAt(px, py, f) {
    const k = Math.max(0.3, Math.min(4, T.k * f));
    T.x = px - (px - T.x) * (k / T.k); T.y = py - (py - T.y) * (k / T.k); T.k = k;
    userMoved = true;
    applyTransform();
  }

  function tweenNodes(targets, done) {
    const mine = epoch;
    const from = nodes.map(n => ({ x: n.x, y: n.y }));
    const t0 = performance.now(), dur = 700;
    (function step(now) {
      if (mine !== epoch) return;
      const t = Math.min(1, (now - t0) / dur), e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      nodes.forEach((n, i) => { n.x = from[i].x + (targets[n.id].x - from[i].x) * e; n.y = from[i].y + (targets[n.id].y - from[i].y) * e; n.vx = n.vy = 0; });
      renderPositions();
      if (t < 1) requestAnimationFrame(step); else if (done) done();
    })(t0);
  }

  /* ===================================================================
     8. HIGHLIGHTING, SELECTION, TOOLTIP
     =================================================================== */
  function applyHighlight() {
    const sel = state.selected;
    const focusNode = state.hoverNode || (sel && sel.type === 'club' ? sel.id : null);
    const focusLink = state.hoverLink != null ? state.hoverLink : (sel && sel.type === 'link' ? sel.id : null);
    const near = new Set(), act = new Set();
    if (focusNode) {
      near.add(focusNode);
      visible.forEach(l => { if (l.source.id === focusNode || l.target.id === focusNode) { near.add(l.source.id); near.add(l.target.id); act.add(l.id); } });
    }
    if (focusLink != null) { const l = links[focusLink]; near.add(l.source.id); near.add(l.target.id); act.add(l.id); }
    const any = !!focusNode || focusLink != null;
    nodes.forEach(n => {
      const g = nodeEls[n.id].g;
      g.classList.toggle('active', n.id === focusNode);
      g.classList.toggle('near', any && near.has(n.id));
      g.classList.toggle('dim', any && !near.has(n.id));
    });
    links.forEach(l => {
      const e = linkEls[l.id];
      e.g.classList.toggle('active', act.has(l.id));
      e.g.classList.toggle('dim', any && !act.has(l.id));
      e.lg.classList.toggle('show', act.has(l.id));
    });
  }

  function selectClub(id) {
    state.selected = id ? { type: 'club', id } : null;
    state.hoverNode = null; state.hoverLink = null;
    syncSearch();
    renderPanel(); applyHighlight();
  }
  function selectLink(id) {
    state.selected = { type: 'link', id };
    state.hoverNode = null; state.hoverLink = null;
    syncSearch();
    renderPanel(); applyHighlight();
  }

  function showTip(html, cx, cy) {
    tip.innerHTML = html; tip.hidden = false;
    const r = stage.getBoundingClientRect();
    let x = cx - r.left + 16, y = cy - r.top + 16;
    const tw = tip.offsetWidth, th = tip.offsetHeight;
    if (x + tw > r.width - 8) x = cx - r.left - tw - 14;
    if (y + th > r.height - 8) y = cy - r.top - th - 12;
    tip.style.left = Math.max(8, x) + 'px'; tip.style.top = Math.max(8, y) + 'px';
  }
  const hideTip = () => { tip.hidden = true; };

  function nodeTip(n) {
    const rs = links.filter(l => l.source === n || l.target === n);
    if (!rs.length) return '<div class="t-title">' + emblemHtml(n, 'e-s') + esc(n.full) + '</div><div class="t-sub">' + esc(noRivalText()) + '</div>';
    const best = rs.reduce((p, q) => q.weight > p.weight ? q : p);
    const other = best.source === n ? best.target : best.source;
    return '<div class="t-title">' + emblemHtml(n, 'e-s') + esc(n.full) + '</div><div class="t-sub">' + rs.length + (rs.length === 1 ? ' rivalry' : ' rivalries') + ' · strongest: ' + esc(other.name) + ' (' + best.weight + ')</div>';
  }
  function linkTip(l) {
    return '<div class="t-title">' + esc(pairName(l)) + '</div>' +
      '<div class="t-sub">' + badgeHtml(l.type) + (l.name ? '<span>' + esc(l.name) + '</span>' : '') + '</div>' +
      '<div class="bar"><i style="width:' + l.weight * 10 + '%;background:' + TYPES[l.type].color + '"></i></div>' +
      '<div class="t-score">Intensity ' + l.weight + ' / 10</div>' +
      '<div class="t-note">' + esc(l.note) + '</div>' +
      h2hLine(l.source, l.target);
  }

  /* ---- head-to-head records: H2H is built by tools/build-h2h.js from public match results ---- */
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const fmtDate = iso => { const p = iso.split('-'); return (+p[2]) + ' ' + MONTHS[+p[1] - 1] + ' ' + p[0]; };
  // the record of a rivalry in the current dataset, with the teams in the order they are passed in
  function h2hOf(a, b) {
    const set = H2H[ds.nation ? 'nation' : 'club'];
    const first = a.id < b.id ? a : b, second = first === a ? b : a, flip = first === a ? 0 : 1;
    const r = set && set[first.id + '-' + second.id];
    if (!r || r.k.indexOf(ds.key) < 0) return null;
    return {
      played: r.p, draws: r.d, wins: [r.w[flip], r.w[1 - flip]], goals: [r.g[flip], r.g[1 - flip]], unscored: r.u || 0,
      first: { date: r.f[0], tournament: r.f[1] || '' },
      last: r.l ? { date: r.l[0], home: r.l[1] === flip ? a : b, hg: r.l[2], ag: r.l[3], tournament: r.l[4] || '', note: r.l[5] || '' } : null,
      source: H2H.sources[r.s]
    };
  }
  const recordText = (a, b, h) => a.name + ' ' + h.wins[0] + ' · ' + h.draws + (h.draws === 1 ? ' draw · ' : ' draws · ') + b.name + ' ' + h.wins[1];
  // a source with all = true covers every competition; the others are one league since 1993-94
  const scopeText = h => h.source.all ? 'All competitions' : h.source.name + ' only';
  const h2hLine = (a, b) => {
    const h = h2hOf(a, b);
    if (!h) return '';
    const extra = h.source.all ? ' · first met ' + h.first.date.slice(0, 4) : '';
    return '<div class="t-rec">' + esc(recordText(a, b, h)) + '<span>' + esc(scopeText(h) + extra) + '</span></div>';
  };

  // the full record, shown when a rivalry is selected
  function h2hHtml(a, b) {
    const h = h2hOf(a, b);
    if (!h) return '';
    const part = (v, color) => v ? '<i style="flex:' + v + ';background:' + color + '"></i>' : '';
    const all = h.source.all, last = h.last;
    let html = '<section class="h2h"><h2>Head to head <small>' + esc(scopeText(h).toLowerCase()) + '</small></h2>' +
      '<div class="h2h-bar" role="img" aria-label="' + esc(a.full + ' ' + h.wins[0] + ' wins, ' + h.draws + (h.draws === 1 ? ' draw, ' : ' draws, ') + b.full + ' ' + h.wins[1] + ' wins') + '">' +
        part(h.wins[0], a.color) + part(h.draws, '#64708f') + part(h.wins[1], b.color) + '</div>' +
      '<div class="h2h-nums"><span><b>' + h.wins[0] + '</b>' + esc(a.name) + ' wins</span><span><b>' + h.draws + '</b>' + (h.draws === 1 ? 'draw' : 'draws') + '</span><span><b>' + h.wins[1] + '</b>' + esc(b.name) + ' wins</span></div>' +
      '<dl class="h2h-facts"><div><dt>Played</dt><dd>' + h.played + '</dd></div><div><dt>Goals</dt><dd>' + h.goals[0] + ' – ' + h.goals[1] + '</dd></div>' +
        '<div><dt>' + (all ? 'First met' : 'Since') + '</dt><dd>' + h.first.date.slice(0, 4) + '</dd></div></dl>';
    if (all) html += '<p class="h2h-first">First meeting: <b>' + fmtDate(h.first.date) + '</b>' + (h.first.tournament ? ' (' + esc(h.first.tournament) + ')' : '') + '</p>';
    if (last) {
      const away = last.home === a ? b : a, extra = [last.tournament, last.note].filter(Boolean).join(', ');
      html += '<p class="h2h-last">Last meeting: <b>' + esc(last.home.name) + ' ' + last.hg + '–' + last.ag + ' ' + esc(away.name) + '</b>, ' + fmtDate(last.date) + (extra ? ' (' + esc(extra) + ')' : '') + '</p>';
    }
    html += '<p class="h2h-src">' + esc(h.source.text) + ' · ' + esc(h.source.by) + ' · to ' + fmtDate(h.source.asOf) + (h.source.pens ? ' · shoot-outs count as draws' : '') + '</p>';
    if (h.unscored) html += '<p class="h2h-note">' + h.unscored + (h.unscored === 1 ? ' penalty shoot-out has' : ' penalty shoot-outs have') + ' no score in the source: ' + (h.unscored === 1 ? 'its goals are' : 'their goals are') + ' not in the total.</p>';
    return html + '</section>';
  }
  // the one-line record in the rival list of a selected team: its own wins, draws and losses against the rival
  function h2hMini(n, other, l) {
    const h = h2hOf(n, other);
    if (!h) return '';
    return '<button class="h2h-mini" data-link="' + l.id + '" title="' + esc(n.full + ' against ' + other.full) + '" aria-label="Head to head: ' + esc(n.full + ' ' + h.wins[0] + ' wins, ' + h.draws + (h.draws === 1 ? ' draw, ' : ' draws, ') + other.full + ' ' + h.wins[1] + ' wins') + '">' +
      'Head to head: <b>' + h.wins[0] + '</b> W · <b>' + h.draws + '</b> D · <b>' + h.wins[1] + '</b> L</button>';
  }

  /* ===================================================================
     9. SIDE PANEL
     =================================================================== */
  function overviewHtml() {
    const top = links.slice().sort((p, q) => q.weight - p.weight || pairName(p).localeCompare(pairName(q))).slice(0, 12);
    return '' +
      '<section><h2>Biggest rivalries</h2><ol class="toplist">' +
      top.map((l, i) => '<li data-link="' + l.id + '" tabindex="0" role="button" aria-label="' + esc(pairName(l)) + ', intensity ' + l.weight + ' of 10, ' + typeLabel(l.type) + '">' +
        '<span class="rk">' + (i + 1) + '</span><span class="nm">' + esc(l.source.name) + ' <em>v</em> ' + esc(l.target.name) + '</span>' + badgeHtml(l.type) + '<span class="sc">' + l.weight + '</span></li>').join('') +
      '</ol></section>' +
      '<section class="howto"><h2>How to read it</h2><ul>' +
      '<li><b>Edge thickness</b> is rivalry intensity, 1–10.</li>' +
      '<li><b>Edge colour</b> is the kind of rivalry: ' + esc(typeLabel('derby').toLowerCase()) + ', ' + esc(typeLabel('historic').toLowerCase()) + ' or ' + esc(typeLabel('modern').toLowerCase()) + '.</li>' +
      '<li><b>Node size</b> is the ' + esc(ds.unit) + '’s total rivalry intensity.</li>' +
      '<li>Hover a team or a line to explore, click to pin it, drag a team to rearrange (Reset puts it back), scroll to zoom.</li>' +
      '</ul></section>' +
      '<section class="howto"><h2>How it works</h2><ul>' +
      '<li>Pick a competition above, then type a team name in the <b>Team</b> box (press <b>/</b> to jump to it) to highlight its rivals. A club that is in more than one competition has a button for each.</li>' +
      '<li><b>Force</b> layout: teams repel each other, rivalries pull them together (harder for bigger rivalries), then the picture is fitted to the window.</li>' +
      '<li><b>Geography</b> layout: each team is placed by its stadium, or by its capital city for national teams, on an outline of the map. The outline is schematic, stretched to fit the window, and teams are nudged apart so they do not overlap.</li>' +
      '<li>Select a rivalry (a line, a rival in a team’s list, or a row in <b>Biggest rivalries</b>) for its story and, where a public match record has it, the head-to-head record of the two teams: league, cups and European ties, and the year they first met.</li>' +
      '<li><b>Min intensity</b> and the three colour chips hide the rivalries you are not interested in.</li>' +
      '</ul></section>' +
      '<section class="howto"><h2>About this dataset</h2>' + ds.about.map(p => '<p>' + esc(p) + '</p>').join('') +
      '<p class="muted">' + esc(ds.source) + '</p></section>';
  }

  function clubHtml(n) {
    const rs = links.filter(l => l.source === n || l.target === n)
      .map(l => ({ l, other: l.source === n ? l.target : l.source }))
      .sort((p, q) => q.l.weight - p.l.weight || p.other.full.localeCompare(q.other.full));
    return '' +
      '<div class="club-head">' + emblemHtml(n, 'e-l') + '<div><h2 class="club-name">' + esc(n.full) + '</h2>' +
      '<div class="muted">' + rankLabel(n) + ' · ' + rs.length + (rs.length === 1 ? ' rivalry' : ' rivalries') + '</div></div></div>' +
      (rs.length
        ? '<ul class="rivals">' + rs.map(o => '<li class="rival" data-link="' + o.l.id + '" tabindex="0" role="button" aria-label="' + esc(n.full + ' v ' + o.other.full + ', intensity ' + o.l.weight + ' of 10, ' + typeLabel(o.l.type)) + '">' +
            '<div class="r1">' + emblemHtml(o.other, 'e-s') + '<span class="nm">' + esc(o.other.full) + '</span>' + badgeHtml(o.l.type) + '<span class="sc">' + o.l.weight + '</span></div>' +
            '<div class="bar"><i style="width:' + o.l.weight * 10 + '%;background:' + TYPES[o.l.type].color + '"></i></div>' +
            '<p class="note">' + (o.l.name ? '<b>' + esc(o.l.name) + '.</b> ' : '') + esc(o.l.note) + '</p>' + h2hMini(n, o.other, o.l) + '</li>').join('') + '</ul>'
        : '<p class="empty">' + esc(noRivalText()) + ': ' + esc(n.full) + '’s traditional enemies are all outside this list.</p>') +
      '<div class="outside"><h2>' + esc(outsideLabel()) + '</h2><p>' + (n.outside.length ? esc(n.outside.join(', ')) : 'None: every major rival is in this list.') + '</p></div>' +
      '<button class="btn clear" id="clearSel">Clear selection</button>';
  }

  function linkHtml(l) {
    return '' +
      '<div class="club-head">' + emblemHtml(l.source, 'e-m') + '<span class="vs">v</span>' + emblemHtml(l.target, 'e-m') + '<div><h2 class="club-name">' + esc(l.source.full) + ' v ' + esc(l.target.full) + '</h2>' +
      '<div class="muted">' + (l.name ? esc(l.name) + ' · ' : '') + typeLabel(l.type) + '</div></div></div>' +
      '<div class="meter"><div class="bar"><i style="width:' + l.weight * 10 + '%;background:' + TYPES[l.type].color + '"></i></div><span class="sc">' + l.weight + '<small>/10</small></span></div>' +
      '<p class="note big">' + esc(l.note) + '</p>' +
      h2hHtml(l.source, l.target) +
      '<div class="card-actions"><button class="btn" data-club="' + l.source.id + '">' + esc(l.source.full) + '</button><button class="btn" data-club="' + l.target.id + '">' + esc(l.target.full) + '</button></div>' +
      '<button class="btn clear" id="clearSel">Clear selection</button>';
  }

  function renderPanel() {
    const sel = state.selected;
    if (!sel) panelBody.innerHTML = overviewHtml();
    else if (sel.type === 'club') panelBody.innerHTML = clubHtml(nodeById[sel.id]);
    else panelBody.innerHTML = linkHtml(links[sel.id]);
    panelBody.scrollTop = 0;
  }

  panelBody.addEventListener('click', e => {
    const club = e.target.closest('[data-club]'), link = e.target.closest('[data-link]');
    if (e.target.closest('#clearSel')) selectClub(null);
    else if (link) selectLink(+link.dataset.link);
    else if (club) selectClub(club.dataset.club);
  });
  panelBody.addEventListener('keydown', e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const club = e.target.closest('[data-club]'), link = e.target.closest('[data-link]');
    if (club || link) { e.preventDefault(); (link ? selectLink(+link.dataset.link) : selectClub(club.dataset.club)); }
  });
  panelBody.addEventListener('pointerover', e => {
    const link = e.target.closest('[data-link]');
    if (link) { state.hoverLink = +link.dataset.link; applyHighlight(); }
  });
  panelBody.addEventListener('pointerout', e => {
    const link = e.target.closest('[data-link]');
    if (link) { state.hoverLink = null; applyHighlight(); }
  });
  teamSearch.addEventListener('focus', () => {
    const sel = state.selected && state.selected.type === 'club' ? nodeById[state.selected.id] : null;
    if (sel && teamSearch.value === sel.full) { openCombo(''); teamSearch.select(); }   // start a new search straight away
    else openCombo();
  });
  teamSearch.addEventListener('input', () => { openCombo(); });
  teamSearch.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!comboOpen) { openCombo(); return; }
      if (!comboClubs.length) return;
      comboIndex = (comboIndex + (e.key === 'ArrowDown' ? 1 : -1) + comboClubs.length) % comboClubs.length; comboPick = 0;
      markCombo();
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      const m = comboIndex >= 0 ? comboClubs[comboIndex].entries.length : 0;      // choose the competition
      if (comboOpen && m > 1) { e.preventDefault(); comboPick = (comboPick + (e.key === 'ArrowRight' ? 1 : -1) + m) % m; markCombo(); }
    } else if (e.key === 'Enter') {
      if (comboOpen && comboClubs.length) { e.preventDefault(); pickTeam(comboClubs[Math.max(0, comboIndex)].entries[comboPick]); }
    } else if (e.key === 'Escape') {
      if (comboOpen) { e.preventDefault(); closeCombo(); } else teamSearch.blur();
    } else if (e.key === 'Tab') closeCombo();
  });
  teamSearch.addEventListener('blur', () => { syncSearch(); closeCombo(); });
  teamList.addEventListener('pointerdown', e => { if (e.target.closest('li')) e.preventDefault(); });   // keep the focus in the box until the click lands
  teamList.addEventListener('click', e => {
    const li = e.target.closest('li[data-c]');
    if (!li) return;
    const pill = e.target.closest('.pill');
    pickTeam(comboClubs[+li.dataset.c].entries[pill ? +pill.dataset.e : comboPick]);
  });
  teamList.addEventListener('pointermove', e => {
    const li = e.target.closest('li[data-c]');
    if (!li) return;
    const pill = e.target.closest('.pill'), ci = +li.dataset.c, ei = pill ? +pill.dataset.e : 0;
    if (ci !== comboIndex || ei !== comboPick) { comboIndex = ci; comboPick = ei; markCombo(); }
  });
  teamClear.addEventListener('click', () => {
    teamSearch.value = '';
    if (state.selected) selectClub(null); else syncSearch();
    teamSearch.focus();
  });
  // "/" jumps to the team box from anywhere
  document.addEventListener('keydown', e => {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    e.preventDefault();
    teamSearch.focus(); teamSearch.select();
  });
  tabsEl.addEventListener('click', e => {
    const b = e.target.closest('.tab');
    if (b && b.dataset.key !== ds.key) switchDataset(b.dataset.key);
  });

  /* ===================================================================
     10. POINTER INTERACTION
     =================================================================== */
  let drag = null, pan = null;
  const pointers = new Map();
  let pinch = null;

  function bindNode(n, g) {
    g.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      e.stopPropagation(); e.preventDefault();
      try { g.setPointerCapture(e.pointerId); } catch (_) {}
      drag = { n, id: e.pointerId, sx: e.clientX, sy: e.clientY, moved: false };
    });
    g.addEventListener('pointermove', e => {
      if (drag && drag.id === e.pointerId) {
        const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
        if (!drag.moved && dx * dx + dy * dy > 16) { drag.moved = true; n.pinned = true; hideTip(); state.hoverNode = null; applyHighlight(); }
        if (drag.moved) {
          const p = toGraph(e.clientX, e.clientY);
          n.x = p.x; n.y = p.y; n.vx = n.vy = 0; userMoved = true;
          kick(0.3); renderPositions();
        }
      } else if (!drag) showTip(nodeTip(n), e.clientX, e.clientY);
    });
    const end = e => {
      if (!drag || drag.id !== e.pointerId) return;
      const moved = drag.moved;
      drag = null;
      if (moved) kick(0.15);          // the node stays where it was dropped until Reset
      else { n.pinned = false; selectClub(state.selected && state.selected.type === 'club' && state.selected.id === n.id ? null : n.id); }
    };
    g.addEventListener('pointerup', end);
    g.addEventListener('pointercancel', end);
    g.addEventListener('pointerenter', e => { if (drag) return; state.hoverNode = n.id; applyHighlight(); showTip(nodeTip(n), e.clientX, e.clientY); });
    g.addEventListener('pointerleave', () => { if (drag && drag.n === n) return; if (state.hoverNode === n.id) state.hoverNode = null; applyHighlight(); hideTip(); });
    g.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectClub(state.selected && state.selected.type === 'club' && state.selected.id === n.id ? null : n.id); }
    });
  }

  function bindLink(l, g) {
    g.addEventListener('pointerenter', e => { if (drag || pan) return; state.hoverLink = l.id; applyHighlight(); showTip(linkTip(l), e.clientX, e.clientY); });
    g.addEventListener('pointermove', e => { if (drag || pan) return; showTip(linkTip(l), e.clientX, e.clientY); });
    g.addEventListener('pointerleave', () => { if (state.hoverLink === l.id) state.hoverLink = null; applyHighlight(); hideTip(); });
    g.addEventListener('click', e => { e.stopPropagation(); selectLink(l.id); });
  }

  svg.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) {                 // start pinch
      const p = Array.from(pointers.values());
      pinch = { d: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y), k: T.k };
      pan = null; return;
    }
    if (e.target.closest('.node') || e.target.closest('.link')) return;
    try { svg.setPointerCapture(e.pointerId); } catch (_) {}
    pan = { id: e.pointerId, sx: e.clientX, sy: e.clientY, tx: T.x, ty: T.y, moved: false };
    svg.classList.add('panning');
  });
  svg.addEventListener('pointermove', e => {
    if (pointers.has(e.pointerId)) pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && pointers.size === 2) {
      const p = Array.from(pointers.values()), d = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
      const r = svg.getBoundingClientRect();
      zoomAt((p[0].x + p[1].x) / 2 - r.left, (p[0].y + p[1].y) / 2 - r.top, pinch.k * d / pinch.d / T.k);
      return;
    }
    if (!pan || pan.id !== e.pointerId) return;
    const dx = e.clientX - pan.sx, dy = e.clientY - pan.sy;
    if (!pan.moved && dx * dx + dy * dy > 9) pan.moved = true;
    if (pan.moved) { T.x = pan.tx + dx; T.y = pan.ty + dy; userMoved = true; applyTransform(); }
  });
  const endPan = e => {
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinch = null;
    if (!pan || pan.id !== e.pointerId) return;
    const moved = pan.moved;
    pan = null; svg.classList.remove('panning');
    if (!moved && !(e.target.closest && e.target.closest('.link'))) selectClub(null);
  };
  svg.addEventListener('pointerup', endPan);
  svg.addEventListener('pointercancel', endPan);
  svg.addEventListener('wheel', e => {
    e.preventDefault();
    const r = svg.getBoundingClientRect();
    const dy = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
    zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-dy * 0.0016));
  }, { passive: false });

  /* ===================================================================
     11. CONTROLS
     =================================================================== */
  const minW = $('#minW'), minWOut = $('#minWOut');
  minW.addEventListener('input', () => {
    state.minW = +minW.value; minWOut.textContent = state.minW;
    refreshVisible(); applyHighlight(); kick(0.35, true);
  });
  document.querySelectorAll('.chip').forEach(btn => btn.addEventListener('click', () => {
    const t = btn.dataset.type;
    state.types[t] = !state.types[t];
    btn.classList.toggle('on', state.types[t]); btn.setAttribute('aria-pressed', state.types[t]);
    refreshVisible(); applyHighlight(); kick(0.35, true);
  }));
  function setLayout(mode) {
    if (mode === state.layout) return;
    state.layout = mode;
    document.querySelectorAll('.seg button').forEach(b => { const on = b.dataset.layout === mode; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    alpha = 0; pendingFit = false;
    nodes.forEach(n => { n.pinned = false; });
    showMap(mode === 'geo');
    if (mode === 'geo') tweenNodes(geoTargets(), () => fitView(true));
    else kick(0.9, true);
    userMoved = false;
  }
  document.querySelectorAll('.seg button').forEach(b => b.addEventListener('click', () => setLayout(b.dataset.layout)));
  $('#zoomIn').addEventListener('click', () => zoomAt(size.w / 2, size.h / 2, 1.25));
  $('#zoomOut').addEventListener('click', () => zoomAt(size.w / 2, size.h / 2, 0.8));
  $('#fitBtn').addEventListener('click', () => fitView(true));
  $('#resetBtn').addEventListener('click', () => {
    state.minW = 3; minW.value = 3; minWOut.textContent = 3;
    Object.keys(state.types).forEach(t => { state.types[t] = true; });
    document.querySelectorAll('.chip').forEach(b => { b.classList.add('on'); b.setAttribute('aria-pressed', true); });
    selectClub(null); refreshVisible();
    nodes.forEach(n => { n.pinned = false; });
    if (state.layout !== 'force') { state.layout = 'force'; document.querySelectorAll('.seg button').forEach(b => { const on = b.dataset.layout === 'force'; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); }
    showMap(false);
    userMoved = false;
    kick(0.9, true);
  });

  /* ---------- PNG export (graph + embedded legend) ---------- */
  $('#exportBtn').addEventListener('click', function () {
    const w = Math.round(svg.clientWidth), h0 = Math.round(svg.clientHeight);
    const top = 70, foot = 52, h = h0 + top + foot;  // extra bands for the title and the legend
    const clone = svg.cloneNode(true);
    clone.setAttribute('xmlns', SVGNS); clone.setAttribute('width', w); clone.setAttribute('height', h);
    clone.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    const st = S('style', null, clone);
    st.textContent = document.getElementById('svg-css').textContent;
    const gdefs = S('defs', null, clone);
    const grad = S('radialGradient', { id: 'expbg', cx: '32%', cy: '18%', r: '95%' }, gdefs);
    S('stop', { offset: '0%', 'stop-color': '#16233f' }, grad);
    S('stop', { offset: '55%', 'stop-color': '#0b1222' }, grad);
    S('stop', { offset: '100%', 'stop-color': '#070c18' }, grad);
    const vpClone = clone.querySelector('.viewport');
    vpClone.setAttribute('transform', 'translate(' + T.x + ',' + (T.y + top) + ') scale(' + T.k + ')');
    const bg = S('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#expbg)' });
    clone.insertBefore(bg, vpClone);
    clone.querySelectorAll('.hit').forEach(n => n.remove());
    const title = S('text', { x: 22, y: 34, fill: '#e9effb', 'font-size': 18, 'font-weight': 700 }, clone);
    title.textContent = ds.title;
    const sub = S('text', { x: 22, y: 54, fill: '#94a3c0', 'font-size': 12.5 }, clone);
    sub.textContent = ds.season + ' · thicker edge = bigger rivalry (1–10)';
    // legend strip along the bottom, same reading as the on-screen legend
    const ls = Math.min(1, (w - 36) / 912), lg = S('g', { transform: 'translate(18,' + (h - 50) + ') scale(' + ls + ')' }, clone);
    S('rect', { x: 0, y: 0, width: 912, height: 38, rx: 10, fill: 'rgba(10,16,31,0.9)', stroke: 'rgba(255,255,255,0.12)' }, lg);
    const lt = S('text', { x: 14, y: 23, fill: '#e9effb', 'font-size': 10.5, 'font-weight': 700, 'letter-spacing': '.7' }, lg);
    lt.textContent = 'INTENSITY';
    [10, 8, 6, 4, 3].forEach((v, i) => {
      const x = 100 + i * 45;
      S('line', { x1: x + 3, y1: 19, x2: x + 17, y2: 19, stroke: '#c9d4ea', 'stroke-opacity': opacityFor(v), 'stroke-width': (widthFor(v) * u * T.k).toFixed(2), 'stroke-linecap': 'round' }, lg);
      const t = S('text', { x: x + 26, y: 23, fill: '#94a3c0', 'font-size': 11 }, lg);
      t.textContent = v;
    });
    TYPE_KEYS.forEach((k, i) => {
      const x = 326 + i * 134;
      S('line', { x1: x, y1: 19, x2: x + 20, y2: 19, stroke: TYPES[k].color, 'stroke-width': 5, 'stroke-linecap': 'round' }, lg);
      const t = S('text', { x: x + 27, y: 23, fill: '#c9d4ea', 'font-size': 11 }, lg);
      t.textContent = typeLabel(k);
    });
    const note = S('text', { x: 716, y: 23, fill: '#94a3c0', 'font-size': 10 }, lg);
    note.textContent = 'Node size = total rivalry intensity';
    const xml = new XMLSerializer().serializeToString(clone);
    const img = new Image();
    img.onload = function () {
      const scale = 2, c = document.createElement('canvas');
      c.width = w * scale; c.height = h * scale;
      const ctx = c.getContext('2d');
      ctx.scale(scale, scale); ctx.drawImage(img, 0, 0, w, h);
      c.toBlob(function (blob) {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = ds.key + '-rivalry-graph.png';
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 3000);
      }, 'image/png');
    };
    img.onerror = function () { alert('Sorry, the PNG export is not supported in this browser.'); };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);
  });

  /* ===================================================================
     12. DATASET SWITCHING AND INIT
     =================================================================== */
  function measure() {
    const r = stage.getBoundingClientRect();
    size = { w: Math.max(320, r.width), h: Math.max(300, r.height) };
    u = Math.max(0.7, Math.min(1.3, Math.min(size.w / 1248, size.h / 840)));
  }
  function applyScale() {
    svg.style.setProperty('--name-size', Math.max(9.5, 11.5 * u).toFixed(2) + 'px');
    svg.style.setProperty('--sub-size', Math.max(8.5, 10 * u).toFixed(2) + 'px');
    nodes.forEach(n => {
      const e = nodeEls[n.id];
      n.r = n.baseR * u;
      e.halo.setAttribute('r', (n.r + 5 * u).toFixed(2));
      e.dot.setAttribute('r', n.r.toFixed(2));
      e.code.setAttribute('font-size', fontFor(n.r));
      e.name.setAttribute('y', (n.r + 14 * u).toFixed(2));
      if (e.sub) e.sub.setAttribute('y', (n.r + 27 * u).toFixed(2));
    });
    links.forEach(l => linkEls[l.id].vis.setAttribute('stroke-width', (widthFor(l.weight) * u).toFixed(2)));
    buildLegend();
  }

  function switchDataset(key, fromHistory) {
    epoch++;
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    alpha = 0; pendingFit = false; userMoved = false;
    drag = null; pan = null; pinch = null; pointers.clear();
    hideTip();
    state.selected = null; state.hoverNode = null; state.hoverLink = null;
    seed = 12345;
    buildGraph(key);
    buildElements();
    refreshDatasetUi();
    measure();
    applyScale();
    buildMap();
    showMap(state.layout === 'geo');
    refreshVisible();
    nodes.forEach((n, i) => {
      const rad = 14 * Math.sqrt(i + 0.5), ang = i * 2.39996323;
      n.x = size.w / 2 + rad * Math.cos(ang); n.y = size.h / 2 + rad * Math.sin(ang);
    });
    if (state.layout === 'geo') {
      const t = geoTargets();
      nodes.forEach(n => { n.x = t[n.id].x; n.y = t[n.id].y; n.vx = n.vy = 0; });
    } else {
      settle();
    }
    renderPositions();
    applyTransform();
    fitView(false);
    closeCombo(); syncSearch();
    renderPanel();
    applyHighlight();
    // keep the address bar in step, so a competition can be linked to and Back works
    if (history.replaceState) {
      try {
        if (!fromHistory && location.hash !== '#' + ds.key) history.pushState(null, '', '#' + ds.key);
        else if (location.hash !== '#' + ds.key) history.replaceState(null, '', '#' + ds.key);
      } catch (_) {}
    }
  }

  buildPickers();
  const keyFromHash = () => {
    const k = (location.hash || '').replace(/^#/, '');
    return DATASETS.some(d => d.key === k) ? k : null;
  };
  const startKey = keyFromHash() || DATASETS[0].key;
  switchDataset(startKey);
  window.addEventListener('popstate', () => { const k = keyFromHash(); if (k && k !== ds.key) switchDataset(k, true); });

  let resizeTimer = 0;
  if (window.ResizeObserver) {
    new ResizeObserver(() => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        const before = size, beforeU = u;
        measure();
        if (Math.abs(before.w - size.w) < 2 && Math.abs(before.h - size.h) < 2) return;
        // keep the picture centred on the new size and refit straight away, then let it relax
        const dx = (size.w - before.w) / 2, dy = (size.h - before.h) / 2;
        nodes.forEach(n => { n.x += dx; n.y += dy; });
        renderPositions();
        applyScale();
        buildMap();
        if (state.layout === 'geo') { tweenNodes(geoTargets(), () => { if (!userMoved) fitView(true); }); }
        else { if (!userMoved) fitView(true); kick(beforeU === u ? 0.25 : 0.6, true); }
      }, 120);
    }).observe(stage);
  }
})();
