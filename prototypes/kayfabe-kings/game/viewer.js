// PROTOTYPE - NOT FOR PRODUCTION
// Question: Is booking a card and watching it play out deep enough for a full season?
// The match viewer: acts a simulated match out beat by beat in the 3/4 arcade ring.
'use strict';

const VIEW = { q: null, i: 0, beat: -1, bt: 0, done: false, show: null, onEnd: null, fast: false, pos: {}, pose: {}, face: {}, impact: null, ref: 'stand', refPos: { u: 0.5, v: 0.25 }, excite: 0.3, text: '', textT: 0, count: 0, flash: 0, title: '', shake: 0 };

/** Queue matches to watch. list: [{ m, res, label }]. onEnd: called when the last one ends. */
function watchMatches(list, show, onEnd) {
  VIEW.q = list; VIEW.i = 0; VIEW.show = show; VIEW.onEnd = onEnd; VIEW.fast = false;
  startMatchView();
  SFX.music(null); SFX.crowd(0.35);
}
function startMatchView() {
  const it = VIEW.q[VIEW.i];
  VIEW.beat = -1; VIEW.bt = 99; VIEW.done = false; VIEW.text = ''; VIEW.count = 0; VIEW.excite = 0.3; VIEW.impact = null; VIEW.over = 0;
  VIEW.pos = {}; VIEW.pose = {}; VIEW.face = {};
  const A = it.m.a, B = it.m.b;
  A.forEach((id, k) => { VIEW.pos[id] = k === 0 ? { u: 0.3, v: 0.55 } : { u: -0.02, v: 0.05 + k * 0.02, apron: true }; VIEW.pose[id] = 'stand'; VIEW.face[id] = 1; });
  B.forEach((id, k) => { VIEW.pos[id] = k === 0 ? { u: 0.7, v: 0.5 } : { u: 1.02, v: 0.95, apron: true }; VIEW.pose[id] = 'stand'; VIEW.face[id] = -1; });
  VIEW.legal = { a: A[0], b: B[0] };
  VIEW.refPos = { u: 0.5, v: 0.3 }; VIEW.ref = 'stand';
  VIEW.title = it.label || '';
  VIEW.intro = 2.2; // seconds of intros
  SFX.play('bell', { times: 1 });
}
function beatLen() { return tune.beatSeconds / tune.matchViewSpeed / (VIEW.fast ? 3 : 1); }

function viewerUpdate(dt) {
  if (!VIEW.q) return;
  const it = VIEW.q[VIEW.i];
  if (VIEW.intro > 0) { VIEW.intro -= dt * (VIEW.fast ? 3 : 1); return; }
  if (VIEW.done) { VIEW.over += dt; return; }
  VIEW.bt += dt / beatLen();
  const beats = it.res.beats;
  if (VIEW.bt >= 1 || VIEW.beat < 0) {
    VIEW.beat++; VIEW.bt = 0;
    if (VIEW.beat >= beats.length) { VIEW.done = true; VIEW.over = 0; SFX.crowd(0.25); return; }
    beginBeat(beats[VIEW.beat], it);
  }
  const b = beats[VIEW.beat]; if (b) stepBeat(b, VIEW.bt, it);
  VIEW.excite += ((b ? b.crowd * 0.7 : 0.3) - VIEW.excite) * dt * 2;
  if (VIEW.impact) { VIEW.impact.t += dt; if (VIEW.impact.t > 0.5) VIEW.impact = null; }
  if (VIEW.shake > 0) VIEW.shake -= dt * 8;
  if (VIEW.flash > 0) VIEW.flash -= dt * 3;
}
function sideOf(id, it) { return it.m.a.includes(id) ? 'a' : 'b'; }
function beginBeat(b, it) {
  VIEW.text = b.text; VIEW.textT = 0; VIEW.count = 0;
  const s = sideOf(b.att, it);
  if (b.phase !== 'angle' && it.m.a.includes(b.att) | it.m.b.includes(b.att)) {
    // the attacker becomes legal; partners go back to the apron
    if (b.result === 'tag' || VIEW.legal[s] !== b.att) {
      const old = VIEW.legal[s]; VIEW.legal[s] = b.att;
      if (old && old !== b.att) VIEW.pos[old] = s === 'a' ? { u: -0.02, v: 0.07, apron: true } : { u: 1.02, v: 0.93, apron: true };
      VIEW.pos[b.att] = { u: s === 'a' ? 0.12 : 0.88, v: s === 'a' ? 0.15 : 0.85 };
    }
    const ds = sideOf(b.def, it);
    if (b.def !== b.att && VIEW.legal[ds] !== b.def && b.phase !== 'angle') { VIEW.legal[ds] = b.def; VIEW.pos[b.def] = { u: ds === 'a' ? 0.15 : 0.85, v: 0.5 }; }
  }
  if (b.phase === 'angle' && VIEW.pos[b.att] && VIEW.pos[b.att].apron) VIEW.pos[b.att] = { u: 0.15, v: 0.2 };
  if (b.phase === 'angle' && !VIEW.pos[b.att]) { VIEW.pos[b.att] = { u: 0.05, v: 0.9 }; VIEW.pose[b.att] = 'walk'; VIEW.face[b.att] = 1; }
  VIEW.start = { a: Object.assign({}, VIEW.pos[b.att]), d: Object.assign({}, VIEW.pos[b.def]) };
  if (b.result === 'tag') { SFX.play('pop'); VIEW.flash = 1; }
  if (b.phase === 'feel') SFX.play('rope');
}
const DEF_REACT = { slam: 'down', lift: 'held', fly: 'down', elbowdrop: 'down', dropkick: 'down', stomp: 'down', hold: 'held', grapple: 'held', pin: 'pinned', kick: 'sell', punch: 'hurt', chop: 'hurt' };
function stepBeat(b, t, it) {
  const A = VIEW.pos[b.att], D = VIEW.pos[b.def];
  if (!A || !D) return;
  const sa = VIEW.start.a, sd = VIEW.start.d;
  // approach: stand an arm's length from the target
  const dir = sd.u >= sa.u ? 1 : -1;
  const goalU = clamp(sd.u - dir * 0.13, 0.06, 0.94), goalV = sd.v;
  if (b.att !== b.def) {
    VIEW.face[b.att] = dir; VIEW.face[b.def] = -dir;
    if (t < 0.3) { const k = t / 0.3; A.u = lerp(sa.u, goalU, k); A.v = lerp(sa.v, goalV, k); VIEW.pose[b.att] = 'walk'; VIEW.pose[b.def] = VIEW.pose[b.def] === 'down' ? 'down' : 'stand'; }
  }
  const pose = b.pose || 'punch';
  if (t >= 0.3) {
    VIEW.pose[b.att] = b.att === b.def ? 'taunt' : pose;
    if (!b._hit && b.att !== b.def) {
      b._hit = true;
      const pt = matToScreen(D.u, D.v);
      VIEW.impact = { x: pt.x, y: pt.y - 60, t: 0, big: (b.cat === 'power' || b.cat === 'aerial' || b.cat === 'highspot' || b.phase === 'finish') };
      if (b.result === 'botch') SFX.play('thud');
      else if (pose === 'slam' || pose === 'lift' || pose === 'fly' || pose === 'elbowdrop') { SFX.play(b.phase === 'finish' || b.cat === 'power' ? 'bodyslam_big' : 'slam'); VIEW.shake = 1; }
      else if (pose === 'kick' || pose === 'dropkick' || pose === 'stomp') SFX.play('kick');
      else if (pose === 'chop' || b.cat === 'chop') SFX.play('chop');
      else if (pose === 'hold' || pose === 'grapple') SFX.play('rope');
      else SFX.play('punch');
      if (b.crowd > 0.9) SFX.play('pop'); else if (b.phase === 'heat' && chance(0.4)) SFX.play('boo');
      if (b.crowd > 1) { VIEW.flash = 0.8; SFX.play('flash'); }
    }
    if (b.att !== b.def) {
      let react = DEF_REACT[pose] || 'hurt';
      if (b.result === 'botch') react = 'sell';
      if (b.phase === 'angle') react = b.pose === 'taunt' ? 'stand' : 'down';
      VIEW.pose[b.def] = react;
      if (pose === 'fly' || pose === 'dropkick') { A.u = lerp(goalU, D.u, Math.min(1, (t - 0.3) * 3)); }
    }
  }
  // pin attempts and finishes
  if ((b.result === 'kickout' || b.result === 'pin') && t >= 0.6 && b.att !== b.def) {
    VIEW.pose[b.def] = 'pinned'; VIEW.pose[b.att] = 'pin'; A.u = D.u; A.v = D.v - 0.02;
    VIEW.ref = 'count'; VIEW.refPos.u = clamp(D.u + 0.1, 0.1, 0.9); VIEW.refPos.v = clamp(D.v + 0.1, 0.1, 0.9);
    const c = Math.floor((t - 0.6) / 0.13) + 1;
    const max = b.result === 'pin' ? 3 : 2;
    if (c > VIEW.count && c <= max) { VIEW.count = c; SFX.play('count'); }
    if (b.result === 'kickout' && t > 0.92 && !b._ko) { b._ko = true; SFX.play('kickout'); VIEW.pose[b.def] = 'stand'; VIEW.pose[b.att] = 'down'; VIEW.ref = 'stand'; SFX.play('pop'); }
    if (b.result === 'pin' && VIEW.count >= 3 && !b._bell) { b._bell = true; SFX.play('bell', { times: 3 }); SFX.play('pop'); VIEW.ref = 'raise'; VIEW.flash = 1; }
  }
  if (b.result === 'submit' && t > 0.7 && !b._bell) { b._bell = true; SFX.play('bell', { times: 3 }); SFX.play('pop'); VIEW.ref = 'raise'; }
  if ((b.result === 'dq' || b.result === 'countout' || b.result === 'draw') && t > 0.7 && !b._bell) { b._bell = true; SFX.play('bell', { times: 3 }); SFX.play(b.result === 'draw' ? 'boo' : 'gasp'); VIEW.ref = b.result === 'dq' ? 'dq' : 'stand'; }
  if (b.phase === 'finish' && t > 0.95 && it.res.winners.length) { it.res.winners.forEach(id => { if (VIEW.pos[id] && !VIEW.pos[id].apron) VIEW.pose[id] = 'taunt'; }); }
  if (b.phase === 'nearfall' && t < 0.6 && b.att !== b.def) { /* the big move lands first */ }
}
let RING = null;
function matToScreen(u, v) { return RING && RING.toScreen ? RING.toScreen(u, v) : { x: 300 + u * 680 + (1 - v) * 0, y: 330 + v * 260 }; }

function viewerDraw() {
  const it = VIEW.q && VIEW.q[VIEW.i]; if (!it) return;
  const t = state.t;
  ctx.save();
  if (VIEW.shake > 0) ctx.translate(Math.round(rnd0(-4, 4) * VIEW.shake), Math.round(rnd0(-3, 3) * VIEW.shake));
  const tier = VIEW.show ? VIEW.show.tier : 2;
  if (window.SPRITES && SPRITES.venue) SPRITES.venue(ctx, tier, W, H, t); else clear('#101020');
  if (window.SPRITES && SPRITES.crowd) SPRITES.crowd(ctx, 0, 150, W, 190, [0.3, 0.45, 0.6, 0.75, 0.85, 1][tier] || 0.6, clamp(VIEW.excite, 0, 1), t);
  if (window.SPRITES && SPRITES.ring) RING = SPRITES.ring(ctx, 250, 255, 780, 400, { apronText: S.promo.name.toUpperCase() });
  // figures sorted by depth
  const ids = Object.keys(VIEW.pos);
  const ents = ids.map(id => ({ id, p: VIEW.pos[id] })).concat([{ id: '_ref', p: VIEW.refPos }]);
  // managers at ringside
  const mgrs = [];
  it.m.a.concat(it.m.b).forEach(id => { const w = S.wrestlers[id]; if (w && w.manager && S.managers[w.manager]) mgrs.push({ m: S.managers[w.manager], side: sideOf(id, it) }); });
  ents.sort((x, y) => x.p.v - y.p.v);
  mgrs.forEach((mm, k) => { if (SPRITES.manager) SPRITES.manager(ctx, mm.m.kind, mm.side === 'a' ? 210 + k * 30 : 1070 - k * 30, 690, 1.2, mm.side === 'a' ? 1 : -1, t); });
  ents.forEach(e => {
    const pt = e.p.apron ? apronPt(e.p) : matToScreen(e.p.u, e.p.v);
    const sc = (e.p.apron ? 1.15 : 1.35) * (0.85 + e.p.v * 0.25);
    if (e.id === '_ref') { if (SPRITES.referee) SPRITES.referee(ctx, VIEW.ref, pt.x, pt.y, sc * 0.95, VIEW.refPos.u > 0.5 ? -1 : 1, t); return; }
    const w = S.wrestlers[e.id]; if (!w) return;
    if (SPRITES.wrestler) SPRITES.wrestler(ctx, w.look, VIEW.pose[e.id] || 'stand', pt.x, pt.y, sc, VIEW.face[e.id] || 1, t);
  });
  if (VIEW.impact && SPRITES.impact) SPRITES.impact(ctx, VIEW.impact.x, VIEW.impact.y, VIEW.impact.big ? 70 : 44, VIEW.impact.t);
  ctx.restore();
  if (VIEW.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${VIEW.flash * 0.25})`; ctx.fillRect(0, 0, W, H); }
  drawMatchHUD(it);
}
function rnd0(a, b) { return a + Math.random() * (b - a); } // cosmetic shake only
function apronPt(p) { const q = matToScreen(clamp(p.u, 0, 1), clamp(p.v, 0, 1)); return { x: q.x + (p.u < 0.5 ? -40 : 40), y: q.y + (p.u < 0.5 ? -6 : 20) }; }

function drawMatchHUD(it) {
  const b = it.res.beats[Math.max(0, VIEW.beat)] || { hp: { a: 100, b: 100 } };
  const hp = VIEW.beat < 0 ? { a: 100, b: 100 } : b.hp;
  const bar = (x, side, names, val, flip) => {
    ctx.fillStyle = '#101018'; ctx.fillRect(x - 3, 15, 400, 62);
    ctx.fillStyle = '#ffd040'; ctx.fillRect(x, 18, 394, 4);
    if (SPRITES.portrait) SPRITES.portrait(ctx, S.wrestlers[it.m[side][0]].look, flip ? x + 394 - 52 : x, 24, 50, val < 35 ? 'hurt' : 'angry');
    ctx.font = `bold 17px ${FONT}`; ctx.fillStyle = '#fff'; ctx.textAlign = flip ? 'right' : 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(names, flip ? x + 336 : x + 58, 36);
    const bx = flip ? x : x + 58, bw = 336;
    ctx.fillStyle = '#400'; ctx.fillRect(bx, 52, bw, 16);
    ctx.fillStyle = val > 50 ? '#30e060' : val > 25 ? '#f0d020' : '#f03030';
    const fw = Math.round(bw * val / 100); ctx.fillRect(flip ? bx + bw - fw : bx, 52, fw, 16);
    ctx.strokeStyle = '#000'; ctx.lineWidth = 2; ctx.strokeRect(bx, 52, bw, 16);
  };
  const nm = side => it.m[side].map(id => S.wrestlers[id].name).join(' & ');
  bar(20, 'a', nm('a'), hp.a, false); bar(W - 420, 'b', nm('b'), hp.b, true);
  // crowd meter
  ctx.fillStyle = '#101018'; ctx.fillRect(W / 2 - 110, 15, 220, 62);
  text('CROWD', W / 2, 30, 14, '#ffd040');
  ctx.fillStyle = '#300'; ctx.fillRect(W / 2 - 95, 44, 190, 16);
  ctx.fillStyle = VIEW.excite > 0.8 ? '#ff4020' : '#f0a020'; ctx.fillRect(W / 2 - 95, 44, 190 * clamp(VIEW.excite, 0, 1), 16);
  text(VIEW.title || '', W / 2, 70, 14, '#fff');
  if (VIEW.intro > 0) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, H / 2 - 70, W, 140);
    text(nm('a'), W / 2, H / 2 - 32, 34, '#ff6040'); text('VS', W / 2, H / 2 + 4, 26, '#ffd040'); text(nm('b'), W / 2, H / 2 + 40, 34, '#40a0ff');
  }
  // commentary
  ctx.fillStyle = 'rgba(8,8,20,0.88)'; ctx.fillRect(40, H - 92, W - 80, 74); ctx.strokeStyle = '#ffd040'; ctx.lineWidth = 3; ctx.strokeRect(40, H - 92, W - 80, 74);
  const phase = (it.res.beats[VIEW.beat] || {}).phase || '';
  text(phase ? phase.toUpperCase() : 'INTRODUCTIONS', 60, H - 76, 14, '#ffd040', 'left');
  wrapText(VIEW.text || `${it.m.a.map(wName).join(' & ')} vs ${it.m.b.map(wName).join(' & ')}`, 60, H - 52, W - 120, 19, '#fff', 22);
  if (VIEW.count > 0 && !VIEW.done) text(String(VIEW.count), W / 2, H / 2 - 120, 90, '#fff');
  text('SPACE next spot · F fast · S skip', W - 60, H - 104, 14, '#bbb', 'right');
  if (VIEW.done) {
    ctx.fillStyle = 'rgba(0,0,0,0.72)'; ctx.fillRect(W / 2 - 320, 140, 640, 250); ctx.strokeStyle = '#ffd040'; ctx.strokeRect(W / 2 - 320, 140, 640, 250);
    const r = it.res;
    const head = r.winners.length ? `${r.winners.map(wName).join(' & ')} WIN` : 'NO CONTEST';
    text(head, W / 2, 180, 30, '#ffd040');
    text(`${FINISHES[r.finish].name} · ${r.minutes} min`, W / 2, 218, 18, '#fff');
    drawStars(W / 2, 262, r.stars);
    text(`Crowd heat ${Math.round(r.crowd * 100)}%${r.botches ? ` · ${r.botches} botch${r.botches > 1 ? 'es' : ''}` : ''}`, W / 2, 300, 17, '#ddd');
    if (r.notes.length) text(r.notes.slice(0, 2).join(' · '), W / 2, 330, 15, '#f88');
    text(VIEW.i < VIEW.q.length - 1 ? 'SPACE: next match' : 'SPACE: results', W / 2, 365, 18, '#fff');
  }
}
function drawStars(cx, cy, n) {
  const full = Math.floor(n), frac = n - full;
  for (let i = 0; i < 5; i++) {
    const x = cx - 100 + i * 50, fill = i < full ? 1 : i === full ? frac : 0;
    starPath(x, cy, 20); ctx.fillStyle = '#332'; ctx.fill();
    if (fill > 0) { ctx.save(); ctx.beginPath(); ctx.rect(x - 22, cy - 22, 44 * fill, 44); ctx.clip(); starPath(x, cy, 20); ctx.fillStyle = '#ffd040'; ctx.fill(); ctx.restore(); }
    starPath(x, cy, 20); ctx.strokeStyle = '#000'; ctx.lineWidth = 2; ctx.stroke();
  }
  text(n.toFixed(2) + '★', cx + 160, cy, 20, '#ffd040', 'left');
}
function starPath(x, y, r) { ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath(); }
function wrapText(s, x, y, maxW, size, col, lh) {
  ctx.font = `${size}px ${FONT}`; ctx.fillStyle = col; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  const words = s.split(' '); let line = '', yy = y;
  words.forEach(w => { const t2 = line ? line + ' ' + w : w; if (ctx.measureText(t2).width > maxW) { ctx.fillText(line, x, yy); line = w; yy += lh; } else line = t2; });
  if (line) ctx.fillText(line, x, yy);
}
function viewerKey(code) {
  if (!VIEW.q) return;
  if (code === 'KeyF') VIEW.fast = !VIEW.fast;
  if (code === 'KeyS' || code === 'Escape') { VIEW.i = VIEW.q.length - 1; VIEW.done = true; endViewer(); return; }
  if (code === 'Space' || code === 'Enter') {
    if (VIEW.intro > 0) { VIEW.intro = 0; return; }
    if (VIEW.done) { if (VIEW.i < VIEW.q.length - 1) { VIEW.i++; startMatchView(); } else endViewer(); }
    else VIEW.bt = 1;
  }
}
function endViewer() { const cb = VIEW.onEnd; VIEW.q = null; SFX.crowd(0); if (cb) cb(); }
