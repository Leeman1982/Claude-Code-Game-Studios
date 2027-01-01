// PROTOTYPE - NOT FOR PRODUCTION
// Question: Is booking a card and watching it play out deep enough for a full season?
// The match viewer v3: plays a simulated match beat by beat in a 427×240 buffer shown at ×3.
// Every move is a two-man clip (PIX.clipAt) drawn from the wrestlers' own sprite sheets.
'use strict';

const PXW = 427, PXH = 240, PXS = 3; // native arcade-height buffer, blitted ×3
const PXC = document.createElement('canvas'); PXC.width = PXW; PXC.height = PXH;
const px = PXC.getContext('2d'); px.imageSmoothingEnabled = false;
function blitPixels() { ctx.imageSmoothingEnabled = false; ctx.drawImage(PXC, 0, 0, PXW, PXH, 0, 0, PXW * PXS, PXH * PXS); }
const hasPIX = () => !!(window.PIX && PIX.sprite && PIX.stage);
const lvlOf = p => /^down$|pinned/.test(p) ? 'down' : p === 'downfront' || p === 'cover' ? 'front' : p === 'sit' ? 'sit' : /kneel|kneeb|bladed/.test(p) ? 'kneel' : 'up';
const frameLvl = f => /^(down|bump|flat|pinned|roll1)/.test(f) ? 'down' : /^front/.test(f) ? 'front' : /^sit/.test(f) ? 'sit' : 'up';
// drawings that carry a man from one position to another between moves
const CHANGE = { 'down>up': ['sit1', 'kneel1', 'crouch'], 'front>up': ['getA', 'kneel1', 'crouch'], 'sit>up': ['kneel1', 'crouch'], 'kneel>up': ['crouch'], 'up>down': ['hitHi2', 'fall1', 'fall2', 'fall3', 'bump'], 'kneel>down': ['fall2', 'bump'], 'sit>down': ['bump'], 'front>down': ['downhurt'],
  'up>front': ['bentL', 'kneeb', 'getA'], 'kneel>front': ['getA'], 'down>front': ['downhurt'], 'sit>front': ['kneeb', 'getA'], 'up>sit': ['hitHi2', 'fall1', 'fall2', 'bump'], 'kneel>sit': ['kneeb'], 'down>sit': ['downhurt'], 'front>sit': ['getA', 'kneeb'] };
const AERIAL = /^(top|moonsault|missile|divingheadbutt)/, EDGE = /^(postslam|railthrow|cageram|corner.*|tenpunch)$/, CORNER = /^(postslam|corner.*|tenpunch)$/;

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
  const put = (id, u, v, facing, apron) => { const p = T(u, v); VIEW.figs[id] = { id, x: p.x, y: p.y, pose: 'stand', frame: null, lift: 0, facing, apron: !!apron, bleed: 0, poseT: 0 }; };
  it.m.a.forEach((id, k) => put(id, k ? -0.07 : 0.33, k ? 0.3 : 0.56, 1, k > 0));
  // partners wait on the apron; in a battle royal the rest hang on all around the ring until their turn
  it.m.b.forEach((id, k) => { const left = k > 0 && k % 2 === 0; put(id, !k ? 0.67 : left ? -0.07 : 1.07, k ? 0.3 + Math.floor((k - 1) / 2) * 0.17 : 0.5, left ? 1 : -1, k > 0); const f = VIEW.figs[id]; f.x = clamp(f.x, 12, PXW - 12); });
  VIEW.legal = { a: it.m.a[0], b: it.m.b[0] };
  const rp = T(0.5, 0.28); VIEW.ref = { x: rp.x, y: rp.y, pose: 'stand', facing: 1, poseT: 0 };
  VIEW.mgrs = [];
  it.m.a.concat(it.m.b).forEach(id => { const w = S.wrestlers[id]; const m = w && w.manager && (w.manager === 'me' ? (S.mgr && { look: S.mgr.look, name: S.mgr.name }) : S.managers[w.manager]); if (m && m.look) VIEW.mgrs.push({ look: m.look, side: it.m.a.includes(id) ? 'a' : 'b', name: m.name }); });
  // load both corners' sheets before the bell
  VIEW.loading = true; const my = it;
  PIX.load(it.m.a.concat(it.m.b).map(id => S.wrestlers[id] && S.wrestlers[id].look).concat(VIEW.mgrs.map(m => m.look), [PIX.REF_LOOK])).then(() => { if (VIEW.q && VIEW.q[VIEW.i] === my) VIEW.loading = false; });
  VIEW.stop = 0; VIEW.title = it.label || '';
  VIEW.intro = 2.4;
  VIEW.minutes = it.res.minutes || 10;
  SFX.play('bell', { times: 1 });
}
const speed = () => tune.matchViewSpeed * (VIEW.fast ? 3 : 1);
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
  if (VIEW.pull && (VIEW.pull.t += dt) > 1) VIEW.pull = null;
  VIEW.dusts.forEach(p => p.t += dt); VIEW.dusts = VIEW.dusts.filter(p => p.t < 0.6);
  if (VIEW.shake > 0) VIEW.shake = Math.max(0, VIEW.shake - dt * 5);
  if (VIEW.flash > 0) VIEW.flash = Math.max(0, VIEW.flash - dt * 3);
  // the camera tilts up when a lift or a dive would go behind the score panel
  let top = 99; if (VIEW.phase === 'anim') for (const f of Object.values(VIEW.figs)) if (f.frame && S.wrestlers[f.id]) top = Math.min(top, f.y - (f.lift || 0) - PIX.frameTop(S.wrestlers[f.id].look, f.frame));
  const pan = top < 24 ? clamp(42 - top, 0, 64) : 0; VIEW.pan = (VIEW.pan || 0) + (pan - (VIEW.pan || 0)) * Math.min(1, dt * 7); if (!pan && VIEW.pan < 0.5) VIEW.pan = 0;
  if (VIEW.stop > 0) { VIEW.stop -= dt; return; }   // the hit freezes both men for a moment
  Object.values(VIEW.figs).forEach(f => { f.poseT = (f.poseT || 0) + dt; });
  stepRef(dt);
  if (VIEW.loading) return;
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
function setPose(f, pose) { if (f.pose !== pose || f.frame) f.poseT = 0; f.pose = pose; f.frame = null; f.lift = 0; }
/** The referee circles behind the action, drops to count, and stays down after a bump. */
function stepRef(dt) {
  const R = VIEW.ref; R.poseT = (R.poseT || 0) + dt;
  if (VIEW.refDown) { R.pose = 'ref_down'; return; }
  if (R.goal) { const dx = R.goal.x - R.x, dy = R.goal.y - R.y, d = Math.hypot(dx, dy), v = R.goal.fast ? 190 : 70; if (d > 3) { const k = Math.min(1, v * dt / d); R.x += dx * k; R.y += dy * k; if (Math.abs(dx) > 2) R.facing = Math.sign(dx); R.pose = R.goal.fast ? 'run' : 'walk'; return; } R.facing = R.goal.facing || R.facing; R.pose = R.goal.pose || 'stand'; if (R.goal.keep) return; R.goal = null; return; }
  if (['walk', 'run'].includes(R.pose)) R.pose = 'stand';
  const L = [VIEW.figs[VIEW.legal.a], VIEW.figs[VIEW.legal.b]]; if (!L[0] || !L[1] || VIEW.done || R.pose !== 'stand') return;
  const mx = (L[0].x + L[1].x) / 2, T = VIEW.ring.toScreen, side = mx > PXW / 2 ? -1 : 1, x = clamp(mx + side * 92, T(0.12, 0.2).x, T(0.88, 0.2).x), y = T(0.5, 0.16).y;
  if (Math.hypot(x - R.x, y - R.y) > 46) R.goal = { x, y, facing: -side };
}
function nextBeat(it) {
  VIEW.beat++;
  const b = it.res.beats[VIEW.beat];
  if (!b) { VIEW.done = true; VIEW.over = 0; SFX.crowd(0.25); return; }
  VIEW.text = b.text || ''; VIEW.textAt = state.t; VIEW.count = 0; VIEW.bt = 0;
  const T = VIEW.ring.toScreen;
  // a run-in or save: the man comes from outside
  if (!VIEW.figs[b.att]) { const p = T(0.03, 0.9); VIEW.figs[b.att] = { id: b.att, x: p.x, y: p.y, pose: 'run', frame: null, lift: 0, facing: 1, bleed: 0, poseT: 0 }; }
  const A = VIEW.figs[b.att], D = VIEW.figs[b.def] || A;
  if (S.wrestlers[b.att]) PIX.load([S.wrestlers[b.att].look]);
  const side = it.m.a.includes(b.att) ? 'a' : 'b';
  // the attacker becomes the legal man; the old one goes to the apron
  if (it.m.a.includes(b.att) || it.m.b.includes(b.att)) {
    if (VIEW.legal[side] !== b.att && b.phase !== 'angle') {
      const old = VIEW.figs[VIEW.legal[side]];
      if (old) { const p = T(side === 'a' ? -0.07 : 1.07, 0.3); old.x = p.x; old.y = p.y; old.apron = true; old.facing = side === 'a' ? 1 : -1; setPose(old, 'stand'); }
      VIEW.legal[side] = b.att; A.apron = false;
      const p = T(side === 'a' ? 0.12 : 0.88, side === 'a' ? 0.2 : 0.8); A.x = p.x; A.y = p.y; setPose(A, 'stand');
    }
  }
  if (D && D.apron && b.def !== b.att) { D.apron = false; const p = T(side === 'a' ? 0.8 : 0.2, 0.5); D.x = p.x; D.y = p.y; }
  A.bleed = (b.bleed && b.bleed[b.att]) || A.bleed || 0;
  if (D) D.bleed = (b.bleed && b.bleed[b.def]) || D.bleed || 0;
  if (b.anim === 'tag' || b.result === 'tag') { setPose(A, 'tag'); VIEW.phase = 'hold'; VIEW.holdFor = b.quiet ? 0.5 : 0.9; if (!b.quiet) { SFX.play('pop'); VIEW.flash = 1; } return; }
  if (b.revive && VIEW.refDown) { VIEW.refDown = false; VIEW.ref.pose = 'stand'; }      // he crawls back just in time to count
  VIEW.hitN = 0; VIEW.info = PIX.clip(b.anim);
  if (A === D) { VIEW.solo = true; VIEW.phase = 'anim'; setPose(A, b.anim === 'refbump' ? 'stagger' : 'taunt'); return; }
  VIEW.solo = false; stage2(b, A, D);
}
/** Works out where both men must be for the move, and how each gets there. */
function stage2(b, A, D) {
  const c = VIEW.info, T = VIEW.ring.toScreen, a0 = c.a[0], d0 = c.d[0], need = frameLvl(d0[1]), from = lvlOf(D.pose), aFrom = lvlOf(A.pose), y0 = T(0.5, 0).y, y1 = T(0.5, 1).y;
  let fc = D.x >= A.x ? 1 : -1;
  if (need !== 'up' && from !== 'up' && from !== 'kneel') fc = d0[4] ? D.facing : -D.facing;     // a man on the mat decides which side you come from
  if (CORNER.test(b.anim) && VIEW.q[VIEW.i].m.type === 'tag') fc = 1;      // a partner stands on the apron at the other far corner
  const span = PIX.clipSpan(b.anim); let y = clamp(D.y, y0 + (y1 - y0) * 0.24, y0 + (y1 - y0) * 0.86);
  if (/^cage(climb|escape)/.test(b.anim)) y = y0 + 6;
  if (CORNER.test(b.anim)) y = y0 + 9;                      // the turnbuckles are in the far corners
  const v = (y - y0) / (y1 - y0), L = T(0.03, v).x + 2, R = T(0.97, v).x - 2;
  let base = D.x - fc * d0[2];                            // attacker's origin so that D does not have to move
  if (AERIAL.test(b.anim)) { base = clamp(D.x, L + 70, R - 40) - fc * d0[2]; if (fc < 0) base = clamp(D.x, L + 40, R - 70) - fc * d0[2]; }
  else {
    if (CORNER.test(b.anim)) base = VIEW.ring.edgeX(y0, fc) - fc * (tune.cornerGap + Math.max(...c.d.map(k => k[2])));      // his back against the pads
    else if (EDGE.test(b.anim)) base = fc > 0 ? R - 8 - span.hi : L + 8 + span.hi;
    const lo = Math.min(base + fc * span.lo, base + fc * span.hi), hi = Math.max(base + fc * span.lo, base + fc * span.hi);
    if (!CORNER.test(b.anim) && hi - lo < R - L) { if (lo < L) base += L - lo; else if (hi > R) base -= hi - R; }
  }
  VIEW.whip = null;
  if (b.anim === 'irishwhip') {                            // he runs until his back is on the ropes, however far that is
    const rope = VIEW.ring.edgeX(y, fc) - fc * tune.ropeBack, far = clamp((rope - base) * fc, 130, 250); base = rope - fc * far;
    const last = c.d.find(k => k[1] === 'ropeD'), nb = VIEW.q[VIEW.i].res.beats[VIEW.beat + 1];
    const chain = !!nb && nb.att === b.att && nb.def === b.def && nb.anim !== 'irishwhip' && frameLvl(PIX.clip(nb.anim).d[0][1]) === 'up', run = (far - last[2]) / tune.runSpeed + 0.45;
    // real seconds for each part of the clip: whip, run out, lean on the ropes, run back
    VIEW.whip = { far, x0: 36, x1: last[2], chain, at: 0, parts: [[0, 0.18, 0.42], [0.18, 0.54, run], [0.54, 0.62, 0.24], [0.62, chain ? 0.74 : 1, chain ? run * 0.55 : run + 0.15]] };
  }
  VIEW.base = { x: base, y, fc }; VIEW.corner = null;
  let ax = base + fc * a0[2], ay = y;
  if (AERIAL.test(b.anim)) { const p = VIEW.ring.post(-fc); VIEW.corner = { x: p.x + fc * 3, y: p.y }; p.x = VIEW.corner.x; ax = p.x; ay = p.y; }
  const dx = base + fc * d0[2];
  const chg = (f, a, z) => a === z ? [] : CHANGE[a + '>' + z] || [];
  const plan = (f, x, yy, seq, face) => { const dist = Math.hypot(x - f.x, yy - f.y); return { x0: f.x, y0: f.y, x, y: yy, seq, st: seq.length * 0.085, wt: dist < 3 ? 0 : Math.min(1.15, dist / (dist > 90 ? 185 : 115)), run: dist > 90 || f.pose === 'run', face, dist }; };
  VIEW.pa = plan(A, ax, ay, chg(A, aFrom, 'up'), a0[4] ? -fc : fc);
  VIEW.pd = plan(D, dx, y, chg(D, from, need), d0[4] ? fc : -fc);
  if (need !== 'up') VIEW.pd.slide = true; else if (VIEW.pd.dist > 3) VIEW.pd.wt = Math.max(VIEW.pd.wt, Math.min(0.5, VIEW.pd.dist / 80));
  VIEW.approachDur = Math.max(VIEW.pa.st + VIEW.pa.wt, VIEW.pd.st + VIEW.pd.wt);
  VIEW.pdNeed = need; VIEW.phase = VIEW.approachDur > 0.02 ? 'approach' : 'anim';
}
function stepApproach(b) {
  const A = VIEW.figs[b.att], D = VIEW.figs[b.def], t = VIEW.bt;
  const go = (f, p, rest) => {
    if (t < p.st) { const i = Math.min(p.seq.length - 1, Math.floor(t / 0.085)); f.frame = p.seq[i]; f.lift = 0; return; }
    const k = p.wt ? clamp((t - p.st) / p.wt, 0, 1) : 1; f.x = lerp(p.x0, p.x, k); f.y = lerp(p.y0, p.y, k);
    if (k < 1 && !p.slide) { if (f.pose !== (p.run ? 'run' : 'walk') || f.frame) setPose(f, p.run ? 'run' : 'walk'); if (Math.abs(p.x - p.x0) > 4) f.facing = Math.sign(p.x - p.x0); }
    else { f.facing = p.face; if (f.pose !== rest || f.frame) setPose(f, rest); }
  };
  go(A, VIEW.pa, 'stand'); go(D, VIEW.pd, VIEW.pdNeed === 'down' ? 'down' : VIEW.pdNeed === 'front' ? 'downfront' : VIEW.pdNeed === 'sit' ? 'sit' : lvlOf(D.pose) === 'up' && /hurt|stagger/.test(D.pose) && !VIEW.pd.wt ? D.pose : 'stand');
  if (t >= VIEW.approachDur) { A.x = VIEW.pa.x; A.y = VIEW.pa.y; D.x = VIEW.pd.x; D.y = VIEW.pd.y; VIEW.phase = 'anim'; VIEW.bt = 0; }
}
function stepAnim(b, it) {
  const A = VIEW.figs[b.att], D = VIEW.figs[b.def] || A, info = VIEW.info, R = VIEW.ref;
  const isCover = b.anim === 'cover', rolls = /^(rollup|schoolboy|sunsetflip)$/.test(b.anim);
  const dur = isCover ? (b.result === 'pin' ? 2.4 : 2.0) : info.dur, wp = !VIEW.solo && VIEW.whip;
  let t = Math.min(1, VIEW.bt / dur), over = t >= 1;
  if (wp) { let s = VIEW.bt; over = true; for (const [a, z, sec] of wp.parts) { if (s < sec) { t = lerp(a, z, s / sec); over = false; break; } s -= sec; t = z; } }
  if (!VIEW.solo) {
    const f = PIX.clipAt(b.anim, t), B = VIEW.base, fc = B.fc;
    if (wp) {
      if (f.d.x > wp.x0) f.d.x = wp.x0 + (f.d.x - wp.x0) * (wp.far - wp.x0) / (wp.x1 - wp.x0);
      if (/^run/.test(f.d.frame)) f.d.frame = PIX.loopFrame(S.wrestlers[D.id].look, 'run', VIEW.bt);
      if (t >= 0.54 && !wp.hit) { wp.hit = state.t; VIEW.pull = { side: fc, k: VIEW.ring.depth(B.y), t: 0 }; }
    }
    A.frame = f.a.frame; D.frame = f.d.frame; A.facing = f.a.away ? -fc : fc; D.facing = f.d.away ? fc : -fc;
    A.x = B.x + fc * f.a.x; A.lift = Math.round(f.a.y); D.x = B.x + fc * f.d.x; D.lift = Math.round(f.d.y); A.y = D.y = B.y;
    if (VIEW.corner) {                                     // off the top rope: fly from the real corner post to wherever he lies
      const x0 = info.a[0][2], perch = info.a.filter(k => /^perch/.test(k[1])).pop() || info.a[0], hit = info.hits[0], land = PIX.clipAt(b.anim, hit).a.x, k = clamp((t - perch[0]) / (hit - perch[0]), 0, 1), q = x => VIEW.corner.x + (B.x + fc * land - VIEW.corner.x) * k;
      if (t < hit) { A.x = q(); A.y = lerp(VIEW.corner.y, B.y, k); A.lift += Math.round((VIEW.ring.postUp - perch[3]) * (t < perch[0] ? A.lift / perch[3] : 1 - k)); }      // the clip's perch is raised to this ring's top rope
    }
    if (b.anim === 'cageescape') A.lift = Math.round(A.lift * 1.15);
    if (f.blood) D.bleed = Math.max(D.bleed || 0, f.blood);
    while (VIEW.hitN < info.hits.length && t >= info.hits[VIEW.hitN] && !isCover) { impact(b, info, D, A, VIEW.hitN); VIEW.hitN++; }
  }
  if (b.anim === 'refbump' && t > 0.45 && !VIEW.refDown) { VIEW.refDown = true; R.pose = 'ref_down'; R.poseT = 0; SFX.play('thud'); VIEW.shake = 0.5; }
  // the referee's count
  if (isCover || b.result === 'kickout' || (rolls && b.result === 'pin')) {
    if (!VIEW.refDown || b.fast) {
      const dir = D.x > PXW / 2 ? -1 : 1; R.goal = { x: D.x + dir * 74, y: D.y - 5, fast: true, facing: -dir, pose: 'ref_count', keep: true };
      const from = rolls ? 0.58 : 0.36, c = Math.floor((t - from) / (b.fast ? 0.1 : rolls ? 0.14 : 0.19)) + 1, max = b.count || (b.result === 'pin' ? 3 : 2);
      if (t > from && c > VIEW.count && c <= max) { VIEW.count = c; SFX.play('count'); VIEW.shake = Math.max(VIEW.shake, 0.12); }
      if (b.result === 'kickout' && t > 0.94 && !b._ko) { b._ko = true; SFX.play('kickout'); SFX.play('pop'); }
      if (b.result === 'pin' && VIEW.count >= 3 && !b._bell) { b._bell = true; SFX.play('bell', { times: 3 }); SFX.play('pop'); VIEW.flash = 1; }
    }
  }
  if (['submit', 'dq', 'countout', 'draw', 'escape', 'firstblood', 'bloodstop'].includes(b.result) && t > 0.75 && !b._bell) {
    b._bell = true; SFX.play('bell', { times: 3 }); SFX.play(b.result === 'draw' ? 'boo' : b.result === 'dq' ? 'gasp' : 'pop');
    if (VIEW.refDown && b.result !== 'dq') VIEW.refDown = false;
    R.goal = null; R.pose = 'ref_signal';
  }
  if (b.result === 'blade' && t > 0.5 && !b._bl) { b._bl = true; SFX.play('gasp'); VIEW.flash = 0.4; }
  if (over && wp && wp.chain) { A.lift = D.lift = 0; setPose(A, 'stand'); setPose(D, 'run'); VIEW.phase = 'next'; return; }      // he comes off the ropes straight into the next move
  if (over) {
    const end = info.end || {}, won = b.phase === 'finish' && it.res.winners.includes(b.att) && b.result !== 'hit';
    A.lift = D.lift = 0;
    if (!VIEW.solo) {
      if (b.result === 'kickout') { A.x -= A.facing * 14; setPose(A, 'kneel'); setPose(D, 'sit'); }
      else if (b.anim === 'cageescape') { A.lift = 124; }
      else { setPose(A, isCover && !won ? 'kneel' : end.a || 'stand'); setPose(D, end.d || 'hurt'); }
    } else setPose(A, 'stand');
    if (!VIEW.refDown) { R.goal = null; if (R.pose !== 'ref_signal') R.pose = 'stand'; }
    if (won) {
      const keep = A.lift; if (!keep) { if (lvlOf(end.a || '') !== 'up') A.x -= A.facing * 30; clampToRing(A); setPose(A, 'cheer'); } else { A.pose = 'cheer'; A.frame = null; A.lift = keep; }
      if (!VIEW.refDown) { R.goal = null; R.x = A.x - (A.x > PXW / 2 ? 1 : -1) * 52; R.y = A.y - 4; R.facing = A.x > R.x ? 1 : -1; R.pose = 'ref_raise'; }
    }
    if (!A.lift) clampToRing(A); clampToRing(D);
    VIEW.phase = 'hold'; VIEW.holdFor = b.phase === 'finish' && b.result !== 'hit' ? 1.8 : Math.max(0.12, (b.text || '').length * 0.016 - dur * 0.7); VIEW.bt = 0;
  }
}
function impact(b, f, D, A, n) {
  const big = /slam|suplex|pile|tomb|bomb|press|drop|splash|ddt|brain|german|chair|cage|post/.test(b.anim) && !/thud/.test(f.sfx || '');
  const low = /^(down|bump|crump|front|inv|flat|gerD|fall3|splashG|drape)/.test(D.frame || ''), hold = f.sfx === 'thud' && !/stomp|drop/.test(b.anim);
  if (!hold && b.anim !== 'irishwhip') VIEW.impacts.push({ x: D.x - VIEW.base.fc * (low ? 0 : 14), y: D.y - (low ? 10 : /kick|knee|lowblow|stomp/.test(b.anim) ? 46 : 74) - (low ? 0 : D.lift || 0), t: 0, size: big ? 2 : 1 });
  VIEW.stop = hold || b.anim === 'irishwhip' ? 0 : big ? 0.09 : 0.05;
  if (big && low) VIEW.dusts.push({ x: D.x, y: D.y, t: 0 });
  const s = f.sfx || (big ? 'slam' : 'punch');
  if (b.result === 'botch') SFX.play('thud'); else if (s !== 'count') SFX.play(s === 'slam' && b.phase === 'finish' ? 'bodyslam_big' : s);
  if (/cage/.test(b.anim)) SFX.play('cage');
  if (/chair|belt|cane|bottle/.test(b.anim) && s !== 'chair') SFX.play('chair');
  VIEW.shake = Math.max(VIEW.shake, f.shake || (big ? 0.8 : 0.25));
  if (b.crowd > 0.95) SFX.play('pop'); else if ((b.phase === 'heat' || b.phase === 'cutoff') && Math.random() < 0.35) SFX.play('boo');      // looks and sounds only: never the game's own random numbers, or watching a match would change the career
  if (b.crowd > 1.05) { VIEW.flash = Math.max(VIEW.flash, 0.5); SFX.play('flash'); }
  if (D.bleed > 0 && VIEW.blood.length < 40) VIEW.blood.push(screenToMat(D.x + Math.round(Math.random() * 12 - 6), D.y + Math.round(Math.random() * 5 - 2), D.bleed));
}

function screenToMat(x, y, n) {
  const T = VIEW.ring.toScreen, y0 = T(0.5, 0).y, y1 = T(0.5, 1).y;
  const v = clamp((y - y0) / Math.max(1, y1 - y0), 0, 1), L = T(0, v).x, R = T(1, v).x;
  return { u: clamp((x - L) / Math.max(1, R - L), 0, 1), v, n };
}
/** How far a side's ropes are pushed out right now: out with the man's weight, back with him, then a short wobble. */
function pullNow() {
  const p = VIEW.pull; if (!p) return null;
  const t = p.t, px = t < 0.12 ? tune.ropeGive * Math.sin(t / 0.12 * Math.PI / 2) : tune.ropeGive * Math.cos((t - 0.12) * 17) * Math.exp(-(t - 0.12) * 5.5);
  return { side: p.side, k: p.k, px };
}
function viewerDraw() {
  const it = VIEW.q && VIEW.q[VIEW.i]; if (!it) return;
  const t = state.t, cam = Math.round(VIEW.pan || 0);
  px.save();
  if (cam) { px.fillStyle = '#0a0814'; px.fillRect(0, 0, PXW, cam); px.translate(0, cam); }
  if (VIEW.shake > 0) px.translate(Math.round((Math.random() - 0.5) * 4 * VIEW.shake), Math.round((Math.random() - 0.5) * 3 * VIEW.shake)); // cosmetic only
  if (!hasPIX()) { px.fillStyle = '#102040'; px.fillRect(0, 0, PXW, PXH); px.restore(); blitPixels(); drawMatchHUDFallback(it); return; }
  const promoName = S.seat === 'promoter' ? S.promo.name : S.promo.name;
  const initials = promoName.split(/\s+/).map(s => s[0]).join('').slice(0, 4);
  const fig = f => { const w = S.wrestlers[f.id]; if (w) PIX.drawFrame(px, w.look, f.frame || PIX.loopFrame(w.look, f.pose || 'stand', f.poseT || 0), f.x, f.y, { facing: f.facing || 1, blood: f.bleed || 0, lift: f.lift || 0 }); };
  const geo = PIX.stage(px, { tier: VIEW.show.tier != null ? VIEW.show.tier : 3, t, excite: clamp(VIEW.excite, 0, 1), cage: !!it.res.cage, logo: { text: initials, color: S.promo.color || '#f0c020', color2: '#ffffff' },
    apron: promoName.toUpperCase(), blood: VIEW.blood, pull: pullNow(), outside: () => Object.values(VIEW.figs).filter(f => f.apron).forEach(fig) });
  VIEW.ring = geo;
  // managers on the floor
  // everyone in the ring, back to front
  const ents = Object.values(VIEW.figs).filter(f => !f.apron).map(f => ({ f, y: f.y })).concat([{ ref: true, y: VIEW.ref.y }]);
  const cb = it.res.beats[VIEW.beat], front = cb && cb.att;
  ents.sort((a, b) => a.y - b.y || (a.ref ? -1 : b.ref ? 1 : a.f.id === front ? 1 : b.f.id === front ? -1 : 0));
  const high = [];
  ents.forEach(e => {
    if (e.ref) { PIX.drawSprite(px, PIX.REF_LOOK, VIEW.ref.pose, VIEW.ref.x, VIEW.ref.y, { facing: VIEW.ref.facing || 1, t: VIEW.ref.poseT }); return; }
    const f = e.f, w = S.wrestlers[f.id]; if (!w) return;
    if ((f.lift || 0) > 30 && f.id === front && (VIEW.corner || /^cage(climb|escape)/.test(cb.anim))) { high.push(f); return; }      // off the ropes or up the cage: drawn last, in front of the score panel
    fig(f);
  });
  geo.front && geo.front(px);
  // managers on the floor outside the near apron: only their top half shows, in front of the ropes
  VIEW.mgrs.forEach((m, k) => PIX.drawSprite(px, m.look, VIEW.excite > 0.7 ? 'cheer' : 'point', m.side === 'a' ? 40 + k * 34 : PXW - 40 - k * 34, PXH + 40, { facing: m.side === 'a' ? 1 : -1, t: t + k, shadow: false }));
  VIEW.dusts.forEach(d => PIX.dust && PIX.dust(px, Math.round(d.x), Math.round(d.y), d.t));
  VIEW.impacts.forEach(p => PIX.impact && PIX.impact(px, Math.round(p.x), Math.round(p.y), p.t, p.size));
  px.restore();
  if (VIEW.flash > 0) { px.fillStyle = `rgba(255,255,255,${VIEW.flash * 0.3})`; px.fillRect(0, 0, PXW, PXH); }
  drawMatchHUD(it);
  if (VIEW.intro <= 0) high.forEach(f => PIX.drawFrame(px, S.wrestlers[f.id].look, f.frame || PIX.loopFrame(S.wrestlers[f.id].look, f.pose, f.poseT || 0), f.x, f.y + cam, { facing: f.facing || 1, blood: f.bleed || 0, lift: f.lift }));
  blitPixels();
}
const countArt = {};
function hpAt(it) { const b = it.res.beats[Math.max(0, VIEW.beat)]; return VIEW.beat < 0 || !b || !b.hp ? { a: 100, b: 100 } : b.hp; }
function drawMatchHUD(it) {
  const hp = hpAt(it), sb = it.res.beats[Math.max(0, VIEW.beat)], sp = VIEW.beat >= 0 && sb && sb.spirit || { a: 50, b: 50 };
  const nm = side => it.m[side].map(id => S.wrestlers[id] ? S.wrestlers[id].name.replace(/"[^"]*"\s*/, '') : '?').join(' & ');
  const lead = side => S.wrestlers[it.m[side][0]];
  const zero = [0, 0, 0, 0], pt = VIEW.beat >= 0 && sb && sb.parts || { a: zero, b: zero };
  const secs = Math.round(VIEW.done ? VIEW.minutes * 60 : (VIEW.minutes || 0) * 60 * Math.max(0, VIEW.beat) / Math.max(1, it.res.beats.length));
  if (PIX.hud) PIX.hud(px, { a: { name: nm('a'), look: lead('a').look, hp: hp.a, spirit: sp.a, parts: pt.a, bleed: VIEW.figs[it.m.a[0]] ? VIEW.figs[it.m.a[0]].bleed : 0 }, b: { name: nm('b'), look: lead('b').look, hp: hp.b, spirit: sp.b, parts: pt.b, bleed: VIEW.figs[it.m.b[0]] ? VIEW.figs[it.m.b[0]].bleed : 0 },
    crowd: clamp(VIEW.excite, 0, 1), label: VIEW.title || '', timer: `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}` });
  // commentary
  const ph = (it.res.beats[VIEW.beat] || {}).phase || 'intro';
  const line = `${ph.toUpperCase()}: ${VIEW.text || `${nm('a')} vs ${nm('b')}`}`;
  // the ticker holds a new line still for a moment, then scrolls it if it is too long to fit
  if (PIX.ticker) PIX.ticker(px, pxSafe(line), Math.max(0, state.t - (VIEW.textAt || 0) - 0.9) + (PXW - 50) / 48);
  else { if (PIX.panel) PIX.panel(px, 3, PXH - 31, PXW - 6, 29); pxText(ph.toUpperCase(), 8, PXH - 28, '#ffd040'); wrapPx(VIEW.text || '', 8, PXH - 19, PXW - 16, '#ffffff', 2); }
  if (VIEW.intro > 0) {
    const iy = Math.round(PXH * 0.36);
    px.fillStyle = 'rgba(0,0,0,0.65)'; px.fillRect(0, iy, PXW, 64);
    if (PIX.portrait) { px.drawImage(PIX.portrait(lead('a').look, 'angry', 96), 8, iy - 32); px.save(); px.scale(-1, 1); px.drawImage(PIX.portrait(lead('b').look, 'angry', 96), -PXW + 8, iy - 32); px.restore(); }
    pxText(nm('a'), PXW / 2, iy + 8, '#ff7050', 'center', 1);
    pxText('VS', PXW / 2, iy + 22, '#ffd040', 'center', 2);
    pxText(nm('b'), PXW / 2, iy + 42, '#60b0ff', 'center', 1);
    if (it.m.stip && it.m.stip !== 'none') pxText(STIPS[it.m.stip].name.toUpperCase(), PXW / 2, iy + 53, '#ffffff', 'center', 1);
  }
  if (VIEW.count > 0 && !VIEW.done) { const n = countArt[VIEW.count] || (countArt[VIEW.count] = PIX.bigText(VIEW.count + (VIEW.count > 2 ? '!' : ''), 6, '#ffffff', '#ffd040', '#180410', '#a01808')); px.drawImage(n, Math.round(PXW / 2 - n.width / 2), 48); }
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
    else if (VIEW.beat >= 0) skipBeat(VIEW.q[VIEW.i]);
  }
}
/** Space: jump to the end of the current move. */
function skipBeat(it) {
  const b = it.res.beats[VIEW.beat]; if (!b) return;
  if (VIEW.phase === 'approach') { VIEW.bt = 99; stepApproach(b); }
  if (VIEW.phase === 'anim') { VIEW.bt = 99; stepAnim(b, it); }
  VIEW.phase = 'next';
}
function endViewer() { const cb = VIEW.onEnd; VIEW.q = null; SFX.crowd(0); if (cb) cb(); }
