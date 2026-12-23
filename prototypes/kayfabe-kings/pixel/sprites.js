// PROTOTYPE - NOT FOR PRODUCTION
// Kayfabe Kings v2 - PIX sprite part: skeletal rig -> software pixel rasteriser -> palette quantise/dither -> outline.
// Original designs only. Adds sprite-part keys to window.PIX (the stage agent adds the stage part).
window.PIX = window.PIX || {};
(function () {
'use strict';
var PIX = window.PIX;
var CW = 192, CH = 192, OX = 96, OY = 150, PIV = 48, PC = 96;      // work buffer, floor anchor, rotation pivot height
var D2R = Math.PI / 180, ROT_STEP = 15 * D2R;
var BASEH = 96;                                              // px height of a look.height 1.0 standing figure

// ---------------------------------------------------------------- colour
function hex2rgb(h) {
  h = String(h || '#888888'); if (h.charAt(0) === '#') h = h.slice(1);
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  var n = parseInt(h, 16); if (isNaN(n)) n = 0x888888;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function rgb2hsv(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  var mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, h = 0;
  if (d > 0) { if (mx === r) h = ((g - b) / d) % 6; else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4; h *= 60; if (h < 0) h += 360; }
  return [h, mx ? d / mx : 0, mx];
}
function hsv2rgb(h, s, v) {
  h = ((h % 360) + 360) % 360; var c = v * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = v - c, r, g, b;
  if (h < 60) { r = c; g = x; b = 0; } else if (h < 120) { r = x; g = c; b = 0; } else if (h < 180) { r = 0; g = c; b = x; }
  else if (h < 240) { r = 0; g = x; b = c; } else if (h < 300) { r = x; g = 0; b = c; } else { r = c; g = 0; b = x; }
  return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
}
function pack(c) { return ((255 << 24) | (c[2] << 16) | (c[1] << 8) | c[0]) >>> 0; }
function toward(h, target, k) { var d = ((target - h + 540) % 360) - 180; return h + d * k; }
// 9-tone volumetric ramp (+ outline tone): index 0 = outline, 1..9 = dark..light, base colour at index 6
function ramp(hex, o) {
  o = o || {};
  var c = hex2rgb(hex), hv = rgb2hsv(c[0], c[1], c[2]), h = hv[0], s = hv[1], v = hv[2], out = [];
  var sh = o.skin ? 352 : 288, shk = o.skin ? 0.34 : 0.3, lowV = v < 0.2;
  if (lowV) o.hl = 0.3;
  function tone(i) {   // i 0..8, base at 5
    var t = i <= 5 ? i / 5 : (i - 5) / 3, vv, ss, hh;
    if (i <= 5) { vv = v * (0.2 + 0.8 * Math.pow(t, 0.85)); ss = Math.min(1, s * (1 + 0.32 * (1 - t)) + 0.05 * (1 - t)); hh = toward(h, sh, shk * (1 - t)); if (lowV) vv = Math.max(vv, 0.07 + 0.1 * t); }
    else { var hl = o.hl || 0.55; vv = Math.min(1, v + (1 - v) * hl * t + (lowV ? 0.12 * t : 0)); ss = s * (1 - 0.5 * t * (o.skin ? 0.8 : 1)); hh = toward(h, 50, 0.2 * t); }
    return pack(hsv2rgb(hh, ss, vv));
  }
  out.push(pack(hsv2rgb(toward(h, 300, 0.4), Math.min(1, s + 0.1), Math.max(0.08, v * 0.16))));
  for (var i = 0; i < 9; i++) out.push(tone(i));
  return out;
}
function flashRamp() { var o = [pack([40, 24, 48])], i; for (i = 0; i < 9; i++) o.push(pack([170 + i * 9, 176 + i * 8, 230 + i * 3])); o[9] = pack([255, 255, 255]); o[8] = pack([255, 250, 255]); return o; }
var SPEC = [0, 0.6, 0.3, 0.5, 0.4, 0.35, 0.3, 0.1, 0.4, 0.4, 0.1, 0.7, 0.3, 0.3, 0.3, 0.9, 0.3, 0.8, 0.15, 0.1, 0.1, 0.6, 0.05, 0.3, 0.45];
var SPECW = [0, 0, 0, 1, 1, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];

var MT = { NONE: 0, SKIN: 1, HAIR: 2, GEAR: 3, GEAR2: 4, BOOT: 5, PAD: 6, TAPE: 7, MASKA: 8, MASKB: 9, WHITE: 10, BLOOD: 11, PAINT: 12, PAINT2: 13, ACC: 14, GOLD: 15, TATT: 16, STEEL: 17, WOOD: 18, INK: 19, BEARD: 20, GREEN: 21, SHIRT: 22, LEATHER: 23, LIP: 24, NMAT: 25 };

var palCache = {};
function lookKey(look) {
  var m = look.mask;
  return [look.body, look.height, look.skin, look.hair, look.hairColor, look.beard, m ? (m.color + m.color2 + m.style) : '-', look.facepaint, look.gear,
    look.gearColor, look.gearColor2, look.pattern, look.boots, look.kneepads, look.wristtape, look.acc, look.tattoo, look.scars ? 1 : 0, look.chesthair ? 1 : 0].join('|');
}
function rgbDist(a, b) { var x = hex2rgb(a), y = hex2rgb(b); return Math.abs(x[0] - y[0]) + Math.abs(x[1] - y[1]) + Math.abs(x[2] - y[2]); }
function accColor(look) {
  switch (look.acc) {
    case 'cowboyhat': return '#8a5a30'; case 'fedora': return '#4a3a38'; case 'tophat': return '#1c1a24'; case 'helmet': return '#6a7858';
    case 'sunglasses': return '#101018'; case 'eyepatch': return '#101018'; case 'dogcollar': return '#e8e8f0'; case 'feathers': return look.gearColor || '#d02020';
    case 'glove': return look.gearColor2 || '#f0f0f0'; case 'chain': return '#e8b820';
    default: return look.gearColor2 || look.gearColor || '#d02020';
  }
}
function getPal(look, flash) {
  var key = (flash ? 'F' : 'N') + lookKey(look);
  var p = palCache[key]; if (p) return p;
  var R = [];
  var skin = look.skin || '#e0a878';
  var fp = look.facepaint, mk = look.mask || {};
  var gc = look.gearColor || '#1040c0', gc2 = look.gearColor2 || '#f0f0f0';
  var paint = '#d02828', paint2 = '#f4f0e8';
  if (fp === 'warpaint' || fp === 'stripes' || fp === 'star') { paint = gc; paint2 = gc2; if (rgbDist(paint, skin) < 70) paint = '#d02828'; }
  else if (fp === 'skull') { paint = '#f0ece0'; paint2 = '#1a1020'; }
  else if (fp === 'demon') { paint = '#c81818'; paint2 = '#1a1020'; }
  else if (fp === 'clown') { paint = '#f4f0e8'; paint2 = '#e02030'; }
  var def = {};
  def[MT.SKIN] = skin; def[MT.HAIR] = look.hairColor || '#3a2410'; def[MT.GEAR] = gc; def[MT.GEAR2] = gc2;
  def[MT.BOOT] = look.boots || '#202020'; def[MT.PAD] = look.kneepads || '#202020'; def[MT.TAPE] = look.wristtape || '#f0f0f0';
  def[MT.MASKA] = mk.color || '#c02020'; def[MT.MASKB] = mk.color2 || '#f0d020'; def[MT.WHITE] = '#eceaf4'; def[MT.BLOOD] = '#c8101c';
  def[MT.PAINT] = paint; def[MT.PAINT2] = paint2; def[MT.ACC] = accColor(look); def[MT.GOLD] = '#e8b020';
  def[MT.TATT] = '#46407c'; def[MT.STEEL] = '#8c98ac'; def[MT.WOOD] = '#8a5a2c'; def[MT.INK] = '#241a30'; def[MT.BEARD] = look.hairColor || '#3a2410';
  def[MT.GREEN] = '#2c9a48'; def[MT.SHIRT] = '#eceaf4'; def[MT.LEATHER] = '#74441c'; def[MT.LIP] = '#b8505a';
  var fr = flash ? flashRamp() : null;
  for (var i = 0; i < MT.NMAT; i++) {
    if (i === 0) { R.push(null); continue; }
    if (flash) { R.push(fr); continue; }
    var o = null;
    if (i === MT.WHITE || i === MT.SHIRT) o = { hl: 0.95 };
    if (i === MT.SKIN || i === MT.LIP) o = { skin: true, hl: 0.5 };
    R.push(ramp(def[i] || '#888888', o));
  }
  if (!flash) {   // whites get cool shadows
    var wc = [[70, 66, 112], [92, 88, 140], [122, 120, 170], [156, 156, 200], [190, 190, 224], [214, 214, 236], [232, 232, 246], [246, 246, 252], [255, 255, 255]];
    for (var q = 0; q < 9; q++) R[MT.WHITE][q + 1] = pack(wc[q]);
    R[MT.SHIRT] = R[MT.WHITE].slice();
  }
  palCache[key] = R; return R;
}

// ---------------------------------------------------------------- software rasteriser (normal buffer, lit at finish())
var M = new Uint8Array(CW * CH), NXb = new Float32Array(CW * CH), NYb = new Float32Array(CW * CH), NZb = new Float32Array(CW * CH);
var FL = new Float32Array(CW * CH), AOb = new Float32Array(CW * CH), ZB = new Uint8Array(CW * CH), GB = new Uint8Array(CW * CH);
var zc = 0, bx0 = 999, by0 = 999, bx1 = -1, by1 = -1, PN = [0, 0, 1, 0];
var LKx = -0.5, LKy = -0.62, LKz = 0.6; (function () { var l = Math.sqrt(LKx * LKx + LKy * LKy + LKz * LKz); LKx /= l; LKy /= l; LKz /= l; })();
var HX = LKx, HY = LKy, HZ = LKz + 1; (function () { var l = Math.sqrt(HX * HX + HY * HY + HZ * HZ); HX /= l; HY /= l; HZ /= l; })();
function clearBuf() { M.fill(0); ZB.fill(0); GB.fill(0); AOb.fill(0); FL.fill(-9); zc = 0; bx0 = 999; by0 = 999; bx1 = -1; by1 = -1; }
function N3(nx, ny, nz, ao) { var l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; PN[0] = nx / l; PN[1] = ny / l; PN[2] = nz / l; PN[3] = ao || 0; return null; }
function box(x, y) { if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y; }
function putN(x, y, mat, nx, ny, nz, g, z, ao) {
  if (x < 0 || y < 0 || x >= CW || y >= CH) return;
  var i = y * CW + x; M[i] = mat; NXb[i] = nx; NYb[i] = ny; NZb[i] = nz; FL[i] = -9; AOb[i] = ao || 0; GB[i] = g; ZB[i] = z; box(x, y);
}
function putF(x, y, mat, l, g, z) {
  if (x < 0 || y < 0 || x >= CW || y >= CH) return;
  var i = y * CW + x; M[i] = mat; FL[i] = l; AOb[i] = 0; GB[i] = g; ZB[i] = z; box(x, y);
}
// tapered capsule, cylinder normals. o: {bulge,bpos,flat,dk,lt,nocap}
function limb(ax, ay, bx, by, ra, rb, mat, g, o) {
  o = o || {}; var z = ++zc;
  var rm = Math.max(ra, rb) + (o.bulge > 0 ? o.bulge : 0) + 1;
  var x0 = Math.floor(Math.min(ax, bx) - rm), x1 = Math.ceil(Math.max(ax, bx) + rm), y0 = Math.floor(Math.min(ay, by) - rm), y1 = Math.ceil(Math.max(ay, by) + rm);
  var dx = bx - ax, dy = by - ay, len2 = dx * dx + dy * dy || 1e-6, bul = o.bulge || 0, bp = o.bpos === undefined ? 0.5 : o.bpos, ao = (o.dk || 0) - (o.lt || 0);
  for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) {
    var qx = x + 0.5 - ax, qy = y + 0.5 - ay;
    var t = (qx * dx + qy * dy) / len2, tc = t < 0 ? 0 : t > 1 ? 1 : t;
    if (o.nocap && (t < 0 || t > 1)) continue;
    var r = ra + (rb - ra) * tc;
    if (bul) { var w = tc < bp ? tc / bp : (1 - tc) / (1 - bp); r += bul * Math.sin(w * Math.PI * 0.5); }
    var ex = qx - dx * tc, ey = qy - dy * tc, d2 = ex * ex + ey * ey;
    if (d2 > r * r) continue;
    if (o.flat !== undefined) putF(x, y, mat, o.flat, g, z);
    else { var nx = ex / r, ny = ey / r; putN(x, y, mat, nx, ny, Math.sqrt(Math.max(0.0, 1 - nx * nx - ny * ny)), g, z, ao); }
  }
}
function ell(cx, cy, rx, ry, mat, g, o) {
  o = o || {}; var z = ++zc, ang = o.ang || 0, ca = Math.cos(ang), sa = Math.sin(ang), rm = Math.max(rx, ry) + 1, ao = (o.dk || 0) - (o.lt || 0);
  for (var y = Math.floor(cy - rm); y <= Math.ceil(cy + rm); y++) for (var x = Math.floor(cx - rm); x <= Math.ceil(cx + rm); x++) {
    var qx = x + 0.5 - cx, qy = y + 0.5 - cy, u = qx * ca + qy * sa, v = -qx * sa + qy * ca;
    var lx = u / rx, ly = v / ry, d = lx * lx + ly * ly; if (d > 1) continue;
    if (o.flat !== undefined) { putF(x, y, mat, o.flat, g, z); continue; }
    var nz = Math.sqrt(1 - d), sx = lx * ca - ly * sa, sy = lx * sa + ly * ca;
    putN(x, y, mat, sx, sy, nz, g, z, ao);
  }
}
// polygon: shade = number (forced L) | function(x,y) -> number (forced) or null (normal in PN)
function poly(p, mat, g, shade, ck) {
  var z = ++zc, n = p.length >> 1, miny = 1e9, maxy = -1e9, i;
  for (i = 0; i < n; i++) { if (p[2 * i + 1] < miny) miny = p[2 * i + 1]; if (p[2 * i + 1] > maxy) maxy = p[2 * i + 1]; }
  var xs = [];
  for (var y = Math.floor(miny); y <= Math.ceil(maxy); y++) {
    var yc = y + 0.5; xs.length = 0;
    for (i = 0; i < n; i++) {
      var j = (i + 1) % n, ax = p[2 * i], ay = p[2 * i + 1], bx = p[2 * j], by = p[2 * j + 1];
      if ((ay <= yc && by > yc) || (by <= yc && ay > yc)) xs.push(ax + (yc - ay) / (by - ay) * (bx - ax));
    }
    xs.sort(function (a, b) { return a - b; });
    for (i = 0; i + 1 < xs.length; i += 2) {
      for (var x = Math.round(xs[i]); x < Math.round(xs[i + 1]); x++) {
        if (ck && ((x + y) & 1)) continue;
        var l = typeof shade === 'function' ? shade(x + 0.5, yc) : (shade === undefined ? 0.6 : shade);
        if (l === null) putN(x, y, mat, PN[0], PN[1], PN[2], g, z, PN[3]); else putF(x, y, mat, l, g, z);
      }
    }
  }
}
// overlays: l = number (forced tone) | null (keep the lit volume, recolour only)
function ovPix(x, y, mat, l, cg) {
  x = Math.floor(x); y = Math.floor(y); if (x < 0 || y < 0 || x >= CW || y >= CH) return;
  var i = y * CW + x; if (!M[i]) return; if (cg && GB[i] !== cg) return; M[i] = mat; if (l !== null && l !== undefined) FL[i] = l;
}
function ovLimb(ax, ay, bx, by, ra, rb, mat, l, cg) {
  var rm = Math.max(ra, rb) + 1, dx = bx - ax, dy = by - ay, len2 = dx * dx + dy * dy || 1e-6;
  for (var y = Math.floor(Math.min(ay, by) - rm); y <= Math.ceil(Math.max(ay, by) + rm); y++) for (var x = Math.floor(Math.min(ax, bx) - rm); x <= Math.ceil(Math.max(ax, bx) + rm); x++) {
    var qx = x + 0.5 - ax, qy = y + 0.5 - ay, t = (qx * dx + qy * dy) / len2, tc = t < 0 ? 0 : t > 1 ? 1 : t, r = ra + (rb - ra) * tc;
    var ex = qx - dx * tc, ey = qy - dy * tc; if (ex * ex + ey * ey > r * r) continue;
    ovPix(x, y, mat, l, cg);
  }
}
function ovEll(cx, cy, rx, ry, mat, l, cg) {
  for (var y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry + 1); y++) for (var x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x++) {
    var u = (x + 0.5 - cx) / rx, v = (y + 0.5 - cy) / ry; if (u * u + v * v <= 1) ovPix(x, y, mat, l, cg);
  }
}
function ovPoly(p, mat, l, cg, ck) {
  var n = p.length >> 1, miny = 1e9, maxy = -1e9, i; for (i = 0; i < n; i++) { if (p[2 * i + 1] < miny) miny = p[2 * i + 1]; if (p[2 * i + 1] > maxy) maxy = p[2 * i + 1]; }
  var xs = [];
  for (var y = Math.floor(miny); y <= Math.ceil(maxy); y++) {
    var yc = y + 0.5; xs.length = 0;
    for (i = 0; i < n; i++) { var j = (i + 1) % n, ax = p[2 * i], ay = p[2 * i + 1], bx = p[2 * j], by = p[2 * j + 1]; if ((ay <= yc && by > yc) || (by <= yc && ay > yc)) xs.push(ax + (yc - ay) / (by - ay) * (bx - ax)); }
    xs.sort(function (a, b) { return a - b; });
    for (i = 0; i + 1 < xs.length; i += 2) for (var x = Math.round(xs[i]); x < Math.round(xs[i + 1]); x++) { if (ck && ((x + y) & 1)) continue; ovPix(x, y, mat, typeof l === 'function' ? l(x + 0.5, yc) : l, cg); }
  }
}
function ovWhere(mat, fromMat, cg, fn) {
  for (var y = by0; y <= by1; y++) for (var x = bx0; x <= bx1; x++) {
    var i = y * CW + x; if (M[i] === fromMat && (!cg || GB[i] === cg) && fn(x, y, i)) M[i] = mat;
  }
}
// volume bump: tilt normals inside an ellipsoid (muscle belly) and shade its rim (crease)
function bump(cx, cy, rx, ry, ang, str, cg, ao) {
  var ca = Math.cos(ang), sa = Math.sin(ang), rm = Math.max(rx, ry) + 1;
  for (var y = Math.floor(cy - rm); y <= Math.ceil(cy + rm); y++) for (var x = Math.floor(cx - rm); x <= Math.ceil(cx + rm); x++) {
    if (x < 0 || y < 0 || x >= CW || y >= CH) continue;
    var i = y * CW + x; if (!M[i] || FL[i] > -5) continue; if (cg && GB[i] !== cg) continue;
    var qx = x + 0.5 - cx, qy = y + 0.5 - cy, u = (qx * ca + qy * sa) / rx, v = (-qx * sa + qy * ca) / ry, d = u * u + v * v; if (d >= 1) continue;
    var bxs = u * ca - v * sa, bys = u * sa + v * ca, nx = NXb[i] + str * bxs, ny = NYb[i] + str * bys, nz = NZb[i], l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    NXb[i] = nx / l; NYb[i] = ny / l; NZb[i] = nz / l;
    if (ao) { var rr = Math.sqrt(d); if (rr > 0.55) AOb[i] += ao * ((rr - 0.55) / 0.45); }
  }
}
function aoLine(ax, ay, bx, by, w, amt, cg) {
  var dx = bx - ax, dy = by - ay, len2 = dx * dx + dy * dy || 1e-6;
  for (var y = Math.floor(Math.min(ay, by) - w - 1); y <= Math.ceil(Math.max(ay, by) + w + 1); y++) for (var x = Math.floor(Math.min(ax, bx) - w - 1); x <= Math.ceil(Math.max(ax, bx) + w + 1); x++) {
    if (x < 0 || y < 0 || x >= CW || y >= CH) continue; var i = y * CW + x; if (!M[i]) continue; if (cg && GB[i] !== cg) continue;
    var qx = x + 0.5 - ax, qy = y + 0.5 - ay, t = (qx * dx + qy * dy) / len2; t = t < 0 ? 0 : t > 1 ? 1 : t;
    var ex = qx - dx * t, ey = qy - dy * t, d = Math.sqrt(ex * ex + ey * ey); if (d < w) AOb[i] += amt * (1 - d / w);
  }
}
function aoEll(cx, cy, rx, ry, amt, cg) {
  for (var y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry + 1); y++) for (var x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x++) {
    if (x < 0 || y < 0 || x >= CW || y >= CH) continue; var i = y * CW + x; if (!M[i]) continue; if (cg && GB[i] !== cg) continue;
    var u = (x + 0.5 - cx) / rx, v = (y + 0.5 - cy) / ry, d = u * u + v * v; if (d < 1) AOb[i] += amt * (1 - d);
  }
}

// ---------------------------------------------------------------- finalise: light, quantise to 9 tones, selective outline
var BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
for (var bi = 0; bi < 16; bi++) BAY[bi] = (BAY[bi] + 0.5) / 16;
function finish(pal, facing) {
  var x, y, i;
  if (bx1 < 0) { var c0 = document.createElement('canvas'); c0.width = 4; c0.height = 4; return { canvas: c0, ox: 94, oy: 148, w: 4, h: 4 }; }
  var w = bx1 - bx0 + 3, h = by1 - by0 + 3, ox = bx0 - 1, oy = by0 - 1;
  // contact shadow where a part passes in front of another (no black interior lines)
  for (y = by0; y <= by1; y++) for (x = bx0; x <= bx1; x++) {
    i = y * CW + x; if (!M[i]) continue;
    var gi = GB[i], zi = ZB[i], n, hit = 0;
    n = i - 1; if (M[n] && GB[n] !== gi && ZB[n] > zi) hit++;
    n = i + 1; if (M[n] && GB[n] !== gi && ZB[n] > zi) hit++;
    n = i - CW; if (M[n] && GB[n] !== gi && ZB[n] > zi) hit++;
    n = i + CW; if (M[n] && GB[n] !== gi && ZB[n] > zi) hit++;
    if (hit) AOb[i] += 0.3 + 0.08 * hit;
  }
  var out = new Uint32Array(w * h);
  for (y = by0; y <= by1; y++) for (x = bx0; x <= bx1; x++) {
    i = y * CW + x; var m = M[i]; if (!m) continue;
    var L = FL[i];
    if (L < -5) {
      var nx = NXb[i], ny = NYb[i], nz = NZb[i], key = nx * LKx + ny * LKy + nz * LKz; if (key < 0) key = 0;
      L = 0.13 + 0.66 * key;
      var ed = 1 - nz, rim = ed * ed * (nx * 0.75 + ny * 0.45); if (rim > 0) L += rim * 0.5;
      var sp = SPEC[m]; if (sp) { var hh = nx * HX + ny * HY + nz * HZ; if (hh > 0) L += Math.pow(hh, SPECW[m] ? 11 : 30) * sp * (SPECW[m] ? 0.45 : 0.75); }
      L -= AOb[i];
    }
    var v = (L < 0 ? 0 : L > 0.999 ? 0.999 : L) * 9, b = Math.floor(v), f = v - b, t;
    if (f < 0.34) t = b; else if (f > 0.66) t = b + 1; else t = ((f - 0.34) / 0.32 > BAY[((y & 3) << 2) + (x & 3)]) ? b + 1 : b;
    if (t > 8) t = 8;
    out[(y - oy) * w + (x - ox)] = pal[m][t + 1];
  }
  var res = out.slice();
  for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
    i = y * w + x; if (out[i]) continue;
    var cx = x + ox, cy = y + oy, nm = 0, lit = false;
    if (x > 0 && out[i - 1]) nm = M[cy * CW + cx - 1]; else if (y > 0 && out[i - w]) nm = M[(cy - 1) * CW + cx]; else if (x < w - 1 && out[i + 1]) { nm = M[cy * CW + cx + 1]; lit = true; } else if (y < h - 1 && out[i + w]) { nm = M[(cy + 1) * CW + cx]; lit = true; }
    if (nm) res[i] = lit ? pal[nm][3] : pal[nm][0];
  }
  var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  var g = cv.getContext('2d'), id = g.createImageData(w, h), d32 = new Uint32Array(id.data.buffer);
  if (facing < 0) { for (y = 0; y < h; y++) for (x = 0; x < w; x++) d32[y * w + x] = res[y * w + (w - 1 - x)]; }
  else d32.set(res);
  g.putImageData(id, 0, 0);
  return { canvas: cv, ox: ox, oy: oy, w: w, h: h };
}

// ---------------------------------------------------------------- bodies
var BODIES = {
  lean:   { sw: 10.8, ch: 9.4, wa: 6.2, hp: 6.8, ua: 3.0, fa: 2.5, th: 4.4, ca: 3.1, nk: 2.4, hs: 0.98, leg: 1.03, tor: 1.0, arm: 1.03, bel: 0, pec: 0.6, mus: 0.35 },
  muscle: { sw: 13.4, ch: 11.8, wa: 7.2, hp: 7.6, ua: 3.6, fa: 2.9, th: 5.1, ca: 3.6, nk: 3.1, hs: 1.0, leg: 1.0, tor: 1.0, arm: 1.0, bel: 0, pec: 1.0, mus: 0.8 },
  heavy:  { sw: 14.0, ch: 13.0, wa: 11.2, hp: 10.2, ua: 4.0, fa: 3.3, th: 5.9, ca: 4.1, nk: 3.8, hs: 1.0, leg: 0.94, tor: 1.0, arm: 0.98, bel: 2.8, pec: 0.7, mus: 0.5 },
  giant:  { sw: 15.4, ch: 13.4, wa: 9.6, hp: 9.0, ua: 4.3, fa: 3.5, th: 5.9, ca: 4.2, nk: 4.0, hs: 0.9, leg: 1.04, tor: 1.05, arm: 1.06, bel: 1.0, pec: 1.0, mus: 0.7 },
  stocky: { sw: 13.6, ch: 12.2, wa: 9.2, hp: 8.8, ua: 3.8, fa: 3.1, th: 5.5, ca: 4.0, nk: 3.6, hs: 1.03, leg: 0.84, tor: 1.05, arm: 0.96, bel: 1.0, pec: 0.9, mus: 0.7 },
  fat:    { sw: 12.8, ch: 12.8, wa: 14.4, hp: 11.8, ua: 4.1, fa: 3.4, th: 6.3, ca: 4.3, nk: 4.0, hs: 1.0, leg: 0.9, tor: 1.0, arm: 0.95, bel: 4.8, pec: 0.3, mus: 0.2 },
  wiry:   { sw: 9.8, ch: 8.4, wa: 5.5, hp: 6.0, ua: 2.6, fa: 2.25, th: 3.7, ca: 2.8, nk: 2.1, hs: 1.0, leg: 1.09, tor: 1.03, arm: 1.12, bel: 0, pec: 0.3, mus: 0.15 },
  roided: { sw: 17.2, ch: 14.2, wa: 7.4, hp: 8.2, ua: 4.9, fa: 3.8, th: 6.5, ca: 4.5, nk: 4.4, hs: 0.88, leg: 0.98, tor: 1.03, arm: 1.0, bel: 0, pec: 1.35, mus: 1.0 },
  female: { sw: 8.8, ch: 7.8, wa: 5.5, hp: 7.4, ua: 2.6, fa: 2.15, th: 4.5, ca: 3.1, nk: 2.2, hs: 0.98, leg: 1.07, tor: 0.96, arm: 0.98, bel: 0, pec: 0.5, mus: 0.3 }
};
(function () { var m = { sw: 0.8, ch: 0.82, wa: 0.9, hp: 0.9, ua: 0.92, fa: 0.92, th: 0.9, ca: 0.92 }; for (var k in BODIES) { var b = BODIES[k]; for (var f in m) b[f] *= m[f]; } })();
function dirv(a) { a *= D2R; return { x: Math.sin(a), y: Math.cos(a) }; }
function upv(a) { a *= D2R; return { x: Math.sin(a), y: -Math.cos(a) }; }
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

var DEFP = { x: 0, y: 0, sp: 4, hd: null, pt: null, fa: [10, 40], ba: [-6, 35], fl: [8, 8], bl: [-8, 8], fp: 0, bp: 0, g: 'feet', ex: 'n', fh: 'f', bh: 'f', bf: null, lf: 'f', ph: 'f', pa: null, ey: 0 };
function mkPose(o) { var p = {}; for (var k in DEFP) p[k] = DEFP[k]; for (k in o) p[k] = o[k]; return p; }

// ---- skeleton -> transformed joint set
function solve(look, B, s, P, rotq) {
  var J = {}, thL = 15.5 * B.leg * s, shL = 15 * B.leg * s, tl = 20 * B.tor * s, nl = 2.4 * s, ual = 11.5 * B.arm * s, fal = 10.5 * B.arm * s, ank = 2.9 * s;
  var spd = P.sp, sp = spd * D2R, pt = (P.pt == null ? spd * 0.55 : P.pt) * D2R;
  var sv = { x: Math.sin(sp), y: -Math.cos(sp) }, pv = { x: Math.cos(sp), y: Math.sin(sp) }, hv = { x: Math.cos(pt), y: Math.sin(pt) };
  var pel = { x: P.x * s, y: 0 };
  var N = { x: pel.x + sv.x * tl, y: pel.y + sv.y * tl };
  var ha = P.hd == null ? spd * 0.5 : P.hd, hr = 4.7 * B.hs * s, nka = (spd + ha) / 2, nu = upv(nka);
  var C = { x: N.x + nu.x * (nl + hr * 0.78), y: N.y + nu.y * (nl + hr * 0.78) };
  var arms = {}, legs = {};
  var armK = [['f', 1, P.fa], ['b', -1, P.ba]];
  for (var i = 0; i < 2; i++) {
    var k = armK[i][0], sg = armK[i][1], ar = armK[i][2];
    var S = { x: N.x + pv.x * sg * B.sw * s * 0.76 - sv.x * B.sw * s * 0.2, y: N.y + pv.y * sg * B.sw * s * 0.76 - sv.y * B.sw * s * 0.2 };
    var d1 = dirv(ar[0]), d2 = dirv(ar[0] + ar[1]);
    var E = { x: S.x + d1.x * ual, y: S.y + d1.y * ual }, W = { x: E.x + d2.x * fal, y: E.y + d2.y * fal };
    var Hd = { x: W.x + d2.x * 2.5 * s, y: W.y + d2.y * 2.5 * s };
    arms[k] = { S: S, E: E, W: W, H: Hd, ang: ar[0], flex: ar[1], fang: ar[0] + ar[1] };
  }
  var legK = [['f', 1, P.fl, P.fp], ['b', -1, P.bl, P.bp]];
  for (i = 0; i < 2; i++) {
    k = legK[i][0]; sg = legK[i][1]; var lg = legK[i][2];
    var Hp = { x: pel.x + hv.x * sg * B.hp * s * 0.7, y: pel.y + hv.y * sg * B.hp * s * 0.7 };
    var e1 = dirv(lg[0]), sa = lg[0] - lg[1], e2 = dirv(sa);
    var K = { x: Hp.x + e1.x * thL, y: Hp.y + e1.y * thL }, A = { x: K.x + e2.x * shL, y: K.y + e2.y * shL };
    var fo = sa + 90 + legK[i][3], fv = dirv(fo);
    var heel = { x: A.x - fv.x * 1.5 * s, y: A.y - fv.y * 1.5 * s }, toe = { x: A.x + fv.x * 7.4 * s, y: A.y + fv.y * 7.4 * s };
    legs[k] = { H: Hp, K: K, A: A, heel: heel, toe: toe, ang: lg[0], flex: lg[1], sang: sa };
  }
  // grounding
  var maxy = -1e9, f, p;
  if (P.g === 'feet') { for (f in legs) { maxy = Math.max(maxy, legs[f].heel.y + ank, legs[f].toe.y + ank * 0.8); } }
  else if (P.g === 'body') {
    var pts = [[pel, B.hp * s], [N, 3], [C, hr]];
    for (f in arms) pts.push([arms[f].S, B.ua * s], [arms[f].E, B.ua * s * 0.9], [arms[f].W, B.fa * s], [arms[f].H, 2.6 * s]);
    for (f in legs) pts.push([legs[f].H, B.th * s], [legs[f].K, B.th * s * 0.9], [legs[f].A, ank], [legs[f].toe, ank * 0.8], [legs[f].heel, ank]);
    for (i = 0; i < pts.length; i++) maxy = Math.max(maxy, pts[i][0].y + pts[i][1]);
  } else maxy = 0;
  var dy = -maxy + P.y * s;
  function sh(q) { q.y += dy; }
  sh(pel); sh(N); sh(C);
  for (f in arms) { sh(arms[f].S); sh(arms[f].E); sh(arms[f].W); sh(arms[f].H); }
  for (f in legs) { sh(legs[f].H); sh(legs[f].K); sh(legs[f].A); sh(legs[f].heel); sh(legs[f].toe); }
  // rotate
  var rot = rotq * ROT_STEP, cr = Math.cos(rot), sr = Math.sin(rot);
  function tf(q) {
    if (!rotq) { q.x += OX; q.y += OY; return; }
    var dx = q.x, dyy = q.y + PIV; q.x = PC + dx * cr - dyy * sr; q.y = PC + dx * sr + dyy * cr;
  }
  tf(pel); tf(N); tf(C);
  for (f in arms) { tf(arms[f].S); tf(arms[f].E); tf(arms[f].W); tf(arms[f].H); }
  for (f in legs) { tf(legs[f].H); tf(legs[f].K); tf(legs[f].A); tf(legs[f].heel); tf(legs[f].toe); }
  J.pel = pel; J.N = N; J.C = C; J.arms = arms; J.legs = legs; J.tl = tl; J.hr = hr; J.rot = rot;
  var sx = N.x - pel.x, sy = N.y - pel.y, sl = Math.sqrt(sx * sx + sy * sy) || 1;
  J.sv = { x: sx / sl, y: sy / sl }; J.pv = { x: -J.sv.y, y: J.sv.x };
  J.tl = sl;
  var cx = C.x - N.x, cy = C.y - N.y, cl = Math.sqrt(cx * cx + cy * cy) || 1;
  // head frame: tilt follows head angle in rotated space
  var hang = (ha + (rotq ? rot / D2R : 0)) * D2R; J.hu = { x: Math.sin(hang), y: -Math.cos(hang) }; J.hf = { x: -J.hu.y, y: J.hu.x };
  J.nu = { x: cx / cl, y: cy / cl };
  return J;
}

// ---------------------------------------------------------------- gear logic
function gearInfo(look) {
  var g = look.gear || 'trunks';
  var legFull = { tights: 1, longjohns: 1, overalls: 1, jeans: 1, suit: 1, tux: 1, military: 1, striped: 1, furcoat: 1 }[g];
  var armFull = { longjohns: 1, suit: 1, tux: 1, military: 1, striped: 1, furcoat: 1, robe: 1 }[g];
  var topFull = { longjohns: 1, suit: 1, tux: 1, military: 1, striped: 1, furcoat: 1, robe: 1 }[g];
  var legMat = MT.SKIN, armMat = MT.SKIN, topMat = MT.SKIN;
  if (legFull) legMat = (g === 'striped') ? MT.GEAR2 : (g === 'furcoat' ? MT.INK : MT.GEAR);
  if (armFull) armMat = (g === 'striped') ? MT.SHIRT : MT.GEAR;
  if (topFull) topMat = (g === 'striped') ? MT.SHIRT : MT.GEAR;
  if (g === 'striped') legMat = MT.INK;
  return { g: g, legFull: !!legFull, armFull: !!armFull, topFull: !!topFull, legMat: legMat, armMat: armMat, topMat: topMat };
}

// ---------------------------------------------------------------- body drawing
function torsoTable(B, s, look) {
  var rows = [[0, B.hp * 0.98], [0.12, B.wa + 0.9], [0.3, B.wa], [0.5, B.wa + (B.ch - B.wa) * 0.5], [0.68, B.ch], [0.86, B.sw * 0.98], [0.95, B.sw * (B.mus > 0.9 ? 0.88 : 0.8)], [1.02, B.nk + 2.3]];
  return rows.map(function (r) { return [r[0], r[1] * s]; });
}
function interp(tab, v) {
  if (v <= tab[0][0]) return tab[0][1]; for (var i = 1; i < tab.length; i++) if (v <= tab[i][0]) { var t = (v - tab[i - 1][0]) / (tab[i][0] - tab[i - 1][0]); return tab[i - 1][1] + (tab[i][1] - tab[i - 1][1]) * t; }
  return tab[tab.length - 1][1];
}

function drawFigure(look, B, s, P, J, blood, prop, fl, mood) {
  var gi = gearInfo(look), g = gi.g, i, k, f;
  var pel = J.pel, N = J.N, sv = J.sv, pv = J.pv, tl = J.tl;
  var ush = 0.9 * s;
  function T(u, v) { return { x: pel.x + pv.x * (u + ush) + sv.x * v * tl, y: pel.y + pv.y * (u + ush) + sv.y * v * tl }; }
  function Tp(arr) { var o = []; for (var j = 0; j < arr.length; j += 2) { var q = T(arr[j] * s, arr[j + 1]); o.push(q.x, q.y); } return o; }
  var tab = torsoTable(B, s, look);
  var belly = function (v) { return v < 0.7 ? B.bel * s * Math.max(0, v < 0.22 ? v / 0.22 : v < 0.42 ? 1 - (v - 0.22) / 0.2 * 0.2 : 0.8 * (0.7 - v) / 0.28) : 0; };
  var bust = look.body === 'female' ? function (v) { return 1.4 * s * Math.max(0, 1 - Math.abs(v - 0.64) / 0.14); } : function () { return 0; };
  function wFront(v) { return interp(tab, v) + belly(v) + bust(v); }
  function wBack(v) { return interp(tab, v); }
  var tshade = function (tmat) {
    return function (x, y) {
      var qx = x - pel.x, qy = y - pel.y, u = qx * pv.x + qy * pv.y - ush, v = (qx * sv.x + qy * sv.y) / tl;
      var hw = u > 0 ? wFront(v) : wBack(v), sx = clamp(u / Math.max(2, hw), -1, 1);
      var vv = (v - 0.5) * 0.5;
      return N3(pv.x * sx * 0.95 + sv.x * vv, pv.y * sx * 0.95 + sv.y * vv, Math.sqrt(Math.max(0.05, 1 - sx * sx * 0.85)));
    };
  };
  var ARM = { f: 4, b: 3 }, LEG = { f: 2, b: 1 };
  var legMat = gi.legMat, armMat = gi.armMat;
  var colTop = look.gearColor;

  // --- long hair behind everything
  drawHeadBack(look, B, s, J, P, fl);

  // --- legs
  function segP(A, Bq, t) { return { x: A.x + (Bq.x - A.x) * t, y: A.y + (Bq.y - A.y) * t }; }
  function bumpSeg(A, Bq, t0, t1, rad, str, g, ao, off) {
    var dx = Bq.x - A.x, dy = Bq.y - A.y, ln = Math.sqrt(dx * dx + dy * dy) || 1, tm = (t0 + t1) / 2;
    bump(A.x + dx * tm + (-dy / ln) * (off || 0), A.y + dy * tm + (dx / ln) * (off || 0), ln * (t1 - t0) / 2, rad, Math.atan2(dy, dx), str, g, ao);
  }
  function drawLeg(kk) {
    var L = J.legs[kk], gp = LEG[kk], rth = B.th * s, rca = B.ca * s, mus = B.mus;
    limb(L.H.x, L.H.y, L.K.x, L.K.y, rth * 1.0, rth * 0.76, legMat, gp, { bulge: rth * 0.2 * (0.4 + mus), bpos: 0.33 });
    var gp2 = L.flex > 60 ? gp + 20 : gp;
    limb(L.K.x, L.K.y, L.A.x, L.A.y, rth * 0.74, rca * 0.58, legMat, gp2, { bulge: rca * 0.38 * (0.4 + mus), bpos: 0.28 });
    // quads, hamstring, calf, knee
    var mb = 0.55 + 0.6 * mus;
    bumpSeg(L.H, L.K, 0.08, 0.78, rth * 0.55, 0.85 * mb, gp, 0.34, -rth * 0.3);
    bumpSeg(L.H, L.K, 0.1, 0.72, rth * 0.5, 0.7 * mb, gp, 0.3, rth * 0.34);
    bumpSeg(L.K, L.A, 0.06, 0.6, rca * 0.55, 1.0 * mb, gp2, 0.36, rca * 0.34);
    bumpSeg(L.K, L.A, 0.1, 0.7, rca * 0.38, 0.6 * mb, gp2, 0.2, -rca * 0.3);
    if (look.kneepads) { ell(L.K.x, L.K.y, rth * 0.72, rth * 0.8, MT.PAD, gp + 30); aoEll(L.K.x, L.K.y, rth * 0.9, rth * 0.95, 0.0, gp + 30); }
    else bump(L.K.x, L.K.y, rth * 0.45, rth * 0.45, 0, 0.5, gp, 0.2);
    // boot: shaft, foot, laces
    var sh0 = segP(L.K, L.A, 0.46);
    limb(sh0.x, sh0.y, L.A.x, L.A.y, rca * 0.86, rca * 0.68, MT.BOOT, gp + 40);
    limb(L.heel.x, L.heel.y, L.toe.x, L.toe.y, 2.7 * s, 2.15 * s, MT.BOOT, gp + 40, { lt: 0.04 });
    var bdx = L.A.x - sh0.x, bdy = L.A.y - sh0.y, bl2 = Math.sqrt(bdx * bdx + bdy * bdy) || 1, bpx = -bdy / bl2, bpy = bdx / bl2;
    var tp = segP(sh0, L.A, 0.1), br = rca * 0.82;
    ovLimb(tp.x - bpx * br, tp.y - bpy * br, tp.x + bpx * br, tp.y + bpy * br, 0.8, 0.8, MT.WHITE, null, gp + 40);
    var fvx = L.toe.x - L.heel.x, fvy = L.toe.y - L.heel.y, fl = Math.sqrt(fvx * fvx + fvy * fvy) || 1, ux = fvy / fl, uy = -fvx / fl;
    for (var q = 0; q < 4; q++) { var tt = 0.3 + q * 0.14, cx0 = L.heel.x + fvx * tt + ux * 1.6 * s, cy0 = L.heel.y + fvy * tt + uy * 1.6 * s; ovLimb(cx0 - fvy / fl * 1.4, cy0 + fvx / fl * 1.4, cx0 + fvy / fl * 1.4, cy0 - fvx / fl * 1.4, 0.45, 0.45, MT.WHITE, 0.78, gp + 40); }
    ovLimb(L.toe.x - fvx / fl * 1.5 * s - fvy / fl * 0, L.toe.y - fvy / fl * 1.5 * s, L.toe.x - fvx / fl * 0.5 * s, L.toe.y - fvy / fl * 0.5 * s, 1.3 * s, 1.0 * s, MT.BOOT, 0.82, gp + 40);
  }
  var lorder = P.lf === 'f' ? ['b', 'f'] : ['f', 'b'];
  for (i = 0; i < 2; i++) drawLeg(lorder[i]);

  // --- back arm behind torso (unless flagged in front)
  var bFront = P.bf != null ? P.bf : (Math.sin(J.arms.b.ang * D2R) > 0.55 && Math.cos(J.arms.b.ang * D2R) < 0.5);
  function drawArm(kk) {
    var A = J.arms[kk], gp = ARM[kk], rua = B.ua * s, rfa = B.fa * s, mus = B.mus;
    var hand = kk === 'f' ? P.fh : P.bh, mb = 0.55 + 0.7 * mus;
    ell(A.S.x, A.S.y, rua * 1.06, rua * 1.02, armMat, gp);
    limb(A.S.x, A.S.y, A.E.x, A.E.y, rua * 1.0, rua * 0.8, armMat, gp, { bulge: rua * 0.3 * (0.3 + mus), bpos: 0.42 });
    var gf = A.flex > 62 ? gp + 20 : gp;
    limb(A.E.x, A.E.y, A.W.x, A.W.y, rfa * 1.1, rfa * 0.74, armMat, gf, { bulge: rfa * 0.3 * (0.3 + mus), bpos: 0.25 });
    // delt, biceps, triceps, forearm
    bump(A.S.x, A.S.y - rua * 0.15, rua * 0.9, rua * 0.9, 0, 0.45 * mb, gp, 0.18);
    bumpSeg(A.S, A.E, 0.2, 0.8, rua * 0.55, 0.95 * mb, gp, 0.3, -rua * 0.28);
    bumpSeg(A.S, A.E, 0.2, 0.85, rua * 0.5, 0.8 * mb, gp, 0.28, rua * 0.3);
    bumpSeg(A.E, A.W, 0.05, 0.62, rfa * 0.55, 0.9 * mb, gf, 0.3, -rfa * 0.25);
    bumpSeg(A.E, A.W, 0.3, 0.9, rfa * 0.4, 0.5 * mb, gf, 0.18, rfa * 0.3);
    aoLine(A.E.x, A.E.y, A.E.x, A.E.y, rua * 0.6, 0.0, gp);
    var fv = dirv(A.fang), pvx = -fv.y, pvy = fv.x;
    if (gi.armFull && (g === 'suit' || g === 'tux')) ovLimb(A.W.x - fv.x * 3.2 * s, A.W.y - fv.y * 3.2 * s, A.W.x, A.W.y, rfa * 0.85, rfa * 0.8, MT.SHIRT, null, gf);
    if (look.wristtape) ovLimb(A.W.x - fv.x * 4 * s, A.W.y - fv.y * 4 * s, A.W.x + fv.x * 0.4 * s, A.W.y + fv.y * 0.4 * s, rfa * 0.95, rfa * 0.88, MT.TAPE, null, gf);
    // hand
    var hm = (look.acc === 'glove' && kk === 'f') ? MT.ACC : MT.SKIN;
    if (g === 'furcoat' || g === 'robe') hm = MT.SKIN;
    var hx = A.W.x + fv.x * 3.1 * s, hy = A.W.y + fv.y * 3.1 * s;
    if (hand === 'o' || hand === 'c') {
      var curl = hand === 'c' ? 26 : 0;
      ell(A.W.x + fv.x * 1.8 * s, A.W.y + fv.y * 1.8 * s, 2.6 * s, 2.7 * s, hm, gf, { ang: Math.atan2(fv.y, fv.x) });
      for (var j = -1; j <= 2; j++) {
        var ang = Math.atan2(fv.y, fv.x) + (j - 0.5) * 0.2 * (hand === 'c' ? 1.5 : 1), cx = Math.cos(ang), cy = Math.sin(ang), ln = (j === 0 || j === 1 ? 4.4 : 3.6) * s * (hand === 'c' ? 0.75 : 1);
        var sx0 = A.W.x + fv.x * 3.2 * s + pvx * (j - 0.5) * 1.25 * s, sy0 = A.W.y + fv.y * 3.2 * s + pvy * (j - 0.5) * 1.25 * s;
        var mx = sx0 + cx * ln * 0.55, my = sy0 + cy * ln * 0.55, ex2 = mx + Math.cos(ang + curl * D2R * (hand === 'c' ? 1 : 0)) * ln * 0.45, ey2 = my + Math.sin(ang + curl * D2R) * ln * 0.45;
        limb(sx0, sy0, mx, my, 0.95 * s, 0.85 * s, hm, gf); limb(mx, my, ex2, ey2, 0.85 * s, 0.7 * s, hm, gf);
      }
      limb(A.W.x + fv.x * 1.2 * s - pvx * 2.2 * s, A.W.y + fv.y * 1.2 * s - pvy * 2.2 * s, A.W.x + fv.x * 4.2 * s - pvx * 3 * s, A.W.y + fv.y * 4.2 * s - pvy * 3 * s, 1.05 * s, 0.85 * s, hm, gf);
    } else {
      var ha = Math.atan2(fv.y, fv.x);
      ell(hx, hy, 3.4 * s, 3.0 * s, hm, gf, { ang: ha });
      for (var j2 = -1; j2 <= 1; j2++) aoLine(hx - fv.x * 0.6 * s + pvx * j2 * 1.15 * s, hy - fv.y * 0.6 * s + pvy * j2 * 1.15 * s, hx + fv.x * 2.8 * s + pvx * j2 * 1.15 * s, hy + fv.y * 2.8 * s + pvy * j2 * 1.15 * s, 0.9, 0.3, gf);
      bump(hx + fv.x * 2.4 * s, hy + fv.y * 2.4 * s, 1.3 * s, 2.6 * s, ha + 1.5708, 0.7, gf, 0.2);
      limb(hx - fv.x * 0.8 * s - pvx * 2.3 * s, hy - fv.y * 0.8 * s - pvy * 2.3 * s, hx + fv.x * 1.6 * s - pvx * 2.9 * s, hy + fv.y * 1.6 * s - pvy * 2.9 * s, 1.1 * s, 0.9 * s, hm, gf);
    }
    if (look.acc === 'armband') { var q1 = segP(A.S, A.E, 0.5), q2 = segP(A.S, A.E, 0.66); ovLimb(q1.x, q1.y, q2.x, q2.y, rua * 1.3, rua * 1.3, MT.ACC, null, gp); }
    if (look.tattoo === 'arms' || look.tattoo === 'full') {
      var t1 = segP(A.S, A.E, 0.2), t2 = segP(A.S, A.E, 0.36), t3 = segP(A.S, A.E, 0.62);
      ovLimb(t1.x, t1.y, t2.x, t2.y, rua * 1.2, rua * 1.2, MT.TATT, null, gp); ovLimb(t3.x, t3.y, t3.x + 0.4, t3.y + 0.4, rua * 0.9, rua * 0.9, MT.TATT, null, gp);
      ovLimb(A.E.x, A.E.y, A.W.x, A.W.y, rfa * 0.25, rfa * 0.25, MT.TATT, null, gf);
    }
    A.hx = hx; A.hy = hy;
  }
  if (!bFront) drawArm('b');

  // --- torso: pelvis block, neck, torso
  var hpw = B.hp * s;
  var pelMat = gi.legFull ? legMat : MT.SKIN;
  if (g === 'furcoat') pelMat = MT.INK;
  var pelShade = function (x, y) { var qx = x - pel.x, qy = y - pel.y, u = (qx * pv.x + qy * pv.y) / (hpw * 1.2); u = clamp(u, -1, 1); return N3(pv.x * u * 0.9, pv.y * u * 0.9, Math.sqrt(1 - u * u * 0.8)); };
  poly(Tp([-B.hp * 0.96, 0.08, B.hp * 0.96, 0.08, B.hp * 0.92, -0.2, B.hp * 0.5, -0.3, -B.hp * 0.5, -0.3, -B.hp * 0.92, -0.2]), pelMat, 5, pelShade);
  // neck
  var nk = B.nk * s, nTop = { x: N.x + J.nu.x * 3.2 * s, y: N.y + J.nu.y * 3.2 * s };
  limb(N.x - sv.x * 2 * s, N.y - sv.y * 2 * s, nTop.x, nTop.y, nk, nk * 0.92, MT.SKIN, 5, { dk: 0.12 });
  // torso polygon
  var tmat = gi.topFull ? gi.topMat : MT.SKIN;
  var vs = [0, 0.12, 0.3, 0.5, 0.68, 0.84, 0.94, 1.0], pts = [], j, q;
  for (j = 0; j < vs.length; j++) { q = T(-wBack(vs[j]), vs[j]); pts.push(q.x, q.y); }
  for (j = vs.length - 1; j >= 0; j--) { q = T(wFront(vs[j]), vs[j]); pts.push(q.x, q.y); }
  // furcoat/robe widen
  if (g === 'furcoat') { pts = []; var fv2 = [0, 0.12, 0.3, 0.5, 0.68, 0.84, 0.94, 1.0]; for (j = 0; j < fv2.length; j++) { q = T(-wBack(fv2[j]) - 2.5 * s, fv2[j]); pts.push(q.x, q.y); } for (j = fv2.length - 1; j >= 0; j--) { q = T(wFront(fv2[j]) + 2.5 * s, fv2[j]); pts.push(q.x, q.y); } }
  poly(pts, tmat, 5, tshade(tmat));
  var bareTorso = !gi.topFull;
  // trapezius/neck base shadow so head reads
  // --- gear on torso/pelvis
  drawGear(look, B, s, J, T, Tp, wFront, wBack, tshade, gi, P, pelShade);
  if (!gi.topFull || g === 'suit' || g === 'tux') drawTorsoDetail(look, B, s, T, tab, wFront, wBack, tl, J, gi.topFull);

  // --- front arm (and back arm if in front)
  if (bFront) drawArm('b');
  drawArm('f');

  // --- head
  drawHead(look, B, s, J, P, fl, blood, mood);

  // --- chest extras (chain, tattoos, hair)
  if (look.acc === 'chain') {
    var c0 = T(-B.sw * s * 0.42, 0.97), c1 = T(-1.5 * s, 0.66), c2 = T(0.6 * s, 0.6), c3 = T(B.sw * s * 0.5, 0.97);
    ovLimb(c0.x, c0.y, c1.x, c1.y, 0.55, 0.55, MT.GOLD, 0.8, 5); ovLimb(c1.x, c1.y, c2.x, c2.y, 0.55, 0.55, MT.GOLD, 0.8, 5); ovLimb(c2.x, c2.y, c3.x, c3.y, 0.55, 0.55, MT.GOLD, 0.8, 5);
    ovEll(c2.x, c2.y + 0.5, 1.2 * s, 1.2 * s, MT.GOLD, 0.95, 5);
  }
  if (look.acc === 'dogcollar') { ovLimb(N.x - pv.x * nk * 0.95 + J.nu.x, N.y - pv.y * nk * 0.95 + J.nu.y, N.x + pv.x * nk * 0.95 + J.nu.x, N.y + pv.y * nk * 0.95 + J.nu.y, 0.7, 0.7, MT.WHITE, 0.7, 0); }
  if (bareTorso && look.chesthair) {
    for (j = 0; j < 16; j++) { var ch = T(Math.sin(j * 2.3) * B.ch * s * 0.6, 0.56 + (j % 5) * 0.06); if ((j & 1) || true) ovPix(ch.x, ch.y, MT.HAIR, 0.1, 5); }
  }
  if (bareTorso && (look.tattoo === 'chest' || look.tattoo === 'full')) {
    var tc = T(B.ch * s * 0.45, 0.72), tc2 = T(B.ch * s * 0.2, 0.66);
    ovEll(tc.x, tc.y, 2.8 * s, 3 * s, MT.TATT, 0.4, 5); ovLimb(tc.x - 3, tc.y, tc.x + 3, tc.y - 1, 0.5, 0.5, MT.TATT, 0.2, 5); ovLimb(tc2.x, tc2.y, tc2.x - 2, tc2.y + 4, 0.5, 0.5, MT.TATT, 0.3, 5);
  }
  if (bareTorso && (look.tattoo === 'back' || look.tattoo === 'full')) {
    var tb = T(-B.sw * s * 0.7, 0.9), tb2 = T(-B.sw * s * 0.45, 0.78); ovLimb(tb.x, tb.y, tb2.x, tb2.y, 1, 0.7, MT.TATT, 0.4, 5);
  }
  // patterns
  if (look.pattern) drawPattern(look, J, s);
  // blood body
  if (blood > 0) drawBloodBody(blood, T, B, s, tab, J);
  // prop
  if (prop) drawProp(prop, J, s, P);
}

function drawTorsoDetail(look, B, s, T, tab, wF, wB, tl, J, full) {
  var pe = B.pec, i, sg, ang = Math.atan2(J.pv.y, J.pv.x), chw = B.ch * s, wa = B.wa * s, fem = look.body === 'female';
  function bm(u, v, rx, ry, str, ao, rot) { var p = T(u, v); bump(p.x, p.y, rx, ry, ang + (rot || 0), str, 5, ao); bump(p.x, p.y, rx, ry, ang + (rot || 0), str, 7, ao); }
  var m = full ? 0.22 : 1;
  for (i = 0; i < 2; i++) {
    sg = i ? -1 : 1;
    if (fem) bm(sg * chw * 0.5, 0.64, chw * 0.5, 0.1 * tl, 1.0, 0.3);
    else bm(sg * chw * 0.52, 0.77, chw * (0.52 + 0.1 * pe), 0.115 * tl * (0.8 + 0.3 * pe), 1.15 * m, 0.42 * m);          // pecs
    bm(sg * chw * 0.95, 0.66, chw * 0.2, 0.2 * tl, 0.8 * m, 0.28);                                                       // lats / serratus
    bm(sg * B.nk * s * 1.7, 0.97, B.nk * s * 1.3, 0.055 * tl, 0.9 * m, 0.2);                                              // traps
    if (!fem && B.bel < 2.2) {
      for (var r = 0; r < 3; r++) bm(sg * wa * 0.36, 0.55 - r * 0.115, wa * 0.33, 0.052 * tl, 1.0 * m, 0.4 * m);       // abs blocks
      bm(sg * wa * 1.0, 0.43, wa * 0.22, 0.15 * tl, 0.8 * m, 0.3);                                                       // obliques
    } else if (fem) { bm(sg * wa * 0.5, 0.4, wa * 0.4, 0.2 * tl, 0.5, 0.15); }
  }
  if (B.bel >= 2.2) { var gp = T(wF(0.3) * 0.35, 0.3); bump(gp.x, gp.y, wF(0.3) * 0.85, 0.22 * tl, ang, 1.1, 5, 0.34); bump(gp.x, gp.y, wF(0.3) * 0.85, 0.22 * tl, ang, 1.1, 7, 0.34); }
  var s0 = T(0.6 * s, 0.74), s1 = T(0.6 * s, 0.2); if (!fem && !full) aoLine(s0.x, s0.y, s1.x, s1.y, 1.4, 0.26, 5);
  var n0 = T(0.4 * s, 0.34); if (B.bel >= 2.2) aoEll(n0.x, n0.y, 1.4, 1.4, 0.4, 5);
}

function drawGear(look, B, s, J, T, Tp, wF, wB, tshade, gi, P, pelShade) {
  var g = gi.g, i, kk, pel = J.pel, pv = J.pv, sv = J.sv, tl = J.tl, hpw = B.hp * s;
  var gm = MT.GEAR, gm2 = MT.GEAR2;
  function legCuff(kk, t0, t1, rmul, mat, grp) {
    var L = J.legs[kk], a = { x: L.H.x + (L.K.x - L.H.x) * t0, y: L.H.y + (L.K.y - L.H.y) * t0 }, b = { x: L.H.x + (L.K.x - L.H.x) * t1, y: L.H.y + (L.K.y - L.H.y) * t1 };
    var a2 = { x: a.x - (b.x - a.x) * 0.3, y: a.y - (b.y - a.y) * 0.3 };
    limb(a2.x, a2.y, b.x, b.y, B.th * s * rmul, B.th * s * rmul * (1 - 0.12 * (t1 - t0) / 0.5), mat, grp, { nocap: true });
  }
  function band(v0, v1, mat, l) { var a = T(-wB(v0) - 0.5 * s, v0), b = T(wF(v0) + 0.5 * s, v0), c = T(wF(v1) + 0.5 * s, v1), d = T(-wB(v1) - 0.5 * s, v1); ovPoly([a.x, a.y, b.x, b.y, c.x, c.y, d.x, d.y], mat, null, 5); }
  var TB = function (v) { return v; };
  if (g === 'trunks' || g === 'briefs' || g === 'singlet' || g === 'leotard') {
    var cut = g === 'trunks' ? 0.34 : g === 'singlet' ? 0.2 : g === 'leotard' ? 0.0 : 0.14;
    // pelvis block
    var top = g === 'singlet' || g === 'leotard' ? 0.86 : 0.2;
    // trunks/briefs pelvis
    if (g === 'trunks' || g === 'briefs') {
      poly(Tp([-B.hp * 1.0, 0.2, B.hp * 1.0, 0.2, B.hp * 0.98, -0.16, B.hp * 0.55, -0.3, -B.hp * 0.55, -0.3, -B.hp * 0.98, -0.16]), gm, 7, pelShade);
      if (cut > 0) { legCuff('b', 0.0, cut, 1.06, gm, 8); legCuff('f', 0.0, cut, 1.06, gm, 9); }
      // trim at leg opening + waistband
      var wa = T(-B.hp * 1.0 * s, 0.2), wb = T(B.hp * 1.0 * s, 0.2), wa2 = T(-B.hp * 1.0 * s, 0.13), wb2 = T(B.hp * 1.0 * s, 0.13);
      ovPoly([wa.x, wa.y, wb.x, wb.y, wb2.x, wb2.y, wa2.x, wa2.y], gm2, null, 7);
      if (cut > 0) for (kk in { b: 1, f: 1 }) { var L = J.legs[kk], ex0 = L.H.x + (L.K.x - L.H.x) * cut, ey0 = L.H.y + (L.K.y - L.H.y) * cut, ld = Math.sqrt(Math.pow(L.K.x - L.H.x, 2) + Math.pow(L.K.y - L.H.y, 2)) || 1, px = -(L.K.y - L.H.y) / ld, py = (L.K.x - L.H.x) / ld, rr = B.th * s * 1.0; ovLimb(ex0 - px * rr, ey0 - py * rr, ex0 + px * rr, ey0 + py * rr, 0.65, 0.65, gm2, 0.7, kk === 'b' ? 8 : 9); }
      // side stripe
      var sa = T(B.hp * 0.95 * s, 0.18), sb = T(B.hp * 0.95 * s, -0.2); ovLimb(sa.x, sa.y, sb.x, sb.y, 0.6, 0.6, gm2, null, 7);
    } else {
      // singlet / leotard: torso garment
      var vtop = g === 'leotard' ? 0.8 : 0.82, pts = [], vs = [0, 0.12, 0.3, 0.5, 0.68, 0.8, 0.9], q;
      var neckU = g === 'leotard' ? 4 : 2.6;
      // body of garment from v=-0.34 .. top
      var shp = [];
      shp.push(T(-B.hp * 0.92 * s, -0.12)); // lower back
      for (i = 0; i < vs.length; i++) shp.push(T(-wB(vs[i]) - 0.4 * s, vs[i]));
      // left strap goes up
      var sw = B.sw * s;
      shp.push(T(-sw * 0.5, 0.94)); shp.push(T(-neckU * s * 0.5 - 2.5 * s, 1.0)); shp.push(T(-neckU * s * 0.5 - 1 * s, 0.84)); shp.push(T(neckU * s * 0.5 + 1.5 * s, 0.84)); shp.push(T(neckU * s * 0.5 + 3 * s, 1.0)); shp.push(T(sw * 0.5, 0.94));
      for (i = vs.length - 1; i >= 0; i--) shp.push(T(wF(vs[i]) + 0.4 * s, vs[i]));
      shp.push(T(B.hp * 0.92 * s, -0.12));
      // leg cut: high cut leg openings
      shp.push(T(B.hp * 0.9 * s, -0.36)); shp.push(T(-B.hp * 0.9 * s, -0.36));
      var fl2 = []; for (i = 0; i < shp.length; i++) fl2.push(shp[i].x, shp[i].y);
      poly(fl2, gm, 7, tshade(gm));
      // v-neck / scoop skin cut already: re-skin region between straps
      var nk1 = T(-neckU * s * 0.5 - 0.8 * s, 0.88), nk2 = T(neckU * s * 0.5 + 1.8 * s, 0.88), nk3 = T(neckU * s * 0.5 + 0.5 * s, 0.7), nk4 = T(-neckU * s * 0.5 + 0.5 * s, 0.7);
      if (g === 'leotard') { ovPoly([nk1.x, nk1.y, nk2.x, nk2.y, nk3.x, nk3.y, nk4.x, nk4.y], MT.SKIN, null, 5); }
      else { ovPoly([nk1.x, nk1.y, nk2.x, nk2.y, nk3.x, nk3.y], MT.SKIN, null, 5); }
      if (g === 'singlet') { legCuff('b', 0.0, 0.2, 1.1, gm, 8); legCuff('f', 0.0, 0.2, 1.1, gm, 9); }
      // trim stripes down the side
      var s1 = T(wF(0.7) * 0.95, 0.74), s2 = T(wF(0.2) * 0.95, 0.1); ovLimb(s1.x, s1.y, s2.x, s2.y, 0.55, 0.55, gm2, null, 7);
      if (g === 'leotard') { var h1 = T(-B.hp * s, 0.02), h2 = T(B.hp * s, 0.02); ovLimb(h1.x, h1.y, h2.x, h2.y, 0.5, 0.5, gm2, null, 7); }
    }
  } else if (g === 'kilt') {
    var shapeK = Tp([-B.hp * 1.0, 0.2, B.hp * 1.0, 0.2, B.hp * 1.5, -0.62, -B.hp * 1.5, -0.62]);
    poly(shapeK, gm, 7, function (x, y) { return pelShade(x, y) * 0.9; });
    var a = T(-B.hp * s, 0.2), b = T(B.hp * s, 0.2), c = T(B.hp * s, 0.12), d = T(-B.hp * s, 0.12); ovPoly([a.x, a.y, b.x, b.y, c.x, c.y, d.x, d.y], MT.LEATHER, null, 7);
    for (i = -3; i <= 3; i++) { var p1 = T(i * B.hp * 0.3 * s, 0.1), p2 = T(i * B.hp * 0.42 * s, -0.6); ovLimb(p1.x, p1.y, p2.x, p2.y, 0.3, 0.3, gm2, null, 7); }
    var h1 = T(-B.hp * 1.5 * s, -0.4), h2 = T(B.hp * 1.5 * s, -0.4); ovLimb(h1.x, h1.y, h2.x, h2.y, 0.4, 0.4, gm2, null, 7);
  } else if (g === 'tights' || g === 'jeans') {
    poly(Tp([-B.hp * 1.0, 0.2, B.hp * 1.0, 0.2, B.hp * 0.95, -0.2, B.hp * 0.5, -0.3, -B.hp * 0.5, -0.3, -B.hp * 0.95, -0.2]), gm, 7, pelShade);
    var bb = T(-B.hp * s, 0.2), bc = T(B.hp * s, 0.2), bd = T(B.hp * s, 0.12), be = T(-B.hp * s, 0.12); ovPoly([bb.x, bb.y, bc.x, bc.y, bd.x, bd.y, be.x, be.y], g === 'jeans' ? MT.LEATHER : gm2, null, 7);
    if (g === 'jeans') { var bk = T(1 * s, 0.16); ovEll(bk.x, bk.y, 1.6 * s, 1.1 * s, MT.GOLD, null, 7); }
    // side stripes on legs for tights
    if (g === 'tights') { for (kk in { b: 1, f: 1 }) { var L = J.legs[kk]; var o = kk === 'f' ? 1 : -1; ovLimb(L.H.x + o * B.th * s * 0.55, L.H.y, L.K.x + o * B.th * s * 0.5, L.K.y, 0.55, 0.55, gm2, 0.75, kk === 'f' ? 2 : 1); } }
  } else if (g === 'overalls') {
    poly(Tp([-B.hp * 1.0, 0.2, B.hp * 1.0, 0.2, B.hp * 0.95, -0.2, B.hp * 0.5, -0.3, -B.hp * 0.5, -0.3, -B.hp * 0.95, -0.2]), gm, 7, pelShade);
    var sw2 = B.sw * s;
    var bib = [T(-B.ch * s * 0.55, 0.64), T(B.ch * s * 0.62, 0.64), T(wF(0.3) + 0.4 * s, 0.3), T(wF(0.18) + 0.5 * s, 0.1), T(-wB(0.18) - 0.5 * s, 0.1), T(-wB(0.3) - 0.4 * s, 0.3)], bp = [];
    for (i = 0; i < bib.length; i++) bp.push(bib[i].x, bib[i].y);
    poly(bp, gm, 7, tshade(gm));
    var pk = T(0, 0.5); ovLimb(pk.x - 2 * s, pk.y, pk.x + 2 * s, pk.y, 0.4, 0.4, gm2, null, 7);
    var s1 = T(-B.ch * s * 0.5, 0.64), s2 = T(-sw2 * 0.56, 0.97), s3 = T(B.ch * s * 0.55, 0.64), s4 = T(sw2 * 0.5, 0.97);
    ovLimb(s1.x, s1.y, s2.x, s2.y, 1.1, 1.1, gm, null, 5); ovLimb(s3.x, s3.y, s4.x, s4.y, 1.1, 1.1, gm, null, 5);
    ovEll(s1.x, s1.y, 0.9, 0.9, MT.GOLD, null, 5); ovEll(s3.x, s3.y, 0.9, 0.9, MT.GOLD, null, 5);
  } else if (g === 'longjohns') {
    // placket + buttons
    for (i = 0; i < 6; i++) { var bt = T(0.4 * s, 0.9 - i * 0.14); ovPix(bt.x, bt.y, gm2, null, 5); }
    var h1 = T(-wB(0.9), 0.9), h2 = T(wF(0.9), 0.9); // collar
    var c1 = T(-2.4 * s, 0.97), c2 = T(0.8 * s, 0.82), c3 = T(3.4 * s, 0.97); ovLimb(c1.x, c1.y, c2.x, c2.y, 0.5, 0.5, gm, null, 5); ovLimb(c2.x, c2.y, c3.x, c3.y, 0.5, 0.5, gm, null, 5);
    var bt2 = T(0.4 * s, 0.1); var bd = T(-B.wa * s, 0.1), be = T(B.wa * s, 0.1);
    // flap (trapdoor)
    ovLimb(bd.x, bd.y, be.x, be.y, 0.4, 0.4, gm, null, 5);
  } else if (g === 'suit' || g === 'tux') {
    var shirtP = [T(-1.6 * s, 0.98), T(3.2 * s, 0.98), T(2.2 * s, 0.22), T(0.6 * s, 0.2)], sp2 = [];
    for (i = 0; i < shirtP.length; i++) sp2.push(shirtP[i].x, shirtP[i].y);
    ovPoly(sp2, MT.SHIRT, null, 5);
    // lapels (dark lines)
    var la1 = T(-2.2 * s, 0.98), la2 = T(0.4 * s, 0.4), la3 = T(4 * s, 0.98), la4 = T(2.4 * s, 0.4);
    ovLimb(la1.x, la1.y, la2.x, la2.y, 0.5, 0.5, gm, null, 5); ovLimb(la3.x, la3.y, la4.x, la4.y, 0.5, 0.5, gm, null, 5);
    if (g === 'suit') { var tie = T(0.9 * s, 0.9), tie2 = T(1.0 * s, 0.4); ovLimb(tie.x, tie.y, tie2.x, tie2.y, 0.9 * s, 1.2 * s, gm2, null, 5); }
    else { var bw = T(0.9 * s, 0.92); ovLimb(bw.x - 2.4 * s, bw.y, bw.x + 2.4 * s, bw.y, 0.9 * s, 0.9 * s, MT.INK, null, 5); ovEll(bw.x, bw.y, 0.8, 0.8, MT.INK, null, 5); }
    var jb = T(2.2 * s, 0.1), jb2 = T(0.8 * s, 0.4); ovLimb(jb.x, jb.y, jb2.x, jb2.y, 0.3, 0.3, gm, null, 5);
    // belt/trouser line
    poly(Tp([-B.hp * 1.0, 0.2, B.hp * 1.0, 0.2, B.hp * 0.95, -0.2, B.hp * 0.5, -0.3, -B.hp * 0.5, -0.3, -B.hp * 0.95, -0.2]), gm, 7, pelShade);
    var jk = T(-wB(0.06), 0.06), jk2 = T(wF(0.06), 0.06); ovLimb(jk.x, jk.y, jk2.x, jk2.y, 0.4, 0.4, gm, null, 5);
  } else if (g === 'military') {
    poly(Tp([-B.hp * 1.0, 0.2, B.hp * 1.0, 0.2, B.hp * 0.95, -0.2, B.hp * 0.5, -0.3, -B.hp * 0.5, -0.3, -B.hp * 0.95, -0.2]), gm, 7, pelShade);
    var b1 = T(-wB(0.2), 0.2), b2 = T(wF(0.2), 0.2); ovLimb(b1.x, b1.y, b2.x, b2.y, 0.9 * s, 0.9 * s, MT.LEATHER, null, 5);
    var bu = T(0.9 * s, 0.2); ovEll(bu.x, bu.y, 1.4 * s, 1.0 * s, MT.GOLD, null, 5);
    var st1 = T(-B.sw * s * 0.6, 0.97), st2 = T(B.ch * s * 0.55, 0.1); ovLimb(st1.x, st1.y, st2.x, st2.y, 0.6 * s, 0.6 * s, MT.LEATHER, null, 5);
    for (i = 0; i < 3; i++) { var pk2 = T(B.ch * s * 0.45, 0.74 - i * 0.0); }
    var pk3 = T(B.ch * s * 0.45, 0.66), pk4 = T(B.ch * s * 0.45 + 3, 0.66); ovLimb(pk3.x, pk3.y, pk4.x, pk4.y, 1.5, 1.5, gm, null, 5);
    var ep = T(B.sw * s * 0.84, 0.97); ovEll(ep.x, ep.y, 2.2 * s, 1.1 * s, MT.GOLD, null, 5); var ep2 = T(-B.sw * s * 0.84, 0.97); ovEll(ep2.x, ep2.y, 2.2 * s, 1.1 * s, MT.GOLD, null, 5);
    for (i = 0; i < 3; i++) { var m1 = T(-B.ch * s * 0.3 + i * 2 * s, 0.66); ovPix(m1.x, m1.y, MT.GOLD, null, 5); }
  } else if (g === 'striped') {
    var cl1 = T(-2.6 * s, 0.99), cl2 = T(0.6 * s, 0.8), cl3 = T(3.4 * s, 0.99); ovLimb(cl1.x, cl1.y, cl2.x, cl2.y, 0.6, 0.6, MT.INK, null, 5); ovLimb(cl2.x, cl2.y, cl3.x, cl3.y, 0.6, 0.6, MT.INK, null, 5);
    poly(Tp([-B.hp * 1.0, 0.2, B.hp * 1.0, 0.2, B.hp * 0.9, -0.36, -B.hp * 0.9, -0.36]), MT.INK, 7, pelShade);
    var b1 = T(-wB(0.2), 0.2), b2 = T(wF(0.2), 0.2); ovLimb(b1.x, b1.y, b2.x, b2.y, 0.8 * s, 0.8 * s, MT.LEATHER, null, 5);
    var bt3 = T(-2 * s, 0.5); // bow tie
    var bw2 = T(0.8 * s, 0.9); ovLimb(bw2.x - 2 * s, bw2.y, bw2.x + 2 * s, bw2.y, 0.8, 0.8, MT.INK, null, 5);
  } else if (g === 'furcoat') {
    // fur hem hanging past hips, collar
    var hem = [], hv = [0.3, 0.1, -0.2, -0.5, -0.8];
    var coat = [T(-wB(0.5) - 2.6 * s, 0.5), T(wF(0.5) + 2.6 * s, 0.5), T(wF(0.3) + 3.2 * s, -0.2), T(wF(0.3) + 3.4 * s, -0.85), T(-wB(0.3) - 3.4 * s, -0.85), T(-wB(0.3) - 3.2 * s, -0.2)], cp = [];
    for (i = 0; i < coat.length; i++) cp.push(coat[i].x, coat[i].y);
    poly(cp, gm, 7, tshade(gm));
    for (i = -4; i <= 4; i++) { var fq = T(i * 3.1 * s, -0.85); ovEll(fq.x, fq.y + 1, 1.8 * s, 1.6 * s, gm, null, 7); }
    var fc1 = T(-B.sw * s * 0.8, 1.0), fc2 = T(B.sw * s * 0.8, 1.0); ovLimb(fc1.x, fc1.y, fc2.x, fc2.y, 2.6 * s, 2.6 * s, gm, null, 5);
    for (i = -3; i <= 3; i++) { var ff = T(i * 3.4 * s, 0.98); ovEll(ff.x, ff.y, 1.5, 1.5, gm, null, 5); }
    for (i = 0; i < 9; i++) { var fp = T(Math.sin(i * 2.7) * B.ch * s * 0.9, 0.2 + (i % 4) * 0.2); ovPix(fp.x, fp.y, gm, null, 7); ovPix(fp.x + 1, fp.y, gm, null, 7); }
  } else if (g === 'robe') {
    var rb = [T(-B.sw * s * 0.9, 0.9), T(B.sw * s * 0.9, 0.9), T(B.sw * s * 1.2, -0.7), T(B.sw * s * 1.25, -1.2), T(-B.sw * s * 1.25, -1.2), T(-B.sw * s * 1.2, -0.7)], rp = [];
    for (i = 0; i < rb.length; i++) rp.push(rb[i].x, rb[i].y);
    poly(rp, gm, 7, tshade(gm));
    var s1 = T(-1 * s, 1.0), s2 = T(0.6 * s, 0.2), s3 = T(2.4 * s, 1.0); ovLimb(s1.x, s1.y, s2.x, s2.y, 0.8, 0.8, gm2, null, 7); ovLimb(s3.x, s3.y, s2.x, s2.y, 0.8, 0.8, gm2, null, 7);
    var sh1 = T(-B.hp * 1.1 * s, 0.1), sh2 = T(B.hp * 1.1 * s, 0.1); ovLimb(sh1.x, sh1.y, sh2.x, sh2.y, 0.9, 0.9, gm2, null, 7);
    var hemA = T(-B.sw * s * 1.25, -1.1), hemB = T(B.sw * s * 1.25, -1.1); ovLimb(hemA.x, hemA.y, hemB.x, hemB.y, 0.8, 0.8, MT.GOLD, null, 7);
  }
  // referee stripes
  if (g === 'striped') {
    ovWhere(MT.GEAR2, MT.SHIRT, 0, function (x, y) { return (x % 4) < 2; });
    ovWhere(MT.GEAR2, MT.SHIRT, 0, function () { return false; });
  }
}

function drawPattern(look, J, s) {
  var p = look.pattern, pel = J.pel, MTG = MT.GEAR;
  var ox = Math.round(pel.x), oy = Math.round(pel.y);
  function h(x, y) { var n = (x * 73856093) ^ (y * 19349663); n = (n ^ (n >> 13)) * 1274126177; return ((n ^ (n >> 16)) & 255) / 255; }
  ovWhere(MT.GEAR2, MTG, 0, function (x, y) {
    var dx = x - ox, dy = y - oy;
    switch (p) {
      case 'stars': { var gx = ((dx + 100) % 6), gy = ((dy + 100 + (Math.floor((dx + 100) / 6) & 1) * 3) % 6); return (gx === 2 && gy === 2) || (gx === 1 && gy === 2) || (gx === 3 && gy === 2) || (gx === 2 && (gy === 1 || gy === 3)); }
      case 'stripes': return ((dx + 100) % 5) < 2;
      case 'flames': { var w = Math.sin(dx * 0.9) * 2 + Math.sin(dx * 0.35) * 2.2; return ((dy + 100) % 8) > 3.5 + w * 0.6 && ((dy + 100) % 8) < 6 + w * 0.3; }
      case 'lightning': { var zz = (dy + 100) % 10; var xx = (dx + 100 + (zz < 5 ? zz : 10 - zz) * 2) % 9; return xx < 2; }
      case 'checker': return (((dx + 100) >> 1) + ((dy + 100) >> 1)) & 1;
      case 'leopard': { var cx = Math.floor((dx + 100) / 3), cy = Math.floor((dy + 100) / 3); var hh = h(cx, cy); return hh > 0.55 && (((dx + 100) % 3) !== 1 || ((dy + 100) % 3) !== 1 || hh > 0.85); }
    }
    return false;
  });
}

// ---------------------------------------------------------------- head / hair / face
function hpts(H, arr) { var o = []; for (var i = 0; i < arr.length; i += 2) { var a = arr[i] * H.k, b = arr[i + 1] * H.k; o.push(H.cx + H.hf.x * a + H.hu.x * b, H.cy + H.hf.y * a + H.hu.y * b); } return o; }
function hp(H, a, b) { a *= H.k; b *= H.k; return { x: H.cx + H.hf.x * a + H.hu.x * b, y: H.cy + H.hf.y * a + H.hu.y * b }; }
function circPts(a, b, rx, ry, n) { var o = []; for (var i = 0; i < n; i++) { var t = i / n * Math.PI * 2; o.push(a + Math.cos(t) * rx, b + Math.sin(t) * ry); } return o; }
function hLine(H, a0, b0, a1, b1, r, mat, l, cg) { var p = hp(H, a0, b0), q = hp(H, a1, b1); ovLimb(p.x, p.y, q.x, q.y, r * Math.max(1, H.k * 0.7), r * Math.max(1, H.k * 0.7), mat, l, cg); }
function hPoly(H, arr, mat, l, cg, ck) { ovPoly(hpts(H, arr), mat, l, cg, ck); }
function headShade(H, dk) {
  var R = 5.6 * H.k;
  return function (x, y) { var nx = (x - H.cx) / R, ny = (y - H.cy) / R, d = nx * nx + ny * ny; return N3(nx * 0.95 - 0.04, ny * 0.95, Math.sqrt(Math.max(0.06, 1 - d)), dk || 0); };
}
function hairShade(H, dk) {
  var R = 5.8 * H.k, hf = H.hf;
  return function (x, y) { var nx = (x - H.cx) / R, ny = (y - H.cy) / R, d = nx * nx + ny * ny, st = Math.sin(((x - H.cx) * hf.x + (y - H.cy) * hf.y) * 2.3 / Math.max(1, H.k * 0.8) + Math.sin((x * 0.7 + y) * 0.9) * 0.8); return N3(nx * 0.95 - 0.04 + st * 0.18, ny * 0.95, Math.sqrt(Math.max(0.06, 1 - d)), (dk || 0) + 0.1 * st); };
}
function beardShade(H, dk) {
  var R = 5.6 * H.k;
  return function (x, y) { var nx = (x - H.cx) / R, ny = (y - H.cy) / R, d = nx * nx + ny * ny, n = ((x * 7 + y * 13) % 5) / 5 - 0.4; return N3(nx * 0.95, ny * 0.95, Math.sqrt(Math.max(0.06, 1 - d)), (dk || 0) + 0.12 * n); };
}
function hb(H, a, b, rx, ry, str, ao, rot, cg) { var p = hp(H, a, b); bump(p.x, p.y, rx * H.k, ry * H.k, Math.atan2(H.hf.y, H.hf.x) + (rot || 0), str, cg || 6, ao); }
var SKULL = [-4.2, 1.2, -3.9, 3.4, -2.6, 4.9, -0.2, 5.4, 2.4, 4.8, 3.8, 3.2, 4.0, 1.6, 4.2, 0.3, 3.9, -1.6, 3.5, -3.6, 2.4, -4.8, 0.4, -5.2, -1.8, -4.7, -3.0, -2.8, -3.9, -0.8];
var CAP = [-4.6, -0.8, -4.8, 3.2, -3.5, 5.4, -0.8, 6.1, 2.4, 5.7, 4.0, 4.2, 4.4, 2.9, 3.2, 3.3, 1.2, 3.5, -0.2, 3.0, -1.4, 1.6, -2.0, -0.6];
function hairShapes(look) {
  var st = look.hair || 'short', back = [], front = [], ck = false;
  switch (st) {
    case 'bald': break;
    case 'short': front.push(CAP); break;
    case 'buzz': front.push(CAP); ck = true; break;
    case 'mullet': front.push(CAP); back.push([-4.4, 2.6, -6.8, 0.6, -7.8, -3.6, -6.2, -6.4, -3.6, -3.2, -3.0, 0.0]); break;
    case 'long': front.push(CAP); back.push([-4.2, 3.6, -8, 1, -9.4, -5, -9.2, -10.8, -5.4, -9.6, -3.4, -4, -3, 0]); break;
    case 'ponytail': front.push(CAP); back.push([-4.3, 2.4, -7.8, 1.8, -10, -1.8, -9.2, -6.2, -7.4, -3.6, -5.4, 0.2]); break;
    case 'mohawk': front.push([-4.4, 1.6, -4.0, 5.0, -3.4, 8.4, -2.2, 6.0, -1.2, 9.6, 0.2, 6.6, 1.4, 9.2, 2.6, 6.0, 3.6, 7.4, 3.6, 4.6, 1.5, 4.8, -1.5, 4.2, -2.5, 1.6]); break;
    case 'afro': back.push(circPts(-0.8, 1.8, 7.2, 7.0, 16)); front.push([-3.8, 3.0, -3.2, 5.8, 0, 6.6, 3.2, 5.8, 4.4, 3.8, 3.2, 3.8, 0.5, 3.4, -1.5, 2.2]); break;
    case 'flattop': front.push([-4.6, -0.4, -4.6, 7.6, 3.8, 7.8, 4.4, 3.6, 3.0, 3.6, 0.4, 3.0, -1.4, 1.6, -2.0, -0.6]); break;
    case 'curly': front.push(CAP); front.push(circPts(-3.6, 3.6, 1.8, 1.8, 8), circPts(-1.8, 5.8, 2, 2, 8), circPts(1.0, 6.2, 2.1, 2, 8), circPts(3.2, 5.0, 1.8, 1.8, 8), circPts(-4.4, 0.6, 1.6, 1.8, 8)); break;
    case 'pompadour': front.push(CAP); front.push([-3.6, 4.2, -2.4, 7.8, 1.4, 8.8, 4.6, 7.2, 5.6, 5.0, 4.4, 3.0, 2, 3.5]); break;
    case 'balding': front.push([-4.6, -0.6, -4.8, 3.0, -3.8, 4.6, -2.5, 3.4, -2.2, 1.0, -2.0, -0.6]); break;
    case 'jheri': back.push(circPts(-1.4, 1.2, 6.4, 6.4, 14)); back.push([-4, 1, -7.5, -2, -7.9, -7.6, -4.5, -6.6]); front.push(CAP); break;
    case 'braids': front.push(CAP); back.push([-4.3, 1.4, -5.9, -1, -5.6, -9.4, -4.6, -9.4, -4.2, -1], [-3.4, 0.4, -4.4, -2, -3.6, -8.6, -2.6, -8.4, -2.4, -1]); break;
  }
  return { back: back, front: front, ck: ck };
}
function drawHeadBack(look, B, s, J, P, fl) {
  var H = { cx: J.C.x, cy: J.C.y, hu: J.hu, hf: J.hf, k: B.hs * s * 0.92 };
  var hs = hairShapes(look), i;
  for (i = 0; i < hs.back.length; i++) poly(hpts(H, hs.back[i]), MT.HAIR, 10, hairShade(H, 0.16));
}
function drawHead(look, B, s, J, P, fl, blood, mood) {
  var H = { cx: J.C.x, cy: J.C.y, hu: J.hu, hf: J.hf, k: B.hs * s * 0.92 };
  drawHeadAt(look, H, P.ex, blood, J, B, s, P);
}
function drawHeadAt(look, H, ex, blood, J, B, s, P) {
  var i, hs = hairShapes(look), sh = headShade(H), mk = look.mask, fp = look.facepaint, gr = 6;
  poly(hpts(H, SKULL), MT.SKIN, 6, sh);
  // nose (profile): bridge, tip, nostril shadow
  poly(hpts(H, [3.6, 1.2, 5.7, -0.9, 5.2, -1.9, 3.5, -1.4]), MT.SKIN, 6, headShade(H, -0.04));
  hb(H, 4.6, -0.9, 1.1, 1.0, 0.8, 0.1); aoLine(hp(H, 3.6, -1.6).x, hp(H, 3.6, -1.6).y, hp(H, 5.2, -1.9).x, hp(H, 5.2, -1.9).y, 1.2 * H.k, 0.38, 6);
  // brow ridge, cheekbone, chin, masseter, eye socket, temple
  hb(H, 2.6, 2.2, 2.4, 0.9, 0.9, 0.3); hb(H, 2.3, -0.9, 1.9, 1.1, 0.8, 0.22); hb(H, 2.4, -4.3, 1.9, 1.0, 0.7, 0.2); hb(H, -0.6, -2.4, 1.9, 1.9, 0.5, 0.22);
  aoEll(hp(H, 2.3, 0.9).x, hp(H, 2.3, 0.9).y, 2.7 * H.k, 1.6 * H.k, 0.34, 6);
  aoLine(hp(H, 1.0, -4.2).x, hp(H, 1.0, -4.2).y, hp(H, 4.0, -4.6).x, hp(H, 4.0, -4.6).y, 1.3 * H.k, 0.22, 6);
  // ear
  poly(hpts(H, [-1.9, 1.0, -0.3, 1.2, 0.1, -0.4, -0.5, -1.8, -1.9, -1.4]), MT.SKIN, 6, headShade(H, 0.0));
  hb(H, -1.0, -0.2, 0.8, 1.2, 0.9, 0.5);
  // facepaint under features
  if (fp) drawPaint(H, fp, look);
  var full = mk && mk.style === 'full';
  if (!full) drawEyes(H, ex, look, fp);
  // beard
  var bd = look.beard;
  if (bd && bd !== 'none') drawBeard(H, bd);
  if (!full) drawMouth(H, ex, look, bd);
  // scars
  if (look.scars) { hLine(H, 0.8, 4.6, 2.4, 3.4, 0.4, MT.WHITE, 0.62, 6); hLine(H, 1.8, 4.2, 1.2, 2.8, 0.4, MT.WHITE, 0.6, 6); hLine(H, 3.0, 3.8, 3.8, 3.0, 0.4, MT.WHITE, 0.6, 6); }
  // hair front
  for (i = 0; i < hs.front.length; i++) {
    if (hs.ck) { poly(hpts(H, hs.front[i]), MT.HAIR, 11, 0.12, true); poly(hpts(H, hs.front[i]).map(function (v) { return v; }), MT.HAIR, 11, 0.1, true); }
    else poly(hpts(H, hs.front[i]), MT.HAIR, 11, hairShade(H, 0.0));
  }
  if (!hs.ck && hs.front.length) { hLine(H, -1.0, 5.4, 2.4, 5.1, 0.42, MT.HAIR, 0.8, 11); hLine(H, -3.0, 4.2, -1.0, 5.2, 0.4, MT.HAIR, 0.72, 11); hLine(H, 0.4, 4.4, 3.0, 4.2, 0.35, MT.HAIR, 0.68, 11); hLine(H, -2.4, 2.4, -2.2, 0.2, 0.4, MT.HAIR, 0.05, 11); }
  // mask over everything
  if (mk) drawMask(H, mk, ex, look);
  if (look.acc) drawHeadAcc(H, look);
  // blood on face
  if (blood > 0) drawBloodFace(H, blood, ex);
}
function eyePoly(H, x0, y0, x1, y1, ex) {
  hPoly(H, [x0, y1, x1, y1, x1, y0, x0, y0], MT.WHITE, 0.82, 0);
}
function drawEyes(H, ex, look, fp) {
  var k = H.k, wide = k > 1.6;
  if (fp === 'skull') { hPoly(H, circPts(2.6, 0.7, 2.1, 2.3, 10), MT.PAINT2, 0.1, 0); }
  if (fp === 'demon') { hLine(H, 0.4, 3.2, 4.2, 1.2, 1.1, MT.PAINT2, 0.1, 0); }
  if (ex === 'p' || ex === 'c') {
    hLine(H, 1.1, 1.0, 3.6, ex === 'c' ? 0.9 : 0.4, 0.55, MT.INK, 0.05, 0);
    if (ex === 'p') hLine(H, 0.8, 2.0, 3.8, 3.1, 0.6, MT.HAIR, 0.05, 0);
    else hLine(H, 0.9, 2.4, 3.9, 2.4, 0.5, MT.HAIR, 0.05, 0);
    return;
  }
  var tall = ex === 'e' || ex === 's' ? 1.0 : ex === 'm' ? 0.9 : 1.3;
  hPoly(H, [1.1, tall, 3.4, tall, 3.4, 0.1, 1.1, 0.1], MT.WHITE, 0.7, 0);
  hPoly(H, [2.3, tall, 3.4, tall, 3.4, 0.1, 2.3, 0.1], MT.INK, 0.12, 0);
  hLine(H, 0.9, tall + 0.15, 3.6, tall + 0.1, 0.5, MT.INK, 0.06, 0);
  if (ex === 'm') hLine(H, 1.0, 1.15, 3.9, 1.3, 0.55, MT.SKIN, 0.1, 0);
  // brows
  var bm = look.hairColor ? MT.HAIR : MT.INK;
  if (ex === 'e' || ex === 's') hLine(H, 0.7, 3.0, 4.0, 1.55, 0.7, bm, 0.05, 0);
  else if (ex === 'm') hLine(H, 0.9, 2.5, 4.0, 3.1, 0.55, bm, 0.05, 0);
  else if (ex === 'h') hLine(H, 0.9, 2.8, 4.0, 3.1, 0.55, bm, 0.05, 0);
  else hLine(H, 0.9, 2.6, 4.0, 2.4, 0.75, bm, 0.08, 0);
}
function drawMouth(H, ex, look, bd) {
  if (ex === 'e') {
    hPoly(H, [1.7, -1.9, 4.1, -2.0, 4.0, -3.3, 1.8, -3.2], MT.WHITE, 0.85, 0); hLine(H, 1.7, -2.6, 4.1, -2.6, 0.35, MT.INK, 0.2, 0);
    hLine(H, 1.6, -1.85, 4.1, -1.95, 0.4, MT.LIP, 0.2, 0); hLine(H, 1.8, -3.3, 4.0, -3.4, 0.4, MT.LIP, 0.2, 0);
  } else if (ex === 'p' || ex === 's') {
    var open = ex === 's' ? 4.4 : 3.9;
    hPoly(H, [1.5, -1.5, 4.3, -1.7, 4.1, -open, 1.8, -open - 0.1], MT.INK, 0.05, 0);
    if (ex === 's') hPoly(H, [1.7, -1.55, 4.2, -1.75, 4.2, -2.4, 1.7, -2.3], MT.WHITE, 0.85, 0);
    hPoly(H, [2.1, -open + 0.1, 3.8, -open + 0.1, 3.7, -open + 1.1, 2.2, -open + 1.2], MT.LIP, 0.45, 0);
  } else if (ex === 'c') {
    hPoly(H, [2.2, -2.3, 3.8, -2.4, 3.7, -3.5, 2.4, -3.5], MT.INK, 0.08, 0);
  } else if (ex === 'm') {
    hLine(H, 1.7, -2.7, 3.6, -2.55, 0.45, MT.LIP, 0.15, 0); hLine(H, 3.6, -2.55, 4.3, -1.7, 0.45, MT.LIP, 0.15, 0);
    hLine(H, 2.6, -2.5, 3.2, -2.5, 0.3, MT.WHITE, 0.9, 0);
  } else if (ex === 'h') {
    hPoly(H, [1.6, -1.9, 4.2, -1.9, 3.8, -3.3, 2.0, -3.3], MT.WHITE, 0.88, 0); hLine(H, 1.6, -1.9, 4.2, -1.9, 0.4, MT.LIP, 0.2, 0); hLine(H, 2.0, -3.3, 3.8, -3.3, 0.4, MT.LIP, 0.2, 0);
  } else { hLine(H, 1.9, -2.7, 3.9, -2.7, 0.45, MT.LIP, 0.12, 0); }
}
function drawBeard(H, bd) {
  var m = MT.BEARD, g = 12, jaw;
  var mou = [2.0, -1.2, 4.6, -1.0, 4.9, -2.0, 3.0, -2.3];
  switch (bd) {
    case 'stubble': poly(hpts(H, [-2.8, -0.8, 3.8, -1.3, 3.4, -3.6, 2.2, -4.9, 0.2, -5.3, -1.8, -4.8, -3.1, -2.8]), m, g, 0.36, true); break;
    case 'moustache': poly(hpts(H, mou), m, g, beardShade(H, 0.05)); break;
    case 'goatee': poly(hpts(H, mou), m, g, beardShade(H, 0.05)); poly(hpts(H, [1.4, -3.5, 3.8, -3.4, 3.2, -5.8, 1.0, -5.6]), m, g, beardShade(H, 0.05)); break;
    case 'full': poly(hpts(H, [-3.4, 0.4, -3.8, -2.2, -2.6, -4.5, 0, -6.0, 2.4, -5.8, 3.8, -4.6, 4.8, -3.6, 5.1, -2.1, 4.8, -1.0, 3.2, -1.6, 1.0, -1.5, -1.2, -0.3]), m, g, beardShade(H, 0.05)); break;
    case 'handlebar': poly(hpts(H, [2.2, -1.2, 4.9, -0.9, 5.9, 0.0, 5.7, -1.9, 4.6, -2.2, 3.0, -2.1]), m, g, beardShade(H, 0.05)); break;
    case 'chops': poly(hpts(H, [-3.4, 1.4, -1.0, 1.2, -1.3, -1.8, 0.2, -3.8, 1.0, -5.1, -1.2, -4.7, -3.4, -2.4]), m, g, beardShade(H, 0.05)); poly(hpts(H, mou), m, g, beardShade(H, 0.05)); break;
  }
}
function drawPaint(H, fp, look) {
  var P1 = MT.PAINT, P2 = MT.PAINT2;
  switch (fp) {
    case 'warpaint': hPoly(H, [0.3, 2.6, 4.7, 2.4, 4.7, -0.2, 0.3, 0.2], P1, 0.55, 6); hLine(H, 0.8, -0.8, 0.2, -3.8, 0.7, P2, 0.7, 6); hLine(H, 2.0, -1.0, 1.6, -3.9, 0.7, P1, 0.6, 6); hLine(H, 3.2, -1.2, 3.0, -3.0, 0.5, P2, 0.7, 6); break;
    case 'stripes': for (var i = 0; i < 4; i++) hLine(H, -0.4 + i * 1.5, 3.8 - (i % 2) * 0.5, -0.6 + i * 1.5, -3.0, 0.5, i & 1 ? P2 : P1, 0.6, 6); break;
    case 'skull': hPoly(H, [-0.8, 4.8, 4.6, 4.2, 5.0, -2.6, 3.0, -5.0, -0.8, -4.6], P1, 0.8, 6); hPoly(H, [3.9, 0.2, 5.4, -1, 4.7, -1.9, 3.8, -1.2], P1, 0.8, 6);
      hPoly(H, [3.7, 0.0, 4.8, -0.9, 4.2, -1.6], P2, 0.1, 0); for (i = 0; i < 4; i++) hLine(H, 0.6 + i * 0.9, -2.6, 0.6 + i * 0.9, -4.4, 0.35, P2, 0.1, 6); hLine(H, 0.4, -3.4, 4.2, -3.4, 0.35, P2, 0.1, 6); break;
    case 'star': hLine(H, 2.4, 4.4, 2.4, -1.6, 0.7, P1, 0.55, 6); hLine(H, -0.4, 1.0, 5.0, 1.0, 0.7, P1, 0.55, 6); hLine(H, 0.6, 3.2, 4.2, -1.2, 0.5, P2, 0.7, 6); hLine(H, 4.2, 3.2, 0.6, -1.2, 0.5, P2, 0.7, 6); break;
    case 'demon': hPoly(H, [-0.8, 5.0, 4.6, 4.0, 5.2, -2.6, 3.0, -5.0, -0.8, -4.6], P1, 0.55, 6); hLine(H, 0.4, 3.0, 4.4, 1.6, 0.9, P2, 0.1, 6); hLine(H, 0.4, 4.8, 2.0, 3.0, 0.5, P2, 0.1, 6); hLine(H, 2.5, 4.5, 4.0, 3.0, 0.5, P2, 0.1, 6); hLine(H, 0.5, -2.8, 4.6, -2.6, 0.5, P2, 0.1, 6); break;
    case 'clown': hPoly(H, [-0.8, 4.8, 4.6, 4.2, 5.0, -2.6, 3.0, -5.0, -0.8, -4.6], P1, 0.82, 6); hPoly(H, [4.0, 0.6, 5.7, -0.8, 4.9, -1.9, 3.8, -1.2], P2, 0.5, 0);
      hLine(H, 1.0, -3.8, 3.0, -3.8, 0.6, P2, 0.5, 6); hLine(H, 0.0, -2.4, 1.0, -3.9, 0.6, P2, 0.5, 6); hPoly(H, [1.2, 2.8, 3.6, 3.4, 3.4, 0.6, 1.2, 0.8], MT.GEAR, 0.5, 6); break;
  }
}
function drawMask(H, mk, ex, look) {
  var A = MT.MASKA, Bm = MT.MASKB, st = mk.style || 'full', sh = headShade(H, 0.0);
  if (st === 'full') {
    poly(hpts(H, [-4.6, 1.2, -4.3, 3.6, -2.8, 5.3, -0.2, 5.9, 2.6, 5.2, 4.2, 3.4, 4.4, 1.6, 4.6, 0.2, 4.1, -1.7, 3.7, -3.8, 2.5, -5.1, 0.4, -5.5, -1.9, -5.0, -3.2, -2.9, -4.2, -0.8]), A, 13, sh);
    poly(hpts(H, [3.6, 1.0, 5.6, -0.8, 5.1, -1.8, 3.5, -1.3]), A, 13, sh);
    hLine(H, 0.4, 5.6, 2.8, 2.0, 0.6, Bm, 0.6, 13); hLine(H, 3.2, 1.6, 4.6, -0.3, 0.5, Bm, 0.6, 13);
    hPoly(H, [0.8, 2.2, 4.2, 2.0, 4.4, 0.0, 1.4, -0.3], MT.INK, 0.05, 13);
    hPoly(H, [1.8, 1.4, 3.7, 1.3, 3.7, 0.1, 1.8, 0.1], MT.WHITE, 0.82, 13); hPoly(H, [2.8, 1.4, 3.7, 1.3, 3.7, 0.1, 2.8, 0.1], MT.INK, 0.1, 13);
    if (ex === 'e' || ex === 's') hLine(H, 0.8, 2.8, 4.4, 1.5, 0.7, Bm, 0.5, 13); else hLine(H, 0.8, 2.6, 4.4, 2.5, 0.55, Bm, 0.55, 13);
    hPoly(H, [2.0, -1.8, 4.2, -2.0, 4.0, -3.5, 2.1, -3.4], MT.INK, 0.05, 13);
    if (ex === 'e' || ex === 's') hPoly(H, [2.2, -2.0, 4.0, -2.1, 4.0, -2.8, 2.2, -2.8], MT.WHITE, 0.85, 13);
    hLine(H, -1.8, -4.8, 2.6, -5.0, 0.5, Bm, 0.55, 13); hLine(H, -4.2, 0, -3.2, -3.0, 0.5, Bm, 0.55, 13);
    hLine(H, -2.0, 4.4, -2.0, 0.2, 0.4, Bm, 0.2, 13);
  } else if (st === 'half') {
    poly(hpts(H, [-3.6, 0.2, 4.4, 0.3, 4.2, -1.6, 3.7, -3.8, 2.5, -5.1, 0.4, -5.5, -1.9, -5.0, -3.2, -2.9]), A, 13, sh);
    hLine(H, -3.6, 0.3, 4.4, 0.4, 0.6, Bm, 0.6, 13);
    hPoly(H, [2.0, -1.8, 4.2, -2.0, 4.0, -3.5, 2.1, -3.4], MT.INK, 0.05, 13);
    if (ex === 'e' || ex === 's') hPoly(H, [2.2, -2.0, 4.0, -2.1, 4.0, -2.8, 2.2, -2.8], MT.WHITE, 0.85, 13);
    hLine(H, -1.8, -4.8, 2.6, -5.0, 0.5, Bm, 0.55, 13);
  } else {
    poly(hpts(H, [-4.7, 2.8, 0.4, 3.1, 4.7, 2.8, 4.9, -0.9, 0.6, -0.7, -4.7, -0.6]), A, 13, sh);
    hLine(H, -4.6, 2.7, 4.7, 2.7, 0.5, Bm, 0.6, 13); hLine(H, -4.6, -0.4, 4.7, -0.9, 0.5, Bm, 0.6, 13);
    hPoly(H, [0.9, 1.9, 4.2, 1.8, 4.3, 0.0, 1.3, 0.0], MT.INK, 0.05, 13); hPoly(H, [1.8, 1.4, 3.7, 1.3, 3.7, 0.1, 1.8, 0.1], MT.WHITE, 0.82, 13); hPoly(H, [2.8, 1.4, 3.7, 1.3, 3.7, 0.1, 2.8, 0.1], MT.INK, 0.1, 13);
    poly(hpts(H, [-4.5, 1.9, -7.4, 3.0, -9, 0.0, -7, 0.4, -4.5, 0.4]), A, 13, 0.5);
  }
}
function drawHeadAcc(H, look) {
  var a = look.acc, A = MT.ACC, sh = headShade(H, 0.0);
  switch (a) {
    case 'sunglasses': poly(hpts(H, [0.6, 2.1, 4.9, 1.9, 4.9, -0.4, 2.6, -0.7, 0.6, 0.0]), MT.INK, 14, 0.14); hLine(H, 0.6, 1.2, -3.8, 1.5, 0.4, MT.INK, 0.1, 14);
      hLine(H, 1.4, 1.5, 2.2, 1.5, 0.3, MT.WHITE, 0.95, 14); hLine(H, 3.5, 1.4, 4.1, 1.4, 0.3, MT.WHITE, 0.95, 14); break;
    case 'headband': poly(hpts(H, [-4.7, 3.1, 4.3, 3.1, 4.4, 4.6, -4.7, 4.8]), A, 14, 0.6); poly(hpts(H, [-4.6, 3.6, -7.2, 2.6, -7.6, 3.6, -5, 4.4]), A, 14, 0.4); poly(hpts(H, [-4.6, 3.3, -7.4, 1.2, -6.4, 0.6, -4.5, 2.6]), A, 14, 0.3); break;
    case 'bandana': poly(hpts(H, [-4.7, 1.0, -4.9, 3.6, -3.4, 5.5, -0.6, 6.2, 2.6, 5.8, 4.3, 4.4, 4.5, 3.0, 2.4, 3.3, 0.4, 3.1, -1.4, 2.0, -2.0, 0.4]), A, 14, sh);
      hPoly(H, circPts(-2.4, 4.2, 0.5, 0.5, 4), MT.GEAR2, 0.8, 14); hPoly(H, circPts(0.0, 5.0, 0.5, 0.5, 4), MT.GEAR2, 0.8, 14); hPoly(H, circPts(2.4, 4.4, 0.5, 0.5, 4), MT.GEAR2, 0.8, 14);
      poly(hpts(H, [-4.5, 2.4, -7.6, 3.0, -8.4, 1.2, -6.2, 0.6]), A, 14, 0.35); poly(hpts(H, [-4.5, 2.0, -7.3, -0.4, -6.4, -1.8, -4.4, 0.4]), A, 14, 0.3); break;
    case 'cowboyhat': poly(hpts(H, [-3.6, 3.8, -3.2, 8.8, -1.2, 8.0, 1.2, 8.8, 3.4, 8.6, 3.6, 3.8]), A, 14, sh);
      poly(hpts(H, [-8.4, 4.4, -6, 3.0, 0, 2.7, 5.4, 3.0, 8.6, 4.8, 6, 3.8, 0, 3.6, -6, 4.0]), A, 14, 0.5);
      hPoly(H, [-3.5, 4.3, 3.6, 4.3, 3.6, 5.1, -3.4, 5.1], MT.LEATHER, 0.35, 14); break;
    case 'crown': poly(hpts(H, [-3.8, 3.4, -4.0, 8.2, -2.0, 6.0, 0, 8.8, 2.0, 6.0, 3.8, 8.2, 3.8, 3.4]), MT.GOLD, 14, sh);
      hPoly(H, [-3.7, 3.6, 3.7, 3.6, 3.7, 4.6, -3.7, 4.6], MT.GOLD, 0.35, 14); hPoly(H, circPts(0, 4.1, 0.6, 0.6, 4), MT.BLOOD, 0.6, 14); hPoly(H, circPts(-2.2, 4.1, 0.45, 0.45, 4), MT.GREEN, 0.6, 14); hPoly(H, circPts(2.2, 4.1, 0.45, 0.45, 4), MT.GREEN, 0.6, 14); break;
    case 'tophat': poly(hpts(H, [-3.6, 4.0, -3.4, 12, 3.4, 12, 3.6, 4.0]), A, 14, sh); poly(hpts(H, [-6.4, 4.5, -3, 3.6, 3, 3.6, 6.8, 4.6, 3, 5, -3, 5]), A, 14, 0.4);
      hPoly(H, [-3.55, 5.2, 3.55, 5.2, 3.55, 6.6, -3.55, 6.6], MT.GEAR, 0.55, 14); hLine(H, -3.0, 11.2, -3.0, 7, 0.4, MT.WHITE, 0.5, 14); break;
    case 'fedora': poly(hpts(H, [-3.8, 3.8, -3.2, 7.8, 0, 7.2, 2.8, 7.8, 3.8, 3.8]), A, 14, sh); poly(hpts(H, [-7.2, 4.6, -3.4, 3.2, 1, 3.2, 6.2, 3.8, 7.6, 5, 4, 4.5, 0, 4.2, -4, 4.8]), A, 14, 0.45);
      hPoly(H, [-3.7, 4.2, 3.8, 4.3, 3.8, 5.3, -3.6, 5.2], MT.GEAR2, 0.4, 14); break;
    case 'helmet': poly(hpts(H, [-5.0, -0.8, -5.2, 3.8, -3, 6.6, 1, 7.2, 4.2, 5.2, 4.8, 3.0, 4.4, 2.4, -1.4, 2.4, -1.9, -0.8]), A, 14, sh);
      poly(hpts(H, [-0.8, 7.0, 0.2, 10.4, 1.2, 7.0]), MT.GOLD, 14, 0.7); hLine(H, -4.8, 3.2, 4.6, 3.0, 0.5, MT.GOLD, 0.5, 14); break;
    case 'feathers': hLine(H, -4.4, 3.6, 4.2, 3.6, 0.8, MT.ACC, 0.5, 11);
      for (var i = 0; i < 5; i++) { var q = hp(H, -3 + i * 1.3, 4.4), q2 = hp(H, -8 + i * 2.2, 11.5 - Math.abs(i - 2) * 0.8); limb(q.x, q.y, q2.x, q2.y, 1.0 * H.k, 0.5 * H.k, i & 1 ? MT.ACC : MT.GEAR2, 14, { flat: 0.6 }); } break;
    case 'eyepatch': hPoly(H, circPts(2.6, 0.7, 1.8, 1.6, 8), MT.INK, 0.12, 6); hLine(H, 0.8, 1.3, -4.2, 3.4, 0.4, MT.INK, 0.1, 6); hLine(H, 4.2, 0.4, 4.4, -0.2, 0.4, MT.INK, 0.1, 6); break;
  }
}
function drawBloodFace(H, lv, ex) {
  var Bm = MT.BLOOD;
  hLine(H, 0.8, 3.9, 2.4, 3.5, 0.7, Bm, null, 0);
  hLine(H, 0.9, 3.7, 0.9, lv > 1 ? -2.6 : -0.5, 0.55, Bm, null, 0);
  if (lv >= 2) {
    hLine(H, 2.3, 3.5, 2.5, -1.1, 0.55, Bm, null, 0); hLine(H, 3.7, 3.2, 3.9, 0.6, 0.55, Bm, null, 0);
    hLine(H, 0.9, -2.6, 0.6, -4.8, 0.6, Bm, null, 0); hLine(H, 2.4, -3.6, 2.4, -5.6, 0.6, Bm, null, 0);
    hLine(H, 3.0, -2.5, 3.6, -2.6, 0.5, Bm, null, 0);
  }
  if (lv >= 3) {
    hPoly(H, [-0.4, 4.8, 3.2, 4.8, 4.6, 3.2, 4.9, -1.5, 4.5, -3.6, 3.2, -4.4, 1.6, -5.0, 0.2, -4.2, -0.8, -2.0, -0.7, 1.6], Bm, null, 0);
    hPoly(H, [1.1, 1.5, 3.7, 1.5, 3.7, 0.0, 1.1, 0.0], MT.WHITE, 0.8, 0); hPoly(H, [2.6, 1.4, 3.7, 1.4, 3.7, 0.1, 2.6, 0.1], MT.INK, 0.1, 0);
    hPoly(H, [2.1, -2.0, 4.0, -2.1, 3.9, -3.2, 2.2, -3.1], MT.WHITE, 0.82, 0); hLine(H, 2.1, -2.6, 4.0, -2.6, 0.3, MT.INK, 0.2, 0);
    hLine(H, 0.8, 4.6, 1.2, 2.2, 0.4, Bm, null, 0);
  }
}
function drawBloodBody(lv, T, B, s, tab, J) {
  var Bm = MT.BLOOD;
  function ln(u0, v0, u1, v1, r, l) { var p = T(u0 * s, v0), q = T(u1 * s, v1); ovLimb(p.x, p.y, q.x, q.y, r, r, Bm, l || 0.5, 0); }
  if (lv >= 2) { ln(-1.6, 0.96, -2.4, 0.66, 0.6); ln(1.2, 0.96, 2.0, 0.6, 0.6); ln(-2.4, 0.66, -2.2, 0.5, 0.5); ln(2.0, 0.6, 2.6, 0.3, 0.5); }
  if (lv >= 3) {
    var a = T(-5 * s, 0.97), b = T(7 * s, 0.97), c = T(6 * s, 0.6), d = T(-5 * s, 0.62);
    ovPoly([a.x, a.y, b.x, b.y, c.x, c.y, d.x, d.y], Bm, null, 5);
    ln(-4, 0.62, -4.4, 0.35, 0.6, 0.55); ln(4, 0.6, 4.6, 0.3, 0.6, 0.55); ln(0, 0.62, 0.2, 0.4, 0.5, 0.5);
    var E = J.arms.f; ovLimb(E.S.x, E.S.y, E.E.x, E.E.y, 0.5, 0.5, Bm, null, 4);
  }
}

// ---------------------------------------------------------------- props
function drawProp(kind, J, s, P) {
  var A = J.arms.f, Bk = J.arms.b, hx, hy, rd = J.rot / D2R;
  var both = P.ph === 'both';
  var arm = P.ph === 'b' ? Bk : A;
  hx = both ? (A.hx + Bk.hx) / 2 : arm.hx; hy = both ? (A.hy + Bk.hy) / 2 : arm.hy;
  var pa = (P.pa != null ? P.pa : (arm.fang)) + rd, d = dirv(pa), q = { x: -d.y, y: d.x }, g = 50;
  function at(al, ac) { return { x: hx + d.x * al * s + q.x * ac * s, y: hy + d.y * al * s + q.y * ac * s }; }
  var a0, a1;
  switch (kind) {
    case 'chair':
      a0 = at(0, 0); a1 = at(12, 0); limb(a0.x, a0.y, a1.x, a1.y, 1.3 * s, 1.3 * s, MT.STEEL, g, { flat: 0.62 });
      a0 = at(12, -1); a1 = at(12, 12); limb(a0.x, a0.y, a1.x, a1.y, 1.9 * s, 1.9 * s, MT.STEEL, g + 1, { flat: 0.45 });
      a0 = at(12, 0); a1 = at(21, 0); limb(a0.x, a0.y, a1.x, a1.y, 1.1 * s, 1.1 * s, MT.STEEL, g + 2, { flat: 0.3 });
      a0 = at(12, 11.5); a1 = at(21, 11.5); limb(a0.x, a0.y, a1.x, a1.y, 1.1 * s, 1.1 * s, MT.STEEL, g + 2, { flat: 0.3 });
      a0 = at(11, 0.5); a1 = at(11, 11.5); limb(a0.x, a0.y, a1.x, a1.y, 0.9 * s, 0.9 * s, MT.STEEL, g + 3, { flat: 0.9 });
      break;
    case 'cane': a0 = at(-2, 0); a1 = at(22, 0); limb(a0.x, a0.y, a1.x, a1.y, 0.9 * s, 0.9 * s, MT.WOOD, g, { flat: 0.55 }); a0 = at(-2.5, 0); ell(a0.x, a0.y, 1.9 * s, 1.9 * s, MT.GOLD, g + 1); break;
    case 'bottle': a0 = at(0, 0); a1 = at(3.6, 0); limb(a0.x, a0.y, a1.x, a1.y, 0.9 * s, 1.1 * s, MT.GREEN, g, {}); a0 = at(3.4, 0); a1 = at(11, 0); limb(a0.x, a0.y, a1.x, a1.y, 2.4 * s, 2.4 * s, MT.GREEN, g + 1, {});
      a0 = at(8, -1.0); a1 = at(10.4, -1.0); limb(a0.x, a0.y, a1.x, a1.y, 0.4, 0.4, MT.WHITE, g + 2, { flat: 0.9 }); break;
    case 'belt': a0 = at(0, 0); a1 = at(11, 0.5); limb(a0.x, a0.y, a1.x, a1.y, 1.5 * s, 1.5 * s, MT.LEATHER, g, { flat: 0.45 }); a0 = at(13.5, 0.6); ell(a0.x, a0.y, 4.2 * s, 3.2 * s, MT.GOLD, g + 1, { ang: Math.atan2(d.y, d.x) }); ovEll(a0.x, a0.y, 2.0 * s, 1.4 * s, MT.GOLD, 0.95, g + 1); ovEll(a0.x, a0.y, 0.8 * s, 0.7 * s, MT.BLOOD, 0.5, g + 1); break;
    case 'object': a0 = at(-1, 0); a1 = at(10, 0); limb(a0.x, a0.y, a1.x, a1.y, 1.4 * s, 1.5 * s, MT.STEEL, g, {}); a0 = at(7, 0); a1 = at(10, 0); limb(a0.x, a0.y, a1.x, a1.y, 1.8 * s, 1.8 * s, MT.INK, g + 1, { flat: 0.4 }); break;
  }
}

// ---------------------------------------------------------------- poses (facing +x; angles in degrees; arms/legs: [angle from straight down (+ = forward), flex])
var POSEF = {};
function defPose(name, n, fn) { POSEF[name] = { n: n, fn: fn }; }
function C(o) { return mkPose(o); }
var sin = Math.sin, cos = Math.cos, abs = Math.abs, max = Math.max, PI = Math.PI;

defPose('stand', 2, function (f) { return f ? C({ sp: 6, fa: [28, 84], ba: [-14, 70], bf: false, fl: [8, 10], bl: [-8, 8], y: -0.5, hd: 4 }) : C({ sp: 5, fa: [30, 78], ba: [-16, 66], bf: false, fl: [8, 10], bl: [-8, 8] }); });
defPose('walk', 4, function (f) {
  var ph = (f & 3) / 4 * PI * 2, s1 = sin(ph), c1 = cos(ph);
  return C({ sp: 7, y: -1.1 * abs(c1), fl: [26 * s1 + 2, 8 + 36 * max(0, c1)], bl: [-26 * s1 - 2, 8 + 36 * max(0, -c1)], fa: [10 - 24 * s1, 46 + 22 * max(0, -s1)], ba: [-6 + 24 * s1, 46 + 22 * max(0, s1)], lf: s1 > 0 ? 'f' : 'b', g: 'feet' });
});
defPose('run', 4, function (f) {
  var ph = (f & 3) / 4 * PI * 2, s1 = sin(ph), c1 = cos(ph);
  return C({ sp: 17, hd: 10, y: -2.4 - 2 * abs(c1), fl: [50 * s1 + 6, 12 + 80 * max(0, c1)], bl: [-50 * s1 - 4, 12 + 80 * max(0, -c1)], fa: [-8 - 52 * s1, 100], ba: [8 + 52 * s1, 100], lf: s1 > 0 ? 'f' : 'b', ex: 'e', g: 'feet' });
});
defPose('punch', 2, function (f) {
  return f ? C({ sp: 15, hd: 12, fa: [12, 112], ba: [82, 10], bf: true, fl: [26, 34], bl: [-30, 8], ex: 'e', bh: 'f', fh: 'f' })
           : C({ sp: -4, hd: -2, fa: [12, 104], ba: [-34, 142], bf: true, fl: [20, 22], bl: [-22, 12], ex: 'e' });
});
defPose('chop', 2, function (f) {
  return f ? C({ sp: 14, hd: 10, fa: [78, -6], fh: 'o', ba: [-10, 96], fl: [24, 28], bl: [-26, 8], ex: 'e' })
           : C({ sp: -6, hd: -4, fa: [152, 46], fh: 'o', ba: [-8, 96], fl: [16, 20], bl: [-18, 10], ex: 'e' });
});
defPose('kick', 2, function (f) {
  return f ? C({ sp: -20, hd: -10, fl: [82, -4], bl: [-8, 14], fa: [48, 70], ba: [-60, 44], ex: 'e', lf: 'f', fp: -10 })
           : C({ sp: -8, hd: -4, fl: [74, 98], bl: [-6, 14], fa: [30, 80], ba: [-34, 70], ex: 'e', fp: 15 });
});
defPose('bigboot', 1, function () { return C({ sp: -28, hd: -14, fl: [96, -14], bl: [-6, 16], fa: [56, 50], ba: [-70, 40], ex: 's', fp: -20 }); });
defPose('knee', 1, function () { return C({ sp: 14, hd: 20, fl: [84, 104], bl: [-4, 12], fa: [58, 84], ba: [48, 100], fh: 'o', bh: 'o', ex: 'e', fp: 20 }); });
defPose('headbutt', 1, function () { return C({ sp: 30, hd: 44, fa: [-24, 30], ba: [-34, 20], fl: [28, 36], bl: [-26, 12], ex: 's' }); });
defPose('clothesline', 2, function (f) {
  var o = C({ sp: 16, hd: 12, fa: [94, -6], fh: 'f', ba: [-50, 26], fl: [38, 30], bl: [-36, 20], ex: 'e', y: -1 });
  if (f === 0) { o.fa = [30, 20]; o.sp = 6; } return o;
});
defPose('grapple', 2, function (f) { return C({ sp: 13, hd: 10, fa: [60, 74 + f * 8], ba: [52, 84], fh: 'o', bh: 'o', fl: [18, 22], bl: [-18, 16], ex: 'e', bf: true }); });
defPose('lift', 2, function (f) { return C({ sp: -7 - f * 3, hd: -4, fa: [166, 6], ba: [172, 4], fh: 'o', bh: 'o', fl: [14, 20], bl: [-16, 16], ex: 's', bf: true }); });
defPose('carry', 1, function () { return C({ sp: -6, hd: 0, fa: [36, 108], ba: [28, 118], fh: 'o', bh: 'o', fl: [12, 22], bl: [-12, 16], ex: 'e', bf: true }); });
defPose('slamdown', 2, function (f) { return f ? C({ sp: 28, hd: 22, fa: [64, -26], ba: [58, -16], fh: 'o', bh: 'o', fl: [26, 34], bl: [-24, 14], ex: 's', bf: true }) : C({ sp: 4, fa: [150, 10], ba: [160, 8], fh: 'o', bh: 'o', fl: [14, 22], bl: [-14, 16], ex: 'e', bf: true }); });
defPose('squat', 1, function () { return C({ sp: 30, hd: 14, fa: [72, 38], ba: [64, 50], fh: 'o', bh: 'o', fl: [58, 92], bl: [42, 88], ex: 'e', bf: true }); });
defPose('bridge', 1, function () { return C({ sp: -62, hd: -108, pt: -35, fa: [-122, -30], ba: [-140, -10], fl: [44, 52], bl: [34, 56], g: 'feet', ex: 'p', y: -2 }); });
defPose('fall', 2, function (f) { return C({ sp: -34, hd: -26, fa: [104 + f * 20, 22], ba: [78, 10], fl: [34, 40], bl: [8, 56], ex: 'p', fh: 'o', bh: 'o' }); });
defPose('down', 2, function (f) { return C({ sp: -90, hd: -96, pt: -88, fa: [96, f ? 20 : 4], ba: [112, 6], fl: [84, f ? 30 : 18], bl: [94, 4], g: 'body', ex: f ? 'c' : 'p', fh: 'o', bh: 'o' }); });
defPose('downfront', 2, function (f) { return C({ sp: 90, hd: 82, pt: 88, fa: [100, 14], ba: [84, 22 + f * 12], fl: [-90, 4], bl: [-94, 4], g: 'body', ex: 'c', fh: 'o', bh: 'o', lf: 'f' }); });
defPose('sit', 2, function (f) { return C({ sp: -8, hd: -2, pt: -6, fa: [-18, 22], ba: [-36, 18], fl: [84, 6], bl: [78, 12], g: 'body', ex: f ? 'c' : 'p', lf: 'b' }); });
defPose('kneel', 2, function (f) { return C({ sp: 6 + f * 8, hd: 14 + f * 10, fa: [6, 14], ba: [-6, 16], fl: [10, 96], bl: [0, 98], g: 'body', ex: 'p' }); });
defPose('hurt', 2, function (f) { return C({ sp: 54, hd: 62, fa: [34, 104], ba: [22, 114], fh: 'o', bh: 'o', fl: [18, 30], bl: [-8, 26], ex: 'p', bf: true, y: f * 0.8 }); });
defPose('stagger', 2, function (f) { return C({ sp: -14 + f * 6, hd: -10, fa: [66, 24], ba: [-34, 44], fh: 'o', bh: 'o', fl: [28, 6], bl: [-16, 34], ex: 'p' }); });
defPose('pinned', 2, function (f) { return C({ sp: -90, hd: -92, pt: -88, fa: [162, 6], ba: [18, 6], fl: [86, f ? 20 : 4], bl: [92, 4], g: 'body', ex: 'c', fh: 'o', bh: 'o' }); });
defPose('cover', 1, function () { return C({ sp: 80, hd: 70, pt: 84, fa: [98, 16], ba: [64, 40], fl: [-82, 70], bl: [-92, 6], g: 'body', ex: 'e', fh: 'o', bh: 'o' }); });
defPose('elbowdrop', 2, function (f) { return f ? C({ sp: 72, hd: 66, pt: 76, fa: [44, 158], ba: [120, 20], fl: [-80, 14], bl: [-92, 8], ex: 'e', g: 'body' }) : C({ sp: 6, fa: [164, 40], ba: [-60, 60], fl: [18, 40], bl: [-14, 34], ex: 's' }); });
defPose('legdrop', 2, function (f) { return f ? C({ sp: -82, hd: -70, pt: -80, fa: [132, 10], ba: [54, 14], fl: [86, 0], bl: [96, 0], g: 'body', ex: 's', fp: -10, bp: -10 }) : C({ sp: -10, fa: [150, 30], ba: [-120, 20], fl: [56, 60], bl: [-10, 50], ex: 's' }); });
defPose('kneedrop', 1, function () { return C({ sp: 22, hd: 16, fa: [136, 26], ba: [-128, 20], fl: [44, 104], bl: [-12, 90], ex: 'e', g: 'body' }); });
defPose('splash', 1, function () { return C({ sp: 86, hd: 80, pt: 86, fa: [130, 10], ba: [52, 10], fl: [-84, 8], bl: [-98, 12], g: 'body', ex: 's', fh: 'o', bh: 'o' }); });
defPose('dive', 1, function () { return C({ sp: 82, hd: 78, pt: 84, fa: [108, 4], ba: [96, 4], fl: [-86, 10], bl: [-96, 6], g: 'body', ex: 's', fh: 'o', bh: 'o', bf: true }); });
defPose('dropkick', 1, function () { return C({ sp: -62, hd: -46, pt: -60, fa: [-12, 30], ba: [-60, 22], fl: [90, -4], bl: [76, 6], g: 'body', ex: 's', fp: -12, bp: -12, lf: 'b' }); });
defPose('climb', 2, function (f) { return C({ sp: -4, hd: -6, fa: [164, 16], ba: [148, 30], fl: f ? [66, 96] : [8, 20], bl: f ? [-6, 16] : [58, 98], fh: 'o', bh: 'o', ex: 'e', g: 'feet' }); });
defPose('perch', 2, function (f) { return C({ sp: 12 + f * 4, hd: 8, fa: [58, 14], ba: [-52, 16], fl: [20, 44], bl: [-16, 40], ex: 'e', fh: 'o', bh: 'o' }); });
defPose('taunt', 2, function (f) { return C({ sp: -3, hd: f ? 6 : 0, fa: [90, 92], ba: [-90, -92], fh: 'f', bh: 'f', fl: [15, 8], bl: [-15, 8], ex: 's', y: f ? -0.8 : 0 }); });
defPose('point', 1, function () { return C({ sp: 4, fa: [112, 2], fh: 'o', ba: [-14, 100], fl: [16, 10], bl: [-12, 8], ex: 's' }); });
defPose('cheer', 2, function (f) { return C({ sp: -4, hd: -4, fa: [160 + f * 8, 12], ba: [-160 - f * 8, -12], fh: 'f', bh: 'f', fl: [12, 8], bl: [-12, 8], ex: 'h', y: f ? -1.4 : 0 }); });
defPose('hold', 2, function (f) { return C({ sp: 20, hd: 14, fa: [62, 62 + f * 6], ba: [48, 74], fh: 'o', bh: 'o', fl: [24, 32], bl: [-20, 20], ex: 'e', bf: true }); });
defPose('held', 2, function (f) { return C({ sp: -2, hd: 10, fa: [74, 80 + f * 10], ba: [32, 102], fh: 'o', bh: 'o', fl: [12, 32], bl: [-14, 22], ex: 'p', bf: true, y: 0 }); });
defPose('choke', 1, function () { return C({ sp: 14, hd: 10, fa: [90, 8], fh: 'c', ba: [-10, 96], fl: [20, 24], bl: [-22, 14], ex: 'e' }); });
defPose('eyerake', 1, function () { return C({ sp: 10, hd: 8, fa: [108, 24], fh: 'c', ba: [-14, 90], fl: [18, 20], bl: [-18, 12], ex: 'e' }); });
defPose('swing', 2, function (f) { return f ? C({ sp: 26, hd: 20, fa: [76, 22], ba: [70, 28], fh: 'f', bh: 'f', ph: 'both', pa: 100, fl: [24, 30], bl: [-24, 12], ex: 's', bf: true }) : C({ sp: -8, hd: -4, fa: [160, 14], ba: [168, 10], fh: 'f', bh: 'f', ph: 'both', pa: 176, fl: [14, 22], bl: [-16, 16], ex: 'e', bf: true }); });
defPose('stomp', 2, function (f) { return f ? C({ sp: 8, fl: [30, 4], bl: [-8, 12], fa: [20, 72], ba: [-26, 60], ex: 'e', fp: 10 }) : C({ sp: -6, fl: [50, 100], bl: [-6, 12], fa: [26, 70], ba: [-30, 60], ex: 'e', fp: 25 }); });
defPose('tag', 1, function () { return C({ sp: 8, hd: 6, fa: [104, 4], fh: 'o', ba: [-16, 40], fl: [14, 12], bl: [-12, 8], ex: 's' }); });
defPose('climbcage', 2, function (f) { return C({ sp: -3, hd: -8, fa: [166, 8], ba: [150, 26], fl: f ? [56, 100] : [6, 18], bl: f ? [-6, 14] : [52, 100], fh: 'o', bh: 'o', ex: 'e', g: 'feet' }); });
defPose('bladed', 2, function (f) { return C({ sp: 8, hd: 10, fa: [170, 102], fh: f ? 'o' : 'f', ba: [-12, 40], fl: [10, 20], bl: [-10, 14], ex: 'p', g: 'feet' }); });
defPose('ref_count', 2, function (f) { return C({ sp: 28, hd: 14, fa: f ? [28, 22] : [66, 44], fh: 'o', ba: [-10, 30], bf: false, fl: [58, 58], bl: [-14, 104], g: 'body', ex: 's', lf: 'f' }); });
defPose('ref_signal', 1, function () { return C({ sp: 0, hd: 0, fa: [168, 2], fh: 'o', ba: [-6, 40], fl: [10, 8], bl: [-10, 8], ex: 's' }); });
defPose('ref_raise', 1, function () { return C({ sp: 0, hd: 0, fa: [160, 10], fh: 'o', ba: [62, 54], bh: 'o', fl: [10, 8], bl: [-10, 8], ex: 'h' }); });
defPose('ref_down', 2, function (f) { return C({ sp: -82, hd: -78, pt: -84, fa: [140, 40 + f * 10], ba: [-30, 40], fl: [60, 70], bl: [96, 6], g: 'body', ex: 'p', fh: 'o', bh: 'o' }); });
// extra choreography poses
defPose('crouch', 1, function () { return C({ sp: 20, hd: 12, fa: [48, 70], ba: [30, 86], fh: 'o', bh: 'o', fl: [34, 60], bl: [-22, 52], ex: 'e' }); });
defPose('leap', 1, function () { return C({ sp: -6, hd: -6, fa: [150, 20], ba: [-130, 20], fl: [40, 70], bl: [-8, 60], ex: 's' }); });
defPose('ropes', 2, function (f) { return C({ sp: -12, hd: -10, fa: [-70, 12], ba: [-84, 8], fl: [20, 24], bl: [-24, 20], ex: 'p', y: 0 }); });
defPose('backwards', 1, function () { return C({ sp: 4, hd: 2, fa: [14, 70], ba: [-8, 60], fl: [16, 14], bl: [-16, 12] }); });
defPose('side', 1, function () { return C({ sp: 8, hd: 6, fa: [40, 70], ba: [30, 80], fh: 'o', bh: 'o', fl: [14, 16], bl: [-16, 12], ex: 'e', bf: true }); });
PIX.POSES = Object.keys(POSEF);

// ---------------------------------------------------------------- public API: sprite()
var cache = new Map(), cacheN = 0;
var hashCache = new WeakMap();
function lookHash(look) { return lookKey(look); }
var ZERO_LOOK = { body: 'muscle', height: 1, skin: '#e0a878', hair: 'short', hairColor: '#3a2410', beard: 'none', gear: 'trunks', gearColor: '#1040c0', gearColor2: '#ffffff', boots: '#202020' };

function renderSprite(look, pname, frame, rotq, blood, prop, flash, facing) {
  var B = BODIES[look.body] || BODIES.muscle, s = (look.height || 1) * BASEH / 66;
  var pd = POSEF[pname], P = pd.fn(((frame % pd.n) + pd.n) % pd.n);
  var J = solve(look, B, s, P, rotq), pal = getPal(look, flash);
  clearBuf();
  drawFigure(look, B, s, P, J, blood, prop, flash, null);
  var r = finish(pal, facing);
  var axc = rotq ? PC : OX, ayc = rotq ? PC : OY;
  var ax = facing < 0 ? r.w - (axc - r.ox) : axc - r.ox, ay = ayc - r.oy;
  return { canvas: r.canvas, ax: ax, ay: ay, w: r.w, h: r.h };
}
function normRot(r) { var q = Math.round((r || 0) / ROT_STEP) % 24; if (q > 12) q -= 24; if (q < -12) q += 24; return q; }
PIX.ROT_STEP = ROT_STEP;
PIX.quantRot = function (r) { return normRot(r) * ROT_STEP; };
PIX.sprite = function (look, pose, opts) {
  opts = opts || {}; look = look || ZERO_LOOK;
  var facing = opts.facing === -1 ? -1 : 1, frame = opts.frame | 0, rotq = normRot(opts.rot), blood = clamp(opts.blood | 0, 0, 3), prop = opts.prop || '', flash = !!opts.flash;
  var pn = POSEF[pose] ? pose : 'stand';
  var key = (opts.lookId || lookHash(look)) + '#' + pn + '#' + frame + '#' + rotq + '#' + blood + '#' + prop + '#' + facing + '#' + (flash ? 1 : 0);
  var c = cache.get(key); if (c) return c;
  c = renderSprite(look, pn, frame, rotq, blood, prop, flash, facing);
  if (cacheN > 6000) { cache.clear(); cacheN = 0; }
  cache.set(key, c); cacheN++;
  return c;
};
PIX.drawSprite = function (g, look, pose, x, y, opts) {
  var sp = PIX.sprite(look, pose, opts); g.drawImage(sp.canvas, Math.round(x) - sp.ax, Math.round(y) - sp.ay); return sp;
};
PIX.clearSpriteCache = function () { cache.clear(); cacheN = 0; };
PIX.REACH = 32;
PIX.REF_LOOK = { body: 'stocky', height: 0.98, skin: '#e8b890', hair: 'balding', hairColor: '#5a4a3c', beard: 'none', mask: null, facepaint: null, gear: 'striped', gearColor: '#1c1824', gearColor2: '#1c1824', pattern: null, boots: '#1c1824', kneepads: null, wristtape: null, acc: 'none', tattoo: null, scars: false, chesthair: false };

// ---------------------------------------------------------------- portraits
var pcache = {};
var MOODS = { neutral: ['n', 0], angry: ['e', 0], smug: ['m', 0], hurt: ['p', 1], happy: ['h', 0], bloody: ['e', 3] };
PIX.portrait = function (look, mood, size) {
  look = look || ZERO_LOOK; size = size === 24 || size === 48 ? size : 32; mood = MOODS[mood] ? mood : 'neutral';
  var key = lookHash(look) + '#' + mood + '#' + size, c = pcache[key]; if (c) return c;
  var B = BODIES[look.body] || BODIES.muscle, md = MOODS[mood], k = size / 48 * 2.5 * (B.hs > 0.95 ? 1 : 1.04), gi = gearInfo(look);
  clearBuf();
  var cx = PC + (B.hs < 0.95 ? 0 : 0), cy = PC - size * 0.06;
  var H = { cx: cx, cy: cy, hu: { x: 0, y: -1 }, hf: { x: 1, y: 0 }, k: k * B.hs };
  var pal = getPal(look, false), sc = size / 48;
  // hair behind
  var hs = hairShapes(look), i;
  for (i = 0; i < hs.back.length; i++) poly(hpts(H, hs.back[i]), MT.HAIR, 10, headShade(H, 0.12));
  // shoulders / torso top
  var sw = Math.min(B.sw / 13.4, 1.25) * size * 0.46, top = cy + size * 0.36;
  var tm = gi.topFull ? gi.topMat : MT.SKIN, bot = PC + size * 0.5 + 4;
  var shp = [cx - size * 0.1, top - 2, cx + size * 0.1 + 2, top - 2, cx + sw * 0.9, top + size * 0.1, cx + sw * 1.1, bot, cx - sw * 1.1 + 2, bot, cx - sw * 0.9, top + size * 0.1];
  limb(cx + 0.5, cy + size * 0.2, cx + 0.5, top + 3, B.nk / 3.1 * size * 0.085, B.nk / 3.1 * size * 0.09, MT.SKIN, 5, { dk: 0.12 });
  poly(shp, tm, 5, function (x, y) { var u = clamp((x - cx) / (sw * 1.1), -1, 1); return N3(u * 0.95, -(y - top) / (size * 0.5) * 0.6, Math.sqrt(Math.max(0.05, 1 - u * u * 0.8))); });
  if (!gi.topFull) {
    var g = gi.g;
    if (g === 'singlet' || g === 'leotard' || g === 'overalls') {
      poly([cx - sw * 0.8, top + size * 0.07, cx - sw * 0.35, top - 1, cx - sw * 0.15, top + 1, cx - sw * 0.5, top + size * 0.35, cx - sw * 1.1, bot, cx - sw * 0.9, top + size * 0.1].slice(0, 12), MT.GEAR, 7, 0.55);
      poly([cx + sw * 0.8, top + size * 0.07, cx + sw * 0.35, top - 1, cx + sw * 0.15 + 2, top + 1, cx + sw * 0.5, top + size * 0.35, cx + sw * 1.1, bot, cx + sw * 0.9, top + size * 0.1], MT.GEAR, 7, 0.55);
      poly([cx - sw * 0.5, top + size * 0.34, cx + sw * 0.5, top + size * 0.34, cx + sw * 1.1, bot, cx - sw * 1.1, bot], MT.GEAR, 7, 0.5);
    } else {   // pecs hint
      ovLimb(cx - sw * 0.7, top + size * 0.2, cx - 1, top + size * 0.17, 0.5, 0.5, MT.SKIN, 0.1, 5); ovLimb(cx + 1, top + size * 0.17, cx + sw * 0.7, top + size * 0.2, 0.5, 0.5, MT.SKIN, 0.1, 5);
    }
  } else {
    var gm = MT.GEAR;
    if (gi.g === 'suit' || gi.g === 'tux') { poly([cx - size * 0.09, top - 1, cx + size * 0.12, top - 1, cx + size * 0.05, bot, cx - size * 0.02, bot], MT.SHIRT, 7, 0.75); if (gi.g === 'suit') poly([cx + 1, top + 1, cx + 3 + sc, top + 1, cx + 3, bot - 4, cx + 1, bot - 4], MT.GEAR2, 8, 0.55); else ell(cx + 1, top + 2, 3 * sc + 1, 1.6 * sc + 0.5, MT.INK, 8, { flat: 0.3 }); }
    if (gi.g === 'striped') { ovWhere(MT.GEAR2, MT.SHIRT, 0, function (x) { return (x % 4) < 2; }); }
    if (gi.g === 'furcoat') { limb(cx - sw * 0.9, top, cx + sw * 0.9, top, size * 0.08, size * 0.08, MT.GEAR, 7, { lt: 0.15 }); }
    if (gi.g === 'military') { ell(cx + sw * 0.85, top + 2, 4 * sc + 1, 2 * sc + 0.5, MT.GOLD, 8, { flat: 0.8 }); }
  }
  if (look.acc === 'chain') { ovLimb(cx - sw * 0.5, top + 1, cx - 1, top + size * 0.2, 0.55, 0.55, MT.GOLD, 0.8, 0); ovLimb(cx + 1, top + size * 0.2, cx + sw * 0.5, top + 1, 0.55, 0.55, MT.GOLD, 0.8, 0); ovEll(cx + 0.5, top + size * 0.22, 1.5 * sc + 0.5, 1.5 * sc + 0.5, MT.GOLD, 0.9, 0); }
  if (look.acc === 'dogcollar') ovLimb(cx - 3 * sc - 1, top - 1, cx + 3 * sc + 1, top - 1, 0.7, 0.7, MT.WHITE, 0.75, 0);
  drawHeadAt(look, H, md[0], md[1], null, B, 1, null);
  var half = size / 2;
  bx0 = PC - half + 1; bx1 = PC + half - 2; by0 = PC - half + 1; by1 = PC + half - 2;
  // shift so the box covers [PC-half .. PC+half)
  var r = finish(pal, 1);
  var cv = r.canvas; pcache[key] = cv; return cv;
};

// ---------------------------------------------------------------- two-person animation families
// spec = [pose, frame, x, y, rotDeg, flip, prop, blood]   (x,y px offsets from the body's base anchor: +x toward the attacker's facing, -y up;
// rot is in the BODY's own frame, + = pitching toward its face; frame -1/-2 = auto cycle; flip=1 turns the body away from its default facing)
function A(p, f, x, y, r, fl, pr, bl) { return [p, f || 0, x || 0, y || 0, r || 0, fl || 0, pr || '', bl || 0]; }
function K(t, a, d) { return { t: t, a: a, d: d }; }
var AN = {}, FB = {};
function def(name, dur, hits, sfx, shake, end, keys) { AN[name] = { dur: dur, hits: hits, hitAt: hits.length ? hits[0] : 0.5, sfx: sfx, shake: shake, end: end, keys: keys }; }
var REST = A('down', 0, 18), DN = 'down';

// ---- strikes
def('punch', 0.7, [0.52], 'punch', 0.3, { a: 'stand', d: 'hurt' }, [
  K(0, A('stand'), A('stand')), K(0.3, A('punch', 0, -3), A('stand', 1)), K(0.5, A('punch', 1, 6), A('stand', 1)), K(0.56, A('punch', 1, 6), A('hurt', 0, 2, 0, -8)),
  K(0.8, A('punch', 1, 4), A('hurt', 1, 5, 0, -10)), K(1, A('stand'), A('hurt', 0, 4, 0, -4))]);
def('chop', 0.75, [0.5], 'chop', 0.35, { a: 'stand', d: 'hurt' }, [
  K(0, A('stand'), A('stand')), K(0.32, A('chop', 0, -3), A('stand', 1)), K(0.5, A('chop', 1, 5), A('stand', 1)), K(0.56, A('chop', 1, 5), A('hurt', 0, 2, 0, -8)),
  K(0.82, A('chop', 1, 4), A('hurt', 1, 4, 0, -10)), K(1, A('stand'), A('hurt', 0, 3, 0, -4))]);
def('headbutt', 0.9, [0.5], 'punch', 0.45, { a: 'stand', d: 'hurt' }, [
  K(0, A('grapple', 0, 4), A('grapple', 0, -2)), K(0.3, A('grapple', 1, 3), A('grapple', 1, -2)), K(0.48, A('headbutt', 0, 9), A('grapple', 0, -2)),
  K(0.54, A('headbutt', 0, 9), A('hurt', 0, 0, 0, -12)), K(0.8, A('stand', 0, 6), A('stagger', 0, 6, 0, -8)), K(1, A('stand', 0, 6), A('hurt', 1, 6, 0, -4))]);
def('kick', 0.75, [0.5], 'kick', 0.35, { a: 'stand', d: 'hurt' }, [
  K(0, A('stand'), A('stand')), K(0.3, A('kick', 0, -2), A('stand', 1)), K(0.5, A('kick', 1, 4), A('stand', 1)), K(0.56, A('kick', 1, 4), A('hurt', 0, 3, 0, -10)),
  K(0.82, A('kick', 1, 3), A('hurt', 1, 5, 0, -12)), K(1, A('stand'), A('stagger', 0, 4, 0, -6))]);
def('bigboot', 1.0, [0.5], 'kick', 0.6, { a: 'stand', d: DN }, [
  K(0, A('stand'), A('stand')), K(0.3, A('kick', 0, -3), A('stand', 1)), K(0.5, A('bigboot', 0, 2), A('stand', 1)), K(0.56, A('bigboot', 0, 2), A('fall', 0, 8, -4, -45)),
  K(0.72, A('bigboot', 0, 2), A('fall', 1, 16, -14, -80)), K(0.86, A('stand', 0, 2), A('fall', 1, 22, -6, -95)), K(0.94, A('stand', 0, 2), A('down', 0, 22)), K(1, A('stand', 0, 2), A('down', 1, 22))]);
def('knee', 0.85, [0.5], 'punch', 0.4, { a: 'stand', d: 'hurt' }, [
  K(0, A('grapple', 0, 4), A('grapple', 0, -2)), K(0.3, A('grapple', 1, 4), A('grapple', 1, -2)), K(0.46, A('knee', 0, 6), A('grapple', 1, -2)),
  K(0.52, A('knee', 0, 6), A('hurt', 0, 0, 0, 6)), K(0.8, A('stand', 0, 6), A('hurt', 1, 1, 0, 10)), K(1, A('stand', 0, 6), A('hurt', 0, 1, 0, 4))]);
def('clothesline', 1.0, [0.5], 'chop', 0.6, { a: 'stand', d: DN }, [
  K(0, A('stand'), A('stand')), K(0.25, A('clothesline', 0, -4), A('stand', 1)), K(0.46, A('clothesline', 1, 12), A('stand', 1)), K(0.52, A('clothesline', 1, 14), A('fall', 0, 12, -10, -40)),
  K(0.68, A('clothesline', 1, 16), A('fall', 1, 20, -22, -85)), K(0.84, A('clothesline', 1, 16), A('fall', 1, 27, -8, -105)), K(0.92, A('stand', 0, 14), A('down', 0, 24)), K(1, A('stand', 0, 12), A('down', 1, 24))]);
def('stomp', 1.0, [0.42, 0.77], 'thud', 0.4, { a: 'stand', d: DN }, [
  K(0, A('stand', 0, 4), A('down', 0, 14)), K(0.25, A('stomp', 0, 4), A('down', 0, 14)), K(0.4, A('stomp', 1, 6), A('down', 0, 14)), K(0.5, A('stomp', 1, 6), A('down', 1, 14)),
  K(0.6, A('stomp', 0, 4), A('down', 1, 14)), K(0.75, A('stomp', 1, 6), A('down', 1, 14)), K(0.9, A('stomp', 1, 6), A('down', 0, 14)), K(1, A('stand', 0, 4), A('down', 0, 14))]);
def('choke', 1.2, [0.35, 0.6, 0.85], 'thud', 0.2, { a: 'stand', d: 'held' }, [
  K(0, A('stand'), A('stand')), K(0.2, A('choke', 0, 4), A('held', 0, -2)), K(0.4, A('choke', 0, 5), A('held', 1, -1, -1)), K(0.6, A('choke', 0, 4), A('held', 0, -2, 0, 4)), K(0.8, A('choke', 0, 5), A('held', 1, -1, -1)), K(1, A('choke', 0, 4), A('held', 0, -2))]);
def('eyerake', 0.75, [0.5], 'punch', 0.2, { a: 'stand', d: 'hurt' }, [
  K(0, A('stand'), A('stand')), K(0.35, A('eyerake', 0, 0), A('stand', 1)), K(0.5, A('eyerake', 0, 4), A('stand', 1)), K(0.56, A('eyerake', 0, 4), A('hurt', 0, 1, 0, -10)), K(0.8, A('eyerake', 0, 3), A('hurt', 1, 3, 0, -6)), K(1, A('stand'), A('hurt', 0, 3, 0, -4))]);

// ---- slams / power
var LIFTED = function (f, x, y, r) { return A('held', f, x, y, r); };
def('bodyslam', 2.2, [0.74], 'bodyslam_big', 0.9, { a: 'stand', d: DN }, [
  K(0, A('stand'), A('stand')), K(0.14, A('grapple', 0, 4), A('grapple', 0, -2)), K(0.3, A('squat', 0, 3), LIFTED(0, -4, -6, -20)), K(0.44, A('lift', 0, 2), LIFTED(0, -19, -56, -90)),
  K(0.54, A('lift', 1, 2), LIFTED(1, -20, -62, -90)), K(0.64, A('slamdown', 0, 4), A('fall', 0, -8, -52, -100)), K(0.72, A('slamdown', 1, 7), A('fall', 0, 12, -14, -90)),
  K(0.76, A('slamdown', 1, 7), A('down', 0, 18)), K(0.9, A('slamdown', 1, 6), A('down', 1, 18)), K(1, A('stand', 0, 4), A('down', 1, 20))]);
def('backbreaker', 2.1, [0.72], 'bodyslam_big', 0.7, { a: 'stand', d: DN }, [
  K(0, A('stand'), A('stand')), K(0.14, A('grapple', 0, 4), A('grapple', 0, -2)), K(0.3, A('squat', 0, 3), LIFTED(0, -4, -8, -20)), K(0.46, A('carry', 0, 2), LIFTED(0, -14, -46, -90)),
  K(0.6, A('carry', 0, 2), LIFTED(1, -14, -48, -90)), K(0.7, A('kneel', 0, 2), A('fall', 0, -10, -30, -105)), K(0.8, A('kneel', 1, 2), A('fall', 1, -8, -22, -110)),
  K(0.92, A('kneel', 0, 2), A('down', 1, 12)), K(1, A('stand', 0, 2), A('down', 1, 18))]);
def('gorillapress', 2.4, [0.88], 'bodyslam_big', 1.0, { a: 'stand', d: DN }, [
  K(0, A('stand'), A('stand')), K(0.12, A('grapple', 0, 4), A('grapple', 0, -2)), K(0.28, A('squat', 0, 3), LIFTED(0, -4, -8, -20)), K(0.46, A('lift', 0, 2), LIFTED(0, -19, -60, -90)),
  K(0.6, A('lift', 1, 2), LIFTED(1, -20, -66, -90)), K(0.72, A('lift', 1, 2), LIFTED(0, -20, -67, -90)), K(0.82, A('slamdown', 0, 4), A('fall', 0, -6, -56, -102)),
  K(0.88, A('slamdown', 1, 7), A('fall', 0, 14, -12, -90)), K(0.9, A('slamdown', 1, 7), A('down', 0, 20)), K(1, A('stand', 0, 4), A('down', 1, 20))]);
def('bearhug', 2.0, [0.3, 0.55, 0.8], 'thud', 0.3, { a: 'stand', d: 'hurt' }, [
  K(0, A('stand'), A('stand')), K(0.15, A('hold', 0, 5), A('held', 0, -3, -4)), K(0.3, A('hold', 1, 5), A('held', 1, -3, -8)), K(0.5, A('hold', 0, 5), A('held', 0, -3, -10)),
  K(0.7, A('hold', 1, 5), A('held', 1, -3, -9)), K(0.9, A('hold', 0, 5), A('held', 0, -3, -8)), K(1, A('stand', 0, 5), A('hurt', 0, 0, 0, -4))]);
def('suplex', 2.3, [0.8], 'bodyslam_big', 0.8, { a: DN, d: DN }, [
  K(0, A('stand'), A('stand')), K(0.14, A('grapple', 0, 4), A('grapple', 0, -2)), K(0.3, A('squat', 0, 3), LIFTED(0, -6, -8, -10)), K(0.46, A('lift', 0, 2), LIFTED(0, -14, -64, 175)),
  K(0.58, A('lift', 1, 2), LIFTED(1, -14, -68, 180)), K(0.7, A('fall', 0, -8, -4, -40), A('held', 1, -22, -56, 200)), K(0.78, A('fall', 1, -18, -2, -75), A('fall', 1, -10, -28, 240)),
  K(0.82, A('down', 0, -34), A('down', 0, 10)), K(1, A('down', 1, -36), A('down', 1, 12))]);
def('german', 2.3, [0.78], 'bodyslam_big', 0.8, { a: DN, d: DN }, [
  K(0, A('stand'), A('stand', 0, 0, 0, 0, 1)), K(0.16, A('grapple', 0, 9), A('stand', 1, 0, 0, 0, 1)), K(0.32, A('squat', 0, 10), A('held', 0, 0, -2, -10, 1)), K(0.5, A('bridge', 0, 8), A('held', 0, 0, -34, -80, 1)),
  K(0.64, A('bridge', 0, 6), A('held', 1, -2, -66, -150, 1)), K(0.74, A('bridge', 0, 2), A('fall', 0, -2, -40, -200, 1)), K(0.8, A('down', 0, -30), A('down', 1, -10, 0, 0, 1)),
  K(1, A('down', 1, -32), A('down', 1, -12, 0, 0, 1))]);
def('piledriver', 2.2, [0.78], 'bodyslam_big', 0.9, { a: 'kneel', d: DN }, [
  K(0, A('stand'), A('stand')), K(0.14, A('grapple', 0, 4), A('grapple', 0, -2)), K(0.3, A('squat', 0, 4), A('held', 0, -16, -14, 150)), K(0.46, A('squat', 0, 4), A('held', 1, -17, -44, 178)),
  K(0.62, A('lift', 0, 3), A('held', 1, -17, -60, 180)), K(0.72, A('kneel', 0, 4), A('held', 1, -17, -34, 180)), K(0.78, A('kneel', 0, 4), A('held', 1, -17, -2, 180)),
  K(0.9, A('kneel', 1, 4), A('down', 0, 14)), K(1, A('kneel', 1, 4), A('down', 1, 18))]);
def('ddt', 1.8, [0.7], 'bodyslam_big', 0.6, { a: DN, d: 'downfront' }, [
  K(0, A('stand'), A('stand')), K(0.14, A('grapple', 0, 4), A('grapple', 0, -2)), K(0.32, A('hold', 0, 6), A('hurt', 0, -1)), K(0.52, A('hold', 1, 6), A('hurt', 1, -1, -4)),
  K(0.66, A('fall', 0, 2, -2, -35), A('hurt', 1, -2, 0, 25)), K(0.74, A('down', 0, -34), A('downfront', 0, 14)), K(1, A('down', 1, -36), A('downfront', 1, 16))]);
def('hiptoss', 1.6, [0.66], 'bodyslam_big', 0.6, { a: 'stand', d: DN }, [
  K(0, A('stand'), A('stand')), K(0.14, A('grapple', 0, 4), A('grapple', 0, -2)), K(0.3, A('squat', 0, 3), A('held', 0, -4, -6, 20)), K(0.46, A('squat', 0, 2), A('held', 0, -8, -30, 90)),
  K(0.58, A('slamdown', 0, 3), A('fall', 0, -6, -50, 160)), K(0.66, A('slamdown', 1, 6), A('fall', 0, 8, -26, 200)), K(0.7, A('slamdown', 1, 6), A('down', 0, 22)), K(1, A('stand', 0, 4), A('down', 1, 22))]);
def('irishwhip', 2.0, [0.56], 'rope', 0.5, { a: 'stand', d: 'stand' }, [
  K(0, A('grapple', 0, 4), A('grapple', 0, -2)), K(0.14, A('chop', 1, 3), A('held', 0, 2, 0, 4)), K(0.24, A('stand', 0, 3), A('stagger', 0, 12, 0, 0, 1)), K(0.34, A('stand', 0, 3), A('run', -1, 36, 0, 0, 1)),
  K(0.5, A('stand', 0, 3), A('run', -1, 78, 0, 0, 1)), K(0.56, A('stand', 0, 3), A('ropes', 0, 84, 0, 8, 1)), K(0.64, A('stand', 0, 3), A('ropes', 1, 84, 0, -6, 0)),
  K(0.72, A('stand', 0, 3), A('run', -1, 70, 0, 0, 0)), K(0.9, A('stand', 0, 3), A('run', -1, 18, 0, 0, 0)), K(1, A('stand', 0, 3), A('stagger', 0, 8, 0, -4))]);
def('airplanespin', 2.4, [0.9], 'bodyslam_big', 0.7, { a: 'stand', d: DN }, [
  K(0, A('stand'), A('stand')), K(0.12, A('grapple', 0, 4), A('grapple', 0, -2)), K(0.26, A('lift', 0, 2), LIFTED(0, -18, -60, -90)), K(0.36, A('lift', 1, 2), LIFTED(1, -4, -64, -90, 0)),
  K(0.46, A('lift', 0, 2), LIFTED(0, 4, -64, -92, 1)), K(0.56, A('lift', 1, 2), LIFTED(1, -4, -64, -90, 1)), K(0.66, A('lift', 0, 2), LIFTED(0, -26, -62, -92, 1)),
  K(0.76, A('lift', 1, 2), LIFTED(1, -8, -66, -90, 0)), K(0.84, A('slamdown', 0, 3), A('fall', 0, 14, -44, -100)), K(0.9, A('slamdown', 1, 6), A('fall', 0, 26, -8, -92)), K(0.94, A('stand', 0, 4), A('down', 0, 26)), K(1, A('stand', 0, 4), A('down', 1, 26))]);

// ---- ground
def('elbowdrop', 1.3, [0.78], 'thud', 0.5, { a: 'kneel', d: DN }, [
  K(0, A('stand', 0, -2), A('down', 0, 16)), K(0.25, A('elbowdrop', 0, -2, 0), A('down', 0, 16)), K(0.45, A('elbowdrop', 0, 6, -26), A('down', 0, 16)), K(0.65, A('elbowdrop', 1, 14, -22, 0), A('down', 0, 16)),
  K(0.78, A('elbowdrop', 1, 20, -8, 0), A('down', 1, 16)), K(0.9, A('kneel', 0, 22, 0), A('down', 1, 16)), K(1, A('kneel', 1, 22), A('down', 0, 16))]);
def('legdrop', 1.3, [0.78], 'thud', 0.5, { a: DN, d: DN }, [
  K(0, A('stand', 0, -2), A('down', 0, 16)), K(0.25, A('legdrop', 0, -2), A('down', 0, 16)), K(0.45, A('legdrop', 0, 4, -30), A('down', 0, 16)), K(0.66, A('legdrop', 1, 0, -26, 0), A('down', 0, 16)),
  K(0.78, A('legdrop', 1, 4, -6), A('down', 1, 16)), K(0.9, A('down', 0, 0), A('down', 1, 16)), K(1, A('down', 1, 0), A('down', 0, 16))]);
def('splash', 1.5, [0.8], 'bodyslam_big', 0.8, { a: 'downfront', d: DN }, [
  K(0, A('stand', 0, -2), A('down', 0, 16)), K(0.25, A('crouch', 0, -2), A('down', 0, 16)), K(0.45, A('splash', 0, 6, -34), A('down', 0, 16)), K(0.65, A('splash', 0, 16, -30), A('down', 0, 16)),
  K(0.8, A('splash', 0, 26, -6), A('down', 1, 16)), K(0.9, A('downfront', 0, 28), A('down', 1, 16)), K(1, A('downfront', 1, 28), A('down', 0, 16))]);

// ---- aerial
def('dropkick', 1.3, [0.55], 'kick', 0.7, { a: DN, d: DN }, [
  K(0, A('stand'), A('stand')), K(0.2, A('crouch', 0, -4), A('stand', 1)), K(0.38, A('leap', 0, -6, -8), A('stand', 1)), K(0.5, A('dropkick', 0, -8, -24), A('stand', 1)),
  K(0.56, A('dropkick', 0, -8, -24), A('fall', 0, 10, -8, -50)), K(0.7, A('dropkick', 0, -2, -10, -30), A('fall', 1, 20, -22, -90)), K(0.82, A('down', 0, 0), A('fall', 1, 28, -6, -100)),
  K(0.9, A('down', 1, 0), A('down', 0, 26)), K(1, A('down', 1, 0), A('down', 1, 26))]);
def('topelbow', 2.4, [0.84], 'bodyslam_big', 0.9, { a: 'kneel', d: DN }, [
  K(0, A('climb', 0, -2), A('down', 0, 16)), K(0.12, A('climb', 1, -2, -8), A('down', 0, 16)), K(0.24, A('climb', 0, -2, -18), A('down', 0, 16)), K(0.36, A('climb', 1, -2, -24), A('down', 0, 16)),
  K(0.46, A('perch', 0, -2, -28), A('down', 0, 16)), K(0.6, A('perch', 1, 0, -28), A('down', 1, 16)), K(0.68, A('elbowdrop', 0, 6, -32), A('down', 1, 16)),
  K(0.78, A('elbowdrop', 1, 14, -16), A('down', 1, 16)), K(0.84, A('elbowdrop', 1, 20, -8), A('down', 0, 16)), K(0.93, A('kneel', 0, 22), A('down', 1, 16)), K(1, A('kneel', 1, 22), A('down', 0, 16))]);
def('crossbody', 1.5, [0.56], 'bodyslam_big', 0.8, { a: 'downfront', d: DN }, [
  K(0, A('stand'), A('stand')), K(0.2, A('crouch', 0, -2), A('stand', 1)), K(0.4, A('leap', 0, 0, -10), A('stand', 1)), K(0.52, A('dive', 0, 12, -26), A('stand', 1)),
  K(0.58, A('dive', 0, 14, -22), A('fall', 0, 12, -8, -60)), K(0.72, A('dive', 0, 24, -12), A('fall', 1, 22, -16, -90)), K(0.86, A('downfront', 0, 30, -2), A('fall', 1, 34, -4, -104)),
  K(0.94, A('downfront', 0, 30), A('down', 0, 30)), K(1, A('downfront', 1, 30), A('down', 1, 30))]);

// ---- holds (repeating struggle)
def('headlock', 1.8, [0.3, 0.6, 0.9], 'thud', 0.2, { a: 'stand', d: 'held' }, [
  K(0, A('stand'), A('stand')), K(0.14, A('grapple', 0, 5), A('grapple', 0, -2)), K(0.3, A('hold', 0, 7), A('hurt', 0, -1)), K(0.5, A('hold', 1, 7), A('hurt', 1, -1, 0, 4)), K(0.7, A('hold', 0, 7), A('hurt', 0, -1, 0, 2)),
  K(0.9, A('hold', 1, 7), A('hurt', 1, -1, 0, 4)), K(1, A('hold', 0, 7), A('held', 0, -1))]);
def('sleeper', 2.0, [0.4, 0.7], 'thud', 0.2, { a: 'stand', d: 'sit' }, [
  K(0, A('stand', 0, 4), A('stand', 0, 0, 0, 0, 1)), K(0.16, A('choke', 0, 9), A('held', 0, 0, 0, 0, 1)), K(0.4, A('choke', 0, 9), A('held', 1, 0, 0, -6, 1)), K(0.6, A('choke', 0, 9), A('hurt', 0, 0, 0, 0, 1)),
  K(0.8, A('choke', 0, 9), A('kneel', 1, 2, 0, 0, 1)), K(1, A('choke', 0, 9), A('sit', 1, 2, 0, 0, 1))]);
def('figurefour', 2.2, [0.5, 0.8], 'thud', 0.2, { a: 'sit', d: DN }, [
  K(0, A('stand', 0, 2), A('down', 0, 16)), K(0.3, A('kneel', 0, 6), A('down', 0, 16)), K(0.5, A('sit', 0, 6), A('down', 1, 16)), K(0.75, A('sit', 1, 6), A('down', 0, 16)), K(1, A('sit', 0, 6), A('down', 1, 16))]);
def('bostoncrab', 2.2, [0.5, 0.8], 'thud', 0.2, { a: 'stand', d: 'downfront' }, [
  K(0, A('stand', 0, 2), A('downfront', 0, 16)), K(0.3, A('squat', 0, 6), A('downfront', 0, 16)), K(0.5, A('hold', 0, 8), A('downfront', 0, 18, -6, 12)), K(0.75, A('hold', 1, 8), A('downfront', 1, 18, -8, 14)), K(1, A('hold', 0, 8), A('downfront', 0, 18, -6, 12))]);
def('abstretch', 2.0, [0.5, 0.8], 'thud', 0.2, { a: 'stand', d: 'held' }, [
  K(0, A('stand'), A('stand')), K(0.16, A('grapple', 0, 5), A('grapple', 0, -2)), K(0.34, A('hold', 0, 8), A('held', 1, 0, -2, -14, 1)), K(0.6, A('hold', 1, 8), A('held', 0, 0, -2, -22, 1)), K(0.85, A('hold', 0, 8), A('held', 1, 0, -2, -16, 1)), K(1, A('hold', 1, 8), A('held', 0, 0, -2, -22, 1))]);
def('claw', 1.6, [0.4, 0.7], 'thud', 0.2, { a: 'stand', d: 'hurt' }, [
  K(0, A('stand'), A('stand')), K(0.2, A('choke', 0, 4), A('held', 0, -1)), K(0.4, A('choke', 0, 4), A('hurt', 0, -1, 0, -4)), K(0.6, A('choke', 0, 4), A('hurt', 1, -1, 0, 4)), K(0.8, A('choke', 0, 4), A('hurt', 0, -1, 0, -4)), K(1, A('stand', 0, 3), A('hurt', 1, -1))]);

// ---- pins
def('cover', 2.6, [0.55, 0.7, 0.85], 'count', 0.5, { a: 'cover', d: 'down' }, [
  K(0, A('stand', 0, 2), A('down', 0, 16)), K(0.2, A('crouch', 0, 10), A('down', 0, 16)), K(0.36, A('kneel', 0, 28), A('down', 0, 16)), K(0.5, A('cover', 0, 38, -2), A('pinned', 0, 16)),
  K(0.7, A('cover', 0, 38, -2), A('pinned', 1, 16)), K(1, A('cover', 0, 38, -2), A('pinned', 0, 16))]);
def('rollup', 1.8, [0.7, 0.8, 0.9], 'count', 0.4, { a: 'cover', d: 'down' }, [
  K(0, A('stand'), A('stand')), K(0.14, A('grapple', 0, 4), A('grapple', 0, -2)), K(0.3, A('crouch', 0, 6), A('stand', 0, 2, 0, 8)), K(0.44, A('crouch', 0, 12, -4, 20), A('fall', 0, 8, -20, -50)),
  K(0.58, A('kneel', 0, 22), A('fall', 1, 16, -8, -90)), K(0.66, A('cover', 0, 34, -2), A('pinned', 0, 16)), K(1, A('cover', 0, 34, -2), A('pinned', 1, 16))]);

// ---- cheating
def('foreignobject', 1.4, [0.64], 'chair', 0.5, { a: 'stand', d: DN }, [
  K(0, A('stand'), A('stand')), K(0.2, A('hold', 0, 2), A('stand', 1)), K(0.36, A('point', 0, 0, 0, 0, 0, 'object'), A('stand', 1)), K(0.52, A('punch', 0, -2, 0, 0, 0, 'object'), A('stand', 0)),
  K(0.62, A('punch', 1, 6, 0, 0, 0, 'object'), A('stand', 0)), K(0.68, A('punch', 1, 6, 0, 0, 0, 'object'), A('fall', 0, 8, -4, -40)), K(0.84, A('stand', 0, 4, 0, 0, 0, 'object'), A('fall', 1, 20, -12, -90)), K(0.94, A('stand', 0, 4, 0, 0, 0, 'object'), A('down', 0, 22)), K(1, A('stand', 0, 4, 0, 0, 0, 'object'), A('down', 1, 22))]);
def('chairshot', 1.4, [0.56], 'chair', 0.7, { a: 'stand', d: DN }, [
  K(0, A('stand', 0, 0, 0, 0, 0, 'chair'), A('stand')), K(0.2, A('swing', 0, -2, 0, 0, 0, 'chair'), A('stand', 1)), K(0.44, A('swing', 0, -3, 0, 0, 0, 'chair'), A('stand', 1)), K(0.52, A('swing', 1, 6, 0, 0, 0, 'chair'), A('stand', 1)),
  K(0.58, A('swing', 1, 6, 0, 0, 0, 'chair'), A('fall', 0, 6, -4, -30)), K(0.76, A('swing', 1, 6, 0, 0, 0, 'chair'), A('fall', 1, 16, -14, -82)), K(0.9, A('stand', 0, 4, 0, 0, 0, 'chair'), A('down', 0, 22)), K(1, A('stand', 0, 4, 0, 0, 0, 'chair'), A('down', 1, 22))]);
def('powder', 1.4, [0.5], 'punch', 0.2, { a: 'stand', d: 'hurt' }, [
  K(0, A('stand'), A('stand')), K(0.25, A('hold', 0, 0), A('stand', 1)), K(0.46, A('eyerake', 0, 4), A('stand', 1)), K(0.52, A('eyerake', 0, 4), A('hurt', 0, 2, 0, -10)),
  K(0.7, A('taunt', 0, 2), A('hurt', 1, 0, 0, 0, 1)), K(0.85, A('taunt', 1, 2), A('stagger', 0, 4, 0, 6, 1)), K(1, A('taunt', 0, 2), A('hurt', 0, 6, 0, 0, 1))]);

// ---- corner
(function () {
  var k = [K(0, A('stand', 0, 6), A('held', 0, 8, 0, 0))], i, t;
  var h = [];
  for (i = 0; i < 10; i++) { t = 0.1 + i * 0.085; k.push(K(t, A('punch', 0, 8, 0), A('held', i & 1, 8 + (i & 1), 0, i & 1 ? -3 : 3))); h.push(t + 0.04); k.push(K(t + 0.04, A('punch', 1, 10, 0), A('held', (i + 1) & 1, 9, 0, i & 1 ? -4 : 4))); }
  k.push(K(1, A('stand', 0, 8), A('hurt', 0, 8)));
  def('tenpunch', 2.0, h, 'punch', 0.25, { a: 'stand', d: 'hurt' }, k);
})();
def('cornersplash', 1.4, [0.6], 'bodyslam_big', 0.7, { a: 'stand', d: 'sit' }, [
  K(0, A('stand', 0, -2), A('sit', 0, 14)), K(0.2, A('crouch', 0, -2), A('sit', 0, 14)), K(0.4, A('run', -1, 6), A('sit', 0, 14)), K(0.56, A('clothesline', 1, 14), A('sit', 0, 14)), K(0.62, A('clothesline', 1, 16), A('sit', 1, 15)),
  K(0.8, A('stagger', 0, 8), A('sit', 1, 14)), K(1, A('stand', 0, 6), A('sit', 0, 14))]);

// ---- misc
def('taunt', 1.4, [], null, 0, { a: 'stand', d: 'down' }, [
  K(0, A('stand', 0, 4), A('down', 0, 16)), K(0.2, A('taunt', 0, 4), A('down', 0, 16)), K(0.4, A('taunt', 1, 4), A('down', 1, 16)), K(0.6, A('taunt', 0, 4), A('down', 1, 16)), K(0.8, A('taunt', 1, 4), A('down', 0, 16)), K(1, A('stand', 0, 4), A('down', 0, 16))]);
def('tag', 0.9, [0.45], 'punch', 0.1, { a: 'stand', d: 'stand' }, [
  K(0, A('stand', 0, -4), A('stand', 0, 2)), K(0.3, A('tag', 0, -6), A('tag', 0, 4)), K(0.5, A('tag', 0, -6), A('tag', 0, 4)), K(0.7, A('tag', 0, -6), A('tag', 0, 4)), K(1, A('stand', 0, -4), A('stand', 0, 2))]);
def('bladejob', 2.2, [0.3], 'punch', 0.3, { a: 'stand', d: 'hurt' }, [
  K(0, A('stand'), A('stand')), K(0.25, A('punch', 0, -3), A('stand', 1)), K(0.32, A('punch', 1, 6), A('hurt', 0, 2, 0, -8)), K(0.5, A('stand', 0, 2), A('hurt', 1, 3, 0, -6)),
  K(0.62, A('stand', 0, 2), A('bladed', 0, 3, 0, 0, 0, '', 1)), K(0.78, A('stand', 0, 2), A('bladed', 1, 3, 0, 0, 0, '', 2)), K(0.9, A('stand', 0, 2), A('bladed', 0, 3, 0, 0, 0, '', 2)), K(1, A('stand', 0, 2), A('hurt', 0, 3, 0, 0, 0, '', 3))]);
def('refbump', 1.3, [0.5], 'bodyslam_big', 0.6, { a: 'stand', d: DN }, [
  K(0, A('stand'), A('stand')), K(0.25, A('clothesline', 0, -2), A('stand', 1)), K(0.46, A('clothesline', 1, 12), A('stand', 1)), K(0.52, A('clothesline', 1, 14), A('fall', 0, 10, -6, -35)),
  K(0.7, A('clothesline', 1, 14), A('fall', 1, 20, -14, -80)), K(0.86, A('stand', 0, 12), A('ref_down', 0, 26)), K(1, A('stand', 0, 12), A('ref_down', 1, 26))]);
def('lockup', 1.4, [0.3, 0.7], 'thud', 0.2, { a: 'stand', d: 'held' }, [
  K(0, A('stand'), A('stand')), K(0.15, A('grapple', 0, 5), A('grapple', 0, -2)), K(0.3, A('grapple', 1, 7), A('grapple', 1, -1, 0, 4)), K(0.5, A('grapple', 0, 5), A('grapple', 0, -3, 0, -3)),
  K(0.7, A('grapple', 1, 3), A('grapple', 1, -4, 0, -6)), K(1, A('grapple', 0, 4), A('held', 0, -2))]);
def('postslam', 2.0, [0.78], 'bodyslam_big', 0.8, { a: 'stand', d: 'sit' }, [
  K(0, A('stand'), A('stand')), K(0.14, A('grapple', 0, 4), A('grapple', 0, -2)), K(0.3, A('squat', 0, 3), LIFTED(0, -4, -6, -20)), K(0.5, A('lift', 0, 2), LIFTED(0, -19, -58, -90)),
  K(0.64, A('slamdown', 0, 4), A('fall', 0, 4, -42, -90)), K(0.76, A('slamdown', 1, 8), A('fall', 0, 30, -22, -70)), K(0.8, A('slamdown', 1, 8), A('hurt', 0, 38, 0, -20)), K(1, A('stand', 0, 6), A('sit', 1, 38))]);
def('cageram', 1.7, [0.6], 'bodyslam_big', 0.9, { a: 'stand', d: 'sit' }, [
  K(0, A('stand'), A('stand')), K(0.14, A('grapple', 0, 4), A('grapple', 0, -2)), K(0.34, A('hold', 0, 10), A('hurt', 0, 4, 0, 0)), K(0.52, A('hold', 1, 22), A('hurt', 1, 16, 0, 6)),
  K(0.6, A('hold', 1, 26), A('hurt', 1, 20, 0, 14)), K(0.78, A('stand', 0, 24), A('stagger', 0, 18, 0, -10)), K(1, A('stand', 0, 24), A('sit', 1, 18))]);
(function () {
  var k = [K(0, A('stand', 0, 14), A('kneel', 0, 22))], i;
  for (i = 0; i < 8; i++) k.push(K(0.1 + i * 0.1, A('climbcage', i & 1, 18, -i * 6.5), A('kneel', i & 1, 22)));
  k.push(K(0.95, A('climbcage', 0, 18, -52), A('kneel', 0, 22))); k.push(K(1, A('climbcage', 1, 18, -54), A('kneel', 1, 22)));
  def('cageclimb', 2.4, [], null, 0, { a: 'stand', d: 'hurt' }, k);
})();

// ---- fallbacks:  family -> [base, overrides]
FB = { forearm: ['punch', { sfx: 'chop' }], superkick: ['kick', { shake: 0.6, dur: 0.9 }], lariat: ['clothesline', { dur: 1.05 }], shoulderblock: ['clothesline', { dur: 0.9 }], lowblow: ['kick', { sfx: 'thud' }],
  powerslam: ['bodyslam', { dur: 2.3 }], atomicdrop: ['backbreaker', {}], samoandrop: ['bodyslam', {}], chokeslam: ['gorillapress', {}], spinebuster: ['bodyslam', { dur: 2.1 }],
  bellytobelly: ['suplex', {}], brainbuster: ['piledriver', { dur: 2.1 }], northernlights: ['suplex', {}], tombstone: ['piledriver', {}],
  neckbreaker: ['ddt', {}], bulldog: ['ddt', { dur: 1.5 }], legsweep: ['ddt', { dur: 1.4 }], armdrag: ['hiptoss', { dur: 1.3 }], cornerwhip: ['irishwhip', {}], giantswing: ['airplanespin', {}],
  kneedrop: ['elbowdrop', {}], topsplash: ['topelbow', {}], missiledropkick: ['dropkick', {}], divingheadbutt: ['topelbow', {}], moonsault: ['topelbow', {}], flyingknee: ['crossbody', {}],
  armbar: ['headlock', {}], camelclutch: ['bostoncrab', {}], chinlock: ['sleeper', { dur: 1.8 }], surfboard: ['bostoncrab', {}], scorpion: ['bostoncrab', {}], cobraclutch: ['sleeper', {}],
  sunsetflip: ['rollup', {}], schoolboy: ['rollup', { dur: 1.6 }], beltshot: ['chairshot', {}], caneshot: ['chairshot', {}], bottleshot: ['chairshot', { sfx: 'thud' }],
  railthrow: ['irishwhip', {}], cageescape: ['cageclimb', {}] };
var FBPROP = { beltshot: 'belt', caneshot: 'cane', bottleshot: 'bottle' };
PIX.ANIMS = {};
Object.keys(AN).forEach(function (n) { var d = AN[n]; PIX.ANIMS[n] = { dur: d.dur, hitAt: d.hitAt, end: d.end, hits: d.hits.slice(), handmade: true }; });
Object.keys(FB).forEach(function (n) {
  var b = AN[FB[n][0]], o = FB[n][1], dd = {};
  for (var k in b) dd[k] = b[k]; for (k in o) dd[k] = o[k];
  dd.fallbackOf = FB[n][0]; if (FBPROP[n]) dd.prop = FBPROP[n]; AN[n] = dd;
  PIX.ANIMS[n] = { dur: dd.dur, hitAt: dd.hitAt, end: dd.end, hits: dd.hits.slice(), handmade: false, fallback: FB[n][0] };
});
function ease(u) { return u * u * (3 - 2 * u); }
PIX.anim = function (family, t) {
  var d = AN[family] || AN.punch; t = t < 0 ? 0 : t > 1 ? 1 : t;
  var ks = d.keys, i = 0; while (i < ks.length - 2 && t >= ks[i + 1].t) i++;
  var k0 = ks[i], k1 = ks[Math.min(i + 1, ks.length - 1)], u = k1.t > k0.t ? clamp((t - k0.t) / (k1.t - k0.t), 0, 1) : 1;
  var e = ease(u);
  function body(a0, a1, isD) {
    var rot = a0[4] + (a1[4] - a0[4]) * e, q = normRot(rot * D2R), x = a0[2] + (a1[2] - a0[2]) * e, y = a0[3] + (a1[3] - a0[3]) * e;
    var fr = a0[1]; if (fr === -1) fr = Math.floor(t * d.dur * 10) % 4; else if (fr === -2) fr = Math.floor(t * d.dur * 6) % 2;
    var fl = a0[5] ? true : false, prop = (!isD && d.prop && a0[6]) ? d.prop : (a0[6] || null);
    var bl = a0[7] + (a1[7] - a0[7]) * (u > 0.5 ? 1 : 0);
    return { pose: a0[0], frame: fr, x: Math.round(x * 1.5), y: Math.round(y * 1.5) - (q ? PIV : 0), rot: q * ROT_STEP, flip: fl, face: (isD ? -1 : 1) * (fl ? -1 : 1), prop: prop, blood: Math.round(bl) };
  }
  var hit = false, hs = 0, i2;
  for (i2 = 0; i2 < d.hits.length; i2++) { var dt = t - d.hits[i2]; if (dt >= 0 && dt < 0.05) hit = true; if (dt >= 0 && dt < 0.14) hs = Math.max(hs, 1 - dt / 0.14); }
  return { a: body(k0.a, k1.a, false), d: body(k0.d, k1.d, true), hit: hit, sfx: hit ? d.sfx : null, shake: hs * (d.shake || 0), t: t };
};
})();
