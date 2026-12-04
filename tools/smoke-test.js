#!/usr/bin/env node
/*
 * Browser smoke test for the built page.
 * Needs Playwright:  npm install --no-save playwright && npx playwright install chromium
 * Run:  node tools/smoke-test.js [path/to/index.html]
 */
'use strict';
const path = require('path');
const fs = require('fs');

let chromium;
try { ({ chromium } = require('playwright')); }
catch (e) { console.error('Playwright is not installed. Run: npm install --no-save playwright && npx playwright install chromium'); process.exit(2); }

const file = 'file://' + path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const errors = [];
let failed = 0;
const check = (name, ok, extra) => {
  console.log((ok ? 'PASS  ' : 'FAIL  ') + name + (extra !== undefined ? '  — ' + extra : ''));
  if (!ok) { failed++; errors.push('check failed: ' + name); }
};

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  const page = await ctx.newPage();
  page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('pageerror', e => errors.push('page error: ' + e.message));
  await page.goto(file);
  await page.waitForTimeout(400);

  check('default dataset is the Premier League', await page.evaluate(() => document.querySelector('.tab.on').dataset.key) === 'epl');
  check('nine competition tabs', (await page.$$('#dsTabs .tab')).length === 9);
  check('team drop box has every team', (await page.$$eval('#teamSelect option', e => e.length)) === 207);

  const expect = { epl: 20, laliga: 20, ligue1: 18, bundesliga: 18, seriea: 20, argentina: 30, brasileirao: 20, world: 30, nations: 30 };
  for (const key of Object.keys(expect)) {
    await page.click('#dsTabs .tab[data-key="' + key + '"]');
    await page.waitForTimeout(350);
    const info = await page.evaluate(() => {
      const svg = document.getElementById('graph'), sr = svg.getBoundingClientRect();
      const dots = Array.from(svg.querySelectorAll('.node .dot')).map(d => { const r = d.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 }; });
      let overlaps = 0;
      for (let i = 0; i < dots.length; i++) for (let j = 0; j < i; j++) if (Math.hypot(dots[i].x - dots[j].x, dots[i].y - dots[j].y) < dots[i].r + dots[j].r) overlaps++;
      const outside = dots.filter(d => d.x - d.r < sr.left - 1 || d.x + d.r > sr.right + 1 || d.y - d.r < sr.top - 1 || d.y + d.r > sr.bottom + 1).length;
      return { n: dots.length, l: svg.querySelectorAll('.link').length, top: document.querySelectorAll('.toplist li').length, overlaps, outside, hash: location.hash };
    });
    check('dataset ' + key, info.n === expect[key] && info.top === 12 && info.overlaps === 0 && info.outside === 0 && info.hash === '#' + key,
      info.n + ' nodes, ' + info.l + ' rivalries, ' + info.overlaps + ' overlaps, ' + info.outside + ' outside');
  }

  await page.selectOption('#teamSelect', 'world::RMA');
  await page.waitForTimeout(300);
  check('drop box switches competition and selects the team', await page.evaluate(() => document.querySelector('.tab.on').dataset.key) === 'world' && (await page.textContent('.club-name')) === 'Real Madrid');
  check('rivals highlighted, the rest dimmed', (await page.$$eval('#graph .node.near', e => e.length)) === 10 && (await page.$$eval('#graph .node.dim', e => e.length)) === 20);
  await page.selectOption('#teamSelect', 'epl::BOU');
  await page.waitForTimeout(300);
  check('team with no rival explains itself', (await page.textContent('.empty')).includes('No rival'));

  await page.selectOption('#teamSelect', 'epl::ARS');
  await page.waitForTimeout(200);
  const rival = await page.textContent('.rival .nm');
  await page.click('.rival');
  await page.waitForTimeout(150);
  check('clicking a rival selects it', (await page.textContent('.club-name')) === rival, rival);
  await page.click('#clearSel');
  await page.click('.toplist li');
  await page.waitForTimeout(150);
  check('clicking a top rivalry selects the rivalry', (await page.textContent('.club-name')).includes(' v ') && (await page.$$eval('#graph .llabel.show', e => e.length)) === 1);

  await page.click('#clearSel');
  await page.fill('#minW', '7');
  await page.dispatchEvent('#minW', 'input');
  await page.waitForTimeout(200);
  check('minimum intensity hides weak rivalries', (await page.$$eval('#graph .link.hidden', e => e.length)) === 38);
  await page.click('.chip[data-type="derby"]');
  await page.waitForTimeout(200);
  check('a colour chip hides a type', (await page.$$eval('#graph .link.hidden', e => e.length)) === 48);
  await page.click('#resetBtn');
  await page.waitForTimeout(900);
  check('reset restores the filters', (await page.$$eval('#graph .link.hidden', e => e.length)) === 0);

  const centre = () => page.$eval('#graph .node[aria-label^="Arsenal"] .dot', e => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  const before = await centre();
  await page.mouse.move(before.x, before.y);
  await page.mouse.down();
  await page.mouse.move(before.x + 60, before.y + 30, { steps: 6 });
  await page.mouse.move(before.x + 120, before.y + 60, { steps: 6 });
  await page.mouse.up();
  await page.waitForTimeout(700);
  const dragged = await centre();
  check('dragging moves a node without selecting it', Math.hypot(dragged.x - before.x, dragged.y - before.y) > 60 && (await page.$$('.club-name')).length === 0);
  await page.click('#resetBtn');
  await page.waitForTimeout(1200);
  const back = await centre();
  check('reset puts it back', Math.hypot(back.x - before.x, back.y - before.y) < 12);

  await page.focus('#graph .node[aria-label^="Chelsea"]');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(150);
  check('keyboard selects a node', (await page.textContent('.club-name')) === 'Chelsea');

  await page.click('.seg button[data-layout="geo"]');
  await page.waitForTimeout(1200);
  const geo = await page.evaluate(() => {
    const dots = Array.from(document.querySelectorAll('#graph .node .dot')).map(d => { const r = d.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 }; });
    let overlaps = 0;
    for (let i = 0; i < dots.length; i++) for (let j = 0; j < i; j++) if (Math.hypot(dots[i].x - dots[j].x, dots[i].y - dots[j].y) < dots[i].r + dots[j].r) overlaps++;
    return overlaps;
  });
  check('geography layout has no overlapping nodes', geo === 0);
  await page.click('.seg button[data-layout="force"]');
  await page.waitForTimeout(900);

  const [download] = await Promise.all([page.waitForEvent('download'), page.click('#exportBtn')]);
  const tmp = path.join(require('os').tmpdir(), 'football-rivalries-smoke.png');
  await download.saveAs(tmp);
  check('export downloads a PNG', download.suggestedFilename() === 'epl-rivalry-graph.png' && fs.statSync(tmp).size > 200000, download.suggestedFilename() + ', ' + fs.statSync(tmp).size + ' bytes');
  fs.unlinkSync(tmp);

  await page.goto(file + '#bundesliga');
  await page.waitForTimeout(400);
  check('deep link opens the right competition', await page.evaluate(() => document.querySelector('.tab.on').dataset.key) === 'bundesliga');

  for (const [w, h] of [[1100, 760], [900, 700], [390, 800]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(700);
    const info = await page.evaluate(() => {
      const svg = document.getElementById('graph'), sr = svg.getBoundingClientRect();
      const dots = Array.from(svg.querySelectorAll('.node .dot')).map(d => { const r = d.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 }; });
      return { outside: dots.filter(d => d.x - d.r < sr.left - 1 || d.x + d.r > sr.right + 1 || d.y - d.r < sr.top - 1 || d.y + d.r > sr.bottom + 1).length, sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth };
    });
    check('responsive at ' + w + '×' + h, info.outside === 0 && info.sw <= info.cw + 1, JSON.stringify(info));
  }

  await browser.close();
  if (errors.length) { console.log('\nProblems:\n  ' + errors.join('\n  ')); process.exit(1); }
  console.log('\nAll checks passed.');
})().catch(e => { console.error(e); process.exit(1); });
