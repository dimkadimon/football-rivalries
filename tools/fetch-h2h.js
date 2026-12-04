#!/usr/bin/env node
/*
 * Downloads the public match results that tools/build-h2h.js turns into the
 * head-to-head records shown in the page.
 *
 *   node tools/fetch-h2h.js <directory>
 *
 * Sources
 *   - International matches, 1872 to today: martj42/international_results (results.csv)
 *   - English clubs, every competition: 11v11.com, one page per pairing
 *   - Clubs of Spain, Germany, Italy and France, and the pairings between two of the five
 *     European leagues in the World clubs list, every competition: Transfermarkt, one page
 *     per pairing
 *   - League matches, 1993-94 to 2026-27: football-data.co.uk, top division of England (E0),
 *     Spain (SP1), Germany (D1), Italy (I1) and France (F1). Only used for a pairing that
 *     the two sites above do not have.
 *
 * 11v11 and Transfermarkt need Playwright (npm install --no-save playwright && npx
 * playwright install chromium): neither site answers a plain HTTP client.
 *
 * The files are not stored in the repository; the generated src/h2h.js is.
 * A download is kept only when the whole file arrived (status 200, the byte count matches
 * Content-Length, and the last line is complete).
 */
'use strict';
const fs = require('fs');
const path = require('path');
const https = require('https');
const { ALL_COMPETITIONS, LEAGUES, slug, pairings } = require('./h2h-config.js');

const dir = process.argv[2];
if (!dir) { console.error('usage: node tools/fetch-h2h.js <directory>'); process.exit(2); }

const NATIONS_URL = 'https://raw.githubusercontent.com/martj42/international_results/master/results.csv';
const LEAGUE_URL = (code, season) => 'https://www.football-data.co.uk/mmz4281/' + season + '/' + code + '.csv';
const E11_URL = (team, opponent) => 'https://www.11v11.com/teams/' + slug(team) + '/tab/opposingTeams/opposition/' + encodeURIComponent(opponent) + '/';
const pad = n => String(n).padStart(2, '0');
const seasons = [];
for (let y = 93; y <= 99; y++) seasons.push(pad(y) + pad(y + 1));
for (let y = 0; y <= 26; y++) seasons.push(pad(y) + pad(y + 1));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const norm = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

function download(url, redirects) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36' }, timeout: 60000 }, res => {
      const move = res.headers.location;
      if (res.statusCode >= 300 && res.statusCode < 400 && move) {
        res.resume();
        if (redirects <= 0) return reject(new Error('too many redirects'));
        return resolve(download(new URL(move, url).href, redirects - 1));
      }
      if (res.statusCode !== 200) { res.resume(); return reject(new Error('HTTP ' + res.statusCode)); }
      const parts = [];
      res.on('data', c => parts.push(c));
      res.on('end', () => {
        if (!res.complete) return reject(new Error('connection closed early'));
        const body = Buffer.concat(parts), want = parseInt(res.headers['content-length'] || '0', 10);
        if (want && want !== body.length) return reject(new Error('got ' + body.length + ' of ' + want + ' bytes'));
        resolve(body);
      });
      res.on('error', reject);
    });
    req.on('timeout', () => { req.destroy(new Error('timed out')); });
    req.on('error', reject);
  });
}

async function retry(job, tries) {
  for (let attempt = 1; ; attempt++) {
    try { return await job(); }
    catch (e) { if (attempt >= tries) throw e; await sleep(1500); }
  }
}

async function save(url, file) {
  const body = await retry(() => download(url, 5), 3);
  const text = body.toString('utf8').replace(/^\uFEFF/, '');
  if (!text.endsWith('\n')) throw new Error('file ends in the middle of a line');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
  return text;
}

async function fetchCsv() {
  const jobs = [{ url: NATIONS_URL, file: path.join(dir, 'results.csv') }];
  for (const code of Object.keys(LEAGUES)) for (const s of seasons) jobs.push({ url: LEAGUE_URL(code, s), file: path.join(dir, 'fd', code, s + '.csv') });
  let failed = 0, done = 0;
  const worker = async () => {
    for (;;) {
      const job = jobs.shift();
      if (!job) return;
      try { await save(job.url, job.file); }
      catch (e) { failed++; console.error('  FAILED ' + path.relative(dir, job.file) + ': ' + e.message); }
      done++;
    }
  };
  await Promise.all([worker(), worker(), worker(), worker(), worker(), worker()]);
  console.log('Match results: ' + done + ' files downloaded' + (failed ? ', ' + failed + ' failed' : '') + '.');
  return failed;
}

// 11v11.com and Transfermarkt: a real browser is needed for both
async function fetchBrowser() {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.warn('11v11 and Transfermarkt skipped: Playwright is not installed (npm install --no-save playwright && npx playwright install chromium).'); return 0; }
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36', locale: 'en-US' });
  const page = await ctx.newPage();
  const open = async url => {
    for (let attempt = 1; ; attempt++) {
      try {
        const resp = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
        if (!resp || resp.status() !== 200) throw new Error('HTTP ' + (resp ? resp.status() : 'no response'));
        await page.waitForTimeout(1300);
        return resp;
      } catch (e) {
        if (attempt >= 3) throw e;
        await sleep(5000 * attempt);
      }
    }
  };
  const write = (file, text) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, text); };
  let failed = 0;

  // 11v11.com: the page of the first club with its record against the second one
  const names = ALL_COMPETITIONS.epl.names;
  let done = 0;
  for (const p of pairings('epl')) {
    const file = path.join(dir, '11v11', p.key + '.html');
    if (fs.existsSync(file) && fs.statSync(file).size > 2000) { done++; continue; }
    try {
      const resp = await open(E11_URL(names[p.a], names[p.b]));
      const title = await page.title();
      if (title !== names[p.a] + ' football club: record v ' + names[p.b]) throw new Error('unexpected page: ' + title);
      write(file, await resp.body());
      done++;
    } catch (e) { failed++; console.error('  FAILED 11v11 ' + p.key + ': ' + e.message); }
    await sleep(600);
  }
  const e11Failed = failed;
  console.log('11v11: ' + done + ' of ' + pairings('epl').length + ' pairings' + (failed ? ', ' + failed + ' failed' : '') + '.');

  // Transfermarkt: every match between two clubs, all competitions, page by page
  failed = 0;
  const leagues = Object.keys(ALL_COMPETITIONS).filter(k => ALL_COMPETITIONS[k].source === 'TM');
  const pairs = [];
  leagues.forEach(k => pairings(k).forEach(p => pairs.push({ league: k, a: p.a, b: p.b, key: p.key })));
  const clubFile = path.join(dir, 'tm', 'clubs.json'), ids = {};
  if (fs.existsSync(clubFile)) Object.assign(ids, JSON.parse(fs.readFileSync(clubFile, 'utf8')));

  // club ids, from the site search; the name found must be the one in the configuration
  const wanted = {};
  pairs.forEach(p => { wanted[ALL_COMPETITIONS[p.league].names[p.a]] = 1; wanted[ALL_COMPETITIONS[p.league].names[p.b]] = 1; });
  for (const name of Object.keys(wanted)) {
    if (ids[name]) continue;
    try {
      await open('https://www.transfermarkt.com/schnellsuche/ergebnis/schnellsuche?query=' + encodeURIComponent(name));
      const found = await page.evaluate(() => Array.from(document.querySelectorAll('a[href*="/startseite/verein/"]')).map(a => { const row = a.closest('tr'); return { name: (a.innerText || a.getAttribute('title') || '').trim(), href: a.getAttribute('href'), senior: !!row && /€/.test(row.innerText) }; }).filter((x, i, arr) => x.name && arr.findIndex(y => y.href === x.href) === i));
      // a reserve or youth side can carry the same name; the senior club is the one with a market value
      const hit = found.find(f => norm(f.name) === norm(name) && f.senior) || found.find(f => norm(f.name) === norm(name));
      if (!hit) throw new Error('no club named "' + name + '" (found: ' + found.slice(0, 6).map(f => f.name).join(', ') + ')');
      ids[name] = +/\/verein\/(\d+)/.exec(hit.href)[1];
      write(clubFile, JSON.stringify(ids, null, 1));
    } catch (e) { failed++; console.error('  FAILED club ' + name + ': ' + e.message); }
    await sleep(500);
  }

  done = 0;
  for (const p of pairs) {
    const file = path.join(dir, 'tm', p.league, p.key + '.json');
    if (fs.existsSync(file) && fs.statSync(file).size > 50) { done++; continue; }
    const ia = ids[ALL_COMPETITIONS[p.league].names[p.a]], ib = ids[ALL_COMPETITIONS[p.league].names[p.b]];
    if (!ia || !ib) { failed++; console.error('  FAILED ' + p.league + ' ' + p.key + ': unknown club id'); continue; }
    const rows = [];
    try {
      for (let n = 1; n <= 12; n++) {
        await open('https://www.transfermarkt.com/x/bilanzdetail/verein/' + ia + '/gegner_id/' + ib + (n > 1 ? '/page/' + n : ''));
        const info = await page.evaluate(() => {
          const t = document.querySelector('table.items');
          if (!t) return null;
          const head = Array.from(t.rows[0].cells).map(c => c.innerText.trim());
          const body = Array.from(t.rows).slice(1).map(r => Array.from(r.cells).map(c => c.innerText.replace(/\s+/g, ' ').trim()));
          const reports = Array.from(t.rows).slice(1).map(r => { const a = r.querySelector('a.ergebnis-link'); return a ? a.getAttribute('href') : ''; });
          const numbers = Array.from(document.querySelectorAll('.tm-pagination a')).map(a => parseInt(a.innerText, 10)).filter(x => x > 0);
          const last = document.querySelector('.tm-pagination__list-item--icon-last-page a'), lastPage = last && /\(page (\d+)\)/.exec(last.getAttribute('title') || '');
          return { head, body, reports, pages: lastPage ? +lastPage[1] : numbers.length ? Math.max(...numbers) : 1 };
        });
        if (!info) throw new Error('no match table');
        if (n === 1) {
          const title = await page.title(), want = ALL_COMPETITIONS[p.league].names[p.a] + ' - Record vs ' + ALL_COMPETITIONS[p.league].names[p.b];
          if (title.split(' | ')[0] !== want) throw new Error('the page is "' + title + '"');
        }
        const col = name => { const i = info.head.indexOf(name); if (i < 0) throw new Error('no column ' + name); return i; };
        const is = col('Season'), ic = col('Competition'), ir = col('Matchday'), iv = col('Venue'), id = col('Date'), it = col('Result');
        info.body.forEach((r, i) => {
          const row = { season: r[is], competition: r[ic], round: r[ir], venue: r[iv], date: r[id], result: r[it] };
          if (/pen/i.test(row.result)) row.report = info.reports[i] || '';
          rows.push(row);
        });
        if (n >= info.pages || !info.body.length) break;
        await sleep(500);
      }
      write(file, JSON.stringify({ a: p.a, b: p.b, rows }));
      done++;
      console.log('  ' + p.league + ' ' + p.key + ' ' + rows.length + ' rows');
    } catch (e) { failed++; console.error('  FAILED ' + p.league + ' ' + p.key + ': ' + e.message); }
    await sleep(500);
  }
  console.log('Transfermarkt: ' + done + ' of ' + pairs.length + ' pairings' + (failed ? ', ' + failed + ' failed' : '') + '.');

  // a match decided on penalties shows the shoot-out score; the score of the match is on its report page
  let pens = 0, pensUnknown = 0;
  for (const p of pairs) {
    const file = path.join(dir, 'tm', p.league, p.key + '.json');
    if (!fs.existsSync(file)) continue;
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    let changed = false;
    for (const r of data.rows) {
      if (!/on pens/i.test(r.result || '') || r.score !== undefined) continue;
      pens++;
      try {
        if (!r.report) throw new Error('no report link');
        await open('https://www.transfermarkt.com' + r.report);
        const score = await page.evaluate(() => {
          const b = document.querySelectorAll('#sb-tore .sb-aktion-spielstand b');
          return b.length ? b[b.length - 1].textContent.trim() : '';
        });
        r.score = /^\d+:\d+$/.test(score) ? score : null;
        if (!r.score) pensUnknown++;
        changed = true;
      } catch (e) { pensUnknown++; }
    }
    if (changed) write(file, JSON.stringify(data));
  }
  if (pens) console.log('Penalty shoot-outs: ' + pens + ' found' + (pensUnknown ? ', ' + pensUnknown + ' without a score on the report page' : '') + '.');
  await browser.close();
  return e11Failed + failed;
}

(async () => {
  const a = await fetchCsv();
  const b = await fetchBrowser();
  process.exit(a + b ? 1 : 0);
})();
