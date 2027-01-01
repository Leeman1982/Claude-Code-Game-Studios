// PROTOTYPE - NOT FOR PRODUCTION
// Sprite sheets: loads assets/sprites/*.png, recolours the rookie templates, and plays the two-man
// move clips that art/build.py wrote into assets/sprites/index.js. Nothing is rotated or scaled at run
// time: every pose, throw and landing is its own drawing on the wrestler's sheet.
window.PIX = window.PIX || {};
(function () {
'use strict';
const D = window.SHEETS, PIX = window.PIX, NS = 6, DIR = 'assets/sprites/';
const NAMES = {}; for (const k in D.names) { NAMES[k] = {}; D.names[k].forEach((n, i) => NAMES[k][n] = i); }
const MI = {}; D.mats.forEach((m, i) => MI[m] = i);

// ---------------------------------------------------------------- loading
const imgs = {}, waiting = {};
let dirty = false;
/** True once after any art has finished loading since the last call; the UI repaints its canvases then. */
PIX.artArrived = () => { const d = dirty; dirty = false; return d; };
function image(file) {
  let r = imgs[file]; if (r) return r;
  r = imgs[file] = { img: new Image(), ok: false };
  r.done = new Promise(res => { r.img.onload = () => { r.ok = true; dirty = true; res(); }; r.img.onerror = () => { r.failed = true; res(); }; });
  r.img.src = (window.KK_ASSETS && KK_ASSETS[file]) || (file.startsWith('data:') ? file : DIR + file);
  return r;
}
function template(id) {  // rookie sheets are palette numbers held in a script, because file:// pages may not read pixels back from a PNG
  let r = waiting[id]; if (r) return r;
  r = waiting[id] = { ok: false };
  const read = url => new Promise(res => { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); const d = g.getImageData(0, 0, i.width, i.height).data, o = new Uint8Array(i.width * i.height); for (let k = 0; k < o.length; k++) o[k] = d[k * 4]; res({ w: i.width, h: i.height, px: o }); }; i.src = url; });
  const go = () => Promise.all([read(TPL[id].sheet), read(TPL[id].faces)]).then(([s, f]) => { r.sheet = s; r.faces = f; r.ok = true; dirty = true; });
  r.done = window.TPL && TPL[id] ? go() : new Promise(res => { const s = document.createElement('script'); s.src = DIR + id + '.js'; s.onload = () => go().then(res); s.onerror = res; document.head.appendChild(s); });
  return r;
}

// ---------------------------------------------------------------- palettes for recoloured rookies (same maths as art/paint.py)
const rgb = h => { h = h.replace('#', ''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255); };
function toHLS(r, g, b) { const M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m) / 2, d = M - m; if (!d) return [0, l, 0]; const s = l <= .5 ? d / (M + m) : d / (2 - M - m), rc = (M - r) / d, gc = (M - g) / d, bc = (M - b) / d; let h = r === M ? bc - gc : g === M ? 2 + rc - bc : 4 + gc - rc; h = ((h / 6) % 1 + 1) % 1; return [h, l, s]; }
function toRGB(h, l, s) { if (!s) return [l, l, l]; const q = l <= .5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q, f = t => { t = ((t % 1) + 1) % 1; return t < 1 / 6 ? p + (q - p) * t * 6 : t < .5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; }; return [f(h + 1 / 3), f(h), f(h - 1 / 3)]; }
function ramp(hex, skin) {
  const [r, g, b] = rgb(hex); let [hh, l, s] = toHLS(r, g, b);
  if (skin) {                       // wide steps: maroon lines, warm middle, cream shine
    l = Math.min(l, .645); s = Math.max(s, .62); const tp = Math.min(.93, l + .33);
    return [[.24, -.050, 1.05], [.50, -.036, .92], [.76, -.024, .88], [1.02, -.012, .94], [1.5, 0, 1], [2, .016, 1.1]].map(([a, dh, ds]) => toRGB(hh + dh, a <= 1 ? l * a : l + (tp - l) * (a - 1), Math.min(1, s * ds)).map(v => Math.round(Math.max(0, Math.min(1, v)) * 255)));
  }
  const ks = [[.26, 0, 1], [.45, 0, 1.05], [.66, 0, 1.05], [.90, 0, 1], [1.16, 0, .98], [1.52, 0, .9]];
  return ks.map(([k, dh, ds]) => {
    let c;
    if (s < .08) { let t = l < .3 ? .10 + .90 * l * k : l * (.30 + .70 * k / 1.05); t = Math.min(1, t); const lo = k < .9; c = [t * (lo ? .93 : 1), t * (lo ? .95 : 1), Math.min(1, t * (lo ? 1.12 : 1) + (k < .5 ? .03 : 0))]; }
    else { let hs = hh + dh; { const d = ((((k < .9 ? .75 : .15) - hh + .5) % 1) + 1) % 1 - .5; hs = hh + d * (Math.abs(d) < .45 ? .10 * Math.abs(1 - k) : 0); } c = toRGB(hs, Math.min(.95, Math.max(.03, l * k + (k > 1.2 ? .05 : 0))), Math.min(1, s * ds)); }
    return c.map(v => Math.round(Math.max(0, Math.min(1, v)) * 255));
  });
}
function palette(L) {
  const fix = c => ({ '#181818': '#33333c', '#101010': '#2e2e36' }[c] || c), sk = { '#4a2c1c': '#5e3a26', '#6a4228': '#7c4e30' }[L.skin] || L.skin || '#e0a070';
  let hc = L.hairColor || '#3a2410'; if (['#1a1208', '#181818', '#101010', '#2a1a0a'].includes(hc)) hc = '#30241c';
  const g = fix(L.gearColor || '#c02020'), g2 = fix(L.gearColor2 || '#f0f0f0'), mk = L.mask || {}, boots = fix(L.boots || '#181818');
  const c = { hair: hc, gear: g, gear2: g2, boots, lace: /^#f/i.test(boots) ? '#b8bcc8' : '#e8e8e8', knee: fix(L.kneepads || '#f0f0f0'), tape: fix(L.wristtape || '#f0f0f0'), white: '#eeeeee', black: '#2c2c36', gold: '#e8b020', mask: fix(mk.color || g), mask2: fix(mk.color2 || g2),
    paint: '#ffffff', paint2: '#202020', shirt: '#f0f0f0', ink: '#4a5a86', metal: '#a8b0bc', wood: '#a86a34', eyew: '#f4f0e8', eyed: '#241c28', glass: '#2a2a3c', belt: '#4a3426', mouth: '#5a1c22', blood: '#c01018', bottle: '#2f7a3a', acc: g2, acc2: '#e8b020' };
  const P = new Uint32Array(256), pack = q => (255 << 24 | q[2] << 16 | q[1] << 8 | q[0]) >>> 0, S = ramp(sk, true);
  D.mats.forEach((m, i) => { const r = m === 'skin' ? S : m === 'lips' ? S.map(q => [q[0] * .92 | 0, q[1] * .66 | 0, q[2] * .68 | 0]) : m === 'brow' || m === 'lash' ? ramp(m === 'brow' && !['#f4ecb0', '#eeeeee'].includes(hc) ? hc : sk, true).map(q => q.map(v => v * .62 | 0)) : ramp(c[m]); r.forEach((q, k) => P[1 + i * NS + k] = pack(q)); });
  P[250] = pack([22, 14, 24]); P[251] = pack(S[0]); return P;
}
function recolour(src, P) { const c = document.createElement('canvas'); c.width = src.w; c.height = src.h; const g = c.getContext('2d'), im = g.createImageData(src.w, src.h), o = new Uint32Array(im.data.buffer), p = src.px; for (let i = 0; i < p.length; i++) if (p[i]) o[i] = P[p[i]]; g.putImageData(im, 0, 0); return c; }

// ---------------------------------------------------------------- which art belongs to a look
PIX.TEMPLATES = Object.keys(D.sheets).filter(k => D.sheets[k].look).map(k => ({ id: k, look: D.sheets[k].look }));
function artId(L) {
  if (L.sheet && D.sheets[L.sheet]) return L.sheet;
  if (L.tpl && D.sheets[L.tpl]) return L.tpl;
  const fem = L.body === 'female'; let best = null, top = -99;
  PIX.TEMPLATES.forEach(({ id, look: t }) => { if ((t.body === 'female') !== fem) return; const s = (t.body === L.body ? 4 : 0) + (t.hair === L.hair ? 3 : 0) + (t.gear === L.gear ? 2 : 0) + (!!t.mask === !!L.mask ? 0 : -6) + (t.pattern && t.pattern === L.pattern ? 1 : 0); if (s > top) { top = s; best = id; } });
  return best;
}
const recoloured = new Map();
function paintedTemplate(L, id, faces) {
  const key = [faces ? 'f' : 's', id, L.skin, L.hairColor, L.gearColor, L.gearColor2, L.boots, L.kneepads, L.wristtape, L.mask && L.mask.color].join();
  let c = recoloured.get(key); if (c) { recoloured.delete(key); recoloured.set(key, c); return c; }
  const t = template(id); if (!t.ok) return null;
  c = recolour(faces ? t.faces : t.sheet, palette(L)); recoloured.set(key, c);
  if (!faces) { const big = [...recoloured.keys()].filter(k => k[0] === 's'); if (big.length > 7) recoloured.delete(big[0]); }
  return c;
}
/** Loads the sheets for these looks; resolves when they can be drawn. */
PIX.load = looks => Promise.all(looks.filter(Boolean).map(L => { const id = artId(L); if (D.sheets[id].k === 'w') image(id + '_blood.png'); return D.sheets[id].look ? template(id).done : image(id + '.png').done; }));
PIX.ready = L => { const id = artId(L); return D.sheets[id].look ? template(id).ok : image(id + '.png').ok; };

// ---------------------------------------------------------------- drawing
function shadow(g, x, y, w, lift) { const k = Math.max(.45, 1 - lift / 130), rx = Math.round(w * .5 * k), ry = 4; g.fillStyle = `rgba(14,6,30,${(.42 * k).toFixed(2)})`; for (let i = -ry; i <= ry; i++) { const r = Math.round(rx * Math.sqrt(1 - i * i / (ry * ry + 1))); g.fillRect(x - r, y + i, r * 2, 1); } }
/** Draws one named frame with the feet (or the lowest point) at x, y. lift raises it off the mat. */
PIX.drawFrame = function (g, L, frame, x, y, o) {
  o = o || {}; const id = artId(L), S = D.sheets[id], n = NAMES[S.k][frame]; if (n === undefined) return false;
  const src = S.look ? paintedTemplate(L, id) : (image(id + '.png').ok ? image(id + '.png').img : null), i = n * 6, f = S.f, w = f[i + 2], h = f[i + 3], ax = f[i + 4], ay = f[i + 5], lift = o.lift || 0, back = o.facing < 0;
  x = Math.round(x); y = Math.round(y);
  if (o.shadow !== false) shadow(g, x + (back ? -1 : 1) * Math.round(w / 2 - ax), y, Math.min(w, 96) * .92, lift);
  if (!src) return false;
  const put = (s, sy) => { if (back) { g.save(); g.translate(x, 0); g.scale(-1, 1); g.drawImage(s, f[i], sy, w, h, -ax, y - lift - ay, w, h); g.restore(); } else g.drawImage(s, f[i], sy, w, h, x - ax, y - lift - ay, w, h); };
  if (lift) y = y; put(src, f[i + 1]);
  if (o.blood > 0 && S.k === 'w') { const b = image(id + '_blood.png'); if (b.ok) for (let k = 0; k < Math.min(3, o.blood); k++) put(b.img, f[i + 1] + S.s[1] * k); }
  return true;
};
/** How far a drawing reaches above its foot point. */
PIX.frameTop = (L, frame) => { const S = D.sheets[artId(L)], n = NAMES[S.k][frame]; return n === undefined ? 96 : S.f[n * 6 + 5]; };
/** The drawing a looping pose shows at time t. */
PIX.loopFrame = function (L, pose, t) { const k = D.sheets[artId(L)].k, T = D.loops[k], l = T[pose] || T.stand; return l[0][Math.floor((t || 0) * l[1]) % l[0].length]; };
PIX.drawSprite = function (g, L, pose, x, y, o) { o = o || {}; return PIX.drawFrame(g, L, PIX.loopFrame(L, pose, o.t), x, y, o); };
const faces = new Map();
/** Head and shoulders at 96, 48 or 32 pixels. */
PIX.portrait = function (L, mood, size) {
  const id = artId(L), S = D.sheets[id], n = size > 48 ? 96 : size > 32 ? 48 : 32, key = S.look ? null : id + n; if (key && faces.has(key)) return faces.get(key);
  const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), dx = n === 96 ? 0 : 97, dy = n === 32 ? 49 : 0;
  if (S.look) { const s = paintedTemplate(L, id, true); if (s) g.drawImage(s, n === 96 ? 0 : 96, n === 32 ? 48 : 0, n, n, 0, 0, n, n); return c; }
  const a = image('portraits.png'); if (!a.ok) return c;
  g.drawImage(a.img, S.p % 8 * 146 + dx, Math.floor(S.p / 8) * 97 + dy, n, n, 0, 0, n, n); faces.set(key, c); return c;
};
image('portraits.png');

// ---------------------------------------------------------------- moves
PIX.CLIPS = D.clips; PIX.REACH = D.reach; PIX.REF_LOOK = D.refLook; PIX.MY_LOOK = D.myLook;
PIX.clip = fam => D.clips[fam] || D.clips[D.alias[fam]] || D.clips.punch;
function track(tr, t) {
  let i = 0; while (i < tr.length - 1 && tr[i + 1][0] <= t) i++;
  let a = i; while (tr[a][2] === null) a--; let b = i + 1; while (b < tr.length && tr[b][2] === null) b++;
  const A = tr[a], B = tr[b] || A, k = B === A ? 0 : (t - A[0]) / (B[0] - A[0]); let y = A[3] + (B[3] - A[3]) * k;
  return { frame: tr[i][1], x: A[2] + (B[2] - A[2]) * k, y, away: !!A[4] };
}
/** Both men at time t (0..1) of a move: { a, d } with frame, x along the attack, y off the mat, away = facing backward. */
PIX.clipAt = function (fam, t) {
  const c = PIX.clip(fam), r = { a: track(c.a, t), d: track(c.d, t) }, w = D.weapons[fam];
  if (w && NAMES.w[r.a.frame + '+' + w] !== undefined) r.a.frame += '+' + w;
  if (c.blood) c.blood.forEach(([at, n]) => { if (t >= at) r.blood = n; });
  return r;
};
/** How far a move travels: { lo, hi } along the attack direction. */
PIX.clipSpan = function (fam) { const c = PIX.clip(fam); if (!c.span) { const v = c.a.concat(c.d).filter(k => k[2] !== null).map(k => k[2]); c.span = { lo: Math.min(...v), hi: Math.max(...v) }; } return c.span; };
/** Draws a whole move with both men, attacker in front. */
PIX.drawPair = function (g, fam, t, A, B, x, y, fc) {
  const f = PIX.clipAt(fam, t);
  PIX.drawFrame(g, B, f.d.frame, x + fc * f.d.x, y, { facing: f.d.away ? fc : -fc, lift: Math.round(f.d.y) }); PIX.drawFrame(g, A, f.a.frame, x + fc * f.a.x, y, { facing: f.a.away ? -fc : fc, lift: Math.round(f.a.y) });
};
PIX.sprite = true;
PIX._test = { palette, artId, NAMES };
})();
