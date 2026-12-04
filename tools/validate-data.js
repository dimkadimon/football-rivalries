#!/usr/bin/env node
/*
 * Validates every dataset in src/data before it is built into index.html.
 * Run:  node tools/validate-data.js
 */
'use strict';
const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, '..', 'src', 'data');
const files = fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort();
const order = ['epl', 'laliga', 'ligue1', 'bundesliga', 'seriea', 'argentina', 'brasileirao', 'world', 'nations'];
const datasets = files.map(f => require(path.join(dir, f))).sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key));

const FLAGS = require(path.join(__dirname, '..', 'src', 'flags.js'));
const MAP = require(path.join(__dirname, '..', 'src', 'map.js'));
const H2H = require(path.join(__dirname, '..', 'src', 'h2h.js'));
// same decoder as src/app.js: zigzag base-32 digits, '~' ends a ring, each ring starts from 0,0
const MAP_LAST = '0123456789ABCDEFGHIJKLMNOPQRSTUV', MAP_MORE = 'abcdefghijklmnopqrstuvwxyz!#%()*';
function decodeRings(str) {
  const rings = [];
  let ring = null, i = 0, x = 0, y = 0;
  const read = () => {
    let u = 0, sh = 1, c;
    while ((c = MAP_MORE.indexOf(str[i])) >= 0) { i++; u += c * sh; sh *= 32; }
    u += MAP_LAST.indexOf(str[i++]) * sh;
    return u % 2 ? -((u + 1) / 2) : u / 2;
  };
  while (i < str.length) {
    if (str[i] === '~') { if (ring && ring.length >= 3) rings.push(ring); ring = null; x = 0; y = 0; i++; continue; }
    x += read(); y += read();
    (ring = ring || []).push([x / 100, y / 100]);
  }
  if (ring && ring.length >= 3) rings.push(ring);
  return rings;
}
const TYPES = ['derby', 'historic', 'modern'];
const PATTERNS = ['plain', 'stripes', 'hoops', 'halves', 'sash', 'band', 'belt'];
const flagsUsed = new Set();
const HEX = /^#[0-9a-fA-F]{6}$/;
let errors = 0, warnings = 0;
const fail = (ds, msg) => { errors++; console.error('  ERROR  ' + ds.key + ': ' + msg); };
const warn = (ds, msg) => { warnings++; console.warn('  warn   ' + ds.key + ': ' + msg); };

const seenKeys = new Set();
const expected = { epl: 20, laliga: 20, ligue1: 18, bundesliga: 18, seriea: 20, argentina: 30, brasileirao: 20, world: 30, nations: 30 };

console.log('Football Rivalries — data check\n');
for (const ds of datasets) {
  if (seenKeys.has(ds.key)) fail(ds, 'duplicate dataset key');
  seenKeys.add(ds.key);
  for (const field of ['key', 'tab', 'title', 'season', 'unit', 'unitPlural', 'source']) {
    if (typeof ds[field] !== 'string' || !ds[field]) fail(ds, 'missing field ' + field);
  }
  if (!Array.isArray(ds.about) || !ds.about.length) fail(ds, 'about must be a non-empty array');
  if (expected[ds.key] && ds.nodes.length !== expected[ds.key]) fail(ds, 'expected ' + expected[ds.key] + ' nodes, found ' + ds.nodes.length);

  // map outline for the Geography layout
  const region = MAP.regions[ds.key];
  if (!region || typeof region.land !== 'string') fail(ds, 'no map outline in src/map.js');
  else {
    for (const part of ['land', 'detail', 'home']) {
      const str = region[part] && (MAP[region[part]] || region[part]);
      if (!str) { if (part === 'home' && !ds.geoRank) fail(ds, 'no home country outline in src/map.js'); continue; }
      const rings = decodeRings(str);
      if (!rings.length) fail(ds, 'map outline ' + part + ' is empty');
      if (rings.some(r => r.some(p => !(p[0] >= -180.01 && p[0] <= 180.01 && p[1] >= -60.01 && p[1] <= 85.01)))) fail(ds, 'map outline ' + part + ' has a point outside the world');
    }
  }

  const ids = new Set();
  const names = new Set();
  for (const n of ds.nodes) {
    if (!n.id || !/^[A-Z0-9]{2,5}$/.test(n.id)) fail(ds, 'bad id ' + JSON.stringify(n.id));
    if (ids.has(n.id)) fail(ds, 'duplicate id ' + n.id);
    ids.add(n.id);
    for (const f of ['name', 'full', 'region']) if (typeof n[f] !== 'string' || !n[f]) fail(ds, n.id + ' missing ' + f);
    if (names.has(n.full)) fail(ds, 'duplicate full name ' + n.full);
    names.add(n.full);
    for (const f of ['color', 'ring', 'ink']) if (!HEX.test(n[f] || '')) fail(ds, n.id + ' bad ' + f + ' ' + n[f]);
    if (!(typeof n.lat === 'number' && n.lat >= -90 && n.lat <= 90)) fail(ds, n.id + ' bad lat');
    if (!(typeof n.lon === 'number' && n.lon >= -180 && n.lon <= 180)) fail(ds, n.id + ' bad lon');
    if (!Array.isArray(n.outside)) fail(ds, n.id + ' outside must be an array');
    (n.outside || []).forEach(o => { if (names.has(o)) fail(ds, n.id + ' lists ' + o + ' as an outside rival, but it is in the dataset'); });
    if (n.rank !== undefined && n.rank !== ds.nodes.indexOf(n) + 1) fail(ds, n.id + ' rank ' + n.rank + ' is out of order');
    if (n.aka !== undefined && (!Array.isArray(n.aka) || !n.aka.length || n.aka.some(a => typeof a !== 'string' || !a.trim()) || new Set(n.aka).size !== n.aka.length)) fail(ds, n.id + ' aka must be a list of distinct, non-empty names');
    if (n.pattern !== undefined && !PATTERNS.includes(n.pattern)) fail(ds, n.id + ' unknown pattern ' + n.pattern);
    if (n.pc !== undefined && !HEX.test(n.pc)) fail(ds, n.id + ' bad pattern colour ' + n.pc);
    for (const f of ['club', 'logo']) if (n[f] !== undefined && (typeof n[f] !== 'string' || !n[f])) fail(ds, n.id + ' bad ' + f);
    if (ds.nation) {
      if (typeof FLAGS[n.id] !== 'string' || !FLAGS[n.id].startsWith('<svg ')) fail(ds, n.id + ' has no flag in src/flags.js');
      else flagsUsed.add(n.id);
    }
  }

  const pairs = new Set();
  const used = new Set();
  for (const l of ds.links) {
    const tag = l.a + '-' + l.b;
    if (!ids.has(l.a)) fail(ds, 'unknown node ' + l.a + ' in ' + tag);
    if (!ids.has(l.b)) fail(ds, 'unknown node ' + l.b + ' in ' + tag);
    if (l.a === l.b) fail(ds, 'self-loop ' + tag);
    const key = [l.a, l.b].sort().join('|');
    if (pairs.has(key)) fail(ds, 'duplicate rivalry ' + tag);
    pairs.add(key);
    if (!Number.isInteger(l.w) || l.w < 1 || l.w > 10) fail(ds, 'bad weight in ' + tag + ': ' + l.w);
    if (!TYPES.includes(l.type)) fail(ds, 'bad type in ' + tag + ': ' + l.type);
    if (typeof l.note !== 'string' || l.note.trim().length < 20) fail(ds, 'missing or short note in ' + tag);
    if (l.name !== undefined && typeof l.name !== 'string') fail(ds, 'bad name in ' + tag);
    used.add(l.a); used.add(l.b);
  }

  const isolated = ds.nodes.filter(n => !used.has(n.id)).map(n => n.id);
  const byW = {};
  ds.links.forEach(l => { byW[l.w] = (byW[l.w] || 0) + 1; });
  const top = ds.nodes.map(n => ({ id: n.id, total: ds.links.reduce((s, l) => s + (l.a === n.id || l.b === n.id ? l.w : 0), 0) }))
    .sort((a, b) => b.total - a.total).slice(0, 3).map(x => x.id + ' ' + x.total).join(', ');
  console.log(
    ds.key.padEnd(12) + String(ds.nodes.length).padStart(3) + ' nodes ' + String(ds.links.length).padStart(3) + ' rivalries' +
    '  w:' + Object.keys(byW).sort((a, b) => b - a).map(k => k + '×' + byW[k]).join(' ') +
    '\n             most connected: ' + top + (isolated.length ? '\n             no rival in the set: ' + isolated.join(', ') : '')
  );
}

/* ---- head-to-head records (src/h2h.js) ---- */
const INT = n => Number.isInteger(n) && n >= 0;
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const h2hFail = msg => { errors++; console.error('  ERROR  h2h: ' + msg); };
if (!H2H.sources || !H2H.club || !H2H.nation) h2hFail('src/h2h.js must have sources, club and nation');
else {
  Object.keys(H2H.sources).forEach(code => {
    const s = H2H.sources[code];
    if (!s || typeof s.name !== 'string' || typeof s.text !== 'string' || typeof s.by !== 'string' || typeof s.all !== 'boolean' || (s.pens !== undefined && typeof s.pens !== 'boolean') || !ISO.test(s.asOf || '')) h2hFail('bad source ' + code);
  });
  ['club', 'nation'].forEach(bucket => {
    Object.keys(H2H[bucket]).forEach(key => {
      const r = H2H[bucket][key], ids = key.split('-');
      if (ids.length !== 2 || ids[0] >= ids[1] || ids.some(id => !/^[A-Z0-9]{2,5}$/.test(id))) return h2hFail('bad key ' + key);
      const src = H2H.sources[r.s];
      if (!src) return h2hFail(key + ' has no source');
      if (!INT(r.p) || r.p < 1 || r.p > 2000 || !Array.isArray(r.w) || r.w.length !== 2 || !r.w.every(INT) || !INT(r.d) || r.w[0] + r.d + r.w[1] !== r.p) return h2hFail(key + ': wins and draws do not add up to the matches played');
      if (!Array.isArray(r.g) || r.g.length !== 2 || !r.g.every(INT) || r.g[0] + r.g[1] > 9 * r.p) return h2hFail(key + ': bad goals');
      if (!Array.isArray(r.f) || r.f.length !== 2 || !ISO.test(r.f[0] || '') || r.f[0] > src.asOf || typeof r.f[1] !== 'string') return h2hFail(key + ': bad first meeting');
      if (!src.all && r.f[0] < '1993-01-01') return h2hFail(key + ': a league record cannot start before 1993');
      if (r.l !== null && (!Array.isArray(r.l) || r.l.length < 5 || r.l.length > 6 || !ISO.test(r.l[0] || '') || r.l[0] < r.f[0] || r.l[0] > src.asOf || (r.l[1] !== 0 && r.l[1] !== 1) || !INT(r.l[2]) || !INT(r.l[3]) || typeof r.l[4] !== 'string' || (r.l[5] !== undefined && typeof r.l[5] !== 'string'))) return h2hFail(key + ': bad last match');
      if (r.u !== undefined && (!INT(r.u) || r.u < 1 || r.u > r.p)) return h2hFail(key + ': bad count of matches without a score');
      if (!Array.isArray(r.k) || !r.k.length) return h2hFail(key + ' is not shown in any dataset');
      r.k.forEach(k => {
        const ds = datasets.find(d => d.key === k);
        if (!ds || !!ds.nation !== (bucket === 'nation')) return h2hFail(key + ' is listed for ' + k);
        if (!ds.links.some(l => (l.a === ids[0] && l.b === ids[1]) || (l.a === ids[1] && l.b === ids[0]))) h2hFail(key + ' is not a rivalry in ' + k);
      });
    });
  });
}
const h2hOf = (ds, a, b) => { const r = (H2H[ds.nation ? 'nation' : 'club'] || {})[[a, b].sort().join('-')]; return r && r.k.includes(ds.key) ? r : null; };
const covered = datasets.map(ds => ds.key + ' ' + ds.links.filter(l => h2hOf(ds, l.a, l.b)).length + '/' + ds.links.length);
console.log('head-to-head records: ' + Object.keys(H2H.club || {}).length + ' club, ' + Object.keys(H2H.nation || {}).length + ' national-team pairings; rivalries with a record: ' + covered.join(', '));

Object.keys(FLAGS).forEach(k => { if (!flagsUsed.has(k)) { errors++; console.error('  ERROR  flags: ' + k + ' is not used by any national team'); } });
if (datasets.length !== order.length) { errors++; console.error('  ERROR  expected ' + order.length + ' datasets, found ' + datasets.length); }
console.log('\n' + datasets.reduce((s, d) => s + d.nodes.length, 0) + ' teams, ' + datasets.reduce((s, d) => s + d.links.length, 0) + ' rivalries in ' + datasets.length + ' datasets.');
console.log(errors ? '\nFAILED: ' + errors + ' error(s), ' + warnings + ' warning(s)' : '\nOK: no errors' + (warnings ? ', ' + warnings + ' warning(s)' : ''));
process.exit(errors ? 1 : 0);
