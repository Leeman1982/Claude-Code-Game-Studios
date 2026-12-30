// PROTOTYPE - NOT FOR PRODUCTION
// Question: Is booking a card and watching it play out deep enough for a full season?
// The match sim v2: a booked match becomes a list of beats the pixel viewer acts out (each beat
// names a PIX animation family), plus the numbers the business runs on: a newsletter star
// rating, crowd heat, blood, injuries, botches. Matches are worked: the booker decides who goes
// over and how; the workers decide how good it is.
'use strict';

const FINISHES = {
  clean: { name: 'Clean pin', dirty: false, desc: 'Finisher, one-two-three. Makes the winner.' },
  submission: { name: 'Submission', dirty: false, desc: 'Taps or the ref stops it. Makes the winner look like a shooter.' },
  rollup: { name: 'Roll-up / upset', dirty: false, desc: 'A flash pin out of nowhere. Protects the loser.' },
  cheat: { name: 'Heel cheats to win', dirty: true, desc: 'Feet on the ropes, tights, a foreign object while the ref is down. Heat on the winner.' },
  interference: { name: 'Manager / run-in', dirty: true, desc: 'Someone at ringside costs the loser. Sets up a bigger match.' },
  dq: { name: 'Disqualification', dirty: true, desc: 'The loser is DQ\'d. Champions keep belts on a DQ.' },
  countout: { name: 'Count-out', dirty: true, desc: 'Brawled outside, one beats the ten. Belts don\'t change.' },
  doublecount: { name: 'Double count-out', dirty: true, desc: 'Nobody wins. The marks come back next week to see it settled.' },
  timelimit: { name: 'Time-limit draw', dirty: false, desc: 'Sixty-minute broadway. Respect for both; needs two real workers.' },
  screwjob: { name: 'Screwjob (crooked ref)', dirty: true, desc: 'Fast count, ref "knocked out". Nuclear heat. Riots possible.' },
  escape: { name: 'Escapes the cage', dirty: false, desc: 'Cage only: over the top and down to the floor first.' },
  bloodstop: { name: 'Ref stops it (blood)', dirty: false, desc: 'Too much blood — the ref waves it off. Makes the loser a tough guy, the winner a butcher.' },
  firstblood: { name: 'First blood', dirty: false, desc: 'First Blood only: the first man busted open loses.' },
};
const STIPS = {
  none: { name: 'Standard', noDQ: false, cost: 0, desc: '' },
  nodq: { name: 'No DQ / Street Fight', noDQ: true, cost: 0, brawl: 1.25, blood: 0.35, desc: 'Anything goes. Brawl-loving towns go nuts.' },
  bunkhouse: { name: 'Bunkhouse Brawl', noDQ: true, cost: 0, brawl: 1.3, blood: 0.4, desc: 'Jeans and boots, no rules, weapons from under the ring.' },
  texas: { name: 'Texas Death', noDQ: true, cost: 0, brawl: 1.3, len: 1.3, blood: 0.45, desc: 'Fall after fall until one can\'t answer the ten count.' },
  cage: { name: 'Steel Cage', noDQ: true, cost: 300, brawl: 1.2, blowoff: 1.4, cage: true, blood: 0.5, desc: 'The blowoff. Rent the cage; pin, submit or climb out to win.' },
  lumberjack: { name: 'Lumberjack', noDQ: false, cost: 0, desc: 'The whole roster surrounds the ring. Nobody escapes.' },
  strap: { name: 'Bullrope / Strap', noDQ: true, cost: 20, brawl: 1.2, blood: 0.3, desc: 'Tied together with a cowbell. Southern towns love it.' },
  dogcollar: { name: 'Dog Collar Chain', noDQ: true, cost: 40, brawl: 1.35, blowoff: 1.3, blood: 0.6, desc: 'Fifteen feet of chain and two collars. Somebody bleeds.' },
  firstblood: { name: 'First Blood', noDQ: true, cost: 0, blood: 0.9, desc: 'The first man busted open loses. Juice is guaranteed.' },
  barbedwire: { name: 'Barbed Wire Ropes', noDQ: true, cost: 250, brawl: 1.4, blowoff: 1.3, blood: 0.8, unlock: 1986, desc: 'The ropes wrapped in wire. Gate money in Puerto Rico; the commission pukes.' },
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
  blood: { name: 'Bloody beatdown', desc: 'After the bell the heel busts the face open. Bloodthirsty towns pay to see the payback.' },
};
const BLOOD_PLANS = { none: 'No juice', a: 'Side A blades', b: 'Side B blades', both: 'Both blade (a bloodbath)' };

// category → what region taste key it sells to
const CAT_TASTE = { strike: 'brawl', chop: 'brawl', kick: 'brawl', brawl: 'brawl', cheat: 'brawl', weapon: 'brawl', corner: 'brawl',
  grapple: 'tech', throw: 'tech', hold: 'tech', submission: 'tech', suplex: 'tech', pin: 'tech', power: 'power', aerial: 'aerial', highspot: 'aerial' };
// which stat makes a move look good
const CAT_SKILL = { strike: ['brawl', 'spd'], chop: ['brawl', 'str'], kick: ['agi', 'spd'], brawl: ['brawl', 'toughness'], cheat: ['brawl', 'acting'], weapon: ['brawl', 'acting'],
  corner: ['brawl', 'spd'], grapple: ['tech', 'str'], throw: ['tech', 'agi'], hold: ['tech', 'psychology'], submission: ['tech', 'str'], suplex: ['tech', 'str'],
  pin: ['tech', 'spd'], power: ['str', 'tech'], aerial: ['air', 'agi'], highspot: ['air', 'agi'] };
const PHASE_CATS = {
  feel: ['grapple', 'hold', 'throw', 'strike'],
  shine: ['strike', 'chop', 'kick', 'throw', 'grapple', 'power', 'aerial'],
  cutoff: ['cheat', 'brawl', 'strike', 'kick'],
  heat: ['brawl', 'cheat', 'hold', 'submission', 'strike', 'kick', 'power', 'suplex', 'weapon'],
  hope: ['strike', 'chop', 'kick', 'aerial', 'pin'],
  comeback: ['strike', 'chop', 'kick', 'power', 'aerial', 'highspot', 'corner', 'throw'],
  nearfall: ['power', 'aerial', 'highspot', 'suplex', 'grapple', 'submission'],
};
const G = (id, name, cat, anim, dmg, pop, setup, result, extra) => Object.assign({ id, name, cat, anim, tier: 1, dmg, pop, risk: 0, req: {}, setup, result, blood: 0, era: 1960 }, extra || {});
const GENERIC = { // moves anybody can throw if their sheet is thin
  feel: G('_lockup', 'collar-and-elbow tie-up', 'grapple', 'lockup', 1, 1, 'standing', 'stand'),
  strike: G('_punch', 'right hand', 'strike', 'punch', 3, 2, 'standing', 'hurt'),
  stomp: G('_stomp', 'stomp', 'brawl', 'stomp', 3, 1, 'grounded', 'down'),
  elbow: G('_elbow', 'elbow drop', 'brawl', 'elbowdrop', 4, 2, 'grounded', 'down'),
  rake: G('_rake', 'eye rake', 'cheat', 'eyerake', 2, 2, 'standing', 'hurt', { cheat: true }),
  choke: G('_choke', 'choke on the ropes', 'cheat', 'choke', 2, 2, 'standing', 'hurt', { cheat: true }),
  whip: G('_whip', 'Irish whip', 'throw', 'irishwhip', 1, 1, 'standing', 'running'),
  cwhip: G('_cwhip', 'whip into the corner', 'throw', 'irishwhip', 2, 1, 'standing', 'corner'),
  ten: G('_ten', 'ten punches in the corner', 'corner', 'tenpunch', 5, 6, 'corner', 'hurt'),
  clothes: G('_clothes', 'clothesline', 'strike', 'clothesline', 5, 4, 'running', 'down'),
  rollup: G('_rollup', 'small package', 'pin', 'rollup', 1, 5, 'standing', 'down'),
  object: G('_object', 'foreign object from the tights', 'cheat', 'foreignobject', 10, 6, 'standing', 'down', { cheat: true, blood: 0.35 }),
  chair: G('_chair', 'steel chair', 'weapon', 'chairshot', 12, 7, 'standing', 'down', { cheat: true, blood: 0.3 }),
  cage: G('_cageram', 'face first into the cage', 'brawl', 'cageram', 8, 7, 'standing', 'hurt', { blood: 0.4 }),
  climb: G('_climb', 'climbs for the top of the cage', 'highspot', 'cageclimb', 0, 6, 'standing', 'stand'),
  post: G('_post', 'into the ring post', 'brawl', 'postslam', 7, 5, 'standing', 'hurt', { blood: 0.3 }),
  blade: G('_blade', 'busted open', 'brawl', 'bladejob', 3, 8, 'standing', 'hurt'),
  bump: G('_bump', 'the referee gets wiped out', 'brawl', 'refbump', 0, 4, 'standing', 'stand'),
  powder: G('_powder', 'powder in the eyes', 'cheat', 'powder', 2, 6, 'standing', 'hurt', { cheat: true }),
  cover: G('_cover', 'cover', 'pin', 'cover', 0, 3, 'grounded', 'down'),
};

function moveScore(w, mv) { // can they do it, and how well (0..1)
  const req = mv.req || {}; let short = 0;
  for (const k in req) short += Math.max(0, req[k] - (w.stats[k] || 0));
  const m = (w.moves.find(x => x.id === mv.id) || { m: 50 }).m;
  return clamp(m / 100 - short / 100, 0.05, 1);
}
const setupOK = (mv, st) => {
  const s = mv.setup || 'standing';
  if (st === 'down') return s === 'grounded' || s === 'top';
  if (st === 'corner') return s === 'corner' || s === 'standing';
  if (st === 'running') return s === 'running' || s === 'standing';
  return s === 'standing' || s === 'behind' || s === 'running' && false;
};
function pickMove(w, phase, defState, isHeel, noDQ) {
  const cats = PHASE_CATS[phase] || PHASE_CATS.shine;
  let list = w.moves.map(x => moveOf(x.id)).filter(mv => mv.id !== w.finisher && setupOK(mv, defState));
  let inPhase = list.filter(mv => cats.includes(mv.cat));
  if (inPhase.length) list = inPhase;
  if (!isHeel && !noDQ) list = list.filter(mv => !mv.cheat && mv.cat !== 'cheat' && mv.cat !== 'weapon');
  if (phase === 'feel') list = list.filter(mv => mv.tier <= 2);
  if (phase === 'nearfall') list = list.filter(mv => mv.tier >= 2) || list;
  if ((mv => mv)(list).length === 0) {
    if (defState === 'down') return chance(0.5) ? GENERIC.stomp : GENERIC.elbow;
    if (defState === 'corner') return GENERIC.ten;
    if (defState === 'running') return GENERIC.clothes;
    if (phase === 'feel') return GENERIC.feel;
    if ((phase === 'heat' || phase === 'cutoff') && isHeel) return chance(0.5) ? GENERIC.rake : GENERIC.choke;
    return GENERIC.strike;
  }
  return wpick(list, mv => (moveScore(w, mv) + 0.1) * (1 + mv.tier * 0.25) * ((phase === 'heat' || phase === 'cutoff') && (mv.cheat || mv.cat === 'cheat') ? 1.7 : 1) * (mv.sig ? 1.4 : 1));
}

const SAY = {
  feel: ['{a} and {d} lock up — feeling each other out.', '{a} goes to a {m}. Textbook stuff here at ringside.', 'A {m} from {a}. The old-timers in the front row nod.'],
  shine: ['{a} fires up! {m} on {d}!', 'The crowd is behind {a} — {m}!', '{d} bails to the floor after that {m}!', '{a} with the {m}. {d} is reeling!'],
  cutoff: ['{a} goes low behind the referee\'s back — {m}! The momentum has changed!', '{a} takes a powder, then catches {d} coming in — {m}!'],
  heat: ['{a} goes to the eyes! The referee missed it!', '{a} with a {m}. These fans want blood.', '{a} cuts off the ring — {m}, and a choke on the ropes!', '{m}! {a} is mugging {d} out here!', 'A {m} from {a}. {d} is selling it like he\'s been hit by a truck.'],
  hope: ['{a} fights out — {m}! A glimmer of hope!', 'Here comes {a}... {m}!'],
  comeback: ['{a} is FIRING UP! {m}!', '{a} with a {m}! The roof is coming off this {venue}!', 'Ten punches in the corner — the crowd counts along!', '{a} ducks — {m}! {d} is in trouble!'],
  nearfall: ['{a} hits the {m}!', '{m}! {a} goes for broke!', 'A {m} out of nowhere!'],
  cover: ['Cover — ONE — TWO — {d} kicks out!', 'Hook the leg! Two-and-seven-eighths!', 'ONE! TWO! NO! {d} gets a shoulder up!'],
  finish: ['{a} hits the {m}!', '{a} sets him up... {m}!'],
  pin: ['ONE! TWO! THREE! It\'s over!', 'One-two-three! That\'s all she wrote!'],
  sub: ['{a} locks in the {m}! {d} has nowhere to go — the referee calls for the bell!'],
  rollup: ['{a} rolls {d} up out of NOWHERE — ONE, TWO, THREE! Upset!'],
  cheat: ['{a} grabs the tights — feet on the ropes — ONE, TWO, THREE! Robbery!', 'With the ref down, {a} uses a foreign object — {m} — and steals it!'],
  interference: ['{mgr} trips {d} from the floor! {a} covers — THREE!', 'Run-in! {mgr} gets involved — and {a} steals it!'],
  dq: ['{a} snaps — a chair shot! The referee has no choice: DISQUALIFICATION!'],
  countout: ['They brawl into the third row... {a} slides back in at nine! Count-out!'],
  doublecount: ['Both men brawling on the floor... EIGHT... NINE... TEN! Double count-out! The fans are livid!'],
  timelimit: ['The bell! The time limit has expired! A draw — and a standing ovation!'],
  screwjob: ['The ref counts FAST — ONE-TWO-THREE! {d}\'s shoulder was up! Garbage is flying into the ring!'],
  escape: ['{a} goes over the top of the cage — and down to the floor! He escapes!'],
  bloodstop: ['{d} is a crimson mask and the referee waves it off! The ring looks like a slaughterhouse!'],
  firstblood: ['{d} is BLEEDING! The bell rings — {a} wins the First Blood match!'],
  botch: ['Uh-oh. {a} slips on the {m}. That looked... not good.', '{a} botches the {m} — the smart marks are howling.'],
  tag: ['HOT TAG! {a} comes in like a house of fire!'],
  blade: ['{d} is BUSTED OPEN! Blood is pouring down his face!', 'Oh my — {d} is bleeding! {a} smells blood and goes after the cut!'],
  hardway: ['{d} has been split open the hard way!'],
  bump: ['The referee is down! {a} accidentally wiped him out!'],
  cage: ['{a} rams {d} face-first into the steel!', '{a} rakes {d}\'s face across the cage!'],
  climb: ['{a} climbs for the top of the cage — {d} drags him back down!'],
  outside: ['They spill to the floor — {a} rams {d} into the ring post!'],
  angle: {
    beatdown: '{a} won\'t stop! Stomps, chokes, the whole side is beating {d} down after the bell!',
    save: '{a} hits the ring with a chair! The heels scatter — that\'s a save!',
    runin: '{a} jumps the rail and attacks {d}! Where did HE come from?!',
    turn: '{a} turns! {a} TURNS! This place has gone insane!',
    challenge: '{a} grabs the house mic: "Next week, {d}, it\'s you and me — and bring your lunch."',
    blood: '{a} pulls something out of his trunks — {d} is busted wide open after the bell! The ringside ladies are fainting.',
  },
};
function say(key, o) {
  const arr = Array.isArray(SAY[key]) ? SAY[key] : [SAY[key]];
  return pick(arr).replace(/\{(\w+)\}/g, (_, k) => o[k] != null ? o[k] : '');
}
const short = w => w ? w.name.replace(/"[^"]*"\s*/, '').split(' ').slice(-1)[0] : '';

function lineupPhases(beats, faceHeel) {
  const p = [];
  const n = Math.max(6, beats);
  const feel = Math.max(1, Math.round(n * 0.1)), shine = Math.max(1, Math.round(n * 0.18)), cutoff = 1, heat = Math.max(1, Math.round(n * 0.27));
  const hope = 1, comeback = Math.max(1, Math.round(n * 0.18)), near = Math.max(1, n - feel - shine - cutoff - heat - hope - comeback);
  for (let i = 0; i < feel; i++) p.push('feel');
  for (let i = 0; i < shine; i++) p.push('shine');
  if (faceHeel) p.push('cutoff');
  for (let i = 0; i < heat; i++) p.push('heat');
  p.push('hope');
  for (let i = 0; i < comeback; i++) p.push('comeback');
  for (let i = 0; i < near; i++) p.push('nearfall');
  return p;
}

/**
 * Simulate a booked match.
 * @param {object} M the booked match: { type, a:[ids], b:[ids], winner:'a'|'b'|'draw', finish, stip, length, angle, angleBy, belt, blood, approach:{id:...}, plan:{id:...} }
 * @param {object} cx context: { region, venueTier, venueName, feudHeat, stale, ref:{crooked,fastCount}, bloodOK }
 * @returns {object} result: beats[], stars, crowd, injuries[], botches, bled{id:level}, winners, losers, notes[], ...
 */
function simulateMatch(M, cx) {
  const yr = yearOf(S.day);
  const reg = S.regions[cx.region] || { taste: {} };
  const taste = reg.taste || {};
  const A = M.a.map(id => S.wrestlers[id]).filter(Boolean), B = M.b.map(id => S.wrestlers[id]).filter(Boolean);
  const all = A.concat(B);
  const stip = STIPS[M.stip] || STIPS.none;
  const appr = M.approach || {};
  let finish = M.finish || 'clean';
  if (stip.noDQ && (finish === 'dq' || finish === 'countout' || finish === 'doublecount')) finish = 'cheat';
  if (finish === 'escape' && !stip.cage) finish = 'clean';
  if (M.stip === 'firstblood') finish = M.winner === 'draw' ? 'doublecount' : 'firstblood';
  if (finish === 'firstblood' && M.stip !== 'firstblood') finish = 'bloodstop';
  if (M.winner === 'draw' && !['timelimit', 'doublecount'].includes(finish)) finish = 'doublecount';
  if (M.winner !== 'draw' && ['timelimit', 'doublecount'].includes(finish)) finish = 'clean';
  const faceSide = (A[0] && A[0].align === 'face') || !(B[0] && B[0].align === 'face') ? 'a' : 'b';
  const heelSide = faceSide === 'a' ? 'b' : 'a';
  const faceHeel = A[0] && B[0] && A[0].align !== B[0].align;
  const side = s => s === 'a' ? A : B;
  const winSide = M.winner === 'b' ? 'b' : 'a', loseSide = winSide === 'a' ? 'b' : 'a';
  let minutes = (LENGTHS[M.length] || LENGTHS.medium).min * (stip.len || 1) * rnd(0.85, 1.2);
  if (finish === 'timelimit') minutes = Math.max(minutes, 45);
  const nBeats = clamp(Math.round(minutes * tune.beatsPerMinute) + 3, 5, 40);
  const phases = lineupPhases(nBeats, faceHeel);
  const beats = []; const hp = { a: 100, b: 100 };
  const bleed = {}; all.forEach(w => bleed[w.id] = 0);
  let quality = 0, crowdSum = 0, botches = 0, bloodBeats = 0; const injuries = []; const notes = [];
  const legal = { a: 0, b: 0 }; let hotTagDone = false;
  const st = { a: 'stand', b: 'stand' }; // each side's legal man: stand | down | hurt | corner | running
  const tasteOf = mv => (taste[CAT_TASTE[mv.cat] || 'brawl'] || 1) * (mv.cat === 'cheat' || mv.cat === 'weapon' ? (stip.brawl || 1) : 1);
  const avg = (arr, k) => arr.reduce((s, w) => s + (w.stats[k] || 0), 0) / Math.max(1, arr.length);
  const legalOf = s => side(s)[legal[s] % side(s).length];
  let firstBleeder = null;
  const bladers = new Set();
  if (M.blood === 'a' || M.blood === 'both') A.slice(0, 1).forEach(w => bladers.add(w.id));
  if (M.blood === 'b' || M.blood === 'both') B.slice(0, 1).forEach(w => bladers.add(w.id));
  all.forEach(w => { if (appr[w.id] === 'blade') bladers.add(w.id); });
  if (M.stip === 'firstblood' && M.winner !== 'draw') bladers.add(side(loseSide)[0].id);
  const snap = () => ({ a: Math.round(hp.a), b: Math.round(hp.b) });
  const bleedSnap = () => Object.assign({}, bleed);
  function cut(w, how) {
    if (!w) return false;
    if (bleed[w.id] >= 3) return false;
    bleed[w.id] = Math.min(3, bleed[w.id] + 1);
    if (!firstBleeder) firstBleeder = w.id;
    return true;
  }
  function push(b) { b.hp = snap(); b.bleed = bleedSnap(); b.state = Object.assign({}, st); beats.push(b); }

  function doBeat(phase, atkSide, mvOverride, kind) {
    const att = legalOf(atkSide);
    const defSide = atkSide === 'a' ? 'b' : 'a';
    const def = legalOf(defSide);
    if (!att || !def) return;
    // a downed man gets back up for standing offence
    let dState = st[defSide];
    const mv = mvOverride || pickMove(att, phase, dState, att.align === 'heel' || appr[att.id] === 'cheat', stip.noDQ);
    if (dState === 'down' && !setupOK(mv, 'down')) dState = st[defSide] = 'stand';
    if ((dState === 'corner' || dState === 'running') && !setupOK(mv, dState)) dState = st[defSide] = 'stand';
    const generic = mv.id && mv.id[0] === '_';
    const sc = generic ? 0.7 : moveScore(att, mv);
    const novelty = (mv.era || 1970) > yr ? 1.35 : (mv.era || 1970) > yr - 3 ? 1.15 : 1;
    const tired = clamp((minutes * (beats.length / nBeats) * 3 - att.stats.stamina) / 100, 0, 0.4);
    const style = appr[att.id];
    let risk = (mv.risk || 0.02) * tune.botchScale * (1.35 - sc) * (1 + tired) * (novelty > 1 ? 1.3 : 1) * (1 + att.fatigue / 120) * (1.3 - (att.stats.timing || 50) / 160)
      * (style === 'highrisk' ? 1.8 : style === 'safe' ? 0.6 : 1);
    const botch = chance(risk);
    const ks = CAT_SKILL[mv.cat] || ['brawl', 'tech'];
    const skill = (att.stats[ks[0]] || 40) * 0.6 + (att.stats[ks[1]] || 40) * 0.4;
    let q = (sc * (0.15 + skill / 110) * 0.8 + def.stats.selling / 400) * (1 - att.fatigue / 350) * (style === 'stiff' ? 1.08 : 1);
    let crowd = (mv.pop || 2) / 10 * tasteOf(mv) * (0.55 + att.stats.charisma / 400 + (att.stats.aura || 40) / 400) * novelty;
    if (phase === 'comeback') crowd *= 1.25 + (att.stats.spd || 40) / 300;
    if (phase === 'nearfall') crowd *= 1.45;
    if (phase === 'heat' || phase === 'cutoff') crowd *= 0.85 + def.stats.selling / 220 + (att.stats.acting || 40) / 400;
    if (style === 'showboat' || style === 'highrisk') crowd *= 1.15;
    const v = { a: short(att), d: short(def), m: mv.name, venue: cx.venueName || 'building', mgr: '' };
    let text, result = 'hit';
    if (botch) {
      botches++; q *= 0.3; crowd *= 0.3; text = say('botch', v); result = 'botch';
      if (chance(0.35 * tune.injuryScale * (1.2 - (def.hidden.durability || def.stats.toughness) / 100) * (1 + (mv.tier || 1) * 0.15) * (1 + def.fatigue / 100) * (style === 'stiff' ? 1.5 : 1))) {
        const days = (mv.tier || 1) <= 1 ? irnd(2, tune.lightInjury) : irnd(4, 10 + mv.tier * 10);
        injuries.push({ id: def.id, days, how: `botched ${mv.name}` }); notes.push(`${def.name} hurt (${days} days)`);
      }
    } else text = say(kind || phase, v);
    // hardway blood
    let bladed = false;
    if (!botch && (mv.blood || 0) > 0 && chance((mv.blood || 0) * (stip.blood ? 1.5 : 1) * (1.15 - def.stats.toughness / 200))) {
      if (cut(def, 'hardway')) { bladed = true; text += ' ' + say('hardway', v); }
    }
    const dmg = (mv.dmg || 4) * (0.7 + att.stats.str / 300) * (1.2 - def.stats.toughness / 200) * (botch ? 0.3 : 1) * (style === 'stiff' ? 1.3 : 1);
    hp[defSide] = clamp(hp[defSide] - dmg, 3, 100);
    hp[atkSide] = clamp(hp[atkSide] + (att.stats.recovery || 40) / 120, 3, 100);
    if (bleed[def.id] > 0) { crowd *= 1 + 0.12 * bleed[def.id] * (taste.blood || 1); bloodBeats++; }
    quality += clamp(q, 0, 1.2); crowdSum += clamp(crowd, 0, 1.6);
    // what the move leaves the defender doing
    const res = mv.result || 'hurt';
    st[defSide] = botch ? 'stand' : (res === 'down' || res === 'downfront' || res === 'sit') ? 'down' : res === 'running' ? 'running' : res === 'corner' ? 'corner' : 'stand';
    if (mv.anim === 'irishwhip' && !botch) st[defSide] = mv.result === 'corner' ? 'corner' : 'running';
    st[atkSide] = 'stand';
    push({ phase, att: att.id, def: def.id, side: atkSide, move: mv.id, name: mv.name, anim: mv.anim || 'punch', cat: mv.cat, pose: mv.pose || 'punch',
      result, crowd: clamp(crowd, 0, 1.6), text, hardway: bladed });
    return { att, def, mv, botch };
  }
  function coverBeat(atkSide, kickout) {
    const att = legalOf(atkSide), def = legalOf(atkSide === 'a' ? 'b' : 'a');
    if (!att || !def) return;
    const v = { a: short(att), d: short(def) };
    push({ phase: 'cover', att: att.id, def: def.id, side: atkSide, move: '_cover', name: 'cover', anim: 'cover', cat: 'pin', pose: 'pin',
      result: kickout ? 'kickout' : 'pin', count: kickout ? 2 : 3, crowd: kickout ? 1.25 : 1.4, text: say(kickout ? 'cover' : 'pin', v) });
    crowdSum += kickout ? 1.25 : 1.4; quality += 0.6;
    st[atkSide === 'a' ? 'b' : 'a'] = 'stand';
  }
  function bladeBeat(victim) {
    const vSide = A.includes(victim) ? 'a' : 'b', aSide = vSide === 'a' ? 'b' : 'a';
    const att = legalOf(aSide);
    if (!att) return;
    if (!cut(victim, 'blade')) return;
    push({ phase: 'heat', att: att.id, def: victim.id, side: aSide, move: '_blade', name: 'busted open', anim: 'bladejob', cat: 'brawl', pose: 'punch', result: 'blade',
      crowd: 1.0 + 0.2 * (taste.blood || 1), text: say('blade', { a: short(att), d: short(victim) }) });
    crowdSum += 1.0 + 0.2 * (taste.blood || 1); quality += 0.7; bloodBeats++;
  }

  // ---- the body of the match
  let bladeAt = Math.floor(phases.length * 0.45);
  phases.forEach((ph, i) => {
    let who;
    if (ph === 'feel') who = i % 2 ? 'a' : 'b';
    else if (ph === 'shine' || ph === 'hope' || ph === 'comeback') who = faceHeel ? faceSide : (i % 2 ? 'a' : 'b');
    else if (ph === 'heat' || ph === 'cutoff') who = faceHeel ? heelSide : (i % 3 ? winSide : loseSide);
    else who = i % 2 ? winSide : loseSide; // near falls trade
    if (M.type === 'tag' && ph === 'comeback' && !hotTagDone) {
      hotTagDone = true; legal[faceSide]++;
      const tagger = legalOf(faceSide);
      if (tagger && side(faceSide).length > 1) { push({ phase: 'tag', att: tagger.id, def: tagger.id, side: faceSide, move: '_tag', name: 'hot tag', anim: 'tag', pose: 'taunt', result: 'tag', crowd: 1.25, text: say('tag', { a: short(tagger) }) }); crowdSum += 1.25; quality += 0.8; st[faceSide] = 'stand'; }
    }
    if (M.type === 'tag' && ph === 'heat' && chance(0.3)) legal[heelSide]++;
    // the blade job lands in the heat
    if (i === bladeAt && bladers.size) {
      [...bladers].forEach(id => { const w = S.wrestlers[id]; if (w && bleed[id] === 0) bladeBeat(w); });
    }
    // cage and outside spots
    if (stip.cage && (ph === 'heat' || ph === 'comeback') && chance(0.3)) {
      const r = doBeat(ph, who, GENERIC.cage, 'cage'); if (r && bleed[r.def.id] > 0 && bleed[r.def.id] < 3 && chance(0.4)) cut(r.def);
      return;
    }
    if (stip.cage && ph === 'nearfall' && chance(0.35)) { doBeat(ph, who, GENERIC.climb, 'climb'); return; }
    if (!stip.cage && (ph === 'heat') && chance(0.12 * (stip.brawl || 1))) { doBeat(ph, who, GENERIC.post, 'outside'); return; }
    const r = doBeat(ph, who);
    // a big move gets a cover
    if (r && !r.botch && (ph === 'nearfall' || (ph === 'comeback' && chance(0.3)) || (ph === 'heat' && chance(0.12))) && st[who === 'a' ? 'b' : 'a'] === 'down') coverBeat(who, true);
    // blood worsens under punishment
    if (r && bleed[r.def.id] > 0 && bleed[r.def.id] < 3 && (ph === 'heat' || stip.blood) && chance(0.22)) cut(r.def);
  });

  // ---- the finish
  const W = legalOf(winSide), L = legalOf(loseSide);
  let refDown = false;
  if (W && L) {
    const mgrW = W.manager && S.managers[W.manager];
    const v = { a: short(W), d: short(L), m: '', venue: cx.venueName, mgr: mgrW ? mgrW.name : (side(winSide)[1] ? side(winSide)[1].name : 'a mystery man') };
    if (['cheat', 'interference', 'screwjob'].includes(finish) && chance(0.6)) {
      refDown = true;
      push({ phase: 'finish', att: L.id, def: L.id, side: loseSide, move: '_bump', name: 'ref bump', anim: 'refbump', cat: 'brawl', pose: 'stand', result: 'refbump', crowd: 0.9, text: say('bump', { a: short(L) }) });
    }
    let mv = moveOf(W.finisher), key = 'finish', result = 'hit', follow = 'pin';
    if (finish === 'submission') { const subs = W.moves.map(x => moveOf(x.id)).filter(m => m.cat === 'submission' || m.cat === 'hold'); mv = subs.sort((a, b) => b.tier - a.tier)[0] || mv; key = 'sub'; result = 'submit'; follow = null; }
    if (finish === 'rollup') { mv = GENERIC.rollup; key = 'rollup'; result = 'pin'; follow = null; }
    if (finish === 'cheat') { mv = W.moves.map(x => moveOf(x.id)).find(m => m.cheat || m.cat === 'cheat' || m.cat === 'weapon') || (chance(0.5) ? GENERIC.object : GENERIC.chair); key = 'cheat'; }
    if (finish === 'interference') { mv = mgrW && mgrW.specialty === 'powder' ? GENERIC.powder : moveOf(W.finisher); key = 'interference'; }
    if (finish === 'dq') { mv = GENERIC.chair; key = 'dq'; result = 'dq'; follow = null; }
    if (finish === 'countout') { mv = GENERIC.post; key = 'countout'; result = 'countout'; follow = null; }
    if (finish === 'doublecount') { mv = GENERIC.post; key = 'doublecount'; result = 'draw'; follow = null; }
    if (finish === 'timelimit') { mv = GENERIC.feel; key = 'timelimit'; result = 'draw'; follow = null; }
    if (finish === 'screwjob') { key = 'screwjob'; }
    if (finish === 'escape') { mv = GENERIC.climb; key = 'escape'; result = 'escape'; follow = null; }
    if (finish === 'firstblood') { if (bleed[L.id] === 0) bladeBeat(L); key = 'firstblood'; result = 'firstblood'; follow = null; }
    if (finish === 'bloodstop') { if (bleed[L.id] < 2) { bladeBeat(L); cut(L); } mv = moveOf(W.finisher); key = 'bloodstop'; result = 'bloodstop'; follow = null; }
    v.m = mv.name;
    const att = finish === 'dq' ? L : W, def = finish === 'dq' ? W : L;
    const fCrowd = (finish === 'clean' || finish === 'submission' || finish === 'escape') ? 1.4 : finish === 'timelimit' ? 1.1 : finish === 'rollup' ? 1.0 : (finish === 'bloodstop' || finish === 'firstblood') ? 1.2 : 0.8;
    const text = say(key, Object.assign({}, v, finish === 'dq' ? { a: v.d, d: v.a } : {}));
    if (finish !== 'firstblood') {
      push({ phase: 'finish', att: att.id, def: def.id, side: finish === 'dq' ? loseSide : winSide, move: mv.id, name: mv.name, anim: mv.anim || 'punch', cat: mv.cat, pose: mv.pose || 'slam',
        result, crowd: fCrowd, text, finish });
      if ((mv.blood || 0) > 0.15 && finish === 'cheat') cut(def);
    } else push({ phase: 'finish', att: W.id, def: L.id, side: winSide, move: '_fb', name: 'first blood', anim: 'taunt', cat: 'brawl', pose: 'taunt', result: 'firstblood', crowd: fCrowd, text, finish });
    if (follow === 'pin') { st[loseSide] = 'down'; push({ phase: 'finish', att: W.id, def: L.id, side: winSide, move: '_cover', name: 'cover', anim: 'cover', cat: 'pin', pose: 'pin', result: 'pin', count: 3, crowd: fCrowd, text: say('pin', v), finish, fast: finish === 'screwjob' }); }
    crowdSum += fCrowd; quality += moveScore(W, mv);
  }

  // ---- post-match angle
  if (M.angle && M.angle !== 'none') {
    const heelGuy = side(heelSide)[0], faceGuy = side(faceSide)[0];
    const by = M.angleBy && S.wrestlers[M.angleBy];
    let text = '', att = heelGuy, def = faceGuy, anim = 'stomp';
    if (M.angle === 'beatdown') text = SAY.angle.beatdown.replace(/\{a\}/g, short(heelGuy)).replace(/\{d\}/g, short(faceGuy));
    if (M.angle === 'save') { att = by || faceGuy; def = heelGuy; anim = 'chairshot'; text = SAY.angle.save.replace(/\{a\}/g, short(att)); }
    if (M.angle === 'runin') { att = by || heelGuy; def = W || faceGuy; anim = 'clothesline'; text = SAY.angle.runin.replace(/\{a\}/g, short(att)).replace(/\{d\}/g, short(def)); }
    if (M.angle === 'turnA' || M.angle === 'turnB') { att = side(M.angle === 'turnA' ? 'a' : 'b')[0]; def = side(M.angle === 'turnA' ? 'b' : 'a')[0] || att; anim = 'taunt'; text = SAY.angle.turn.replace(/\{a\}/g, short(att)); }
    if (M.angle === 'challenge') { att = L || heelGuy; def = W || faceGuy; anim = 'taunt'; text = SAY.angle.challenge.replace(/\{a\}/g, short(att)).replace(/\{d\}/g, short(def)); }
    if (M.angle === 'blood') { att = heelGuy; def = faceGuy; anim = 'foreignobject'; text = SAY.angle.blood.replace(/\{a\}/g, short(att)).replace(/\{d\}/g, short(def)); cut(def); cut(def); }
    if (att && def) push({ phase: 'angle', att: att.id, def: def.id, side: 'a', move: '_angle', name: ANGLES[M.angle].name, anim, pose: 'stomp', result: 'angle', crowd: 1.1, text });
  }

  // ---- the numbers
  const n = Math.max(1, beats.length);
  const qual = quality / n, crowdAvg = crowdSum / n;
  const psych = Math.max(...all.map(w => w.stats.psychology)) * 0.6 + avg(all, 'psychology') * 0.4; // a veteran carries
  let chem = 0;
  if (faceHeel) chem += 0.06; else chem -= 0.06;
  const sizeGap = Math.abs(avg(A, 'str') - avg(B, 'str')); if (sizeGap > 30) chem += 0.03; // David and Goliath
  const styleClash = A[0] && B[0] ? Math.abs((A[0].stats.tech - A[0].stats.brawl) - (B[0].stats.tech - B[0].stats.brawl)) : 0;
  if (styleClash > 60) chem -= 0.04;
  let r = qual * 0.42 + psych / 100 * 0.2 + avg(all, 'selling') / 100 * 0.1 + avg(all, 'charisma') / 100 * 0.05 + avg(all, 'timing') / 100 * 0.04 + crowdAvg * 0.12 + chem;
  const staminaNeed = minutes * 3;
  const staminaShort = Math.max(0, staminaNeed - avg(all, 'stamina')) / 100; r -= staminaShort * 0.25;
  if (finish === 'timelimit' && avg(all, 'stamina') < 70) { r -= 0.12; notes.push('Blown up badly in a broadway.'); }
  const heat = cx.feudHeat || 0; r += heat / 100 * 0.22;
  const dirty = FINISHES[finish].dirty;
  let feudDelta = 0;
  if (heat > 45) {
    if (!dirty && (stip.blowoff || 1) > 1) { r += 0.08 * (stip.blowoff); notes.push('A blowoff that paid off.'); }
    if (dirty) { r -= tune.screwjobSour * heat / 100; feudDelta += tune.screwjobHeat; }
  } else if (dirty) feudDelta += tune.screwjobHeat * 0.6;
  if (finish === 'screwjob') feudDelta += tune.screwjobHeat * (cx.ref && cx.ref.crooked > 60 ? 1.4 : 1);
  r -= botches * 0.04;
  const stale = cx.stale || 0; r -= stale * 0.05;
  // blood: a good bloodbath sells in blood towns, and builds heat for the rematch
  const totalBleed = Object.values(bleed).reduce((a, b) => a + b, 0);
  if (totalBleed) { r += Math.min(0.12, totalBleed * 0.025) * (taste.blood || 1); feudDelta += totalBleed * 2; if (totalBleed >= 3) notes.push('A bloodbath.'); }
  if (stip.cage) r += 0.04;
  const stars = clamp(Math.round((r * 7.5 - 1.55) * 4) / 4, 0, 5);
  const bled = {}; Object.keys(bleed).forEach(id => { if (bleed[id]) bled[id] = bleed[id]; });
  return { beats, stars, stale: stale > 1, crowd: clamp(crowdAvg * (1 - stale * 0.12), 0, 1.5), injuries, botches, finish, minutes: Math.round(minutes),
    winners: M.winner === 'draw' ? [] : M[winSide].slice(), losers: M.winner === 'draw' ? [] : M[loseSide].slice(),
    winSide: M.winner === 'draw' ? null : winSide, faceSide, feudDelta, notes, bled, bloodBeats, cage: !!stip.cage, refDown };
}
