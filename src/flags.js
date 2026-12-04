/*
 * Flags of the national teams, drawn as inline SVG so the page stays self-contained.
 * Every flag is 40 units high; w is its width (3:2 unless the real flag is square).
 * Emblems that are intricate in real life (Spain, Mexico, Ecuador, Iran, Egypt, …) are simplified.
 */
const svg = (w, body) => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' 40" aria-hidden="true" focusable="false">' + body + '</svg>';
const R = (x, y, w, h, fill) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + fill + '"/>';
const C = (cx, cy, r, fill) => '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + fill + '"/>';
const P = (d, attrs) => '<path d="' + d + '" ' + attrs + '/>';
const h3 = (top, mid, bot) => svg(60, R(0, 0, 60, 40, mid) + R(0, 0, 60, 13.34, top) + R(0, 26.66, 60, 13.34, bot));
const v3body = (left, mid, right) => R(0, 0, 60, 40, mid) + R(0, 0, 20, 40, left) + R(40, 0, 20, 40, right);
const v3 = (left, mid, right) => svg(60, v3body(left, mid, right));

// a sun: a disc with a ring of short rays
const sun = (cx, cy, r, fill) => C(cx, cy, r, fill) +
  '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r * 1.62).toFixed(2) + '" fill="none" stroke="' + fill + '" stroke-width="' + (r * 0.5).toFixed(2) + '" stroke-dasharray="' + (r * 0.46).toFixed(2) + ' ' + (r * 0.558).toFixed(2) + '"/>';

// a five-pointed star drawn as a continuous line (the Moroccan pentagram) or filled
const star5 = (cx, cy, r, attrs) => {
  const pts = [0, 2, 4, 1, 3].map(i => {
    const a = (-90 + i * 72) * Math.PI / 180;
    return (cx + r * Math.cos(a)).toFixed(2) + ' ' + (cy + r * Math.sin(a)).toFixed(2);
  });
  return P('M' + pts.join('L') + 'Z', attrs);
};

// Union Jack, used in the canton of the Australian flag
const unionJack = R(0, 0, 60, 40, '#012169') +
  P('M0 0L60 40M60 0L0 40', 'stroke="#fff" stroke-width="7"') +
  P('M0 0L60 40M60 0L0 40', 'stroke="#c8102e" stroke-width="3"') +
  R(25, 0, 10, 40, '#fff') + R(0, 15, 60, 10, '#fff') + R(27.5, 0, 5, 40, '#c8102e') + R(0, 17.5, 60, 5, '#c8102e');

// one trigram of the South Korean flag: three bars, each whole or split in two
const trigram = (cx, cy, deg, bars) => {
  const bar = (y, whole) => whole ? R(-4.2, y, 8.4, 1.5, '#111') : R(-4.2, y, 3.6, 1.5, '#111') + R(0.6, y, 3.6, 1.5, '#111');
  return '<g transform="translate(' + cx + ' ' + cy + ') rotate(' + deg + ')">' + bars.map((whole, i) => bar(-3.55 + i * 2.8, whole)).join('') + '</g>';
};

module.exports = {
  // Spain: red, yellow, red with a simplified coat of arms
  ESP: svg(60, R(0, 0, 60, 40, '#aa151b') + R(0, 10, 60, 20, '#f1bf00') +
    R(12, 16.5, 2.2, 8, '#c9c9c9') + R(25.8, 16.5, 2.2, 8, '#c9c9c9') + R(15.2, 13.4, 9.6, 14, '#aa151b') + R(16.6, 15, 6.8, 10.8, '#f1bf00') + R(17.6, 10.8, 4.8, 2.2, '#aa151b')),
  // Argentina: light blue, white, light blue with the Sun of May
  ARG: svg(60, R(0, 0, 60, 40, '#fff') + R(0, 0, 60, 13.34, '#74acdf') + R(0, 26.66, 60, 13.34, '#74acdf') + sun(30, 20, 3.1, '#f6b40e')),
  FRA: v3('#002395', '#fff', '#ed2939'),
  // England: St George's Cross
  ENG: svg(60, R(0, 0, 60, 40, '#fff') + R(0, 16, 60, 8, '#ce1124') + R(26, 0, 8, 40, '#ce1124')),
  // Morocco: red with the green pentagram
  MAR: svg(60, R(0, 0, 60, 40, '#c1272d') + star5(30, 20.6, 9.6, 'fill="none" stroke="#006233" stroke-width="1.8"')),
  // Portugal: green and red with the armillary sphere and shield
  POR: svg(60, R(0, 0, 60, 40, '#da291c') + R(0, 0, 24, 40, '#046a38') +
    '<circle cx="24" cy="20" r="7.8" fill="none" stroke="#ffe900" stroke-width="1.7"/>' +
    R(20.4, 15.8, 7.2, 8.4, '#fff') + R(21.3, 16.7, 5.4, 2.4, '#da291c') + R(21.3, 20.9, 5.4, 2.4, '#da291c')),
  // Brazil: green, yellow diamond, blue globe with the white band
  BRA: svg(60, R(0, 0, 60, 40, '#009c3b') + P('M30 4.5L55.5 20L30 35.5L4.5 20Z', 'fill="#ffdf00"') + C(30, 20, 7.6, '#002776') +
    P('M22.7 18.1Q30 15.2 37.3 20.9', 'fill="none" stroke="#fff" stroke-width="1.7"')),
  BEL: v3('#000', '#fdda24', '#ef3340'),
  NED: h3('#ae1c28', '#fff', '#21468b'),
  COL: svg(60, R(0, 0, 60, 40, '#fcd116') + R(0, 20, 60, 10, '#003893') + R(0, 30, 60, 10, '#ce1126')),
  GER: h3('#000', '#dd0000', '#ffce00'),
  // Switzerland: square, red with the white cross
  SUI: svg(40, R(0, 0, 40, 40, '#d52b1e') + R(16.5, 8, 7, 24, '#fff') + R(8, 16.5, 24, 7, '#fff')),
  // Mexico: green, white, red with a simplified eagle
  MEX: svg(60, v3body('#006847', '#fff', '#ce1126') + C(30, 19.2, 3.3, '#8a5a2b') + P('M26 22Q30 26.6 34 22', 'fill="none" stroke="#006847" stroke-width="1.6" stroke-linecap="round"')),
  ITA: v3('#009246', '#fff', '#ce2b37'),
  // Croatia: red, white, blue with the chequered shield
  CRO: svg(60, R(0, 0, 60, 40, '#fff') + R(0, 0, 60, 13.34, '#ff0000') + R(0, 26.66, 60, 13.34, '#171796') +
    P('M25 14h2v2h-2zM29 14h2v2h-2zM33 14h2v2h-2zM27 16h2v2h-2zM31 16h2v2h-2zM25 18h2v2h-2zM29 18h2v2h-2zM33 18h2v2h-2zM27 20h2v2h-2zM31 20h2v2h-2zM25 22h2v2h-2zM29 22h2v2h-2zM33 22h2v2h-2z', 'fill="#ff0000"') +
    P('M25 13.6Q30 8.8 35 13.6Z', 'fill="#171796"')),
  // United States: thirteen stripes and a canton of stars
  USA: svg(60, R(0, 0, 60, 40, '#fff') + [0, 6.154, 12.308, 18.462, 24.615, 30.769, 36.923].map(y => R(0, y, 60, 3.077, '#b22234')).join('') +
    R(0, 0, 24, 21.54, '#3c3b6e') +
    [3.2, 8.4, 13.6, 18.8].map(y => [3.6, 7.8, 12, 16.2, 20.4].map(x => C(x, y, 0.95, '#fff')).join('')).join('')),
  JPN: svg(60, R(0, 0, 60, 40, '#fff') + C(30, 20, 12, '#bc002d')),
  // Senegal: green, yellow, red with the green star
  SEN: svg(60, R(0, 0, 60, 40, '#fdef42') + R(0, 0, 20, 40, '#00853f') + R(40, 0, 20, 40, '#e31b23') + star5(30, 20.4, 6.4, 'fill="#00853f"')),
  // Norway: red with the blue Nordic cross outlined in white
  NOR: svg(60, R(0, 0, 60, 40, '#ba0c2f') + R(16.36, 0, 10.91, 40, '#fff') + R(0, 15, 60, 10, '#fff') + R(19.09, 0, 5.45, 40, '#00205b') + R(0, 17.5, 60, 5, '#00205b')),
  // Uruguay: nine stripes with a sun in the canton
  URU: svg(60, R(0, 0, 60, 40, '#fff') + [4.444, 13.333, 22.222, 31.111].map(y => R(0, y, 60, 4.444, '#0038a8')).join('') + R(0, 0, 22, 17.78, '#fff') + sun(11, 8.9, 2.9, '#f6b40e')),
  // Denmark: red with the white Nordic cross
  DEN: svg(60, R(0, 0, 60, 40, '#c8102e') + R(19.46, 0, 6.49, 40, '#fff') + R(0, 17.14, 60, 5.71, '#fff')),
  AUT: h3('#ed2939', '#fff', '#ed2939'),
  // Iran: green, white, red with a simplified emblem
  IRN: svg(60, R(0, 0, 60, 40, '#fff') + R(0, 0, 60, 13.34, '#239f40') + R(0, 26.66, 60, 13.34, '#da0000') +
    P('M30 14v11M26.4 17q-1.8 5 3.6 8M33.6 17q1.8 5-3.6 8', 'fill="none" stroke="#da0000" stroke-width="1.8" stroke-linecap="round"')),
  // Ecuador: yellow, blue, red with a simplified coat of arms
  ECU: svg(60, R(0, 0, 60, 40, '#ffd100') + R(0, 20, 60, 10, '#0072ce') + R(0, 30, 60, 10, '#ef3340') +
    '<ellipse cx="30" cy="20.4" rx="3.7" ry="4.7" fill="#8b6b3a"/>' + P('M26.2 20Q30 26 33.8 20', 'fill="none" stroke="#2e7d32" stroke-width="1.5"') + C(30, 15.6, 1.4, '#c8a23a')),
  // Canada: red bands and the maple leaf
  CAN: svg(60, R(0, 0, 60, 40, '#fff') + R(0, 0, 15, 40, '#d80621') + R(45, 0, 15, 40, '#d80621') +
    '<g transform="translate(30 19.4)" fill="#d80621"><path d="M0-13.6L3.1-7.3L7.6-9.9L6-3L12.4-4.8L9.6 1.4L11 4.4L2 3.4L1.2 3.4L1.2 12.6L-1.2 12.6L-1.2 3.4L-2 3.4L-11 4.4L-9.6 1.4L-12.4-4.8L-6-3L-7.6-9.9L-3.1-7.3Z"/></g>'),
  // Egypt: red, white, black with a simplified golden eagle
  EGY: svg(60, R(0, 0, 60, 40, '#fff') + R(0, 0, 60, 13.34, '#ce1126') + R(0, 26.66, 60, 13.34, '#000') + P('M26.2 17.4Q30 12.4 33.8 17.4V22.8H26.2Z', 'fill="#c09300"')),
  // Australia: blue with the Union Jack and the stars
  AUS: svg(60, R(0, 0, 60, 40, '#00008b') + '<svg x="0" y="0" width="30" height="20" viewBox="0 0 60 40">' + unionJack + '</svg>' +
    sun(15, 30, 2.4, '#fff') + [[45, 7, 1.5], [52.5, 13, 1.3], [41.5, 15.5, 1.3], [47.5, 22.5, 1.3], [45.5, 33, 1.5]].map(s => C(s[0], s[1], s[2], '#fff')).join('')),
  CIV: v3('#f77f00', '#fff', '#009e60'),
  NGA: v3('#008751', '#fff', '#008751'),
  // South Korea: white with the taegeuk and the four trigrams
  KOR: svg(60, R(0, 0, 60, 40, '#fff') +
    '<g transform="rotate(33.7 30 20)"><path d="M21 20A9 9 0 0 1 39 20A4.5 4.5 0 0 0 30 20A4.5 4.5 0 0 1 21 20Z" fill="#cd2e3a"/>' +
    '<path d="M21 20A9 9 0 0 0 39 20A4.5 4.5 0 0 0 30 20A4.5 4.5 0 0 1 21 20Z" fill="#0047a0"/></g>' +
    trigram(11, 8.5, -45, [true, true, true]) + trigram(49, 8.5, 45, [true, false, true]) +
    trigram(11, 31.5, 45, [false, true, false]) + trigram(49, 31.5, -45, [false, false, false]))
};
