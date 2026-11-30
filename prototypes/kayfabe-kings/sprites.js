// PROTOTYPE - NOT FOR PRODUCTION
// Kayfabe Kings - procedural sprite library. Early-90s arcade wrestling look: chunky outlines,
// big heads, loud colours. Everything is canvas paths (no images, no emoji, no glyph art).
window.SPRITES = (function () {
'use strict';

var OL = '#1a0f1e';                       // outline colour
var PI = Math.PI, sin = Math.sin, cos = Math.cos, rd = Math.round, D2R = PI / 180;
var OBL = 0.62;                           // oblique squash for torso width when body lies down / bends

/* ---------------------------------------------------------------- colour helpers */
function h2r(h) {
  h = String(h || '#888888');
  if (h[0] !== '#') return [136, 136, 136];
  if (h.length === 4) h = '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3];
  var n = parseInt(h.slice(1, 7), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function r2h(r, g, b) {
  function c(v) { return ('0' + Math.max(0, Math.min(255, Math.round(v))).toString(16)).slice(-2); }
  return '#' + c(r) + c(g) + c(b);
}
// amt -1..1 : negative mixes toward a purple-black shadow, positive toward warm white
function shade(hex, amt) {
  var c = h2r(hex), k = Math.abs(amt), t = amt < 0 ? [34, 10, 52] : [255, 246, 214];
  return r2h(c[0] + (t[0] - c[0]) * k, c[1] + (t[1] - c[1]) * k, c[2] + (t[2] - c[2]) * k);
}
var _tc = {};
function tone(c) {
  return _tc[c] || (_tc[c] = { b: c, hi: shade(c, 0.32), lo: shade(c, -0.33), dk: shade(c, -0.58) });
}
function hash(n) { n = Math.sin(n * 127.1 + 311.7) * 43758.5453; return n - Math.floor(n); }
function mix(a, b, k) { return a + (b - a) * k; }

/* ---------------------------------------------------------------- draw primitives */
function path(ctx, pts, close) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  if (close !== false) ctx.closePath();
}
// filled polygon with outline drawn OUTSIDE the edge (ol = visible outline thickness)
function poly(ctx, pts, fill, ol) {
  if (ol === undefined) ol = 2;
  path(ctx, pts);
  ctx.lineJoin = 'round';
  if (ol) { ctx.lineWidth = ol * 2; ctx.strokeStyle = OL; ctx.stroke(); }
  ctx.fillStyle = fill; ctx.fill();
}
function seg(ctx, a, b, w, c, cap) {
  ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
  ctx.lineWidth = w; ctx.strokeStyle = c; ctx.lineCap = cap || 'round'; ctx.stroke();
}
function pline(ctx, pts, w, c, cap) {
  path(ctx, pts, false); ctx.lineWidth = w; ctx.strokeStyle = c; ctx.lineCap = cap || 'round'; ctx.lineJoin = 'round'; ctx.stroke();
}
function rectP(x, y, w, h) { return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; }
function chamf(x, y, w, h, c) { // chamfered rectangle polygon (pixel-art rounded)
  return [[x + c, y], [x + w - c, y], [x + w, y + c], [x + w, y + h - c], [x + w - c, y + h], [x + c, y + h], [x, y + h - c], [x, y + c]];
}
function ell(ctx, x, y, rx, ry, fill, ol) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, PI * 2);
  if (ol) { ctx.lineWidth = ol * 2; ctx.strokeStyle = OL; ctx.stroke(); }
  ctx.fillStyle = fill; ctx.fill();
}
function circPoly(cx, cy, r, n, rot) {
  var pts = [];
  for (var i = 0; i < n; i++) { var a = (rot || 0) + i * PI * 2 / n; pts.push([rd(cx + cos(a) * r), rd(cy + sin(a) * r)]); }
  return pts;
}
function star(cx, cy, ro, ri, n, rot) {
  var pts = [];
  for (var i = 0; i < n * 2; i++) { var r = i % 2 ? ri : ro, a = (rot === undefined ? -PI / 2 : rot) + i * PI / n; pts.push([cx + cos(a) * r, cy + sin(a) * r]); }
  return pts;
}
function glow(ctx, x, y, r, c, a) {
  var g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save(); ctx.globalAlpha = a === undefined ? 1 : a; ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore();
}

/* ---------------------------------------------------------------- limb chains */
var LX = 1;  // facing, so highlights stay on the screen-left whichever way a figure faces
function lightN(a, b) {
  var dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  if (nx * (-LX) + ny * (-1) < 0) { nx = -nx; ny = -ny; }
  return [nx, ny];
}
// segs: [[a,b,w],...] drawn as one outlined shape (outline pass first, then fills) so joints merge
function chainSegs(ctx, segs, col, ol, flat) {
  ol = ol === undefined ? 2 : ol;
  var T = tone(col), i, s;
  if (ol) for (i = 0; i < segs.length; i++) { s = segs[i]; seg(ctx, s[0], s[1], s[2] + ol * 2, OL); }
  for (i = 0; i < segs.length; i++) {
    s = segs[i];
    seg(ctx, s[0], s[1], s[2], T.b);
    if (!flat && s[2] >= 5) {
      var n = lightN(s[0], s[1]), o = s[2] * 0.27, bw = Math.max(1.5, s[2] * 0.3);
      seg(ctx, [s[0][0] - n[0] * o, s[0][1] - n[1] * o], [s[1][0] - n[0] * o, s[1][1] - n[1] * o], bw, T.lo, 'butt');
      seg(ctx, [s[0][0] + n[0] * o, s[0][1] + n[1] * o], [s[1][0] + n[0] * o, s[1][1] + n[1] * o], bw, T.hi, 'butt');
    }
  }
}
function chain(ctx, P, W, col, ol, flat) {
  var segs = [];
  for (var i = 0; i < P.length - 1; i++) segs.push([P[i], P[i + 1], W[i]]);
  chainSegs(ctx, segs, col, ol, flat);
}
function lerp2(a, b, k) { return [mix(a[0], b[0], k), mix(a[1], b[1], k)]; }
function dirD(a) { a *= D2R; return [sin(a), cos(a)]; }       // limb direction, 0 = down, + = toward +x
function upD(a) { a *= D2R; return [sin(a), -cos(a)]; }       // body direction, 0 = up
function add(a, b, k) { k = k === undefined ? 1 : k; return [a[0] + b[0] * k, a[1] + b[1] * k]; }
function snap(a) { return [rd(a[0]), rd(a[1])]; }

/* ---------------------------------------------------------------- body types */
var BODY = {
  lean:   { TL: 25, sx: 0.96, sy: 1.04, arm: 8,  leg: 9,  hip: 5,  prof: [8, 8, 9, 12],      belly: 0, head: 1.02, jaw: 0.85 },
  muscle: { sx: 1.06, sy: 1.00, arm: 16, leg: 13, hip: 7,  prof: [9, 10, 17, 26],    belly: 0, head: 0.88, jaw: 1.2 },
  heavy:  { TL: 27, sx: 1.06, sy: 1.00, arm: 12, leg: 14, hip: 9,  prof: [19, 25, 26, 20],   belly: 9, head: 0.96, jaw: 1.1 },
  giant:  { sx: 1.12, sy: 1.26, arm: 14, leg: 14, hip: 9,  prof: [14, 16, 20, 26],   belly: 0, head: 0.92, jaw: 1.2 },
  stocky: { sx: 1.12, sy: 0.82, arm: 14, leg: 14, hip: 9,  prof: [17, 18, 21, 24],   belly: 2, head: 1.14, jaw: 1.1 },
  fat:    { TL: 28, sx: 1.04, sy: 0.96, arm: 12, leg: 16, hip: 11, prof: [26, 32, 32, 22],   belly: 10, head: 1.04, jaw: 1.0 }
};

function normLook(l) {
  l = l || {};
  return {
    body: BODY[l.body] ? l.body : 'lean', skin: l.skin || '#e0a878', hair: l.hair || 'short',
    hairColor: l.hairColor || '#3a2410', beard: l.beard || 'none', mask: l.mask || null,
    facepaint: l.facepaint || null, gear: l.gear || 'trunks', gearColor: l.gearColor || '#1040c0',
    gearColor2: l.gearColor2 || '#ffffff', boots: l.boots || '#202020', acc: l.acc || 'none',
    prop: l.prop || null, chain: !!l.chain
  };
}
function gearInfo(L) {
  var c1 = L.gearColor, c2 = L.gearColor2, g = L.gear;
  switch (g) {
    case 'singlet':  return { torso: 'singlet', leg: 'short', legC: c1, armC: null, c1: c1, c2: c2 };
    case 'tights':   return { torso: null, leg: 'full', legC: c1, armC: null, c1: c1, c2: c2, band: true };
    case 'longjohns':return { torso: 'longjohns', leg: 'full', legC: c1, armC: c1, c1: c1, c2: c2 };
    case 'overalls': return { torso: 'overalls', leg: 'full', legC: c1, armC: null, c1: c1, c2: c2 };
    case 'kilt':     return { torso: null, leg: 'none', legC: c1, armC: null, c1: c1, c2: c2, kilt: true };
    case 'ref':      return { torso: 'ref', leg: 'full', legC: '#17141c', armC: '#f2f0ea', c1: '#17141c', c2: '#f2f0ea', stripes: true };
    case 'suit':     return { torso: 'suit', leg: 'full', legC: c1, armC: c1, c1: c1, c2: c2 };
    case 'fur':      return { torso: 'fur', leg: 'full', legC: c2, armC: c1, c1: c1, c2: c2 };
    case 'uniform':  return { torso: 'uniform', leg: 'full', legC: c1, armC: c1, c1: c1, c2: c2 };
    case 'robe':     return { torso: 'robe', leg: 'robe', legC: c1, armC: c1, c1: c1, c2: c2 };
    default:         return { torso: null, leg: 'short', legC: c1, armC: null, c1: c1, c2: c2, band: true };
  }
}

/* ---------------------------------------------------------------- poses
   Angles in degrees, screen space: 0 = hanging down, +90 = toward +x (facing), 180 = straight up.
   tor = torso angle from vertical (+ leans forward), f/n = far/near arm [upper, fore], lf/ln = far/near leg [thigh, shin]. */
var POSES = {
  stand: function (t) { var s = sin(t * 3.4); return { tor: 4, f: [-22, -150 + s * 4], n: [22, 150 - s * 4], lf: [-10, -4], ln: [10, 4], face: 'neutral', dy: -rd((s * 0.5 + 0.5) * 2) }; },
  walk: function (t) { var a = sin(t * 7) * 30, b = Math.abs(sin(t * 7)); return { tor: 6, f: [-a * 0.8, -a * 0.8 + 35], n: [a * 0.8, a * 0.8 + 35], lf: [a, a - 22], ln: [-a, -a - 22], face: 'neutral', dy: -rd(b * 2) }; },
  punch: function () { return { tor: 14, hd: -6, f: [-34, -155], n: [86, 90], lf: [-34, -30], ln: [48, 6], face: 'angry', lines: [[26, -50, 40, -50], [30, -56, 46, -57]] }; },
  chop: function () { return { open: true, tor: 2, hd: -4, f: [-38, -160], n: [152, 104], lf: [-20, -12], ln: [26, 8], face: 'shout' }; },
  kick: function () { return { tor: -16, hd: 8, f: [-78, -66], n: [48, 30], lf: [-5, -2], ln: [88, 94], face: 'angry', lines: [[26, -52, 36, -58]] }; },
  grapple: function () { return { open: true, tor: 24, hd: -10, f: [64, 74], n: [84, 98], lf: [-38, -10], ln: [42, -6], face: 'angry' }; },
  lift: function () { return { open: true, tor: -8, hd: -8, f: [-164, -174], n: [164, 174], lf: [-20, -4], ln: [20, 4], face: 'shout', dy: 0 }; },
  slam: function () { return { tor: 44, hd: 6, f: [26, 8], n: [50, 24], lf: [-32, -14], ln: [38, -6], face: 'shout' }; },
  down: function () { return { tor: -90, hd: 0, ha: -80, hip: [18, -13], f: [96, 160], n: [-108, -98], lf: [60, -4], ln: [128, 24], face: 'pain', sh: 44 }; },
  pin: function () { return { tor: 90, hd: 0, ha: 70, hip: [-28, -52], f: [60, 140], n: [14, 4], lf: [-84, -100], ln: [-96, -84], face: 'angry', sh: 44 }; },
  pinned: function () { return { tor: -90, hd: 0, ha: -90, hip: [20, -13], f: [96, 96], n: [100, 98], lf: [80, 88], ln: [92, 94], face: 'ko', sh: 44 }; },
  fly: function () { return { tor: 90, hd: -10, ha: 40, hip: [-12, -62], f: [78, 88], n: [100, 92], lf: [-84, -92], ln: [-92, -100], face: 'shout', lines: [[-70, -80, -50, -80], [-80, -62, -56, -62], [-72, -46, -52, -46]], sh: 40 }; },
  climb: function () { return { tor: 22, hd: -6, f: [-168, -176], n: [76, 48], lf: [40, -32], ln: [60, -24], face: 'angry' }; },
  hold: function () { return { tor: 30, hd: -10, f: [78, 128], n: [58, 168], lf: [-36, -12], ln: [34, -8], face: 'angry', lines: [[34, -56, 40, -64], [40, -52, 48, -58]] }; },
  held: function () { return { tor: 50, hd: 16, f: [-28, -6], n: [100, 82], lf: [-22, -20], ln: [22, -4], face: 'pain' }; },
  dropkick: function () { return { tor: -76, hd: 0, ha: -40, hip: [-8, -60], f: [-120, -150], n: [-140, -166], lf: [76, 80], ln: [70, 74], face: 'shout', lines: [[-70, -80, -44, -76], [-66, -62, -44, -60], [-62, -98, -44, -92]], sh: 40 }; },
  elbowdrop: function () { return { tor: 68, hd: 0, ha: 40, hip: [-10, -48], f: [-132, -170], n: [6, 160], lf: [-52, -74], ln: [-40, -78], face: 'shout', lines: [[-36, -110, -36, -88], [-20, -116, -20, -94], [-52, -108, -52, -90]], sh: 36 }; },
  stomp: function () { return { tor: -6, hd: 4, f: [-56, -42], n: [46, 22], lf: [-8, -2], ln: [84, 10], face: 'angry', lines: [[22, -4, 22, 4], [30, -6, 34, 2]] }; },
  taunt: function (t) { var s = sin(t * 5); return { tor: -4, hd: -6, f: [-96, -176 - s * 3], n: [96, 176 + s * 3], lf: [-16, -6], ln: [16, 6], face: 'shout', dy: -rd((s * 0.5 + 0.5) * 2) }; },
  hurt: function () { return { tor: 74, hd: 16, f: [10, 0], n: [24, 4], lf: [6, -14], ln: [26, -8], face: 'pain' }; },
  sell: function (t) { var s = sin(t * 9); return { open: true, tor: -24, hd: -10, f: [-104 + s * 4, -66], n: [72, 112 - s * 4], lf: [-34, -30], ln: [18, 4], face: 'pain' }; },
  // referee / manager poses
  r_stand: function (t) { var s = sin(t * 3); return { tor: 2, f: [-18, -50], n: [20, 60], lf: [-8, -2], ln: [8, 2], face: 'neutral', dy: -rd((s * 0.5 + 0.5) * 1) }; },
  r_count: function (t) { var s = sin(t * 10); return { tor: 30, hd: -8, f: [-30, -20], n: [60 + s * 14, 20 + s * 20], lf: [-30, -10], ln: [44, -22], face: 'shout' }; },
  r_dq: function (t) { var s = sin(t * 12) * 6; return { tor: -2, f: [44 + s, 162 + s], n: [-44 - s, -162 - s], lf: [-10, -4], ln: [10, 4], face: 'shout' }; },
  r_raise: function () { return { tor: 0, f: [-36, 40], n: [168, 176], lf: [-10, -4], ln: [10, 4], face: 'shout' }; }
};

/* ---------------------------------------------------------------- the big shared figure routine */
function drawFigure(ctx, L, P, x, y, scale, facing, t) {
  var B = BODY[L.body], G = gearInfo(L), SK = tone(L.skin);
  var TL = B.TL || 24, U = 15, F = 14, T1 = 20, T2 = 20, ol = 2;
  LX = facing;
  var a = (P.tor || 0) * D2R, d = [sin(a), -cos(a)], p = [cos(a), sin(a) * OBL];
  var ap = Math.abs(P.tor || 0) >= 80 ? a : a * 0.3, pp = [cos(ap), sin(ap) * OBL];
  function legDrop(l) { return T1 * cos(l[0] * D2R) + T2 * cos(l[1] * D2R); }
  var hip = P.hip ? [P.hip[0], P.hip[1]] : [P.hx || 0, -(Math.max(legDrop(P.lf), legDrop(P.ln)) + 4)];
  hip[1] += P.dy || 0; hip = snap(hip);
  var prof = B.prof;
  function hw(s, sg) {
    s = Math.max(0, Math.min(1, s));
    var f = s * 3, i = Math.min(2, Math.floor(f)), k = f - i, w = prof[i] * (1 - k) + prof[i + 1] * k;
    if (sg > 0 && B.belly) w += B.belly * sin(PI * s);
    return w;
  }
  function Tp(s, u) { var w = hw(s, u) * u; return snap([hip[0] + d[0] * TL * s + p[0] * w, hip[1] + d[1] * TL * s + p[1] * w]); }
  function tpoly(s0, s1, u0, u1, n) {
    n = n || 4; var pts = [], i;
    for (i = 0; i <= n; i++) pts.push(Tp(mix(s0, s1, i / n), u1));
    for (i = n; i >= 0; i--) pts.push(Tp(mix(s0, s1, i / n), u0));
    return pts;
  }
  function fullTorso() {
    var pts = [], i;
    for (i = 0; i <= 4; i++) pts.push(Tp(i / 4, 1));
    pts.push(Tp(1.12, 0.5)); pts.push(Tp(1.12, -0.5));
    for (i = 4; i >= 0; i--) pts.push(Tp(i / 4, -1));
    return pts;
  }
  var C = [hip[0] + d[0] * TL, hip[1] + d[1] * TL];
  var shW = hw(1, 0) - B.arm * 0.3;
  function S(sd) { return snap([C[0] - d[0] * 3 + p[0] * sd * shW, C[1] - d[1] * 3 + p[1] * sd * shW]); }
  function hj(sd) { return snap([hip[0] + pp[0] * sd * B.hip, hip[1] + pp[1] * sd * B.hip]); }
  function armPts(sd, ang) { var s = S(sd), e = snap(add(s, dirD(ang[0]), U)), h = snap(add(e, dirD(ang[1]), F)); return [s, e, h]; }
  function legPts(sd, ang) { var h = hj(sd), k = snap(add(h, dirD(ang[0]), T1)), an = snap(add(k, dirD(ang[1]), T2)); return [h, k, an]; }
  var hdAng = (P.tor || 0) + (P.hd || 0);
  var Hc = snap(add(C, upD(hdAng), 13 * B.head + 1));
  var tilt = (P.ha !== undefined ? P.ha : (P.tor || 0) * 0.7 + (P.hd || 0)) * D2R;

  ctx.save();
  ctx.translate(rd(x), rd(y));
  ctx.scale(facing * scale * B.sx, scale * B.sy);
  ctx.lineJoin = 'round';

  // ground shadow
  ctx.fillStyle = 'rgba(8,4,16,0.38)';
  ctx.beginPath(); ctx.ellipse(P.hip ? hip[0] * 0.2 : 0, 0, (P.sh || 24) * B.sx * 0.8, 4.5, 0, 0, PI * 2); ctx.fill();
  // speed lines
  if (P.lines) {
    for (var li = 0; li < P.lines.length; li++) {
      var q = P.lines[li];
      seg(ctx, [q[0], q[1]], [q[2], q[3]], 4.5, OL); seg(ctx, [q[0], q[1]], [q[2], q[3]], 2, '#ffffff');
    }
  }

  var AF = armPts(-1, P.f), AN = armPts(1, P.n), LF = legPts(-1, P.lf), LN = legPts(1, P.ln);

  function fist(h, armSkin, fa, open) {
    var r = B.arm * 0.5 + 2.5, col = G.armC && G.gear === 'longjohns' ? G.armC : (armSkin || SK.b);
    if (open) {
      var dv = dirD(fa), pv = [-dv[1], dv[0]], k, base, tip;
      var segs = [];
      for (k = -1; k <= 1; k++) { base = snap(add(add(h, dv, r * 0.6), pv, k * r * 0.62)); tip = snap(add(base, dv, r * 0.95 + (k === 0 ? 2 : 0))); segs.push([base, tip, Math.max(2.6, r * 0.55)]); }
      var th = snap(add(add(h, dv, 0), pv, r * 1.05)); segs.push([th, snap(add(th, dv, r * 0.7)), Math.max(2.6, r * 0.55)]);
      chainSegs(ctx, segs, col, 1.5, true);
      poly(ctx, chamf(h[0] - r * 0.85, h[1] - r * 0.85, r * 1.7, r * 1.7, 2), col, ol);
      ctx.fillStyle = SK.hi; ctx.fillRect(h[0] - r * 0.7, h[1] - r * 0.7, 3, 2);
      return;
    }
    poly(ctx, chamf(h[0] - r, h[1] - r, r * 2, r * 2, 2), col, ol);
    seg(ctx, [h[0] - r + 3, h[1] - 1], [h[0] + r - 3, h[1] - 1], 1, tone(L.skin).lo, 'butt');
    ctx.fillStyle = SK.hi; ctx.fillRect(h[0] - r + 1, h[1] - r + 1, 3, 2);
  }
  function arm(A, ang) {
    var skin = G.armC || L.skin;
    chain(ctx, A, [B.arm, B.arm * 0.86], skin, ol);
    if (G.stripes) { // referee sleeves: dark cuff bands
      for (var k = 0; k < 2; k++) {
        var e = A[k + 1], s0 = A[k], m = lerp2(s0, e, 0.5), n = lightN(s0, e);
        seg(ctx, [m[0] - n[0] * 5, m[1] - n[1] * 5], [m[0] + n[0] * 5, m[1] + n[1] * 5], 2, OL, 'butt');
      }
    }
    if (G.armC && G.gear !== 'longjohns') { // cuff of jacket
      var c0 = lerp2(A[1], A[2], 0.55), n2 = lightN(A[1], A[2]);
      seg(ctx, c0, A[2], B.arm * 0.86 + 1.5, G.torso === 'suit' || G.torso === 'uniform' ? shade(G.armC, -0.15) : tone(G.armC).lo, 'butt');
    }
    if (L.acc === 'armband') {
      var m1 = lerp2(A[0], A[1], 0.45), m2 = lerp2(A[0], A[1], 0.68);
      seg(ctx, m1, m2, B.arm + 3, OL, 'butt'); seg(ctx, m1, m2, B.arm + 1, L.gearColor2 === '#ffffff' ? '#ffd000' : L.gearColor2, 'butt');
    }
    fist(A[2], G.armC && G.gear !== 'longjohns' && G.torso !== 'fur' ? L.skin : (G.armC && G.gear === 'longjohns' ? G.armC : L.skin), ang[1], P.open);
  }
  function boot(an, shinAng) {
    var s = dirD(shinAng), f = [cos(shinAng * D2R), -sin(shinAng * D2R)];
    var bw = B.leg + 1.5, col = L.boots;
    var top = snap(add(an, s, -9)), heel = snap(add(an, f, -3)), toe = snap(add(an, f, 10));
    chainSegs(ctx, [[top, an, bw], [heel, toe, 8]], col, ol, true);
    var T = tone(col);
    seg(ctx, add(top, s, 1), add(top, s, 4), bw, shade(col, 0.4), 'butt');             // cuff band
    var so = add(heel, s, 3.6), so2 = add(toe, s, 3.6);
    seg(ctx, so, so2, 2, OL, 'butt');
    var n = lightN(heel, toe);
    seg(ctx, add(heel, n, 2), add(toe, n, 2), 1.5, T.hi, 'butt');
  }
  function leg(Lg, ang) {
    var w = B.leg;
    if (G.leg === 'robe') return;
    if (G.leg === 'full') {
      chain(ctx, Lg, [w, w * 0.86], G.legC, ol);
      if (G.gear === 'tights' || G.gear === 'longjohns') { // side stripe
        var n = lightN(Lg[0], Lg[2]), o = w * 0.18;
        seg(ctx, add(Lg[0], n, o * 0), add(Lg[1], n, 0), 0.1, G.legC);
        pline(ctx, [add(Lg[0], n, -w * 0.18), add(Lg[1], n, -w * 0.18), add(Lg[2], n, -w * 0.18)], 2, G.c2, 'butt');
      }
    } else {
      chain(ctx, Lg, [w, w * 0.86], L.skin, ol);
      if (G.leg === 'short') {
        var e = lerp2(Lg[0], Lg[1], 0.62);
        chain(ctx, [lerp2(Lg[0], Lg[1], -0.05), e], [w + 3], G.legC, ol);
        seg(ctx, lerp2(e, Lg[0], 0.08), e, w + 3, G.c2 === '#ffffff' || G.torso === 'singlet' ? tone(G.legC).hi : G.c2, 'butt');
        seg(ctx, e, add(e, dirD(ang[0]), -1.5), w + 3, tone(G.legC).lo, 'butt');
      }
    }
    if (L.acc === 'kneepads') {
      var k0 = add(Lg[1], dirD(ang[0]), -3), k1 = add(Lg[1], dirD(ang[1]), 4);
      seg(ctx, k0, k1, w + 4, OL); seg(ctx, k0, k1, w + 2, L.gearColor === '#202020' ? '#555' : '#222');
      seg(ctx, k0, k1, w - 1, shade(L.gearColor, 0.05), 'butt');
    }
    boot(Lg[2], ang[1]);
  }

  // layer order: far arm, legs, torso, near arm, neck, head
  arm(AF, P.f);
  leg(LF, P.lf);
  leg(LN, P.ln);

  // ------------------------------------------------ torso
  var torsoSkin = L.skin;
  var fullCover = G.torso === 'longjohns' || G.torso === 'suit' || G.torso === 'uniform' || G.torso === 'fur' || G.torso === 'robe';
  var TS = tone(fullCover ? G.c1 : torsoSkin);
  if (G.torso === 'ref') TS = tone('#f2f0ea');
  poly(ctx, fullTorso(), TS.b, ol);
  function strips(s0, s1, tt) {
    poly(ctx, tpoly(s0, s1, 0.58, 0.97, 4), tt.lo, 0);
    poly(ctx, tpoly(s0, s1, -0.97, -0.62, 4), tt.hi, 0);
  }
  strips(0.02, 0.98, TS);

  var bare = !fullCover && G.torso !== 'ref' && G.torso !== 'singlet';
  if (bare || G.torso === 'singlet' || G.torso === 'overalls') {
    // chest / abs detail on bare skin
    var dk = SK.dk, lo = SK.lo;
    if (bare || G.torso === 'overalls') {
      pline(ctx, [Tp(0.64, -0.8), Tp(0.56, -0.5), Tp(0.6, -0.1)], 1.5, lo, 'butt');
      pline(ctx, [Tp(0.6, 0.1), Tp(0.56, 0.5), Tp(0.64, 0.8)], 1.5, lo, 'butt');
      seg(ctx, Tp(0.84, 0), Tp(0.6, 0), 1.5, lo, 'butt');
      if (B.belly < 4) {
        pline(ctx, [Tp(0.44, -0.3), Tp(0.44, 0.3)], 1.5, lo, 'butt');
        pline(ctx, [Tp(0.3, -0.28), Tp(0.3, 0.28)], 1.5, lo, 'butt');
        pline(ctx, [Tp(0.18, -0.24), Tp(0.18, 0.24)], 1.5, lo, 'butt');
        seg(ctx, Tp(0.5, 0), Tp(0.12, 0), 1.5, lo, 'butt');
      } else {
        pline(ctx, [Tp(0.4, -0.5), Tp(0.3, 0), Tp(0.4, 0.5)], 1.5, lo, 'butt');
        seg(ctx, Tp(0.22, 0), Tp(0.22, 0.04), 2, dk, 'butt');
      }
      ctx.fillStyle = dk; ctx.fillRect(Tp(0.7, -0.5)[0] - 1, Tp(0.7, -0.5)[1] - 1, 2, 2); ctx.fillRect(Tp(0.7, 0.5)[0] - 1, Tp(0.7, 0.5)[1] - 1, 2, 2);
    }
  }

  var c1 = G.c1, c2 = G.c2, TC = tone(c1), i;
  function cloth(s0, s1, u0, u1, col) {
    var tt = tone(col);
    poly(ctx, tpoly(s0, s1, u0, u1, 4), tt.b, ol);
    poly(ctx, tpoly(s0 + 0.02, s1 - 0.02, 0.6, 0.96, 4), tt.lo, 0);
    poly(ctx, tpoly(s0 + 0.02, s1 - 0.02, -0.96, -0.66, 4), tt.hi, 0);
  }
  if (G.band || G.torso === 'overalls') {          // trunks / tights / overalls : waist cover
    var top = G.torso === 'overalls' ? 0.3 : (B.belly >= 5 ? 0.13 : 0.22);
    cloth(-0.1, top, -1.02, 1.02, c1);
    var wb = G.torso === 'overalls' ? c1 : (c2 === '#ffffff' ? tone(c1).hi : c2);
    poly(ctx, tpoly(top - 0.06, top, -1.02, 1.02, 4), wb, 1.2);
  }
  if (G.torso === 'singlet') {
    cloth(-0.1, 0.98, -1.02, 1.02, c1);
    poly(ctx, tpoly(0.1, 0.9, 0.7, 0.86, 4), c2, 0); poly(ctx, tpoly(0.1, 0.9, -0.86, -0.7, 4), c2, 0);
    poly(ctx, [Tp(1.14, -0.42), Tp(1.14, 0.42), Tp(0.78, 0.02)], L.skin, 1.2);
    seg(ctx, Tp(0.75, -0.1), Tp(0.75, 0.1), 1, SK.lo);
  }
  if (G.torso === 'longjohns') {
    for (i = 0; i < 4; i++) { var bp = Tp(0.78 - i * 0.2, 0); ctx.fillStyle = OL; ctx.fillRect(bp[0] - 2, bp[1] - 2, 4, 4); ctx.fillStyle = c2; ctx.fillRect(bp[0] - 1, bp[1] - 1, 2, 2); }
    seg(ctx, Tp(0.95, 0), Tp(0.08, 0), 1.5, TC.dk, 'butt');
    poly(ctx, [Tp(1.14, -0.4), Tp(1.14, 0.4), Tp(0.9, 0)], c2, 1.2);   // collar flap
    cloth(-0.1, 0.18, -1.02, 1.02, c1);
  }
  if (G.torso === 'overalls') {
    cloth(0.2, 0.74, -0.7, 0.7, c1);
    var sl = Tp(0.72, -0.6), sr = Tp(0.72, 0.6), tl = Tp(1.1, -0.68), tr = Tp(1.1, 0.68);
    chainSegs(ctx, [[sl, tl, 4]], c1, 1.5, true); chainSegs(ctx, [[sr, tr, 4]], c1, 1.5, true);
    for (i = 0; i < 2; i++) { var bb = i ? sr : sl; ctx.fillStyle = OL; ctx.fillRect(bb[0] - 2, bb[1] - 2, 4, 4); ctx.fillStyle = c2 === '#ffffff' ? '#ffd000' : c2; ctx.fillRect(bb[0] - 1, bb[1] - 1, 2, 2); }
    poly(ctx, tpoly(0.34, 0.56, -0.34, 0.34, 2), tone(c1).lo, 1);
  }
  if (G.torso === 'suit') {
    cloth(-0.1, 0.98, -1.02, 1.02, c1);
    poly(ctx, [Tp(1.14, -0.45), Tp(1.14, 0.45), Tp(0.46, 0.02)], c2, 1.5);                 // shirt
    poly(ctx, [Tp(1.05, -0.08), Tp(1.05, 0.08), Tp(0.4, 0.03), Tp(0.4, -0.03)], '#e8284c', 1);   // tie
    pline(ctx, [Tp(1.14, -0.55), Tp(0.5, -0.06)], 2, TC.dk, 'butt'); pline(ctx, [Tp(1.14, 0.55), Tp(0.5, 0.06)], 2, TC.dk, 'butt');
    var pk = Tp(0.7, -0.6); ctx.fillStyle = c2; ctx.fillRect(pk[0] - 2, pk[1] - 1, 4, 3);
  }
  if (G.torso === 'ref') {
    for (i = -3; i <= 3; i += 1) {
      poly(ctx, tpoly(0.0, 1.02, i * 0.28 - 0.07, i * 0.28 + 0.07, 4), '#17141c', 0);
    }
    cloth(-0.1, 0.1, -1.02, 1.02, '#17141c');
    poly(ctx, [Tp(1.14, -0.3), Tp(1.14, 0.3), Tp(0.94, 0)], '#f2f0ea', 1.2);
  }
  if (G.torso === 'uniform') {
    cloth(-0.1, 0.98, -1.02, 1.02, c1);
    poly(ctx, tpoly(0.14, 0.26, -1.02, 1.02, 3), c2, 1.2);                                   // gold belt
    var bk = Tp(0.2, 0); ctx.fillStyle = OL; ctx.fillRect(bk[0] - 3, bk[1] - 3, 6, 6); ctx.fillStyle = '#fff0a0'; ctx.fillRect(bk[0] - 2, bk[1] - 2, 4, 4);
    seg(ctx, Tp(1.0, 0), Tp(0.28, 0), 1.5, TC.dk, 'butt');
    var med = ['#e04030', '#ffd000', '#3070e0', '#ffd000'];
    for (i = 0; i < 4; i++) { var mp = Tp(0.82 - (i % 2) * 0.12, -0.78 + (i >> 1) * 0.26); ctx.fillStyle = OL; ctx.fillRect(mp[0] - 2, mp[1] - 2, 5, 5); ctx.fillStyle = med[i]; ctx.fillRect(mp[0] - 1, mp[1] - 1, 3, 3); }
    poly(ctx, [Tp(1.14, -0.4), Tp(1.14, 0.4), Tp(0.92, 0)], tone(c1).hi, 1.2);
  }
  if (G.torso === 'fur') {
    cloth(-0.1, 0.98, -1.02, 1.02, c1);
    for (i = 0; i < 9; i++) { var fp = Tp(0.1 + i * 0.1, i % 2 ? 0.9 : -0.9), fp2 = Tp(0.14 + i * 0.1, i % 2 ? 0.9 : -0.9); seg(ctx, fp, add(fp2, [0, 0]), 2, tone(c1).hi, 'butt'); }
    poly(ctx, [Tp(1.14, -0.5), Tp(1.14, 0.5), Tp(0.4, 0.14), Tp(0.4, -0.14)], c2, 1.5);        // light fur lapel
    for (i = 0; i < 5; i++) { var fz = Tp(0.0, -1 + i * 0.5); poly(ctx, [[fz[0] - 4, fz[1] - 3], [fz[0] + 4, fz[1] - 3], [fz[0], fz[1] + 6]], c1, 1.2); }
  }
  if (G.torso === 'robe') {
    cloth(-0.1, 0.98, -1.02, 1.02, c1);
    poly(ctx, [Tp(1.14, -0.4), Tp(1.14, 0.4), Tp(0.5, 0.06), Tp(0.5, -0.06)], c2, 1.2);
    for (i = 0; i < 4; i++) { var sp = Tp(0.3 + i * 0.17, i % 2 ? 0.55 : -0.55); poly(ctx, star(sp[0], sp[1], 3.4, 1.4, 5), c2, 0.6); }
  }
  // kilt / robe skirts
  if (G.kilt) {
    var kt = tone(c1), hy = hip[1], g0 = [-B.hip - 9, hy - 4], g1 = [B.hip + 9, hy - 4];
    var sk = [g0, g1, [B.hip + 13, hy + 18], [B.hip + 7, hy + 21], [B.hip + 1, hy + 18], [-3, hy + 21], [-9, hy + 18], [-B.hip - 5, hy + 21], [-B.hip - 13, hy + 18]];
    poly(ctx, sk, kt.b, ol);
    for (i = 0; i < 5; i++) { var kx = -B.hip - 9 + i * ((B.hip * 2 + 18) / 4); seg(ctx, [kx, hy - 3], [kx * 1.05, hy + 18], 2, i % 2 ? c2 : kt.lo, 'butt'); }
    seg(ctx, [-B.hip - 12, hy + 7], [B.hip + 12, hy + 7], 2, c2, 'butt'); seg(ctx, [-B.hip - 12, hy + 13], [B.hip + 12, hy + 13], 1.5, kt.dk, 'butt');
    poly(ctx, tpoly(-0.14, 0.06, -1.02, 1.02, 3), tone(c2).b, 1.2);
  }
  if (G.leg === 'robe') {
    var rt = tone(c1), gy = -hip[1] + hip[1] * 0 - hip[1] + hip[1], gnd = -hip[1];
    var rob = [[-B.hip - 10, hip[1] - 4], [B.hip + 10, hip[1] - 4], [B.hip + 20, gnd - 1], [B.hip + 12, gnd + 2], [0, gnd - 1], [-B.hip - 12, gnd + 2], [-B.hip - 20, gnd - 1]];
    // robe skirt is drawn in hip-relative coordinates: ground is gnd px below hip
    rob = [[-B.hip - 10, -4], [B.hip + 10, -4], [B.hip + 20, gnd - 1], [B.hip + 12, gnd + 1], [0, gnd - 2], [-B.hip - 12, gnd + 1], [-B.hip - 20, gnd - 1]];
    rob = rob.map(function (q) { return [q[0] + hip[0], q[1] + hip[1]]; });
    poly(ctx, rob, rt.b, ol);
    poly(ctx, [[hip[0] + B.hip + 8, hip[1]], [hip[0] + B.hip + 10, hip[1]], [hip[0] + B.hip + 20, hip[1] + gnd - 1], [hip[0] + 4, hip[1] + gnd - 2]], rt.lo, 0);
    for (i = 0; i < 3; i++) { var rs = [hip[0] - 8 + i * 9, hip[1] + 10 + i * 8]; poly(ctx, star(rs[0], rs[1], 3.4, 1.4, 5), c2, 0.6); }
    seg(ctx, [hip[0] - B.hip - 19, hip[1] + gnd - 4], [hip[0] + B.hip + 19, hip[1] + gnd - 4], 2, c2, 'butt');
  }

  // chain necklace
  if (L.acc === 'chain' || L.chain) {
    var cp = [Tp(1.08, -0.5), Tp(0.88, -0.32), Tp(0.72, -0.1), Tp(0.68, 0.1), Tp(0.88, 0.32), Tp(1.08, 0.5)];
    pline(ctx, cp, 4, OL); pline(ctx, cp, 2, '#ffd23a'); pline(ctx, cp, 1, '#fff6b0', 'butt');
    var md = Tp(0.64, 0); poly(ctx, circPoly(md[0], md[1] + 1, 3.6, 6, 0.4), '#ffd23a', 1.2); ctx.fillStyle = '#fff6b0'; ctx.fillRect(md[0] - 1, md[1] - 1, 2, 2);
  }

  arm(AN, P.n);

  // prop in the near hand
  if (L.prop === 'cane' || L.prop === 'staff') {
    var hnd = AN[2], len = L.prop === 'staff' ? 74 : 54, ang = L.prop === 'staff' ? 0 : 6;
    var b = [hnd[0] + sin(ang * D2R) * len * 0.35, hnd[1] - len * 0.15], tipE = [hnd[0] + sin(ang * D2R) * (len * 0.5), hnd[1] + len * 0.85];
    if (L.prop === 'staff') { b = [hnd[0] + 1, hnd[1] - 50]; tipE = [hnd[0] + 1, hnd[1] + 26]; }
    seg(ctx, b, tipE, 5.5, OL); seg(ctx, b, tipE, 3, L.prop === 'staff' ? '#8a5a2a' : '#2a1a14'); seg(ctx, [b[0] - 1, b[1]], [tipE[0] - 1, tipE[1]], 1, L.prop === 'staff' ? '#c08848' : '#7a6a60', 'butt');
    var kn = L.prop === 'staff' ? b : snap([b[0], b[1]]);
    poly(ctx, circPoly(kn[0], kn[1] - 1, L.prop === 'staff' ? 5 : 4.5, 8, 0.2), L.prop === 'staff' ? '#ff5adc' : '#ffd23a', 1.5);
    ctx.fillStyle = '#fff'; ctx.fillRect(kn[0] - 2, kn[1] - 4, 2, 2);
    fist(AN[2], L.skin, P.n[1], P.open);
  }

  // neck + head
  var nk = snap(add(C, upD(hdAng), 6));
  chain(ctx, [snap(add(C, d, -2)), nk], [B.arm * 0.8 + 2], L.skin, 0, true);
  if (!fullCover && G.torso !== 'ref') { /* bare neck handled above */ }
  drawHead(ctx, L, { x: Hc[0], y: Hc[1], s: B.head, tilt: tilt, face: P.face || 'neutral', fx: P.fx === undefined ? 2 : P.fx, ol: ol, jaw: B.jaw });

  ctx.restore();
}

/* ---------------------------------------------------------------- the head */
function headShape(jaw) {
  var jx = rd(8 + 2 * jaw), cx = rd(3 + 3 * jaw);
  return [[-10, -13], [10, -13], [13, -9], [13, 2], [jx, 9], [cx, 14], [-cx, 14], [-jx, 9], [-13, 2], [-13, -9]];
}

function hairBack(ctx, L, H, ol, maskFull) {
  var c = H.b, st = L.hair;
  if (st === 'long') {
    poly(ctx, [[-15, -8], [15, -8], [17, 6], [16, 20], [12, 27], [-12, 27], [-16, 20], [-17, 6]], c, ol);
    poly(ctx, [[8, -4], [15, -4], [17, 6], [16, 20], [12, 27], [6, 27], [10, 14]], H.lo, 0);
  } else if (st === 'mullet') {
    poly(ctx, [[-12, 0], [12, 0], [14, 10], [11, 19], [-11, 19], [-14, 10]], c, ol);
    poly(ctx, [[6, 2], [12, 2], [14, 10], [11, 19], [4, 19]], H.lo, 0);
  } else if (st === 'afro') {
    var pts = circPoly(0, -5, 20, 20, 0.1);
    poly(ctx, pts, c, ol);
    poly(ctx, [[6, -22], [18, -12], [20, -2], [16, 10], [10, 14], [14, 0], [14, -12]], H.lo, 0);
    poly(ctx, [[-16, -16], [-8, -22], [-4, -19], [-14, -10]], H.hi, 0);
  } else if (st === 'ponytail') {
    poly(ctx, [[-11, -8], [-16, -6], [-24, 4], [-23, 17], [-18, 24], [-15, 12], [-12, 2]], c, ol);
    poly(ctx, [[-22, 6], [-18, 6], [-17, 20], [-19, 21]], H.lo, 0);
  } else if (st === 'curly') {
    var cc = [[-15, -2], [-17, 6], [-14, 14], [14, 14], [17, 6], [15, -2]];
    poly(ctx, cc, c, ol);
    for (var i = 0; i < cc.length; i++) { }
  }
}

function hairFront(ctx, L, H, ol) {
  var c = H.b, st = L.hair, i;
  function cap(extra) {
    var pts = [[-13, 3], [-13, -9], [-10, -16], [-4, -18], [4, -18], [10, -16], [13, -9], [13, 3], [11, 3], [11, -3], [8, -8], [4, -10], [0, -8], [-4, -10], [-8, -8], [-11, -3], [-11, 3]];
    poly(ctx, pts, c, ol);
    poly(ctx, [[8, -17], [11, -15], [13, -9], [13, 3], [11, 3], [11, -3]], H.lo, 0);
    poly(ctx, [[-9, -16], [-3, -17.9], [-4, -14], [-10, -12]].map(function (q) { return [rd(q[0]), rd(q[1])]; }), H.hi, 0);
  }
  if (st === 'bald') {
    ctx.fillStyle = shade(L.skin, 0.45); ctx.fillRect(-8, -12, 5, 2); ctx.fillRect(-9, -10, 2, 2);
  } else if (st === 'short' || st === 'mullet' || st === 'ponytail') {
    cap();
  } else if (st === 'long') {
    var pts = [[-14, 14], [-14, -9], [-10, -16], [-4, -19], [4, -19], [10, -16], [14, -9], [14, 14], [11, 14], [11, -2], [8, -8], [3, -10], [-1, -8], [-5, -10], [-9, -8], [-11, -2], [-11, 14]];
    poly(ctx, pts, c, ol);
    poly(ctx, [[8, -17], [11, -15], [14, -9], [14, 14], [11, 14], [11, -2]], H.lo, 0);
    poly(ctx, [[-9, -17], [-3, -18], [-4, -14], [-10, -12]], H.hi, 0);
    seg(ctx, [-12, 0], [-12, 12], 1, H.lo, 'butt'); seg(ctx, [12, 2], [12, 12], 1, H.hi, 'butt');
  } else if (st === 'mohawk') {
    poly(ctx, [[-12, 0], [-12, -8], [-9, -13], [9, -13], [12, -8], [12, 0], [10, -4], [8, -8], [-8, -8], [-10, -4]], tone(L.hairColor).lo, 0);
    poly(ctx, [[-5, -11], [-7, -25], [-3, -20], [-2, -32], [2, -22], [5, -29], [6, -20], [8, -23], [6, -11]], c, ol);
    poly(ctx, [[2, -22], [5, -29], [6, -20], [8, -23], [6, -11], [2, -11]], H.lo, 0);
    seg(ctx, [-4, -14], [-3, -24], 1.5, H.hi, 'butt');
  } else if (st === 'afro') {
    poly(ctx, [[-13, -4], [-12, -11], [-6, -15], [0, -16], [6, -15], [12, -11], [13, -4], [10, -9], [0, -10], [-10, -9]], c, 0);
    poly(ctx, [[-13, 1], [-12, -4], [-10, -4], [-11, 1]], c, 0); poly(ctx, [[13, 1], [12, -4], [10, -4], [11, 1]], c, 0);
  } else if (st === 'flattop') {
    poly(ctx, [[-13, 2], [-12, -27], [12, -27], [13, 2], [11, 2], [11, -5], [8, -9], [0, -10], [-8, -9], [-11, -5], [-11, 2]], c, ol);
    poly(ctx, [[8, -27], [12, -27], [13, 2], [11, 2], [11, -5], [8, -9]], H.lo, 0);
    poly(ctx, [[-10, -26], [-1, -26], [-1, -23], [-10, -23]], H.hi, 0);
    seg(ctx, [-11, -14], [11, -14], 1, H.lo, 'butt');
  } else if (st === 'curly') {
    var bump = [];
    for (i = 0; i < 9; i++) { var an = PI * (1.05 + 0.9 * i / 8); bump.push([rd(cos(an) * 13), rd(-3 + sin(an) * 13)]); }
    for (i = 0; i < bump.length; i++) { ctx.beginPath(); ctx.arc(bump[i][0], bump[i][1], 5.5, 0, PI * 2); ctx.lineWidth = ol * 2; ctx.strokeStyle = OL; ctx.stroke(); }
    for (i = 0; i < bump.length; i++) { ctx.beginPath(); ctx.arc(bump[i][0], bump[i][1], 5.5, 0, PI * 2); ctx.fillStyle = c; ctx.fill(); }
    for (i = 0; i < bump.length; i++) { ctx.beginPath(); ctx.arc(bump[i][0] - 1, bump[i][1] - 1, 2.2, 0, PI * 2); ctx.fillStyle = i < 4 ? H.hi : H.lo; ctx.fill(); }
    poly(ctx, [[-13, 3], [-13, -6], [-8, -10], [0, -9], [8, -10], [13, -6], [13, 3], [11, 3], [10, -3], [0, -6], [-10, -3], [-11, 3]], c, 0);
    pline(ctx, [[-10, -4], [-6, -6], [-2, -5], [2, -6], [6, -5], [10, -4]], 1.5, H.lo, 'butt');
  } else if (st === 'pompadour') {
    poly(ctx, [[-13, 3], [-13, -9], [-10, -18], [-3, -25], [7, -28], [16, -25], [19, -19], [15, -15], [12, -11], [13, 3], [11, 3], [11, -3], [8, -9], [0, -11], [-8, -9], [-11, -3], [-11, 3]], c, ol);
    poly(ctx, [[8, -26], [16, -25], [19, -19], [15, -15], [12, -11], [13, 3], [11, 3], [11, -3], [8, -9], [10, -17]], H.lo, 0);
    pline(ctx, [[-8, -15], [-2, -21], [6, -24], [13, -22]], 2, H.hi, 'butt');
    pline(ctx, [[-9, -9], [-3, -15], [5, -17], [12, -15]], 1.5, H.hi, 'butt');
  }
}

function drawHead(ctx, L, o) {
  var ol = o.ol, fx = o.fx || 0, ex = o.face || 'neutral', jaw = o.jaw || 1;
  var sk = tone(L.skin), H = tone(L.hairColor), hp = headShape(jaw), mask = L.mask, ms = mask && mask.style;
  ctx.save();
  ctx.translate(rd(o.x), rd(o.y));
  if (o.tilt) ctx.rotate(o.tilt);
  ctx.scale(o.s, o.s);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  var fullMask = ms === 'full';

  hairBack(ctx, L, H, ol, fullMask);
  // ears
  [-1, 1].forEach(function (sd) { poly(ctx, [[sd * 12, -3], [sd * 16, -2], [sd * 16, 4], [sd * 12, 6]], sd < 0 ? sk.b : sk.lo, ol); });
  poly(ctx, hp, sk.b, ol);

  ctx.save();
  path(ctx, hp); ctx.clip();
  ctx.fillStyle = sk.lo; ctx.fillRect(8, -14, 7, 30);
  ctx.fillStyle = sk.lo; ctx.fillRect(-14, 11, 28, 5);
  ctx.fillStyle = sk.hi; ctx.fillRect(-11, -12, 5, 3); ctx.fillRect(-12, -9, 2, 4);
  // facepaint
  var fp = L.facepaint, pa = L.gearColor, pb = L.gearColor2;
  if (fp === 'warpaint') {
    ctx.fillStyle = pa; ctx.fillRect(-14, -7, 28, 7);
    ctx.fillStyle = pb; ctx.fillRect(-14, -7, 28, 2);
    for (var wi = 0; wi < 3; wi++) { poly(ctx, [[-13 + wi * 2, 3], [-11 + wi * 2, 3], [-8 + wi * 2, 12], [-10 + wi * 2, 12]], pb, 0); poly(ctx, [[13 - wi * 2, 3], [11 - wi * 2, 3], [8 - wi * 2, 12], [10 - wi * 2, 12]], pb, 0); }
  } else if (fp === 'skull') {
    ctx.fillStyle = '#f2ecd8'; ctx.fillRect(-14, -14, 28, 30);
    ctx.fillStyle = '#d9d0b4'; ctx.fillRect(8, -14, 7, 30);
    poly(ctx, [[-10 + fx, -7], [-2 + fx, -6], [-2 + fx, 2], [-9 + fx, 3]], '#14081a', 0);
    poly(ctx, [[10 + fx, -7], [2 + fx, -6], [2 + fx, 2], [9 + fx, 3]], '#14081a', 0);
    poly(ctx, [[fx - 2, 3], [fx + 2, 3], [fx, 7]], '#14081a', 0);
    ctx.fillStyle = '#14081a'; ctx.fillRect(-7 + fx, 8, 14, 5);
    ctx.fillStyle = '#f2ecd8'; for (var tx = -6; tx <= 5; tx += 3) ctx.fillRect(tx + fx, 8, 1, 5);
  } else if (fp === 'stripes') {
    for (var si = 0; si < 3; si++) { ctx.fillStyle = pa; ctx.fillRect(-12 + si * 3 + fx * 0, -3, 2, 12); ctx.fillRect(7 + si * 3, -3, 2, 12); }
    ctx.fillStyle = pb; ctx.fillRect(-4 + fx, -14, 8, 3);
  } else if (fp === 'star') {
    poly(ctx, star(-5 + fx, -2, 8, 3.4, 5), pa, 1.2);
    poly(ctx, star(-5 + fx, -2, 4, 1.8, 5), pb, 0);
    poly(ctx, star(10, 8, 3.5, 1.6, 5), pa, 0.8);
  }
  ctx.restore();

  var ex1 = -5 + fx, ex2 = 5 + fx, ey = -2;
  // eyes
  function eye(cx, sdd) {
    if (ex === 'pain') { pline(ctx, [[cx + sdd * 3, ey - 4], [cx - sdd * 3, ey - 1], [cx + sdd * 3, ey + 2]], 2.4, OL); return; }
    if (ex === 'ko') { pline(ctx, [[cx - 3, ey - 3], [cx + 3, ey + 3]], 2.2, OL); pline(ctx, [[cx + 3, ey - 3], [cx - 3, ey + 3]], 2.2, OL); return; }
    if (ex === 'happy') { pline(ctx, [[cx - 3, ey + 2], [cx, ey - 2], [cx + 3, ey + 2]], 2.4, OL); return; }
    var hgt = ex === 'smug' ? 3 : (ex === 'angry' ? 4 : 5), top = ey - (hgt === 5 ? 3 : (hgt === 4 ? 2 : 1));
    poly(ctx, rectP(cx - 3, top, 6, hgt), '#ffffff', 1);
    ctx.fillStyle = OL; ctx.fillRect(cx - 1 + (fx > 0 ? 1 : 0), top + (ex === 'smug' ? 0 : 0), 3, hgt);
    if (ex === 'smug') { seg(ctx, [cx - 4, top], [cx + 4, top], 2, OL, 'butt'); }
  }
  if (!(L.facepaint === 'skull')) { eye(ex1, -1); eye(ex2, 1); }
  else {
    ctx.fillStyle = '#f2ecd8'; ctx.fillRect(ex1 - 1, -2, 2, 2); ctx.fillRect(ex2 - 1, -2, 2, 2);
  }
  // nose
  poly(ctx, [[fx - 2, 1], [fx + 2, 1], [fx + 3, 5], [fx - 3, 5]].map(function (q) { return [rd(q[0]), q[1]]; }), sk.lo, 0);
  ctx.fillStyle = sk.dk; ctx.fillRect(fx - 2, 4, 1, 1); ctx.fillRect(fx + 1, 4, 1, 1);
  // mouth
  function mouth() {
    var m = fx;
    if (L.facepaint === 'skull') return;
    if (ex === 'angry') { poly(ctx, rectP(-5 + m, 6, 10, 5), '#ffffff', 1); ctx.fillStyle = OL; for (var k = -3; k <= 3; k += 3) ctx.fillRect(k + m, 6, 1, 5); ctx.fillRect(-5 + m, 8, 10, 1); }
    else if (ex === 'shout') { poly(ctx, [[-6 + m, 5], [6 + m, 5], [5 + m, 12], [0 + m, 14], [-5 + m, 12]], '#4a0a18', 1.2); ctx.fillStyle = '#ffffff'; ctx.fillRect(-5 + m, 5, 10, 2); ctx.fillStyle = '#e8506a'; ctx.fillRect(-3 + m, 11, 6, 2); }
    else if (ex === 'smug') { pline(ctx, [[-4 + m, 9], [2 + m, 9], [6 + m, 6]], 2.2, OL); }
    else if (ex === 'pain') { poly(ctx, [[-4 + m, 6], [4 + m, 6], [3 + m, 12], [-3 + m, 12]], '#4a0a18', 1.2); ctx.fillStyle = '#ffffff'; ctx.fillRect(-3 + m, 6, 6, 2); }
    else if (ex === 'ko') { poly(ctx, [[-3 + m, 7], [3 + m, 7], [3 + m, 11], [-3 + m, 11]], '#4a0a18', 1.2); ctx.fillStyle = '#e8506a'; ctx.fillRect(1 + m, 9, 4, 4); }
    else if (ex === 'happy') { poly(ctx, [[-6 + m, 6], [6 + m, 6], [4 + m, 11], [0 + m, 12], [-4 + m, 11]], '#4a0a18', 1.2); ctx.fillStyle = '#ffffff'; ctx.fillRect(-5 + m, 6, 10, 2); }
    else { pline(ctx, [[-4 + m, 9], [4 + m, 9]], 2.2, OL); }
  }
  mouth();

  // beard
  var bd = L.beard;
  if (bd && bd !== 'none') {
    var bc = H;
    if (bd === 'stubble') {
      ctx.save(); path(ctx, hp); ctx.clip(); ctx.globalAlpha = 0.42; ctx.fillStyle = bc.dk;
      ctx.beginPath(); ctx.moveTo(-14, 2); ctx.lineTo(-9, 5); ctx.lineTo(9, 5); ctx.lineTo(14, 2); ctx.lineTo(14, 16); ctx.lineTo(-14, 16); ctx.closePath(); ctx.fill();
      ctx.restore(); mouth();
    } else if (bd === 'moustache' || bd === 'handlebar' || bd === 'goatee' || bd === 'full') {
      if (bd === 'full') {
        poly(ctx, [[-13, -2], [-13, 4], [-11, 11], [-6, 16], [6, 16], [11, 11], [13, 4], [13, -2], [10, 2], [7, 4], [4, 4], [fx, 5], [-4, 4], [-7, 4], [-10, 2]].map(function (q) { return [q[0], q[1]]; }), bc.b, ol);
        poly(ctx, [[8, 4], [13, 4], [11, 11], [6, 16], [3, 16], [8, 10]], bc.lo, 0);
        // mouth gap
        poly(ctx, [[-4 + fx, 7], [4 + fx, 7], [4 + fx, 11], [-4 + fx, 11]], tone('#5a1020').b, 0);
        if (ex === 'angry' || ex === 'smug' || ex === 'neutral' || ex === 'pain') { mouth(); }
      }
      if (bd === 'goatee') { poly(ctx, [[-5, 10], [5, 10], [4, 17], [0, 19], [-4, 17]], bc.b, ol); poly(ctx, [[2, 11], [5, 10], [4, 17], [1, 18]], bc.lo, 0); }
      var my = 5;
      if (bd === 'handlebar') {
        poly(ctx, [[-4 + fx, my], [4 + fx, my], [11 + fx, my - 2], [12 + fx, my - 5], [8 + fx, my - 2], [4 + fx, my + 3], [fx, my + 4], [-4 + fx, my + 3], [-8 + fx, my - 2], [-12 + fx, my - 5], [-11 + fx, my - 2]], bc.b, ol);
      } else {
        poly(ctx, [[-7 + fx, my - 1], [7 + fx, my - 1], [8 + fx, my + 3], [4 + fx, my + 3], [fx, my + 1], [-4 + fx, my + 3], [-8 + fx, my + 3]], bc.b, ol);
        ctx.fillStyle = bc.lo; ctx.fillRect(fx + 2, my + 1, 4, 1);
      }
    }
  }

  // front hair (hidden under full / half masks except spikes)
  var hairHidden = (ms === 'full' || ms === 'half');
  if (!hairHidden) hairFront(ctx, L, H, ol);
  else if (L.hair === 'mohawk' || L.hair === 'afro') { hairFront(ctx, L, H, ol); }

  // masks
  if (mask) {
    var mc = mask.color || '#c00010', m2 = mask.color2 || '#ffd000', MT = tone(mc);
    var eyeL = [[-11 + fx, -6], [-2 + fx, -4], [-2 + fx, 2], [-9 + fx, 3]], eyeR = [[11 + fx, -6], [2 + fx, -4], [2 + fx, 2], [9 + fx, 3]];
    var outline;
    if (ms === 'full') outline = hp.map(function (q) { return [q[0], q[1]]; });
    else if (ms === 'half') outline = [[-10, -13], [10, -13], [13, -9], [13, 3], [8, 4], [fx, 6], [-8, 4], [-13, 3], [-13, -9]];
    else outline = [[-13, -8], [13, -8], [14, -4], [12, 3], [6, 4], [fx, 2], [-6, 4], [-12, 3], [-14, -4]];
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(outline[0][0], outline[0][1]); for (var oi = 1; oi < outline.length; oi++) ctx.lineTo(outline[oi][0], outline[oi][1]); ctx.closePath();
    [eyeL, eyeR].forEach(function (e) { ctx.moveTo(e[0][0], e[0][1]); for (var k = 1; k < 4; k++) ctx.lineTo(e[k][0], e[k][1]); ctx.closePath(); });
    if (ms === 'full') { ctx.moveTo(-5 + fx, 6); ctx.lineTo(5 + fx, 6); ctx.lineTo(4 + fx, 12); ctx.lineTo(-4 + fx, 12); ctx.closePath(); }
    ctx.lineJoin = 'round'; ctx.lineWidth = ol * 2; ctx.strokeStyle = OL; ctx.stroke();
    ctx.fillStyle = mc; ctx.fill('evenodd');
    // shading on the mask
    ctx.save();
    ctx.beginPath(); ctx.moveTo(outline[0][0], outline[0][1]); for (oi = 1; oi < outline.length; oi++) ctx.lineTo(outline[oi][0], outline[oi][1]); ctx.closePath(); ctx.clip();
    ctx.fillStyle = MT.lo; ctx.fillRect(9, -14, 6, 30);
    ctx.fillStyle = MT.hi; ctx.fillRect(-12, -13, 3, 12); ctx.fillRect(-9, -13, 4, 3);
    // colour2 trim: forehead crest + eye-hole rims
    if (ms !== 'eyes') { ctx.fillStyle = m2; ctx.fillRect(-1 + fx * 0, -14, 3, 9); }
    ctx.restore();
    [eyeL, eyeR].forEach(function (e) { path(ctx, e); ctx.lineWidth = 2; ctx.strokeStyle = m2; ctx.lineJoin = 'round'; ctx.stroke(); path(ctx, e); ctx.lineWidth = 1; ctx.strokeStyle = OL; ctx.stroke(); });
    if (ms === 'full') {
      path(ctx, [[-5 + fx, 6], [5 + fx, 6], [4 + fx, 12], [-4 + fx, 12]]); ctx.lineWidth = 2; ctx.strokeStyle = m2; ctx.stroke();
      // trim along bottom edge of the mask
      pline(ctx, [[-10, 9], [-6, 14], [6, 14], [10, 9]], 2, m2, 'butt');
    }
    ctx.restore();
  }

  // brows (drawn last so they sit on top of masks)
  if (ex !== 'ko' && ex !== 'happy' || true) {
    var bw = 2.6, bl, br;
    if (ex === 'angry') { bl = [[-9, -9], [-2, -5]]; br = [[2, -5], [9, -9]]; }
    else if (ex === 'shout') { bl = [[-9, -10], [-2, -5]]; br = [[2, -5], [9, -10]]; }
    else if (ex === 'smug') { bl = [[-9, -7], [-2, -8]]; br = [[2, -10], [9, -8]]; }
    else if (ex === 'pain') { bl = [[-9, -6], [-2, -9]]; br = [[2, -9], [9, -6]]; }
    else if (ex === 'happy') { bl = [[-9, -6], [-5, -9], [-2, -6]]; br = [[2, -6], [5, -9], [9, -6]]; }
    else if (ex === 'ko') { bl = null; br = null; }
    else { bl = [[-9, -7], [-2, -7]]; br = [[2, -7], [9, -7]]; }
    var bcol = OL;
    if (bl) { pline(ctx, bl.map(function (q) { return [q[0] + fx, q[1]]; }), bw, bcol, 'butt'); pline(ctx, br.map(function (q) { return [q[0] + fx, q[1]]; }), bw, bcol, 'butt'); }
  }

  // accessories on the head
  var acc = L.acc, a1 = L.gearColor, a2 = L.gearColor2;
  if (acc === 'sunglasses') {
    poly(ctx, [[-11 + fx, -6], [-1 + fx, -6], [-2 + fx, 2], [-9 + fx, 3]], '#101018', 1.3);
    poly(ctx, [[11 + fx, -6], [1 + fx, -6], [2 + fx, 2], [9 + fx, 3]], '#101018', 1.3);
    seg(ctx, [-1 + fx, -5], [1 + fx, -5], 2, OL, 'butt');
    pline(ctx, [[-9 + fx, -4], [-6 + fx, -4]], 1.5, '#6a8aff', 'butt'); pline(ctx, [[3 + fx, -4], [6 + fx, -4]], 1.5, '#6a8aff', 'butt');
    seg(ctx, [-12 + fx, -5], [-14, -4], 2, OL, 'butt'); seg(ctx, [12 + fx, -5], [14, -4], 2, OL, 'butt');
  } else if (acc === 'headband') {
    var hb = (a2 === '#ffffff') ? '#ff3030' : a2;
    poly(ctx, [[-13, -10], [13, -10], [13, -5], [-13, -5]], hb, ol);
    ctx.fillStyle = tone(hb).lo; ctx.fillRect(8, -10, 5, 5); ctx.fillStyle = tone(hb).hi; ctx.fillRect(-12, -10, 8, 1);
    poly(ctx, [[-13, -8], [-19, -4], [-17, -1], [-13, -4]], hb, 1.5); poly(ctx, [[-13, -7], [-18, -9], [-20, -6], [-13, -5]], hb, 1.5);
  } else if (acc === 'bandana') {
    var bnc = (a1 === '#ffffff') ? a2 : a1;
    poly(ctx, [[-13, -2], [-13, -10], [-9, -16], [9, -16], [13, -10], [13, -2], [0, -1]], bnc, ol);
    poly(ctx, [[8, -15], [13, -10], [13, -2], [6, -2]], tone(bnc).lo, 0);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(-8, -12, 2, 2); ctx.fillRect(-2, -9, 2, 2); ctx.fillRect(4, -13, 2, 2); ctx.fillRect(-10, -6, 2, 2); ctx.fillRect(7, -7, 2, 2);
    poly(ctx, [[-13, -6], [-20, -3], [-18, 2], [-13, -2]], bnc, 1.5);
  } else if (acc === 'cowboyhat') {
    poly(ctx, [[-9, -13], [-9, -24], [-5, -28], [0, -25], [5, -28], [9, -24], [9, -13]], '#8a5a2a', ol);
    poly(ctx, [[3, -26], [9, -24], [9, -13], [4, -13]], '#6a4018', 0);
    ctx.fillStyle = a1 === '#ffffff' ? '#d03030' : a1; ctx.fillRect(-9, -17, 18, 3);
    poly(ctx, [[-24, -17], [-18, -15], [-9, -13], [9, -13], [18, -15], [24, -17], [22, -11], [14, -9], [0, -10], [-14, -9], [-22, -11]], '#a86f38', ol);
    poly(ctx, [[10, -12], [18, -14], [24, -17], [22, -11], [14, -9]], '#7a4c22', 0);
    pline(ctx, [[-20, -15], [-8, -13]], 1.5, '#d9a064', 'butt');
  } else if (acc === 'crown') {
    poly(ctx, [[-11, -13], [-11, -26], [-6, -19], [0, -28], [6, -19], [11, -26], [11, -13]], '#ffcf2a', ol);
    poly(ctx, [[6, -19], [11, -26], [11, -13], [5, -13]], '#d9a010', 0);
    ctx.fillStyle = '#fff2a0'; ctx.fillRect(-10, -25, 2, 8);
    ctx.fillStyle = '#e03040'; ctx.fillRect(-2, -20, 4, 4); ctx.fillStyle = '#3070e8'; ctx.fillRect(-9, -17, 3, 3); ctx.fillStyle = '#30c050'; ctx.fillRect(6, -17, 3, 3);
    poly(ctx, [[-11, -16], [11, -16], [11, -13], [-11, -13]], '#ffe66a', 1);
  } else if (acc === 'tophat') {
    poly(ctx, [[-9, -14], [-8, -36], [8, -36], [9, -14]], '#17131e', ol);
    poly(ctx, [[3, -36], [8, -36], [9, -14], [4, -14]], '#2c2438', 0);
    ctx.fillStyle = a1 === '#ffffff' ? '#c02838' : a1; ctx.fillRect(-9, -21, 18, 4);
    ctx.fillStyle = '#4a4058'; ctx.fillRect(-7, -35, 2, 14);
    poly(ctx, [[-17, -13], [-9, -15], [9, -15], [17, -13], [15, -10], [0, -11], [-15, -10]], '#17131e', ol);
  } else if (acc === 'feathers') {
    var fcols = [a1, '#ffffff', a2 === '#ffffff' ? '#ffd000' : a2, '#ffffff', a1];
    for (var fi = 0; fi < 5; fi++) {
      var fa = (-52 + fi * 26) * D2R, bx = 0, by = -12, fl = 24 - Math.abs(fi - 2) * 2;
      var tipx = bx + sin(fa) * fl, tipy = by - cos(fa) * fl, nx = cos(fa) * 4, ny = sin(fa) * 4;
      poly(ctx, [[rd(bx - nx * 0.6), rd(by - ny * 0.6)], [rd(mix(bx, tipx, 0.5) - nx), rd(mix(by, tipy, 0.5) - ny)], [rd(tipx), rd(tipy)], [rd(mix(bx, tipx, 0.5) + nx), rd(mix(by, tipy, 0.5) + ny)], [rd(bx + nx * 0.6), rd(by + ny * 0.6)]], fcols[fi], 1.5);
      seg(ctx, [bx, by], [tipx * 0.9, tipy * 0.9 + 1], 1, OL, 'butt');
    }
    poly(ctx, [[-13, -10], [13, -10], [13, -5], [-13, -5]], a1, ol);
    ctx.fillStyle = a2; ctx.fillRect(-12, -9, 24, 1); ctx.fillStyle = '#fff'; for (var bi = -9; bi <= 9; bi += 6) ctx.fillRect(bi, -8, 2, 2);
  } else if (acc === 'helmet') {
    poly(ctx, [[-14, -3], [-14, -12], [-9, -20], [0, -24], [9, -20], [14, -12], [14, -3], [11, -5], [-11, -5]], '#9aa4b8', ol);
    poly(ctx, [[6, -22], [9, -20], [14, -12], [14, -3], [11, -5], [8, -14]], '#6a7488', 0);
    poly(ctx, [[-9, -20], [-4, -23], [-4, -17], [-10, -14]], '#d8e0f0', 0);
    ctx.fillStyle = a1 === '#ffffff' ? '#e03030' : a1; ctx.fillRect(-1, -24, 3, 19);
    ctx.fillStyle = '#ffd23a'; ctx.fillRect(-12, -9, 2, 2); ctx.fillRect(10, -9, 2, 2);
    poly(ctx, [[-14, -6], [14, -6], [14, -3], [-14, -3]], '#6a7488', 1.2);
  } else if (acc === 'peakcap') {
    poly(ctx, [[-13, -10], [-12, -21], [-6, -25], [6, -25], [12, -21], [13, -10]], a1, ol);
    poly(ctx, [[6, -25], [12, -21], [13, -10], [7, -10]], tone(a1).lo, 0);
    poly(ctx, [[-14, -13], [14, -13], [14, -9], [-14, -9]], '#17131e', ol);
    poly(ctx, [[-14, -9], [18, -9], [16, -5], [-12, -5]], '#17131e', ol);
    poly(ctx, circPoly(0, -17, 4, 6, 0.3), '#ffd23a', 1.2); ctx.fillStyle = '#fff3a0'; ctx.fillRect(-1, -19, 2, 2);
  } else if (acc === 'wizhat') {
    poly(ctx, [[-10, -12], [-6, -26], [-1, -44], [4, -52], [10, -48], [7, -34], [10, -26], [11, -12]], a1, ol);
    poly(ctx, [[4, -52], [10, -48], [7, -34], [10, -26], [11, -12], [5, -12], [5, -34]], tone(a1).lo, 0);
    poly(ctx, [[-17, -13], [17, -13], [15, -9], [-15, -9]], a1, ol);
    ctx.fillStyle = a2; poly(ctx, star(-1, -26, 4, 1.8, 5), a2, 0.8); poly(ctx, star(4, -38, 3, 1.4, 5), a2, 0.8);
    seg(ctx, [-10, -16], [11, -16], 2, a2, 'butt');
  }
  ctx.restore();
}

/* ---------------------------------------------------------------- public: wrestler / referee / manager */
function wrestler(ctx, look, pose, x, y, scale, facing, t) {
  var L = normLook(look), f = POSES[pose] && pose.indexOf('r_') !== 0 ? pose : 'stand';
  var P = POSES[f](t || 0);
  drawFigure(ctx, L, P, x, y, scale === undefined ? 1 : scale, facing === -1 ? -1 : 1, t || 0);
}

var REF_LOOK = { body: 'lean', skin: '#e2b28a', hair: 'short', hairColor: '#2a2a2e', beard: 'none', gear: 'ref', gearColor: '#17141c', gearColor2: '#f2f0ea', boots: '#17141c', acc: 'none' };
function referee(ctx, pose, x, y, scale, facing, t) {
  var key = { stand: 'r_stand', count: 'r_count', dq: 'r_dq', raise: 'r_raise' }[pose] || 'r_stand';
  var L = normLook(REF_LOOK);
  var P = POSES[key](t || 0);
  drawFigure(ctx, L, P, x, y, scale === undefined ? 1 : scale, facing === -1 ? -1 : 1, t || 0);
  // bow tie
}

var MANAGERS = {
  suit:     { body: 'stocky', skin: '#e8b890', hair: 'pompadour', hairColor: '#2a1a12', beard: 'moustache', gear: 'suit', gearColor: '#18b0a8', gearColor2: '#ffffff', boots: '#f0f0f0', acc: 'sunglasses', chain: true },
  cane:     { body: 'lean', skin: '#ecc8a4', hair: 'short', hairColor: '#b8b8c0', beard: 'handlebar', gear: 'suit', gearColor: '#1c1a2a', gearColor2: '#f4f4f4', boots: '#101010', acc: 'tophat', prop: 'cane' },
  fur:      { body: 'heavy', skin: '#d8a888', hair: 'curly', hairColor: '#201010', beard: 'goatee', gear: 'fur', gearColor: '#e8dcc8', gearColor2: '#8a5a34', boots: '#ffcf20', acc: 'sunglasses', chain: true },
  military: { body: 'stocky', skin: '#dba67e', hair: 'short', hairColor: '#3a2a1a', beard: 'moustache', gear: 'uniform', gearColor: '#55683a', gearColor2: '#e8c840', boots: '#14100c', acc: 'peakcap' },
  wizard:   { body: 'lean', skin: '#ecd0b4', hair: 'long', hairColor: '#e8e8f2', beard: 'full', gear: 'robe', gearColor: '#5a2aa8', gearColor2: '#ffd830', boots: '#2a1a40', acc: 'wizhat', prop: 'staff' }
};
function manager(ctx, kind, x, y, scale, facing, t) {
  var L = normLook(MANAGERS[kind] || MANAGERS.suit);
  if (L.acc === 'wizhat') L.acc = 'wizhat';
  var P = POSES.r_stand(t || 0);
  P = { tor: P.tor, f: [-24, -40], n: [34, 62], lf: P.lf, ln: P.ln, face: kind === 'cane' ? 'smug' : (kind === 'military' ? 'angry' : 'smug'), dy: P.dy };
  if (kind === 'cane') P.n = [26, 38];
  drawFigure(ctx, L, P, x, y, scale === undefined ? 1 : scale, facing === -1 ? -1 : 1, t || 0);
}

/* ---------------------------------------------------------------- portrait */
function portrait(ctx, look, x, y, size, mood) {
  var L = normLook(look), B = BODY[L.body], G = gearInfo(L), SK = tone(L.skin);
  mood = mood || 'neutral';
  var bgs = { neutral: ['#4a5290', '#2c3060'], angry: ['#d02a3a', '#6a1020'], smug: ['#8a44b8', '#3e1a60'], hurt: ['#4a8aa8', '#1e3a52'], happy: ['#f0b030', '#a85a10'] }[mood] || ['#4a5290', '#2c3060'];
  var face = { neutral: 'neutral', angry: 'angry', smug: 'smug', hurt: 'pain', happy: 'happy' }[mood] || 'neutral';
  ctx.save();
  ctx.translate(rd(x), rd(y));
  var k = size / 64; ctx.scale(k, k);
  ctx.beginPath(); ctx.rect(0, 0, 64, 64); ctx.clip();
  LX = 1;
  // backdrop with sunburst
  ctx.fillStyle = bgs[1]; ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = bgs[0];
  for (var i = 0; i < 12; i++) {
    var a0 = i * PI / 6, a1 = a0 + PI / 12;
    ctx.beginPath(); ctx.moveTo(32, 36); ctx.lineTo(32 + cos(a0) * 90, 36 + sin(a0) * 90); ctx.lineTo(32 + cos(a1) * 90, 36 + sin(a1) * 90); ctx.closePath(); ctx.fill();
  }
  glow(ctx, 32, 34, 34, 'rgba(255,255,255,0.35)', 0.6);
  // shoulders
  var wsc = B.prof[3] / 17, sw = 24 * Math.min(1.5, Math.max(0.78, wsc));
  var sh = [[32 - sw - 8, 66], [32 - sw - 6, 56], [32 - sw, 49], [32 - sw * 0.55, 45], [32 + sw * 0.55, 45], [32 + sw, 49], [32 + sw + 6, 56], [32 + sw + 8, 66]];
  var bodyCol = (G.torso && G.torso !== 'singlet' && G.torso !== 'overalls') ? G.c1 : L.skin;
  if (G.torso === 'ref') bodyCol = '#f2f0ea';
  poly(ctx, sh, bodyCol, 1.8);
  var BT = tone(bodyCol);
  poly(ctx, [[32 + sw * 0.55, 45], [32 + sw, 49], [32 + sw + 6, 56], [32 + sw + 8, 66], [32 + sw * 0.8, 66], [32 + sw * 0.7, 52]], BT.lo, 0);
  poly(ctx, [[32 - sw * 0.55, 45], [32 - sw, 49], [32 - sw - 6, 56], [32 - sw - 4, 58], [32 - sw * 0.7, 52]], BT.hi, 0);
  // neck
  poly(ctx, [[26, 38], [38, 38], [39, 49], [32, 52], [25, 49]], L.skin, 1.8);
  poly(ctx, [[34, 38], [38, 38], [39, 49], [34, 51]], SK.lo, 0);
  // gear on the bust
  var c1 = G.c1, c2 = G.c2;
  if (G.torso === 'singlet') {
    poly(ctx, [[32 - sw - 8, 66], [32 - sw - 6, 56], [32 - sw, 49], [32 - 10, 48], [32 - 4, 56], [32, 60], [32 + 4, 56], [32 + 10, 48], [32 + sw, 49], [32 + sw + 6, 56], [32 + sw + 8, 66]], c1, 1.8);
    poly(ctx, [[32 + 10, 48], [32 + sw, 49], [32 + sw + 6, 56], [32 + sw + 8, 66], [32 + sw * 0.9, 66]], tone(c1).lo, 0);
    pline(ctx, [[32 - 10, 48], [32 - 4, 56], [32, 60], [32 + 4, 56], [32 + 10, 48]], 1.5, c2, 'butt');
  } else if (G.torso === 'overalls') {
    poly(ctx, [[32 - 14, 66], [32 - 12, 56], [32 - 8, 47], [32 - 4, 47], [32 - 6, 58], [32 + 6, 58], [32 + 4, 47], [32 + 8, 47], [32 + 12, 56], [32 + 14, 66]], c1, 1.8);
    ctx.fillStyle = c2 === '#ffffff' ? '#ffd000' : c2; ctx.fillRect(32 - 9, 49, 3, 3); ctx.fillRect(32 + 6, 49, 3, 3);
  } else if (G.torso === 'suit' || G.torso === 'uniform' || G.torso === 'fur') {
    poly(ctx, [[32 - 9, 47], [32, 62], [32 + 9, 47], [32 + 4, 45], [32, 48], [32 - 4, 45]], G.torso === 'suit' ? c2 : tone(c1).hi, 1.4);
    if (G.torso === 'suit') poly(ctx, [[32 - 2, 50], [32 + 2, 50], [32 + 3, 62], [32, 66], [32 - 3, 62]], '#e8284c', 1);
    if (G.torso === 'uniform') { ctx.fillStyle = '#ffd000'; ctx.fillRect(12, 56, 4, 4); ctx.fillStyle = '#e03030'; ctx.fillRect(18, 56, 4, 4); }
  } else if (G.torso === 'robe') {
    poly(ctx, [[32 - 8, 47], [32, 58], [32 + 8, 47], [32 + 4, 45], [32, 48], [32 - 4, 45]], c2, 1.4);
  } else if (G.torso === 'longjohns') {
    for (i = 0; i < 3; i++) { ctx.fillStyle = OL; ctx.fillRect(30, 54 + i * 5, 4, 4); ctx.fillStyle = c2; ctx.fillRect(31, 55 + i * 5, 2, 2); }
  } else if (G.torso === 'ref') {
    for (i = -3; i <= 3; i++) { ctx.fillStyle = '#17141c'; ctx.fillRect(32 + i * 7 - 1.5, 50, 3, 16); }
    poly(ctx, [[28, 46], [36, 46], [32, 52]], '#f2f0ea', 1);
  } else {
    pline(ctx, [[19, 59], [25, 55], [32, 58]], 1.5, SK.lo, 'butt'); pline(ctx, [[45, 59], [39, 55], [32, 58]], 1.5, SK.lo, 'butt');
    seg(ctx, [32, 56], [32, 66], 1.5, SK.lo, 'butt');
    if (G.band) { poly(ctx, [[32 - sw - 2, 66], [32 - sw - 6, 56], [32 - sw, 52]], tone(c1).b, 0); }
  }
  if (L.acc === 'chain' || L.chain) {
    var cp = [[32 - 10, 49], [32 - 7, 55], [32, 59], [32 + 7, 55], [32 + 10, 49]];
    pline(ctx, cp, 4.5, OL); pline(ctx, cp, 2.4, '#ffd23a'); pline(ctx, cp, 1, '#fff6b0', 'butt');
    poly(ctx, circPoly(32, 61, 3.4, 6, 0.3), '#ffd23a', 1.2);
  }
  // head
  drawHead(ctx, L, { x: 32, y: 29, s: 1.34 * (B.head > 1.05 ? 1.04 : 1), face: face, fx: 0, ol: 1.5, jaw: B.jaw });
  ctx.restore();
  // frame
  ctx.save(); ctx.strokeStyle = OL; ctx.lineWidth = Math.max(2, size / 22); ctx.strokeRect(x, y, size, size); ctx.restore();
}

/* ================================================================ RING */
function ring(ctx, x, y, w, h, opts) {
  opts = opts || {};
  var matC = opts.matColor || '#2c5fd4', MT = tone(matC);
  var bl = [rd(x + w * 0.2), rd(y + h * 0.38)], br = [rd(x + w * 0.8), rd(y + h * 0.38)];
  var fl = [rd(x + w * 0.05), rd(y + h * 0.8)], fr = [rd(x + w * 0.95), rd(y + h * 0.8)];
  var apH = rd(h * 0.12), phB = rd(h * 0.3), phF = rd(h * 0.4);
  function ts(u, v) {
    var lx = mix(bl[0], fl[0], v), ly = mix(bl[1], fl[1], v), rx = mix(br[0], fr[0], v), ry = mix(br[1], fr[1], v);
    var r = [rd(mix(lx, rx, u)), rd(mix(ly, ry, u))]; r.x = r[0]; r.y = r[1]; return r;
  }
  var C = { bl: { p: [bl[0] - 5, bl[1]], ph: phB, col: '#d82030' }, br: { p: [br[0] + 5, br[1]], ph: phB, col: '#2a58e0' },
            fl: { p: [fl[0] - 5, fl[1]], ph: phF, col: '#2a58e0' }, fr: { p: [fr[0] + 5, fr[1]], ph: phF, col: '#d82030' } };
  var ropeCols = ['#2a58e0', '#f6f6f6', '#e02030'], fracs = [0.4, 0.67, 0.94];
  function att(c, i) { return [c.p[0], rd(c.p[1] - c.ph * fracs[i])]; }
  function rope(a, b, col) {
    var len = Math.hypot(b[0] - a[0], b[1] - a[1]), sag = 2 + len * 0.018;
    var mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 + sag;
    function stroke(wd, c, off) { ctx.beginPath(); ctx.moveTo(a[0], a[1] + off); ctx.quadraticCurveTo(mx, my + off, b[0], b[1] + off); ctx.lineWidth = wd; ctx.strokeStyle = c; ctx.lineCap = 'round'; ctx.stroke(); }
    stroke(7, OL, 0); stroke(4, col, 0); stroke(1.5, shade(col, 0.45), -1);
  }
  function post(c, pads) {
    var px = c.p[0], by = c.p[1], ty = by - c.ph - 6;
    poly(ctx, [[px - 4, by + 2], [px + 4, by + 2], [px + 4, ty], [px - 4, ty]], '#a8b0c0', 2);
    ctx.fillStyle = '#e8eef8'; ctx.fillRect(px - 3, ty + 1, 2, by - ty);
    ctx.fillStyle = '#6a7488'; ctx.fillRect(px + 2, ty + 1, 2, by - ty);
    poly(ctx, [[px - 6, by + 4], [px + 6, by + 4], [px + 5, by - 1], [px - 5, by - 1]], '#6a7488', 2);
    if (pads) for (var i = 0; i < 3; i++) {
      var a = att(c, i), PT = tone(c.col);
      poly(ctx, chamf(a[0] - 7, a[1] - 6, 14, 12, 3), PT.b, 2);
      ctx.fillStyle = PT.hi; ctx.fillRect(a[0] - 5, a[1] - 4, 3, 7);
      ctx.fillStyle = PT.lo; ctx.fillRect(a[0] + 3, a[1] - 4, 3, 8);
      seg(ctx, [a[0] - 6, a[1]], [a[0] + 6, a[1]], 1, PT.dk, 'butt');
    }
    poly(ctx, [[px - 5, ty], [px + 5, ty], [px + 3, ty - 3], [px - 3, ty - 3]], '#6a7488', 1.5);
  }
  function frontPart() {
    for (var i = 0; i < 3; i++) rope(att(C.fl, i), att(C.fr, i), ropeCols[i]);
    post(C.fl, true); post(C.fr, true);
  }
  // shadow on the floor
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.38)'; ctx.beginPath(); ctx.ellipse(x + w / 2, fl[1] + apH * 0.9, w * 0.5, h * 0.055, 0, 0, PI * 2); ctx.fill();
  // back posts and ropes
  post(C.bl, true); post(C.br, true);
  for (var i = 0; i < 3; i++) rope(att(C.bl, i), att(C.br, i), ropeCols[i]);
  // aprons: sides then front
  poly(ctx, [bl, fl, [fl[0], fl[1] + apH], [bl[0], bl[1] + rd(apH * 0.75)]], '#8a1424', 2);
  poly(ctx, [br, fr, [fr[0], fr[1] + apH], [br[0], br[1] + rd(apH * 0.75)]], '#8a1424', 2);
  poly(ctx, [fl, fr, [fr[0], fr[1] + apH], [fl[0], fl[1] + apH]], '#d41c30', 2.5);
  ctx.fillStyle = '#ff6a78'; ctx.fillRect(fl[0] + 2, fl[1] + 2, fr[0] - fl[0] - 4, 2);
  ctx.fillStyle = '#f6f6f6'; ctx.fillRect(fl[0] + 2, fl[1] + apH - 5, fr[0] - fl[0] - 4, 3);
  ctx.fillStyle = '#2a58e0'; ctx.fillRect(fl[0] + 2, fl[1] + apH - 2, fr[0] - fl[0] - 4, 2);
  for (var k = 1; k < 8; k++) { var ax = mix(fl[0], fr[0], k / 8); seg(ctx, [ax, fl[1] + 4], [ax, fl[1] + apH - 6], 1, '#9a1020', 'butt'); }
  if (opts.apronText) {
    ctx.save(); ctx.font = 'bold ' + rd(apH * 0.55) + 'px Impact, "Arial Black", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 3; ctx.strokeStyle = OL; ctx.strokeText(String(opts.apronText), (fl[0] + fr[0]) / 2, fl[1] + apH * 0.45);
    ctx.fillStyle = '#ffffff'; ctx.fillText(String(opts.apronText), (fl[0] + fr[0]) / 2, fl[1] + apH * 0.45); ctx.restore();
  }
  // mat
  poly(ctx, [bl, br, fr, fl], matC, 3);
  for (var b = 0; b < 8; b++) { var v0 = b / 8, v1 = (b + 1) / 8; if (b % 2) poly(ctx, [ts(0, v0), ts(1, v0), ts(1, v1), ts(0, v1)], MT.lo, 0); }
  poly(ctx, [ts(0.02, 0.04), ts(0.98, 0.04), ts(0.98, 0.96), ts(0.02, 0.96)], 'rgba(0,0,0,0)', 0);
  ctx.beginPath(); var q = ts(0.03, 0.05); ctx.moveTo(q[0], q[1]); [ts(0.97, 0.05), ts(0.97, 0.95), ts(0.03, 0.95)].forEach(function (p) { ctx.lineTo(p[0], p[1]); }); ctx.closePath();
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.stroke();
  var lg = [], lg2 = [];
  for (var a = 0; a < 20; a++) { var an = a * PI * 2 / 20; lg.push(ts(0.5 + cos(an) * 0.2, 0.5 + sin(an) * 0.27)); lg2.push(ts(0.5 + cos(an) * 0.12, 0.5 + sin(an) * 0.16)); }
  poly(ctx, lg, MT.hi, 0); path(ctx, lg); ctx.lineWidth = 2; ctx.strokeStyle = '#ffd23a'; ctx.stroke();
  poly(ctx, lg2, matC, 0); poly(ctx, star(ts(0.5, 0.5)[0], ts(0.5, 0.5)[1], h * 0.07, h * 0.03, 5), '#ffd23a', 1.5);
  // mat corner shading
  ctx.fillStyle = 'rgba(0,0,0,0.12)'; path(ctx, [bl, br, ts(1, 0.12), ts(0, 0.12)]); ctx.fill();
  // side ropes
  for (i = 0; i < 3; i++) { rope(att(C.bl, i), att(C.fl, i), ropeCols[i]); rope(att(C.br, i), att(C.fr, i), ropeCols[i]); }
  frontPart();
  ctx.restore();
  var res = { toScreen: ts, drawFront: function (c2) { var s = ctx; ctx = c2 || s; frontPart(); ctx = s; } };
  return res;
}

/* ================================================================ CROWD */
var SKINS = ['#f0c8a0', '#d89a70', '#a8683c', '#704428', '#e8b08a'];
var HAIRS = ['#1a1010', '#3a2412', '#d8b040', '#9a9aa0', '#8a3a18', '#0a0a0e'];
var SHIRTS = ['#c02838', '#2858c8', '#e8d030', '#28a860', '#d8d8e0', '#e07020', '#7a3ab8', '#303040', '#f0f0f0'];
function crowdPerson(ctx, cx, by, sz, seed, exc, t, flash) {
  var sk = SKINS[(hash(seed) * SKINS.length) | 0], hc = HAIRS[(hash(seed + 1) * HAIRS.length) | 0], sh = SHIRTS[(hash(seed + 2) * SHIRTS.length) | 0];
  var kind = (hash(seed + 3) * 7) | 0, up = hash(seed + 4) < exc * 0.8, both = hash(seed + 5) < 0.55;
  var hw = sz * 0.27, hh = sz * 0.3, hy = by - sz * 0.62, ol = sz > 22 ? 2 : 1.4;
  var sw = sin(t * 7 + seed) * sz * 0.08;
  // arms raised
  if (up) {
    [-1, 1].forEach(function (sd) {
      if (sd > 0 && !both) return;
      var sxp = cx + sd * sz * 0.34, hx = sxp + sd * sz * 0.1 + sw * sd, hyp = hy - sz * 0.55 + (sd * sw);
      seg(ctx, [sxp, by - sz * 0.28], [hx, hyp], sz * 0.2 + ol * 2, OL); seg(ctx, [sxp, by - sz * 0.28], [hx, hyp], sz * 0.2, sh);
      poly(ctx, circPoly(hx, hyp - 1, sz * 0.12, 6, 0.3), sk, ol * 0.7);
    });
  }
  // shoulders
  poly(ctx, [[cx - sz * 0.5, by + 1], [cx - sz * 0.46, by - sz * 0.26], [cx - sz * 0.2, by - sz * 0.38], [cx + sz * 0.2, by - sz * 0.38], [cx + sz * 0.46, by - sz * 0.26], [cx + sz * 0.5, by + 1]], sh, ol);
  poly(ctx, [[cx + sz * 0.2, by - sz * 0.38], [cx + sz * 0.46, by - sz * 0.26], [cx + sz * 0.5, by + 1], [cx + sz * 0.3, by + 1]], tone(sh).lo, 0);
  // back hair for kind 5 (long)
  if (kind === 5) poly(ctx, [[cx - hw - 2, hy - hh], [cx + hw + 2, hy - hh], [cx + hw + 3, hy + hh + 3], [cx - hw - 3, hy + hh + 3]], hc, ol);
  // head
  var hd = [[cx - hw * 0.7, hy - hh], [cx + hw * 0.7, hy - hh], [cx + hw, hy - hh * 0.5], [cx + hw, hy + hh * 0.4], [cx + hw * 0.6, hy + hh], [cx - hw * 0.6, hy + hh], [cx - hw, hy + hh * 0.4], [cx - hw, hy - hh * 0.5]];
  poly(ctx, hd, sk, ol);
  ctx.fillStyle = tone(sk).lo; ctx.fillRect(cx + hw * 0.45, hy - hh * 0.5, hw * 0.5, hh * 1.4);
  if (sz >= 15) { ctx.fillStyle = OL; ctx.fillRect(cx - hw * 0.5, hy - hh * 0.1, 2, 2); ctx.fillRect(cx + hw * 0.25, hy - hh * 0.1, 2, 2); }
  if (up || hash(seed + 9) < 0.2) { ctx.fillStyle = '#3a0a14'; ctx.fillRect(cx - hw * 0.35, hy + hh * 0.35, hw * 0.7, Math.max(2, hh * 0.3)); }
  // hair / hats
  if (kind === 0 || kind === 5) poly(ctx, [[cx - hw - 1, hy - hh * 0.2], [cx - hw, hy - hh - 2], [cx + hw, hy - hh - 2], [cx + hw + 1, hy - hh * 0.2], [cx + hw * 0.5, hy - hh * 0.5], [cx - hw * 0.5, hy - hh * 0.5]], hc, ol);
  else if (kind === 1) { poly(ctx, [[cx - hw, hy - hh * 0.3], [cx - hw, hy - hh - 3], [cx + hw, hy - hh - 3], [cx + hw, hy - hh * 0.3]], shade(sh, 0), ol); poly(ctx, [[cx - hw, hy - hh * 0.3], [cx + hw + sz * 0.3, hy - hh * 0.3], [cx + hw + sz * 0.3, hy - hh * 0.1], [cx - hw, hy - hh * 0.1]], tone(sh).lo, ol * 0.8); }
  else if (kind === 2) { poly(ctx, [[cx - hw * 0.8, hy - hh * 0.6], [cx - hw * 0.7, hy - hh - sz * 0.25], [cx + hw * 0.7, hy - hh - sz * 0.25], [cx + hw * 0.8, hy - hh * 0.6]], '#8a5a2a', ol); poly(ctx, [[cx - hw - sz * 0.25, hy - hh * 0.6], [cx + hw + sz * 0.25, hy - hh * 0.6], [cx + hw + sz * 0.1, hy - hh * 0.4], [cx - hw - sz * 0.1, hy - hh * 0.4]], '#a8703a', ol); }
  else if (kind === 4) poly(ctx, circPoly(cx, hy - hh * 0.3, hw * 1.5, 12, 0.2), hc, ol);
  // flash
  if (flash) {
    var fx = cx + (hash(seed + 6) - 0.5) * sz * 0.5, fy = hy - hh - sz * (up ? 0.7 : 0.1);
    glow(ctx, fx, fy, sz * 0.9, 'rgba(255,255,230,0.95)', 0.9);
    poly(ctx, star(fx, fy, sz * 0.55, sz * 0.09, 4, 0), '#ffffff', 0);
    poly(ctx, star(fx, fy, sz * 0.3, sz * 0.08, 4, PI / 4), '#fffbd0', 0);
  }
}
function crowd(ctx, x, y, w, h, density, excitement, t) {
  density = density === undefined ? 0.6 : Math.max(0, Math.min(1, density));
  var exc = excitement === undefined ? 0.3 : Math.max(0, Math.min(1, excitement)); t = t || 0;
  var rows = Math.max(3, rd(3 + density * 4));
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.fillStyle = '#0a0612'; ctx.fillRect(x, y, w, h);
  var sz = h / rows * 1.3;
  for (var r = 0; r < rows; r++) {
    var by = y + h * (r + 1) / rows + sz * 0.1, depth = rows > 1 ? r / (rows - 1) : 1;
    var s = sz * mix(0.78, 1.05, depth), step = s * mix(1.5, 0.92, density), cols = Math.ceil(w / step) + 1;
    var off = (r % 2) * step * 0.5 - step * 0.3;
    for (var c = 0; c < cols; c++) {
      var seed = r * 131 + c * 17.3 + 5.1, jx = (hash(seed + 11) - 0.5) * step * 0.35, jy = (hash(seed + 12) - 0.5) * s * 0.15;
      var flash = exc > 0.05 && hash(seed + 7) < 0.1 + exc * 0.3 && ((t * (0.5 + hash(seed + 8)) + hash(seed + 10) * 9) % 1) < 0.08 + exc * 0.04;
      crowdPerson(ctx, x + off + c * step + jx, by + jy, s, seed, exc, t, flash);
    }
    ctx.fillStyle = 'rgba(8,4,22,' + (0.28 - depth * 0.1) + ')'; ctx.fillRect(x, y, w, h);
  }
  // foggy top vignette
  var g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(6,2,14,0.55)'); g.addColorStop(1, 'rgba(6,2,14,0)');
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  ctx.restore();
}

/* ================================================================ VENUES */
function vgrad(ctx, x, y, w, h, stops) {
  var g = ctx.createLinearGradient(0, y, 0, y + h);
  for (var i = 0; i < stops.length; i++) g.addColorStop(stops[i][0], stops[i][1]);
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
}
function stars(ctx, w, h, n, seed, ymax, t) {
  for (var i = 0; i < n; i++) {
    var sx = hash(seed + i) * w, sy = hash(seed + i + 99) * h * ymax, tw = 0.5 + 0.5 * sin((t || 0) * 2 + i);
    ctx.fillStyle = 'rgba(255,255,230,' + (0.45 + tw * 0.5) + ')';
    ctx.fillRect(rd(sx), rd(sy), i % 5 === 0 ? 2 : 1, i % 5 === 0 ? 2 : 1);
  }
}
function venue0(ctx, w, h, t) {
  vgrad(ctx, 0, 0, w, h * 0.62, [[0, '#070a24'], [0.55, '#1e1a4a'], [1, '#6a3a6a']]);
  stars(ctx, w, h, 60, 3, 0.4, t);
  ctx.fillStyle = '#e8e0b0'; ctx.beginPath(); ctx.arc(w * 0.84, h * 0.13, h * 0.055, 0, PI * 2); ctx.lineWidth = 3; ctx.strokeStyle = OL; ctx.stroke(); ctx.fill();
  ctx.fillStyle = '#c8c090'; ctx.beginPath(); ctx.arc(w * 0.83, h * 0.12, h * 0.012, 0, PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(w * 0.85, h * 0.15, h * 0.008, 0, PI * 2); ctx.fill();
  // treeline
  var tl = [[0, h * 0.62]], i;
  for (i = 0; i <= 24; i++) tl.push([i * w / 24, h * (0.42 + hash(i * 3.3) * 0.1)]);
  tl.push([w, h * 0.62]); poly(ctx, tl, '#0c1020', 0);
  poly(ctx, tl.map(function (p, k) { return [p[0], p[1] + 10 + (k % 3) * 4]; }), '#0a0c1a', 0);
  // house
  var hx = w * 0.03, hy = h * 0.3, hwid = w * 0.2;
  poly(ctx, [[hx, hy + h * 0.14], [hx + hwid * 0.5, hy - h * 0.03], [hx + hwid, hy + h * 0.14], [hx + hwid, h * 0.64], [hx, h * 0.64]], '#2a2038', 2.5);
  poly(ctx, [[hx - 4, hy + h * 0.15], [hx + hwid * 0.5, hy - h * 0.06], [hx + hwid + 4, hy + h * 0.15]], '#3a2a2e', 2.5);
  var wl = 0.85 + 0.15 * sin(t * 3);
  [[0.18, 0.3], [0.62, 0.3]].forEach(function (p) { var wx = hx + hwid * p[0], wy = hy + h * 0.19; glow(ctx, wx + 10, wy + 8, 36, 'rgba(255,200,80,0.6)', wl); poly(ctx, rectP(wx, wy, 20, 16), '#ffd860', 2); seg(ctx, [wx + 10, wy], [wx + 10, wy + 16], 2, OL, 'butt'); seg(ctx, [wx, wy + 8], [wx + 20, wy + 8], 2, OL, 'butt'); });
  // chain-link fence
  var fy0 = h * 0.4, fy1 = h * 0.72;
  ctx.save(); ctx.beginPath(); ctx.rect(0, fy0, w, fy1 - fy0); ctx.clip();
  ctx.fillStyle = 'rgba(40,50,80,0.25)'; ctx.fillRect(0, fy0, w, fy1 - fy0);
  ctx.strokeStyle = 'rgba(170,185,215,0.5)'; ctx.lineWidth = 1;
  for (i = -((fy1 - fy0) | 0); i < w + (fy1 - fy0); i += 9) {
    ctx.beginPath(); ctx.moveTo(i, fy0); ctx.lineTo(i + (fy1 - fy0), fy1); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(i + (fy1 - fy0), fy0); ctx.lineTo(i, fy1); ctx.stroke();
  }
  ctx.restore();
  seg(ctx, [0, fy0], [w, fy0], 5, OL); seg(ctx, [0, fy0], [w, fy0], 3, '#8a96b0'); seg(ctx, [0, fy1], [w, fy1], 5, OL); seg(ctx, [0, fy1], [w, fy1], 3, '#6a7690');
  for (i = 0; i <= w; i += w / 7) { poly(ctx, rectP(rd(i) - 3, fy0 - 5, 6, fy1 - fy0 + 8), '#7a86a0', 2); ctx.fillStyle = '#b8c4e0'; ctx.fillRect(rd(i) - 2, fy0 - 4, 2, fy1 - fy0 + 6); }
  // ground
  vgrad(ctx, 0, fy1 - 2, w, h - fy1 + 2, [[0, '#1a3a24'], [1, '#0a1a12']]);
  for (i = 0; i < 90; i++) { var gx = hash(i * 7.1) * w, gy = fy1 + hash(i * 3.7) * (h - fy1); seg(ctx, [gx, gy], [gx - 2, gy - 5], 1.5, hash(i) > 0.5 ? '#2e5a34' : '#143020', 'butt'); }
  // props: cooler, lawn chair
  poly(ctx, rectP(w * 0.07, h * 0.76, 36, 22), '#d03030', 2.5); poly(ctx, rectP(w * 0.07 - 2, h * 0.76 - 4, 40, 7), '#f4f4f4', 2);
  poly(ctx, [[w * 0.9, h * 0.78], [w * 0.9 + 10, h * 0.7], [w * 0.9 + 34, h * 0.7], [w * 0.9 + 28, h * 0.78]], '#e8a020', 2.5);
  seg(ctx, [w * 0.9 + 4, h * 0.78], [w * 0.9 + 2, h * 0.86], 3, OL); seg(ctx, [w * 0.9 + 26, h * 0.78], [w * 0.9 + 30, h * 0.86], 3, OL);
  // string lights
  var cols = ['#ff4040', '#ffd830', '#40e060', '#40a0ff', '#ff80e0'];
  for (var s = 0; s < 3; s++) {
    var x0 = -10 + s * w / 3 + (s ? 0 : 0), x1 = (s + 1) * w / 3 + 10, ya = h * 0.18 + s * 5, sag = h * 0.07;
    ctx.beginPath(); ctx.moveTo(x0, ya); ctx.quadraticCurveTo((x0 + x1) / 2, ya + sag * 2, x1, ya); ctx.lineWidth = 3; ctx.strokeStyle = OL; ctx.stroke();
    ctx.lineWidth = 1; ctx.strokeStyle = '#3a3a4a'; ctx.stroke();
    for (i = 0; i <= 8; i++) {
      var u = i / 8, bx = mix(x0, x1, u), by = ya + 2 * sag * u * (1 - u) * 1 + 0, c = cols[(i + s) % 5], tw = 0.75 + 0.25 * sin(t * 4 + i * 1.7 + s);
      by = (1 - u) * (1 - u) * ya + 2 * (1 - u) * u * (ya + sag * 2) + u * u * ya;
      glow(ctx, bx, by + 6, 26, c, 0.55 * tw);
      poly(ctx, [[bx - 3, by + 1], [bx + 3, by + 1], [bx + 3, by + 8], [bx, by + 11], [bx - 3, by + 8]], c, 1.5);
      ctx.fillStyle = '#fff'; ctx.fillRect(bx - 2, by + 3, 2, 2);
    }
  }
}
function venue1(ctx, w, h, t) {
  var i;
  ctx.fillStyle = '#5a3418'; ctx.fillRect(0, 0, w, h);
  for (i = 0; i < w; i += 16) {
    var sh = hash(i * 1.3);
    ctx.fillStyle = sh > 0.66 ? '#7a4a28' : (sh > 0.33 ? '#6a3e20' : '#58341a'); ctx.fillRect(i, 0, 15, h * 0.75);
    ctx.fillStyle = '#2a140a'; ctx.fillRect(i + 15, 0, 1, h * 0.75);
    if (hash(i + 7) > 0.8) { ctx.fillStyle = '#3a1c0c'; ctx.fillRect(i + 5, hash(i) * h * 0.6, 4, 6); }
  }
  // loft opening
  poly(ctx, rectP(w * 0.38, h * 0.1, w * 0.24, h * 0.22), '#1a0e08', 3);
  glow(ctx, w * 0.5, h * 0.25, h * 0.2, 'rgba(255,190,80,0.55)', 0.8);
  poly(ctx, [[w * 0.38, h * 0.32], [w * 0.41, h * 0.24], [w * 0.5, h * 0.2], [w * 0.59, h * 0.25], [w * 0.62, h * 0.32]], '#d8b040', 2);
  for (i = 0; i < 18; i++) seg(ctx, [w * 0.39 + hash(i) * w * 0.22, h * 0.3], [w * 0.4 + hash(i) * w * 0.22 + 3, h * 0.25 + hash(i + 3) * h * 0.03], 1, '#a07820', 'butt');
  // beams
  function beam(x0, y0, x1, y1, wd) { seg(ctx, [x0, y0], [x1, y1], wd + 6, OL); seg(ctx, [x0, y0], [x1, y1], wd, '#4a2a14'); seg(ctx, [x0, y0 - wd * 0.25], [x1, y1 - wd * 0.25], 2, '#7a4a28', 'butt'); }
  beam(-10, h * 0.06, w + 10, h * 0.06, 20); beam(-10, h * 0.52, w + 10, h * 0.52, 16);
  [0.06, 0.94].forEach(function (px) { beam(w * px, 0, w * px, h * 0.78, 22); });
  beam(w * 0.06, h * 0.52, w * 0.3, h * 0.08, 12); beam(w * 0.94, h * 0.52, w * 0.7, h * 0.08, 12);
  beam(w * 0.06, h * 0.08, w * 0.3, h * 0.5, 12); beam(w * 0.94, h * 0.08, w * 0.7, h * 0.5, 12);
  // lanterns
  [0.2, 0.5, 0.8].forEach(function (lp, k) {
    var lx = w * lp, ly = h * 0.2 + (k === 1 ? 14 : 0), fl = 0.8 + 0.2 * sin(t * 6 + k * 2);
    seg(ctx, [lx, h * 0.06], [lx, ly], 2, OL);
    glow(ctx, lx, ly + 10, 60, 'rgba(255,190,70,0.9)', 0.55 * fl);
    poly(ctx, [[lx - 6, ly], [lx + 6, ly], [lx + 8, ly + 18], [lx - 8, ly + 18]], '#ffc840', 2); ctx.fillStyle = '#fff6c0'; ctx.fillRect(lx - 3, ly + 5, 6, 8);
    poly(ctx, [[lx - 8, ly - 1], [lx + 8, ly - 1], [lx + 4, ly - 6], [lx - 4, ly - 6]], '#2a1a10', 1.5);
  });
  // floor
  vgrad(ctx, 0, h * 0.75, w, h * 0.25, [[0, '#8a6430'], [1, '#4a3418']]);
  ctx.fillStyle = '#1a0e08'; ctx.fillRect(0, h * 0.75 - 2, w, 3);
  for (i = 0; i < 160; i++) { var sx = hash(i * 2.2) * w, sy = h * 0.76 + hash(i * 5.1) * h * 0.24; seg(ctx, [sx, sy], [sx + 6, sy - 2 + hash(i) * 4], 1.5, hash(i + 2) > 0.5 ? '#d8b048' : '#a07a30', 'butt'); }
  // hay bales
  function bale(bx, by, bw, bh) {
    poly(ctx, rectP(bx, by, bw, bh), '#d8b040', 2.5);
    ctx.fillStyle = '#f0d070'; ctx.fillRect(bx + 2, by + 2, bw - 4, 3);
    ctx.fillStyle = '#a87c20'; ctx.fillRect(bx + 2, by + bh - 5, bw - 4, 3);
    seg(ctx, [bx + bw * 0.28, by], [bx + bw * 0.28, by + bh], 2, '#5a3a10', 'butt'); seg(ctx, [bx + bw * 0.72, by], [bx + bw * 0.72, by + bh], 2, '#5a3a10', 'butt');
    for (var k = 0; k < 14; k++) seg(ctx, [bx + 3 + hash(bx + k) * (bw - 8), by + 3 + hash(bx + k + 9) * (bh - 6)], [bx + 8 + hash(bx + k) * (bw - 8), by + 3 + hash(bx + k + 9) * (bh - 6) - 2], 1, hash(k) > 0.5 ? '#f6dc80' : '#9a7218', 'butt');
  }
  bale(w * 0.0, h * 0.6, w * 0.13, h * 0.16); bale(w * 0.0, h * 0.76, w * 0.13, h * 0.16); bale(w * 0.1, h * 0.76, w * 0.13, h * 0.16); bale(w * 0.04, h * 0.44, w * 0.12, h * 0.16);
  bale(w * 0.87, h * 0.62, w * 0.14, h * 0.16); bale(w * 0.87, h * 0.78, w * 0.14, h * 0.16); bale(w * 0.77, h * 0.78, w * 0.12, h * 0.16);
  // pitchfork
  seg(ctx, [w * 0.25, h * 0.9], [w * 0.29, h * 0.55], 5, OL); seg(ctx, [w * 0.25, h * 0.9], [w * 0.29, h * 0.55], 3, '#9a6a38');
  for (i = -1; i <= 1; i++) { seg(ctx, [w * 0.29 + i * 5, h * 0.55], [w * 0.29 + i * 5 + 0.5, h * 0.5], 4, OL); seg(ctx, [w * 0.29 + i * 5, h * 0.55], [w * 0.29 + i * 5 + 0.5, h * 0.5], 2, '#b8c0d0'); }
}
function flagUS(ctx, x, y, w, h, t) {
  var wave = function (u) { return Math.sin(u * 5 + (t || 0) * 2) * h * 0.04; };
  ctx.save();
  var n = 8;
  for (var i = 0; i < n; i++) {
    var u0 = i / n, u1 = (i + 1) / n;
    var cx0 = x + u0 * w, cx1 = x + u1 * w;
    ctx.fillStyle = '#f4f4f4'; ctx.fillRect(cx0, y + wave(u0), cx1 - cx0 + 1, h);
    for (var s = 0; s < 7; s++) { ctx.fillStyle = s % 2 ? '#f4f4f4' : '#d02030'; ctx.fillRect(cx0, y + wave(u0) + s * h / 7, cx1 - cx0 + 1, h / 7 + 1); }
    var sh = (i % 2) ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.1)'; ctx.fillStyle = sh; ctx.fillRect(cx0, y + wave(u0), cx1 - cx0 + 1, h);
  }
  ctx.fillStyle = '#20307a'; ctx.fillRect(x, y + wave(0), w * 0.45, h * 4 / 7);
  ctx.fillStyle = '#f4f4f4'; for (var a = 0; a < 3; a++) for (var b = 0; b < 4; b++) ctx.fillRect(x + 4 + b * w * 0.1, y + 4 + a * h * 0.15, 2, 2);
  ctx.lineWidth = 2.5; ctx.strokeStyle = OL; ctx.strokeRect(x, y, w, h);
  ctx.restore();
}
function venue2(ctx, w, h, t) {
  var i;
  ctx.fillStyle = '#7a4a26'; ctx.fillRect(0, 0, w, h);
  for (i = 0; i < w; i += 12) { ctx.fillStyle = (i / 12) % 2 ? '#86542c' : '#744420'; ctx.fillRect(i, h * 0.12, 11, h * 0.64); ctx.fillStyle = '#3a200e'; ctx.fillRect(i + 11, h * 0.12, 1, h * 0.64); }
  // chair rail + wainscot
  ctx.fillStyle = '#9a6a3a'; ctx.fillRect(0, h * 0.5, w, 6); ctx.fillStyle = '#3a200e'; ctx.fillRect(0, h * 0.5 + 6, w, 2); ctx.fillRect(0, h * 0.5 - 1, w, 1);
  for (i = 0; i < w; i += 40) poly(ctx, rectP(i + 5, h * 0.56, 30, h * 0.2), '#68391a', 1.5);
  // drop ceiling
  ctx.fillStyle = '#c8c8c0'; ctx.fillRect(0, 0, w, h * 0.12);
  ctx.strokeStyle = '#8a8a82'; ctx.lineWidth = 1;
  for (i = 0; i < w; i += 30) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, h * 0.12); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(0, h * 0.06); ctx.lineTo(w, h * 0.06); ctx.stroke();
  ctx.fillStyle = OL; ctx.fillRect(0, h * 0.12, w, 3);
  [0.2, 0.5, 0.8].forEach(function (p, k) { var fl = 0.92 + 0.08 * sin(t * 30 + k * 5); glow(ctx, w * p, h * 0.13, 90, 'rgba(255,255,220,0.8)', 0.5 * fl); poly(ctx, rectP(w * p - 40, h * 0.04, 80, 9), '#fffff0', 2); });
  // bunting
  for (i = 0; i < 20; i++) { var bx = i * w / 19, by = h * 0.16 + sin(i / 19 * PI * 3) * 6; poly(ctx, [[bx - 11, by], [bx + 11, by], [bx, by + 18]], ['#d02030', '#f4f4f4', '#2848b8'][i % 3], 1.5); }
  seg(ctx, [0, h * 0.155], [w, h * 0.155], 2, OL);
  // flags
  flagUS(ctx, w * 0.08, h * 0.26, w * 0.14, h * 0.15, t);
  flagUS(ctx, w * 0.78, h * 0.26, w * 0.14, h * 0.15, t + 1);
  poly(ctx, rectP(w * 0.4, h * 0.26, w * 0.2, h * 0.15), '#0e1030', 2.5);
  var cx = w * 0.5, cy = h * 0.335, cr = h * 0.06;
  [0, 1, 2, 3].forEach(function (k) { var an = k * PI / 2; poly(ctx, [[cx, cy], [cx + cos(an - 0.5) * cr * 1.15, cy + sin(an - 0.5) * cr * 1.15], [cx + cos(an) * cr * 1.4, cy + sin(an) * cr * 1.4], [cx + cos(an + 0.5) * cr * 1.15, cy + sin(an + 0.5) * cr * 1.15]].map(function (p) { return [rd(p[0]), rd(p[1])]; }), '#e8e8f0', 1.2); });
  poly(ctx, circPoly(cx, cy, cr * 0.55, 10, 0), '#d02030', 1.5); poly(ctx, circPoly(cx, cy, cr * 0.25, 8, 0), '#ffd23a', 1);
  // framed photos / plaques / neon
  [[0.26, 0.28], [0.65, 0.28]].forEach(function (p) { poly(ctx, rectP(w * p[0], h * p[1], 36, 46), '#c8a050', 2.5); poly(ctx, rectP(w * p[0] + 5, h * p[1] + 5, 26, 36), '#a8b8c8', 1.5); poly(ctx, [[w * p[0] + 5, h * p[1] + 41], [w * p[0] + 16, h * p[1] + 24], [w * p[0] + 31, h * p[1] + 41]], '#4a6a50', 0); });
  // neon sign
  var nf = 0.8 + 0.2 * sin(t * 9);
  glow(ctx, w * 0.5, h * 0.55, 70, 'rgba(255,60,90,0.9)', 0.35 * nf);
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  var nn = [[-30, 0], [-20, -10], [-10, 0], [0, -10], [10, 0], [20, -10], [30, 0]].map(function (p) { return [w * 0.5 + p[0], h * 0.62 + p[1]]; });
  pline(ctx, nn, 6, 'rgba(255,40,80,0.35)'); pline(ctx, nn, 3, '#ff4a6a'); pline(ctx, nn, 1, '#ffd0d8');
  ctx.restore();
  // floor: checker linoleum
  var fy = h * 0.78; ctx.fillStyle = OL; ctx.fillRect(0, fy - 2, w, 3);
  for (var r = 0; r < 6; r++) { var y0 = fy + r * (h - fy) / 6, y1 = fy + (r + 1) * (h - fy) / 6; for (var c = -2; c < 40; c++) { var wd = (w / 22) * (1 + r * 0.22); var xx = c * wd - r * 4; ctx.fillStyle = (c + r) % 2 ? '#e8dcc0' : '#6a4828'; ctx.fillRect(xx, y0, wd, y1 - y0 + 1); } }
  // folding chairs
  [0.03, 0.15, 0.85].forEach(function (p) { var chx = w * p, chy = h * 0.66; poly(ctx, rectP(chx, chy, 22, 26), '#5a6a7a', 2); poly(ctx, rectP(chx - 2, chy + 26, 26, 5), '#7a8a9a', 2); seg(ctx, [chx + 2, chy + 31], [chx - 2, chy + 50], 3, OL); seg(ctx, [chx + 22, chy + 31], [chx + 26, chy + 50], 3, OL); });
}
function venue3(ctx, w, h, t) {
  var i, j;
  ctx.fillStyle = '#7a3224'; ctx.fillRect(0, 0, w, h);
  for (j = 0; j * 12 < h * 0.78; j++) for (i = -1; i * 26 < w + 26; i++) {
    var bx = i * 26 + (j % 2) * 13, by = j * 12, hs = hash(i * 7 + j * 13);
    ctx.fillStyle = hs > 0.7 ? '#92402e' : (hs > 0.35 ? '#82382a' : '#6a2c20'); ctx.fillRect(bx + 1, by + 1, 24, 10);
    ctx.fillStyle = 'rgba(255,200,170,0.12)'; ctx.fillRect(bx + 1, by + 1, 24, 2);
    ctx.fillStyle = 'rgba(20,0,10,0.3)'; ctx.fillRect(bx + 1, by + 9, 24, 2);
  }
  // arched windows
  [0.14, 0.5, 0.86].forEach(function (p, k) {
    var wx = w * p - 26, wy = h * 0.1, ww = 52, wh = h * 0.42;
    glow(ctx, wx + 26, wy + wh * 0.5, 90, 'rgba(120,150,255,0.65)', 0.55);
    var arch = [[wx, wy + wh], [wx, wy + 22], [wx + 6, wy + 8], [wx + 26, wy], [wx + ww - 6, wy + 8], [wx + ww, wy + 22], [wx + ww, wy + wh]];
    poly(ctx, [[wx - 6, wy + wh + 6], [wx - 6, wy + 18], [wx + 26, wy - 8], [wx + ww + 6, wy + 18], [wx + ww + 6, wy + wh + 6]], '#b8b0a0', 2.5);
    poly(ctx, arch, '#18285a', 2.5);
    vgrad(ctx, wx, wy + 4, ww, wh - 4, [[0, 'rgba(90,120,210,0.7)'], [1, 'rgba(20,30,80,0.2)']]);
    for (var s = 0; s < 4; s++) { ctx.fillStyle = '#fff'; ctx.fillRect(wx + 8 + hash(k * 9 + s) * 36, wy + 14 + hash(k * 9 + s + 4) * 40, 2, 2); }
    seg(ctx, [wx + 26, wy], [wx + 26, wy + wh], 3, OL); seg(ctx, [wx, wy + wh * 0.45], [wx + ww, wy + wh * 0.45], 3, OL); seg(ctx, [wx, wy + wh * 0.75], [wx + ww, wy + wh * 0.75], 3, OL);
    poly(ctx, rectP(wx - 8, wy + wh, ww + 16, 6), '#a89c88', 2);
  });
  // steel trusses
  seg(ctx, [0, h * 0.03], [w, h * 0.03], 10, OL); seg(ctx, [0, h * 0.03], [w, h * 0.03], 6, '#4a5266'); seg(ctx, [0, h * 0.01], [w, h * 0.01], 2, '#8a96b0', 'butt');
  for (i = 0; i < w; i += 40) { seg(ctx, [i, h * 0.03], [i + 20, h * 0.1], 4, OL); seg(ctx, [i, h * 0.03], [i + 20, h * 0.1], 2, '#6a7488'); seg(ctx, [i + 20, h * 0.1], [i + 40, h * 0.03], 4, OL); seg(ctx, [i + 20, h * 0.1], [i + 40, h * 0.03], 2, '#6a7488'); }
  seg(ctx, [0, h * 0.1], [w, h * 0.1], 6, OL); seg(ctx, [0, h * 0.1], [w, h * 0.1], 3, '#4a5266');
  // hanging lamps with cones
  [0.22, 0.5, 0.78].forEach(function (p, k) {
    var lx = w * p, ly = h * 0.2, fl = 0.9 + 0.1 * sin(t * 25 + k);
    ctx.fillStyle = 'rgba(255,230,140,' + (0.13 * fl) + ')'; path(ctx, [[lx - 10, ly + 8], [lx + 10, ly + 8], [lx + 90, h * 0.78], [lx - 90, h * 0.78]]); ctx.fill();
    seg(ctx, [lx, h * 0.1], [lx, ly], 3, OL);
    poly(ctx, [[lx - 6, ly], [lx + 6, ly], [lx + 16, ly + 12], [lx - 16, ly + 12]], '#2a3040', 2); glow(ctx, lx, ly + 14, 30, 'rgba(255,240,170,1)', 0.8 * fl); ctx.fillStyle = '#fff8d0'; ctx.fillRect(lx - 9, ly + 11, 18, 3);
  });
  // pennants
  for (i = 0; i < 12; i++) { var px = w * 0.05 + i * w * 0.08, py = h * 0.62 + sin(i) * 2; poly(ctx, [[px, py], [px + 24, py + 4], [px, py + 14]], ['#2a8a40', '#f4f4f4', '#d8a020'][i % 3], 1.5); }
  seg(ctx, [0, h * 0.62], [w, h * 0.62], 2, OL);
  // wooden gym floor
  var fy = h * 0.78; ctx.fillStyle = OL; ctx.fillRect(0, fy - 2, w, 3);
  vgrad(ctx, 0, fy, w, h - fy, [[0, '#c08a48'], [1, '#8a5a28']]);
  for (i = 0; i < 8; i++) { seg(ctx, [0, fy + i * (h - fy) / 8], [w, fy + i * (h - fy) / 8], 1, 'rgba(60,30,10,0.45)', 'butt'); }
  ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(w * 0.5, fy + (h - fy) * 0.55, w * 0.18, (h - fy) * 0.35, 0, 0, PI * 2); ctx.stroke();
  // fold-out bleachers on the sides
  [[0, 1], [w, -1]].forEach(function (s) { for (var k = 0; k < 4; k++) { var bx = s[0] + s[1] * (k * 14), by = h * 0.5 + k * h * 0.06; poly(ctx, [[bx, by], [bx + s[1] * 40, by], [bx + s[1] * 40, by + h * 0.06], [bx, by + h * 0.06]], k % 2 ? '#8a6a3a' : '#a8884a', 2); } });
}
function venue4(ctx, w, h, t) {
  var i, j;
  vgrad(ctx, 0, 0, w, h, [[0, '#080c24'], [1, '#18204a']]);
  // bleacher tiers
  var tiers = 7, tr0 = h * 0.14, th = h * 0.085;
  for (j = 0; j < tiers; j++) {
    var ty = tr0 + j * th, inset = (tiers - j) * 3;
    poly(ctx, [[inset, ty], [w - inset, ty], [w - inset, ty + th], [inset, ty + th]], j % 2 ? '#2a3a8a' : '#222f74', 2);
    var secW = w / 6;
    for (i = 0; i < 6; i++) { ctx.fillStyle = (i + j) % 2 ? 'rgba(255,140,30,0.55)' : 'rgba(60,110,255,0.4)'; ctx.fillRect(i * secW + 3, ty + th * 0.55, secW - 6, th * 0.38); }
    for (i = 0; i < w; i += 11) { var hs = hash(i * 1.7 + j * 31); if (hs > 0.25) { var hx = i + hash(i + j) * 4, hyy = ty + th * 0.35; poly(ctx, circPoly(hx, hyy, 4, 6, 0.3), SKINS[(hs * 5) | 0], 1); ctx.fillStyle = tone(SHIRTS[(hs * 9) | 0]).b; ctx.fillRect(hx - 4, hyy + 4, 8, 5); } }
    ctx.fillStyle = 'rgba(8,12,40,' + (0.45 - j * 0.05) + ')'; ctx.fillRect(0, ty, w, th);
  }
  for (i = 1; i < 6; i++) { seg(ctx, [i * w / 6, tr0], [i * w / 6, tr0 + tiers * th], 3, OL); seg(ctx, [i * w / 6, tr0], [i * w / 6, tr0 + tiers * th], 1, '#6a7ab0', 'butt'); }
  // banners
  var bcol = ['#d02030', '#e8b020', '#2a58e0', '#28a860', '#d02030'];
  for (i = 0; i < 5; i++) {
    var bx = w * (0.12 + i * 0.19), by = 0, bw = 36, bh = h * 0.28 + (i % 2) * 10, sw = sin(t * 1.5 + i) * 2;
    poly(ctx, [[bx - bw / 2, by], [bx + bw / 2, by], [bx + bw / 2 + sw, by + bh], [bx + sw, by + bh + 12], [bx - bw / 2 + sw, by + bh]], bcol[i], 2.5);
    ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(bx - bw / 2 + 2, by, 5, bh);
    var em = [star(bx + sw * 0.5, by + bh * 0.45, 11, 5, 5), [[bx - 6, by + bh * 0.3], [bx + 4, by + bh * 0.3], [bx - 1, by + bh * 0.45], [bx + 7, by + bh * 0.45], [bx - 5, by + bh * 0.68], [bx - 1, by + bh * 0.5], [bx - 8, by + bh * 0.5]], circPoly(bx, by + bh * 0.45, 9, 10, 0), star(bx, by + bh * 0.45, 10, 6, 4, 0), star(bx, by + bh * 0.45, 11, 7, 6)][i % 5];
    poly(ctx, em, '#fff6c0', 1.5);
    seg(ctx, [bx - bw / 2, by + 3], [bx + bw / 2, by + 3], 2, '#ffd23a', 'butt');
  }
  // light truss + spots
  seg(ctx, [0, h * 0.02], [w, h * 0.02], 8, OL); seg(ctx, [0, h * 0.02], [w, h * 0.02], 4, '#4a526a');
  for (i = 0; i < 8; i++) { var sx = w * (0.07 + i * 0.12), c = i % 2 ? 'rgba(255,230,160,' : 'rgba(170,200,255,';
    ctx.fillStyle = c + '0.10)'; path(ctx, [[sx - 6, h * 0.04], [sx + 6, h * 0.04], [sx + 40 + sin(t + i) * 14, h * 0.8], [sx - 40 + sin(t + i) * 14, h * 0.8]]); ctx.fill();
    poly(ctx, [[sx - 8, h * 0.02], [sx + 8, h * 0.02], [sx + 10, h * 0.07], [sx - 10, h * 0.07]], '#2a3040', 2); ctx.fillStyle = '#fff8d0'; ctx.fillRect(sx - 7, h * 0.065, 14, 3); }
  // padded barrier
  var fy = h * 0.74; vgrad(ctx, 0, fy, w, h - fy, [[0, '#2a2f4a'], [1, '#141830']]);
  poly(ctx, rectP(-4, fy - 14, w + 8, 18), '#2a58e0', 2.5); ctx.fillStyle = '#f4f4f4'; ctx.fillRect(0, fy - 10, w, 3); ctx.fillStyle = '#d02030'; ctx.fillRect(0, fy - 6, w, 2);
  for (i = 0; i < w; i += 30) seg(ctx, [i, fy - 14], [i, fy + 4], 2, 'rgba(0,0,40,0.55)', 'butt');
}
function venue5(ctx, w, h, t) {
  var i, j;
  vgrad(ctx, 0, 0, w, h, [[0, '#04030a'], [0.6, '#0e0a22'], [1, '#2a0c30']]);
  glow(ctx, w * 0.5, h * 0.78, w * 0.5, 'rgba(255,90,40,0.6)', 0.35);
  // dark tiers with crowd dots, curved
  for (j = 0; j < 4; j++) {
    var ty = h * (0.2 + j * 0.13), amp = 12 - j * 2;
    ctx.fillStyle = ['#14102a', '#18123a', '#1c1646', '#201a52'][j];
    ctx.beginPath(); ctx.moveTo(0, ty + 6); ctx.quadraticCurveTo(w / 2, ty - amp, w, ty + 6); ctx.lineTo(w, ty + h * 0.1); ctx.quadraticCurveTo(w / 2, ty + h * 0.1 - amp, 0, ty + h * 0.1 + 6); ctx.closePath(); ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = OL; ctx.stroke();
    for (i = 0; i < w; i += 9) { var hs = hash(i * 1.1 + j * 17), u = i / w, yy = ty + 4 + (hs * h * 0.05) - amp * 4 * u * (1 - u) + 4; ctx.fillStyle = 'rgba(' + (60 + hs * 120 | 0) + ',' + (50 + hs * 60 | 0) + ',' + (90 + hs * 80 | 0) + ',0.9)'; ctx.fillRect(i, yy, 5, 5); ctx.fillStyle = 'rgba(255,220,190,0.6)'; ctx.fillRect(i + 1, yy - 4, 3, 3); }
  }
  // flash bulbs
  for (i = 0; i < 40; i++) { if (((t * (0.4 + hash(i) * 0.9) + hash(i + 50) * 11) % 1) < 0.06) { var fx = hash(i * 3.3) * w, fy = h * 0.22 + hash(i * 5.5) * h * 0.4; glow(ctx, fx, fy, 22, 'rgba(255,255,255,1)', 0.9); poly(ctx, star(fx, fy, 8, 1.5, 4, 0), '#fff', 0); } }
  // spotlight beams
  var bc = ['255,60,200', '90,200,255', '255,240,140', '140,120,255', '255,90,90'];
  for (i = 0; i < 5; i++) { var bx = w * (0.1 + i * 0.2), sw2 = sin(t * 0.9 + i * 1.3) * w * 0.12;
    var g = ctx.createLinearGradient(0, 0, 0, h * 0.8); g.addColorStop(0, 'rgba(' + bc[i] + ',0.42)'); g.addColorStop(1, 'rgba(' + bc[i] + ',0.02)');
    ctx.fillStyle = g; path(ctx, [[bx - 3, 0], [bx + 3, 0], [bx + sw2 + 46, h * 0.8], [bx + sw2 - 46, h * 0.8]]); ctx.fill();
    glow(ctx, bx + sw2, h * 0.8, 40, 'rgba(' + bc[i] + ',0.7)', 0.5); }
  // jumbotron
  var jx = w * 0.5, jy = h * 0.07, jw = w * 0.22, jh = h * 0.14;
  seg(ctx, [jx - jw / 2 + 6, 0], [jx - jw / 2 + 6, jy], 3, OL); seg(ctx, [jx + jw / 2 - 6, 0], [jx + jw / 2 - 6, jy], 3, OL);
  poly(ctx, [[jx - jw / 2, jy], [jx + jw / 2, jy], [jx + jw / 2 - 10, jy + jh], [jx - jw / 2 + 10, jy + jh]], '#1c2030', 3);
  [[0, 0.5], [0.5, 1]].forEach(function (rg, k) {
    var sx0 = jx - jw / 2 + 8 + rg[0] * (jw - 16), sx1 = jx - jw / 2 + 8 + rg[1] * (jw - 16) - 3;
    poly(ctx, rectP(sx0, jy + 6, sx1 - sx0, jh - 14), '#06202a', 1.5);
    for (var b = 0; b < 6; b++) { var bh = (0.3 + 0.7 * Math.abs(sin(t * 3 + b * 1.1 + k))) * (jh - 22); ctx.fillStyle = ['#ff3a8a', '#ffd23a', '#3ae8ff'][b % 3]; ctx.fillRect(sx0 + 4 + b * (sx1 - sx0 - 8) / 6, jy + jh - 10 - bh, (sx1 - sx0 - 8) / 6 - 2, bh); }
    ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(sx0, jy + 6, sx1 - sx0, 4);
  });
  glow(ctx, jx, jy + jh, jw * 0.6, 'rgba(120,200,255,0.5)', 0.4);
  // entrance stage truss at the back
  var sy = h * 0.66;
  poly(ctx, [[w * 0.3, sy], [w * 0.7, sy], [w * 0.72, sy + h * 0.1], [w * 0.28, sy + h * 0.1]], '#12102a', 2.5);
  for (i = 0; i < 14; i++) { ctx.fillStyle = ['#ff3a8a', '#3ae8ff', '#ffd23a'][i % 3]; ctx.fillRect(w * 0.3 + i * (w * 0.4 / 14) + 2, sy + 4, 6, 3); }
  seg(ctx, [w * 0.28, sy], [w * 0.28, sy - h * 0.15], 5, OL); seg(ctx, [w * 0.72, sy], [w * 0.72, sy - h * 0.15], 5, OL);
  seg(ctx, [w * 0.28, sy], [w * 0.28, sy - h * 0.15], 2, '#6a7488'); seg(ctx, [w * 0.72, sy], [w * 0.72, sy - h * 0.15], 2, '#6a7488');
  // floor barrier
  var fy = h * 0.84; vgrad(ctx, 0, fy, w, h - fy, [[0, '#1a1030'], [1, '#080414']]);
  poly(ctx, rectP(-4, fy - 6, w + 8, 10), '#2a2060', 2); ctx.fillStyle = '#ff3a8a'; ctx.fillRect(0, fy - 3, w, 2);
}
function venue(ctx, tier, w, h, t) {
  t = t || 0; tier = Math.max(0, Math.min(5, tier | 0));
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.clip();
  [venue0, venue1, venue2, venue3, venue4, venue5][tier](ctx, w, h, t);
  // vignette
  var g = ctx.createRadialGradient(w / 2, h * 0.5, h * 0.3, w / 2, h * 0.5, Math.max(w, h) * 0.75); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,12,0.45)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

/* ================================================================ OFFICE */
function phone(ctx, x, y, s, col) {
  col = col || '#c82828'; var T = tone(col), hw = s * 0.5;
  poly(ctx, [[x - hw, y], [x - hw * 0.8, y - s * 0.3], [x + hw * 0.8, y - s * 0.3], [x + hw, y]], col, 2);
  poly(ctx, [[x + hw * 0.5, y - s * 0.3], [x + hw * 0.8, y - s * 0.3], [x + hw, y], [x + hw * 0.6, y]], T.lo, 0);
  ctx.fillStyle = '#f4f0e0'; ctx.beginPath(); ctx.ellipse(x, y - s * 0.16, hw * 0.46, s * 0.1, 0, 0, PI * 2); ctx.lineWidth = 2; ctx.strokeStyle = OL; ctx.stroke(); ctx.fill();
  for (var i = 0; i < 9; i++) { var an = PI * 0.2 + i * PI * 1.6 / 9; ctx.fillStyle = OL; ctx.fillRect(x + cos(an) * hw * 0.32 - 1, y - s * 0.16 + sin(an) * s * 0.065 - 1, 2, 2); }
  poly(ctx, [[x - hw * 0.95, y - s * 0.34], [x - hw * 0.6, y - s * 0.46], [x + hw * 0.6, y - s * 0.46], [x + hw * 0.95, y - s * 0.34], [x + hw * 0.8, y - s * 0.28], [x + hw * 0.5, y - s * 0.36], [x - hw * 0.5, y - s * 0.36], [x - hw * 0.8, y - s * 0.28]], col, 2);
  ctx.fillStyle = T.hi; ctx.fillRect(x - hw * 0.5, y - s * 0.45, hw, 2);
  seg(ctx, [x + hw, y - s * 0.05], [x + hw * 1.4, y + s * 0.08], 2, OL);
}
function ashtray(ctx, x, y, s, t) {
  ctx.fillStyle = '#6a8ab0'; ctx.beginPath(); ctx.ellipse(x, y, s * 0.5, s * 0.17, 0, 0, PI * 2); ctx.lineWidth = 2; ctx.strokeStyle = OL; ctx.stroke(); ctx.fill();
  ctx.fillStyle = '#243a58'; ctx.beginPath(); ctx.ellipse(x, y - 1, s * 0.34, s * 0.1, 0, 0, PI * 2); ctx.fill();
  ctx.fillStyle = '#9ab6da'; ctx.fillRect(x - s * 0.4, y - 2, 4, 2);
  poly(ctx, [[x - s * 0.1, y - 4], [x + s * 0.5, y - 10], [x + s * 0.52, y - 6], [x - s * 0.08, y]], '#6a3a18', 1.5);
  poly(ctx, [[x - s * 0.12, y - 4], [x - s * 0.04, y - 3], [x - s * 0.04, y + 0], [x - s * 0.12, y - 1]], '#ff7a20', 1);
  for (var k = 0; k < 3; k++) {
    var ph = ((t || 0) * 0.5 + k * 0.33) % 1, sy = y - 8 - ph * s * 1.6, sx = x - s * 0.1 + sin(ph * 7 + k) * 6 + ph * 6;
    ctx.fillStyle = 'rgba(235,235,245,' + (0.5 * (1 - ph)) + ')'; ctx.beginPath(); ctx.ellipse(sx, sy, 3 + ph * 7, 2 + ph * 4, 0, 0, PI * 2); ctx.fill();
  }
}
function calendar(ctx, x, y, w, h) {
  poly(ctx, rectP(x, y, w, h), '#f6f2e4', 2.5);
  ctx.fillStyle = '#d02030'; ctx.fillRect(x, y, w, h * 0.12);
  poly(ctx, rectP(x + 3, y + h * 0.15, w - 6, h * 0.34), '#4a78c8', 1.5);
  poly(ctx, [[x + 3, y + h * 0.49], [x + w * 0.35, y + h * 0.28], [x + w * 0.6, y + h * 0.4], [x + w * 0.75, y + h * 0.32], [x + w - 3, y + h * 0.49]], '#3a7a48', 0);
  ctx.fillStyle = '#ffd23a'; ctx.beginPath(); ctx.arc(x + w * 0.78, y + h * 0.22, w * 0.07, 0, PI * 2); ctx.fill();
  var cw = (w - 8) / 7, ch = h * 0.34 / 5;
  for (var r = 0; r < 5; r++) for (var c = 0; c < 7; c++) { ctx.fillStyle = '#d6d0bc'; ctx.fillRect(x + 4 + c * cw, y + h * 0.54 + r * ch, cw - 1.5, ch - 1.5); }
  ctx.strokeStyle = '#d02030'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x + 4 + 3.5 * cw, y + h * 0.54 + 2.5 * ch, cw * 0.6, 0, PI * 2); ctx.stroke(); ctx.beginPath(); ctx.arc(x + 4 + 5.5 * cw, y + h * 0.54 + 1.5 * ch, cw * 0.6, 0, PI * 2); ctx.stroke();
  ctx.fillStyle = OL; ctx.fillRect(x + w / 2 - 6, y - 3, 12, 4);
}
function tvSet(ctx, x, y, w, h, t, ears) {
  var fl = 0.85 + 0.15 * sin(t * 13);
  glow(ctx, x + w * 0.5, y + h * 0.45, w * 1.1, 'rgba(110,170,255,0.9)', 0.4 * fl);
  if (ears) { seg(ctx, [x + w * 0.5, y], [x + w * 0.2, y - h * 0.4], 4, OL); seg(ctx, [x + w * 0.5, y], [x + w * 0.2, y - h * 0.4], 2, '#c0c4d0'); seg(ctx, [x + w * 0.5, y], [x + w * 0.8, y - h * 0.34], 4, OL); seg(ctx, [x + w * 0.5, y], [x + w * 0.8, y - h * 0.34], 2, '#c0c4d0'); }
  poly(ctx, chamf(x, y, w, h, 5), '#6a4222', 3);
  ctx.fillStyle = '#8a5a30'; ctx.fillRect(x + 3, y + 3, w - 6, 3);
  var sx = x + w * 0.08, sy = y + h * 0.1, sw = w * 0.66, sh = h * 0.8;
  poly(ctx, chamf(sx, sy, sw, sh, 6), '#0a1220', 2.5);
  ctx.save(); path(ctx, chamf(sx, sy, sw, sh, 6)); ctx.clip();
  vgrad(ctx, sx, sy, sw, sh, [[0, '#2a5a9a'], [1, '#1a3a6a']]);
  // tiny ring on the screen
  var rx = sx + sw * 0.5, ry = sy + sh * 0.62;
  poly(ctx, [[rx - sw * 0.28, ry - sh * 0.08], [rx + sw * 0.28, ry - sh * 0.08], [rx + sw * 0.4, ry + sh * 0.2], [rx - sw * 0.4, ry + sh * 0.2]], '#3a6ae0', 1);
  seg(ctx, [rx - sw * 0.3, ry - sh * 0.3], [rx + sw * 0.3, ry - sh * 0.3], 1.5, '#fff', 'butt'); seg(ctx, [rx - sw * 0.34, ry - sh * 0.18], [rx + sw * 0.34, ry - sh * 0.18], 1.5, '#e03040', 'butt');
  var m1 = sin(t * 2) * sw * 0.08, m2 = cos(t * 2) * sw * 0.08;
  poly(ctx, [[rx - 8 + m1, ry - sh * 0.2], [rx - 3 + m1, ry - sh * 0.2], [rx - 3 + m1, ry + sh * 0.1], [rx - 8 + m1, ry + sh * 0.1]], '#ffd23a', 0.8);
  poly(ctx, [[rx + 3 + m2, ry - sh * 0.2], [rx + 8 + m2, ry - sh * 0.2], [rx + 8 + m2, ry + sh * 0.1], [rx + 3 + m2, ry + sh * 0.1]], '#e03040', 0.8);
  for (var i = 0; i < sh; i += 3) { ctx.fillStyle = 'rgba(0,0,20,0.22)'; ctx.fillRect(sx, sy + i, sw, 1); }
  var rb = ((t * 0.3) % 1) * sh * 1.4 - sh * 0.2; ctx.fillStyle = 'rgba(255,255,255,0.09)'; ctx.fillRect(sx, sy + rb, sw, sh * 0.12);
  glow(ctx, sx + sw * 0.3, sy + sh * 0.2, sw * 0.6, 'rgba(255,255,255,0.5)', 0.22);
  ctx.restore();
  ctx.fillStyle = '#2a1608'; ctx.fillRect(x + w * 0.8, y + h * 0.15, w * 0.12, h * 0.5);
  ctx.fillStyle = '#c0c4d0'; ctx.beginPath(); ctx.arc(x + w * 0.86, y + h * 0.27, w * 0.04, 0, PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(x + w * 0.86, y + h * 0.47, w * 0.04, 0, PI * 2); ctx.fill();
}
function deskDraw(ctx, x, y, w, h, topC, frontC) {
  var TT = tone(topC), FT = tone(frontC);
  poly(ctx, [[x + 12, y], [x + w, y], [x + w - 6, y + 10], [x, y + 10]], topC, 2.5);
  ctx.fillStyle = TT.hi; ctx.fillRect(x + 14, y + 2, w - 24, 2);
  poly(ctx, rectP(x, y + 10, w - 6, h - 10), frontC, 2.5);
  ctx.fillStyle = FT.lo; ctx.fillRect(x + w - 14, y + 12, 8, h - 14);
  var dw = (w - 16) / 3;
  for (var i = 0; i < 3; i++) { poly(ctx, rectP(x + 5 + i * dw, y + 16, dw - 6, h * 0.3), FT.hi, 1.5); poly(ctx, rectP(x + 5 + i * dw + (dw - 6) / 2 - 6, y + 16 + h * 0.15, 12, 3), '#e8d070', 1); poly(ctx, rectP(x + 5 + i * dw, y + 16 + h * 0.34, dw - 6, h * 0.3), FT.b, 1.5); poly(ctx, rectP(x + 5 + i * dw + (dw - 6) / 2 - 6, y + 16 + h * 0.5, 12, 3), '#e8d070', 1); }
}
function office(ctx, w, h, tier, t) {
  t = t || 0; tier = Math.max(0, Math.min(3, tier | 0));
  var i, j;
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.clip();
  var wallC = ['#a88850', '#7a4a28', '#5a2e1a', '#2a2e40'][tier], floorC = ['#b8a060', '#5a4838', '#4a1a1a', '#1c1c28'][tier];
  ctx.fillStyle = wallC; ctx.fillRect(0, 0, w, h);
  var deskX = w * 0.34, deskY = h * 0.66, deskW = w * 0.62, deskH = h * 0.28;
  // ---- wall treatment
  if (tier === 0) {                                  // trailer: fake-wood paneling with grooves
    for (i = 0; i < w; i += 20) { ctx.fillStyle = (i / 20) % 3 === 0 ? '#b8965a' : '#a88850'; ctx.fillRect(i, 0, 19, h * 0.7); ctx.fillStyle = '#6a5028'; ctx.fillRect(i + 19, 0, 1, h * 0.7); }
    ctx.fillStyle = '#e8e0c8'; ctx.fillRect(0, 0, w, h * 0.05); ctx.fillStyle = OL; ctx.fillRect(0, h * 0.05, w, 2);
    // window with checked curtains
    var wx = w * 0.42, wy = h * 0.14, ww = w * 0.26, wh = h * 0.3;
    poly(ctx, rectP(wx, wy, ww, wh), '#0e1230', 3); stars(ctx, ww, wh, 10, 5, 1, t);
    ctx.save(); ctx.translate(wx, wy); ctx.restore();
    glow(ctx, wx + ww / 2, wy + wh / 2, ww * 0.8, 'rgba(120,140,255,0.4)', 0.4);
    seg(ctx, [wx + ww / 2, wy], [wx + ww / 2, wy + wh], 3, OL);
    [[wx - 2, ww * 0.3], [wx + ww * 0.7 + 2, ww * 0.3]].forEach(function (c) { poly(ctx, rectP(c[0], wy - 4, c[1], wh + 10), '#f0d040', 2); for (var a = 0; a < 6; a++) for (var b = 0; b < 4; b++) if ((a + b) % 2) { ctx.fillStyle = '#fff6c0'; ctx.fillRect(c[0] + b * c[1] / 4, wy - 4 + a * (wh + 10) / 6, c[1] / 4, (wh + 10) / 6); } });
    seg(ctx, [wx - 8, wy - 6], [wx + ww + 8, wy - 6], 4, OL);
    // ceiling light
    glow(ctx, w * 0.5, h * 0.06, 120, 'rgba(255,255,200,0.6)', 0.4); poly(ctx, rectP(w * 0.4, h * 0.05, w * 0.2, 5), '#fffff0', 2);
    // fridge
    var fx = w * 0.9; poly(ctx, rectP(fx, h * 0.16, w * 0.12, h * 0.6), '#7ab070', 3); ctx.fillStyle = tone('#7ab070').hi; ctx.fillRect(fx + 3, h * 0.16 + 3, 3, h * 0.55); seg(ctx, [fx, h * 0.38], [fx + w * 0.12, h * 0.38], 2, OL); seg(ctx, [fx + 8, h * 0.2], [fx + 8, h * 0.34], 4, '#ddd'); seg(ctx, [fx + 8, h * 0.42], [fx + 8, h * 0.54], 4, '#ddd');
    ctx.fillStyle = '#d03030'; ctx.fillRect(fx + 16, h * 0.22, 8, 6); ctx.fillStyle = '#ffd23a'; ctx.fillRect(fx + 26, h * 0.26, 6, 6);
  } else if (tier === 1) {                           // small office: wood panel + blinds
    for (i = 0; i < w; i += 18) { ctx.fillStyle = (i / 18) % 2 ? '#84522c' : '#74461f'; ctx.fillRect(i, 0, 17, h * 0.7); ctx.fillStyle = '#2e180a'; ctx.fillRect(i + 17, 0, 1, h * 0.7); }
    var bx = w * 0.4, by = h * 0.1, bw = w * 0.3, bh = h * 0.34;
    poly(ctx, rectP(bx, by, bw, bh), '#101838', 3);
    vgrad(ctx, bx, by, bw, bh, [[0, '#1a2a6a'], [1, '#4a4a8a']]);
    for (i = 0; i < 6; i++) { var bb = hash(i * 3 + 1) * bw * 0.8 + bx + 4; ctx.fillStyle = 'rgba(255,220,120,0.9)'; ctx.fillRect(bb, by + bh * 0.5 + hash(i) * bh * 0.4, 3, 4); }
    for (i = 0; i < bh; i += 7) { poly(ctx, rectP(bx, by + i, bw, 5), '#d8d0b8', 1); }
    seg(ctx, [bx + bw - 6, by], [bx + bw - 6, by + bh * 0.7], 1, '#8a8470', 'butt');
    glow(ctx, w * 0.55, h * 0.4, 140, 'rgba(255,230,160,0.35)', 0.3);
    // filing cabinet
    var fx2 = w * 0.84; poly(ctx, rectP(fx2, h * 0.42, w * 0.1, h * 0.48), '#6a7684', 3); for (i = 0; i < 3; i++) { poly(ctx, rectP(fx2 + 4, h * 0.45 + i * h * 0.15, w * 0.1 - 8, h * 0.12), '#8492a2', 1.5); poly(ctx, rectP(fx2 + w * 0.05 - 7, h * 0.5 + i * h * 0.15, 14, 4), '#d8dce4', 1); }
    // coat rack with fedora
    seg(ctx, [w * 0.97, h * 0.2], [w * 0.97, h * 0.9], 5, OL); seg(ctx, [w * 0.97, h * 0.2], [w * 0.97, h * 0.9], 3, '#4a2a10');
    poly(ctx, [[w * 0.93, h * 0.22], [w * 0.95, h * 0.17], [w * 0.99, h * 0.17], [w * 1.0, h * 0.22]], '#2a2a30', 2); poly(ctx, rectP(w * 0.915, h * 0.22, w * 0.09, 5), '#2a2a30', 2);
  } else if (tier === 2) {                           // nicer: dark mahogany + shelves + frames
    for (i = 0; i < w; i += 34) { poly(ctx, rectP(i + 3, h * 0.08, 28, h * 0.6), '#6a3220', 1.5); poly(ctx, rectP(i + 8, h * 0.13, 18, h * 0.5), '#5a2818', 1); }
    ctx.fillStyle = '#8a4a2a'; ctx.fillRect(0, h * 0.68, w, 7); ctx.fillStyle = OL; ctx.fillRect(0, h * 0.68 + 7, w, 2);
    // bookshelf
    var sx2 = w * 0.04, sy2 = h * 0.1, sw2 = w * 0.22, sh2 = h * 0.56;
    poly(ctx, rectP(sx2, sy2, sw2, sh2), '#3a1a0e', 3);
    for (i = 0; i < 4; i++) { var ry = sy2 + 4 + i * (sh2 - 8) / 4; for (j = 0; j < 9; j++) { var bkh = 14 + hash(i * 9 + j) * 12, bkc = ['#a02030', '#2a58a8', '#e8c040', '#2a8a50', '#e8e0d0', '#7a3aa8'][(i * 3 + j) % 6]; poly(ctx, rectP(sx2 + 4 + j * (sw2 - 8) / 9, ry + (sh2 - 8) / 4 - bkh - 4, (sw2 - 8) / 9 - 1, bkh), bkc, 1); } seg(ctx, [sx2 + 2, ry + (sh2 - 8) / 4 - 3], [sx2 + sw2 - 2, ry + (sh2 - 8) / 4 - 3], 3, '#5a2e18'); }
    // framed posters
    [[0.3, 0.14], [0.56, 0.12]].forEach(function (p, k) { var fx3 = w * p[0], fy3 = h * p[1]; poly(ctx, rectP(fx3, fy3, w * 0.12, h * 0.3), '#d8b050', 3); poly(ctx, rectP(fx3 + 5, fy3 + 5, w * 0.12 - 10, h * 0.3 - 10), k ? '#2a4a8a' : '#a82830', 1.5); poly(ctx, star(fx3 + w * 0.06, fy3 + h * 0.15, 14, 6, 5), '#ffd23a', 1.5); });
    glow(ctx, w * 0.5, h * 0.3, 160, 'rgba(255,200,120,0.25)', 0.35);
    // rug
    ctx.fillStyle = '#7a1a22'; ctx.beginPath(); ctx.ellipse(w * 0.62, h * 0.97, w * 0.34, h * 0.06, 0, 0, PI * 2); ctx.fill(); ctx.strokeStyle = '#e8c040'; ctx.lineWidth = 2; ctx.stroke();
  } else {                                           // corner office, skyline
    var skyG = ctx.createLinearGradient(0, 0, 0, h * 0.7); skyG.addColorStop(0, '#0a0e30'); skyG.addColorStop(0.7, '#5a3a78'); skyG.addColorStop(1, '#e88a60');
    ctx.fillStyle = skyG; ctx.fillRect(0, 0, w, h * 0.7);
    stars(ctx, w, h, 40, 9, 0.35, t);
    for (j = 0; j < 2; j++) for (i = 0; i < 26; i++) {
      var bw3 = w / 24 + hash(i + j * 40) * 18, bx3 = i * w / 25 - 8 + j * 12, bh3 = h * (0.18 + hash(i * 1.7 + j * 9) * 0.32) * (j ? 0.75 : 1);
      poly(ctx, rectP(bx3, h * 0.7 - bh3, bw3, bh3), j ? '#1a1838' : '#2a2650', 2);
      for (var wy2 = h * 0.7 - bh3 + 6; wy2 < h * 0.68; wy2 += 8) for (var wx2 = bx3 + 3; wx2 < bx3 + bw3 - 4; wx2 += 6) if (hash(wx2 * 3.1 + wy2 * 1.3 + j) > 0.55) { ctx.fillStyle = hash(wx2 + wy2) > 0.5 ? '#ffe070' : '#ffb850'; ctx.fillRect(rd(wx2), rd(wy2), 3, 4); }
    }
    ctx.fillStyle = OL; ctx.fillRect(0, h * 0.7, w, 4);
    // window frame
    for (i = 0; i <= 4; i++) { var mx = i * w / 4; poly(ctx, rectP(mx - 4, 0, 8, h * 0.7), '#14141c', 1.5); ctx.fillStyle = '#4a4a5a'; ctx.fillRect(mx - 1, 0, 2, h * 0.7); }
    ctx.fillStyle = 'rgba(255,255,255,0.06)'; path(ctx, [[w * 0.1, 0], [w * 0.3, 0], [w * 0.15, h * 0.7], [0, h * 0.7]]); ctx.fill();
    ctx.fillStyle = '#2a2e40'; ctx.fillRect(0, h * 0.7 + 4, w, h * 0.3);
    // trophy shelf of belts + plant
    poly(ctx, rectP(w * 0.79, h * 0.18 + w * 0.16 * 0.38, w * 0.18, h * 0.025), '#5a3a1a', 2);
    belt(ctx, w * 0.8, h * 0.18, w * 0.16, '#3a1a10');
    poly(ctx, [[w * 0.9, h * 0.9], [w * 0.97, h * 0.9], [w * 0.96, h * 0.76], [w * 0.91, h * 0.76]], '#8a5a30', 2);
    [[-0.04, -0.14], [0.02, -0.2], [0.08, -0.12], [0.0, -0.08], [0.06, -0.06]].forEach(function (p) { poly(ctx, [[w * 0.935, h * 0.77], [w * (0.935 + p[0]) - 4, h * (0.77 + p[1])], [w * (0.935 + p[0]) + 6, h * (0.77 + p[1]) + 4]], '#2a8a44', 1.5); });
  }
  // ---- floor
  ctx.fillStyle = OL; ctx.fillRect(0, h * 0.78 - 2, w, 3);
  vgrad(ctx, 0, h * 0.78, w, h * 0.22, [[0, floorC], [1, shade(floorC, -0.35)]]);
  if (tier === 0) { for (i = 0; i < w; i += 28) for (j = 0; j < 5; j++) { ctx.fillStyle = (i / 28 + j) % 2 ? 'rgba(120,80,20,0.25)' : 'rgba(255,255,220,0.12)'; ctx.fillRect(i, h * 0.78 + j * h * 0.044, 28, h * 0.044); } }
  if (tier === 1) { for (i = 0; i < w; i += 40) seg(ctx, [i, h * 0.78], [i - 10, h], 1, 'rgba(0,0,0,0.3)', 'butt'); }

  // ---- TV (left)
  var tvx = w * 0.06, tvy = h * 0.46, tvw = w * 0.22, tvh = h * 0.24;
  // stand / cart
  poly(ctx, rectP(tvx + 4, tvy + tvh, tvw - 8, h * 0.05), '#3a3a44', 2); seg(ctx, [tvx + 10, tvy + tvh + h * 0.05], [tvx + 6, h * 0.9], 4, OL); seg(ctx, [tvx + tvw - 10, tvy + tvh + h * 0.05], [tvx + tvw - 6, h * 0.9], 4, OL);
  seg(ctx, [tvx + 10, tvy + tvh + h * 0.05], [tvx + 6, h * 0.9], 2, '#8a8a98'); seg(ctx, [tvx + tvw - 10, tvy + tvh + h * 0.05], [tvx + tvw - 6, h * 0.9], 2, '#8a8a98');
  tvSet(ctx, tvx, tvy, tvw, tvh, t, tier < 2);
  // ---- calendar
  calendar(ctx, w * (tier === 0 ? 0.3 : 0.31), h * (tier === 2 ? 0.18 : 0.1), w * 0.08, h * 0.22);
  // ---- chair (behind desk)
  var chc = ['#c8c0a8', '#2a4a2a', '#5a1a1a', '#14141c'][tier];
  poly(ctx, chamf(deskX + deskW * 0.4, deskY - h * 0.2, deskW * 0.2, h * 0.22, 10), chc, 3);
  ctx.fillStyle = tone(chc).hi; ctx.fillRect(deskX + deskW * 0.42, deskY - h * 0.17, 5, h * 0.14);
  if (tier >= 2) { for (i = 0; i < 4; i++) for (j = 0; j < 3; j++) { ctx.fillStyle = OL; ctx.fillRect(deskX + deskW * 0.43 + i * deskW * 0.04, deskY - h * 0.16 + j * h * 0.05, 3, 3); } }
  // ---- desk
  if (tier === 0) { // kitchen table: round formica, chrome legs
    poly(ctx, [[deskX, deskY + 6], [deskX + 14, deskY], [deskX + deskW - 14, deskY], [deskX + deskW, deskY + 6], [deskX + deskW - 10, deskY + 18], [deskX + 10, deskY + 18]], '#e8d070', 3);
    ctx.fillStyle = '#fff6b0'; ctx.fillRect(deskX + 18, deskY + 2, deskW * 0.5, 2);
    ctx.fillStyle = '#b8a040'; ctx.fillRect(deskX + 14, deskY + 18, deskW - 28, 3);
    [0.08, 0.5, 0.92].forEach(function (p) { seg(ctx, [deskX + deskW * p, deskY + 20], [deskX + deskW * p + (p - 0.5) * 10, h * 0.96], 6, OL); seg(ctx, [deskX + deskW * p, deskY + 20], [deskX + deskW * p + (p - 0.5) * 10, h * 0.96], 3, '#c8ccd8'); });
  } else {
    deskDraw(ctx, deskX, deskY, deskW, deskH, ['', '#8a8e98', '#7a3a1c', '#4a2a18'][tier], ['', '#6a7684', '#5a2812', '#3a1e10'][tier]);
  }
  // ---- desk items
  var topY = deskY + (tier === 0 ? 1 : 0);
  phone(ctx, deskX + deskW * 0.2, topY, h * 0.18, ['#e0d8b8', '#14141c', '#c82828', '#e8e8f0'][tier]);
  ashtray(ctx, deskX + deskW * 0.5, topY + 2, h * 0.14, t);
  if (tier >= 1) { poly(ctx, [[deskX + deskW * 0.62, topY - 1], [deskX + deskW * 0.86, topY - 1], [deskX + deskW * 0.88, topY + 6], [deskX + deskW * 0.6, topY + 6]], '#2a3a2a', 1.5); }
  if (tier === 2 || tier === 3) {     // banker's lamp
    var lx2 = deskX + deskW * 0.8;
    seg(ctx, [lx2, topY], [lx2, topY - h * 0.1], 4, OL); seg(ctx, [lx2, topY], [lx2, topY - h * 0.1], 2, '#c8a020');
    glow(ctx, lx2 - 4, topY - h * 0.1, 70, 'rgba(255,230,140,0.8)', 0.5);
    poly(ctx, [[lx2 - 16, topY - h * 0.08], [lx2 + 8, topY - h * 0.08], [lx2 + 4, topY - h * 0.13], [lx2 - 12, topY - h * 0.13]], '#1a8a4a', 2);
    poly(ctx, rectP(lx2 - 8, topY - 2, 16, 4), '#c8a020', 1.5);
  }
  if (tier === 0) { poly(ctx, [[deskX + deskW * 0.7, topY - 1], [deskX + deskW * 0.8, topY - 1], [deskX + deskW * 0.8, topY - 14], [deskX + deskW * 0.7, topY - 14]], '#d8d8e0', 2); seg(ctx, [deskX + deskW * 0.8, topY - 10], [deskX + deskW * 0.85, topY - 8], 3, '#d8d8e0'); }
  // warm light + vignette
  var g = ctx.createRadialGradient(w * 0.5, h * 0.5, h * 0.35, w * 0.5, h * 0.5, Math.max(w, h) * 0.75); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(10,0,20,0.5)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

/* ================================================================ BELT / IMPACT */
function belt(ctx, x, y, w, color) {
  color = color || '#1a1210';
  var h = w * 0.42, T = tone(color), cx = x + w / 2, cy = y + h * 0.5, sh = h * 0.5;
  // strap
  poly(ctx, [[x, cy - sh * 0.5], [x + w * 0.5, cy - sh * 0.62], [x + w, cy - sh * 0.5], [x + w, cy + sh * 0.5], [x + w * 0.5, cy + sh * 0.62], [x, cy + sh * 0.5]].map(function (p) { return [rd(p[0]), rd(p[1])]; }), color, Math.max(2, w * 0.012));
  ctx.fillStyle = T.hi; ctx.fillRect(rd(x + 2), rd(cy - sh * 0.45), rd(w - 4), 2);
  ctx.fillStyle = T.lo; ctx.fillRect(rd(x + 2), rd(cy + sh * 0.35), rd(w - 4), 2);
  for (var i = 0; i < 18; i++) { var sx = x + 6 + i * (w - 12) / 17; if (Math.abs(sx - cx) > w * 0.28) { ctx.fillStyle = '#d8c8a0'; ctx.fillRect(rd(sx), rd(cy - 1), 3, 2); } }
  // side plates
  [-1, 1].forEach(function (sd) {
    var px = cx + sd * w * 0.3, pw = w * 0.13, ph = h * 0.5;
    poly(ctx, chamf(rd(px - pw / 2), rd(cy - ph / 2), rd(pw), rd(ph), 4), '#ffcf2a', 2);
    ctx.fillStyle = '#fff2a0'; ctx.fillRect(rd(px - pw / 2 + 3), rd(cy - ph / 2 + 3), rd(pw - 6), 2);
    poly(ctx, star(px, cy, ph * 0.28, ph * 0.12, 5), '#c88a10', 1);
    ctx.fillStyle = '#c88a10'; ctx.fillRect(rd(px - pw / 2 + 3), rd(cy + ph / 2 - 5), rd(pw - 6), 2);
  });
  // centre plate
  var cw = w * 0.34, ch = h * 0.95;
  var oct = [[-0.5, -0.28], [-0.3, -0.5], [0.3, -0.5], [0.5, -0.28], [0.5, 0.28], [0.3, 0.5], [-0.3, 0.5], [-0.5, 0.28]].map(function (p) { return [rd(cx + p[0] * cw), rd(cy + p[1] * ch)]; });
  poly(ctx, oct, '#ffcf2a', Math.max(2, w * 0.014));
  poly(ctx, oct.map(function (p) { return [rd(cx + (p[0] - cx) * 0.8), rd(cy + (p[1] - cy) * 0.8)]; }), '#e8a812', 1.5);
  poly(ctx, oct.map(function (p) { return [rd(cx + (p[0] - cx) * 0.62), rd(cy + (p[1] - cy) * 0.62)]; }), '#ffdf55', 0);
  ctx.fillStyle = '#fff6b0'; ctx.fillRect(rd(cx - cw * 0.36), rd(cy - ch * 0.4), rd(cw * 0.5), 3);
  var ring = circPoly(cx, cy, ch * 0.28, 14, 0);
  poly(ctx, ring, '#2a58e0', 1.5); poly(ctx, star(cx, cy, ch * 0.22, ch * 0.09, 5), '#ffe88a', 1.2);
  [[-0.38, 0], [0.38, 0]].forEach(function (p) { poly(ctx, circPoly(cx + p[0] * cw, cy, ch * 0.07, 6, 0), '#e03040', 1); });
  [[-0.3, -0.4], [0.3, -0.4], [-0.3, 0.4], [0.3, 0.4]].forEach(function (p) { ctx.fillStyle = OL; ctx.fillRect(rd(cx + p[0] * cw - 2), rd(cy + p[1] * ch - 2), 4, 4); ctx.fillStyle = '#fff'; ctx.fillRect(rd(cx + p[0] * cw - 1), rd(cy + p[1] * ch - 1), 2, 2); });
}

function impact(ctx, x, y, size, t) {
  t = t || 0;
  var R = size / 2, n = 13, i, rot = sin(t * 11) * 0.06, pul = 1 + sin(t * 22) * 0.04;
  function burst(r, seed, inner) {
    var pts = [];
    for (i = 0; i < n * 2; i++) {
      var a = rot + i * PI / n, k = i % 2 ? (inner || 0.5) + hash(seed + i) * 0.1 : 0.9 + hash(seed + i) * 0.25;
      pts.push([rd(x + cos(a) * r * k * pul), rd(y + sin(a) * r * k * pul)]);
    }
    return pts;
  }
  poly(ctx, burst(R, 1), '#ffe020', Math.max(2, size / 26));
  poly(ctx, burst(R * 0.74, 9, 0.55), '#ff7a1a', 0);
  poly(ctx, burst(R * 0.5, 4, 0.5), '#ff2a2a', Math.max(1, size / 50));
  poly(ctx, burst(R * 0.26, 7, 0.55), '#fff8d0', 0);
}

/* ================================================================ ICONS */
function icon(ctx, name, x, y, size) {
  ctx.save();
  ctx.translate(rd(x), rd(y)); var k = size / 16; ctx.scale(k, k);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  var o = 1.1;
  switch (name) {
    case 'cash':
      poly(ctx, chamf(2.5, 2.5, 13, 9, 1), '#2a8a3c', o);
      poly(ctx, chamf(0.5, 5, 14, 9, 1), '#3ec056', o);
      ctx.strokeStyle = '#a8f0a0'; ctx.lineWidth = 0.8; ctx.strokeRect(1.8, 6.3, 11.4, 6.4);
      ell(ctx, 7.5, 9.5, 2.7, 2.7, '#a8f0a0', 0.8);
      pline(ctx, [[8.6, 8.4], [6.6, 8.4], [6.6, 9.6], [8.4, 9.6], [8.4, 10.8], [6.4, 10.8]], 0.9, '#1a6a2a');
      seg(ctx, [7.5, 7.6], [7.5, 11.6], 0.8, '#1a6a2a', 'butt');
      break;
    case 'belt':
      poly(ctx, [[0.5, 5.5], [15.5, 5.5], [15.5, 11], [0.5, 11]], '#3a2218', o);
      poly(ctx, [[4, 3.5], [12, 3.5], [14, 8], [12, 12.5], [4, 12.5], [2, 8]], '#ffcf2a', o);
      poly(ctx, star(8, 8, 3.4, 1.5, 5), '#d03030', 0.7);
      break;
    case 'mic':
      seg(ctx, [8, 8], [8, 14], 5.4, OL); seg(ctx, [8, 8], [8, 14], 3.2, '#2a2a34');
      seg(ctx, [8, 11], [8, 11.3], 4, '#d03030', 'butt');
      ell(ctx, 8, 5, 3.9, 3.9, '#9aa2b4', o);
      ctx.strokeStyle = '#4a5064'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(4.8, 4); ctx.lineTo(11.2, 4); ctx.moveTo(4.4, 6); ctx.lineTo(11.6, 6); ctx.moveTo(6, 2); ctx.lineTo(6, 8); ctx.moveTo(10, 2); ctx.lineTo(10, 8); ctx.stroke();
      ctx.fillStyle = '#e8ecf8'; ctx.fillRect(5.6, 2.8, 1.5, 1.5);
      break;
    case 'heat':
      poly(ctx, [[8, 0.5], [10.5, 4.5], [12.5, 7.5], [12.5, 11.5], [8, 15.5], [3.5, 11.5], [3.5, 7.5], [5.5, 5.5], [6.2, 2.8], [7.2, 4]], '#ff4020', o);
      poly(ctx, [[8, 5], [10.2, 8.5], [10, 12], [8, 14], [6, 12], [5.8, 8.5], [7, 7.5]], '#ff9a20', 0);
      poly(ctx, [[8, 8.5], [9.2, 10.5], [8.8, 12.5], [8, 13.5], [7.2, 12.5], [6.9, 10.5]], '#ffe860', 0);
      break;
    case 'injury':
      poly(ctx, chamf(1, 1, 14, 14, 3), '#f6f6f6', o);
      poly(ctx, [[6, 3], [10, 3], [10, 6], [13, 6], [13, 10], [10, 10], [10, 13], [6, 13], [6, 10], [3, 10], [3, 6], [6, 6]], '#d82030', 0.7);
      ctx.fillStyle = '#ff7a80'; ctx.fillRect(6.6, 3.6, 1, 2);
      break;
    case 'star':
      poly(ctx, star(8, 8.6, 7.6, 3.2, 5), '#ffd62a', o);
      poly(ctx, star(7.6, 8, 3.6, 1.6, 5), '#fff3a0', 0);
      break;
    case 'calendar':
      poly(ctx, chamf(1.5, 2.5, 13, 12, 1), '#f6f2e4', o);
      ctx.fillStyle = '#d02030'; ctx.fillRect(1.8, 2.8, 12.4, 3.2);
      seg(ctx, [5, 1], [5, 4], 1.6, OL); seg(ctx, [11, 1], [11, 4], 1.6, OL);
      for (var cy = 0; cy < 3; cy++) for (var cx = 0; cx < 4; cx++) { ctx.fillStyle = '#9a9684'; ctx.fillRect(3 + cx * 2.8, 7.2 + cy * 2.4, 2, 1.6); }
      ctx.strokeStyle = '#d02030'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(9.9, 10.4, 1.5, 0, PI * 2); ctx.stroke();
      break;
    case 'tv':
      seg(ctx, [6, 4], [3, 1], 1.6, OL, 'round'); seg(ctx, [10, 4], [13, 1], 1.6, OL, 'round');
      seg(ctx, [6, 4], [3, 1], 0.7, '#c8ccd8'); seg(ctx, [10, 4], [13, 1], 0.7, '#c8ccd8');
      poly(ctx, chamf(0.8, 4, 14.4, 10.6, 1.8), '#8a5a30', o);
      poly(ctx, chamf(2.2, 5.4, 8.6, 7.6, 1.2), '#3a8ae0', 0.8);
      ctx.fillStyle = '#c8f0ff'; ctx.fillRect(3, 6, 3, 1.4); ctx.fillStyle = '#2a58a8'; ctx.fillRect(3, 10, 7, 1.6);
      ell(ctx, 12.6, 7.4, 1, 1, '#d8d8e0', 0.5); ell(ctx, 12.6, 10.4, 1, 1, '#d8d8e0', 0.5);
      break;
    case 'bus':
      poly(ctx, [[0.5, 3.5], [14, 3.5], [15.5, 7], [15.5, 12], [0.5, 12]], '#ffcf2a', o);
      ctx.fillStyle = '#6ab8f0'; for (var w2 = 0; w2 < 4; w2++) ctx.fillRect(1.8 + w2 * 3, 4.8, 2.4, 2.6); ctx.fillRect(13, 4.8, 1.6, 2.6);
      ctx.fillStyle = '#1a1018'; ctx.fillRect(0.8, 9, 14.6, 1.1);
      ell(ctx, 4.2, 12.4, 2, 2, '#2a2a34', o); ell(ctx, 12, 12.4, 2, 2, '#2a2a34', o); ell(ctx, 4.2, 12.4, 0.8, 0.8, '#aab', 0); ell(ctx, 12, 12.4, 0.8, 0.8, '#aab', 0);
      break;
    case 'contract':
      poly(ctx, [[2.5, 1], [11, 1], [13.5, 3.5], [13.5, 15], [2.5, 15]], '#f6f2e4', o);
      poly(ctx, [[11, 1], [11, 3.5], [13.5, 3.5]], '#c8c2a8', 0.5);
      for (var l = 0; l < 4; l++) seg(ctx, [4.5, 4.5 + l * 2], [11.5 - (l === 3 ? 3 : 0), 4.5 + l * 2], 0.9, '#6a6a7a', 'butt');
      poly(ctx, circPoly(10.4, 12.2, 2.2, 8, 0), '#d02030', 0.8);
      pline(ctx, [[4.5, 13], [6, 11.6], [7.2, 13]], 0.8, '#2a2a6a');
      break;
    case 'skull':
      poly(ctx, [[3, 6.5], [4, 2.5], [8, 1], [12, 2.5], [13, 6.5], [11.5, 9.5], [11.5, 13], [4.5, 13], [4.5, 9.5]], '#f2ecd8', o);
      poly(ctx, [[4.8, 5.5], [7.2, 5.5], [7.2, 8.5], [4.8, 8.5]], '#1a0c20', 0); poly(ctx, [[8.8, 5.5], [11.2, 5.5], [11.2, 8.5], [8.8, 8.5]], '#1a0c20', 0);
      poly(ctx, [[7.4, 9.2], [8.6, 9.2], [8, 10.4]], '#1a0c20', 0);
      for (var tt = 0; tt < 4; tt++) seg(ctx, [5.6 + tt * 1.6, 11.2], [5.6 + tt * 1.6, 13], 0.8, OL, 'butt');
      break;
    case 'handcuffs':
      [[4.3, 8.6], [11.7, 8.6]].forEach(function (c) { ctx.beginPath(); ctx.arc(c[0], c[1], 3.4, 0, PI * 2); ctx.lineWidth = 3.4; ctx.strokeStyle = OL; ctx.stroke(); ctx.lineWidth = 1.8; ctx.strokeStyle = '#c0c8d8'; ctx.stroke(); });
      poly(ctx, rectP(6.6, 6.6, 2.8, 3), '#8a92a8', 0.9);
      poly(ctx, rectP(1.2, 1.6, 3.2, 3), '#8a92a8', 0.9); poly(ctx, rectP(11.6, 1.6, 3.2, 3), '#8a92a8', 0.9);
      seg(ctx, [2.8, 4.6], [3.6, 5.8], 1.2, OL, 'butt'); seg(ctx, [13.2, 4.6], [12.4, 5.8], 1.2, OL, 'butt');
      break;
    case 'pill':
      ctx.save(); ctx.translate(8, 8); ctx.rotate(-PI / 4);
      poly(ctx, chamf(-3.4, -7, 6.8, 14, 3), '#f6f6f6', o);
      ctx.save(); path(ctx, chamf(-3.4, -7, 6.8, 14, 3)); ctx.clip(); ctx.fillStyle = '#e03040'; ctx.fillRect(-4, -8, 8, 8); ctx.fillStyle = '#ff8a90'; ctx.fillRect(-2.4, -6.4, 1.4, 5); ctx.restore();
      seg(ctx, [-3.4, 0], [3.4, 0], 0.9, OL, 'butt');
      ctx.restore();
      break;
    case 'bottle':
      poly(ctx, [[6.4, 0.8], [9.6, 0.8], [9.6, 5], [11.6, 7], [11.6, 15], [4.4, 15], [4.4, 7], [6.4, 5]], '#8a4a12', o);
      ctx.fillStyle = '#c47a28'; ctx.fillRect(5, 8, 1.4, 6);
      poly(ctx, rectP(4.8, 8.6, 6.4, 4.2), '#f2ead0', 0.5); poly(ctx, star(8, 10.7, 1.5, 0.7, 5), '#d03030', 0);
      poly(ctx, rectP(6.2, 0.4, 3.6, 1.8), '#ffcf2a', 0.8);
      break;
    case 'phone':
      phone(ctx, 8, 14, 15.5, '#d02a2a');
      break;
    case 'trophy':
      pline(ctx, [[4.4, 3.5], [1.6, 3.8], [2, 6.5], [5, 8]], 2.6, OL); pline(ctx, [[4.4, 3.5], [1.6, 3.8], [2, 6.5], [5, 8]], 1.2, '#ffcf2a');
      pline(ctx, [[11.6, 3.5], [14.4, 3.8], [14, 6.5], [11, 8]], 2.6, OL); pline(ctx, [[11.6, 3.5], [14.4, 3.8], [14, 6.5], [11, 8]], 1.2, '#ffcf2a');
      poly(ctx, [[4, 1.5], [12, 1.5], [11.4, 7], [9.6, 9.6], [6.4, 9.6], [4.6, 7]], '#ffcf2a', o);
      poly(ctx, [[5, 2.4], [6.6, 2.4], [6.2, 7]], '#fff3a0', 0);
      poly(ctx, rectP(7, 9.4, 2, 3), '#d8a010', 0.8);
      poly(ctx, [[4.4, 12.4], [11.6, 12.4], [12.2, 15.4], [3.8, 15.4]], '#6a3a1a', o);
      poly(ctx, star(8, 5, 2, 0.9, 5), '#c88a10', 0);
      break;
    case 'arrowUp':
      poly(ctx, [[8, 0.8], [14.8, 8.2], [10.2, 8.2], [10.2, 15.2], [5.8, 15.2], [5.8, 8.2], [1.2, 8.2]], '#38d060', o);
      poly(ctx, [[7, 3.5], [8, 2.6], [8, 8.5], [6.8, 8.5]], '#a8ffb8', 0);
      break;
    case 'arrowDown':
      poly(ctx, [[8, 15.2], [14.8, 7.8], [10.2, 7.8], [10.2, 0.8], [5.8, 0.8], [5.8, 7.8], [1.2, 7.8]], '#e83a3a', o);
      poly(ctx, [[6.8, 1.5], [8, 1.5], [8, 12], [7, 12]], '#ff9a9a', 0);
      break;
    default:
      poly(ctx, star(8, 8, 7, 3, 5), '#ffd62a', o);
  }
  ctx.restore();
}

/* ================================================================ POSTER */
function fitText(ctx, str, maxW, size, font, minSize) {
  var s = size;
  do { ctx.font = font.replace('%', rd(s)); if (ctx.measureText(str).width <= maxW || s <= (minSize || 6)) break; s -= 1; } while (true);
  return s;
}
var POSTER_FONT = '% px Impact, Haettenschweiler, "Arial Black", "Arial Narrow Bold", sans-serif';
function poster(ctx, x, y, w, h, card) {
  card = card || {};
  var matches = card.matches || [], main = matches[0];
  var ink = '#1c1410', red = '#c4281c', paper = '#e8dcb6', FNT = 'bold %px Impact, Haettenschweiler, "Arial Black", sans-serif';
  ctx.save();
  ctx.translate(rd(x), rd(y));
  ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.clip();
  // newsprint
  ctx.fillStyle = paper; ctx.fillRect(0, 0, w, h);
  var g = ctx.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, h * 0.8); g.addColorStop(0, 'rgba(255,250,220,0)'); g.addColorStop(1, 'rgba(120,80,30,0.38)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  for (var gy = 3; gy < h; gy += 6) for (var gx = ((gy / 6) % 2) * 3; gx < w; gx += 6) { ctx.fillStyle = 'rgba(80,50,20,0.07)'; ctx.fillRect(gx, gy, 2, 2); }
  for (var i = 0; i < 40; i++) { ctx.fillStyle = 'rgba(90,60,30,' + (0.05 + hash(i) * 0.08) + ')'; ctx.fillRect(hash(i * 2.1) * w, hash(i * 3.7) * h, 1 + hash(i) * 2, 1); }
  // border
  ctx.strokeStyle = ink; ctx.lineWidth = 4; ctx.strokeRect(4, 4, w - 8, h - 8); ctx.lineWidth = 1.5; ctx.strokeRect(10, 10, w - 20, h - 20);
  // promotion banner
  var bh = h * 0.085;
  ctx.fillStyle = ink; ctx.fillRect(14, 14, w - 28, bh);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  var promo = String(card.promo || 'WRESTLING').toUpperCase();
  fitText(ctx, promo, w - 60, bh * 0.75, FNT); ctx.fillStyle = paper; ctx.fillText(promo, w / 2, 14 + bh / 2 + 1);
  // TONIGHT!
  var tsz = h * 0.15; ctx.save(); ctx.translate(w / 2, h * 0.215); ctx.rotate(-0.05);
  var word = 'TONIGHT!';
  tsz = fitText(ctx, word, w - 50, tsz, FNT);
  ctx.font = FNT.replace('%', rd(tsz));
  var tw = 0, cw2 = []; for (i = 0; i < word.length; i++) { cw2.push(ctx.measureText(word[i]).width + 2); tw += cw2[i]; }
  var cx0 = -tw / 2;
  for (i = 0; i < word.length; i++) {
    var jy = (hash(i * 4.4 + 1) - 0.5) * tsz * 0.1, jr = (hash(i * 7.7) - 0.5) * 0.1;
    ctx.save(); ctx.translate(cx0 + cw2[i] / 2, jy); ctx.rotate(jr);
    ctx.lineJoin = 'round'; ctx.lineWidth = 8; ctx.strokeStyle = ink; ctx.strokeText(word[i], 4, 4);
    ctx.fillStyle = ink; ctx.fillText(word[i], 4, 4);
    ctx.lineWidth = 7; ctx.strokeStyle = ink; ctx.strokeText(word[i], 0, 0);
    ctx.fillStyle = red; ctx.fillText(word[i], 0, 0);
    ctx.restore(); cx0 += cw2[i];
  }
  ctx.restore();
  // main-event portraits
  var pS = Math.min(w * 0.38, h * 0.3), py = h * 0.31, gap = w * 0.04;
  if (main) {
    var lx = w * 0.5 - gap / 2 - pS - w * 0.03, rx = w * 0.5 + gap / 2 + w * 0.03;
    ctx.save(); ctx.translate(lx + pS / 2, py + pS / 2); ctx.rotate(-0.03); portrait(ctx, main.a.look, -pS / 2, -pS / 2, pS, 'angry'); ctx.restore();
    ctx.save(); ctx.translate(rx + pS / 2, py + pS / 2); ctx.rotate(0.03); portrait(ctx, main.b.look, -pS / 2, -pS / 2, pS, 'smug'); ctx.restore();
    ctx.fillStyle = 'rgba(232,220,182,0.22)'; ctx.fillRect(lx - 4, py - 4, pS + 8, pS + 8); ctx.fillRect(rx - 4, py - 4, pS + 8, pS + 8);
    for (gy = py; gy < py + pS; gy += 5) for (gx = lx; gx < rx + pS; gx += 5) { if (gx > lx + pS && gx < rx) continue; ctx.fillStyle = 'rgba(40,20,10,0.1)'; ctx.fillRect(gx, gy, 1.5, 1.5); }
    impact(ctx, w / 2, py + pS * 0.5, pS * 0.5, 0.3);
    ctx.font = FNT.replace('%', rd(pS * 0.17)); ctx.fillStyle = ink; ctx.save(); ctx.translate(w / 2, py + pS * 0.5); ctx.rotate(-0.1); ctx.fillText('VS', 0, 1); ctx.restore();
    // names
    var ny = py + pS + h * 0.035;
    [[lx + pS / 2, main.a.name], [rx + pS / 2, main.b.name]].forEach(function (p) {
      var nm = String(p[1] || '???').toUpperCase(); var s2 = fitText(ctx, nm, pS * 1.05, h * 0.05, FNT);
      ctx.font = FNT.replace('%', rd(s2)); ctx.lineWidth = 4; ctx.strokeStyle = paper; ctx.strokeText(nm, p[0], ny); ctx.fillStyle = ink; ctx.fillText(nm, p[0], ny);
    });
    if (main.title) {
      var ttl = ('FOR THE ' + main.title).toUpperCase(); var s3 = fitText(ctx, ttl, w - 60, h * 0.04, FNT);
      ctx.font = FNT.replace('%', rd(s3)); ctx.fillStyle = red; ctx.fillText(ttl, w / 2, ny + h * 0.05);
    }
  }
  // supporting card
  var ly = py + pS + h * 0.13, lh = Math.min(h * 0.055, (h * 0.86 - ly) / Math.max(1, matches.length - 1));
  seg(ctx, [24, ly - lh * 0.45], [w - 24, ly - lh * 0.45], 2, ink, 'butt');
  for (i = 1; i < matches.length && ly + (i - 1) * lh < h * 0.85; i++) {
    var m = matches[i], yy = ly + (i - 1) * lh + lh * 0.3;
    var line = String(m.a.name).toUpperCase() + '  VS  ' + String(m.b.name).toUpperCase();
    var s4 = fitText(ctx, line, w - 70, lh * 0.7, FNT, 7); ctx.font = FNT.replace('%', rd(s4)); ctx.fillStyle = ink; ctx.fillText(line, w / 2, yy);
    poly(ctx, star(30, yy, lh * 0.22, lh * 0.1, 5), m.title ? red : ink, 0); poly(ctx, star(w - 30, yy, lh * 0.22, lh * 0.1, 5), m.title ? red : ink, 0);
  }
  // footer band
  var fh = h * 0.1; ctx.fillStyle = red; ctx.fillRect(14, h - 14 - fh, w - 28, fh); ctx.fillStyle = ink; ctx.fillRect(14, h - 14 - fh, w - 28, 3);
  var foot = [card.venue, card.town, card.date].filter(Boolean).join('  -  ').toUpperCase();
  var s5 = fitText(ctx, foot, w - 50, fh * 0.46, FNT); ctx.font = FNT.replace('%', rd(s5)); ctx.fillStyle = paper; ctx.fillText(foot, w / 2, h - 14 - fh / 2 + 2);
  ctx.restore();
}

/* ================================================================ MAP */
var US_OUTLINE = [[-124.7, 48.4], [-123.2, 49], [-95.2, 49], [-95.15, 49.4], [-94.6, 48.7], [-93, 48.6], [-91.5, 48.1], [-89.6, 48], [-92.1, 46.8], [-90.9, 46.6], [-88, 47.4], [-87, 46.5], [-84.9, 46.8], [-84.5, 46],
  [-83.5, 45.2], [-83.9, 43.7], [-82.5, 43], [-82.9, 42.3], [-83.4, 41.7], [-81.7, 41.5], [-79, 42.6], [-79, 43.3], [-76.5, 43.5], [-76.3, 44.1], [-75, 45], [-71.5, 45], [-71.1, 45.3], [-70.3, 45.9], [-70, 46.7], [-69.2, 47.45], [-68.3, 47.35], [-67.8, 47], [-67.8, 45.7], [-67, 44.8],
  [-68.5, 44.3], [-70.2, 43.6], [-70.7, 43], [-70.8, 42.7], [-70, 42], [-70, 41.8], [-70.6, 41.6], [-71.4, 41.4], [-72.8, 41.2], [-73.7, 40.9], [-74, 40.6], [-74, 39.7], [-74.9, 38.9], [-75.5, 38.4], [-75.9, 37.1], [-76.3, 37], [-75.7, 35.9], [-75.5, 35.2], [-76.5, 34.7], [-77.9, 33.9], [-79, 33.3], [-80.5, 32.2], [-81.4, 30.7], [-81.3, 29.5], [-80.5, 28.3], [-80, 26.8], [-80.4, 25.2], [-81.1, 25.1], [-81.8, 26.1], [-82.7, 27.7], [-82.8, 29], [-83.7, 29.9], [-84.5, 30], [-85.4, 29.7], [-86.5, 30.4], [-88, 30.3], [-89.2, 30.3], [-89.2, 29], [-90.2, 29.1], [-91.5, 29.5], [-93.8, 29.7], [-94.8, 29.3], [-96.4, 28.4], [-97.4, 27.3], [-97.2, 25.9], [-99.1, 26.4], [-99.5, 27.5], [-100.7, 29.1], [-101.4, 29.8], [-102.4, 29.8], [-103.1, 29], [-104.5, 29.7], [-104.9, 30.6], [-106.5, 31.8], [-108.2, 31.8], [-108.2, 31.3], [-111.1, 31.3], [-114.8, 32.5], [-117.1, 32.5], [-117.3, 33.2], [-118.4, 33.8], [-119.5, 34.4], [-120.6, 34.5], [-121.9, 36.6], [-122.5, 37.8], [-123.8, 39.4], [-124.4, 40.4], [-124.1, 41.9], [-124.5, 42.8], [-124.1, 44], [-124, 46.3], [-124.1, 47], [-124.7, 48.4]];
var LAKE_MI = [[-87.8, 41.7], [-87.2, 41.7], [-86.3, 42.5], [-86.2, 43.6], [-85.5, 44.8], [-85, 45.6], [-86.5, 45.8], [-87.6, 44.7], [-87.8, 43.5], [-87.9, 42.5]];
var RIVER = [[-93.2, 47], [-93.5, 45], [-91.2, 43.5], [-91, 41], [-90.2, 38.8], [-89.2, 37], [-89.6, 35], [-90.8, 33], [-91.4, 31], [-90.4, 29.3]];
function usmap(ctx, x, y, w, h, regions, highlight) {
  regions = regions || [];
  var m = 0.04;
  function pr(nx, ny) { return [rd(x + (m + nx * (1 - 2 * m)) * w), rd(y + (m + ny * (1 - 2 * m)) * h)]; }
  function ll(p) { return pr((p[0] + 125) / 59, (50 - p[1]) / 26); }
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  // navy backdrop with grid
  var bg = ctx.createLinearGradient(0, y, 0, y + h); bg.addColorStop(0, '#0e1a40'); bg.addColorStop(1, '#0a1230');
  ctx.fillStyle = bg; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(90,130,220,0.18)'; ctx.lineWidth = 1;
  for (var gx = 0; gx <= 12; gx++) { var px = rd(x + gx * w / 12) + 0.5; ctx.beginPath(); ctx.moveTo(px, y); ctx.lineTo(px, y + h); ctx.stroke(); }
  for (var gy = 0; gy <= 7; gy++) { var py = rd(y + gy * h / 7) + 0.5; ctx.beginPath(); ctx.moveTo(x, py); ctx.lineTo(x + w, py); ctx.stroke(); }
  var land = US_OUTLINE.map(ll);
  // shadow, fill, outline
  poly(ctx, land.map(function (p) { return [p[0] + 3, p[1] + 4]; }), '#050a1c', 0);
  poly(ctx, land, '#4e8058', Math.max(2, w / 260));
  // shading strips: lighter north-west, darker south-east
  ctx.save(); path(ctx, land); ctx.clip();
  var lg = ctx.createLinearGradient(x, y, x + w, y + h); lg.addColorStop(0, 'rgba(160,220,150,0.35)'); lg.addColorStop(1, 'rgba(10,40,30,0.4)');
  ctx.fillStyle = lg; ctx.fillRect(x, y, w, h);
  // faint state-ish lines
  ctx.strokeStyle = 'rgba(20,50,35,0.45)'; ctx.lineWidth = 1;
  [[[-125, 42], [-104, 42], [-104, 49]], [[-125, 37], [-102, 37]], [[-114, 42], [-114, 32.5]], [[-104, 49], [-104, 31.5]], [[-102, 37], [-102, 40], [-95.5, 40], [-95.5, 43.5], [-97, 43.5]], [[-95.5, 36.5], [-86, 36.5], [-81.5, 36.5]], [[-94.6, 40], [-94.6, 33.5]], [[-89, 36.5], [-88, 30.3]], [[-80, 42], [-80, 39.5], [-77, 39.5], [-75, 39.7]], [[-85, 36.5], [-85, 31]], [[-83, 35], [-81, 32.1]], [[-109, 31.3], [-109, 37]], [[-91, 49], [-91, 43]], [[-104, 45], [-96.5, 45]]].forEach(function (l) {
    ctx.beginPath(); l.forEach(function (p, i) { var q = ll(p); if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }); ctx.stroke();
  });
  ctx.restore();
  // lakes and river
  poly(ctx, LAKE_MI.map(ll), '#0e1a40', Math.max(1.5, w / 320));
  var rv = RIVER.map(ll); pline(ctx, rv, Math.max(2, w / 220), '#5a8ae0'); pline(ctx, rv, 1, '#b8d4ff', 'butt');
  // markers
  var hid = highlight && (highlight.id || highlight);
  var mr = Math.max(5, w * 0.014), fs = Math.max(9, Math.min(13, w * 0.021));
  ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  regions.forEach(function (r) {
    var p = pr(r.x, r.y), c = r.ownerColor || '#aaaaaa', isH = hid && r.id === hid;
    if (isH) {
      glow(ctx, p[0], p[1], mr * 4.5, 'rgba(255,230,80,0.9)', 0.6);
      ctx.beginPath(); ctx.arc(p[0], p[1], mr * 2.2, 0, PI * 2); ctx.lineWidth = 4; ctx.strokeStyle = OL; ctx.stroke(); ctx.lineWidth = 2; ctx.strokeStyle = '#ffe14a'; ctx.stroke();
      ctx.beginPath(); ctx.arc(p[0], p[1], mr * 2.9, 0, PI * 2); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.setLineDash([4, 4]); ctx.stroke(); ctx.setLineDash([]);
    }
    var oct = circPoly(p[0], p[1], mr, 8, PI / 8);
    poly(ctx, oct, c, 2);
    poly(ctx, [[p[0] - mr * 0.6, p[1] - mr * 0.4], [p[0] - mr * 0.1, p[1] - mr * 0.7], [p[0] + mr * 0.1, p[1] - mr * 0.3], [p[0] - mr * 0.4, p[1] + mr * 0.0]].map(function (q) { return [rd(q[0]), rd(q[1])]; }), shade(c, 0.45), 0);
    ctx.fillStyle = OL; ctx.fillRect(p[0] - 1, p[1] - 1, 3, 3);
    var nm = String(r.name || r.id || '');
    ctx.font = 'bold ' + rd(fs) + 'px Impact, "Arial Black", sans-serif';
    ctx.lineJoin = 'round'; ctx.lineWidth = 3.5; ctx.strokeStyle = OL; ctx.strokeText(nm, p[0], p[1] + mr + 3);
    ctx.fillStyle = isH ? '#ffe14a' : '#f4f2ea'; ctx.fillText(nm, p[0], p[1] + mr + 3);
  });
  // frame
  ctx.restore();
  ctx.save(); ctx.strokeStyle = OL; ctx.lineWidth = 4; ctx.strokeRect(x + 2, y + 2, w - 4, h - 4); ctx.strokeStyle = '#5a7ad0'; ctx.lineWidth = 1; ctx.strokeRect(x + 5.5, y + 5.5, w - 11, h - 11); ctx.restore();
}

return {
  shade: shade,
  wrestler: wrestler,
  portrait: portrait,
  ring: ring,
  crowd: crowd,
  referee: referee,
  manager: manager,
  venue: venue,
  office: office,
  poster: poster,
  map: usmap,
  icon: icon,
  belt: belt,
  impact: impact
};
})();
