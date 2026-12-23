// PROTOTYPE - NOT FOR PRODUCTION
// Question: Is booking a card and watching it play out deep enough for a full season?
// The match viewer v2: plays a simulated match beat by beat as 16-bit pixel art in a 320×180
// buffer (PIX stage + PIX sprites + PIX two-person animations), then blits it ×4.
'use strict';

const PXW = 427, PXH = 240, PXS = 3; // native arcade-height buffer, blitted ×3
const PXC = document.createElement('canvas'); PXC.width = PXW; PXC.height = PXH;
const px = PXC.getContext('2d'); px.imageSmoothingEnabled = false;
function blitPixels() { ctx.imageSmoothingEnabled = false; ctx.drawImage(PXC, 0, 0, PXW, PXH, 0, 0, PXW * PXS, PXH * PXS); }
const hasPIX = () => !!(window.PIX && PIX.sprite && PIX.stage);

const VIEW = { q: null, i: 0, beat: -1, bt: 0, phaseT: 0, done: false, show: null, onEnd: null, fast: false, figs: {}, ref: null, impacts: [], dusts: [], blood: [],
  text: '', count: 0, flash: 0, shake: 0, excite: 0.3, intro: 0, over: 0, ring: null, mgrs: [] };

/** Queue matches to watch. list: [{ m, res, label }]. onEnd: called when the last one ends. */
function watchMatches(list, show, onEnd) {
  VIEW.q = list; VIEW.i = 0; VIEW.show = show || { tier: 3 }; VIEW.onEnd = onEnd; VIEW.fast = false;
  startMatchView();
  SFX.music(null); SFX.crowd(0.35);
}
function ringGeo() {
  // a throwaway draw to learn the ring's screen mapping for this tier
  if (!hasPIX()) return { toScreen: (u, v) => ({ x: 10 + u * 407, y: 108 + v * 128 }), front() {}, floorY: 238 };
  return PIX.stage(px, { tier: VIEW.show.tier || 3, t: 0, excite: 0.3, cage: false });
}
function startMatchView() {
  const it = VIEW.q[VIEW.i];
  VIEW.beat = -1; VIEW.bt = 0; VIEW.phase = 'idle'; VIEW.done = false; VIEW.text = ''; VIEW.count = 0; VIEW.excite = 0.3; VIEW.over = 0;
  VIEW.impacts = []; VIEW.dusts = []; VIEW.blood = []; VIEW.refDown = false;
  VIEW.ring = ringGeo();
  const T = VIEW.ring.toScreen;
  VIEW.figs = {};
  const put = (id, u, v, facing, apron) => { const p = T(u, v); VIEW.figs[id] = { id, x: p.x, y: p.y, pose: 'stand', frame: 0, facing, apron: !!apron, bleed: 0, rot: 0, prop: null }; };
  it.m.a.forEach((id, k) => put(id, k ? -0.06 : 0.33, k ? 0.06 : 0.56, 1, k > 0));
  it.m.b.forEach((id, k) => put(id, k ? 1.06 : 0.67, k ? 0.92 : 0.5, -1, k > 0));
  VIEW.legal = { a: it.m.a[0], b: it.m.b[0] };
  const rp = T(0.5, 0.28); VIEW.ref = { x: rp.x, y: rp.y, pose: 'stand', frame: 0, facing: 1 };
  VIEW.mgrs = [];
  it.m.a.concat(it.m.b).forEach(id => { const w = S.wrestlers[id]; const m = w && w.manager && (w.manager === 'me' ? (S.mgr && { look: S.mgr.look, name: S.mgr.name }) : S.managers[w.manager]); if (m && m.look) VIEW.mgrs.push({ look: m.look, side: it.m.a.includes(id) ? 'a' : 'b', name: m.name }); });
  VIEW.title = it.label || '';
  VIEW.intro = 2.4;
  VIEW.minutes = it.res.minutes || 10;
  SFX.play('bell', { times: 1 });
}
const speed = () => tune.matchViewSpeed * (VIEW.fast ? 3 : 1);
function animInfo(fam) { return (window.PIX && PIX.ANIMS && PIX.ANIMS[fam]) || { dur: 1.1, hitAt: 0.5, end: { a: 'stand', d: 'hurt' } }; }
function clampToRing(f) {
  const T = VIEW.ring.toScreen;
  const top = T(0.5, 0.06).y, bot = T(0.5, 0.94).y;
  f.y = clamp(f.y, top, bot);
  const v = (f.y - T(0.5, 0).y) / Math.max(1, T(0.5, 1).y - T(0.5, 0).y);
  const L = T(0.07, v).x, R = T(0.93, v).x;
  f.x = clamp(f.x, L, R);
}

function viewerUpdate(dt) {
  if (!VIEW.q) return;
  const it = VIEW.q[VIEW.i];
  dt *= speed();
  VIEW.impacts.forEach(p => p.t += dt); VIEW.impacts = VIEW.impacts.filter(p => p.t < 0.45);
  VIEW.dusts.forEach(p => p.t += dt); VIEW.dusts = VIEW.dusts.filter(p => p.t < 0.6);
  if (VIEW.shake > 0) VIEW.shake = Math.max(0, VIEW.shake - dt * 5);
  if (VIEW.flash > 0) VIEW.flash = Math.max(0, VIEW.flash - dt * 3);
  Object.values(VIEW.figs).forEach(f => { f.idleT = (f.idleT || 0) + dt; if (f.pose === 'stand' || f.pose === 'walk') f.frame = Math.floor(f.idleT * (f.pose === 'walk' ? 8 : 2)) % (f.pose === 'walk' ? 4 : 2); });
  if (VIEW.intro > 0) { VIEW.intro -= dt; return; }
  if (VIEW.done) { VIEW.over += dt; return; }
  const beats = it.res.beats;
  if (VIEW.beat < 0 || VIEW.phase === 'next') { nextBeat(it); return; }
  const b = beats[VIEW.beat]; if (!b) return;
  VIEW.bt += dt;
  if (VIEW.phase === 'approach') stepApproach(b, it);
  else if (VIEW.phase === 'anim') stepAnim(b, it);
  else if (VIEW.phase === 'hold') { if (VIEW.bt >= VIEW.holdFor) VIEW.phase = 'next'; }
  VIEW.excite += ((b.crowd || 0.3) * 0.75 - VIEW.excite) * Math.min(1, dt * 2);
}
function nextBeat(it) {
  VIEW.beat++;
  const b = it.res.beats[VIEW.beat];
  if (!b) { VIEW.done = true; VIEW.over = 0; SFX.crowd(0.25); return; }
  VIEW.text = b.text || ''; VIEW.textAt = state.t; VIEW.count = 0; VIEW.bt = 0;
  const att = VIEW.figs[b.att], def = VIEW.figs[b.def];
  // a run-in or save: the man comes from outside
  if (!att) { VIEW.figs[b.att] = { id: b.att, x: VIEW.ring.toScreen(0.03, 0.9).x, y: VIEW.ring.toScreen(0.03, 0.9).y, pose: 'run', frame: 0, facing: 1, bleed: 0 }; }
  const A = VIEW.figs[b.att], D = VIEW.figs[b.def] || A;
  const side = it.m.a.includes(b.att) ? 'a' : 'b';
  // the attacker becomes the legal man; the old one goes to the apron
  if (it.m.a.includes(b.att) || it.m.b.includes(b.att)) {
    if (VIEW.legal[side] !== b.att && b.phase !== 'angle') {
      const old = VIEW.figs[VIEW.legal[side]];
      if (old) { const p = VIEW.ring.toScreen(side === 'a' ? -0.06 : 1.06, side === 'a' ? 0.06 : 0.92); old.x = p.x; old.y = p.y; old.apron = true; old.pose = 'stand'; }
      VIEW.legal[side] = b.att; A.apron = false;
      const p = VIEW.ring.toScreen(side === 'a' ? 0.12 : 0.88, side === 'a' ? 0.2 : 0.8); A.x = p.x; A.y = p.y;
    }
  }
  if (D && D.apron && b.def !== b.att) { D.apron = false; const p = VIEW.ring.toScreen(side === 'a' ? 0.8 : 0.2, 0.5); D.x = p.x; D.y = p.y; }
  A.bleed = (b.bleed && b.bleed[b.att]) || A.bleed || 0;
  if (D) D.bleed = (b.bleed && b.bleed[b.def]) || D.bleed || 0;
  // a downed man gets up for standing offence
  if (b.def !== b.att && D && (D.pose === 'down' || D.pose === 'downfront' || D.pose === 'pinned' || D.pose === 'sit') && !/drop|stomp|cover|splash|legdrop|elbow|knee|top|moonsault|headbutt|choke|camel|crab|figure|chin|surf|scorp/.test(b.anim)) D.pose = 'kneel';
  if (b.anim === 'tag' || b.result === 'tag') { A.pose = 'tag'; VIEW.phase = 'hold'; VIEW.holdFor = 0.9; SFX.play('pop'); VIEW.flash = 1; return; }
  if (b.att === b.def) { A.pose = b.anim === 'refbump' ? 'stagger' : 'taunt'; VIEW.phase = 'anim'; VIEW.animStart = null; prepAnim(b, it); return; }
  // walk into range
  A.facing = D.x >= A.x ? 1 : -1; D.facing = -A.facing;
  const reach = (window.PIX && PIX.REACH) || 22;
  VIEW.goal = { x: D.x - A.facing * reach, y: D.y };
  clampToRing(VIEW.goal);
  const dist = Math.hypot(VIEW.goal.x - A.x, VIEW.goal.y - A.y);
  VIEW.approachDur = Math.min(0.7, dist / 90);
  VIEW.from = { x: A.x, y: A.y };
  VIEW.phase = dist > 3 ? 'approach' : 'anim';
  if (VIEW.phase === 'anim') prepAnim(b, it);
}
function stepApproach(b) {
  const A = VIEW.figs[b.att];
  const k = Math.min(1, VIEW.bt / Math.max(0.05, VIEW.approachDur));
  A.x = lerp(VIEW.from.x, VIEW.goal.x, k); A.y = lerp(VIEW.from.y, VIEW.goal.y, k); A.pose = 'walk';
  if (k >= 1) { VIEW.phase = 'anim'; VIEW.bt = 0; prepAnim(b); }
}
function prepAnim(b) {
  const A = VIEW.figs[b.att], D = VIEW.figs[b.def];
  const reach = (window.PIX && PIX.REACH) || 22;
  VIEW.base = { x: A.x, y: A.y, facing: A.facing || 1, dx: D && D !== A ? D.x : A.x + A.facing * reach, dy: D ? D.y : A.y };
  VIEW.info = animInfo(b.anim);
  VIEW.hitDone = false; VIEW.bt = 0;
  if (b.result === 'blade') { SFX.play('punch'); }
}
function stepAnim(b, it) {
  const A = VIEW.figs[b.att], D = VIEW.figs[b.def];
  const info = VIEW.info || animInfo(b.anim);
  const isCover = b.anim === 'cover' || b.result === 'pin' && b.anim === 'cover';
  const dur = isCover ? (b.result === 'pin' ? 2.2 : 1.9) : (info.dur || 1.1);
  const t = Math.min(1, VIEW.bt / dur);
  const fam = b.anim;
  const reach = (window.PIX && PIX.REACH) || 22;
  if (window.PIX && PIX.anim && A !== D && D) {
    const f = PIX.anim(fam, isCover ? Math.min(t * 1.6, 1) : t) || {};
    const B = VIEW.base, fc = B.facing;
    // PIX.anim: x offsets along the attack direction, face is ±1 relative to it, rot is in the body's own frame
    if (f.a) { A.x = B.x + fc * (f.a.x || 0); A.y = B.y + (f.a.y || 0); A.pose = f.a.pose || 'stand'; A.frame = f.a.frame || 0; A.rot = f.a.rot || 0; A.facing = fc * (f.a.face != null ? f.a.face : (f.a.flip ? -1 : 1)); A.prop = f.a.prop || propFor(b); }
    if (f.d) { D.x = B.x + fc * (reach + (f.d.x || 0)); D.y = B.y + (f.d.y || 0); D.pose = f.d.pose || 'hurt'; D.frame = f.d.frame || 0; D.rot = f.d.rot || 0; D.facing = fc * (f.d.face != null ? f.d.face : (f.d.flip ? 1 : -1)); if (f.d.blood != null) D.bleed = Math.max(D.bleed || 0, f.d.blood); }
    if (f.hit && !VIEW.hitDone) impact(b, f, D, A);
  } else {
    // no animation table: a simple lunge
    A.pose = t < 0.4 ? 'walk' : (b.pose || 'punch'); if (D && D !== A) D.pose = t > 0.5 ? 'hurt' : 'stand';
    if (t > 0.5 && !VIEW.hitDone && D !== A) impact(b, { sfx: 'punch' }, D, A);
  }
  if (A === D) { A.pose = b.anim === 'refbump' ? 'stagger' : 'taunt'; if (b.anim === 'refbump' && t > 0.4 && !VIEW.refDown) { VIEW.refDown = true; VIEW.ref.pose = 'ref_down'; SFX.play('thud'); VIEW.shake = 0.5; } }
  if (b.anim === 'refbump' && A !== D && t > 0.5 && !VIEW.refDown) { VIEW.refDown = true; VIEW.ref.pose = 'ref_down'; SFX.play('thud'); }
  // the referee's count
  if (isCover || b.result === 'kickout' || (b.result === 'pin' && b.anim === 'cover')) {
    if (!VIEW.refDown || b.fast) {
      VIEW.ref.x = lerp(VIEW.ref.x, D.x + 14, 0.2); VIEW.ref.y = lerp(VIEW.ref.y, D.y - 4, 0.2); VIEW.ref.pose = 'ref_count';
      const c = Math.floor((t - 0.35) / (b.fast ? 0.1 : 0.18)) + 1;
      const max = b.count || (b.result === 'pin' ? 3 : 2);
      if (t > 0.35 && c > VIEW.count && c <= max) { VIEW.count = c; SFX.play('count'); }
      if (b.result === 'kickout' && t > 0.9 && !b._ko) { b._ko = true; SFX.play('kickout'); SFX.play('pop'); D.pose = 'sit'; A.pose = 'kneel'; VIEW.ref.pose = 'ref_signal'; }
      if (b.result === 'pin' && VIEW.count >= 3 && !b._bell) { b._bell = true; SFX.play('bell', { times: 3 }); SFX.play('pop'); VIEW.flash = 1; }
    }
  }
  if (['submit', 'dq', 'countout', 'draw', 'escape', 'firstblood', 'bloodstop'].includes(b.result) && t > 0.75 && !b._bell) {
    b._bell = true; SFX.play('bell', { times: 3 }); SFX.play(b.result === 'draw' ? 'boo' : b.result === 'dq' ? 'gasp' : 'pop');
    if (VIEW.refDown && b.result !== 'dq') { VIEW.refDown = false; }
    VIEW.ref.pose = b.result === 'dq' ? 'ref_signal' : 'ref_signal';
  }
  if (b.result === 'blade' && t > 0.5 && !b._bl) { b._bl = true; SFX.play('gasp'); VIEW.flash = 0.4; }
  if (t >= 1) {
    const end = info.end || {};
    if (!isCover) { if (A !== D) { A.pose = end.a || 'stand'; if (D) D.pose = end.d || 'hurt'; } }
    A.rot = 0; if (D) D.rot = 0; A.prop = null;
    if (b.phase === 'finish' && it.res.winners.includes(b.att) && (b.result !== 'hit')) { A.pose = 'cheer'; VIEW.ref.pose = VIEW.refDown ? 'ref_down' : 'ref_raise'; }
    if (b.result === 'escape') { A.y -= 30; A.pose = 'cheer'; }
    clampToRing(A); if (D) clampToRing(D);
    VIEW.phase = 'hold'; VIEW.holdFor = b.phase === 'finish' && b.result !== 'hit' ? 1.6 : Math.max(0.25, (b.text || '').length * 0.018 - (VIEW.info ? VIEW.info.dur || 1 : 1) * 0.5); VIEW.bt = 0;
    if (!VIEW.refDown && VIEW.ref.pose !== 'ref_raise') { VIEW.ref.pose = 'stand'; }
  }
}
function propFor(b) { return /chair/.test(b.anim) ? 'chair' : /belt/.test(b.anim) ? 'belt' : /cane/.test(b.anim) ? 'cane' : /bottle/.test(b.anim) ? 'bottle' : /foreign/.test(b.anim) ? 'object' : null; }
function impact(b, f, D, A) {
  VIEW.hitDone = true;
  const big = /slam|suplex|pile|tomb|bomb|press|drop|splash|ddt|brain|german|chair|cage|post/.test(b.anim) || b.phase === 'finish';
  VIEW.impacts.push({ x: D.x + (A.facing || 1) * -2, y: D.y - 30, t: 0, size: big ? 2 : 1 });
  if (big) VIEW.dusts.push({ x: D.x, y: D.y, t: 0 });
  const s = f.sfx || (big ? 'slam' : 'punch');
  if (b.result === 'botch') SFX.play('thud'); else SFX.play(s === 'slam' && b.phase === 'finish' ? 'bodyslam_big' : s);
  if (/cage/.test(b.anim)) SFX.play('cage');
  if (/chair|belt|cane|bottle/.test(b.anim) && s !== 'chair') SFX.play('chair');
  VIEW.shake = Math.max(VIEW.shake, f.shake || (big ? 0.8 : 0.25));
  if (b.crowd > 0.95) SFX.play('pop'); else if ((b.phase === 'heat' || b.phase === 'cutoff') && chance(0.35)) SFX.play('boo');
  if (b.crowd > 1.05) { VIEW.flash = Math.max(VIEW.flash, 0.5); SFX.play('flash'); }
  if (D.bleed > 0 && VIEW.blood.length < 40) VIEW.blood.push(screenToMat(D.x + irnd(-6, 6), D.y + irnd(-2, 3), D.bleed));
}

function screenToMat(x, y, n) {
  const T = VIEW.ring.toScreen, y0 = T(0.5, 0).y, y1 = T(0.5, 1).y;
  const v = clamp((y - y0) / Math.max(1, y1 - y0), 0, 1), L = T(0, v).x, R = T(1, v).x;
  return { u: clamp((x - L) / Math.max(1, R - L), 0, 1), v, n };
}
function viewerDraw() {
  const it = VIEW.q && VIEW.q[VIEW.i]; if (!it) return;
  const t = state.t;
  px.save();
  if (VIEW.shake > 0) px.translate(Math.round((Math.random() - 0.5) * 4 * VIEW.shake), Math.round((Math.random() - 0.5) * 3 * VIEW.shake)); // cosmetic only
  if (!hasPIX()) { px.fillStyle = '#102040'; px.fillRect(0, 0, PXW, PXH); px.restore(); blitPixels(); drawMatchHUDFallback(it); return; }
  const promoName = S.seat === 'promoter' ? S.promo.name : S.promo.name;
  const initials = promoName.split(/\s+/).map(s => s[0]).join('').slice(0, 4);
  const geo = PIX.stage(px, { tier: VIEW.show.tier != null ? VIEW.show.tier : 3, t, excite: clamp(VIEW.excite, 0, 1), cage: !!it.res.cage, logo: { text: initials, color: S.promo.color || '#f0c020', color2: '#ffffff' },
    apron: promoName.toUpperCase(), blood: VIEW.blood });
  VIEW.ring = geo;
  // managers on the floor
  // everyone in the ring, back to front
  const ents = Object.values(VIEW.figs).map(f => ({ f, y: f.y })).concat([{ ref: true, y: VIEW.ref.y }]);
  ents.sort((a, b) => a.y - b.y || (a.ref ? -1 : 1));
  ents.forEach(e => {
    if (e.ref) { PIX.drawSprite(px, PIX.REF_LOOK || { gear: 'striped', body: 'lean', skin: '#e0a878', hair: 'short', hairColor: '#202020' }, VIEW.ref.pose, Math.round(VIEW.ref.x), Math.round(VIEW.ref.y), { facing: VIEW.ref.facing || 1, frame: Math.floor(t * 3) % 2, lookId: 'ref' }); return; }
    const f = e.f, w = S.wrestlers[f.id]; if (!w) return;
    PIX.drawSprite(px, w.look, f.pose || 'stand', Math.round(f.x), Math.round(f.y), { facing: f.facing || 1, frame: f.frame || 0, rot: f.rot || 0, blood: f.bleed || 0, prop: f.prop || null, lookId: f.id });
  });
  geo.front && geo.front(px);
  // managers on the floor outside the near apron: only their top half shows, in front of the ropes
  VIEW.mgrs.forEach((m, k) => PIX.drawSprite(px, m.look, VIEW.excite > 0.7 ? 'cheer' : 'point', m.side === 'a' ? 40 + k * 34 : PXW - 40 - k * 34, PXH + 44, { facing: m.side === 'a' ? 1 : -1, frame: Math.floor(t * 2) % 2 }));
  VIEW.dusts.forEach(d => PIX.dust && PIX.dust(px, Math.round(d.x), Math.round(d.y), d.t));
  VIEW.impacts.forEach(p => PIX.impact && PIX.impact(px, Math.round(p.x), Math.round(p.y), p.t, p.size));
  px.restore();
  if (VIEW.flash > 0) { px.fillStyle = `rgba(255,255,255,${VIEW.flash * 0.3})`; px.fillRect(0, 0, PXW, PXH); }
  drawMatchHUD(it);
  blitPixels();
}
function hpAt(it) { const b = it.res.beats[Math.max(0, VIEW.beat)]; return VIEW.beat < 0 || !b || !b.hp ? { a: 100, b: 100 } : b.hp; }
function drawMatchHUD(it) {
  const hp = hpAt(it);
  const nm = side => it.m[side].map(id => S.wrestlers[id] ? S.wrestlers[id].name.replace(/"[^"]*"\s*/, '') : '?').join(' & ');
  const lead = side => S.wrestlers[it.m[side][0]];
  const elapsed = VIEW.done ? VIEW.minutes : Math.round(VIEW.minutes * Math.max(0, VIEW.beat) / Math.max(1, it.res.beats.length));
  if (PIX.hud) PIX.hud(px, { a: { name: nm('a'), look: lead('a').look, hp: hp.a, bleed: VIEW.figs[it.m.a[0]] ? VIEW.figs[it.m.a[0]].bleed : 0 }, b: { name: nm('b'), look: lead('b').look, hp: hp.b, bleed: VIEW.figs[it.m.b[0]] ? VIEW.figs[it.m.b[0]].bleed : 0 },
    crowd: clamp(VIEW.excite, 0, 1), label: VIEW.title || '', timer: `${String(elapsed).padStart(2, '0')}:${String((VIEW.beat * 17) % 60).padStart(2, '0')}` });
  // commentary
  const ph = (it.res.beats[VIEW.beat] || {}).phase || 'intro';
  const line = `${ph.toUpperCase()}: ${VIEW.text || `${nm('a')} vs ${nm('b')}`}`;
  // the ticker holds a new line still for a moment, then scrolls it if it is too long to fit
  if (PIX.ticker) PIX.ticker(px, pxSafe(line), Math.max(0, state.t - (VIEW.textAt || 0) - 0.9) + (PXW - 50) / 48);
  else { if (PIX.panel) PIX.panel(px, 3, PXH - 31, PXW - 6, 29); pxText(ph.toUpperCase(), 8, PXH - 28, '#ffd040'); wrapPx(VIEW.text || '', 8, PXH - 19, PXW - 16, '#ffffff', 2); }
  if (VIEW.intro > 0) {
    const iy = Math.round(PXH * 0.36);
    px.fillStyle = 'rgba(0,0,0,0.65)'; px.fillRect(0, iy, PXW, 64);
    if (PIX.portrait) { px.drawImage(PIX.portrait(lead('a').look, 'angry', 48), 30, iy + 8); px.drawImage(PIX.portrait(lead('b').look, 'angry', 48), PXW - 78, iy + 8); }
    pxText(nm('a'), PXW / 2, iy + 8, '#ff7050', 'center', 1);
    pxText('VS', PXW / 2, iy + 22, '#ffd040', 'center', 2);
    pxText(nm('b'), PXW / 2, iy + 42, '#60b0ff', 'center', 1);
    if (it.m.stip && it.m.stip !== 'none') pxText(STIPS[it.m.stip].name.toUpperCase(), PXW / 2, iy + 53, '#ffffff', 'center', 1);
  }
  if (VIEW.count > 0 && !VIEW.done) pxText(String(VIEW.count), PXW / 2, Math.round(PXH * 0.36), '#ffffff', 'center', 2);
  if (VIEW.done) {
    const r = it.res;
    const by = Math.round(PXH * 0.22), bx = Math.round(PXW * 0.16);
    px.save(); px.translate(0, by - 40);
    px.fillStyle = 'rgba(0,0,0,0.75)'; px.fillRect(bx, 40, PXW - 2 * bx, 92);
    if (PIX.panel) PIX.panel(px, bx, 40, PXW - 2 * bx, 92);
    pxText(r.winners.length ? `${r.winners.map(id => S.wrestlers[id].name.replace(/"[^"]*"\s*/, '')).join(' & ')} WINS` : 'NO CONTEST', PXW / 2, 48, '#ffd040', 'center', 1);
    pxText(`${FINISHES[r.finish].name} · ${r.minutes} min`, PXW / 2, 60, '#ffffff', 'center', 1);
    let stars = ''; for (let i = 0; i < 5; i++) stars += i < Math.round(r.stars) ? '★' : '·';
    pxText(stars + `  ${r.stars.toFixed(2)}`, PXW / 2, 74, '#ffd040', 'center', 2);
    const bl = Object.keys(r.bled || {}).length;
    pxText(`Crowd ${Math.round(r.crowd * 100)}%${r.botches ? ` · ${r.botches} botch` : ''}${bl ? ' · BLOOD' : ''}${r.cage ? ' · CAGE' : ''}`, PXW / 2, 94, '#dddddd', 'center', 1);
    if (r.notes.length) pxText(r.notes[0].slice(0, 46), PXW / 2, 104, '#ff9080', 'center', 1);
    pxText(VIEW.i < VIEW.q.length - 1 ? 'SPACE: NEXT MATCH' : 'SPACE: RESULTS', PXW / 2, 120, '#ffffff', 'center', 1);
    px.restore();
  } else pxText('SPACE next  F fast  S skip', PXW - 6, PXH - 22, '#c0c0c0', 'right', 1);
}
const pxSafe = s => String(s).replace(/[·•]/g, '-').replace(/[—–]/g, '-').replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/…/g, '...');
function pxText(s, x, y, color, align, scale) {
  s = pxSafe(s);
  if (window.PIX && PIX.text) return PIX.text(px, String(s), Math.round(x), Math.round(y), { color, align: align || 'left', scale: scale || 1, shadow: '#000000' });
  px.fillStyle = color; px.font = `${7 * (scale || 1)}px monospace`; px.textAlign = align || 'left'; px.textBaseline = 'top'; px.fillText(String(s), x, y);
}
function wrapPx(s, x, y, maxW, color, maxLines) {
  const words = String(s).split(' '); let line = '', yy = y, n = 0;
  const width = t => (window.PIX && PIX.textWidth) ? PIX.textWidth(pxSafe(t), 1) : t.length * 6;
  for (const w of words) {
    const t2 = line ? line + ' ' + w : w;
    if (width(t2) > maxW && line) { pxText(line, x, yy, color); line = w; yy += 9; if (++n >= maxLines) return; } else line = t2;
  }
  if (line && n < maxLines) pxText(line, x, yy, color);
}
function drawMatchHUDFallback(it) { text('Loading pixel art...', W / 2, H / 2, 24, '#fff'); }
function viewerKey(code) {
  if (!VIEW.q) return;
  if (code === 'KeyF') VIEW.fast = !VIEW.fast;
  if (code === 'KeyS' || code === 'Escape') { VIEW.i = VIEW.q.length - 1; VIEW.done = true; endViewer(); return; }
  if (code === 'Space' || code === 'Enter') {
    if (VIEW.intro > 0) { VIEW.intro = 0; return; }
    if (VIEW.done) { if (VIEW.i < VIEW.q.length - 1) { VIEW.i++; startMatchView(); } else endViewer(); }
    else { VIEW.phase = 'next'; Object.values(VIEW.figs).forEach(f => { f.rot = 0; }); }
  }
}
function endViewer() { const cb = VIEW.onEnd; VIEW.q = null; SFX.crowd(0); if (cb) cb(); }
