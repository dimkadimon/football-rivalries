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

  const listOpen = () => page.evaluate(() => !document.getElementById('teamList').hidden);
  const firstResult = () => page.$eval('#teamList li[data-c] .nm', e => e.textContent);
  const search = q => page.fill('#teamSearch', q);
  const tabKey = () => page.evaluate(() => document.querySelector('.tab.on').dataset.key);
  const pick = key => page.click('#teamList li[data-c] .pill[data-key="' + key + '"]');

  check('default dataset is the Premier League', await tabKey() === 'epl');
  check('nine competition tabs', (await page.$$('#dsTabs .tab')).length === 9);

  // ---- team search ----
  await page.click('#teamSearch');
  check('an empty box lists the competition on screen', (await page.$$('#teamList li[data-c]')).length === 20 && (await page.textContent('#teamList li.hint')).includes('206 teams'));
  const all = await page.evaluate(() => DATASETS.map(d => ({ key: d.key, nodes: d.nodes.map(n => ({ id: n.id, full: n.full })) })));
  const missing = await page.evaluate(list => {
    const input = document.getElementById('teamSearch'), ul = document.getElementById('teamList'), bad = [];
    list.forEach(d => d.nodes.forEach(n => {
      // every competition the same club plays in, worked out from the data
      const club = list.filter(x => x.nodes.some(m => m.id === n.id && (m.full === n.full || n.id === 'BAY')));
      const keys = club.map(x => x.key).sort().join(','), names = club.map(x => x.nodes.find(m => m.id === n.id).full);
      input.value = n.id; input.dispatchEvent(new Event('input', { bubbles: true }));
      const hit = Array.from(ul.querySelectorAll('li[data-c]')).some(li => {
        const pills = Array.from(li.querySelectorAll('.pill')).map(p => p.dataset.key).sort().join(',');
        return pills === keys && names.indexOf(li.querySelector('.nm').textContent) !== -1;
      });
      if (!hit) bad.push(d.key + '::' + n.id);
    }));
    return bad;
  }, all);
  const teamCount = all.reduce((n, d) => n + d.nodes.length, 0);
  check('search finds every one of the ' + teamCount + ' teams, with every competition it is in', missing.length === 0, missing.join(' '));
  await search('atletico');
  check('search ignores accents', await firstResult() === 'Atlético de Madrid');
  await search('man u');
  check('search understands abbreviations', await firstResult() === 'Manchester United');
  await search('london');
  check('search matches cities and regions', (await page.$$('#teamList li[data-c]')).length === 6 && await firstResult() === 'Fulham');
  await search('inter milan');
  const interPills = await page.$$eval('#teamList li[data-c]', els => els.map(e => Array.from(e.querySelectorAll('.pill')).map(p => p.dataset.key).join(',')));
  check('a club in two competitions has a button for each', interPills.join('|') === 'seriea,world', interPills.join('|'));
  await pick('seriea');
  await page.waitForTimeout(300);
  check('a competition button opens that competition', await tabKey() === 'seriea' && (await page.textContent('.club-name')) === 'Inter Milan' && (await page.inputValue('#teamSearch')) === 'Inter Milan');
  check('a club shows a crest in its description', (await page.$$('#panelBody .club-head .emblem.crest svg')).length === 1);
  await page.click('#teamSearch');
  await search('inter');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(300);
  check('arrow keys choose the competition', await tabKey() === 'world' && (await page.textContent('.club-name')) === 'Inter Milan');
  await page.click('#teamSearch');
  await search('spain');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(300);
  check('a national team shows its flag in its description', await tabKey() === 'nations' && (await page.textContent('.club-name')) === 'Spain' && (await page.$$('#panelBody .club-head .emblem.flag svg')).length === 1);
  await page.click('#clearSel');
  await page.click('#teamSearch');
  check('every national team in the list has a flag', (await page.$$('#teamList li[data-c] .emblem.flag')).length === 30 && (await page.$$('#teamList li[data-c] .emblem.crest')).length === 0);
  await search('zzzz');
  check('no match says so', (await page.textContent('#teamList li.hint')).includes('No team matches'));
  await page.keyboard.press('Escape');
  check('Escape closes the list', !(await listOpen()));
  await page.click('#graph', { position: { x: 700, y: 520 } });
  await page.keyboard.press('/');
  check('the / key jumps to the search box', await page.evaluate(() => document.activeElement.id) === 'teamSearch' && await listOpen());
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');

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

  await page.click('#teamSearch');
  await search('real madrid');
  await pick('world');
  await page.waitForTimeout(300);
  check('a search result switches competition and selects the team',
    await tabKey() === 'world' && (await page.textContent('.club-name')) === 'Real Madrid' && (await page.inputValue('#teamSearch')) === 'Real Madrid');
  check('rivals highlighted, the rest dimmed', (await page.$$eval('#graph .node.near', e => e.length)) === 10 && (await page.$$eval('#graph .node.dim', e => e.length)) === 20);
  await page.click('#teamSearch');
  await search('koln');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(300);
  check('Enter picks the first result', (await page.textContent('.club-name')) === '1. FC Köln' && (await page.inputValue('#teamSearch')) === '1. FC Köln' && !(await listOpen()));
  await page.click('#teamSearch');
  await search('bournemouth');
  await pick('epl');
  await page.waitForTimeout(300);
  check('a team with no rival explains itself', (await page.textContent('.club-name')) === 'AFC Bournemouth' && (await page.textContent('.empty')).includes('No rival'));
  await page.click('#teamSearch');
  await search('arsenal');
  await pick('epl');
  await page.waitForTimeout(200);
  const rival = await page.textContent('.rival .nm');
  await page.click('.rival');
  await page.waitForTimeout(150);
  check('clicking a rival opens the rivalry, not the other team', (await page.textContent('.club-name')).includes(' v ') && (await page.textContent('.club-name')).includes(rival) && (await page.$$('#panelBody .h2h')).length === 1 && (await page.$$eval('#graph .llabel.show', e => e.length)) === 1, await page.textContent('.club-name'));
  const teamButtons = await page.$$eval('#panelBody .card-actions .btn', els => els.map(e => e.textContent));
  await page.click('#panelBody .card-actions .btn:text-is("' + rival + '")');
  await page.waitForTimeout(150);
  check('the rivalry panel has a button for each team', teamButtons.length === 2 && teamButtons.includes(rival) && (await page.textContent('.club-name')) === rival && (await page.$$('#panelBody .rival')).length > 0, teamButtons.join(' | '));
  await page.click('#clearSel');
  await page.click('.toplist li');
  await page.waitForTimeout(150);
  check('clicking a top rivalry selects the rivalry', (await page.textContent('.club-name')).includes(' v ') && (await page.$$eval('#graph .llabel.show', e => e.length)) === 1);

  // ---- head-to-head records ----
  // clicks the line between two teams; drop = true hides their record first, to see that nothing empty is shown
  const record = (a, b, key, bucket, drop) => page.evaluate(([a, b, key, bucket, drop]) => {
    const pos = id => { const g = [...document.querySelectorAll('#graph .node')].find(g => g.querySelector('.code').textContent === id); const m = g.transform.baseVal.consolidate().matrix; return [m.e, m.f]; };
    const near = (x, y, p) => Math.abs(x - p[0]) < 0.5 && Math.abs(y - p[1]) < 0.5;
    const A = pos(a), B = pos(b);
    const g = [...document.querySelectorAll('#graph .link')].find(g => { const l = g.querySelector('.hit'); const p = [l.x1.baseVal.value, l.y1.baseVal.value], q = [l.x2.baseVal.value, l.y2.baseVal.value]; return (near(p[0], p[1], A) && near(q[0], q[1], B)) || (near(p[0], p[1], B) && near(q[0], q[1], A)); });
    const r = H2H[bucket][key], saved = r ? JSON.stringify(r) : null;
    if (drop && r) delete H2H[bucket][key];
    g.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    const sec = document.querySelector('#panelBody .h2h'), q = sel => { const e = sec && sec.querySelector(sel); return e ? e.textContent : ''; };
    if (drop && r) H2H[bucket][key] = JSON.parse(saved);
    return { name: document.querySelector('#panelBody .club-name').textContent, has: !!sec, scope: q('h2 small'), nums: q('.h2h-nums'), facts: q('.h2h-facts'), first: q('.h2h-first'), last: q('.h2h-last'), src: q('.h2h-src'), note: q('.h2h-note'), data: r ? { p: r.p, w: r.w, d: r.d, g: r.g, f: r.f, s: r.s, u: r.u || 0, all: H2H.sources[r.s].all } : null };
  }, [a, b, key, bucket, !!drop]);
  // the panel lists the teams in the order of the line; the data lists them by id
  const sameAsData = (rec, idA, nameA, idB, nameB, by) => {
    if (!rec.has || !rec.data) return false;
    const f = idA < idB ? 0 : 1, d = rec.data;
    return rec.nums === d.w[f] + nameA + ' wins' + d.d + (d.d === 1 ? 'draw' : 'draws') + d.w[1 - f] + nameB + ' wins' &&
      rec.facts === 'Played' + d.p + 'Goals' + d.g[f] + ' – ' + d.g[1 - f] + (d.all ? 'First met' : 'Since') + d.f[0].slice(0, 4) &&
      rec.scope === (d.all ? 'all competitions' : H2H.sources[d.s].name.toLowerCase() + ' only') &&
      (!d.all || rec.first.startsWith('First meeting: ')) && (!rec.last || rec.last.startsWith('Last meeting: ')) && rec.src.includes(by);
  };
  let rec = await record('ARS', 'CHE', 'ARS-CHE', 'club');
  check('Arsenal v Chelsea shows the record from the data', sameAsData(rec, 'ARS', 'Arsenal', 'CHE', 'Chelsea', '11v11'), JSON.stringify(rec));
  await page.click('#clearSel');
  rec = await record('ARS', 'MCI', 'ARS-MCI', 'club');
  check('Arsenal v Manchester City first met in 1893', rec.data && rec.data.f[0] === '1893-11-11' && rec.facts.endsWith('First met1893') && rec.first.includes('1893'), JSON.stringify(rec));
  await page.click('#clearSel');
  rec = await record('ARS', 'CHE', 'ARS-CHE', 'club', true);
  check('a rivalry with no record shows no empty box', rec.name === 'Arsenal v Chelsea' && rec.has === false, JSON.stringify(rec));
  await page.click('#clearSel');
  await page.click('#teamSearch');
  await search('arsenal');
  await pick('epl');
  await page.waitForTimeout(200);
  const minis = await page.$$eval('#panelBody .rival', els => els.map(e => e.querySelector('.h2h-mini') ? e.querySelector('.h2h-mini').textContent : ''));
  check('every rival of Arsenal has a one-line record', minis.length === 13 && minis.every(t => /^Head to head: \d+ W · \d+ D · \d+ L$/.test(t)), minis.join(' | '));
  await page.click('#panelBody .rival:has(.nm:text-is("Chelsea")) .h2h-mini');
  await page.waitForTimeout(150);
  check('the one-line record opens the rivalry', (await page.textContent('.club-name')) === 'Arsenal v Chelsea' && (await page.$$('#panelBody .h2h')).length === 1);
  const tip = await page.evaluate(() => {
    const pos = id => { const g = [...document.querySelectorAll('#graph .node')].find(g => g.querySelector('.code').textContent === id); const m = g.transform.baseVal.consolidate().matrix; return [m.e, m.f]; };
    const near = (x, y, p) => Math.abs(x - p[0]) < 0.5 && Math.abs(y - p[1]) < 0.5;
    const A = pos('ARS'), B = pos('CHE');
    const g = [...document.querySelectorAll('#graph .link')].find(g => { const l = g.querySelector('.hit'); const p = [l.x1.baseVal.value, l.y1.baseVal.value], q = [l.x2.baseVal.value, l.y2.baseVal.value]; return (near(p[0], p[1], A) && near(q[0], q[1], B)) || (near(p[0], p[1], B) && near(q[0], q[1], A)); });
    g.dispatchEvent(new PointerEvent('pointerenter', { bubbles: true, clientX: 500, clientY: 400 }));
    const t = document.querySelector('#tip');
    const text = t && !t.hidden ? t.textContent : '';
    g.dispatchEvent(new PointerEvent('pointerleave', { bubbles: true }));
    return text;
  });
  check('the line tooltip carries the record and the first meeting', /Arsenal \d+ · \d+ draws · Chelsea \d+/.test(tip) && /All competitions · first met 1907/.test(tip), tip);
  await page.click('#dsTabs .tab[data-key="nations"]');
  await page.waitForTimeout(350);
  rec = await record('ENG', 'GER', 'ENG-GER', 'nation');
  check('England v Germany shows the record from the data', sameAsData(rec, 'ENG', 'England', 'GER', 'Germany', 'international_results'), JSON.stringify(rec));
  await page.click('#dsTabs .tab[data-key="world"]');
  await page.waitForTimeout(350);
  rec = await record('RMA', 'BAY', 'BAY-RMA', 'club');
  check('a rivalry between two leagues shows the all-competitions record', rec.name === 'Real Madrid v Bayern Munich' && sameAsData(rec, 'RMA', 'Real Madrid', 'BAY', 'Bayern', 'Transfermarkt'), JSON.stringify(rec));
  rec = await record('RMA', 'BAR', 'BAR-RMA', 'club');
  const barFirst = rec.name.split(' v ')[0] === 'FC Barcelona';
  check('the same rivalry shows the same record in the world list', sameAsData(rec, barFirst ? 'BAR' : 'RMA', barFirst ? 'Barcelona' : 'Real Madrid', barFirst ? 'RMA' : 'BAR', barFirst ? 'Real Madrid' : 'Barcelona', 'Transfermarkt') && rec.data.p === 265, JSON.stringify(rec));
  check('a match whose score the source withholds is declared', rec.data.u === 1 ? rec.note === '1 penalty shoot-out has no score in the source: its goals are not in the total.' : rec.note === '', rec.note);
  await page.click('#dsTabs .tab[data-key="epl"]');
  await page.waitForTimeout(350);
  check('switching competition clears the selection', (await page.$$('.club-name')).length === 0);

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

  const mapState = () => page.evaluate(() => {
    const svg = document.getElementById('graph'), land = svg.querySelector('.map .land'), home = svg.querySelector('.map .home');
    const bb = e => { const b = e.getBBox(); return { x0: b.x, y0: b.y, x1: b.x + b.width, y1: b.y + b.height }; };
    const a = bb(land), b = bb(svg.querySelector('.nodes'));
    return { on: svg.classList.contains('geo'), opacity: +getComputedStyle(svg.querySelector('.map')).opacity, d: land.getAttribute('d').length, home: home.getAttribute('d').length, overTeams: a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0 };
  });
  check('the map outline is hidden in the force layout', await page.evaluate(() => !document.getElementById('graph').classList.contains('geo')));
  await page.click('.seg button[data-layout="geo"]');
  await page.waitForTimeout(1200);
  let ms = await mapState();
  check('the map outline is shown in the geography layout', ms.on && ms.opacity === 1 && ms.d > 2000 && ms.overTeams && ms.home > 1000, JSON.stringify(ms));
  for (const key of Object.keys(expect)) {
    await page.click('#dsTabs .tab[data-key="' + key + '"]');
    await page.waitForTimeout(500);
    ms = await mapState();
    check('map outline for ' + key, ms.on && ms.d > 2000 && ms.overTeams && (key === 'world' || key === 'nations' ? ms.home === 0 : ms.home > 1000), JSON.stringify(ms));
  }
  await page.click('#dsTabs .tab[data-key="epl"]');
  await page.waitForTimeout(600);
  const geo = await page.evaluate(() => {
    const dots = Array.from(document.querySelectorAll('#graph .node .dot')).map(d => { const r = d.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 }; });
    let overlaps = 0;
    for (let i = 0; i < dots.length; i++) for (let j = 0; j < i; j++) if (Math.hypot(dots[i].x - dots[j].x, dots[i].y - dots[j].y) < dots[i].r + dots[j].r) overlaps++;
    return overlaps;
  });
  check('geography layout has no overlapping nodes', geo === 0);
  const [geoPng] = await Promise.all([page.waitForEvent('download'), page.click('#exportBtn')]);
  const geoTmp = path.join(require('os').tmpdir(), 'football-rivalries-smoke-geo.png');
  await geoPng.saveAs(geoTmp);
  check('export in the geography layout includes the map', fs.statSync(geoTmp).size > 200000, fs.statSync(geoTmp).size + ' bytes');
  fs.unlinkSync(geoTmp);
  await page.click('.seg button[data-layout="force"]');
  await page.waitForTimeout(900);
  ms = await mapState();
  check('the map outline is hidden again in the force layout', !ms.on && ms.opacity === 0, JSON.stringify(ms));

  const [download] = await Promise.all([page.waitForEvent('download'), page.click('#exportBtn')]);
  const tmp = path.join(require('os').tmpdir(), 'football-rivalries-smoke.png');
  await download.saveAs(tmp);
  check('export downloads a PNG', download.suggestedFilename() === 'epl-rivalry-graph.png' && fs.statSync(tmp).size > 200000, download.suggestedFilename() + ', ' + fs.statSync(tmp).size + ' bytes');
  fs.unlinkSync(tmp);

  await page.goto(file + '#bundesliga');
  await page.waitForTimeout(400);
  check('deep link opens the right competition', await tabKey() === 'bundesliga');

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
  await page.click('#teamSearch');
  await search('man');
  const box = await page.evaluate(() => { const r = document.getElementById('teamList').getBoundingClientRect(); return { left: r.left, right: r.right, vw: innerWidth }; });
  check('search results stay inside a phone screen', box.left >= 0 && box.right <= box.vw, JSON.stringify(box));

  await browser.close();
  if (errors.length) { console.log('\nProblems:\n  ' + errors.join('\n  ')); process.exit(1); }
  console.log('\nAll checks passed.');
})().catch(e => { console.error(e); process.exit(1); });
