#!/usr/bin/env node
/*
 * Downloads the public match results that tools/build-h2h.js turns into the
 * head-to-head records shown in the page.
 *
 *   node tools/fetch-h2h.js <directory>
 *
 * Sources
 *   - International matches: martj42/international_results (results.csv, 1872 to today)
 *   - League matches: football-data.co.uk, top division of England (E0), Spain (SP1),
 *     Germany (D1), Italy (I1) and France (F1), seasons 1993-94 to 2026-27
 *
 * The files are not stored in the repository; the generated src/h2h.js is.
 * A download is kept only when the whole file arrived (status 200, the byte count
 * matches Content-Length, and the last line is complete).
 */
'use strict';
const fs = require('fs');
const path = require('path');
const https = require('https');

const dir = process.argv[2];
if (!dir) { console.error('usage: node tools/fetch-h2h.js <directory>'); process.exit(2); }

const NATIONS_URL = 'https://raw.githubusercontent.com/martj42/international_results/master/results.csv';
const LEAGUE_URL = (code, season) => 'https://www.football-data.co.uk/mmz4281/' + season + '/' + code + '.csv';
const LEAGUE_CODES = ['E0', 'SP1', 'D1', 'I1', 'F1'];
const pad = n => String(n).padStart(2, '0');
const seasons = [];
for (let y = 93; y <= 99; y++) seasons.push(pad(y) + pad(y + 1));
for (let y = 0; y <= 26; y++) seasons.push(pad(y) + pad(y + 1));

function download(url, redirects) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { headers: { 'User-Agent': 'football-rivalries-build' }, timeout: 60000 }, res => {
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

async function save(url, file) {
  const body = await download(url, 5);
  const text = body.toString('utf8').replace(/^\uFEFF/, '');
  if (!text.endsWith('\n')) throw new Error('file ends in the middle of a line');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
  return text.length;
}

async function main() {
  const jobs = [{ url: NATIONS_URL, file: path.join(dir, 'results.csv') }];
  for (const code of LEAGUE_CODES) for (const s of seasons) jobs.push({ url: LEAGUE_URL(code, s), file: path.join(dir, 'fd', code, s + '.csv') });

  let failed = 0, done = 0;
  const worker = async () => {
    for (;;) {
      const job = jobs.shift();
      if (!job) return;
      for (let attempt = 1; ; attempt++) {
        try { await save(job.url, job.file); break; }
        catch (e) {
          if (attempt === 3) { failed++; console.error('  FAILED ' + path.relative(dir, job.file) + ': ' + e.message); break; }
        }
      }
      done++;
    }
  };
  await Promise.all([worker(), worker(), worker(), worker(), worker(), worker()]);
  console.log('Downloaded ' + done + ' files to ' + dir + (failed ? ', ' + failed + ' failed' : '') + '.');
  process.exit(failed ? 1 : 0);
}
main();
