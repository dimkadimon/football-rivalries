#!/usr/bin/env node
/*
 * Builds the single-file visualiser: inlines every dataset in src/data and
 * the application code in src/app.js into src/template.html and writes index.html.
 * Run:  node tools/build.js
 */
'use strict';
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const order = ['epl', 'laliga', 'ligue1', 'bundesliga', 'seriea', 'argentina', 'brasileirao', 'world', 'nations'];

const data = order.map(key => {
  const file = 'src/data/' + key + '.js';
  if (!fs.existsSync(path.join(root, file))) throw new Error('Missing dataset file ' + file);
  return '(function () {\n  const module = { exports: {} }, exports = module.exports;\n' + read(file).trim() + '\n  DATASETS.push(module.exports);\n})();';
}).join('\n');

const dataScript = '<script>\n/* Football rivalries — datasets. Generated from src/data by tools/build.js; do not edit by hand. */\nconst DATASETS = [];\n' + data + '\n</script>';
const appScript = '<script>\n' + read('src/app.js').trim() + '\n</script>';

let html = read('src/template.html');
for (const marker of ['<!--__DATA__-->', '<!--__APP__-->']) {
  if (html.split(marker).length !== 2) throw new Error('Template must contain exactly one ' + marker);
}
html = html
  .replace('<!--__DATA__-->', () => dataScript)
  .replace('<!--__APP__-->', () => appScript)
  .replace('<!DOCTYPE html>', '<!DOCTYPE html>\n<!-- Football rivalries — MIT Licence, see LICENSE. Built ' + new Date().toISOString().slice(0, 10) + ' from src/ by tools/build.js -->');

if (/\b(?:src|href)\s*=\s*["']https?:/i.test(html.replace(/<script>[\s\S]*?<\/script>/g, ''))) {
  throw new Error('index.html must not reference external resources');
}
fs.writeFileSync(path.join(root, 'index.html'), html);
console.log('index.html written: ' + Buffer.byteLength(html) + ' bytes, ' + order.length + ' datasets inlined.');
