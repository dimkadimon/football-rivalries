#!/usr/bin/env node
/*
 * Generates src/h2h.js: the head-to-head records shown when a rivalry is selected.
 *
 * Sources (downloaded by tools/fetch-h2h.js, not stored in the repository):
 *   - International matches, 1872 to today: martj42/international_results (results.csv)
 *   - League matches, 1993-94 to 2026-27: football-data.co.uk, top division of England
 *     (E0), Spain (SP1), Germany (D1), Italy (I1) and France (F1)
 *
 * Usage (from the repository root):
 *   node tools/fetch-h2h.js /tmp/h2h-src
 *   node tools/build-h2h.js /tmp/h2h-src
 *
 * A record is only produced for a rivalry when both teams appear in the same source.
 * Every season file is checked to be a complete double round robin before it is used
 * (the 2019-20 Ligue 1 season, stopped early, is the one exception), so a truncated
 * download can never silently shorten a record. The output is checked in, so this
 * only needs to be re-run to add a competition or refresh the records.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const dir = process.argv[2];
if (!dir) { console.error('Usage: node tools/build-h2h.js <folder written by tools/fetch-h2h.js>'); process.exit(2); }

const datasets = {};
fs.readdirSync(path.join(__dirname, '..', 'src', 'data')).filter(f => f.endsWith('.js')).forEach(f => {
  const ds = require(path.join(__dirname, '..', 'src', 'data', f));
  datasets[ds.key] = ds;
});
const fold = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const clubKey = n => n.club || fold(n.full);          // the same club has the same key in every dataset

// team names used by football-data.co.uk, per competition -> dataset id
const LEAGUES = {
  E0: {
    key: 'epl', name: 'Premier League',
    names: { Arsenal: 'ARS', 'Aston Villa': 'AVL', Bournemouth: 'BOU', Brentford: 'BRE', Brighton: 'BHA', Chelsea: 'CHE', Coventry: 'COV', 'Crystal Palace': 'CRY', Everton: 'EVE', Fulham: 'FUL', Hull: 'HUL', Ipswich: 'IPS', Leeds: 'LEE', Liverpool: 'LIV', 'Man City': 'MCI', 'Man United': 'MUN', Newcastle: 'NEW', "Nott'm Forest": 'NFO', Sunderland: 'SUN', Tottenham: 'TOT' }
  },
  SP1: {
    key: 'laliga', name: 'La Liga',
    names: { 'Ath Bilbao': 'ATH', 'Ath Madrid': 'ATM', Osasuna: 'OSA', Celta: 'CEL', Alaves: 'ALA', Elche: 'ELC', Barcelona: 'BAR', Getafe: 'GET', Levante: 'LEV', Malaga: 'MAL', Santander: 'RAC', Vallecano: 'RAY', 'La Coruna': 'DEP', Espanol: 'ESP', Betis: 'BET', 'Real Madrid': 'RMA', Sociedad: 'RSO', Sevilla: 'SEV', Valencia: 'VAL', Villarreal: 'VIL', Villareal: 'VIL' }
  },
  D1: {
    key: 'bundesliga', name: 'Bundesliga',
    names: { 'Bayern Munich': 'BAY', Dortmund: 'BVB', 'RB Leipzig': 'RBL', Stuttgart: 'VFB', Hoffenheim: 'TSG', Leverkusen: 'B04', Freiburg: 'SCF', 'Ein Frankfurt': 'SGE', Augsburg: 'FCA', Mainz: 'M05', 'Union Berlin': 'FCU', "M'Gladbach": 'BMG', "M'gladbach": 'BMG', Hamburg: 'HSV', 'FC Koln': 'KOE', 'Werder Bremen': 'SVW', 'Schalke 04': 'S04', Elversberg: 'SVE', Paderborn: 'SCP' }
  },
  I1: {
    key: 'seriea', name: 'Serie A',
    names: { Atalanta: 'ATA', Bologna: 'BOL', Cagliari: 'CAG', Como: 'COM', Fiorentina: 'FIO', Frosinone: 'FRO', Genoa: 'GEN', Inter: 'INT', Juventus: 'JUV', Lazio: 'LAZ', Lecce: 'LEC', Milan: 'MIL', Monza: 'MON', Napoli: 'NAP', Parma: 'PAR', Roma: 'ROM', Sassuolo: 'SAS', Torino: 'TOR', Udinese: 'UDI', Venezia: 'VEN' }
  },
  F1: {
    key: 'ligue1', name: 'Ligue 1',
    names: { Angers: 'ANG', Auxerre: 'AUX', Brest: 'BRE', 'Le Havre': 'HAC', 'Le Mans': 'LMA', Lens: 'RCL', Lille: 'LIL', Lorient: 'FCL', Lyon: 'OL', Marseille: 'OM', Monaco: 'ASM', Nice: 'NIC', 'Paris FC': 'PFC', 'Paris SG': 'PSG', Rennes: 'REN', Strasbourg: 'STR', Toulouse: 'TFC', Troyes: 'EST' },
    curtailed: { '1920': 279 }                         // the season was stopped in March 2020
  }
};
const CURRENT = '2627';                                 // the season in progress is used as it stands
const pad = n => String(n).padStart(2, '0');
const SEASONS = [];
for (let y = 93; y <= 99; y++) SEASONS.push(pad(y) + pad(y + 1));
for (let y = 0; y <= 26; y++) SEASONS.push(pad(y) + pad(y + 1));
const seasonLabel = s => (+s.slice(0, 2) >= 93 ? '19' : '20') + s.slice(0, 2) + '–' + s.slice(2);

function parseCsv(text) {
  const rows = [];
  let row = [], field = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') field += c;
      else if (text[i + 1] === '"') { field += '"'; i++; }
      else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
    else if (c !== '\r') field += c;
  }
  if (field.length || row.length) { row.push(field); rows.push(row); }
  return rows;
}
function isoDate(s) {
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s || '');
  if (m) return m[1] + '-' + pad(+m[2]) + '-' + pad(+m[3]);
  m = /^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/.exec(s || '');          // football-data.co.uk: 14/08/93 or 14/08/1993
  if (!m) return null;
  let y = +m[3];
  if (y < 100) y += y < 30 ? 2000 : 1900;
  const mo = +m[2], d = +m[1];
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  return y + '-' + pad(mo) + '-' + pad(d);
}

// record of the matches between two teams; ids in alphabetical order
function newRecord(a, b, source) {
  return { s: source, p: 0, w: [0, 0], d: 0, g: [0, 0], y: [9999, 0], l: null, k: [] };
}
function addMatch(rec, a, b, date, home, hg, ag, extra) {
  const hi = home === a ? 0 : 1, ai = 1 - hi, year = +date.slice(0, 4);
  rec.p++;
  if (hg > ag) rec.w[hi]++; else if (hg < ag) rec.w[ai]++; else rec.d++;
  rec.g[hi] += hg; rec.g[ai] += ag;
  if (year < rec.y[0]) rec.y[0] = year;
  if (year > rec.y[1]) rec.y[1] = year;
  if (!rec.l || date >= rec.l[0]) rec.l = [date, hi, hg, ag].concat(extra || []);
}
const pairKey = (a, b) => [a, b].sort().join('-');
const norm = s => fold(s).replace(/[^a-z0-9]/g, '');
const tokens = s => fold(s).split(/[^a-z0-9]+/).filter(t => t.length >= 4);

function readLeague(code, cfg) {
  const records = new Map(), seenNames = new Set(), unmapped = new Set(), skipped = [];
  let matches = 0, first = '9999', last = '0000';
  for (const s of SEASONS) {
    const file = path.join(dir, 'fd', code, s + '.csv');
    if (!fs.existsSync(file)) { skipped.push(s + ' (no file)'); continue; }
    const rows = parseCsv(fs.readFileSync(file, 'utf8'));
    const H = rows[0] || [], col = n => H.indexOf(n);
    const ih = col('HomeTeam'), ia = col('AwayTeam'), ig = col('FTHG'), it = col('FTAG'), id = col('Date');
    if ([ih, ia, ig, it, id].some(i => i < 0)) { skipped.push(s + ' (columns missing)'); continue; }
    const games = [], teams = new Set(), seen = new Set(), idsInFile = new Set();
    let bad = 0, repeated = 0;
    for (let i = 1; i < rows.length; i++) {
      const r = rows[i];
      if (!r[ih] && !r[ia]) continue;
      const hg = parseInt(r[ig], 10), ag = parseInt(r[it], 10), date = isoDate(r[id]);
      if (!r[ih] || !r[ia] || r[ih] === r[ia] || !(hg >= 0) || !(ag >= 0) || !date) { bad++; continue; }
      const k = r[ih] + '>' + r[ia];
      if (seen.has(k)) repeated++;
      seen.add(k);
      teams.add(r[ih]); teams.add(r[ia]);
      games.push([date, r[ih], r[ia], hg, ag]);
    }
    const T = teams.size, expected = (cfg.curtailed && cfg.curtailed[s]) || T * (T - 1);
    if (bad || repeated || (s !== CURRENT && games.length !== expected)) {
      if (s !== CURRENT) { skipped.push(s + ' (' + games.length + ' of ' + expected + ' matches' + (bad ? ', ' + bad + ' unreadable' : '') + (repeated ? ', ' + repeated + ' repeated' : '') + ')'); continue; }
      throw new Error(code + ' ' + s + ': the current season file is damaged');
    }
    for (const name of teams) {
      const id2 = cfg.names[name];
      if (!id2) { unmapped.add(name); continue; }
      if (idsInFile.has(id2)) throw new Error(code + ' ' + s + ': two names for ' + id2);
      idsInFile.add(id2);
      seenNames.add(name);
    }
    games.forEach(g => {
      const h = cfg.names[g[1]], a = cfg.names[g[2]];
      if (!h || !a) return;
      const key = pairKey(h, a), rec = records.get(key) || newRecord(h, a, code);
      addMatch(rec, key.split('-')[0], key.split('-')[1], g[0], h, g[3], g[4]);
      records.set(key, rec);
    });
    matches += games.length;
    games.forEach(g => { if (g[0] < first) first = g[0]; if (g[0] > last) last = g[0]; });
  }
  // the name list must match the files exactly: no stale alias, no spelling that was missed
  const stale = Object.keys(cfg.names).filter(n => !seenNames.has(n));
  if (stale.length) throw new Error(code + ': name not in any season file: ' + stale.join(', '));
  const byNorm = {}, byToken = {};
  Object.keys(cfg.names).forEach(n => { byNorm[norm(n)] = n; tokens(n).forEach(t => { (byToken[t] = byToken[t] || []).push(n); }); });
  const missed = Array.from(unmapped).filter(n => byNorm[norm(n)] || tokens(n).some(t => byToken[t]));
  if (missed.length) console.warn('  check these ' + code + ' names are not one of ours: ' + missed.join(', '));
  return { records, matches, first, last, skipped };
}

function readNations() {
  const ds = datasets.nations, byName = {};
  ds.nodes.forEach(n => { byName[n.full] = n.id; });
  const rows = parseCsv(fs.readFileSync(path.join(dir, 'results.csv'), 'utf8'));
  const H = rows[0] || [], col = n => H.indexOf(n);
  const id = col('date'), ih = col('home_team'), ia = col('away_team'), ig = col('home_score'), it = col('away_score'), ito = col('tournament');
  if ([id, ih, ia, ig, it].some(i => i < 0)) throw new Error('results.csv: columns missing');
  const records = new Map(), seen = new Set();
  let matches = 0, first = '9999', last = '0000', bad = 0;
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (!r[ih] && !r[ia]) continue;
    const hg = parseInt(r[ig], 10), ag = parseInt(r[it], 10), date = isoDate(r[id]);
    if (!r[ih] || !r[ia] || !(hg >= 0) || !(ag >= 0) || !date) { bad++; continue; }
    matches++;
    if (date < first) first = date;
    if (date > last) last = date;
    const h = byName[r[ih]], a = byName[r[ia]];
    if (h) seen.add(r[ih]);
    if (a) seen.add(r[ia]);
    if (!h || !a || h === a) continue;
    const key = pairKey(h, a), rec = records.get(key) || newRecord(h, a, 'INT');
    addMatch(rec, key.split('-')[0], key.split('-')[1], date, h, hg, ag, [r[ito] || '']);
    records.set(key, rec);
  }
  if (bad) throw new Error('results.csv: ' + bad + ' unreadable rows');
  const missing = Object.keys(byName).filter(n => !seen.has(n));
  if (missing.length) throw new Error('results.csv: no matches for ' + missing.join(', '));
  return { records, matches, first, last, skipped: [] };
}

/* ---------- read the sources ---------- */
const leagueRecords = {};
Object.keys(LEAGUES).forEach(code => { leagueRecords[code] = readLeague(code, LEAGUES[code]); });
const nations = readNations();

/* ---------- which record belongs to which rivalry ---------- */
const leagueOf = {};                                   // club key -> league code, from the league datasets
const codeOfDataset = {};
Object.keys(LEAGUES).forEach(code => {
  datasets[LEAGUES[code].key].nodes.forEach(n => { leagueOf[clubKey(n)] = code; });
  codeOfDataset[LEAGUES[code].key] = code;
});

const out = { club: {}, nation: {} };
const coverage = {};
Object.keys(datasets).forEach(key => {
  const ds = datasets[key], have = new Set(), byId = {};
  ds.nodes.forEach(n => { byId[n.id] = n; });
  ds.links.forEach(l => {
    let code = null;
    if (ds.nation) code = 'INT';
    else if (codeOfDataset[key]) code = codeOfDataset[key];
    else if (key === 'world') {                       // two clubs of the same league, matched by club and not by id
      const ca = leagueOf[clubKey(byId[l.a])], cb = leagueOf[clubKey(byId[l.b])];
      if (ca && ca === cb) code = ca;
    }
    if (!code) return;
    const bucket = code === 'INT' ? out.nation : out.club, k = pairKey(l.a, l.b);
    const rec = (code === 'INT' ? nations.records : leagueRecords[code].records).get(k);
    if (!rec || !rec.p) return;
    if (bucket[k] && bucket[k].s !== rec.s) throw new Error('two sources for ' + k + ' in ' + key);
    if (!bucket[k]) bucket[k] = Object.assign({}, rec, { k: [] });
    if (!bucket[k].k.includes(key)) bucket[k].k.push(key);
    have.add(k);
  });
  coverage[key] = have.size + '/' + ds.links.length;
});

/* ---------- sources ---------- */
const sources = {};
Object.keys(LEAGUES).forEach(code => {
  const r = leagueRecords[code], used = SEASONS.filter(s => !r.skipped.some(x => x.startsWith(s)));
  const firstSeason = used[0], lastSeason = used[used.length - 1];
  sources[code] = {
    name: LEAGUES[code].name,
    text: LEAGUES[code].name + ' matches, ' + seasonLabel(firstSeason) + ' to ' + seasonLabel(lastSeason) + (r.skipped.length ? ' (no data for ' + r.skipped.map(x => seasonLabel(x.slice(0, 4))).join(', ') + ')' : ''),
    by: 'football-data.co.uk',
    from: +r.first.slice(0, 4), to: +r.last.slice(0, 4), asOf: r.last
  };
});
sources.INT = {
  name: 'International',
  text: 'International matches, ' + nations.first.slice(0, 4) + ' to ' + nations.last.slice(0, 4),
  by: 'martj42/international_results',
  from: +nations.first.slice(0, 4), to: +nations.last.slice(0, 4), asOf: nations.last
};

/* ---------- write ---------- */
const j = v => JSON.stringify(v);
const lines = [];
lines.push('/*');
lines.push(' * Head-to-head records for the rivalries of the page. Generated by tools/build-h2h.js; do not edit by hand.');
lines.push(' *');
lines.push(' * Records: s = source (see sources), p = matches played, w = wins of the two teams (ids in alphabetical');
lines.push(' * order), d = draws, g = goals of the two teams, y = first and last year with a match, l = last match');
lines.push(' * [date, team at home (0 or 1), home goals, away goals, tournament], k = datasets that show the record.');
lines.push(' */');
lines.push('module.exports = {');
lines.push('  sources: {');
Object.keys(sources).forEach(code => {
  const s = sources[code];
  lines.push('    ' + j(code) + ': { name: ' + j(s.name) + ', text: ' + j(s.text) + ', by: ' + j(s.by) + ', from: ' + s.from + ', to: ' + s.to + ', asOf: ' + j(s.asOf) + ' },');
});
lines.push('  },');
['club', 'nation'].forEach((bucket, bi) => {
  lines.push('  ' + bucket + ': {');
  Object.keys(out[bucket]).sort().forEach(k => {
    const r = out[bucket][k];
    lines.push('    ' + j(k) + ': { s: ' + j(r.s) + ', p: ' + r.p + ', w: ' + j(r.w) + ', d: ' + r.d + ', g: ' + j(r.g) + ', y: ' + j(r.y) + ', l: ' + j(r.l) + ', k: ' + j(r.k) + ' },');
  });
  lines.push('  }' + (bi ? '' : ','));
});
lines.push('};');
const text = lines.join('\n') + '\n';
fs.writeFileSync(path.join(__dirname, '..', 'src', 'h2h.js'), text);

const count = Object.keys(out.club).length + Object.keys(out.nation).length;
console.log('src/h2h.js written: ' + Buffer.byteLength(text) + ' bytes, ' + count + ' records.');
Object.keys(LEAGUES).forEach(code => {
  const r = leagueRecords[code];
  console.log('  ' + code.padEnd(3) + ' ' + String(r.matches).padStart(6) + ' matches, ' + r.first + ' to ' + r.last + (r.skipped.length ? ', skipped: ' + r.skipped.join('; ') : ''));
});
console.log('  INT ' + String(nations.matches).padStart(6) + ' matches, ' + nations.first + ' to ' + nations.last);
console.log('  rivalries with a record: ' + Object.keys(coverage).map(k => k + ' ' + coverage[k]).join(', '));
