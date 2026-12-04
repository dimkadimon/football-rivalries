#!/usr/bin/env node
/*
 * Generates src/h2h.js: the head-to-head records shown when a rivalry is selected.
 *
 * Sources (downloaded by tools/fetch-h2h.js, not stored in the repository):
 *   - International matches, 1872 to today: martj42/international_results (results.csv)
 *   - English clubs, every competition: 11v11.com
 *   - Clubs of Spain, Germany, Italy, France, Argentina and Brazil, and pairings between
 *     two European leagues, every competition: Transfermarkt
 *   - League matches, 1993-94 to 2026-27: football-data.co.uk, top division of England
 *     (E0), Spain (SP1), Germany (D1), Italy (I1) and France (F1). Only used for a pairing
 *     the two all-competitions sites do not have, and then the record says so.
 *
 * Usage (from the repository root):
 *   node tools/fetch-h2h.js /tmp/h2h-src
 *   node tools/build-h2h.js /tmp/h2h-src
 *
 * What is counted
 *   - The matches in the sources' lists: league, cup and European ties. Neither site lists
 *     friendlies (the one exception is the Premier League Asia Trophy on three 11v11 pages,
 *     which 11v11 counts and so does this record).
 *   - A match is a win, a draw or a loss by its score after extra time. A cup tie decided
 *     on penalties is a draw, as in the official record of the match (11v11 and
 *     Transfermarkt give it to the winner of the shoot-out); the goals are the goals of the
 *     match itself.
 *
 * The output is checked in, so this only needs to be re-run to add a competition or
 * refresh the records.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { datasets, pairKey, LEAGUES, ALL_COMPETITIONS, rivalries, pairings } = require('./h2h-config.js');

const dir = process.argv[2];
if (!dir) { console.error('Usage: node tools/build-h2h.js <folder written by tools/fetch-h2h.js>'); process.exit(2); }

const pad = n => String(n).padStart(2, '0');
const MONTHS = { Jan: 1, Feb: 2, Mar: 3, Apr: 4, May: 5, Jun: 6, Jul: 7, Aug: 8, Sep: 9, Oct: 10, Nov: 11, Dec: 12 };
const CURRENT = '2627';                                 // the league season in progress is used as it stands
const seasons = [];
for (let y = 93; y <= 99; y++) seasons.push(pad(y) + pad(y + 1));
for (let y = 0; y <= 26; y++) seasons.push(pad(y) + pad(y + 1));
const seasonLabel = s => (+s.slice(0, 2) >= 93 ? '19' : '20') + s.slice(0, 2) + '–' + s.slice(2);
const FRIENDLY = /friendly|testimonial|benefit|exhibition|trial|champions cup|emirates cup|audi cup|telekom cup|florida cup|summer tour|indoor/i;
const normName = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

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
  m = /^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/.exec(s || '');          // 14/08/93, 14/08/1993
  if (m) {
    let y = +m[3];
    if (y < 100) y += y < 30 ? 2000 : 1900;
    const mo = +m[2], d = +m[1];
    if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
    return y + '-' + pad(mo) + '-' + pad(d);
  }
  m = /^(\d{1,2}) ([A-Z][a-z]{2}) (\d{4})$/.exec(s || '');        // 11 Nov 1893
  if (m && MONTHS[m[2]]) return m[3] + '-' + pad(MONTHS[m[2]]) + '-' + pad(+m[1]);
  return null;
}
const decode = s => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ');
const text = s => decode(String(s).replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();

// The record of the matches between two teams, a and b, the ids in alphabetical order.
// addResult takes the goals of a and of b, the team at home (0 = a, 1 = b, -1 = not known)
// and whether the match counts (a friendly does not). winner is the team that won a
// shoot-out when the goals are level.
function newRecord(source) { return { s: source, p: 0, w: [0, 0], d: 0, g: [0, 0], f: null, l: null }; }
function addResult(rec, date, ga, gb, competition, home, note, counts, winner) {
  if (!rec.f || date < rec.f[0]) rec.f = [date, competition];
  if (!counts) return;
  rec.p++;
  const w = winner === undefined || winner < 0 ? (ga > gb ? 0 : ga < gb ? 1 : -1) : winner;
  if (w === 0) rec.w[0]++; else if (w === 1) rec.w[1]++; else rec.d++;
  rec.g[0] += ga; rec.g[1] += gb;
  if (!rec.l || date >= rec.l.date) rec.l = { date, home, hg: home === 1 ? gb : ga, ag: home === 1 ? ga : gb, competition, note: note || '' };
}
const put = (map, key, rec) => { if (!map.has(key)) map.set(key, rec); return map.get(key); };
const range = (records, first, last, date) => { if (date < first) first = date; if (date > last) last = date; return [first, last]; };

/* ---------- international matches ---------- */
function readNations() {
  const byName = {};
  datasets.nations.nodes.forEach(n => { byName[n.full] = n.id; });
  const rows = parseCsv(fs.readFileSync(path.join(dir, 'results.csv'), 'utf8'));
  const H = rows[0] || [], col = n => H.indexOf(n);
  const id = col('date'), ih = col('home_team'), ia = col('away_team'), ig = col('home_score'), it = col('away_score'), ito = col('tournament'), ine = col('neutral');
  if ([id, ih, ia, ig, it].some(i => i < 0)) throw new Error('results.csv: columns missing');
  const records = new Map(), seen = new Set();
  let matches = 0, first = '9999-99-99', last = '0000-00-00', bad = 0;
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (!r[ih] && !r[ia]) continue;
    const hg = parseInt(r[ig], 10), ag = parseInt(r[it], 10), date = isoDate(r[id]);
    if (!r[ih] || !r[ia] || !(hg >= 0) || !(ag >= 0) || !date) { bad++; continue; }
    matches++;
    [first, last] = range(records, first, last, date);
    const h = byName[r[ih]], a = byName[r[ia]];
    if (h) seen.add(r[ih]);
    if (a) seen.add(r[ia]);
    if (!h || !a || h === a) continue;
    const key = pairKey(h, a), [x, y] = key.split('-'), neutral = /^true$/i.test(r[ine] || '');
    addResult(put(records, key, newRecord('INT')), date, h === x ? hg : ag, h === x ? ag : hg, r[ito] || '', h === x ? 0 : 1, neutral ? 'neutral venue' : '', true);
  }
  if (bad) throw new Error('results.csv: ' + bad + ' unreadable rows');
  const missing = Object.keys(byName).filter(n => !seen.has(n));
  if (missing.length) throw new Error('results.csv: no matches for ' + missing.join(', '));
  return { records, matches, first, last };
}

/* ---------- English clubs: 11v11.com, the record of the first club against the second ---------- */
function read11v11() {
  const names = ALL_COMPETITIONS.epl.names, records = new Map(), problems = [], competitions = new Set(), friendlies = new Set();
  let matches = 0, first = '9999-99-99', last = '0000-00-00', missing = 0, skipped = 0, shootouts = 0;
  pairings('epl').forEach(p => {
    const file = path.join(dir, '11v11', p.key + '.html');
    if (!fs.existsSync(file)) { missing++; return; }
    const html = fs.readFileSync(file, 'utf8');
    const [x, y] = p.key.split('-'), nx = normName(names[x]), ny = normName(names[y]);
    const title = /<title>([^<]*)<\/title>/.exec(html);
    if (!title || text(title[1]) !== names[x] + ' football club: record v ' + names[y]) { problems.push(p.key + ': the page is "' + (title ? text(title[1]) : 'no title') + '"'); return; }
    const rec = newRecord('11V'), listed = { p: 0, w: [0, 0], d: 0, level: 0 };
    let summary = null;
    (html.match(/<table[\s\S]*?<\/table>/gi) || []).forEach(t => {
      (t.match(/<tr[\s\S]*?<\/tr>/gi) || []).forEach(r => {
        const cells = (r.match(/<t[dh][^>]*>[\s\S]*?<\/t[dh]>/gi) || []).map(c => text(c));
        if (cells.length === 2 && /^Games (won|drawn|lost):$/.test(cells[0])) { summary = summary || {}; summary[cells[0].slice(6, -1)] = +cells[1]; }
        if (cells.length < 5 || !isoDate(cells[0])) return;
        const date = isoDate(cells[0]), m = /^(\d+)-(\d+)(.*)$/.exec(cells[3]);
        if (!m) { problems.push(p.key + ': unreadable score "' + cells[3] + '" on ' + cells[0]); return; }
        const hg = +m[1], ag = +m[2], res = cells[2];
        let ga, gb, note = '';                             // the page is the record of x, so W means x won
        if (hg === ag) {
          if (res !== 'D' && res !== 'W' && res !== 'L') { problems.push(p.key + ': result "' + res + '" on ' + cells[0]); return; }
          ga = gb = hg; listed.level++;
          if (res !== 'D') { note = (res === 'W' ? names[x] : names[y]) + ' won on penalties'; shootouts++; }   // a tie decided on penalties: a draw
        } else if (res === 'W') { ga = Math.max(hg, ag); gb = Math.min(hg, ag); }
        else if (res === 'L') { ga = Math.min(hg, ag); gb = Math.max(hg, ag); }
        else { problems.push(p.key + ': result "' + res + '" does not fit the score ' + cells[3] + ' on ' + cells[0]); return; }
        const homeText = normName(cells[1].split(' v ')[0]);
        const home = homeText.includes(nx) || nx.includes(homeText) ? 0 : homeText.includes(ny) || ny.includes(homeText) ? 1 : -1;
        competitions.add(cells[4]);
        listed.p++; if (ga > gb) listed.w[0]++; else if (ga < gb) listed.w[1]++; else listed.d++;
        addResult(rec, date, ga, gb, cells[4], home, note, true);
      });
    });
    // The page's own summary is the cross-check. It gives ties decided on penalties to the winner of the
    // shoot-out, so it can show more wins and fewer draws than the match list, but nothing else may differ.
    if (!summary || !Number.isInteger(summary.won) || !Number.isInteger(summary.drawn) || !Number.isInteger(summary.lost)) problems.push(p.key + ': no summary on the page');
    else {
      const total = summary.won + summary.drawn + summary.lost, extra = summary.won - listed.w[0] + summary.lost - listed.w[1];
      if (total !== listed.p || summary.won < listed.w[0] || summary.lost < listed.w[1] || summary.drawn > listed.d || extra > listed.level) problems.push(p.key + ': the list has ' + listed.w[0] + '/' + listed.d + '/' + listed.w[1] + ' (' + listed.p + ' matches), the summary says ' + summary.won + '/' + summary.drawn + '/' + summary.lost);
    }
    if (!rec.p) { problems.push(p.key + ': no match counted'); return; }
    if (rec.l && rec.l.home < 0) problems.push(p.key + ': cannot tell who was at home in the last match ("' + rec.l.date + '")');
    records.set(p.key, rec);
    matches += rec.p;
    [first, last] = range(records, first, last, rec.f[0]);
    [first, last] = range(records, first, last, rec.l.date);
  });
  return { records, matches, first, last, missing, skipped, shootouts, problems, competitions: Array.from(competitions).sort(), friendlies: Array.from(friendlies).sort() };
}

/* ---------- other clubs: Transfermarkt, every match between two clubs ---------- */
function readTransfermarkt() {
  const byLeague = {}, problems = [], competitions = new Set(), friendlies = new Set(), suffixes = new Set();
  let matches = 0, first = '9999-99-99', last = '0000-00-00', missing = 0, skipped = 0, pens = 0, pensUnknown = 0, repeated = 0;
  Object.keys(ALL_COMPETITIONS).filter(k => ALL_COMPETITIONS[k].source === 'TM').forEach(league => {
    const records = new Map();
    byLeague[league] = records;
    pairings(league).forEach(p => {
      const file = path.join(dir, 'tm', league, p.key + '.json');
      if (!fs.existsSync(file)) { missing++; return; }
      const data = JSON.parse(fs.readFileSync(file, 'utf8')), rec = newRecord('TM'), [x, y] = p.key.split('-');
      if (data.a !== x || data.b !== y) { problems.push(league + ' ' + p.key + ': the file is for ' + data.a + '-' + data.b); return; }
      const seen = new Set();
      data.rows.forEach(r => {
        const m = /^(\d+):(\d+)(.*)$/.exec(r.result || ''), date = isoDate(r.date);
        if (!m || !date) return;                            // a fixture that has not been played
        const k = [r.season, r.competition, r.round, r.venue, r.date, r.result].join('|');
        if (seen.has(k)) { repeated++; return; }
        seen.add(k);
        const suffix = m[3].trim();
        if (suffix) suffixes.add(suffix);
        let hg = +m[1], ag = +m[2], note = '';
        if (/on pens/i.test(suffix)) {                      // the shoot-out score is shown, not the score of the match
          pens++;
          const s = /^(\d+):(\d+)$/.exec(r.score || '');
          if (s) { hg = +s[1]; ag = +s[2]; } else { hg = ag = 0; pensUnknown++; rec.u = (rec.u || 0) + 1; }   // the site gives no score for these
          note = m[1] + '–' + m[2] + ' pens';
        } else if (/aet/i.test(suffix)) note = 'after extra time';
        const friendly = FRIENDLY.test(r.competition || '');
        if (friendly) { friendlies.add(r.competition); skipped++; }
        competitions.add(r.competition);
        const away = r.venue === 'A';
        addResult(rec, date, away ? ag : hg, away ? hg : ag, r.competition || '', away ? 1 : 0, note, !friendly);   // a tie decided on penalties stays a draw
      });
      if (!rec.p) { problems.push(league + ' ' + p.key + ': no match counted'); return; }
      if (rec.d * 2 > rec.p) problems.push(league + ' ' + p.key + ': ' + rec.d + ' draws in ' + rec.p + ' matches, check the results');
      records.set(p.key, rec);
      matches += rec.p;
      [first, last] = range(records, first, last, rec.f[0]);
      [first, last] = range(records, first, last, rec.l.date);
    });
  });
  return { byLeague, matches, first, last, missing, skipped, pens, pensUnknown, repeated, problems, competitions: Array.from(competitions).sort(), friendlies: Array.from(friendlies).sort(), suffixes: Array.from(suffixes).sort() };
}

/* ---------- league matches since 1993-94: football-data.co.uk (fallback) ---------- */
function readLeague(code, cfg) {
  const records = new Map(), seenNames = new Set(), unmapped = new Set(), skipped = [];
  let matches = 0, first = '9999-99-99', last = '0000-00-00';
  for (const s of seasons) {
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
      const key = pairKey(h, a), [x, y] = key.split('-');
      addResult(put(records, key, newRecord(code)), g[0], h === x ? g[3] : g[4], h === x ? g[4] : g[3], cfg.name, h === x ? 0 : 1, '', true);
    });
    matches += games.length;
    games.forEach(g => { [first, last] = range(records, first, last, g[0]); });
  }
  // the name list must match the files exactly: no stale alias, no spelling that was missed
  const stale = Object.keys(cfg.names).filter(n => !seenNames.has(n));
  if (stale.length) throw new Error(code + ': name not in any season file: ' + stale.join(', '));
  const byNorm = {}, byToken = {};
  const norm = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const tokens = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z0-9]+/).filter(t => t.length >= 4);
  Object.keys(cfg.names).forEach(n => { byNorm[norm(n)] = n; tokens(n).forEach(t => { (byToken[t] = byToken[t] || []).push(n); }); });
  const missed = Array.from(unmapped).filter(n => byNorm[norm(n)] || tokens(n).some(t => byToken[t]));
  if (missed.length) console.warn('  check these ' + code + ' names are not one of ours: ' + missed.join(', '));
  return { records, matches, first, last, skipped };
}

/* ---------- read the sources ---------- */
const nations = readNations();
const england = read11v11();
const europe = readTransfermarkt();
const leagues = {};
Object.keys(LEAGUES).forEach(code => { leagues[code] = readLeague(code, LEAGUES[code]); });
const allComp = Object.assign({ epl: england.records }, europe.byLeague);
const codeOfLeague = {};
Object.keys(LEAGUES).forEach(code => { codeOfLeague[LEAGUES[code].key] = code; });

/* ---------- which record belongs to which rivalry ---------- */
const out = { club: {}, nation: {} };
const coverage = {}, fallbacks = [];
rivalries.forEach(r => {
  if (!r.league) return;
  const key = pairKey(r.a, r.b);
  let rec = null;
  if (r.league === 'nations') rec = nations.records.get(key);
  else {
    rec = (allComp[r.league] || new Map()).get(key);
    if ((!rec || !rec.p) && codeOfLeague[r.league]) {      // not on the all-competitions site: the league record since 1993
      rec = leagues[codeOfLeague[r.league]].records.get(key);
      if (rec && rec.p) fallbacks.push(r.dataset + ' ' + key);
    }
  }
  if (!rec || !rec.p) return;
  const bucket = r.league === 'nations' ? out.nation : out.club;
  if (bucket[key] && (bucket[key].s !== rec.s || bucket[key].p !== rec.p || bucket[key].f[0] !== rec.f[0])) throw new Error('two different records for ' + key + ' in ' + r.dataset);
  if (!bucket[key]) bucket[key] = Object.assign({}, rec, { k: [] });
  if (!bucket[key].k.includes(r.dataset)) bucket[key].k.push(r.dataset);
  coverage[r.dataset] = (coverage[r.dataset] || 0) + 1;
});
const total = {};
Object.keys(datasets).forEach(k => { total[k] = datasets[k].links.length; });

/* ---------- sources ---------- */
const sources = {};
sources.INT = { name: 'International', text: 'International matches, ' + nations.first.slice(0, 4) + ' to ' + nations.last.slice(0, 4), by: 'martj42/international_results', all: true, asOf: nations.last };
sources['11V'] = { name: 'English clubs', text: 'All competitions', by: '11v11', all: true, pens: true, asOf: england.last };
sources.TM = { name: 'Club matches', text: 'All competitions', by: 'Transfermarkt', all: true, pens: true, asOf: europe.last };
Object.keys(LEAGUES).forEach(code => {
  const r = leagues[code], used = seasons.filter(s => !r.skipped.some(x => x.startsWith(s)));
  sources[code] = {
    name: LEAGUES[code].name,
    text: LEAGUES[code].name + ' matches, ' + seasonLabel(used[0]) + ' to ' + seasonLabel(used[used.length - 1]) + (r.skipped.length ? ' (no data for ' + r.skipped.map(x => seasonLabel(x.slice(0, 4))).join(', ') + ')' : ''),
    by: 'football-data.co.uk', all: false, asOf: r.last
  };
});
// a source that is not used by any record is not shipped
const usedSources = new Set(Object.keys(out.club).map(k => out.club[k].s).concat(Object.keys(out.nation).map(k => out.nation[k].s)));
Object.keys(sources).forEach(code => { if (!usedSources.has(code)) delete sources[code]; });

/* ---------- write ---------- */
const j = v => JSON.stringify(v);
const lines = [];
lines.push('/*');
lines.push(' * Head-to-head records for the rivalries of the page. Generated by tools/build-h2h.js; do not edit by hand.');
lines.push(' *');
lines.push(' * Records: s = source (see sources), p = matches played, w = wins of the two teams (ids in alphabetical');
lines.push(' * order), d = draws, g = goals of the two teams, f = first meeting [date, competition], l = last meeting');
lines.push(' * [date, team at home (0 or 1), home goals, away goals, competition, note], k = datasets that show the record,');
lines.push(' * u = matches whose score the source does not give (their goals are not in g).');
lines.push(' * A source with all = true covers every competition, so f is the first meeting ever.');
lines.push(' */');
lines.push('module.exports = {');
lines.push('  sources: {');
Object.keys(sources).forEach(code => {
  const s = sources[code];
  lines.push('    ' + j(code) + ': { name: ' + j(s.name) + ', text: ' + j(s.text) + ', by: ' + j(s.by) + ', all: ' + s.all + (s.pens ? ', pens: true' : '') + ', asOf: ' + j(s.asOf) + ' },');
});
lines.push('  },');
['club', 'nation'].forEach((bucket, bi) => {
  lines.push('  ' + bucket + ': {');
  Object.keys(out[bucket]).sort().forEach(k => {
    const r = out[bucket][k], l = r.l && r.l.home >= 0 ? [r.l.date, r.l.home, r.l.hg, r.l.ag, r.l.competition].concat(r.l.note ? [r.l.note] : []) : null;
    lines.push('    ' + j(k) + ': { s: ' + j(r.s) + ', p: ' + r.p + ', w: ' + j(r.w) + ', d: ' + r.d + ', g: ' + j(r.g) + ', f: ' + j(r.f) + ', l: ' + j(l) + ', k: ' + j(r.k) + (r.u ? ', u: ' + r.u : '') + ' },');
  });
  lines.push('  }' + (bi ? '' : ','));
});
lines.push('};');
const outText = lines.join('\n') + '\n';
fs.writeFileSync(path.join(__dirname, '..', 'src', 'h2h.js'), outText);

const count = Object.keys(out.club).length + Object.keys(out.nation).length;
console.log('src/h2h.js written: ' + Buffer.byteLength(outText) + ' bytes, ' + count + ' records.');
console.log('  INT  ' + String(nations.matches).padStart(6) + ' matches, ' + nations.first + ' to ' + nations.last);
console.log('  11V  ' + String(england.matches).padStart(6) + ' matches, ' + england.first + ' to ' + england.last + (england.missing ? ', ' + england.missing + ' pairings not downloaded' : '') + (england.skipped ? ', ' + england.skipped + ' friendlies left out' : ''));
console.log('  TM   ' + String(europe.matches).padStart(6) + ' matches, ' + europe.first + ' to ' + europe.last + (europe.missing ? ', ' + europe.missing + ' pairings not downloaded' : '') + (europe.skipped ? ', ' + europe.skipped + ' friendlies left out' : '') + (europe.repeated ? ', ' + europe.repeated + ' repeated rows dropped' : ''));
console.log('       penalty shoot-outs counted as draws: ' + europe.pens + ' on Transfermarkt' + (europe.pensUnknown ? ' (' + europe.pensUnknown + ' without a score, so no goals)' : '') + '; 11v11 pages mark ' + england.shootouts + ' of theirs as wins');
Object.keys(LEAGUES).forEach(code => {
  const r = leagues[code];
  console.log('  ' + code.padEnd(4) + ' ' + String(r.matches).padStart(6) + ' matches, ' + r.first + ' to ' + r.last + (r.skipped.length ? ', skipped: ' + r.skipped.join('; ') : ''));
});
console.log('  competitions, 11v11: ' + england.competitions.join(' | '));
console.log('  competitions, Transfermarkt: ' + europe.competitions.join(' | '));
console.log('  result notes, Transfermarkt: ' + europe.suffixes.join(' | '));
if (england.friendlies.length || europe.friendlies.length) console.log('  friendlies left out: ' + england.friendlies.concat(europe.friendlies).join(' | '));
england.problems.concat(europe.problems).forEach(p => console.warn('  check ' + p));
console.log('  rivalries with a record: ' + Object.keys(total).map(k => k + ' ' + (coverage[k] || 0) + '/' + total[k]).join(', '));
if (fallbacks.length) console.log('  league-only fallback: ' + fallbacks.join(', '));
