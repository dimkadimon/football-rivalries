#!/usr/bin/env node
/*
 * Generates src/map.js: simplified country outlines for the Geography layout.
 *
 * The outlines come from Natural Earth (https://www.naturalearthdata.com, public domain),
 * admin-0 countries. League datasets get the host country and its neighbours at 1:10m;
 * the two world datasets get the whole world at 1:110m, plus 1:50m detail around the
 * clubs of the World clubs list. Everything is simplified (Douglas-Peucker), rounded to
 * 0.01 degrees and delta-encoded, so the built page stays a single self-contained file.
 *
 * Usage (from the repository root):
 *   mkdir -p /tmp/ne && cd /tmp/ne
 *   for f in ne_110m_admin_0_countries ne_50m_admin_0_countries ne_10m_admin_0_countries; do
 *     curl -sLO "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/$f.geojson"
 *   done
 *   node tools/build-map.js /tmp/ne
 *
 * The output is checked in, so this only needs to be re-run to change the areas or the detail.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const dir = process.argv[2];
if (!dir) { console.error('Usage: node tools/build-map.js <folder with the three Natural Earth geojson files>'); process.exit(2); }
const load = f => JSON.parse(fs.readFileSync(path.join(dir, f + '.geojson'), 'utf8'));
const NE = { 10: load('ne_10m_admin_0_countries'), 50: load('ne_50m_admin_0_countries'), 110: load('ne_110m_admin_0_countries') };
const datasets = {};
fs.readdirSync(path.join(__dirname, '..', 'src', 'data')).filter(f => f.endsWith('.js')).forEach(f => {
  const ds = require(path.join(__dirname, '..', 'src', 'data', f));
  datasets[ds.key] = ds;
});

// host country, margin around the teams (degrees of longitude, latitude), source scale, tolerance
const LEAGUES = {
  epl: 'GBR', laliga: 'ESP', ligue1: 'FRA', bundesliga: 'DEU', seriea: 'ITA', argentina: 'ARG', brasileirao: 'BRA'
};
const MARGIN = { lon: 6, lat: 4.5 };

/* ---------- geometry ---------- */
function ringsOf(feature) {
  const g = feature.geometry;
  if (g.type === 'Polygon') return [g.coordinates];
  if (g.type === 'MultiPolygon') return g.coordinates;
  return [];
}
const bbox = r => r.reduce((b, p) => [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])], [1e9, 1e9, -1e9, -1e9]);
const area = r => { let s = 0; for (let i = 0, n = r.length; i < n; i++) { const p = r[i], q = r[(i + 1) % n]; s += p[0] * q[1] - q[0] * p[1]; } return Math.abs(s) / 2; };

function douglasPeucker(pts, tol) {            // open chain; returns a keep-mask
  const n = pts.length, keep = new Uint8Array(n);
  if (n < 3) return keep;
  keep[0] = keep[n - 1] = 1;
  const stack = [[0, n - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const ax = pts[a][0], ay = pts[a][1], dx = pts[b][0] - ax, dy = pts[b][1] - ay, len2 = dx * dx + dy * dy;
    let far = -1, best = tol;
    for (let i = a + 1; i < b; i++) {
      const px = pts[i][0], py = pts[i][1];
      let d;
      if (len2 === 0) d = Math.hypot(px - ax, py - ay);
      else { const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2)); d = Math.hypot(px - ax - t * dx, py - ay - t * dy); }
      if (d > best) { best = d; far = i; }
    }
    if (far > 0) { keep[far] = 1; stack.push([a, far], [far, b]); }
  }
  return keep;
}
function simplifyRing(ring, tol) {
  const pts = ring.slice(0, -1);                 // the closing duplicate is dropped
  if (pts.length < 4) return null;
  // split the closed ring at the point farthest from the first one, so both halves are kept
  let far = 0, fd = -1;
  for (let i = 1; i < pts.length; i++) { const d = (pts[i][0] - pts[0][0]) ** 2 + (pts[i][1] - pts[0][1]) ** 2; if (d > fd) { fd = d; far = i; } }
  const a = pts.slice(0, far + 1), b = pts.slice(far).concat([pts[0]]);
  const ka = douglasPeucker(a, tol), kb = douglasPeucker(b, tol), out = [];
  for (let i = 0; i < a.length - 1; i++) if (ka[i]) out.push(a[i]);
  for (let i = 0; i < b.length - 1; i++) if (kb[i]) out.push(b[i]);
  return out.length >= 3 ? out : null;
}

/* ---------- encoding: zigzag + base-32 digits, '~' ends a ring ----------
   Digits that are followed by another digit use MORE, the final digit uses LAST, so the
   two alphabets must stay disjoint. All characters are safe inside a <script> block. */
const LAST = '0123456789ABCDEFGHIJKLMNOPQRSTUV', MORE = 'abcdefghijklmnopqrstuvwxyz!#%()*';
const put = (out, n) => {
  let u = n < 0 ? -n * 2 - 1 : n * 2;
  do { const d = u % 32; u = Math.floor(u / 32); out.push((u > 0 ? MORE : LAST)[d]); } while (u > 0);
};
function roundRing(ring) {                       // 0.01 degree grid, no repeated points
  const out = [];
  ring.forEach(p => {
    const q = [Math.round(p[0] * 100), Math.round(p[1] * 100)];
    const last = out[out.length - 1];
    if (!last || last[0] !== q[0] || last[1] !== q[1]) out.push(q);
  });
  if (out.length > 1 && out[0][0] === out[out.length - 1][0] && out[0][1] === out[out.length - 1][1]) out.pop();
  return out.length >= 3 ? out : null;
}
function encode(rings) {
  const out = [];
  rings.forEach(ring => {
    let x = 0, y = 0;
    ring.forEach(q => { put(out, q[0] - x); put(out, q[1] - y); x = q[0]; y = q[1]; });
    out.push('~');
  });
  return out.join('');
}
function decode(str) {                            // only used to check the encoding
  const rings = [];
  let ring = null, i = 0, x = 0, y = 0;
  const read = () => {
    let u = 0, sh = 1, c;
    while ((c = MORE.indexOf(str[i])) >= 0) { i++; u += c * sh; sh *= 32; }
    c = LAST.indexOf(str[i++]); u += c * sh;
    return u % 2 ? -((u + 1) / 2) : u / 2;
  };
  while (i < str.length) {
    if (str[i] === '~') { if (ring && ring.length >= 3) rings.push(ring); ring = null; x = 0; y = 0; i++; continue; }   // each ring starts from 0,0
    x += read(); y += read();
    (ring = ring || []).push([x / 100, y / 100]);
  }
  if (ring && ring.length >= 3) rings.push(ring);
  return rings;
}

/* ---------- collect ---------- */
function collect(scale, box, tol, minArea, host, hostMinArea) {
  const land = [], home = [];
  NE[scale].features.forEach(f => {
    const code = f.properties.ADM0_A3;
    ringsOf(f).forEach(poly => poly.forEach(ring => {
      const b = bbox(ring);
      if (b[2] < box[0] || b[0] > box[2] || b[3] < box[1] || b[1] > box[3]) return;
      const isHost = code === host;
      if (area(ring) < (isHost ? hostMinArea : minArea)) return;
      const s = simplifyRing(ring, tol);
      if (s) (isHost ? home : land).push(s);
    }));
  });
  return { land, home };
}
const nodeBox = key => datasets[key].nodes.reduce((b, n) => [Math.min(b[0], n.lon), Math.min(b[1], n.lat), Math.max(b[2], n.lon), Math.max(b[3], n.lat)], [1e9, 1e9, -1e9, -1e9]);
const clampBox = b => [Math.max(-180, b[0]), Math.max(-60, b[1]), Math.min(180, b[2]), Math.min(85, b[3])];

const out = { regions: {} };
let points = 0;
const add = (name, list) => {
  const rings = list.map(roundRing).filter(Boolean);
  const str = encode(rings);
  const back = decode(str);                        // the encoding must round-trip exactly
  if (JSON.stringify(back) !== JSON.stringify(rings.map(r => r.map(q => [q[0] / 100, q[1] / 100])))) throw new Error(name + ': encoding does not round-trip');
  points += rings.reduce((n, r) => n + r.length, 0);
  console.log(name.padEnd(22), String(rings.length).padStart(4) + ' rings', String(rings.reduce((n, r) => n + r.length, 0)).padStart(6) + ' points', String(str.length).padStart(7) + ' bytes');
  return str;
};

Object.keys(LEAGUES).forEach(key => {
  const nb = nodeBox(key), host = LEAGUES[key];
  const box = clampBox([nb[0] - MARGIN.lon, nb[1] - MARGIN.lat, nb[2] + MARGIN.lon, nb[3] + MARGIN.lat]);
  const r = collect(10, box, 0.02, 0.01, host, 0.0008);
  out.regions[key] = { host, land: add(key + ' land', r.land), home: add(key + ' ' + host, r.home) };
});
out.world = add('world (1:110m)', collect(110, [-180, -60, 180, 85], 0.15, 0.05, null).land);
{
  const nb = nodeBox('world');
  const box = clampBox([nb[0] - 10, nb[1] - 8, nb[2] + 10, nb[3] + 8]);
  out.regions.world = { land: 'world', detail: add('world detail (1:50m)', collect(50, box, 0.05, 0.01, null).land) };
}
out.regions.nations = { land: 'world' };

const header = '/* Country outlines for the Geography layout. Generated by tools/build-map.js from Natural Earth (public domain); do not edit by hand. */\n';
const body = 'module.exports = ' + JSON.stringify(out) + ';\n';
fs.writeFileSync(path.join(__dirname, '..', 'src', 'map.js'), header + body);
console.log('src/map.js written:', (header.length + body.length) + ' bytes,', points, 'points');
