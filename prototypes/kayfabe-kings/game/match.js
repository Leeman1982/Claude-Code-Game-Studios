// PROTOTYPE - NOT FOR PRODUCTION
// Question: Is booking a card and watching it play out deep enough for a full season?
// The match sim: a booked match becomes a list of beats (spots) the viewer acts out, plus the
// numbers the business runs on: a newsletter star rating, crowd heat, injuries, botches.
'use strict';

const FINISHES = {
  clean: { name: 'Clean pin', dirty: false, desc: 'Finisher, one-two-three. Makes the winner.' },
  submission: { name: 'Submission', dirty: false, desc: 'Taps or the ref stops it. Makes the winner look like a shooter.' },
  rollup: { name: 'Roll-up / upset', dirty: false, desc: 'A flash pin out of nowhere. Protects the loser.' },
  cheat: { name: 'Heel cheats to win', dirty: true, desc: 'Feet on the ropes, tights, a foreign object. Draws heat on the winner.' },
  interference: { name: 'Manager / run-in', dirty: true, desc: 'Someone at ringside costs the loser. Sets up a bigger match.' },
  dq: { name: 'Disqualification', dirty: true, desc: 'The loser is DQ\'d. Champions keep belts on a DQ.' },
  countout: { name: 'Count-out', dirty: true, desc: 'Brawled outside, one beats the ten. Belts don\'t change.' },
  doublecount: { name: 'Double count-out', dirty: true, desc: 'Nobody wins. The marks come back next week to see it settled.' },
  timelimit: { name: 'Time-limit draw', dirty: false, desc: 'Sixty-minute broadway. Respect for both; needs two real workers.' },
  screwjob: { name: 'Screwjob (crooked ref)', dirty: true, desc: 'Fast count, ref "knocked out". Nuclear heat. Riots possible.' },
};
const STIPS = {
  none: { name: 'Standard', noDQ: false, cost: 0, desc: '' },
  nodq: { name: 'No DQ / Street Fight', noDQ: true, cost: 0, brawl: 1.25, desc: 'Anything goes. Brawl-loving towns go nuts.' },
  texas: { name: 'Texas Death', noDQ: true, cost: 0, brawl: 1.3, len: 1.3, desc: 'Fall-after-fall until one can\'t answer the ten count.' },
  cage: { name: 'Steel Cage', noDQ: true, cost: 300, brawl: 1.2, blowoff: 1.35, desc: 'The blowoff match. Rent the cage; settle it for good.' },
  lumberjack: { name: 'Lumberjack', noDQ: false, cost: 0, desc: 'The whole roster surrounds the ring. Nobody escapes.' },
  strap: { name: 'Bullrope / Strap', noDQ: true, cost: 20, brawl: 1.2, desc: 'Tied together with a cowbell. Southern towns love it.' },
  loserleaves: { name: 'Loser Leaves Town', noDQ: false, cost: 0, blowoff: 1.3, desc: 'The loser is gone from the territory. Big gate, real loss.' },
  mask: { name: 'Mask vs Hair', noDQ: false, cost: 0, blowoff: 1.25, desc: 'Somebody gets unmasked or shaved bald.' },
};
const LENGTHS = { short: { name: 'Short (~5 min)', min: 5 }, medium: { name: 'Medium (~10 min)', min: 10 }, long: { name: 'Long (~18 min)', min: 18 }, epic: { name: 'Broadway (~30+ min)', min: 32 } };
const ANGLES = {
  none: { name: 'No angle', desc: '' },
  beatdown: { name: 'Post-match beatdown', desc: 'The heel side keeps attacking. Sympathy for the face, heat for the feud.' },
  save: { name: 'Babyface save', desc: 'A face hits the ring to make the save. Starts a program.' },
  runin: { name: 'Run-in attack', desc: 'Someone not in the match attacks. Starts a program.' },
  turnA: { name: 'Side A turns', desc: 'Side A changes alignment. Risky; huge if the crowd was begging for it.' },
  turnB: { name: 'Side B turns', desc: 'Side B changes alignment.' },
  challenge: { name: 'Challenge issued', desc: 'Grab the mic, lay down the gauntlet. Cheap feud heat.' },
  blood: { name: 'Juice (blade job)', desc: 'Someone gets busted open. Bloodthirsty towns pay to see it. Health risk; commission frowns.' },
};

// category → what region taste key it sells to
const CAT_TASTE = { strike: 'brawl', chop: 'brawl', kick: 'brawl', brawl: 'brawl', cheat: 'brawl', grapple: 'tech', hold: 'tech', submission: 'tech', power: 'power', aerial: 'aerial', highspot: 'aerial' };
const PHASE_CATS = {
  feel: ['grapple', 'hold', 'strike'],
  shine: ['strike', 'chop', 'kick', 'grapple', 'power', 'aerial'],
  heat: ['brawl', 'cheat', 'hold', 'submission', 'strike', 'kick', 'power'],
  hope: ['strike', 'chop', 'kick', 'aerial'],
  comeback: ['strike', 'chop', 'kick', 'power', 'aerial', 'highspot'],
  nearfall: ['power', 'aerial', 'highspot', 'grapple', 'submission'],
};
const GENERIC = { // moves anybody can throw if their sheet is thin
  feel: { id: '_lockup', name: 'collar-and-elbow tie-up', cat: 'grapple', tier: 1, dmg: 1, pop: 1, risk: 0, pose: 'grapple' },
  strike: { id: '_punch', name: 'right hand', cat: 'strike', tier: 1, dmg: 3, pop: 2, risk: 0, pose: 'punch' },
  stomp: { id: '_stomp', name: 'stomp', cat: 'brawl', tier: 1, dmg: 3, pop: 1, risk: 0, pose: 'stomp' },
  rake: { id: '_rake', name: 'eye rake', cat: 'cheat', tier: 1, dmg: 2, pop: 2, risk: 0, pose: 'punch' },
  rollup: { id: '_rollup', name: 'small package', cat: 'grapple', tier: 2, dmg: 1, pop: 5, risk: 0.01, pose: 'pin' },
  object: { id: '_object', name: 'foreign object from the tights', cat: 'cheat', tier: 3, dmg: 10, pop: 6, risk: 0.02, pose: 'punch' },
};

function moveScore(w, mv) { // can they do it, and how well (0..1)
  const req = mv.req || {}; let short = 0;
  for (const k in req) short += Math.max(0, req[k] - (w.stats[k] || 0));
  const m = (w.moves.find(x => x.id === mv.id) || { m: 50 }).m;
  return clamp(m / 100 - short / 100, 0.05, 1);
}
function pickMove(w, phase, yr, isHeel) {
  const cats = PHASE_CATS[phase] || PHASE_CATS.shine;
  let list = w.moves.map(x => moveOf(x.id)).filter(mv => cats.includes(mv.cat) && mv.id !== w.finisher);
  if (!isHeel) list = list.filter(mv => mv.cat !== 'cheat');
  if (phase === 'feel') list = list.filter(mv => mv.tier <= 2);
  if (phase === 'nearfall') list = list.filter(mv => mv.tier >= 2);
  if (!list.length) {
    if (phase === 'feel') return GENERIC.feel;
    if (phase === 'heat' && isHeel) return chance(0.5) ? GENERIC.rake : GENERIC.stomp;
    return GENERIC.strike;
  }
  return wpick(list, mv => (moveScore(w, mv) + 0.1) * (1 + mv.tier * 0.25) * (phase === 'heat' && mv.cat === 'cheat' ? 1.6 : 1));
}

const SAY = {
  feel: ['{a} and {d} lock up — feeling each other out.', '{a} grabs a {m}. Textbook stuff here at ringside.', 'A {m} from {a}. The old-timers in the front row nod.'],
  shine: ['{a} fires up! {m} on {d}!', 'The crowd is behind {a} — {m}!', '{d} bails to the floor after that {m}!', '{a} with the {m}. {d} is reeling!'],
  heat: ['{a} goes to the eyes! The referee missed it!', '{a} with a {m}. These fans want blood.', '{a} cuts off the ring — {m}, and a choke on the ropes!', '{m}! {a} is mugging {d} out here!', '{a} takes a powder... then a {m} as {d} comes through the ropes!'],
  hope: ['{a} fights out — {m}! A glimmer of hope!', 'Here comes {a}... {m}!'],
  comeback: ['{a} is HULKING UP — no, FIRING UP! {m}!', '{a} with a {m}! The roof is coming off this {venue}!', 'Ten punches in the corner — the crowd counts along!', '{a} ducks — {m}! {d} is in trouble!'],
  nearfall: ['{a} hits the {m} — cover — ONE — TWO — {d} kicks out!', '{m}! Hook the leg! Two-and-seven-eighths!', 'A {m} out of nowhere — kickout at two!'],
  finish: ['{a} hits the {m}! ONE! TWO! THREE! It\'s over!', '{a} sets him up... {m}! That\'s all she wrote!'],
  sub: ['{a} locks in the {m}! {d} has nowhere to go — the referee calls for the bell!'],
  rollup: ['{a} rolls {d} up out of NOWHERE — ONE, TWO, THREE! Upset!'],
  cheat: ['{a} grabs the tights — feet on the ropes — ONE, TWO, THREE! Robbery!', 'While the ref is distracted {a} uses a foreign object — {m} — and steals the win!'],
  interference: ['{mgr} trips {d} from the floor! {a} covers — THREE!', 'Run-in! {mgr} gets involved — and {a} steals it!'],
  dq: ['{d} snaps — {m} with a chair! The referee has no choice: DISQUALIFICATION!'],
  countout: ['They brawl into the third row... {a} slides back in at nine! Count-out!'],
  doublecount: ['Both men brawling on the floor... EIGHT... NINE... TEN! Double count-out! The fans are livid!'],
  timelimit: ['The bell! The sixty-minute time limit has expired! A draw — and a standing ovation!'],
  screwjob: ['The ref counts FAST — ONE-TWO-THREE! {d}\'s shoulder was up! Garbage is flying into the ring!'],
  botch: ['Uh-oh. {a} slips on the {m}. That looked... not good.', '{a} botches the {m} — the smart marks are howling.'],
  tag: ['HOT TAG! {a} comes in like a house of fire!'],
  angle: {
    beatdown: '{a} won\'t stop! Stomps, chokes, the whole side is beating {d} down after the bell!',
    save: '{a} hits the ring with a chair! The heels scatter — that\'s a save!',
    runin: '{a} jumps the rail and attacks {d}! Where did HE come from?!',
    turn: '{a} turns! {a} TURNS! This place has gone insane!',
    challenge: '{a} grabs the house mic: "Next week, {d}, it\'s you and me — and bring your lunch."',
    blood: '{d} is busted wide open. The crimson mask! The ringside ladies are fainting.',
  },
};
function say(key, o) {
  const arr = Array.isArray(SAY[key]) ? SAY[key] : [SAY[key]];
  return pick(arr).replace(/\{(\w+)\}/g, (_, k) => o[k] != null ? o[k] : '');
}

function lineupPhases(beats) {
  const p = [];
  const n = Math.max(6, beats);
  const feel = Math.max(1, Math.round(n * 0.12)), shine = Math.max(1, Math.round(n * 0.2)), heat = Math.max(1, Math.round(n * 0.3));
  const hope = 1, comeback = Math.max(1, Math.round(n * 0.18)), near = Math.max(1, n - feel - shine - heat - hope - comeback - 1);
  for (let i = 0; i < feel; i++) p.push('feel');
  for (let i = 0; i < shine; i++) p.push('shine');
  for (let i = 0; i < heat; i++) p.push('heat');
  p.push('hope');
  for (let i = 0; i < comeback; i++) p.push('comeback');
  for (let i = 0; i < near; i++) p.push('nearfall');
  return p;
}

/**
 * Simulate a booked match.
 * @param {object} M the booked match: { a:[ids], b:[ids], winner:'a'|'b'|'draw', finish, stip, length, angle, angleBy, belt }
 * @param {object} cx context: { region, venueTier, venueName, feudHeat }
 * @returns {object} result with beats[], stars, crowd, injuries[], botches, winners, losers, notes[]
 */
function simulateMatch(M, cx) {
  const yr = yearOf(S.day);
  const reg = S.regions[cx.region] || { taste: {} };
  const taste = reg.taste || {};
  const A = M.a.map(id => S.wrestlers[id]).filter(Boolean), B = M.b.map(id => S.wrestlers[id]).filter(Boolean);
  const all = A.concat(B);
  const stip = STIPS[M.stip] || STIPS.none;
  let finish = M.finish || 'clean';
  if (stip.noDQ && (finish === 'dq' || finish === 'countout' || finish === 'doublecount')) finish = 'cheat';
  if (M.winner === 'draw' && !['timelimit', 'doublecount'].includes(finish)) finish = 'doublecount';
  if (M.winner !== 'draw' && ['timelimit', 'doublecount'].includes(finish)) finish = 'clean';
  // who works babyface: the side whose lead is a face (side a if equal)
  const faceSide = (A[0] && A[0].align === 'face') || !(B[0] && B[0].align === 'face') ? 'a' : 'b';
  const heelSide = faceSide === 'a' ? 'b' : 'a';
  const side = s => s === 'a' ? A : B;
  const winSide = M.winner === 'b' ? 'b' : 'a', loseSide = winSide === 'a' ? 'b' : 'a';
  let minutes = (LENGTHS[M.length] || LENGTHS.medium).min * (stip.len || 1) * rnd(0.85, 1.2);
  if (finish === 'timelimit') minutes = Math.max(minutes, 45);
  const nBeats = clamp(Math.round(minutes * tune.beatsPerMinute) + 3, 5, 40);
  const phases = lineupPhases(nBeats);
  const beats = []; const hp = { a: 100, b: 100 };
  let quality = 0, crowdSum = 0, botches = 0; const injuries = []; const notes = [];
  const legal = { a: 0, b: 0 }; let hotTagDone = false;
  const tasteOf = mv => (taste[CAT_TASTE[mv.cat] || 'brawl'] || 1);
  const avg = (arr, k) => arr.reduce((s, w) => s + w.stats[k], 0) / Math.max(1, arr.length);
  const staminaNeed = minutes * 3;

  function doBeat(phase, atkSide, mvOverride, kind) {
    const att = side(atkSide)[legal[atkSide] % side(atkSide).length];
    const defSide = atkSide === 'a' ? 'b' : 'a';
    const def = side(defSide)[legal[defSide] % side(defSide).length];
    if (!att || !def) return;
    const mv = mvOverride || pickMove(att, phase, yr, att.align === 'heel');
    const sc = mvOverride && mvOverride.id && mvOverride.id[0] === '_' ? 0.7 : moveScore(att, mv);
    const novelty = (mv.era || 1970) > yr ? 1.35 : (mv.era || 1970) > yr - 3 ? 1.15 : 1;
    const tired = clamp((minutes * (beats.length / nBeats) * 3 - att.stats.stamina) / 100, 0, 0.4);
    let risk = (mv.risk || 0.02) * tune.botchScale * (1.35 - sc) * (1 + tired) * (novelty > 1 ? 1.3 : 1) * (1 + att.fatigue / 120);
    const botch = chance(risk);
    const skill = Math.max(att.stats.tech, att.stats.brawl, (att.stats.agi + att.stats.str) / 2) * 0.6 + (att.stats.tech + att.stats.agi + att.stats.brawl + att.stats.str) / 4 * 0.4;
    let q = (sc * (0.15 + skill / 110) * 0.8 + def.stats.selling / 400) * (1 - att.fatigue / 350);
    let crowd = (mv.pop || 2) / 10 * tasteOf(mv) * (0.6 + att.stats.charisma / 250) * novelty;
    if (phase === 'comeback') crowd *= 1.3;
    if (phase === 'nearfall') crowd *= 1.5;
    if (phase === 'heat') crowd *= 0.9 + def.stats.selling / 200; // heat lives on the seller
    const v = { a: att.name.split(' ').slice(-1)[0], d: def.name.split(' ').slice(-1)[0], m: mv.name, venue: cx.venueName || 'building', mgr: '' };
    let text;
    if (botch) {
      botches++; q *= 0.3; crowd *= 0.3; text = say('botch', v);
      if (chance(0.35 * tune.injuryScale * (1.2 - def.stats.toughness / 100) * (1 + (mv.tier || 1) * 0.15) * (1 + def.fatigue / 100))) {
        const days = irnd(5, 10 + (mv.tier || 1) * 12);
        injuries.push({ id: def.id, days, how: `botched ${mv.name}` }); notes.push(`${def.name} hurt (${days} days)`);
      }
    } else if (phase === 'nearfall') text = say('nearfall', v);
    else text = say(kind || phase, v);
    hp[defSide] = clamp(hp[defSide] - (mv.dmg || 4) * (0.7 + att.stats.str / 300) * (1.2 - def.stats.toughness / 200) * (botch ? 0.3 : 1), 3, 100);
    quality += clamp(q, 0, 1.2); crowdSum += clamp(crowd, 0, 1.5);
    beats.push({ phase, att: att.id, def: def.id, side: atkSide, move: mv.id, name: mv.name, cat: mv.cat, pose: mv.pose || 'punch',
      result: phase === 'nearfall' && !botch ? 'kickout' : botch ? 'botch' : 'hit', crowd: clamp(crowd, 0, 1.5), text, hp: { a: hp.a, b: hp.b } });
  }

  phases.forEach((ph, i) => {
    let who;
    if (ph === 'feel') who = i % 2 ? 'a' : 'b';
    else if (ph === 'shine' || ph === 'hope' || ph === 'comeback') who = faceSide;
    else if (ph === 'heat') who = heelSide;
    else who = i % 2 ? winSide : loseSide; // near falls trade
    if (M.type === 'tag' && ph === 'comeback' && !hotTagDone) {
      hotTagDone = true; legal[faceSide]++;
      const tagger = side(faceSide)[legal[faceSide] % side(faceSide).length];
      if (tagger) { beats.push({ phase: 'tag', att: tagger.id, def: tagger.id, side: faceSide, move: '_tag', name: 'hot tag', pose: 'taunt', result: 'tag', crowd: 1.2, text: say('tag', { a: tagger.name.split(' ').slice(-1)[0] }), hp: { a: hp.a, b: hp.b } }); crowdSum += 1.2; quality += 0.8; }
    }
    if (M.type === 'tag' && ph === 'heat' && chance(0.3)) legal[heelSide]++;
    doBeat(ph, who);
  });

  // ---- the finish
  const W = side(winSide)[legal[winSide] % side(winSide).length], L = side(loseSide)[legal[loseSide] % side(loseSide).length];
  if (W && L) {
    const mgrW = W.manager && S.managers[W.manager];
    const v = { a: W.name.split(' ').slice(-1)[0], d: L.name.split(' ').slice(-1)[0], m: '', venue: cx.venueName, mgr: mgrW ? mgrW.name : (side(winSide)[1] ? side(winSide)[1].name : 'a mystery man') };
    let mv = moveOf(W.finisher), pose = mv.pose || 'slam', key = 'finish', result = 'pin';
    if (finish === 'submission') { const subs = W.moves.map(x => moveOf(x.id)).filter(m => m.cat === 'submission'); mv = subs.sort((a, b) => b.tier - a.tier)[0] || mv; key = 'sub'; pose = 'hold'; result = 'submit'; }
    if (finish === 'rollup') { mv = GENERIC.rollup; key = 'rollup'; pose = 'pin'; }
    if (finish === 'cheat') { mv = W.moves.map(x => moveOf(x.id)).find(m => m.cat === 'cheat') || GENERIC.object; key = 'cheat'; pose = 'punch'; }
    if (finish === 'interference') { key = 'interference'; }
    if (finish === 'dq') { mv = GENERIC.object; key = 'dq'; pose = 'punch'; result = 'dq'; }
    if (finish === 'countout') { key = 'countout'; pose = 'stand'; result = 'countout'; }
    if (finish === 'doublecount') { key = 'doublecount'; pose = 'stand'; result = 'draw'; }
    if (finish === 'timelimit') { key = 'timelimit'; pose = 'stand'; result = 'draw'; }
    if (finish === 'screwjob') { key = 'screwjob'; result = 'pin'; }
    v.m = mv.name;
    const att = finish === 'dq' ? L : W, def = finish === 'dq' ? W : L;
    const fCrowd = (finish === 'clean' || finish === 'submission') ? 1.4 : finish === 'timelimit' ? 1.1 : finish === 'rollup' ? 1.0 : 0.8;
    beats.push({ phase: 'finish', att: att.id, def: def.id, side: finish === 'dq' ? loseSide : winSide, move: mv.id, name: mv.name, pose, result, crowd: fCrowd,
      text: say(key, Object.assign({}, v, finish === 'dq' ? { a: v.d, d: v.a } : {})), hp: { a: hp.a, b: hp.b }, finish });
    crowdSum += fCrowd; quality += moveScore(W, mv);
  }

  // ---- post-match angle
  if (M.angle && M.angle !== 'none') {
    const heelGuy = side(heelSide)[0], faceGuy = side(faceSide)[0];
    const by = M.angleBy && S.wrestlers[M.angleBy];
    let text = '', att = heelGuy, def = faceGuy, pose = 'stomp';
    const nm = w => w ? w.name.split(' ').slice(-1)[0] : '';
    if (M.angle === 'beatdown') text = SAY.angle.beatdown.replace(/\{a\}/g, nm(heelGuy)).replace(/\{d\}/g, nm(faceGuy));
    if (M.angle === 'save') { att = by || faceGuy; def = heelGuy; pose = 'punch'; text = SAY.angle.save.replace(/\{a\}/g, nm(att)); }
    if (M.angle === 'runin') { att = by || heelGuy; def = W || faceGuy; pose = 'punch'; text = SAY.angle.runin.replace(/\{a\}/g, nm(att)).replace(/\{d\}/g, nm(def)); }
    if (M.angle === 'turnA' || M.angle === 'turnB') { att = side(M.angle === 'turnA' ? 'a' : 'b')[0]; def = side(M.angle === 'turnA' ? 'b' : 'a')[0] || att; pose = 'taunt'; text = SAY.angle.turn.replace(/\{a\}/g, nm(att)); }
    if (M.angle === 'challenge') { att = L || heelGuy; def = W || faceGuy; pose = 'taunt'; text = SAY.angle.challenge.replace(/\{a\}/g, nm(att)).replace(/\{d\}/g, nm(def)); }
    if (M.angle === 'blood') { att = heelGuy; def = faceGuy; pose = 'punch'; text = SAY.angle.blood.replace(/\{d\}/g, nm(def)); }
    if (att && def) beats.push({ phase: 'angle', att: att.id, def: def.id, side: 'a', move: '_angle', name: ANGLES[M.angle].name, pose, result: 'angle', crowd: 1.1, text, hp: { a: hp.a, b: hp.b } });
  }

  // ---- the numbers
  const n = Math.max(1, beats.length);
  const qual = quality / n, crowdAvg = crowdSum / n;
  const psych = Math.max(...all.map(w => w.stats.psychology)) * 0.6 + avg(all, 'psychology') * 0.4; // a veteran carries
  let chem = 0;
  if (A[0] && B[0] && A[0].align !== B[0].align) chem += 0.06; else chem -= 0.06;
  const sizeGap = Math.abs(avg(A, 'str') - avg(B, 'str')); if (sizeGap > 30) chem += 0.03; // David and Goliath
  const styleClash = A[0] && B[0] ? Math.abs((A[0].stats.tech - A[0].stats.brawl) - (B[0].stats.tech - B[0].stats.brawl)) : 0;
  if (styleClash > 60) chem -= 0.04;
  let r = qual * 0.42 + psych / 100 * 0.22 + avg(all, 'selling') / 100 * 0.1 + avg(all, 'charisma') / 100 * 0.08 + crowdAvg * 0.12 + chem;
  const staminaShort = Math.max(0, staminaNeed - avg(all, 'stamina')) / 100; r -= staminaShort * 0.25;
  if (finish === 'timelimit' && avg(all, 'stamina') < 70) { r -= 0.12; notes.push('Blown up badly in a broadway.'); }
  const heat = cx.feudHeat || 0; r += heat / 100 * 0.22;
  const dirty = FINISHES[finish].dirty;
  let feudDelta = 0;
  if (heat > 45) {
    if (!dirty && (stip.blowoff || 1) > 1) { r += 0.08 * (stip.blowoff); notes.push('A blowoff that paid off.'); }
    if (dirty) { r -= tune.screwjobSour * heat / 100; feudDelta += tune.screwjobHeat; }
  } else if (dirty) feudDelta += tune.screwjobHeat * 0.6;
  if (finish === 'screwjob') feudDelta += tune.screwjobHeat;
  r -= botches * 0.04;
  const stale = cx.stale || 0; r -= stale * 0.05;
  r += (M.angle === 'blood' ? 0.05 * ((taste.blood || 1)) : 0);
  const stars = clamp(Math.round((r * 7.5 - 1.55) * 4) / 4, 0, 5);
  return { beats, stars, stale: stale > 1, crowd: clamp(crowdAvg * (1 - stale * 0.12), 0, 1.5), injuries, botches, finish, minutes: Math.round(minutes),
    winners: M.winner === 'draw' ? [] : M[winSide].slice(), losers: M.winner === 'draw' ? [] : M[loseSide].slice(),
    winSide: M.winner === 'draw' ? null : winSide, faceSide, feudDelta, notes };
}
