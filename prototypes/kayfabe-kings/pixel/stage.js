// PROTOTYPE - NOT FOR PRODUCTION
/* Kayfabe Kings v2 - PIX stage part: ring, cage, venues, crowd, font, HUD, fx, offices, poster, belts, map, icons.
 * Everything is drawn at native 320x180 with integer coordinates; no anti-aliased shapes.
 * Static layers are rasterised once per configuration into cached offscreen canvases. */
window.PIX = window.PIX || {};
(function () {
'use strict';
var PIX = window.PIX, W = 320, H = 180, OL = '#1a1020';

/* ------------------------------------------------------------------ helpers */
function mk(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; var g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingEnabled = false; return { c: c, g: g }; }
function R(g, c, x, y, w, h) { if (w <= 0 || h <= 0) return; g.fillStyle = c; g.fillRect(x, y, w, h); }
function P(g, c, x, y) { g.fillStyle = c; g.fillRect(x, y, 1, 1); }
var colCache = {};
function rgb(c) {
  var v = colCache[c]; if (v) return v;
  var h = c.charAt(0) === '#' ? c.slice(1) : c; if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  v = [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)];
  if (isNaN(v[0] + v[1] + v[2])) v = [128, 128, 128];
  colCache[c] = v; return v;
}
function hx(r, g, b) { r = r < 0 ? 0 : r > 255 ? 255 : r | 0; g = g < 0 ? 0 : g > 255 ? 255 : g | 0; b = b < 0 ? 0 : b > 255 ? 255 : b | 0; return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1); }
function sh(c, f) { var a = rgb(c); return hx(a[0] * f, a[1] * f, a[2] * f); }
function lit(c, t) { var a = rgb(c); return hx(a[0] + (255 - a[0]) * t, a[1] + (255 - a[1]) * t, a[2] + (255 - a[2]) * t); }
function mix(a, b, t) { var p = rgb(a), q = rgb(b); return hx(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t); }
function hsh(x, y, s) { var h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1274126177)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function rng(seed) { var a = seed | 0; return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function lerp(a, b, t) { return a + (b - a) * t; }
function rd(v) { return Math.round(v); }

var BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
var patCache = {};
// ordered-dither pattern of colour c with `level` of 16 pixels on (0..16); anchored to canvas origin so tiles line up
function bay(c, level) {
  level = clamp(rd(level), 0, 16); var k = c + level, p = patCache[k]; if (p) return p;
  var t = mk(4, 4), id = t.g.createImageData(4, 4), q = rgb(c);
  for (var i = 0; i < 16; i++) if (BAYER[i] < level) { id.data[i * 4] = q[0]; id.data[i * 4 + 1] = q[1]; id.data[i * 4 + 2] = q[2]; id.data[i * 4 + 3] = 255; }
  t.g.putImageData(id, 0, 0);
  p = t.g.createPattern(t.c, 'repeat'); patCache[k] = p; return p;
}
function dg(g, c, x, y, w, h, level) { if (w <= 0 || h <= 0 || level <= 0) return; g.fillStyle = level >= 16 ? c : bay(c, level); g.fillRect(x, y, w, h); }
// vertical gradient built from solid rows + ordered dither between neighbouring ramp steps
function vgrad(g, x, y, w, h, c1, c2, steps) {
  steps = steps || 6;
  for (var r = 0; r < h; r++) {
    var tt = h > 1 ? r / (h - 1) : 0, s = tt * steps, k = Math.min(steps - 1, Math.floor(s)), f = s - k;
    R(g, mix(c1, c2, k / steps), x, y + r, w, 1);
    dg(g, mix(c1, c2, (k + 1) / steps), x, y + r, w, 1, f * 16);
  }
}
function fade(g, c, x, y, w, h, a) { if (a <= 0 || w <= 0 || h <= 0) return; g.globalAlpha = Math.round(a * 12) / 12 || 0.08; g.fillStyle = c; g.fillRect(x, y, w, h); g.globalAlpha = 1; }
function fadeX(g, c, x, y, w, h, a0, a1) { var n = Math.max(1, Math.ceil(w / 5)); for (var i = 0; i < n; i++) { var xx = x + i * 5; fade(g, c, xx, y, Math.min(5, x + w - xx), h, lerp(a0, a1, n > 1 ? i / (n - 1) : 0)); } }
function fadeY(g, c, x, y, w, h, a0, a1) { var n = Math.max(1, Math.ceil(h / 4)); for (var i = 0; i < n; i++) { var yy = y + i * 4; fade(g, c, x, yy, w, Math.min(4, y + h - yy), lerp(a0, a1, n > 1 ? i / (n - 1) : 0)); } }
function disc(g, c, cx, cy, rx, ry) {
  ry = ry === undefined ? rx : ry; g.fillStyle = c;
  for (var y = -ry; y <= ry; y++) { var k = 1 - (y * y) / ((ry + 0.5) * (ry + 0.5)); if (k < 0) continue; var half = Math.floor((rx + 0.5) * Math.sqrt(k)); g.fillRect(cx - half, cy + y, half * 2 + 1, 1); }
}
function ring(g, c, cx, cy, rx, ry, th) { // elliptical outline th px thick
  ry = ry === undefined ? rx : ry; th = th || 1; g.fillStyle = c;
  for (var y = -ry; y <= ry; y++) {
    var k = 1 - (y * y) / ((ry + 0.5) * (ry + 0.5)); if (k < 0) continue; var o = Math.floor((rx + 0.5) * Math.sqrt(k));
    var k2 = 1 - (y * y) / ((ry - th + 0.5) * (ry - th + 0.5)), i = k2 > 0 ? Math.floor((rx - th + 0.5) * Math.sqrt(k2)) : -1;
    if (i < 0) g.fillRect(cx - o, cy + y, o * 2 + 1, 1); else { g.fillRect(cx - o, cy + y, o - i, 1); g.fillRect(cx + i + 1, cy + y, o - i, 1); }
  }
}
function line(g, c, x0, y0, x1, y1, th) {
  th = th || 1; g.fillStyle = c; x0 = rd(x0); y0 = rd(y0); x1 = rd(x1); y1 = rd(y1);
  var dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, e = dx + dy;
  for (;;) { g.fillRect(x0, y0, th, th); if (x0 === x1 && y0 === y1) break; var e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
}
function poly(g, c, pts) { // scanline fill, pixel-centre rule -> crisp
  var ymin = 1e9, ymax = -1e9, i, n = pts.length;
  for (i = 0; i < n; i++) { if (pts[i][1] < ymin) ymin = pts[i][1]; if (pts[i][1] > ymax) ymax = pts[i][1]; }
  g.fillStyle = c;
  for (var y = Math.ceil(ymin - 0.5); y <= Math.floor(ymax - 0.5); y++) {
    var yy = y + 0.5, xs = [];
    for (i = 0; i < n; i++) { var a = pts[i], b = pts[(i + 1) % n]; if ((a[1] <= yy && b[1] > yy) || (b[1] <= yy && a[1] > yy)) xs.push(a[0] + (yy - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); }
    xs.sort(function (p, q) { return p - q; });
    for (i = 0; i + 1 < xs.length; i += 2) { var x0 = Math.ceil(xs[i] - 0.5), x1 = Math.floor(xs[i + 1] - 0.5); if (x1 >= x0) g.fillRect(x0, y, x1 - x0 + 1, 1); }
  }
}
// bevelled rectangle: light top-left, dark bottom-right, 1px dark outline
function bev(g, x, y, w, h, c, o) {
  o = o === undefined ? OL : o;
  if (o) R(g, o, x, y, w, h);
  R(g, c, x + 1, y + 1, w - 2, h - 2);
  R(g, lit(c, 0.45), x + 1, y + 1, w - 2, 1); R(g, lit(c, 0.3), x + 1, y + 1, 1, h - 2);
  R(g, sh(c, 0.6), x + 1, y + h - 2, w - 2, 1); R(g, sh(c, 0.7), x + w - 2, y + 1, 1, h - 2);
}
function px(g, rows, x, y, pal, flip) { // draw string-art; pal maps char->colour
  for (var j = 0; j < rows.length; j++) { var r = rows[j]; for (var i = 0; i < r.length; i++) { var ch = flip ? r[r.length - 1 - i] : r[i]; if (ch !== '.' && ch !== ' ' && pal[ch]) { g.fillStyle = pal[ch]; g.fillRect(x + i, y + j, 1, 1); } } }
}
function imgMap(cv, fn) { // per-pixel recolour using ImageData; fn(x,y,r,g,b,a) returns [r,g,b] or null
  var g = cv.getContext('2d'), id = g.getImageData(0, 0, cv.width, cv.height), d = id.data;
  for (var y = 0; y < cv.height; y++) for (var x = 0; x < cv.width; x++) { var i = (y * cv.width + x) * 4; if (!d[i + 3]) continue; var o = fn(x, y, d[i], d[i + 1], d[i + 2]); if (o) { d[i] = o[0]; d[i + 1] = o[1]; d[i + 2] = o[2]; } }
  g.putImageData(id, 0, 0);
}

/* ------------------------------------------------------------------ the 5x7 font */
var GL = {
 'A': '.###./#...#/#...#/#####/#...#/#...#/#...#', 'B': '####./#...#/#...#/####./#...#/#...#/####.', 'C': '.###./#...#/#..../#..../#..../#...#/.###.',
 'D': '####./#...#/#...#/#...#/#...#/#...#/####.', 'E': '#####/#..../#..../####./#..../#..../#####', 'F': '#####/#..../#..../####./#..../#..../#....',
 'G': '.###./#...#/#..../#.###/#...#/#...#/.###.', 'H': '#...#/#...#/#...#/#####/#...#/#...#/#...#', 'I': '.###./..#../..#../..#../..#../..#../.###.',
 'J': '..###/...#./...#./...#./...#./#..#./.##..', 'K': '#...#/#..#./#.#../##.../#.#../#..#./#...#', 'L': '#..../#..../#..../#..../#..../#..../#####',
 'M': '#...#/##.##/#.#.#/#.#.#/#...#/#...#/#...#', 'N': '#...#/##..#/##..#/#.#.#/#..##/#..##/#...#', 'O': '.###./#...#/#...#/#...#/#...#/#...#/.###.',
 'P': '####./#...#/#...#/####./#..../#..../#....', 'Q': '.###./#...#/#...#/#...#/#.#.#/#..#./.##.#', 'R': '####./#...#/#...#/####./#.#../#..#./#...#',
 'S': '.####/#..../#..../.###./....#/....#/####.', 'T': '#####/..#../..#../..#../..#../..#../..#..', 'U': '#...#/#...#/#...#/#...#/#...#/#...#/.###.',
 'V': '#...#/#...#/#...#/#...#/#...#/.#.#./..#..', 'W': '#...#/#...#/#...#/#.#.#/#.#.#/##.##/#...#', 'X': '#...#/#...#/.#.#./..#../.#.#./#...#/#...#',
 'Y': '#...#/#...#/.#.#./..#../..#../..#../..#..', 'Z': '#####/....#/...#./..#../.#.../#..../#####',
 '0': '.###./#...#/#...#/#...#/#...#/#...#/.###.', '1': '..#../.##../..#../..#../..#../..#../.###.', '2': '.###./#...#/....#/...#./..#../.#.../#####',
 '3': '####./....#/....#/.###./....#/....#/####.', '4': '...#./..##./.#.#./#..#./#####/...#./...#.', '5': '#####/#..../####./....#/....#/#...#/.###.',
 '6': '.###./#..../#..../####./#...#/#...#/.###.', '7': '#####/....#/...#./..#../.#.../.#.../.#...', '8': '.###./#...#/#...#/.###./#...#/#...#/.###.',
 '9': '.###./#...#/#...#/.####/....#/....#/.###.',
 'a': '...../...../.###./....#/.####/#...#/.####', 'b': '#..../#..../####./#...#/#...#/#...#/####.', 'c': '...../...../.###./#..../#..../#...#/.###.',
 'd': '....#/....#/.####/#...#/#...#/#...#/.####', 'e': '...../...../.###./#...#/#####/#..../.###.', 'f': '..##./.#.../####./.#.../.#.../.#.../.#...',
 'g': '...../...../.####/#...#/#...#/.####/....#/.###.', 'h': '#..../#..../####./#...#/#...#/#...#/#...#', 'i': '..#../...../.##../..#../..#../..#../.###.',
 'j': '...#./...../..##./...#./...#./...#./#..#./.##..', 'k': '#..../#..../#..#./#.#../##.../#.#../#..#.', 'l': '.##../..#../..#../..#../..#../..#../.###.',
 'm': '...../...../##.#./#.#.#/#.#.#/#.#.#/#.#.#', 'n': '...../...../####./#...#/#...#/#...#/#...#', 'o': '...../...../.###./#...#/#...#/#...#/.###.',
 'p': '...../...../####./#...#/#...#/####./#..../#....', 'q': '...../...../.####/#...#/#...#/.####/....#/....#', 'r': '...../...../#.##./##..#/#..../#..../#....',
 's': '...../...../.####/#..../.###./....#/####.', 't': '.#.../.#.../####./.#.../.#.../.#..#/..##.', 'u': '...../...../#...#/#...#/#...#/#...#/.####',
 'v': '...../...../#...#/#...#/#...#/.#.#./..#..', 'w': '...../...../#...#/#...#/#.#.#/#.#.#/.#.#.', 'x': '...../...../#...#/.#.#./..#../.#.#./#...#',
 'y': '...../...../#...#/#...#/#...#/.####/....#/.###.', 'z': '...../...../#####/...#./..#../.#.../#####',
 '!': '..#../..#../..#../..#../..#../...../..#..', '?': '.###./#...#/....#/...#./..#../...../..#..', ':': '...../..#../..#../...../..#../..#../.....',
 ';': '...../..#../..#../...../..#../..#../.#...', '.': '...../...../...../...../...../.##../.##..', ',': '...../...../...../...../..#../..#../.#...',
 "'": '..#../..#../.#.../...../...../...../.....', '"': '.#.#./.#.#./.#.../...../...../...../.....', '-': '...../...../...../#####/...../...../.....',
 '+': '...../..#../..#../#####/..#../..#../.....', '=': '...../...../#####/...../#####/...../.....', '_': '...../...../...../...../...../...../#####',
 '/': '....#/....#/...#./..#../.#.../#..../#....', '(': '...#./..#../.#.../.#.../.#.../..#../...#.', ')': '.#.../..#../...#./...#./...#./..#../.#...',
 '#': '.#.#./.#.#./#####/.#.#./#####/.#.#./.#.#.', '$': '..#../.####/#.#../.###./..#.#/####./..#..', '%': '##..#/##..#/...#./..#../.#.../#..##/#..##',
 '&': '.##../#..#./#.#../.#.../#.#.#/#..#./.##.#', '\u2605': '..#../..#../#####/.###./.###./.#.#./#...#', '*': '...../#.#.#/.###./#####/.###./#.#.#/.....',
 '<': '...#./..#../.#.../#..../.#.../..#../...#.', '>': '.#.../..#../...#./....#/...#./..#../.#...', '@': '.###./#...#/#.###/#.#.#/#.###/#..../.###.',
 '[': '.###./.#.../.#.../.#.../.#.../.#.../.###.', ']': '.###./...#./...#./...#./...#./...#./.###.', '|': '..#../..#../..#../..#../..#../..#../..#..'
};
var FONT = {};
(function () {
  for (var ch in GL) {
    var rows = GL[ch].split('/'), pts = [], mn = 9, mx = -1;
    for (var y = 0; y < rows.length; y++) for (var x = 0; x < 5; x++) if (rows[y][x] === '#') { pts.push([x, y]); if (x < mn) mn = x; if (x > mx) mx = x; }
    // keep a stable 5px advance for letters and digits; trim only the narrow punctuation
    var narrow = '!.,\':;"|i l()[]'.indexOf(ch) >= 0 || ch === 'l';
    if (narrow) { for (var k = 0; k < pts.length; k++) pts[k][0] -= mn; FONT[ch] = { pts: pts, w: mx - mn + 1 }; }
    else FONT[ch] = { pts: pts, w: 5 };
  }
  FONT[' '] = { pts: [], w: 2 };
})();
function glyph(ch) { return FONT[ch] || FONT['?']; }
function textWidth(str, scale, bold) {
  scale = scale || 1; str = String(str); var w = 0, b = bold ? 1 : 0;
  for (var i = 0; i < str.length; i++) w += glyph(str[i]).w + 1 + b;
  return Math.max(0, w - 1 - b) * scale + (bold ? scale : 0);
}
var txtCache = {}, txtN = 0;
function tint(src, col, col2, splitRow) {
  var t = mk(src.width, src.height); t.g.drawImage(src, 0, 0);
  t.g.globalCompositeOperation = 'source-in'; t.g.fillStyle = col; t.g.fillRect(0, 0, src.width, src.height);
  if (col2) { t.g.globalCompositeOperation = 'source-atop'; t.g.fillStyle = col2; t.g.fillRect(0, splitRow, src.width, src.height - splitRow); }
  return t.c;
}
function textCanvas(str, color, color2, shadow, outline, scale, bold) {
  var key = str + '\u0001' + color + color2 + shadow + outline + scale + (bold ? 'B' : ''), hit = txtCache[key]; if (hit) return hit;
  if (txtN > 700) { txtCache = {}; txtN = 0; }
  var pad = scale * 2, tw = textWidth(str, scale, bold), th = 8 * scale;
  var m = mk(tw + pad * 2, th + pad * 2), g = m.g, cx = pad;
  g.fillStyle = '#fff';
  for (var i = 0; i < str.length; i++) { var gl = glyph(str[i]); for (var k = 0; k < gl.pts.length; k++) { g.fillRect(cx + gl.pts[k][0] * scale, pad + gl.pts[k][1] * scale, scale, scale); if (bold) g.fillRect(cx + gl.pts[k][0] * scale + scale, pad + gl.pts[k][1] * scale, scale, scale); } cx += (gl.w + 1 + (bold ? 1 : 0)) * scale; }
  var out = mk(m.c.width, m.c.height), og = out.g, d = scale;
  if (shadow) { var sc = tint(m.c, shadow); if (outline) { for (var a = -1; a <= 1; a++) for (var b = -1; b <= 1; b++) og.drawImage(sc, a * d + d, b * d + d); } else og.drawImage(sc, d, d); }
  if (outline) { var oc = tint(m.c, outline === true ? OL : outline); for (var a2 = -1; a2 <= 1; a2++) for (var b2 = -1; b2 <= 1; b2++) if (a2 || b2) og.drawImage(oc, a2 * d, b2 * d); }
  og.drawImage(tint(m.c, color, color2, pad + 4 * scale), 0, 0);
  txtCache[key] = { c: out.c, pad: pad }; txtN++; return txtCache[key];
}
function text(g, str, x, y, o) {
  o = o || {}; str = String(str); var scale = o.scale || 1, w = textWidth(str, scale, o.bold);
  if (o.align === 'center') x = x - Math.floor(w / 2); else if (o.align === 'right') x = x - w;
  var shadow = o.shadow === undefined ? null : o.shadow;
  var tc = textCanvas(str, o.color || '#ffffff', o.color2 || null, shadow, o.outline ? (typeof o.outline === 'string' ? o.outline : true) : null, scale, o.bold);
  g.drawImage(tc.c, x - tc.pad, y - tc.pad); return w;
}
PIX.font = { glyphs: FONT, w: 5, h: 7, lineHeight: 9 };
PIX.text = text; PIX.textWidth = textWidth;


/* ------------------------------------------------------------------ ring geometry */
var FAR_Y = 46, NEAR_Y = 162, FLX = 44, FRX = 276, NLX = 10, NRX = 310;
var FAR_RY = [17, 26, 35], NEAR_RY = [112, 128, 144];
function toScreen(u, v) {
  var y = FAR_Y + v * (NEAR_Y - FAR_Y), x0 = FLX + (NLX - FLX) * v, x1 = FRX + (NRX - FRX) * v;
  return { x: rd(x0 + u * (x1 - x0)), y: rd(y) };
}
function matEdges(y) { var v = clamp((y - FAR_Y) / (NEAR_Y - FAR_Y), 0, 1); return [rd(lerp(FLX, NLX, v)), rd(lerp(FRX, NRX, v))]; }
var RC = [{ hi: '#ff9a9a', bd: '#e42a3a', sd: '#7c1020', dot: '#ffd0d0' }, { hi: '#ffffff', bd: '#d4d8ea', sd: '#767ea6', dot: '#ffffff' }, { hi: '#9cbcff', bd: '#2e56e0', sd: '#101e70', dot: '#d8e8ff' }];
var STEEL = { hi: '#e4ecfc', bd: '#9aa6c0', sd: '#4a5672', dk: '#262e44' };

function initials(txt) {
  txt = String(txt || 'KK').trim(); var w = txt.split(/[^A-Za-z0-9]+/).filter(Boolean);
  if (!w.length) return 'KK'; if (w.length === 1) return w[0].slice(0, 3).toUpperCase();
  return w.slice(0, 3).map(function (s) { return s[0]; }).join('').toUpperCase();
}
function padBlock(g, cx, cy, w, h, c) {
  var x = cx - (w >> 1), y = cy - (h >> 1);
  R(g, OL, x + 1, y, w - 2, h); R(g, OL, x, y + 1, w, h - 2);
  R(g, sh(c, 0.62), x + 1, y + 1, w - 2, h - 2);
  R(g, sh(c, 0.85), x + 1, y + 1, w - 3, h - 3);
  R(g, c, x + 1, y + 1, w - 4, h - 4);
  R(g, lit(c, 0.45), x + 2, y + 1, w - 6, 1); R(g, lit(c, 0.45), x + 1, y + 2, 1, h - 6);
  P(g, lit(c, 0.8), x + 2, y + 2); if (w > 8) P(g, lit(c, 0.7), x + 3, y + 2);
  R(g, sh(c, 0.7), x + 2, y + (h >> 1), w - 4, 1);       // strap line
}
function pole(g, cx, y0, y1, w) {
  var x = cx - (w >> 1);
  R(g, OL, x - 1, y0, w + 2, y1 - y0);
  R(g, STEEL.bd, x, y0 + 1, w, y1 - y0 - 1); R(g, STEEL.hi, x, y0 + 1, 1, y1 - y0 - 1); R(g, STEEL.sd, x + w - 1, y0 + 1, 1, y1 - y0 - 1);
  if (w > 3) R(g, '#c8d4ec', x + 1, y0 + 1, 1, y1 - y0 - 1);
  R(g, STEEL.sd, x, y0, w, 1);
}
function ropeH(g, i, x0, x1, y, near) {
  var c = RC[i], w = x1 - x0;
  if (near) {
    R(g, OL, x0, y - 2, w, 1); R(g, c.hi, x0, y - 1, w, 1); R(g, c.bd, x0, y, w, 1); R(g, c.sd, x0, y + 1, w, 1); R(g, OL, x0, y + 2, w, 1);
    g.fillStyle = c.dot; for (var x = x0 + (i === 0 ? 100 : 0); x < x1; x += (i === 1 ? 4 : i === 2 ? 2 : 100)) g.fillRect(x, y - 1, 1, 1);
    if (i === 2) { g.fillStyle = '#ffffff'; for (var x2 = x0 + 1; x2 < x1; x2 += 4) g.fillRect(x2, y - 1, 1, 1); }
  } else {
    R(g, c.hi, x0, y - 1, w, 1); R(g, c.bd, x0, y, w, 1); R(g, c.sd, x0, y + 1, w, 1); R(g, OL, x0, y + 2, w, 1);
    if (i > 0) { g.fillStyle = c.dot; for (var x3 = x0; x3 < x1; x3 += 3) g.fillRect(x3, y - 1, 1, 1); }
  }
}
function ropeSide(g, i, x0, y0, x1, y1, near) { // steep strand: width-3 column run per scanline
  var c = RC[i], n = Math.abs(y1 - y0), sy = y1 > y0 ? 1 : -1;
  for (var k = 0; k <= n; k++) {
    var y = y0 + k * sy, x = rd(lerp(x0, x1, n ? k / n : 0));
    R(g, OL, x + 2, y, 1, 1); R(g, c.hi, x - 1, y, 1, 1); R(g, c.bd, x, y, 1, 1); R(g, c.sd, x + 1, y, 1, 1);
    if (i > 0 && (k % 3 === 0)) P(g, c.dot, x - 1, y);
  }
}
function wallMesh(g, TL, TR, BR, BL, n, nh, c1, c2, shadow, thin) {
  function Pt(s, h) { var tx = lerp(TL[0], TR[0], s), ty = lerp(TL[1], TR[1], s), bx = lerp(BL[0], BR[0], s), by = lerp(BL[1], BR[1], s); return [rd(tx + (bx - tx) * h), rd(ty + (by - ty) * h)]; }
  var len = Math.max(Math.abs(TR[0] - TL[0]) + Math.abs(TR[1] - TL[1]), Math.abs(BL[1] - TL[1]) + Math.abs(BL[0] - TL[0])), S = Math.ceil(len * 0.8 + 40);
  for (var pass = shadow ? 0 : 1; pass < 2; pass++) for (var sgn = 1; sgn >= -1; sgn -= 2) {
    var col = pass === 0 ? shadow : (sgn > 0 ? c1 : c2); g.fillStyle = col;
    for (var a = (sgn > 0 ? -nh : 0); a <= (sgn > 0 ? n : n + nh); a++) {
      if (thin && sgn < 0 && (a & 1)) continue; var lx = -1, ly = -1;
      for (var st = 0; st <= S; st++) { var h = st / S, s = (a + sgn * h * nh) / n; if (s < 0 || s > 1) continue; var p = Pt(s, h); if (p[0] === lx && p[1] === ly) continue; lx = p[0]; ly = p[1]; g.fillRect(p[0] + (pass === 0 ? 1 : 0), p[1] + (pass === 0 ? 1 : 0), 1, 1); }
    }
  }
}
function grain(g, x, y, w, h, seed, amt) {
  var id = g.getImageData(x, y, w, h), d = id.data;
  for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) {
    var k = (j * w + i) * 4; if (!d[k + 3]) continue; var n = hsh(x + i, y + j, seed), f = n < 0.1 ? 1 - amt : n > 0.93 ? 1 + amt : 1;
    if (f !== 1) { d[k] = Math.min(255, d[k] * f); d[k + 1] = Math.min(255, d[k + 1] * f); d[k + 2] = Math.min(255, d[k + 2] * f); }
  }
  g.putImageData(id, x, y);
}

var ringCache = {};
function buildRing(o) {
  var key = [o.ringColor, o.lt, o.lc, o.lc2, o.apron, o.cage ? 1 : 0, o.padL, o.padR].join('|'); if (ringCache[key]) return ringCache[key];
  var mc = o.ringColor || '#58c6ea', apC = o.lc2 || '#c8182c';
  /* ---------- mat + apron ---------- */
  var M = mk(W, H), g = M.g;
  // near apron skirt
  R(g, OL, 3, 163, 314, 17); R(g, sh(apC, 0.78), 4, 164, 312, 16);
  R(g, '#f8e8a0', 4, 164, 312, 1); R(g, '#c8a840', 4, 165, 312, 1);
  for (var ax = 4; ax < 316; ax++) { var ph = (ax - 4) % 8; if (ph === 0) R(g, sh(apC, 0.5), ax, 166, 1, 14); else if (ph === 1) R(g, lit(apC, 0.2), ax, 166, 1, 14); else R(g, apC, ax, 166, 1, 14); }
  R(g, sh(apC, 0.55), 4, 177, 312, 3); R(g, OL, 4, 179, 312, 1);
  dg(g, sh(apC, 0.4), 4, 172, 312, 5, 3);
  // mat pixels
  var id = g.getImageData(0, 0, W, H), d = id.data;
  var c0 = rgb(sh(mc, 0.62)), c1 = rgb(sh(mc, 0.84)), c2 = rgb(mc), c3 = rgb(lit(mc, 0.2)), ed = rgb(sh(mc, 0.3)), ed2 = rgb(lit(mc, 0.5));
  for (var y = FAR_Y; y <= NEAR_Y; y++) {
    var e = matEdges(y), xs = e[0], xe = e[1];
    for (var x = xs; x <= xe; x++) {
      var q, nz = hsh(x, y, 7), bl = BAYER[(y & 3) * 4 + (x & 3)], dist = Math.min(x - xs, xe - x);
      q = nz < 0.07 ? c1 : nz > 0.95 ? c3 : c2;
      if (((x ^ y) & 3) === 0 && nz < 0.6) q = c1;
      var far = FAR_Y + 18 - y; if (far > 0 && bl < far * 0.95) q = far > 12 && bl < far - 12 ? c0 : c1;
      if (dist < 14 && bl < (14 - dist) * 0.8) q = dist < 6 && bl < (6 - dist) * 2 ? c0 : c1;
      if (y > 136 && bl < (y - 136) * 0.35 && nz > 0.4) q = c3;
      if (y === FAR_Y || y === NEAR_Y || x === xs || x === xe) q = ed;
      else if (x === xs + 1 || x === xe - 1 || y === FAR_Y + 1) q = bl < 8 ? ed2 : q;
      var i = (y * W + x) * 4; d[i] = q[0]; d[i + 1] = q[1]; d[i + 2] = q[2]; d[i + 3] = 255;
    }
  }
  g.putImageData(id, 0, 0);
  // rope shadows on the mat (near ropes)
  NEAR_RY.forEach(function (ry) { for (var r = 0; r < 5; r++) { var yy = ry + 5 + r, ee = matEdges(yy); dg(g, sh(mc, 0.55), ee[0] + 2, yy, ee[1] - ee[0] - 3, 1, r < 2 ? 9 : r < 4 ? 5 : 2); } });
  // centre logo
  var lg = toScreen(0.5, 0.46), cx = lg.x, cy = lg.y, ini = initials(o.lt), c = o.lc || '#f0c418', c2d = o.lc2 || '#1c48b8';
  ring(g, OL, cx, cy, 47, 19, 1); ring(g, c2d, cx, cy, 46, 18, 3); ring(g, lit(c2d, 0.45), cx, cy, 43, 15, 1); ring(g, OL, cx, cy, 42, 14, 1);
  disc(g, c, cx, cy, 41, 13); dg(g, lit(c, 0.35), cx - 30, cy - 12, 60, 4, 6); dg(g, sh(c, 0.75), cx - 30, cy + 7, 60, 5, 6);
  var sx = ini.length > 2 ? 3 : 4, sy = 3, lw = ini.length * (5 * sx + sx) - sx, lx0 = cx - (lw >> 1), ly0 = cy - 7;
  function letters(ox, oy, col) {
    g.fillStyle = col; var xx = lx0 + ox;
    for (var k = 0; k < ini.length; k++) { var gl = glyph(ini[k]); for (var j = 0; j < gl.pts.length; j++) g.fillRect(xx + gl.pts[j][0] * sx, ly0 + oy + gl.pts[j][1] * sy, sx, sy); xx += 6 * sx; }
  }
  [[-1,-1],[0,-1],[1,-1],[-1,0],[1,0],[-1,1],[0,1],[1,1],[1,2],[0,2]].forEach(function (q) { letters(q[0], q[1] - 2, q[1] > 1 ? OL : c2d); }); letters(0, -2, '#fffbe8'); letters(0, -1, '#fffbe8');
  var stc = lit(c, 0.6); text(g, '\u2605', cx - 45 + 5, cy - 3, { color: stc }); text(g, '\u2605', cx + 45 - 9, cy - 3, { color: stc });
  grain(g, cx - 48, cy - 20, 97, 41, 11, 0.08);
  // apron text
  var at = String(o.apron || '').toUpperCase();
  if (at) text(g, at, 160, 170, { color: '#fff6d0', shadow: OL, align: 'center' });
  /* ---------- back: far ropes, far posts, side ropes, steps, cage back ---------- */
  var B = mk(W, H), b = B.g;
  if (o.cage) {
    var sd = '#161c30';
    wallMesh(b, [40, 4], [280, 4], [280, 48], [40, 48], 24, 5, '#8a96b4', '#6a7694', null, true);
    wallMesh(b, [40, 4], [2, 60], [2, 164], [40, 48], 8, 7, '#9aa6c4', '#7480a0', null, true);
    wallMesh(b, [280, 4], [318, 60], [318, 164], [280, 48], 8, 7, '#9aa6c4', '#7480a0', null, true);
    line(b, OL, 39, 3, 3, 59, 4); line(b, STEEL.bd, 39, 3, 3, 59, 2); line(b, STEEL.hi, 39, 3, 3, 59, 1);
    line(b, OL, 281, 3, 317, 59, 4); line(b, STEEL.bd, 281, 3, 317, 59, 2); line(b, STEEL.hi, 281, 3, 317, 59, 1);
    R(b, OL, 36, 2, 248, 5); R(b, STEEL.bd, 36, 3, 248, 3); R(b, STEEL.hi, 36, 3, 248, 1); R(b, STEEL.sd, 36, 5, 248, 1);
    pole(b, 40, 2, 50, 4); pole(b, 280, 2, 50, 4); pole(b, 160, 2, 46, 3);
  }
  // steps (outside the apron, near-left)
  (function () { var sxs = 44, tops = ['#9aa8c8', '#8896b8', '#7684a6'];
    for (var s = 0; s < 3; s++) { var yy = 164 + s * 5, wd = 36 - s * 4; R(b, OL, sxs + s * 2, yy, wd, 6); R(b, tops[s], sxs + s * 2 + 1, yy + 1, wd - 2, 2); R(b, '#d8e0f4', sxs + s * 2 + 1, yy + 1, wd - 2, 1); R(b, '#4a5682', sxs + s * 2 + 1, yy + 3, wd - 2, 2); }
    pole(b, sxs + 1, 160, 180, 3); pole(b, sxs + 37, 160, 180, 3); })();
  // side ropes (behind everything near the camera)
  for (var i = 0; i < 3; i++) { ropeSide(b, i, FLX, FAR_RY[i], 8, NEAR_RY[i], false); ropeSide(b, i, FRX, FAR_RY[i], 312, NEAR_RY[i], false); }
  // far ropes
  for (i = 0; i < 3; i++) ropeH(b, i, FLX, FRX, FAR_RY[i], false);
  // far posts
  var padL = o.padL || '#d82a3a', padR = o.padR || '#2a52d8';
  [[FLX, padL], [FRX, padR]].forEach(function (pp) {
    pole(b, pp[0], 9, 50, 4); disc(b, OL, pp[0], 8, 3); disc(b, STEEL.bd, pp[0], 8, 2); P(b, STEEL.hi, pp[0] - 1, 7);
    for (var k = 0; k < 3; k++) padBlock(b, pp[0], FAR_RY[k], 9, 8, pp[1]);
    R(b, OL, pp[0] - 4, 48, 9, 3); R(b, STEEL.bd, pp[0] - 3, 48, 7, 2);
  });
  /* ---------- front: near ropes + near posts (+ cage mesh) ---------- */
  var F = mk(W, H), f = F.g;
  for (i = 0; i < 3; i++) ropeH(f, i, 0, W, NEAR_RY[i], true);
  [[6, padL], [314, padR]].forEach(function (pp) {
    pole(f, pp[0], 96, 168, 8);
    for (var k = 0; k < 3; k++) padBlock(f, pp[0], NEAR_RY[k], 13, 13, pp[1]);
    R(f, OL, pp[0] - 7, 162, 15, 4); R(f, STEEL.bd, pp[0] - 6, 162, 13, 2); R(f, STEEL.hi, pp[0] - 6, 162, 13, 1);
    disc(f, OL, pp[0], 95, 4, 3); disc(f, STEEL.bd, pp[0], 95, 3, 2); R(f, STEEL.hi, pp[0] - 2, 94, 2, 1);
  });
  if (o.cage) {
    wallMesh(f, [2, 60], [318, 60], [318, 164], [2, 164], 21, 7, '#c8d4ec', '#a4b2d2', null, true);
    R(f, OL, 0, 57, W, 5); R(f, STEEL.bd, 0, 58, W, 3); R(f, STEEL.hi, 0, 58, W, 1); R(f, STEEL.sd, 0, 60, W, 1);
    pole(f, 106, 60, 166, 3); pole(f, 214, 60, 166, 3); pole(f, 3, 57, 168, 6); pole(f, 317, 57, 168, 6);
  }
  var res = { mat: M.c, back: B.c, front: F.c }; ringCache[key] = res; return res;
}

/* blood splatter (cached per splat) */
var bloodCache = {};
function bloodCanvas(u, v, n) {
  var key = u.toFixed(2) + ',' + v.toFixed(2) + ',' + n, hit = bloodCache[key]; if (hit) return hit;
  var r = Math.max(2, Math.min(10, n)) , w = r * 5 + 8, h = r * 3 + 8, m = mk(w, h), g = m.g, cx = w >> 1, cy = h >> 1, seed = Math.floor(u * 997 + v * 313 + n * 17);
  var rr = rng(seed);
  var dk = '#7a0a16', md = '#b4101e', br = '#e02a3a';
  disc(g, dk, cx, cy, r * 1.6 | 0, Math.max(1, r * 0.8 | 0));
  for (var k = 0; k < r * 2 + 3; k++) { // lobes
    var a = rr() * 6.283, dd = r * (1.2 + rr() * 1.4); disc(g, dk, cx + rd(Math.cos(a) * dd), cy + rd(Math.sin(a) * dd * 0.5), 1 + (rr() * r * 0.5 | 0), 1);
  }
  for (k = 0; k < r * 3; k++) { // droplets and streaks
    var a2 = rr() * 6.283, d2 = r * (2.2 + rr() * 2.4), ex = cx + rd(Math.cos(a2) * d2), ey = cy + rd(Math.sin(a2) * d2 * 0.45);
    R(g, dk, ex, ey, rr() < 0.4 ? 2 : 1, 1);
    if (rr() < 0.35) line(g, dk, cx + rd(Math.cos(a2) * r), cy + rd(Math.sin(a2) * r * 0.5), ex, ey, 1);
  }
  disc(g, md, cx - 1, cy - 1, Math.max(1, (r * 1.2) | 0), Math.max(1, (r * 0.55) | 0));
  disc(g, br, cx - 1, cy - 1, Math.max(1, (r * 0.6) | 0), Math.max(0, (r * 0.25) | 0));
  P(g, '#ff9aa4', cx - 2, cy - 2); P(g, '#ff9aa4', cx - 3, cy - 1);
  var res = { c: m.c, ox: cx, oy: cy }; bloodCache[key] = res; return res;
}

/* ------------------------------------------------------------------ venues */
function glow(g, col, cx, cy, r, lvl) { disc(g, bay(col, lvl), cx, cy, r, r); }
function bale(g, x, y, w, h) {
  R(g, OL, x, y, w, h); R(g, '#c9922c', x + 1, y + 1, w - 2, h - 2); R(g, '#f2cd5c', x + 1, y + 1, w - 2, 2); R(g, '#8c5e18', x + 1, y + h - 3, w - 2, 2);
  for (var i = 0; i < w * h / 7; i++) { var sx = x + 2 + ((hsh(i, x, 1) * (w - 5)) | 0), sy = y + 2 + ((hsh(i, y, 2) * (h - 5)) | 0); R(g, hsh(i, x, 3) < 0.5 ? '#f6d870' : '#9a6a1c', sx, sy, 2 + (hsh(i, x, 4) < 0.5 ? 1 : 0), 1); }
  R(g, '#5a3a10', x + 4, y + 1, 1, h - 2); R(g, '#5a3a10', x + w - 5, y + 1, 1, h - 2);
}
function stars(g, n, ymax, col) { for (var i = 0; i < n; i++) { var x = (hsh(i, 1, 5) * W) | 0, y = (hsh(i, 2, 5) * ymax) | 0, b = hsh(i, 3, 5); P(g, b > 0.8 ? '#ffffff' : (col || '#aab4ee'), x, y); if (b > 0.93) { P(g, '#7884cc', x - 1, y); P(g, '#7884cc', x + 1, y); P(g, '#7884cc', x, y - 1); P(g, '#7884cc', x, y + 1); } } }
function floorDots(g, y0, c1, c2, n, seed) { for (var i = 0; i < n; i++) { var x = (hsh(i, 9, seed) * W) | 0, y = y0 + ((hsh(i, 8, seed) * (H - y0)) | 0); R(g, hsh(i, 7, seed) < 0.5 ? c1 : c2, x, y, 1 + (hsh(i, 6, seed) < 0.4 ? 1 : 0), 1); } }

var VEN = {};
VEN[0] = function (g, night, ctx) {
  var treeC = night ? '#07161c' : '#2a6a3a', fenceC = night ? '#7e88a2' : '#a8b0c0';
  vgrad(g, 0, 0, W, 36, night ? '#070b30' : '#3c98ec', night ? '#34307a' : '#b8e2fc', 8);
  if (night) {
    stars(g, 60, 24);
    glow(g, '#7a74c8', 262, 12, 17, 3); glow(g, '#9a94dc', 262, 12, 13, 5);
    disc(g, '#cfc88a', 262, 12, 9); disc(g, '#f6efb4', 261, 11, 8); disc(g, '#fffbd4', 259, 9, 5);
    [[258, 10, 2], [264, 15, 2], [266, 9, 1], [259, 15, 1]].forEach(function (c) { disc(g, '#d8d094', c[0], c[1], c[2]); });
  } else {
    disc(g, '#fff6a0', 262, 14, 9); glow(g, '#fffbd0', 262, 14, 15, 5);
    [[40, 10, 14], [120, 18, 10], [200, 8, 12], [300, 24, 9]].forEach(function (c) { disc(g, '#ffffff', c[0], c[1], c[2], 4); disc(g, '#dcecfc', c[0] + 6, c[1] + 2, c[2] - 3, 3); });
  }
  // tree line
  var rr = rng(3);
  for (var x = -6; x < W + 6; x += 6) { var hh = 4 + ((rr() * 9) | 0); disc(g, treeC, x, 36 - hh + 4, 6 + (rr() * 3 | 0), 3 + (hh >> 1)); R(g, treeC, x - 3, 30, 8, 10); }
  for (x = -3; x < W; x += 5) if (hsh(x, 4, 2) < 0.5) P(g, night ? '#123038' : '#4c9a54', x, 22 + ((hsh(x, 5, 2) * 10) | 0));
  // neighbour's house (left) with lit windows
  R(g, night ? '#3a2438' : '#b86a50', 0, 20, 62, 20); R(g, night ? '#1c1226' : '#7a3a2a', 0, 18, 64, 3);
  poly(g, night ? '#201428' : '#5a2a20', [[-2, 19], [30, 6], [66, 19]]);
  R(g, '#ffd870', 8, 24, 10, 9); R(g, '#c8902c', 12, 24, 1, 9); R(g, '#c8902c', 8, 28, 10, 1); R(g, OL, 7, 23, 12, 1); R(g, OL, 7, 33, 12, 1);
  R(g, night ? '#2a3858' : '#8cc0e8', 36, 24, 10, 9); R(g, OL, 35, 23, 12, 1); R(g, '#d8d8e8', 40, 24, 1, 9);
  // chain-link fence
  R(g, fenceC, 0, 26, W, 2); R(g, OL, 0, 28, W, 1);
  var mesh = night ? '#5a6480' : '#8a94a8';
  for (x = -24; x < W + 24; x += 6) { line(g, mesh, x, 29, x + 17, 46, 1); line(g, mesh, x + 17, 29, x, 46, 1); }
  for (x = 4; x < W; x += 58) { R(g, OL, x - 1, 24, 4, 24); R(g, fenceC, x, 24, 2, 24); R(g, '#d0d8ea', x, 24, 1, 24); }
  // ground
  vgrad(g, 0, 47, W, 133, night ? '#16441f' : '#2f8a38', night ? '#2a6a2e' : '#4cae48', 6);
  for (var i = 0; i < 520; i++) { var gx = (hsh(i, 1, 21) * W) | 0, gy = 48 + ((hsh(i, 2, 21) * 132) | 0), hi = hsh(i, 3, 21); R(g, hi < 0.5 ? (night ? '#3a8a40' : '#72d060') : (night ? '#0e3216' : '#1f6a2a'), gx, gy, 1, 2); if (hi < 0.2) P(g, night ? '#4aa050' : '#8ae070', gx + 1, gy - 1); }
  glow(g, '#6a5a2c', 160, 112, 150, 2); // worn dirt under the ring
  // string lights + garland
  var cols = ['#ff4838', '#ffe040', '#38e068', '#40a8ff', '#ff70d0'];
  ctx.bulbs = [];
  [[0, 3, 108, 6, 5], [108, 6, 214, 4, 6], [214, 4, 320, 3, 5]].forEach(function (sp, si) {
    for (var xx = sp[0]; xx <= sp[2]; xx++) { var tt = (xx - sp[0]) / (sp[2] - sp[0]), yy = rd(lerp(sp[1], sp[3], tt) + sp[4] * 4 * tt * (1 - tt)); P(g, '#1a1a24', xx, yy); }
    for (var b = 6; b < sp[2] - sp[0]; b += 13) {
      var bx = sp[0] + b, tt2 = b / (sp[2] - sp[0]), by = rd(lerp(sp[1], sp[3], tt2) + sp[4] * 4 * tt2 * (1 - tt2)) + 1, c = cols[(b / 13 + si * 2 | 0) % cols.length];
      if (night) glow(g, c, bx, by + 3, 5, 2);
      R(g, OL, bx - 2, by, 5, 6); R(g, night ? c : sh(c, 0.8), bx - 1, by + 1, 3, 4); R(g, lit(c, 0.6), bx - 1, by + 1, 1, 2);
      ctx.bulbs.push([bx, by + 1, c]);
    }
  });
  // lawn extras: cooler + grill
  R(g, OL, 3, 150, 14, 10); R(g, '#d83030', 4, 151, 12, 8); R(g, '#f0f0f0', 4, 151, 12, 3); R(g, '#9a1818', 4, 158, 12, 1);
};
VEN[1] = function (g, night, ctx) {
  for (var x = 0; x < W; x += 6) { var c = sh((x / 6 | 0) % 2 ? '#8e3c24' : '#7e3220', 0.9 + hsh(x, 1, 2) * 0.25); R(g, c, x, 0, 5, 48); R(g, lit(c, 0.2), x, 0, 1, 48); R(g, '#2c0e0a', x + 5, 0, 1, 48); }
  for (var i = 0; i < 26; i++) { var kx = (hsh(i, 1, 3) * W) | 0, ky = 6 + ((hsh(i, 2, 3) * 36) | 0); R(g, '#40160e', kx, ky, 2, 3); P(g, '#2a0c08', kx, ky + 1); }
  // lantern glow baked into the planks
  [[52, 17], [160, 14], [268, 17]].forEach(function (l) { glow(g, '#ffd060', l[0], l[1] + 6, 40, 2); glow(g, '#ffe080', l[0], l[1] + 6, 26, 3); glow(g, '#fff0a0', l[0], l[1] + 6, 14, 4); });
  // loft opening
  R(g, OL, 214, 8, 50, 28); R(g, '#12081c', 216, 10, 46, 24); 
  for (i = 0; i < 70; i++) { var hx = 216 + ((hsh(i, 1, 4) * 46) | 0), hy = 24 + ((hsh(i, 2, 4) * 10) | 0); R(g, hsh(i, 3, 4) < 0.5 ? '#e8c050' : '#a8781c', hx, hy, 3, 1); }
  poly(g, '#d8a838', [[216, 34], [226, 25], [238, 22], [250, 25], [262, 34]]); dg(g, '#f8d868', 220, 26, 38, 8, 5);
  R(g, '#5a3014', 214, 20, 50, 2); R(g, '#5a3014', 238, 8, 2, 28);
  // beams, posts, braces
  R(g, OL, 0, 0, W, 9); R(g, '#5e3416', 0, 0, W, 8); R(g, '#8a5428', 0, 0, W, 2); R(g, '#2c1608', 0, 7, W, 1);
  [[0, 9], [104, 8], [212, 8], [311, 9]].forEach(function (p) { R(g, OL, p[0] - 1, 0, p[1] + 2, 48); R(g, '#5e3416', p[0], 0, p[1], 48); R(g, '#8a5428', p[0], 0, 2, 48); R(g, '#2c1608', p[0] + p[1] - 2, 0, 2, 48); });
  line(g, OL, 9, 26, 36, 8, 5); line(g, '#5e3416', 9, 26, 36, 8, 3); line(g, OL, 311, 26, 284, 8, 5); line(g, '#5e3416', 311, 26, 284, 8, 3);
  line(g, OL, 112, 26, 136, 8, 5); line(g, '#5e3416', 112, 26, 136, 8, 3); line(g, OL, 212, 26, 190, 8, 5); line(g, '#5e3416', 212, 26, 190, 8, 3);
  // lanterns
  ctx.bulbs = [];
  [[52, 17], [160, 14], [268, 17]].forEach(function (l) {
    R(g, '#a89868', l[0], 8, 1, l[1] - 8); R(g, OL, l[0] - 4, l[1], 9, 13); R(g, '#2a2a30', l[0] - 3, l[1] + 1, 7, 2); R(g, '#ffd24a', l[0] - 2, l[1] + 3, 5, 7); R(g, '#fff4a8', l[0] - 1, l[1] + 4, 2, 5); R(g, '#2a2a30', l[0] - 3, l[1] + 10, 7, 2);
    R(g, '#2a2a30', l[0], l[1] + 3, 1, 7); ctx.bulbs.push([l[0], l[1] + 6, '#ffe890']);
  });
  // pitchfork + horseshoe
  line(g, '#8a6a38', 36, 44, 30, 16, 1); R(g, '#9aa0b0', 27, 13, 1, 4); R(g, '#9aa0b0', 29, 13, 1, 4); R(g, '#9aa0b0', 31, 13, 1, 4); R(g, '#9aa0b0', 27, 16, 5, 1);
  ring(g, '#b8b8c8', 196, 28, 4, 4, 1); R(g, '#7a3a20', 192, 28, 9, 3); R(g, '#7e3220', 195, 28, 3, 2);
  // hay bale rows + stacks
  for (x = -4; x < W; x += 26) bale(g, x, 37, 26, 11);
  [[0, 52], [268, 52]].forEach(function (s) { for (var bx = s[0]; bx < s[0] + s[1]; bx += 26) bale(g, bx, 26, 26, 11); bale(g, s[0] + 12, 15, 26, 11); });
  // dirt + straw floor
  vgrad(g, 0, 48, W, 132, '#503418', '#845c2c', 6);
  for (i = 0; i < 520; i++) { var fx = (hsh(i, 1, 6) * W) | 0, fy = 49 + ((hsh(i, 2, 6) * 130) | 0), q = hsh(i, 3, 6); R(g, q < 0.3 ? '#c8a448' : q < 0.65 ? '#8a6428' : '#36200c', fx, fy, 2 + (q < 0.2 ? 2 : 0), 1); }
  for (i = 0; i < 14; i++) disc(g, '#43280e', (hsh(i, 5, 6) * W) | 0, 70 + ((hsh(i, 6, 6) * 100) | 0), 8, 2);
  // plank rail in front of the bales
  R(g, OL, 0, 45, W, 4); R(g, '#7a4a22', 0, 46, W, 2); R(g, '#a8703a', 0, 46, W, 1);
};
VEN[2] = function (g, night, ctx) {
  R(g, '#cca458', 0, 0, W, 26); fade(g, '#b98e3e', 0, 0, W, 26, 0.3); for (var x = 0; x < W; x += 12) dg(g, '#dcb868', x, 0, 2, 26, 5);
  R(g, '#5c3a20', 0, 0, W, 3); R(g, '#8a5c34', 0, 3, W, 1);
  // panelling
  R(g, OL, 0, 24, W, 3); R(g, '#9a6430', 0, 25, W, 2); R(g, '#d09050', 0, 25, W, 1);
  for (x = 0; x < W; x += 6) { var c = (x / 6 | 0) % 2 ? '#6c3c1c' : '#5e3218'; R(g, c, x, 27, 5, 21); R(g, '#2a1408', x + 5, 27, 1, 21); R(g, lit(c, 0.18), x, 27, 1, 21); }
  fade(g, '#1a0c06', 0, 27, W, 21, 0.3);
  // flags
  function usflag(fx, fy, w, h) {
    R(g, OL, fx - 1, fy - 1, w + 2, h + 2);
    for (var r = 0; r < h; r++) R(g, r % 2 ? '#f4f4f4' : '#d82434', fx, fy + r, w, 1);
    R(g, '#2a3ca8', fx, fy, (w * 0.42) | 0, (h * 0.54) | 0); dg(g, '#ffffff', fx, fy, (w * 0.42) | 0, (h * 0.54) | 0, 4);
    R(g, '#d0a040', fx - 3, fy - 2, 2, h + 14); disc(g, '#f0d060', fx - 2, fy - 3, 1);
  }
  usflag(18, 6, 32, 18); usflag(262, 6, 26, 15);
  R(g, OL, 66, 5, 28, 18); R(g, '#1c3a98', 67, 6, 26, 16); R(g, '#e8e8f0', 67, 6, 26, 1); R(g, '#e8e8f0', 67, 21, 26, 1);
  text(g, '\u2605', 77, 11, { color: '#ffd830' });
  // framed photographs
  [[112, 8], [128, 8], [144, 8]].forEach(function (p, k) { R(g, '#3a2010', p[0], p[1], 13, 15); R(g, '#c8a878', p[0] + 1, p[1] + 1, 11, 13); disc(g, '#4a3420', p[0] + 6, p[1] + 6, 2); R(g, '#4a3420', p[0] + 3, p[1] + 9, 7, 4); R(g, '#e6cfa0', p[0] + 1, p[1] + 1, 11, 1); });
  // neon BINGO sign
  glow(g, '#ff2a78', 210, 13, 24, 2); glow(g, '#ff4a90', 210, 13, 16, 3);
  R(g, OL, 188, 6, 44, 16); R(g, '#1a0a18', 189, 7, 42, 14);
  text(g, 'BINGO', 210, 10, { color: '#ff7ab8', color2: '#ff3a88', align: 'center', shadow: '#5a0830' });
  // bunting
  var bc = ['#d82434', '#f4f4f4', '#2a50d0'];
  for (x = 0; x < W; x += 10) { var sag = rd(2 + 2 * Math.sin((x % 80) / 80 * 3.14159)); poly(g, bc[(x / 10 | 0) % 3], [[x, 3 + sag - 1], [x + 8, 3 + sag - 1], [x + 4, 3 + sag + 6]]); }
  // sconces + haze
  ctx.bulbs = [];
  [60, 160, 290].forEach(function (lx) { glow(g, '#fff0b0', lx, 16, 18, 3); poly(g, '#f6e4a0', [[lx - 5, 12], [lx + 5, 12], [lx + 3, 20], [lx - 3, 20]]); R(g, '#8a6a30', lx - 5, 11, 11, 1); ctx.bulbs.push([lx, 20, '#fff8c0']); });
  fade(g, '#d8d0b8', 0, 6, W, 20, 0.1);
  // linoleum floor
  for (var y = 48; y < H; y += 6) for (var xx = 0; xx < W; xx += 12) { var ck = (((xx / 12) | 0) + ((y / 6) | 0)) % 2; R(g, ck ? '#7e2832' : '#d6c69c', xx, y, 12, 6); if (ck) dg(g, '#a43a44', xx, y, 12, 2, 3); else dg(g, '#ede0bc', xx, y, 12, 2, 3); }
  fade(g, '#2a0c10', 0, 48, W, 132, 0.28);
  R(g, OL, 0, 47, W, 1);
};
VEN[3] = function (g, night, ctx) {
  var bk = ['#a8402c', '#b84c34', '#92321f', '#c05a3c'];
  for (var r = 0; r < 12; r++) for (var x = -((r & 1) * 5); x < W; x += 10) { var c = bk[(hsh(x, r, 5) * 4) | 0]; R(g, c, x, r * 4, 9, 3); R(g, lit(c, 0.18), x, r * 4, 9, 1); R(g, '#561e14', x + 9, r * 4, 1, 4); R(g, '#561e14', x, r * 4 + 3, 10, 1); }
  fade(g, '#1a0808', 0, 0, W, 48, 0.22);
  // high windows
  [8, 92, 176, 260].forEach(function (wx) {
    R(g, OL, wx - 1, 1, 54, 14); R(g, '#d8d8d0', wx, 2, 52, 12); vgrad(g, wx + 2, 4, 48, 8, '#5aa8e8', '#b4dcfa', 4);
    for (var mx = wx + 13; mx < wx + 50; mx += 13) R(g, '#d8d8d0', mx, 4, 1, 8); R(g, '#d8d8d0', wx + 2, 8, 48, 1); R(g, '#7a7a74', wx, 14, 52, 1);
  });
  // championship banners
  [[62, '#c82828'], [146, '#2848c0'], [230, '#c82828']].forEach(function (b) {
    R(g, OL, b[0], 1, 20, 22); R(g, b[1], b[0] + 1, 2, 18, 20); R(g, '#f4f0d8', b[0] + 1, 2, 18, 2); poly(g, OL, [[b[0], 22], [b[0] + 20, 22], [b[0] + 20, 26], [b[0] + 10, 22], [b[0], 26]]); poly(g, b[1], [[b[0] + 1, 21], [b[0] + 19, 21], [b[0] + 19, 25], [b[0] + 10, 21], [b[0] + 1, 25]]);
    R(g, '#f4f0d8', b[0] + 3, 6, 14, 1); text(g, '\u2605', b[0] + 7, 9, { color: '#ffe060' }); text(g, '7' + (3 + ((b[0] / 64) | 0)), b[0] + 5, 15, { color: '#f4f0d8' });
  });
  // bleachers
  [47, 39, 31, 23, 15].forEach(function (y, k) {
    R(g, OL, 0, y - 1, W, 10); R(g, '#8a5428', 0, y + 2, W, 6); R(g, '#c89052', 0, y, W, 2); R(g, '#ecc078', 0, y, W, 1);
    for (var sx = 6 + (k % 2) * 12; sx < W; sx += 24) R(g, '#3a2010', sx, y + 2, 1, 6);
    R(g, '#5a3414', 0, y + 7, W, 1);
  });
  for (var px = 0; px < W; px += 64) { R(g, OL, px, 12, 3, 38); R(g, '#8890a8', px + 1, 12, 1, 38); }
  // hardwood floor
  for (var y2 = 48; y2 < H; y2 += 5) { R(g, ((y2 / 5) | 0) % 2 ? '#d89a52' : '#c88a46', 0, y2, W, 5); R(g, '#9a642c', 0, y2, W, 1); }
  for (var i = 0; i < 160; i++) R(g, '#9a642c', (hsh(i, 1, 9) * W) | 0, 48 + ((hsh(i, 2, 9) * 132) | 0), 10, 1);
  R(g, '#b82a24', 0, 50, W, 2); fade(g, '#4a2408', 0, 48, W, 132, 0.25); R(g, OL, 0, 47, W, 1);
};
VEN[4] = function (g, night, ctx) {
  vgrad(g, 0, 0, W, 50, '#0e0820', '#241a44', 5);
  // roof trusses + lights
  for (var x = 0; x < W; x += 20) { line(g, '#3c3468', x, 0, x + 10, 6, 1); line(g, '#3c3468', x + 10, 6, x + 20, 0, 1); }
  R(g, '#3c3468', 0, 6, W, 1);
  ctx.bulbs = [];
  for (x = 12; x < W; x += 36) { glow(g, '#ffe8a0', x, 8, 9, 3); R(g, '#fff4c8', x - 2, 7, 5, 2); ctx.bulbs.push([x, 8, '#fff4c8']); }
  // seating tiers
  var rows = [47, 40, 33, 26, 19, 12];
  rows.forEach(function (y, k) {
    for (var sx = 0; sx < W; sx += 9) { var sec = sx < 104 ? 0 : sx < 216 ? 1 : 2, c = sec === 1 ? '#2c50c4' : '#d04420'; if (k % 2) c = sh(c, 0.85); R(g, OL, sx, y - 7, 9, 9); R(g, c, sx + 1, y - 6, 7, 6); R(g, lit(c, 0.3), sx + 1, y - 6, 7, 1); R(g, sh(c, 0.6), sx + 1, y - 1, 7, 1); }
    R(g, '#14102c', 0, y + 1, W, 1);
  });
  [100, 216].forEach(function (ax) { R(g, '#1e1830', ax, 4, 7, 46); for (var y = 6; y < 48; y += 3) R(g, '#4a4270', ax, y, 7, 1); });
  // ad ribbon
  var ads = [['99.5 RADIO', '#ffe040'], ['BIG SAVINGS', '#ff7070'], ['CHILI & BEER', '#60e0ff'], ['TIRES', '#a0ff80'], ['LOCAL 41', '#ffb0ff']];
  for (var a = 0; a < 5; a++) { var bx = a * 64; R(g, OL, bx, 43, 64, 7); R(g, '#0a0a24', bx + 1, 44, 62, 5); text(g, ads[a][0], bx + 32, 43, { color: ads[a][1], align: 'center' }); }
  R(g, '#5a5a90', 0, 43, W, 1);
  // banners hang in front (overlay)
  var O = mk(W, H), o = O.g;
  [[26, '#c82a2a', '#ffe060'], [94, '#2a48c8', '#ffffff'], [206, '#2a48c8', '#ffffff'], [274, '#c82a2a', '#ffe060']].forEach(function (b) {
    var bx = b[0]; R(o, OL, bx - 1, 0, 22, 33); R(o, b[1], bx, 0, 20, 31); poly(o, OL, [[bx - 1, 32], [bx + 21, 32], [bx + 21, 36], [bx + 10, 32], [bx - 1, 36]]); poly(o, b[1], [[bx, 31], [bx + 20, 31], [bx + 20, 34], [bx + 10, 31], [bx, 34]]);
    R(o, b[2], bx + 2, 3, 16, 1); R(o, b[2], bx + 2, 27, 16, 1); text(o, '\u2605', bx + 7, 10, { color: b[2] }); text(o, '1st', bx + 10, 19, { color: b[2], align: 'center' }); dg(o, '#000000', bx, 0, 20, 31, 2); R(o, lit(b[1], 0.4), bx, 0, 1, 31);
  });
  ctx.over = O;
  vgrad(g, 0, 50, W, 130, '#2a2a4c', '#3c3c68', 5); fade(g, '#0a0a1c', 0, 50, W, 130, 0.35);
  floorDots(g, 52, '#4a4a78', '#1a1a38', 300, 12);
  R(g, OL, 0, 49, W, 1);
};
VEN[5] = function (g, night, ctx) {
  vgrad(g, 0, 0, W, 50, '#05030c', '#150f2c', 5);
  var rows = [47, 43, 39, 35, 31, 27, 23, 19, 15, 11, 7, 3];
  rows.forEach(function (y, k) { var c = k % 2 ? '#241a44' : '#1c1438'; R(g, c, 0, y - 3, W, 4); R(g, '#34285c', 0, y - 3, W, 1); R(g, '#0a0618', 0, y + 1, W, 1); });
  for (var x = 0; x < W; x += 3) if (hsh(x, 1, 5) < 0.5) R(g, '#0a0618', x, 0, 1, 48);
  // suites
  R(g, OL, 0, 12, W, 6); R(g, '#100a22', 0, 13, W, 4); for (x = 2; x < W; x += 6) R(g, hsh(x, 2, 5) < 0.6 ? '#ffd878' : '#a8742c', x, 14, 3, 2);
  // LED ribbon
  R(g, '#070412', 0, 24, W, 4); for (x = 0; x < W; x += 3) P(g, (x / 3 | 0) % 4 < 2 ? '#ff9030' : '#30d0ff', x, 25), P(g, (x / 3 | 0) % 4 < 2 ? '#c05810' : '#1090b0', x, 26);
  ctx.bulbs = [];
  var O = mk(W, H), o = O.g;
  // scoreboard
  R(o, '#505068', 100, 0, 1, 6); R(o, '#505068', 219, 0, 1, 6); R(o, '#505068', 160, 0, 1, 3);
  R(o, OL, 92, 0, 136, 22); R(o, '#2a2a3c', 93, 0, 134, 20); R(o, '#0c0814', 95, 0, 130, 18);
  R(o, '#12121c', 93, 21, 134, 1);
  text(o, 'HOME', 116, 2, { color: '#ff9a20', align: 'center' }); text(o, 'GUEST', 204, 2, { color: '#ff9a20', align: 'center' });
  text(o, '07', 116, 11, { color: '#ffd040', align: 'center' }); text(o, '04', 204, 11, { color: '#ffd040', align: 'center' });
  text(o, '12:00', 160, 3, { color: '#ff3020', align: 'center', scale: 2 });
  for (x = 96; x < 224; x += 4) P(o, '#ffe8a0', x, 20);
  ctx.over = O;
  vgrad(g, 0, 50, W, 130, '#101030', '#1a1a46', 5); fade(g, '#04040c', 0, 50, W, 130, 0.4);
  floorDots(g, 52, '#3a3a78', '#0c0c28', 260, 14);
  R(g, OL, 0, 47, W, 3); R(g, '#3a3a58', 0, 47, W, 1);
  ctx.cones = [[40, 0.3, 10], [120, 0.9, 12], [200, 1.7, 12], [280, 2.4, 10]];
};
VEN[6] = function (g, night, ctx) {
  vgrad(g, 0, 0, W, 50, '#04061a', '#141a46', 6);
  for (var x = -10; x < W; x += 24) { line(g, '#2a3262', x, 0, x + 30, 8, 1); line(g, '#2a3262', x + 30, 0, x, 8, 1); }
  // stands: coloured section blocks
  var rows = [47, 43, 39, 35, 31, 27, 23, 19, 15, 11, 7];
  rows.forEach(function (y, k) { for (var sx = 0; sx < W; sx += 40) { var c = ((sx / 40 | 0) + (k >> 2)) % 2 ? '#1a2458' : '#241a50'; R(g, c, sx, y - 3, 39, 4); R(g, '#3a4688', sx, y - 3, 39, 1); R(g, '#080c24', sx + 39, y - 3, 1, 4); } });
  // entrance ramp through the stands
  var ramp = [[144, 6], [176, 6], [190, 50], [130, 50]];
  poly(g, '#0a0614', [[141, 6], [179, 6], [194, 50], [126, 50]]);
  poly(g, '#a8182c', ramp); poly(g, '#c82a3e', [[152, 6], [168, 6], [172, 50], [148, 50]]);
  for (var y = 8; y < 50; y += 4) { var tt = (y - 6) / 44, lx = rd(lerp(144, 130, tt)), rx = rd(lerp(176, 190, tt)); P(g, '#ffe860', lx - 2, y); P(g, '#ffe860', rx + 2, y); R(g, '#f4e8e8', lx, y, 1, 1); R(g, '#f4e8e8', rx, y, 1, 1); }
  // stage + video wall
  R(g, OL, 118, 0, 84, 13); R(g, '#3a4070', 119, 0, 82, 11); R(g, '#080a20', 124, 1, 72, 8); for (x = 125; x < 195; x += 7) R(g, ['#ff3a5a', '#ffd030', '#30d0ff', '#a050ff'][(x / 7 | 0) % 4], x, 2, 5, 6);
  R(g, '#8890b8', 119, 10, 82, 1);
  ctx.bulbs = [];
  var O = mk(W, H), o = O.g;
  // light towers + glare
  [[6, 1], [308, -1]].forEach(function (tw) {
    var bx = tw[0]; R(o, OL, bx + 2, 0, 5, 50); R(o, '#6a7098', bx + 3, 0, 3, 50); for (var yy = 4; yy < 48; yy += 6) { line(o, '#4a5078', bx + 3, yy, bx + 5, yy + 5, 1); }
    R(o, OL, bx - 8, 2, 24, 18); R(o, '#2a2e48', bx - 7, 3, 22, 16);
    for (var ly = 0; ly < 3; ly++) for (var lx = 0; lx < 5; lx++) { R(o, '#ffffff', bx - 5 + lx * 4, 5 + ly * 5, 3, 3); P(o, '#fff8c0', bx - 5 + lx * 4, 5 + ly * 5); }
    glow(o, '#a8c8ff', bx + 4, 12, 28, 2); glow(o, '#c8e0ff', bx + 4, 12, 18, 3); glow(o, '#ffffff', bx + 4, 12, 10, 5);
    ctx.bulbs.push([bx + 4, 12, '#ffffff']);
  });
  ctx.over = O; ctx.ramp = ramp;
  vgrad(g, 0, 50, W, 130, '#0e1650', '#16226c', 5); fade(g, '#02030c', 0, 50, W, 130, 0.4);
  floorDots(g, 52, '#4a5ac0', '#0a1040', 300, 15);
  // aisle path to the ring (carpet)
  poly(g, '#7a1424', [[126, 50], [194, 50], [208, 64], [112, 64]]); R(g, '#f4e8e8', 112, 64, 96, 1);
  R(g, OL, 0, 48, W, 2); R(g, '#3a4278', 0, 48, W, 1);
};

/* ------------------------------------------------------------------ the crowd */
var SKINS = ['#f2c8a0', '#e4aa7a', '#cc8c5c', '#a86c44', '#7e4c2c', '#f6d4b4', '#dc9c74', '#5e3820'];
var HAIRS = ['#1a1008', '#3a2410', '#6a4020', '#a87838', '#dcb464', '#c8c8c8', '#7e2a14', '#2a2a38'];
var SHIRTS = ['#d83030', '#2860d0', '#f0c020', '#30a850', '#e8e8e8', '#e06820', '#8838b8', '#18a8b8', '#c83878', '#4a5470', '#f4f4a0', '#202838'];
var HATC = ['#d83030', '#2860d0', '#30a850', '#f0c020', '#202838', '#e06820', '#e8e8e8'];
var SLOGANS = ['BOOO', '#1', 'KILL HIM', 'HI MOM', 'CHEAT!', 'DEAD MEAT', 'GO GO GO', 'BORING', 'BLOOD!', 'FAKE?', 'MARRY ME', 'TAP OUT', 'WE WANT MORE', 'TOO SWEET', 'NO MERCY', 'BRING IT', 'RING THE BELL'];
var SIGNC = ['#a01818', '#1a3a98', '#1a1020', '#186a28', '#7a1a78'];
var FD = [{ hw: 6, hh: 6, sw: 12, th: 8, aw: 2, ar: 9 }, { hw: 4, hh: 4, sw: 8, th: 5, aw: 1, ar: 6 }, { hw: 3, hh: 3, sw: 6, th: 3, aw: 1, ar: 4 }, { hw: 2, hh: 2, sw: 4, th: 2, aw: 1, ar: 3 }];
var ARMP = [0.06, 0.32, 0.78];
function pick(rr, a) { return a[(rr() * a.length) | 0]; }

var fanCache = {};
function makeFans(tier) {
  if (fanCache[tier]) return fanCache[tier];
  var rr = rng(100 + tier * 7), fans = [], dark = tier === 5 ? 0.4 : tier === 6 ? 0.58 : tier === 4 ? 0.85 : 1, ctx = VENCTX[tier];
  var noSign = false;
  function add(x, y, s, chair, special) {
    if (tier === 6 && ctx && ctx.ramp && y < 50 && y > 5) { var tt = (y - 6) / 44, lx = lerp(141, 126, tt) - 3, rx = lerp(179, 194, tt) + 3; if (x > lx && x < rx) return; }
    var k = rr(), kind = 'adult', hair = 'short', hat = null;
    if (special) kind = special; else if (k < 0.07) kind = 'kid'; else if (k < 0.13) kind = 'old'; else if (k < 0.2) kind = 'lady'; else if (k < 0.27) kind = 'trucker'; else if (k < 0.33) kind = (tier === 1 ? 'cowboy' : 'cap'); else if (k < 0.4) kind = 'long'; else if (k < 0.45) kind = 'afro'; else if (k < 0.5) kind = 'bald'; else if (tier === 1 && k < 0.6) kind = 'cowboy'; else if (k > 0.94) kind = 'beanie';
    var f = { x: rd(x), y: y, s: s, chair: chair, kind: kind, sk: pick(rr, SKINS), hc: pick(rr, HAIRS), sc: pick(rr, SHIRTS), sc2: pick(rr, SHIRTS), hatc: pick(rr, HATC), ph: (rr() * 4) | 0, armT: rr(), stripe: rr() < 0.15, sign: null };
    if (kind === 'lady') f.hc = pick(rr, ['#1a1008', '#7e2a14', '#dcb464', '#c8c8c8', '#d85a9a', '#6a3aa8']);
    if (kind === 'old') f.hc = '#d8d8d8';
    if (dark < 1) { f.sc = sh(f.sc, dark); f.sc2 = sh(f.sc2, dark); f.sk = sh(f.sk, 0.5 + 0.5 * dark); f.hc = sh(f.hc, 0.7); f.hatc = sh(f.hatc, dark); }
    if (!noSign && s <= 1 && tier <= 4 && y >= 36 && rr() < (s === 0 ? 0.07 : 0.04)) { f.sign = pick(rr, SLOGANS); f.signc = pick(rr, SIGNC); }
    fans.push(f);
  }
  function row(y, x0, x1, step, s, chair, jit) { var n = 0; for (var x = x0; x <= x1; x += step) { add(x + (rr() - 0.5) * (jit === undefined ? step * 0.3 : jit), y + (rr() < 0.3 ? 1 : 0), s, chair, (n === 3 && s === 0 && y > 40 && tier < 3) ? 'trucker' : (n === 6 && s === 0 && tier < 3) ? 'lady' : null); n++; } }
  var side = function (xs, ys, s, chair) { noSign = true; xs.forEach(function (x) { ys.forEach(function (y) { add(x, y, s, chair); }); }); noSign = false; };
  if (tier === 0) { row(47, 14, 306, 23, 0, 'lawn'); row(38, 24, 300, 24, 0, null); row(27, 40, 290, 52, 1, null); side([14, 306], [90, 116, 142], 0, 'lawn'); }
  else if (tier === 1) { row(47, 10, 310, 21, 0, null); row(38, 20, 304, 21, 0, null); side([14, 306], [92, 120, 148], 0, null); }
  else if (tier === 2) { row(47, 8, 312, 17, 0, 'fold'); row(38, 12, 308, 11, 1, null); row(30, 16, 304, 10, 1, null); side([14, 306], [92, 120, 148], 0, 'fold'); }
  else if (tier === 3) { [47, 39, 31].forEach(function (y, k) { row(y, 4 + k * 3, 316, 9, 1, null, 3); }); [23].forEach(function (y, k) { row(y, 3 + k * 2, 317, 6, 2, null, 2); }); }
  else if (tier === 4) { [47, 40].forEach(function (y, k) { row(y, 4 + k * 3, 316, 8, 1, null, 3); }); [33, 26, 19, 12, 5].forEach(function (y, k) { row(y, 3 + k * 2, 317, 6, 2, null, 2); }); }
  else if (tier === 5) { [47, 43, 39, 35, 31, 27, 23, 19, 15, 11, 7, 3].forEach(function (y, k) { row(y, 2 + (k % 3), 318, 5, 2, null, 2); }); }
  else { [47, 43, 39, 35, 31, 27, 23, 19, 15, 11, 7].forEach(function (y, k) { row(y, 1 + (k % 4), 319, 4, 3, null, 1.5); }); side([6, 12, 18, 24, 296, 302, 308, 314], [70, 78, 86, 94, 102, 110, 118, 126, 134, 142, 150, 158], 3, null); }
  fans.sort(function (a, b) { return a.y - b.y || a.x - b.x; });
  fanCache[tier] = fans; return fans;
}
var VENCTX = {};

function drawFan(g, f, p, lvl) {
  var d = FD[f.s], kid = f.kind === 'kid' && f.s < 2, hw = d.hw - (kid ? 1 : 0), hh = d.hh - (kid ? 1 : 0), sw = d.sw - (kid ? 2 : 0), th = d.th - (kid ? 2 : 0), aw = d.aw, s = f.s;
  var arms = lvl > 0 && f.armT < ARMP[lvl], both = lvl === 2 && f.armT < 0.4;
  var dx = (s < 2 || (p & 1)) ? (p === 1 ? 1 : p === 3 ? -1 : 0) : 0, bob = arms && (p & 1) ? -1 : 0;
  var cx = f.x + dx, by = f.y + bob + (kid ? 2 : 0), bx = cx - (sw >> 1), hx = cx - (hw >> 1), hy = by - th - hh;
  var sk = f.sk, dkSk = sh(sk, 0.82), sc = f.sc;
  if (f.chair && s === 0) {
    var chc = f.chair === 'lawn' ? [f.sc2, '#f4f4f4'] : ['#3a3a48', '#5a5a68'];
    if (f.chair === 'lawn') { R(g, OL, cx - 9, by - 14, 18, 14); for (var i = 0; i < 16; i += 2) { R(g, chc[(i >> 1) & 1], cx - 8 + i, by - 13, 2, 12); } R(g, '#b8c0d0', cx - 9, by - 14, 18, 1); R(g, '#b8c0d0', cx - 9, by - 14, 1, 14); R(g, '#6a7288', cx + 8, by - 14, 1, 14); }
    else { R(g, OL, cx - 8, by - 12, 16, 12); R(g, '#8a90a0', cx - 7, by - 11, 14, 2); R(g, '#8a90a0', cx - 7, by - 7, 14, 2); R(g, '#4a5060', cx - 7, by - 9, 14, 2); }
  }
  if (s <= 1) { R(g, OL, bx - 1, by - th - 1, sw + 2, th + 1); R(g, OL, hx - 1, hy - 1, hw + 2, hh + 2); }
  // arms (behind the head)
  function arm(ax, len) {
    R(g, sk, ax, by - th - len, aw, len); if (s === 0) { R(g, sc, ax, by - th - 2, aw, 3); R(g, sk, ax - 1, by - th - len - 2, aw + 2, 3); R(g, dkSk, ax - 1, by - th - len, 1, 1); }
    else if (s === 1) { R(g, sk, ax - 1, by - th - len - 1, aw + 2, 2); } else P(g, sk, ax, by - th - len - 1);
  }
  // torso
  R(g, sc, bx, by - th, sw, th); R(g, lit(sc, 0.3), bx, by - th, sw, 1);
  if (s <= 1) { R(g, sh(sc, 0.8), bx + sw - 1, by - th + 1, 1, th - 1); if (f.stripe) for (var yy = by - th + 2; yy < by; yy += 2) R(g, f.sc2, bx, yy, sw, 1); if (s === 0) { R(g, sk, cx - 1, by - th, 2, 2); } }
  if (arms) { var ax1 = bx + (s === 0 ? 0 : 0), ax2 = bx + sw - aw; var l1 = d.ar + (p & 1), l2 = d.ar + (((p + 1) & 1)); if (both) { arm(ax1, l1); arm(ax2, l2); } else if (p < 2) arm(ax1, l1); else arm(ax2, l2); }
  // head
  R(g, sk, hx, hy, hw, hh); if (s <= 1) { R(g, dkSk, hx + hw - 1, hy + 1, 1, hh - 1); R(g, lit(sk, 0.25), hx, hy + 1, 1, 1); }
  if (s === 0) { P(g, OL, hx + 1, hy + hh - 3); P(g, OL, hx + hw - 2, hy + hh - 3); if (lvl > 0) R(g, '#5a1418', hx + 2, hy + hh - 1, 2, 1); }
  var hc = f.hc, k = f.kind;
  if (k === 'bald' || k === 'old') { if (s === 0) { P(g, lit(sk, 0.6), hx + 2, hy); } if (k === 'old') { R(g, hc, hx, hy + 1, 1, s ? 1 : 3); R(g, hc, hx + hw - 1, hy + 1, 1, s ? 1 : 3); if (s === 0) R(g, OL, hx + 1, hy + 2, hw - 2, 1); } }
  else if (k === 'lady') { R(g, hc, hx, hy, hw, 1); var bh = [7, 4, 3, 2][s]; R(g, hc, hx - (s ? 0 : 1), hy - bh, hw + (s ? 0 : 2), bh); if (s === 0) { R(g, lit(hc, 0.4), hx, hy - 6, 3, 1); R(g, lit(hc, 0.3), hx + 1, hy - 3, 1, 2); R(g, sh(hc, 0.7), hx - 1, hy - 1, hw + 2, 1); R(g, hc, hx - 1, hy, 1, 3); R(g, hc, hx + hw, hy, 1, 3); } if (s <= 1) { R(g, OL, hx - (s ? 0 : 1) - 1, hy - bh - 1, hw + (s ? 0 : 2) + 2, 1); } }
  else if (k === 'afro') { R(g, hc, hx - 1, hy - 1, hw + 2, s === 0 ? 4 : 2); if (s === 0) { R(g, hc, hx - 2, hy, 1, 3); R(g, hc, hx + hw + 1, hy, 1, 3); R(g, hc, hx, hy - 2, hw, 1); P(g, lit(hc, 0.3), hx + 1, hy - 1); } }
  else if (k === 'long') { R(g, hc, hx, hy, hw, s ? 1 : 2); R(g, hc, hx - 1, hy + 1, 1, hh); R(g, hc, hx + hw, hy + 1, 1, hh); if (s === 0) R(g, hc, hx - 1, hy, hw + 2, 1); }
  else if (k === 'trucker' || k === 'cap') {
    var cc = f.hatc; R(g, cc, hx, hy, hw, s ? 1 : 2); if (s === 0) { if (k === 'trucker') { R(g, '#f4f4e8', hx + hw - 3, hy, 3, 2); R(g, '#c8c8b8', hx, hy, hw - 3, 2); P(g, OL, hx + hw - 2, hy); } R(g, sh(cc, 0.65), hx + hw, hy + 1, 3, 1); R(g, sh(cc, 0.8), hx - 1, hy + 1, 1, 1); } else R(g, sh(cc, 0.65), hx + hw, hy, 1, 1);
  }
  else if (k === 'cowboy') { var cw = f.hatc === '#e8e8e8' ? '#c8a060' : '#8a5a2a'; R(g, cw, hx + (s ? 0 : 1), hy - (s ? 1 : 3), hw - (s ? 0 : 2), s ? 2 : 3); R(g, sh(cw, 0.7), hx - (s ? 1 : 3), hy + (s ? 0 : 0), hw + (s ? 2 : 6), 1); R(g, lit(cw, 0.3), hx + (s ? 0 : 1), hy - (s ? 1 : 3), hw - (s ? 0 : 2), 1); }
  else if (k === 'beanie') { R(g, f.hatc, hx, hy - (s < 2 ? 1 : 0), hw, s < 2 ? 3 : 1); if (s === 0) P(g, lit(f.hatc, 0.6), cx, hy - 2); }
  else { R(g, hc, hx, hy, hw, s === 0 ? 2 : 1); if (s === 0) { R(g, hc, hx, hy + 2, 1, 2); R(g, hc, hx + hw - 1, hy + 2, 1, 2); } }
  if (f.sign && s <= 1) {
    var tw = textWidth(f.sign), bw = tw + 4, bhh = 9, up = (lvl ? 2 : 0) + ((lvl && (p & 1)) ? 1 : 0), by0 = hy - bhh - 5 - (s ? 1 : 0) - up, bx0 = cx - (bw >> 1) + (s === 0 ? 2 : 3);
    R(g, '#7a5a30', hx + hw, by0 + bhh, 1, by - th - (by0 + bhh)); R(g, OL, bx0 - 1, by0 - 1, bw + 2, bhh + 2); R(g, '#f6efc8', bx0, by0, bw, bhh); R(g, '#ddd4a0', bx0, by0 + bhh - 1, bw, 1);
    text(g, f.sign, bx0 + 2, by0 + 1, { color: f.signc });
  }
}
var crowdCache = {};
function darken(cv, f, bl) { imgMap(cv, function (x, y, r, g, b) { return [r * f, g * f, b * (f + bl)]; }); }
function getCrowd(tier, night, lvl, frame) {
  var key = tier + (night ? 'n' : 'd') + lvl + '_' + frame, c = crowdCache[key]; if (c) return c;
  var m = mk(W, H), fans = makeFans(tier);
  for (var i = 0; i < fans.length; i++) drawFan(m.g, fans[i], (fans[i].ph + frame) & 3, lvl);
  if (night && tier > 0) darken(m.c, 0.6, 0.18);
  crowdCache[key] = m.c; return m.c;
}
var venCache = {};
function getVenue(tier, night) {
  var key = tier + (night ? 'n' : 'd'), v = venCache[key]; if (v) return v;
  var m = mk(W, H + 8), ctx = {}; VENCTX[tier] = ctx; VEN[tier](m.g, night, ctx); m.g.drawImage(m.c, 0, H - 8, W, 8, 0, H, W, 8);
  if (night && tier > 0) { darken(m.c, 0.58, 0.2); if (ctx.over) darken(ctx.over.c, 0.7, 0.15); }
  v = { back: m.c, over: ctx.over ? ctx.over.c : null, ctx: ctx };
  // barricade in front of the crowd for the big venues
  if (tier >= 3) { var og = v.over ? v.over.getContext('2d') : null; if (!v.over) { var oo = mk(W, H); v.over = oo.c; og = oo.g; } R(og, OL, 0, 46, W, 4); R(og, '#7a82a8', 0, 47, W, 1); R(og, '#3a4068', 0, 48, W, 1); }
  venCache[key] = v; return v;
}
var headCache = {};
function heads(tier) { if (headCache[tier]) return headCache[tier]; var a = []; makeFans(tier).forEach(function (f) { var d = FD[f.s]; a.push([f.x, f.y - d.th - (d.hh >> 1), f.s]); }); headCache[tier] = a; return a; }
function flashes(g, tier, t, ex) {
  var hs = heads(tier); if (tier >= 5 && hs.length) for (var li = 0; li < 24; li++) { var lh = hs[(li * 97 + 13) % hs.length], fl = hsh(Math.floor(t * 8), li, 5); if (fl > 0.15) { P(g, '#ffd060', lh[0], lh[1] - 3); if (fl > 0.55) P(g, '#ff8a30', lh[0], lh[1] - 4); } }
  var n = Math.floor(1 + ex * (tier >= 3 ? 11 : 4)); if (!hs.length) return;
  for (var i = 0; i < n; i++) {
    var ph = t * 7 + i * 1.73, slot = Math.floor(ph), fr = ph - slot; if (fr > 0.55) continue;
    var hd = hs[Math.floor(hsh(slot, i, 77) * hs.length)], x = hd[0], y = hd[1], big = fr < 0.25;
    if (hd[2] === 0) { R(g, '#ffffff', x - 1, y - 1, 3, 3); if (big) { R(g, '#fffbb0', x - 4, y, 9, 1); R(g, '#fffbb0', x, y - 4, 1, 9); } else { R(g, '#fffbb0', x - 2, y, 5, 1); R(g, '#fffbb0', x, y - 2, 1, 5); } }
    else { P(g, '#ffffff', x, y); R(g, '#fffbb0', x - (big ? 2 : 1), y, big ? 5 : 3, 1); R(g, '#fffbb0', x, y - (big ? 2 : 1), 1, big ? 5 : 3); }
  }
}
var coneCache = {};
function dynVenue(g, tier, v, t, ex) {
  var cx = v.ctx;
  if (cx.bulbs) cx.bulbs.forEach(function (b, i) { var on = ((Math.floor(t * 2 + i * 0.7)) & 1) === 0; if (tier === 0 || tier === 2 || tier === 4) { if (on) { P(g, lit(b[2], 0.7), b[0], b[1]); P(g, b[2], b[0] - 1, b[1]); } } else { var fl = hsh(Math.floor(t * 9), i, 3) < 0.35; if (fl) { P(g, '#fff6c0', b[0], b[1] - 1); P(g, '#fff6c0', b[0], b[1] + 1); } } });
  if (cx.cones) cx.cones.forEach(function (c, i) {
    var ang = Math.sin(t * 0.7 + c[1] * 2.3) * 22, x0 = c[0] + Math.sin(t * 0.4 + i) * 8, q = Math.round(ang / 4) * 4, lv = ex > 0.6 ? 1 : 0, key = c[2] + '_' + q + '_' + lv, cc = coneCache[key];
    if (!cc) { var m = mk(120, 48), mg = m.g; for (var y = 0; y < 47; y++) { var tt = y / 47, hw = 1 + tt * c[2], cxx = rd(lerp(60, 60 + q, tt)); fade(mg, '#9fb4ff', cxx - hw, y, hw * 2, 1, 0.18 + lv * 0.07); fade(mg, '#e0e8ff', cxx - (hw >> 1), y, hw, 1, 0.16); } fade(mg, '#e8f0ff', 60 + q - 4, 44, 9, 3, 0.4); cc = coneCache[key] = m.c; }
    g.drawImage(cc, rd(x0) - 60, 0);
  });
}

/* ------------------------------------------------------------------ PIX.stage */
var SHF = FAR_Y - 50;   // venues and crowds are authored for a far mat edge at y=50
PIX.stage = function (g, o) {
  o = o || {};
  var tier = clamp(o.tier | 0, 0, 6), t = o.t || 0, ex = clamp(o.excite === undefined ? 0.3 : o.excite, 0, 1);
  var night = o.night === undefined ? tier === 0 : !!o.night, logo = o.logo || {};
  var v = getVenue(tier, night);
  g.drawImage(v.back, 0, SHF);
  var lvl = ex < 0.34 ? 0 : ex < 0.72 ? 1 : 2, fr = Math.floor(t * (2.5 + ex * 5.5)) & 3;
  g.drawImage(getCrowd(tier, night, lvl, fr), 0, SHF);
  if (v.over) g.drawImage(v.over, 0, SHF);
  g.save(); g.translate(0, SHF); dynVenue(g, tier, v, t, ex); flashes(g, tier, t, ex); g.restore();
  var rc = buildRing({ ringColor: o.ringColor, lt: logo.text, lc: logo.color, lc2: logo.color2, apron: o.apron, cage: !!o.cage, padL: o.padL, padR: o.padR });
  g.drawImage(rc.mat, 0, 0);
  var bl = o.blood;
  if (bl) for (var i = 0; i < bl.length; i++) { var s = toScreen(bl[i].u, bl[i].v), bc = bloodCanvas(bl[i].u, bl[i].v, bl[i].n || 3); g.drawImage(bc.c, s.x - bc.ox, s.y - bc.oy); }
  g.drawImage(rc.back, 0, 0);
  return { toScreen: toScreen, front: function (g2) { g2.drawImage(rc.front, 0, 0); }, floorY: NEAR_Y };
};
PIX.stage.size = { w: W, h: H };

/* ------------------------------------------------------------------ HUD / panels / fx */
var PS = {
  normal: { frame: '#3a5ccc', hi: '#9ab8ff', lo: '#0a1450', gold: '#f8d838', fill: '#17287a', fill2: '#0f1c5c' },
  dark: { frame: '#383850', hi: '#8888b0', lo: '#08080e', gold: '#8888b0', fill: '#0e0e1c', fill2: '#06060e' },
  paper: { frame: '#8a5a2c', hi: '#e0b070', lo: '#3a2008', gold: '#c82828', fill: '#efe2b4', fill2: '#d8c890' },
  red: { frame: '#c02030', hi: '#ff8a8a', lo: '#4a0810', gold: '#ffe860', fill: '#5a1020', fill2: '#3a0812' },
  gold: { frame: '#d8a820', hi: '#fff0a0', lo: '#6a4808', gold: '#fff6c8', fill: '#201a3c', fill2: '#120e28' }
};
function cr(g, c, x, y, w, h) { R(g, c, x + 1, y, w - 2, h); R(g, c, x, y + 1, w, h - 2); }
PIX.panel = function (g, x, y, w, h, style) {
  var S = PS.normal; if (typeof style === 'string') S = PS[style] || PS.normal; else if (style) { S = {}; var b = PS[style.name] || PS.normal, k; for (k in b) S[k] = b[k]; for (k in style) S[k] = style[k]; }
  w = Math.max(w, 14); h = Math.max(h, 14);
  cr(g, OL, x, y, w, h); cr(g, S.lo, x + 1, y + 1, w - 2, h - 2);
  R(g, S.hi, x + 2, y + 1, w - 4, 1); R(g, S.hi, x + 1, y + 2, 1, h - 4);
  cr(g, S.frame, x + 2, y + 2, w - 4, h - 4);
  R(g, lit(S.frame, 0.3), x + 3, y + 2, w - 6, 1);
  cr(g, S.gold, x + 3, y + 3, w - 6, h - 6);
  R(g, S.fill, x + 4, y + 4, w - 8, h - 8); dg(g, S.fill2, x + 4, y + 4, w - 8, h - 8, 5);
  R(g, sh(S.fill, 0.6), x + 4, y + 4, w - 8, 1);
  P(g, S.hi, x + 2, y + 2); P(g, S.hi, x + w - 3, y + 2); P(g, S.lo, x + 2, y + h - 3); P(g, S.lo, x + w - 3, y + h - 3);
  return { x: x + 6, y: y + 6, w: w - 12, h: h - 12 };
};

function nowSec() { return (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000; }
function frac01(v) { v = +v || 0; return v > 1 ? clamp(v / 100, 0, 1) : clamp(v, 0, 1); }
function hudPortrait(g, d, x, y, hp) {
  R(g, '#3a2a5a', x, y, 24, 24); dg(g, '#5a4a8a', x, y, 24, 24, 5);
  var mood = d.bleed >= 2 ? 'bloody' : hp < 0.3 ? 'hurt' : 'neutral';
  if (typeof PIX.portrait === 'function' && d.look) { try { var c = PIX.portrait(d.look, mood, 24); if (c) { g.drawImage(c, x, y); return; } } catch (e) { /* fall through to silhouette */ } }
  disc(g, '#1a1228', x + 12, y + 10, 6, 7); disc(g, '#1a1228', x + 12, y + 30, 11, 10);
}
function lifeBar(g, x, y, hp, dir, blink) {
  var N = 18, col = hp > 0.5 ? ['#3ee05a', '#b0ffb8', '#168a30'] : hp > 0.25 ? ['#f8d830', '#fff6a8', '#a88408'] : ['#f43c3c', '#ffb0a0', '#8c1414'];
  if (blink && hp < 0.2 && (Math.floor(nowSec() * 5) & 1)) col = ['#ffffff', '#ffffff', '#c0c0c0'];
  var full = hp * N;
  for (var i = 0; i < N; i++) {
    var sx = dir > 0 ? x + i * 5 : x - i * 5 - 4, fill = clamp(full - i, 0, 1);
    R(g, '#0a0c28', sx - 1, y - 1, 6, 9); R(g, '#1a2058', sx, y, 4, 7); R(g, '#10163c', sx, y + 5, 4, 2);
    if (fill > 0) { var fw = Math.max(1, Math.ceil(fill * 4)), fx = dir > 0 ? sx : sx + 4 - fw; R(g, col[0], fx, y, fw, 7); R(g, col[1], fx, y, fw, 2); R(g, col[2], fx, y + 5, fw, 2); }
  }
}
function drop(g, x, y, c) { R(g, c, x + 1, y, 1, 1); R(g, c, x, y + 1, 3, 2); R(g, c, x + 1, y + 3, 1, 1); P(g, '#ff9aa4', x + 1, y + 1); }
function plate(g, x, d, side) {
  var PW = 124, PH = 30, dir = side === 'a' ? 1 : -1, hp = frac01(d && d.hp === undefined ? 1 : d && d.hp), y = 2, team = side === 'a' ? '#e83a2a' : '#2f6af0';
  d = d || {};
  function X(px) { return dir > 0 ? x + px : x + PW - px; }
  function RX(c, px, py, w, h) { R(g, c, dir > 0 ? x + px : x + PW - px - w, y + py, w, h); }
  var poly1 = [[X(0), y], [X(PW), y], [X(PW - 7), y + PH], [X(0), y + PH]];
  poly(g, OL, poly1); poly(g, '#10184a', [[X(1), y + 1], [X(PW - 1), y + 1], [X(PW - 7 - 1), y + PH - 1], [X(1), y + PH - 1]]);
  dg(g, '#1c2a78', x + 1, y + 1, PW - 2, PH - 2, 3);
  RX(team, 1, 1, PW - 3, 2); RX(lit(team, 0.5), 1, 1, PW - 3, 1);
  RX('#f8d838', 1, PH - 2, PW - 10, 1);
  // portrait
  RX(OL, 2, 3, 28, 26); RX('#f8d838', 3, 4, 26, 24); RX(OL, 4, 5, 24, 22);
  var pxs = dir > 0 ? x + 4 : x + PW - 4 - 24;
  hudPortrait(g, d, pxs, y + 5 - 0, hp);
  if (d.bleed >= 1) for (var k = 0; k < Math.min(3, d.bleed | 0); k++) drop(g, dir > 0 ? x + 32 + k * 5 : x + PW - 32 - 3 - k * 5, y + 22, '#e02a3a');
  var nm = String(d.name || '???').toUpperCase(); while (textWidth(nm, 1, true) > 84 && nm.length > 3) nm = nm.slice(0, -2) + '.';
  text(g, nm, dir > 0 ? x + 33 : x + PW - 33, y + 5, { color: '#ffffff', shadow: OL, bold: true, align: dir > 0 ? 'left' : 'right' });
  lifeBar(g, dir > 0 ? x + 33 : x + PW - 33 - 4, y + 15, hp, dir, true);
}
PIX.hud = function (g, d) {
  d = d || {};
  plate(g, 2, d.a, 'a'); plate(g, W - 2 - 124, d.b, 'b');
  // centre: label + timer + crowd heat
  var lab = String(d.label || '').toUpperCase();
  if (lab) { var lw = Math.max(48, textWidth(lab, 1, true) + 10), lx = 160 - (lw >> 1); poly(g, OL, [[lx - 2, 2], [lx + lw + 2, 2], [lx + lw - 2, 14], [lx + 2, 14]]); poly(g, '#c81a30', [[lx - 1, 3], [lx + lw + 1, 3], [lx + lw - 2, 13], [lx + 2, 13]]); R(g, '#ff8a8a', lx + 1, 3, lw - 2, 1); text(g, lab, 160, 5, { color: '#fff6d0', shadow: '#5a0a18', bold: true, align: 'center' }); }
  if (d.timer !== undefined && d.timer !== null) text(g, String(d.timer), 160, 16, { color: '#fff4a8', color2: '#ffb028', shadow: OL, outline: true, bold: true, scale: 2, align: 'center' });
  var heat = clamp(d.crowd === undefined ? 0.3 : d.crowd, 0, 1), HC = ['#3a74f4', '#2eaaf0', '#2ed8d0', '#5ee060', '#b8e440', '#f8e030', '#f8b030', '#f87820', '#f04020', '#ff2038'];
  R(g, OL, 122, 33, 76, 9); R(g, '#10184a', 123, 34, 74, 7);
  for (var i = 0; i < 10; i++) { var on = heat * 10 > i + 0.2; R(g, on ? HC[i] : '#1c2458', 135 + i * 6, 35, 5, 5); if (on) R(g, lit(HC[i], 0.5), 135 + i * 6, 35, 5, 1); }
  PIX.icon(g, 'fire', 124, 32);
};

PIX.panel.styles = Object.keys(PS);

var starCache = {};
function starCanvas(r, f) {
  var key = r + '_' + f, h = starCache[key]; if (h) return h;
  var sz = r * 2 + 7, c = r + 3, m = mk(sz, sz), g = m.g, pts = function (k) { var a = []; for (var i = 0; i < 16; i++) { var ang = i * Math.PI / 8 + f * 0.1, rad = (i & 1) ? r * 0.5 * k : r * (i % 4 === 0 ? 1 : 0.8) * k; a.push([c + Math.cos(ang) * (rad + (k === 1 ? 1.3 : 0)), c + Math.sin(ang) * (rad + (k === 1 ? 1.3 : 0))]); } return a; };
  poly(g, OL, pts(1)); poly(g, '#e8341c', pts(0.97)); poly(g, '#ff8a18', pts(0.8)); poly(g, '#ffe028', pts(0.6)); poly(g, '#ffffff', pts(0.32));
  if (f >= 4) { var id = g.getImageData(0, 0, sz, sz), d = id.data; for (var y = 0; y < sz; y++) for (var x = 0; x < sz; x++) if (BAYER[(y & 3) * 4 + (x & 3)] < (f - 3) * 6) d[(y * sz + x) * 4 + 3] = 0; g.putImageData(id, 0, 0); }
  h = { c: m.c, o: c }; starCache[key] = h; return h;
}
PIX.impact = function (g, x, y, t, size) {
  size = size || 16; t = clamp(t || 0, 0, 0.4); x = rd(x); y = rd(y);
  var f = Math.min(5, Math.floor(t / 0.4 * 6)), r = Math.max(3, rd(size * [0.5, 0.85, 1, 0.9, 0.7, 0.45][f])), s = starCanvas(r, f);
  g.drawImage(s.c, x - s.o, y - s.o);
  var u = t / 0.4, cols = ['#fff6a0', '#ffd028', '#ff8a18', '#ffffff'];
  for (var i = 0; i < 10; i++) {
    var a = i * 0.628 + 0.3 + hsh(i, 1, 1) * 0.5, sp = size * (0.6 + hsh(i, 2, 2) * 0.9), dd = size * 0.45 + u * sp * 1.5;
    var sx = x + rd(Math.cos(a) * dd), sy = y + rd(Math.sin(a) * dd * 0.85 + u * u * size * 0.8), z = u < 0.55 ? 2 : 1;
    R(g, OL, sx - 1, sy - 1, z + 2, z + 2); R(g, cols[i & 3], sx, sy, z, z);
  }
};
var dustCache = {};
function dustFrame(fi) {
  if (dustCache[fi]) return dustCache[fi];
  var m = mk(72, 32), g = m.g, p = fi / 7, cx = 36, cy = 22;
  var lvl = Math.max(4, Math.round(16 * Math.pow(1 - p, 0.9)));
  for (var j = 0; j < 8; j++) {
    var dir = j < 4 ? -1 : 1, jj = j % 4, ox = dir * (3 + p * (10 + jj * 4.5)), oy = -p * (3 + jj) - jj, rx = 4 + p * 6 + (jj === 1 ? 2 : 0), ry = 2 + p * 3;
    disc(g, bay('#b8a47c', lvl), rd(cx + ox + 1), rd(cy + oy + 2), rd(rx), rd(ry));
    disc(g, bay('#e8dcc0', lvl), rd(cx + ox), rd(cy + oy), rd(rx), rd(ry));
    disc(g, bay('#fffaf0', Math.round(lvl * 0.6)), rd(cx + ox - 1), rd(cy + oy - 1), Math.max(1, rd(rx * 0.55)), Math.max(1, rd(ry * 0.5)));
  }
  dustCache[fi] = m.c; return m.c;
}
PIX.dust = function (g, x, y, t) { t = t || 0; if (t < 0 || t >= 0.6) return; g.drawImage(dustFrame(Math.min(7, Math.floor(t / 0.6 * 8))), rd(x) - 36, rd(y) - 22); };

/* ------------------------------------------------------------------ offices + back room */
function frameBox(g, x, y, w, h, fc, inner) { R(g, OL, x, y, w, h); R(g, fc, x + 1, y + 1, w - 2, h - 2); R(g, lit(fc, 0.35), x + 1, y + 1, w - 2, 1); R(g, lit(fc, 0.2), x + 1, y + 1, 1, h - 2); R(g, sh(fc, 0.6), x + 1, y + h - 2, w - 2, 1); R(g, OL, x + 3, y + 3, w - 6, h - 6); R(g, inner, x + 4, y + 4, w - 8, h - 8); }
function skyline(g, x, y, w, h, seed, top, bot, lights, bright) {
  vgrad(g, x, y, w, h, top, bot, 7);
  var rr = rng(seed), layers = [[0.55, 0.45, 12], [0.8, 0.7, 9]];
  for (var L = 0; L < 2; L++) {
    var bx = x - 4, cb = mix(bot, '#10142e', L ? 0.75 : 0.45);
    while (bx < x + w) {
      var bw = 9 + ((rr() * 12) | 0), bh = ((0.18 + rr() * 0.5) * h * (L ? 1.0 : 0.75)) | 0;
      var x0 = Math.max(bx, x), x1 = Math.min(bx + bw, x + w);
      if (x1 > x0) {
        R(g, cb, x0, y + h - bh, x1 - x0, bh); R(g, lit(cb, 0.12), x0, y + h - bh, x1 - x0, 1);
        if (lights) for (var wy = y + h - bh + 3; wy < y + h - 2; wy += 4) for (var wx = bx + 2; wx < bx + bw - 2; wx += 3) if (wx >= x0 && wx < x1 && rr() < (L ? 0.38 : 0.25)) P(g, bright, wx, wy);
        if (rr() < 0.25) R(g, cb, bx + (bw >> 1), y + h - bh - 4, 1, 4);
      }
      bx += bw + ((rr() * 2) | 0);
    }
  }
}
function rotary(g, x, y) {
  R(g, OL, x, y + 4, 28, 10); R(g, '#1c1c28', x + 1, y + 5, 26, 8); R(g, '#3a3a50', x + 1, y + 5, 26, 1);
  R(g, OL, x + 6, y + 6, 16, 8); disc(g, OL, x + 14, y + 9, 6, 4); disc(g, '#d8d8e4', x + 14, y + 9, 5, 3);
  for (var i = 0; i < 9; i++) { var a = i * 0.62 + 0.4; P(g, '#2a2a38', x + 14 + rd(Math.cos(a) * 3.4), y + 9 + rd(Math.sin(a) * 2.1)); } disc(g, '#8a8aa0', x + 14, y + 9, 1, 1);
  R(g, OL, x + 1, y, 26, 5); R(g, '#101018', x + 2, y + 1, 24, 3); R(g, '#5a5a78', x + 2, y + 1, 24, 1); R(g, OL, x - 1, y + 1, 7, 6); R(g, '#1c1c28', x, y + 2, 5, 4); R(g, OL, x + 22, y + 1, 7, 6); R(g, '#1c1c28', x + 23, y + 2, 5, 4);
}
function can(g, x, y, c, tip) {
  if (tip) { R(g, OL, x, y + 5, 11, 7); R(g, c, x + 1, y + 6, 9, 5); R(g, '#e0e4f0', x + 1, y + 6, 9, 1); R(g, '#e0e4f0', x + 9, y + 6, 1, 5); R(g, '#f4f4f8', x + 4, y + 7, 3, 2); return; }
  R(g, OL, x, y, 8, 12); R(g, c, x + 1, y + 2, 6, 8); R(g, '#e0e4f0', x + 1, y + 1, 6, 1); R(g, '#e0e4f0', x + 1, y + 10, 6, 1); R(g, lit(c, 0.5), x + 1, y + 2, 1, 8); R(g, '#f4f4f8', x + 3, y + 4, 3, 3); P(g, '#a8aebe', x + 4, y);
}
function mug(g, x, y, c) { R(g, OL, x, y, 8, 8); R(g, c, x + 1, y + 1, 6, 6); R(g, lit(c, 0.4), x + 1, y + 1, 1, 6); ring(g, OL, x + 9, y + 4, 2, 2, 1); R(g, '#3a2010', x + 1, y + 1, 6, 1); }
function lampCone(g, cx, y0, y1, w0, w1, col, lvl) { for (var y = y0; y < y1; y++) { var t = (y - y0) / (y1 - y0), hw = rd(lerp(w0, w1, t)); fade(g, col, cx - hw, y, hw * 2, 1, 0.07 * lvl * (1 - t * 0.6)); } }
function hangLamp(g, cx, cord, c) { R(g, '#1a1a1a', cx, 0, 1, cord); poly(g, OL, [[cx - 12, cord + 11], [cx + 12, cord + 11], [cx + 4, cord - 1], [cx - 4, cord - 1]]); poly(g, c, [[cx - 11, cord + 10], [cx + 11, cord + 10], [cx + 3, cord], [cx - 3, cord]]); R(g, lit(c, 0.4), cx - 8, cord + 3, 3, 6); R(g, '#fff0b0', cx - 8, cord + 11, 16, 1); R(g, '#ffe480', cx - 6, cord + 12, 12, 1); }
function bookshelf(g, x, y, w, h, seed) {
  R(g, OL, x, y, w, h); R(g, '#4a2a14', x + 1, y + 1, w - 2, h - 2); var rr = rng(seed);
  for (var sy = y + 1; sy < y + h - 4; sy += 14) {
    R(g, '#1c0e06', x + 2, sy + 2, w - 4, 11); var bx = x + 2;
    while (bx < x + w - 4) { var bw = 2 + ((rr() * 3) | 0), bh = 7 + ((rr() * 4) | 0), c = ['#a82020', '#2a4a98', '#287a38', '#c8a028', '#6a2a78', '#d8d0b0', '#8a4a20'][(rr() * 7) | 0]; if (bx + bw > x + w - 3) break; R(g, c, bx, sy + 13 - bh, bw, bh); R(g, lit(c, 0.3), bx, sy + 13 - bh, 1, bh); R(g, '#e8d890', bx, sy + 13 - bh + 2, bw, 1); bx += bw; if (rr() < 0.1) bx += 3; }
    R(g, '#8a5a2c', x + 1, sy + 13, w - 2, 2); R(g, '#c08a4c', x + 1, sy + 13, w - 2, 1);
  }
}
function execDesk(g, x, y, w, c, glass) {
  R(g, OL, x, y, w, 7); R(g, lit(c, 0.25), x + 1, y + 1, w - 2, 4); R(g, lit(c, 0.55), x + 1, y + 1, w - 2, 1); R(g, c, x + 1, y + 5, w - 2, 1);
  if (glass) { dg(g, '#9ad8f0', x + 3, y + 1, w - 6, 4, 4); }
  R(g, OL, x + 2, y + 7, w - 4, 36); R(g, sh(c, 0.75), x + 3, y + 7, w - 6, 35);
  for (var px = x + 6; px < x + w - 18; px += 24) { R(g, OL, px, y + 12, 20, 24); R(g, sh(c, 0.9), px + 1, y + 13, 18, 22); R(g, lit(c, 0.25), px + 1, y + 13, 18, 1); R(g, sh(c, 0.55), px + 1, y + 34, 18, 1); R(g, '#e8c860', px + 8, y + 22, 4, 2); }
  R(g, OL, x + 2, y + 42, w - 4, 3); R(g, sh(c, 0.5), x + 3, y + 43, w - 6, 1);
}
function bankerLamp(g, x, y) { R(g, OL, x, y + 12, 12, 4); R(g, '#c8a028', x + 1, y + 12, 10, 3); R(g, '#c8a028', x + 5, y + 4, 2, 9); poly(g, OL, [[x - 2, y + 6], [x + 14, y + 6], [x + 12, y], [x, y]]); poly(g, '#1a8a40', [[x - 1, y + 5], [x + 13, y + 5], [x + 11, y + 1], [x + 1, y + 1]]); R(g, '#5ad890', x + 1, y + 1, 9, 1); R(g, '#fff0a0', x + 1, y + 6, 11, 1); }
function frameCard(g, x, y, w, h, k) { // tiny framed fight poster
  R(g, OL, x, y, w, h); R(g, '#c8a040', x + 1, y + 1, w - 2, h - 2); R(g, OL, x + 2, y + 2, w - 4, h - 4);
  var pc = [['#d82a2a', '#ffe060'], ['#2a4ac8', '#f8f8f8'], ['#e88a18', '#2a1a40']][k % 3];
  R(g, pc[0], x + 3, y + 3, w - 6, h - 6); dg(g, pc[1], x + 3, y + 3, w - 6, 6, 8); R(g, pc[1], x + 5, y + 5, w - 10, 3);
  var cx = x + (w >> 1); disc(g, '#e8b080', cx - 3, y + 14, 3); disc(g, '#e8b080', cx + 4, y + 15, 3); R(g, pc[1], cx - 6, y + 18, 6, h - 24); R(g, '#1a1020', cx + 1, y + 19, 6, h - 25);
  R(g, pc[1], x + 5, y + h - 8, w - 10, 2); R(g, pc[1], x + 8, y + h - 5, w - 16, 1);
}
var OFF = {}, OFFDYN = {}, offCache = {};
OFF[0] = function (g) {
  for (var x = 0; x < W; x += 8) { var c = (x / 8 | 0) % 2 ? '#7e562c' : '#8c6234'; R(g, c, x, 6, 7, 132); R(g, '#341e0e', x + 7, 6, 1, 132); R(g, lit(c, 0.15), x, 6, 1, 132); }
  for (var i = 0; i < 40; i++) R(g, '#4a2c14', (hsh(i, 1, 40) * W) | 0, 8 + ((hsh(i, 2, 40) * 120) | 0), 1, 2 + (hsh(i, 3, 40) * 4 | 0));
  R(g, '#e8dcc0', 0, 0, W, 6); R(g, '#8a7a58', 0, 6, W, 1);
  fadeX(g, '#1a0e06', 96, 7, 224, 131, 0, 0.5);
  // window with plaid curtains
  frameBox(g, 12, 18, 50, 54, '#d8d0b8', '#0a1038'); vgrad(g, 16, 22, 42, 46, '#0a1038', '#2a2a68', 5); stars(g, 0, 0); disc(g, '#f4ecb4', 46, 32, 5); disc(g, '#0a1038', 48, 31, 4); P(g, '#fff', 24, 28); P(g, '#fff', 34, 36); P(g, '#aac', 30, 26);
  R(g, '#d8d0b8', 36, 22, 2, 46); R(g, '#d8d0b8', 16, 44, 42, 2);
  [[9, 16], [48, 16]].forEach(function (c) { for (var cx = 0; cx < c[1]; cx++) { var s = cx % 4 < 2 ? '#c83030' : '#f0e8d8'; R(g, s, c[0] + cx, 16, 1, 50); } dg(g, '#3a0808', c[0], 16, c[1], 50, 3); R(g, '#7a1818', c[0], 16, c[1], 2); });
  R(g, '#5a3414', 6, 14, 60, 3);
  // wall clock
  disc(g, OL, 96, 30, 11); disc(g, '#f0ead0', 96, 30, 10); ring(g, '#c83030', 96, 30, 10, 10, 1); line(g, OL, 96, 30, 96, 23, 1); line(g, OL, 96, 30, 101, 33, 1); P(g, '#c83030', 96, 30);
  // linoleum floor
  for (var y = 138; y < H; y += 6) for (var xx = 0; xx < W; xx += 12) { var ck = ((xx / 12 | 0) + (y / 6 | 0)) % 2; R(g, ck ? '#b8a07a' : '#8a6a46', xx, y, 12, 6); } fade(g, '#1a0e06', 0, 138, W, 42, 0.3); R(g, '#4a2e14', 0, 136, W, 3); R(g, '#7a5430', 0, 136, W, 1);
  fadeX(g, '#1a0e06', 96, 138, 224, 42, 0, 0.45);
  // kitchen table (red check cloth)
  R(g, OL, 3, 118, 128, 14); for (var tx = 4; tx < 130; tx += 4) for (var ty = 119; ty < 126; ty += 4) { var k2 = ((tx - 4) / 4 + (ty - 119) / 4) % 2; R(g, k2 ? '#d83a3a' : '#f4ecd8', tx, ty, 4, 4); }
  R(g, '#a82424', 4, 125, 126, 4); for (tx = 4; tx < 130; tx += 4) if ((tx / 4) % 2) R(g, '#f4ecd8', tx, 126, 4, 2); R(g, OL, 3, 129, 128, 2);
  R(g, OL, 12, 131, 5, 44); R(g, '#c0c8d4', 13, 131, 3, 44); R(g, '#f4f8ff', 13, 131, 1, 44); R(g, OL, 116, 131, 5, 44); R(g, '#c0c8d4', 117, 131, 3, 44); R(g, '#f4f8ff', 117, 131, 1, 44);
  R(g, '#0a0604', 5, 174, 120, 3); dg(g, '#0a0604', 5, 170, 120, 4, 4);
  // table-top clutter
  hangLamp(g, 66, 44, '#e8801c'); lampCone(g, 66, 56, 120, 12, 60, '#ffd870', 3);
  rotary(g, 18, 104); mug(g, 52, 110, '#e8d8a8');
  R(g, '#f4f0e0', 78, 118, 18, 2); R(g, '#f4f0e0', 80, 116, 16, 2); R(g, '#c8c0a8', 78, 119, 18, 1);
  can(g, 100, 109, '#d83030'); can(g, 110, 109, '#2a60d8'); can(g, 119, 118, '#e8a020', true);
  disc(g, OL, 70, 120, 8, 3); disc(g, '#a8d8e8', 70, 119, 7, 2); disc(g, '#58a8c8', 70, 120, 4, 1); R(g, '#f0f0f0', 66, 118, 3, 1); R(g, '#c8a060', 70, 117, 3, 1);
};
OFFDYN[0] = function (g, t) {
  var ex = 72, ey = 117; P(g, '#ff6020', ex, ey);
  for (var i = 0; i < 12; i++) { var y = ey - 2 - i * 3, x = ex + rd(Math.sin(t * 2.1 + i * 0.7) * (1.5 + i * 0.5)); var s = 3 - (i > 6 ? 1 : 0); R(g, i < 8 ? '#e8e8f0' : '#a0a0b8', x, y, s > 2 ? 2 : 1, 2); if (i > 4) P(g, '#80809a', x + 2, y + 1); }
};
OFF[1] = function (g) {
  R(g, '#a4ae8c', 0, 0, W, 100); var x; R(g, '#d0d8b8', 0, 0, W, 4);
  R(g, '#5e4a34', 0, 100, W, 38); for (x = 0; x < W; x += 10) { R(g, '#3a2c1c', x, 100, 1, 38); R(g, '#7a6446', x + 1, 104, 8, 30); R(g, '#4a3822', x + 1, 104, 8, 1); } R(g, '#8a7050', 0, 98, W, 3); R(g, OL, 0, 101, W, 1);
  fadeX(g, '#2a3020', 100, 0, 220, 138, 0, 0.45);
  // window with blinds + OPEN sign
  frameBox(g, 8, 14, 66, 76, '#6a4a2a', '#9ac8e8'); vgrad(g, 12, 18, 58, 68, '#7ab0e0', '#e8d8b8', 6); R(g, '#7a6a5a', 12, 70, 58, 16); for (var b = 0; b < 8; b++) R(g, '#5a6a8a', 14 + b * 7, 52, 4, 18);
  for (var s = 18; s < 56; s += 4) { R(g, '#f0ead0', 12, s, 58, 2); R(g, '#a89868', 12, s + 2, 58, 1); } R(g, '#6a4a2a', 40, 18, 2, 38); R(g, '#e8d8b0', 28, 56, 26, 1);
  R(g, OL, 24, 6, 34, 11); R(g, '#1a0a14', 25, 7, 32, 9); text(g, 'OPEN', 41, 8, { color: '#ff7a58', align: 'center' });
  // floor
  for (var y = 138; y < H; y += 6) { R(g, ((y / 6 | 0) % 2) ? '#6a4a2a' : '#7a5a34', 0, y, W, 6); R(g, '#3a2410', 0, y, W, 1); } fade(g, '#1a1008', 0, 138, W, 42, 0.3); R(g, '#3a2410', 0, 136, W, 3);
  // desk
  R(g, OL, 2, 112, 96, 8); R(g, '#a06a34', 3, 113, 94, 5); R(g, '#d09050', 3, 113, 94, 1); R(g, OL, 4, 120, 92, 32); R(g, '#7a4a22', 5, 120, 90, 31); R(g, '#5a3414', 5, 120, 90, 2);
  [[10, 22], [34, 22], [66, 24]].forEach(function (d, k) { R(g, OL, d[0], 126, d[1], 20); R(g, '#8a5a2c', d[0] + 1, 127, d[1] - 2, 18); R(g, '#b8803c', d[0] + 1, 127, d[1] - 2, 1); R(g, '#e8c860', d[0] + (d[1] >> 1) - 3, 134, 6, 2); });
  R(g, OL, 6, 152, 8, 24); R(g, '#5a3414', 7, 152, 6, 24); R(g, OL, 84, 152, 8, 24); R(g, '#5a3414', 85, 152, 6, 24);
  // typewriter + phone-less clutter + lamp
  R(g, OL, 10, 102, 26, 11); R(g, '#7a8296', 11, 104, 24, 8); R(g, '#a8b0c4', 11, 104, 24, 1); for (var k2 = 0; k2 < 8; k2++) R(g, '#1a1a24', 13 + k2 * 3, 108, 2, 2); R(g, '#f4f0e0', 16, 94, 14, 10); R(g, '#c8c4b0', 16, 94, 14, 1); R(g, '#9a98a0', 18, 97, 9, 1); R(g, '#9a98a0', 18, 99, 11, 1); R(g, OL, 14, 101, 18, 3); R(g, '#5a6076', 14, 101, 18, 2);
  mug(g, 46, 105, '#c83030'); R(g, '#f4f0e0', 56, 108, 16, 3); R(g, '#d8d4c0', 58, 106, 14, 3); bankerLamp(g, 80, 96);
  // filing cabinet + CRT on top
  R(g, OL, 104, 98, 24, 54); R(g, '#7a8498', 105, 99, 22, 52); R(g, '#a8b2c8', 105, 99, 22, 1); R(g, '#a8b2c8', 105, 99, 1, 52);
  for (var dr = 0; dr < 3; dr++) { R(g, OL, 107, 101 + dr * 17, 18, 15); R(g, '#8a94aa', 108, 102 + dr * 17, 16, 13); R(g, '#c8d0e0', 108, 102 + dr * 17, 16, 1); R(g, '#e8eef8', 112, 105 + dr * 17, 8, 3); R(g, OL, 114, 110 + dr * 17, 4, 2); R(g, '#3a4258', 108, 114 + dr * 17, 16, 1); }
  R(g, OL, 100, 70, 32, 29); R(g, '#7a5430', 101, 71, 30, 27); R(g, '#a07040', 101, 71, 30, 1); R(g, OL, 104, 74, 20, 20); R(g, '#1a2030', 105, 75, 18, 18);
  R(g, '#2a1a0c', 126, 76, 4, 14); R(g, '#d8c070', 127, 78, 2, 2); R(g, '#d8c070', 127, 82, 2, 2);
  line(g, '#c8ccd8', 110, 70, 102, 56, 1); line(g, '#c8ccd8', 118, 70, 128, 54, 1); R(g, '#c8ccd8', 100, 55, 3, 1); R(g, '#c8ccd8', 127, 53, 3, 1);
  // wall calendar
  R(g, OL, 82, 28, 20, 30); R(g, '#f4f0e0', 83, 29, 18, 28); R(g, '#c82828', 83, 29, 18, 9); text(g, 'JUN', 92, 30, { color: '#fff0d0', align: 'center' }); R(g, '#e8c040', 88, 26, 6, 3);
  for (var wy = 0; wy < 4; wy++) for (var wx = 0; wx < 5; wx++) R(g, '#4a4a58', 85 + wx * 3, 40 + wy * 4, 2, 2); ring(g, '#c82828', 92, 48, 2, 2, 1);
};
OFFDYN[1] = function (g, t) {
  var fr = Math.floor(t * 20);
  for (var y = 75; y < 93; y += 1) for (var x = 105; x < 123; x += 1) { var n = hsh(x, y + fr * 7, fr); if (n < 0.45) P(g, n < 0.12 ? '#e8f0f0' : n < 0.3 ? '#8ab0b8' : '#4a6a78', x, y); else P(g, '#3a5a68', x, y); }
  dg(g, '#0a1820', 105, 75, 18, 18, 3); var by = 75 + ((fr * 3) % 22); if (by < 91) R(g, '#c0d0d8', 105, by, 18, 1);
};
OFF[2] = function (g) {
  R(g, '#5a2c1c', 0, 0, W, 138); for (var x = 0; x < W; x += 32) { R(g, OL, x, 12, 31, 112); R(g, '#7a3c24', x + 1, 13, 29, 110); R(g, '#9a5030', x + 1, 13, 29, 1); R(g, '#9a5030', x + 1, 13, 1, 110); R(g, '#3a1a10', x + 29, 13, 1, 110); R(g, '#3a1a10', x + 1, 122, 29, 1); R(g, '#5a2c1c', x + 5, 18, 21, 40); R(g, '#8a4a2c', x + 5, 18, 21, 1); R(g, '#3a1a10', x + 5, 57, 21, 1); R(g, '#5a2c1c', x + 5, 64, 21, 50); R(g, '#8a4a2c', x + 5, 64, 21, 1); R(g, '#3a1a10', x + 5, 113, 21, 1); }
  R(g, '#2a1008', 0, 0, W, 12); R(g, '#9a5a30', 0, 10, W, 2); R(g, '#c8803c', 0, 10, W, 1); for (x = 4; x < W; x += 8) R(g, '#5a2c1c', x, 4, 4, 4);
  fadeX(g, '#10060a', 100, 12, 220, 126, 0, 0.55);
  R(g, '#2a1008', 0, 124, W, 14); R(g, '#9a5a30', 0, 124, W, 2);
  // carpet
  R(g, '#5a1020', 0, 138, W, 42); for (var y = 138; y < H; y += 6) for (var xx = ((y / 6 | 0) % 2) * 6; xx < W; xx += 12) { R(g, '#7a1c28', xx, y, 6, 6); R(g, '#c8a040', xx + 2, y + 2, 2, 2); } fade(g, '#10060a', 0, 138, W, 42, 0.3);
  // framed fight posters
  frameCard(g, 8, 22, 26, 38, 0); frameCard(g, 40, 22, 26, 38, 1); frameCard(g, 72, 22, 26, 38, 2); R(g, '#e8c860', 20, 62, 4, 2); R(g, OL, 100, 30, 22, 14); R(g, '#c8a040', 101, 31, 20, 12); R(g, '#f4ecc8', 103, 33, 16, 8);
  // desk + chair + lamp
  R(g, OL, 96, 88, 32, 50); R(g, '#2a1a10', 98, 90, 28, 48); R(g, '#4a2a18', 98, 90, 28, 3); R(g, '#7a4a28', 99, 91, 26, 1);
  execDesk(g, 2, 108, 116, '#7a4a24', false); bankerLamp(g, 96, 94); rotary(g, 60, 98); R(g, '#f4f0e0', 22, 104, 22, 4); R(g, '#d8d4c0', 24, 102, 20, 3); mug(g, 14, 100, '#f4ecd8'); R(g, '#2a60d8', 84, 100, 10, 8); R(g, '#e8c860', 85, 101, 8, 1);
};
OFF[3] = function (g) {
  R(g, '#d8d0b8', 0, 0, W, 130); var x; R(g, '#a8a088', 0, 0, W, 4);
  skyline(g, 132, 8, 188, 108, 31, '#6a88c0', '#f0b878', true, '#ffe8a0'); fade(g, '#2a3a70', 132, 8, 188, 108, 0.22);
  R(g, OL, 128, 4, 6, 118); R(g, '#4a4a58', 129, 4, 4, 118); R(g, OL, 128, 4, 192, 6); R(g, '#4a4a58', 128, 5, 192, 4); R(g, OL, 128, 116, 192, 6); R(g, '#4a4a58', 128, 117, 192, 4);
  for (x = 190; x < W; x += 62) { R(g, OL, x, 4, 4, 118); R(g, '#4a4a58', x + 1, 4, 2, 118); }
  R(g, '#8a8a98', 128, 121, 192, 2); R(g, '#d8d4c4', 128, 122, 192, 8);
  // floor: parquet + rug
  for (var y = 130; y < H; y += 5) for (var xx = 0; xx < W; xx += 10) { R(g, ((xx / 10 | 0) + (y / 5 | 0)) % 2 ? '#a06a38' : '#8a5a2c', xx, y, 10, 5); R(g, '#5a3818', xx, y, 10, 1); } fade(g, '#10080a', 0, 130, W, 50, 0.3); R(g, '#5a3818', 0, 128, W, 3);
  R(g, OL, 4, 140, 128, 38); R(g, '#7a1c2c', 5, 141, 126, 36); R(g, '#c8a040', 8, 144, 120, 30); R(g, '#7a1c2c', 9, 145, 118, 28); fade(g, '#10060a', 5, 141, 126, 36, 0.2);
  bookshelf(g, 4, 18, 56, 108, 5); R(g, OL, 66, 96, 12, 14); disc(g, OL, 72, 88, 8); disc(g, '#3a8ac8', 72, 88, 7); disc(g, '#58b06a', 70, 86, 3, 4); disc(g, '#58b06a', 75, 91, 3, 2); ring(g, '#c8a040', 72, 88, 8, 8, 1); R(g, '#c8a040', 66, 97, 12, 2); R(g, '#a07028', 70, 98, 4, 12);
  execDesk(g, 14, 104, 108, '#5a3418', true); R(g, OL, 108, 78, 18, 28); R(g, '#3a2a28', 109, 79, 16, 26); R(g, '#5a4440', 109, 79, 16, 3);
  bankerLamp(g, 24, 90); rotary(g, 54, 94); R(g, '#f4f0e0', 86, 99, 16, 3);
  // trophy
  R(g, OL, 106, 94, 12, 12); R(g, '#e8c040', 108, 95, 8, 6); R(g, '#fff0a0', 108, 95, 2, 6); R(g, '#a07818', 110, 101, 4, 3); R(g, OL, 104, 105, 16, 3); R(g, '#7a4a22', 105, 106, 14, 1);
};
OFFDYN[3] = function (g, t) { for (var i = 0; i < 14; i++) { var on = hsh(Math.floor(t * 0.8 + i * 0.37), i, 44) < 0.5; if (on) P(g, '#ffe8a0', 140 + ((hsh(i, 1, 45) * 170) | 0), 60 + ((hsh(i, 2, 45) * 52) | 0)); } };
OFF[4] = function (g) {
  R(g, '#1a1620', 0, 0, W, 130); skyline(g, 96, 6, 224, 114, 61, '#080a24', '#2a2e6a', true, '#ffd890'); fade(g, '#0a0a20', 96, 6, 224, 114, 0.3);
  disc(g, '#e8e4c0', 280, 24, 7); disc(g, '#08082a', 283, 22, 6); glow(g, '#6a6ab8', 280, 24, 14, 3);
  R(g, OL, 92, 2, 6, 126); R(g, '#8a7a50', 93, 2, 4, 126); R(g, '#c8b070', 93, 2, 1, 126); R(g, OL, 92, 2, 228, 6); R(g, '#8a7a50', 92, 3, 228, 4); R(g, OL, 92, 122, 228, 6); R(g, '#8a7a50', 92, 123, 228, 4);
  for (var x = 150; x < W; x += 58) { R(g, OL, x, 2, 4, 126); R(g, '#8a7a50', x + 1, 2, 2, 126); }
  R(g, '#2a2430', 0, 0, 92, 128); for (x = 0; x < 92; x += 6) R(g, '#32283a', x, 0, 3, 128); R(g, '#c8a040', 0, 0, 92, 3); R(g, '#c8a040', 0, 118, 92, 2);
  // gold records
  for (var r = 0; r < 2; r++) for (var c = 0; c < 3; c++) { var fx = 6 + c * 28, fy = 10 + r * 40; R(g, OL, fx, fy, 24, 34); R(g, '#c8a040', fx + 1, fy + 1, 22, 32); R(g, '#f4e090', fx + 1, fy + 1, 22, 1); R(g, '#1a1020', fx + 3, fy + 3, 18, 28); disc(g, OL, fx + 12, fy + 14, 8); disc(g, '#e8b820', fx + 12, fy + 14, 7); disc(g, '#fff0a0', fx + 10, fy + 12, 3); ring(g, '#a07818', fx + 12, fy + 14, 4, 4, 1); disc(g, '#c83030', fx + 12, fy + 14, 2); P(g, OL, fx + 12, fy + 14); R(g, '#e8c860', fx + 5, fy + 25, 14, 1); R(g, '#e8c860', fx + 7, fy + 28, 10, 1); }
  // marble floor + rug
  for (var y = 130; y < H; y += 10) for (var xx = ((y / 10 | 0) % 2) * 15 - 30; xx < W; xx += 30) { R(g, '#2a2a34', xx, y, 30, 10); R(g, '#3a3a48', xx + 1, y + 1, 28, 8); } for (var i = 0; i < 80; i++) R(g, '#4a4a5c', (hsh(i, 1, 70) * W) | 0, 130 + ((hsh(i, 2, 70) * 50) | 0), 3 + (i % 5), 1); fade(g, '#08060c', 0, 130, W, 50, 0.3); R(g, '#c8a040', 0, 128, W, 2);
  R(g, OL, 2, 144, 120, 34); R(g, '#1a1a60', 3, 145, 118, 32); R(g, '#c8a040', 6, 148, 112, 26); R(g, '#1a1a60', 7, 149, 110, 24); ring(g, '#c8a040', 62, 161, 30, 8, 1);
  execDesk(g, 6, 104, 112, '#3a1c0e', false); R(g, '#c8a040', 6, 111, 112, 1); bankerLamp(g, 12, 90); rotary(g, 48, 94); R(g, OL, 86, 86, 28, 18); R(g, '#2a4a8a', 87, 87, 26, 16); R(g, '#e8c040', 92, 92, 16, 6); R(g, OL, 92, 82, 12, 5);
  disc(g, OL, 100, 80, 6); disc(g, '#3a8ac8', 100, 80, 5); disc(g, '#58b06a', 98, 78, 2, 3); R(g, '#c8a040', 94, 87, 12, 1); R(g, OL, 78, 90, 10, 14); R(g, '#e8c040', 79, 91, 8, 6); R(g, '#fff0a0', 79, 91, 2, 6); R(g, '#a07818', 81, 97, 4, 4);
};
OFFDYN[4] = function (g, t) { for (var i = 0; i < 22; i++) { if (hsh(Math.floor(t * 0.9 + i * 0.41), i, 52) < 0.5) P(g, '#ffd890', 110 + ((hsh(i, 1, 53) * 200) | 0), 50 + ((hsh(i, 2, 53) * 64) | 0)); } if ((Math.floor(t * 1.2) & 1) === 0) P(g, '#ff3030', 230, 20); };
PIX.office = function (g, tier, t) {
  tier = clamp(tier | 0, 0, 4); t = t || 0;
  if (!offCache[tier]) { var m = mk(W, H); OFF[tier](m.g); offCache[tier] = m.c; }
  g.drawImage(offCache[tier], 0, 0); if (OFFDYN[tier]) OFFDYN[tier](g, t);
};
var backCache = null;
PIX.backroom = function (g, t) {
  t = t || 0;
  if (!backCache) {
    var m = mk(W, H), b = m.g;
    R(b, '#2a2018', 0, 0, W, 180); for (var x = 0; x < W; x += 10) { R(b, '#3a3024', x, 0, 5, 128); R(b, '#2e261c', x + 5, 0, 5, 128); R(b, '#4a3e2e', x, 0, 1, 128); }
    R(b, '#1a120c', 0, 128, W, 52); for (var y = 128; y < H; y += 8) R(b, '#241a12', 0, y, W, 1); R(b, '#4a382a', 0, 126, W, 3); R(b, '#120c08', 0, 129, W, 1);
    // door at left with light under it
    R(b, OL, 8, 34, 40, 92); R(b, '#3a2a1c', 10, 36, 36, 90); R(b, '#4a382a', 10, 36, 36, 2); R(b, '#241a12', 14, 42, 12, 34); R(b, '#241a12', 30, 42, 12, 34); R(b, '#241a12', 14, 82, 12, 36); R(b, '#241a12', 30, 82, 12, 36); disc(b, '#c8a040', 40, 82, 2); R(b, '#ffcc60', 10, 125, 36, 1);
    // hook + fedora on the right wall
    R(b, '#a8a8b8', 258, 44, 2, 6); R(b, '#a8a8b8', 258, 48, 8, 2); disc(b, OL, 266, 56, 15, 5); R(b, OL, 254, 48, 26, 6);
    poly(b, '#5a4a38', [[254, 56], [282, 56], [280, 62], [256, 62]]); R(b, '#7a6850', 254, 55, 28, 2);
    R(b, OL, 258, 40, 18, 17); R(b, '#6a5640', 259, 42, 16, 14); R(b, '#8a7458', 259, 42, 16, 2); R(b, '#1a1410', 259, 52, 16, 3); R(b, '#9a2a2a', 259, 50, 16, 2); R(b, '#3a2e22', 262, 41, 10, 2);
    // coat shadow
    poly(b, '#1a120c', [[236, 70], [292, 70], [300, 126], [228, 126]]); fade(b, '#3a2e22', 240, 74, 50, 40, 0.3);
    // card table
    R(b, OL, 92, 158, 6, 20); R(b, '#4a2a18', 93, 158, 4, 20); R(b, OL, 204, 158, 6, 20); R(b, '#4a2a18', 205, 158, 4, 20);
    disc(b, OL, 150, 130, 80, 26); disc(b, '#5a3418', 150, 129, 79, 25); disc(b, '#7a4a28', 150, 127, 79, 22); disc(b, '#0e5a38', 150, 126, 72, 19); dg(b, '#168a52', 100, 112, 100, 20, 4); ring(b, '#0a4028', 150, 126, 66, 16, 1);
    // chairs (silhouettes)
    R(b, OL, 52, 94, 22, 40); R(b, '#241a12', 54, 96, 18, 36); R(b, '#3a2a1c', 54, 96, 18, 3); R(b, OL, 226, 94, 22, 40); R(b, '#241a12', 228, 96, 18, 36); R(b, '#3a2a1c', 228, 96, 18, 3);
    // chip stacks
    function chips(cx, cy, c, n) { for (var i = 0; i < n; i++) { R(b, OL, cx - 5, cy - i * 2 - 2, 10, 4); R(b, c, cx - 4, cy - i * 2 - 2, 8, 2); R(b, lit(c, 0.5), cx - 4, cy - i * 2 - 2, 8, 1); R(b, '#f4f4f4', cx - 1, cy - i * 2 - 2, 2, 2); } }
    chips(118, 132, '#d83030', 6); chips(130, 136, '#2a50d8', 4); chips(142, 132, '#f0f0f0', 5); chips(176, 134, '#202028', 7); chips(190, 130, '#d83030', 3); chips(164, 138, '#2a50d8', 3);
    // cash stacks
    function cash(cx, cy, n) { for (var i = 0; i < n; i++) { R(b, OL, cx, cy - i * 3 - 3, 20, 5); R(b, '#4aa860', cx + 1, cy - i * 3 - 2, 18, 3); R(b, '#8ad898', cx + 1, cy - i * 3 - 2, 18, 1); R(b, '#e8d890', cx + 8, cy - i * 3 - 2, 4, 3); } }
    cash(150, 122, 5); cash(96, 128, 3); cash(196, 124, 4);
    // cards
    for (var k = 0; k < 5; k++) { R(b, OL, 164 + k * 6, 112 - (k === 2 ? 1 : 0), 9, 12); R(b, '#f4f0e0', 165 + k * 6, 113 - (k === 2 ? 1 : 0), 7, 10); R(b, k % 2 ? '#c82828' : '#1a1a28', 166 + k * 6, 114 - (k === 2 ? 1 : 0), 2, 2); }
    // whiskey + ashtray w/ cigar
    R(b, OL, 108, 114, 8, 10); R(b, '#d8a040', 109, 117, 6, 6); R(b, '#f4e8c0', 109, 115, 6, 2); R(b, '#fff', 109, 115, 1, 8);
    disc(b, OL, 214, 126, 9, 3); disc(b, '#a8d8e8', 214, 125, 8, 2); disc(b, '#5a8aa0', 214, 126, 5, 1); R(b, '#8a5a2c', 208, 122, 12, 3); R(b, '#c8a060', 208, 122, 12, 1);
    // bulb light: baked cone
    var V = mk(W, H), vg = V.g; vg.fillStyle = '#000'; vg.globalAlpha = 0.82; vg.fillRect(0, 0, W, H); vg.globalCompositeOperation = 'destination-out';
    for (var kk = 0; kk < 8; kk++) { vg.globalAlpha = 0.16; disc(vg, '#000', 150, 112, 210 - kk * 22, 130 - kk * 13); }
    vg.globalAlpha = 1; vg.globalCompositeOperation = 'source-over'; b.drawImage(V.c, 0, 0);
    for (var yy = 30; yy < 140; yy++) { var tt = (yy - 30) / 110, hw = rd(8 + tt * 92); fade(b, '#ffc050', 150 - hw, yy, hw * 2, 1, 0.13 * (1 - tt * 0.5)); fade(b, '#ffe8a0', 150 - (hw >> 1), yy, hw, 1, 0.1 * (1 - tt * 0.5)); }
    R(b, '#222', 150, 0, 1, 24); R(b, OL, 146, 24, 9, 5); R(b, '#8a7a50', 147, 25, 7, 3); disc(b, OL, 150, 33, 6); disc(b, '#ffe890', 150, 33, 5); disc(b, '#ffffff', 150, 33, 3); P(b, '#ffffff', 149, 31); glow(b, '#fff0a0', 150, 33, 14, 4); glow(b, '#ffe080', 150, 33, 24, 2);
    backCache = m.c;
  }
  g.drawImage(backCache, 0, 0);
  // drifting smoke bands + cigar smoke
  g.globalAlpha = 0.07; for (var s = 0; s < 6; s++) { var sx = rd(((t * (3 + s) + s * 77) % (W + 160)) - 80), sy = 30 + s * 17 + rd(Math.sin(t * 0.6 + s) * 3); disc(g, '#d0c8b8', sx, sy, 44 + s * 6, 5); disc(g, '#d0c8b8', sx + 36, sy + 4, 30, 3); } g.globalAlpha = 1;
  for (var i = 0; i < 14; i++) { var y2 = 121 - i * 3, x2 = 217 + rd(Math.sin(t * 1.8 + i * 0.6) * (1 + i * 0.7)); R(g, i < 8 ? '#d8d8e0' : '#9a98a8', x2, y2, 2, 2); if (i > 7) P(g, '#6a6878', x2 + 2, y2 + 1); }
  P(g, '#ff6020', 208, 121);
};

/* ------------------------------------------------------------------ poster */
function fit(str, maxw, scale) { str = String(str || ''); if (textWidth(str, scale || 1) <= maxw) return str; while (str.length > 2 && textWidth(str + '.', scale || 1) > maxw) str = str.slice(0, -1); return str + '.'; }
function bigTextCanvas(str, s, fill, fill2, outline, shadow) {
  var gw = textWidth(str, s) + s * 2, pad = s * 2 + 2, m = mk(gw + pad * 2, 9 * s + pad * 2 + 2 * s), cx = pad;
  var mk2 = mk(m.c.width, m.c.height); mk2.g.fillStyle = '#fff';
  for (var i = 0; i < str.length; i++) { var gl = glyph(str[i]), wob = [0, 1, -1, 0, 1, -1, 0, 1][i % 8] * s * 0.5 | 0; for (var k = 0; k < gl.pts.length; k++) mk2.g.fillRect(cx + gl.pts[k][0] * s, pad + s + wob + gl.pts[k][1] * s, s, s); cx += (gl.w + 1) * s; }
  var o = Math.max(1, s >> 1), g = m.g, sc = tint(mk2.c, shadow), oc = tint(mk2.c, outline);
  g.drawImage(sc, s, s);
  for (var a = -1; a <= 1; a++) for (var b = -1; b <= 1; b++) if (a || b) g.drawImage(oc, a * o, b * o);
  g.drawImage(tint(mk2.c, fill, fill2, pad + s + 4 * s), 0, 0);
  return m.c;
}
var posterCache = {};
PIX.poster = function (g, w, h, card) {
  card = card || {}; var ms = card.matches || [];
  var key = [w, h, card.promo, card.venue, card.town, card.date, ms.map(function (m) { return (m.a && m.a.name) + '/' + (m.b && m.b.name) + '/' + (m.title || ''); }).join(';')].join('|');
  var hit = posterCache[key];
  if (!hit) {
    var m = mk(w, h), p = m.g, paper = '#e6d6a2', ink = '#2a1a20', red = '#c81e2c';
    R(p, ink, 0, 0, w, h); R(p, paper, 2, 2, w - 4, h - 4);
    for (var i = 0; i < w * h / 14; i++) { var nx = (hsh(i, 1, 90) * w) | 0, ny = (hsh(i, 2, 90) * h) | 0; P(p, hsh(i, 3, 90) < 0.5 ? '#d4c38c' : '#f0e4b8', nx, ny); }
    dg(p, '#b89c66', 2, 2, w - 4, 6, 6); dg(p, '#b89c66', 2, h - 8, w - 4, 6, 6); dg(p, '#c8b078', 2, 2, 5, h - 4, 4); dg(p, '#c8b078', w - 7, 2, 5, h - 4, 4);
    R(p, ink, 4, 4, w - 8, h - 8); R(p, paper, 5, 5, w - 10, h - 10); R(p, red, 7, 7, w - 14, 1); R(p, red, 7, h - 8, w - 14, 1);
    // promotion banner
    var py = 10; R(p, ink, 8, py, w - 16, 14); R(p, red, 9, py + 1, w - 18, 12); R(p, '#ff7a7a', 9, py + 1, w - 18, 1);
    text(p, fit(String(card.promo || 'WRESTLING').toUpperCase(), w - 38), w >> 1, py + 3, { color: '#fff4d8', shadow: '#5a0a14', align: 'center' });
    text(p, '\u2605', 13, py + 3, { color: '#ffe060' }); text(p, '\u2605', w - 19, py + 3, { color: '#ffe060' });
    text(p, 'LIVE! IN PERSON!', w >> 1, py + 17, { color: red, align: 'center' });
    // TONIGHT!
    var sc = clamp(Math.floor((w - 20) / textWidth('TONIGHT!', 1)), 2, 4), bt = bigTextCanvas('TONIGHT!', sc, '#d8182c', '#9a0a1c', ink, '#f2b81c');
    var ty = py + 29; p.drawImage(bt, ((w - bt.width) >> 1), ty - sc * 2);
    // main event
    var main = null; for (i = 0; i < ms.length; i++) if (ms[i].title) { main = ms[i]; break; } if (!main && ms.length) main = ms[0];
    var by = ty + sc * 9 + 4, size = w >= 150 ? 48 : 32, rest = ms.filter(function (q) { return q !== main; }), listH = 0, foot = 24;
    var avail = h - by - foot - listH - 8; if (avail < size + 14 && size === 48) size = 32;
    if (main) {
      var lab = main.title ? String(main.title).toUpperCase() : 'MAIN EVENT'; text(p, fit('\u2605 ' + lab + ' \u2605', w - 20), w >> 1, by, { color: '#9a0a1c', align: 'center' });
      var py2 = by + 10;
      [[main.a, w * 0.25, '#2a50c8'], [main.b, w * 0.75, '#c83a1a']].forEach(function (s2, k) {
        var fx = rd(s2[1] - size / 2 - 2), fy = py2; R(p, ink, fx, fy, size + 4, size + 4); R(p, s2[2], fx + 1, fy + 1, size + 2, size + 2); dg(p, '#ffffff', fx + 1, fy + 1, size + 2, size + 2, 3); R(p, ink, fx + 2, fy + 2, size, size); R(p, s2[2], fx + 2, fy + 2, size, size); dg(p, lit(s2[2], 0.45), fx + 2, fy + 2, size, size, 5);
        var drawn = false;
        if (typeof PIX.portrait === 'function' && s2[0] && s2[0].look) { try { var pc = PIX.portrait(s2[0].look, k ? 'angry' : 'neutral', size); if (pc) { p.drawImage(pc, fx + 2, fy + 2); drawn = true; } } catch (e) { /* fallback */ } }
        if (!drawn) { p.save(); p.beginPath(); p.rect(fx + 2, fy + 2, size, size); p.clip(); disc(p, ink, fx + 2 + (size >> 1), fy + 2 + (size >> 1) - 3, size >> 2, (size * 0.3) | 0); disc(p, ink, fx + 2 + (size >> 1), fy + 2 + size + 4, (size * 0.42) | 0, (size * 0.32) | 0); p.restore(); }
        text(p, fit(String((s2[0] && s2[0].name) || '???').toUpperCase(), (w >> 1) - 6), rd(s2[1]), fy + size + 7, { color: ink, align: 'center' });
      });
      var vx = w >> 1, vy = py2 + (size >> 1) + 2, pts = [];
      for (i = 0; i < 16; i++) { var a = i * Math.PI / 8, r = i & 1 ? 8 : 13; pts.push([vx + Math.cos(a) * r, vy + Math.sin(a) * r]); }
      poly(p, ink, pts.map(function (q) { return [vx + (q[0] - vx) * 1.2, vy + (q[1] - vy) * 1.2]; })); poly(p, '#f2b81c', pts); text(p, 'VS', vx + 1, vy - 3, { color: red, shadow: ink, align: 'center' });
      by = py2 + size + 18;
    }
    // undercard
    var nLines = clamp(Math.floor((h - 32 - by) / 9), 0, 5);
    rest.slice(0, nLines).forEach(function (q, k) { var ln = fit(String((q.a && q.a.name) || '?') + ' vs ' + String((q.b && q.b.name) || '?'), w - 26); text(p, (q.title ? '\u2605 ' : '') + ln.toUpperCase(), w >> 1, by + k * 9, { color: ink, align: 'center' }); });
    // footer band
    R(p, ink, 8, h - 28, w - 16, 20); R(p, '#1a2a68', 9, h - 27, w - 18, 18); dg(p, '#2a4aa8', 9, h - 27, w - 18, 18, 4);
    text(p, fit(String(card.venue || 'THE ARENA').toUpperCase(), w - 24), w >> 1, h - 25, { color: '#fff4d8', align: 'center', shadow: ink });
    text(p, fit([card.town, card.date].filter(Boolean).join(' - ').toUpperCase(), w - 24), w >> 1, h - 16, { color: '#f2b81c', align: 'center', shadow: ink });
    hit = m.c; posterCache[key] = hit;
  }
  g.drawImage(hit, 0, 0);
};

/* ------------------------------------------------------------------ belts */
function gem(g, x, y, c) { R(g, OL, x, y, 4, 4); R(g, c, x + 1, y + 1, 2, 2); P(g, '#ffffff', x + 1, y + 1); }
function metal(g, cx, cy, rx, ry, base) { disc(g, OL, cx, cy, rx, ry); disc(g, sh(base, 0.55), cx, cy, rx - 1, ry - 1); disc(g, base, cx - 0, cy - 0, rx - 1, ry - 2 > 0 ? ry - 2 : ry - 1); disc(g, lit(base, 0.5), cx - (rx >> 2), cy - (ry >> 1), Math.max(1, rx >> 2), Math.max(1, ry >> 2)); }
function strap(g, x, y, w, c) { R(g, OL, x, y + 3, w, 8); R(g, c, x + 1, y + 4, w - 2, 6); R(g, lit(c, 0.28), x + 1, y + 4, w - 2, 1); R(g, sh(c, 0.55), x + 1, y + 9, w - 2, 1); for (var i = x + 3; i < x + w - 3; i += 3) P(g, lit(c, 0.5), i, y + 6); }
PIX.belt = function (g, x, y, style, color) {
  style = (((style | 0) % 5) + 5) % 5; x = rd(x); y = rd(y); var c = color || '#18181e', gold = '#e8b818', gl = '#fff0a0', sil = '#c8d0e4';
  strap(g, x, y, 40, c);
  if (style === 0) {
    bev(g, x + 4, y + 4, 7, 7, gold); bev(g, x + 29, y + 4, 7, 7, gold);
    metal(g, x + 20, y + 7, 9, 7, gold); ring(g, '#a87810', x + 20, y + 7, 6, 5, 1); disc(g, '#c83030', x + 20, y + 7, 3, 2); text(g, '\u2605', x + 18, y + 5, { color: gl }); P(g, '#fff', x + 15, y + 3);
  } else if (style === 1) {
    bev(g, x + 3, y + 4, 6, 7, sil); bev(g, x + 31, y + 4, 6, 7, sil);
    metal(g, x + 14, y + 7, 6, 5, sil); metal(g, x + 26, y + 7, 6, 5, sil); R(g, OL, x + 18, y + 6, 4, 3); R(g, sil, x + 18, y + 7, 4, 1);
    gem(g, x + 12, y + 5, '#3a68f0'); gem(g, x + 24, y + 5, '#e8303c'); R(g, '#7a8298', x + 11, y + 10, 6, 1); R(g, '#7a8298', x + 23, y + 10, 6, 1);
  } else if (style === 2) {
    poly(g, OL, [[x + 20, y + 0], [x + 36, y + 2], [x + 39, y + 5], [x + 32, y + 6], [x + 36, y + 9], [x + 28, y + 9], [x + 20, y + 13], [x + 12, y + 9], [x + 4, y + 9], [x + 8, y + 6], [x + 1, y + 5], [x + 4, y + 2]]);
    poly(g, gold, [[x + 20, y + 1], [x + 35, y + 3], [x + 37, y + 5], [x + 30, y + 6], [x + 34, y + 8], [x + 27, y + 8], [x + 20, y + 12], [x + 13, y + 8], [x + 6, y + 8], [x + 10, y + 6], [x + 3, y + 5], [x + 5, y + 3]]);
    for (var k = 0; k < 4; k++) { R(g, '#a87810', x + 6 + k * 2, y + 4 + (k & 1), 1, 3); R(g, '#a87810', x + 33 - k * 2, y + 4 + (k & 1), 1, 3); }
    metal(g, x + 20, y + 7, 6, 5, gold); gem(g, x + 18, y + 5, '#e8303c'); R(g, gl, x + 14, y + 4, 2, 1);
  } else if (style === 3) {
    bev(g, x + 3, y + 4, 8, 7, '#d8d0a8'); bev(g, x + 29, y + 4, 8, 7, '#d8d0a8');
    R(g, OL, x + 11, y + 0, 18, 14); R(g, sil, x + 12, y + 1, 16, 12); R(g, '#ffffff', x + 12, y + 1, 16, 1); R(g, '#7a8298', x + 12, y + 12, 16, 1); R(g, OL, x + 14, y + 3, 12, 8);
    R(g, '#102a5a', x + 15, y + 4, 10, 6); R(g, '#d82a2a', x + 15, y + 4, 3, 3); R(g, '#f2c818', x + 18, y + 4, 3, 3); R(g, '#2ad8d0', x + 21, y + 4, 4, 3); R(g, '#f4f4f4', x + 15, y + 7, 10, 1); text(g, '\u2605', x + 18, y + 3, { color: '#fff' }); P(g, '#fff', x + 13, y + 2);
  } else {
    bev(g, x + 2, y + 4, 5, 7, gold); bev(g, x + 8, y + 4, 4, 7, gold); bev(g, x + 28, y + 4, 4, 7, gold); bev(g, x + 33, y + 4, 5, 7, gold);
    poly(g, OL, [[x + 14, y + 0], [x + 26, y + 0], [x + 30, y + 4], [x + 30, y + 10], [x + 26, y + 14], [x + 14, y + 14], [x + 10, y + 10], [x + 10, y + 4]]);
    poly(g, gold, [[x + 15, y + 1], [x + 25, y + 1], [x + 29, y + 5], [x + 29, y + 9], [x + 25, y + 13], [x + 15, y + 13], [x + 11, y + 9], [x + 11, y + 5]]);
    poly(g, sh(gold, 0.7), [[x + 16, y + 3], [x + 24, y + 3], [x + 27, y + 6], [x + 27, y + 8], [x + 24, y + 11], [x + 16, y + 11], [x + 13, y + 8], [x + 13, y + 6]]);
    R(g, gl, x + 15, y + 1, 8, 1); gem(g, x + 18, y + 5, '#e8303c'); gem(g, x + 13, y + 6, '#3a68f0'); gem(g, x + 23, y + 6, '#3a68f0'); gem(g, x + 16, y + 9, '#38c850'); gem(g, x + 21, y + 9, '#38c850');
  }
};

/* ------------------------------------------------------------------ US map */
var US_OUTLINE = [[-124.7, 48.4], [-123.2, 49], [-95.2, 49], [-95.15, 49.4], [-94.6, 48.7], [-93, 48.6], [-91.5, 48.1], [-89.6, 48], [-92.1, 46.8], [-90.9, 46.6], [-88, 47.4], [-87, 46.5], [-84.9, 46.8], [-84.5, 46],
  [-83.5, 45.2], [-83.9, 43.7], [-82.5, 43], [-82.9, 42.3], [-83.4, 41.7], [-81.7, 41.5], [-79, 42.6], [-79, 43.3], [-76.5, 43.5], [-76.3, 44.1], [-75, 45], [-71.5, 45], [-71.1, 45.3], [-70.3, 45.9], [-70, 46.7], [-69.2, 47.45], [-68.3, 47.35], [-67.8, 47], [-67.8, 45.7], [-67, 44.8],
  [-68.5, 44.3], [-70.2, 43.6], [-70.7, 43], [-70.8, 42.7], [-70, 42], [-70, 41.8], [-70.6, 41.6], [-71.4, 41.4], [-72.8, 41.2], [-73.7, 40.9], [-74, 40.6], [-74, 39.7], [-74.9, 38.9], [-75.5, 38.4], [-75.9, 37.1], [-76.3, 37], [-75.7, 35.9], [-75.5, 35.2], [-76.5, 34.7], [-77.9, 33.9], [-79, 33.3], [-80.5, 32.2], [-81.4, 30.7], [-81.3, 29.5], [-80.5, 28.3], [-80, 26.8], [-80.4, 25.2], [-81.1, 25.1], [-81.8, 26.1], [-82.7, 27.7], [-82.8, 29], [-83.7, 29.9], [-84.5, 30], [-85.4, 29.7], [-86.5, 30.4], [-88, 30.3], [-89.2, 30.3], [-89.2, 29], [-90.2, 29.1], [-91.5, 29.5], [-93.8, 29.7], [-94.8, 29.3], [-96.4, 28.4], [-97.4, 27.3], [-97.2, 25.9], [-99.1, 26.4], [-99.5, 27.5], [-100.7, 29.1], [-101.4, 29.8], [-102.4, 29.8], [-103.1, 29], [-104.5, 29.7], [-104.9, 30.6], [-106.5, 31.8], [-108.2, 31.8], [-108.2, 31.3], [-111.1, 31.3], [-114.8, 32.5], [-117.1, 32.5], [-117.3, 33.2], [-118.4, 33.8], [-119.5, 34.4], [-120.6, 34.5], [-121.9, 36.6], [-122.5, 37.8], [-123.8, 39.4], [-124.4, 40.4], [-124.1, 41.9], [-124.5, 42.8], [-124.1, 44], [-124, 46.3], [-124.1, 47], [-124.7, 48.4]];
var LAKE_MI = [[-87.8, 41.7], [-87.2, 41.7], [-86.3, 42.5], [-86.2, 43.6], [-85.5, 44.8], [-85, 45.6], [-86.5, 45.8], [-87.6, 44.7], [-87.8, 43.5], [-87.9, 42.5]];
var mapCache = {};
function mapBase(w, h, regions, key) {
  if (mapCache[key]) return mapCache[key];
  var m = mk(w, h), g = m.g, mg = 0.04;
  function pr(nx, ny) { return [(mg + nx * (1 - 2 * mg)) * w, (mg + ny * (1 - 2 * mg)) * h]; }
  function ll(p) { return pr((p[0] + 125) / 59, (50 - p[1]) / 26); }
  vgrad(g, 0, 0, w, h, '#0c1a54', '#16358a', 6);
  for (var gy = 8; gy < h; gy += 16) for (var gx = 8; gx < w; gx += 16) P(g, '#2e50ae', gx, gy);
  var land = US_OUTLINE.map(ll);
  poly(g, '#050c2c', land.map(function (p) { return [p[0] + 2, p[1] + 3]; }));
  var lm = mk(w, h); poly(lm.g, '#fff', land); var mask = lm.g.getImageData(0, 0, w, h).data;
  var mk2 = []; regions.forEach(function (r) { var q = pr(r.x, r.y); mk2.push([q[0], q[1], r.ownerColor || null]); });
  var idx = new Int16Array(w * h).fill(-2);
  for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) if (mask[(y * w + x) * 4 + 3]) {
    var best = -1, bd = 1e9; for (var k = 0; k < mk2.length; k++) { var dx = x - mk2[k][0], dy = (y - mk2[k][1]) * 1.15, dd = dx * dx + dy * dy; if (dd < bd) { bd = dd; best = k; } }
    idx[y * w + x] = Math.sqrt(bd) < w * 0.17 ? best : -1;
  }
  var id = g.getImageData(0, 0, w, h), d = id.data, neutral = rgb('#4f8a56'), neutralHi = rgb('#5f9c64');
  for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
    var ii = y * w + x; if (idx[ii] === -2) continue;
    var v = idx[ii], edge = x === 0 || y === 0 || x === w - 1 || y === h - 1 || idx[ii - 1] === -2 || idx[ii + 1] === -2 || idx[ii - w] === -2 || idx[ii + w] === -2, col;
    var bl = BAYER[(y & 3) * 4 + (x & 3)], gradl = 16 * (1 - (x / w * 0.5 + y / h * 0.5));
    if (edge) col = rgb('#0c2a18');
    else if (v >= 0 && mk2[v][2]) {
      var oc = mk2[v][2], border = (idx[ii + 1] !== v && idx[ii + 1] !== -2) || (idx[ii + w] !== v && idx[ii + w] !== -2) || (idx[ii - 1] !== v && idx[ii - 1] !== -2) || (idx[ii - w] !== v && idx[ii - w] !== -2);
      col = border ? rgb('#101820') : bl < gradl * 0.5 ? rgb(lit(oc, 0.22)) : (bl > 12 ? rgb(sh(oc, 0.82)) : rgb(oc));
    } else col = bl < gradl * 0.4 ? neutralHi : neutral;
    d[ii * 4] = col[0]; d[ii * 4 + 1] = col[1]; d[ii * 4 + 2] = col[2]; d[ii * 4 + 3] = 255;
  }
  g.putImageData(id, 0, 0);
  poly(g, '#12286e', LAKE_MI.map(ll));
  R(g, OL, 0, 0, w, 2); R(g, OL, 0, h - 2, w, 2); R(g, OL, 0, 0, 2, h); R(g, OL, w - 2, 0, 2, h); R(g, '#5a7ad0', 2, 2, w - 4, 1); R(g, '#5a7ad0', 2, 2, 1, h - 4); R(g, '#243a8a', 2, h - 3, w - 4, 1); R(g, '#243a8a', w - 3, 2, 1, h - 4);
  mapCache[key] = { c: m.c, pr: pr }; return mapCache[key];
}
PIX.map = function (g, x, y, w, h, regions, highlight) {
  regions = regions || []; x = rd(x); y = rd(y); w = rd(w); h = rd(h);
  var key = w + 'x' + h + ':' + regions.map(function (r) { return r.id + r.ownerColor + r.x + r.y; }).join(','), base = mapBase(w, h, regions, key);
  g.drawImage(base.c, x, y);
  var hid = highlight && (highlight.id || highlight);
  var placed = [], labels = w >= 150;
  regions.forEach(function (r) {
    var q = base.pr(r.x, r.y), px_ = x + rd(q[0]), py = y + rd(q[1]), c = r.ownerColor || '#aaaaaa', isH = hid && r.id === hid;
    if (isH) { ring(g, OL, px_, py, 11, 9, 3); ring(g, '#ffe860', px_, py, 10, 8, 1); for (var a = 0; a < 12; a++) { var an = a * Math.PI / 6 + 0.26; P(g, '#ffffff', px_ + rd(Math.cos(an) * 12), py + rd(Math.sin(an) * 10)); } }
    R(g, OL, px_ - 3, py - 4, 7, 9); R(g, OL, px_ - 4, py - 3, 9, 7); R(g, c, px_ - 3, py - 3, 7, 7); R(g, c, px_ - 2, py - 4, 5, 9); R(g, lit(c, 0.55), px_ - 3, py - 3, 3, 1); R(g, lit(c, 0.4), px_ - 3, py - 2, 1, 3); R(g, sh(c, 0.6), px_ + 1, py + 2, 3, 2); P(g, OL, px_, py);
    if (!labels) return;
    var nm = fit(String(r.name || r.id || '').toUpperCase(), 78), tw = textWidth(nm), opts = [[px_ - (tw >> 1), py + 6], [px_ - (tw >> 1), py - 14], [px_ + 7, py - 3], [px_ - tw - 7, py - 3], [px_ - (tw >> 1), py + 15], [px_ - (tw >> 1), py - 23]], pos = opts[0];
    for (var oi = 0; oi < opts.length; oi++) { var o2 = opts[oi], ok = o2[0] >= x + 2 && o2[0] + tw <= x + w - 2 && o2[1] >= y + 2 && o2[1] + 8 <= y + h - 2; for (var pi = 0; ok && pi < placed.length; pi++) { var pl = placed[pi]; if (o2[0] < pl[0] + pl[2] + 1 && o2[0] + tw + 1 > pl[0] && o2[1] < pl[1] + 9 && o2[1] + 9 > pl[1]) ok = false; } if (ok) { pos = o2; break; } }
    placed.push([pos[0], pos[1], tw]); text(g, nm, pos[0], pos[1], { color: isH ? '#ffe860' : '#ffffff', shadow: null, outline: OL });
  });
};

/* ------------------------------------------------------------------ icons (10x10) */
var IP = { k: OL, w: '#ffffff', W: '#d8dcec', s: '#9aa2c0', S: '#5a6280', r: '#e8303c', R: '#9a1424', o: '#ff8a1c', y: '#ffd828', Y: '#b08810', g: '#38c850', G: '#167a30', b: '#3a68f0', B: '#1a3aa0', c: '#38d8f0', p: '#ff7ab0', n: '#a87038', N: '#5a3414', t: '#f0c090', e: '#3a3a4a', P: '#a050e0' };
var ICONS = {
  cash: ['..........', 'kkkkkkkkkk', 'kgggggggGk', 'kgGgyygGGk', 'kgGyYgyGgk', 'kgGygYyGgk', 'kgGgyygGgk', 'kgggggggGk', 'kkkkkkkkkk', '..........'],
  belt: ['..........', '..........', 'kkkkkkkkkk', 'kNnnnnnnNk', 'kNnkkkknNk', 'kNkyyyykNk', 'kNkyYYykNk', 'kNnkyykNnk', 'kkkkkkkkkk', '..........'],
  mic: ['...kkkk...', '..kWsssk..', '..kwWssk..', '..kWsssk..', '..kssSSk..', '...kkSk...', '....kSk...', '....kSk...', '..kkkSkkk.', '..kSSSSSk.'],
  heat: ['....kk....', '...kWWk...', '...kWrk...', '...kWrk...', '...kWrk...', '...kWrk...', '..kWrrrk..', '..krrrrk..', '..krrrRk..', '...kkkk...'],
  injury: ['..kkkkkk..', '.kwwrrwwk.', '.kwwrrwwk.', '.krrrrrrk.', '.krrrrrrk.', '.kwwrrwwk.', '.kwwrrwwk.', '..kkkkkk..', '..........', '..........'],
  star: ['....kk....', '...kyyk...', '...kyyk...', 'kkkkyyykkk', 'kyyyyywyYk', '.kyyywyYk.', '..kyyyYk..', '..kyyYYk..', '.kyYkkYYk.', '.kkk..kkk.'],
  calendar: ['.k.kkkk.k.', 'kkkkkkkkkk', 'krrrrrrrrk', 'kwwwwwwwwk', 'kwSwSwSwwk', 'kwwwwwwwwk', 'kwSwSwrrwk', 'kwwwwwwwwk', 'kkkkkkkkkk', '..........'],
  tv: ['..k....k..', '...k..k...', '.kkkkkkkk.', 'kSSSSSSSSk', 'kScccccsSk', 'kScbbbbcSk', 'kScbbbbcSk', 'kScccccsSk', 'kSSSSSyySk', '.kkkkkkkk.'],
  bus: ['.kkkkkkkk.', 'kyyyyyyyyk', 'kycckcckyk', 'kycckcckyk', 'kyyyyyyyyk', 'kkkkkkkkkk', 'kyyyyyyyyk', '.kkk..kkk.', '.kek..kek.', '..kk..kk..'],
  contract: ['.kkkkkkk..', '.kwwwwwwk.', '.kwssssWk.', '.kwwwwwwk.', '.kwssssWk.', '.kwwwwwwk.', '.kwsssrrk.', '.kwwwwrRk.', '.kwwwwwwk.', '.kkkkkkkk.'],
  skull: ['..kkkkkk..', '.kwwwwwwk.', 'kwwwwwwwwk', 'kwkkwwkkwk', 'kwkkwwkkwk', 'kwwwkkwwwk', '.kwwwwwwk.', '..kwkwkwk.', '..kkkkkkk.', '..........'],
  handcuffs: ['..........', '.kkkk.....', 'kWsssk....', 'ksk.ksk.kk', 'ksk.ksk.ks', 'kWssskk.ks', '.kkkk.kksk', '.....kWssk', '......kkk.', '..........'],
  pill: ['..........', '......kkkk', '.....krrWk', '....krrrWk', '...krrrWk.', '..kwwrWk..', '.kwwwWk...', 'kwwwWk....', 'kwwWk.....', '.kkk......'],
  syringe: ['.......kk.', '......kyyk', '..k..kWWk.', '..kkkWwWk.', '...kWWWk..', '..kWwWk...', '.kWWWk....', 'kskWk.....', 'ksk.......', 'kk........'],
  bottle: ['....kk....', '....kk....', '...kggk...', '...kggk...', '..kgggGk..', '..kgwwgGk.', '..kgwygGk.', '..kgwwgGk.', '..kgggGGk.', '...kkkkk..'],
  phone: ['.kkkkkkkk.', 'kssssssssk', 'kskkkkkksk', 'kkk....kkk', '.kkkkkkkk.', 'kBBBBBBBBk', 'kBkWWWWkBk', 'kBkWkkWkBk', 'kBBBBBBBBk', '.kkkkkkkk.'],
  trophy: ['kk.kkkk.kk', 'kykkyyykky', '.kkyyyyyk.', '..kyywYyk.', '..kyyyYyk.', '...kyyYk..', '....kYk...', '....kYk...', '...kyyYk..', '..kkkkkkk.'],
  fedora: ['..........', '...kkkk...', '..kNNNNk..', '..kNnnNk..', '.kRRRRRRk.', 'kkNNNNNNkk', 'kNnnnnnnNk', '.kkkkkkkk.', '..........', '..........'],
  dice: ['.kkkkkkkk.', 'kwwwwwwwWk', 'kwkkwwkkWk', 'kwkkwwkkWk', 'kwwwkkwwWk', 'kwwwkkwwWk', 'kwkkwwkkWk', 'kwkkwwkkWk', 'kWWWWWWWWk', '.kkkkkkkk.'],
  knife: ['.......kk.', '......kWsk', '.....kWWsk', '....kWWsk.', '...kWWsk..', '..kWWsk...', '.kkWsk....', 'kNNkk.....', 'kNNk......', '.kk.......'],
  fire: ['....k.....', '...kok....', '...kook.k.', '..kooyok..', '.kooyyook.', '.kooyyyok.', 'kooyywyyok', 'kooyywyyok', '.kooyyyok.', '..kkkkkk..'],
  gavel: ['.kkkkkk...', 'kNnnnnNk..', 'kNnnnnNk..', '.kkkNkk...', '....kNk...', '.....kNk..', '......kNk.', '.......kNk', '.kkkkkkkkk', '.kNNNNNNk.'],
  camera: ['...kkkk...', 'kkkkkkkkkk', 'kSSSSSSSyk', 'kSSkkkkSSk', 'kSkWccWkSk', 'kSkcbbckSk', 'kSkWccWkSk', 'kSSkkkkSSk', 'kkkkkkkkkk', '..........'],
  newspaper: ['kkkkkkkkkk', 'kwwwwwwwwk', 'kwkkkkkkwk', 'kwwwwwwwwk', 'kwssswsssk', 'kwwwwwwwwk', 'kwssswsssk', 'kwwwwwwwwk', 'kwssswsssk', 'kkkkkkkkkk'],
  arrowUp: ['....kk....', '...kggk...', '..kgggGk..', '.kgggggGk.', 'kkkgggGkkk', '...kggGk..', '...kggGk..', '...kggGk..', '...kggGk..', '...kkkkk..'],
  arrowDown: ['...kkkkk..', '...krrRk..', '...krrRk..', '...krrRk..', '...krrRk..', 'kkkkrrRkkk', '.krrrrrRk.', '..krrrRk..', '...krRk...', '....kk....']
};
PIX.icon = function (g, name, x, y) { var ic = ICONS[name]; if (!ic) { R(g, OL, x, y, 10, 10); R(g, '#ff40c0', x + 1, y + 1, 8, 8); return; } px(g, ic, rd(x), rd(y), IP); };
PIX.icon.names = Object.keys(ICONS);

/* ------------------------------------------------------------------ CSS 9-slice images */
var cssCache = null;
PIX.css = function () {
  if (cssCache) return cssCache;
  function mkImg(w, h, fn) { var m = mk(w, h); fn(m.g, w, h); return m.c.toDataURL('image/png'); }
  var panel = mkImg(24, 24, function (g, w, h) { cr(g, OL, 0, 0, w, h); cr(g, '#0a1450', 1, 1, w - 2, h - 2); R(g, '#9ab8ff', 2, 1, w - 4, 1); R(g, '#9ab8ff', 1, 2, 1, h - 4); cr(g, '#3a5ccc', 2, 2, w - 4, h - 4); R(g, '#6a8cf0', 3, 2, w - 6, 1); cr(g, '#f8d838', 3, 3, w - 6, h - 6); R(g, '#17287a', 4, 4, w - 8, h - 8); R(g, '#0f1c5c', 4, 4, w - 8, 1); P(g, '#ffffff', 2, 2); P(g, '#ffffff', w - 3, 2); P(g, '#0a1450', 2, h - 3); P(g, '#0a1450', w - 3, h - 3); });
  function btn(base, edge) { return mkImg(18, 18, function (g, w, h) { cr(g, OL, 0, 0, w, h); cr(g, sh(base, 0.45), 1, 1, w - 2, h - 2); R(g, lit(base, 0.55), 2, 1, w - 4, 1); R(g, lit(base, 0.4), 1, 2, 1, h - 4); cr(g, base, 2, 2, w - 4, h - 4); R(g, lit(base, 0.35), 3, 2, w - 6, 1); R(g, edge, 3, 3, w - 6, 1); R(g, edge, 3, h - 4, w - 6, 1); R(g, sh(base, 0.8), 3, 4, w - 6, h - 8); R(g, base, 3, 4, w - 6, h - 9); }); }
  cssCache = { panel: panel, button: btn('#2a46b8', '#6a8cf0'), buttonHot: btn('#e8a818', '#fff0a0'), panelSlice: 8, panelSize: 24, buttonSlice: 6, buttonSize: 18 };
  return cssCache;
};
})();
