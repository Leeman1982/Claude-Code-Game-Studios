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
  cwhip: G('_cwhip', 'whip into the corner', 'throw', 'cornerwhip', 2, 1, 'standing', 'corner'),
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
  escape: G('_escape', 'climb over the top of the cage', 'highspot', 'cageescape', 0, 8, 'standing', 'stand'),
  forearm: G('_forearm', 'forearm smash', 'strike', 'forearm', 3, 2, 'standing', 'hurt'),
  kick: G('_kick', 'boot to the gut', 'kick', 'kick', 3, 2, 'standing', 'hurt'),
  slam: G('_slam', 'body slam', 'power', 'bodyslam', 5, 4, 'standing', 'down'),
  mare: G('_mare', 'snapmare', 'throw', 'snapmare', 3, 2, 'standing', 'down'),
  drag: G('_drag', 'arm drag', 'throw', 'armdrag', 3, 3, 'standing', 'down'),
  hip: G('_hip', 'hip toss', 'throw', 'hiptoss', 4, 3, 'standing', 'down'),
  kneed: G('_kneed', 'knee drop', 'brawl', 'kneedrop', 4, 2, 'grounded', 'down'),
  chin: G('_chin', 'chinlock', 'hold', 'chinlock', 2, 1, 'grounded', 'down'),
  head: G('_head', 'side headlock', 'hold', 'headlock', 2, 1, 'standing', 'hurt'),
  splash: G('_csplash', 'corner splash', 'corner', 'cornersplash', 6, 5, 'corner', 'hurt'),
  crab: G('_crab', 'Boston crab', 'submission', 'bostoncrab', 7, 5, 'grounded', 'down'),
  sleep: G('_sleep', 'sleeper hold', 'submission', 'sleeper', 6, 5, 'standing', 'hurt'),
  fig4: G('_fig4', 'figure-four leglock', 'submission', 'figurefour', 7, 6, 'grounded', 'down'),
  abar: G('_abar', 'arm bar', 'submission', 'groundarmbar', 6, 4, 'grounded', 'down'),
};

// ---- the four parts of a body a match can wear down
const PARTS = ['head', 'body', 'arms', 'legs'], PART_NAME = { head: 'head', body: 'back', arms: 'arm', legs: 'knee' };
const PART_HURT = { head: ['neck', 'jaw', 'head'], body: ['ribs', 'lower back'], arms: ['shoulder', 'elbow'], legs: ['knee', 'ankle'] };
const PART_ANIM = {
  head: /^(punch|forearm|headbutt|axehandle|superkick|bigboot|clothesline|lariat|ddt|neckbreaker|bulldog|piledriver|tombstone|brainbuster|sleeper|headlock|chinlock|cobraclutch|choke|claw|eyerake|foreignobject|powder|chairshot|bottleshot|cageram|postslam|tenpunch|divingheadbutt|cornerforearm|cornerclothes|cornerchoke|cornerknee|facesmash|topaxe|legdrop|flyingknee|bladejob|snapmare)$/,
  arms: /^(armbar|groundarmbar|hammerlock|armbreaker|shoulderbreaker|armdrag)$/,
  legs: /^(legstomp|legknee|legelbow|toehold|anklelock|shinkick|kneebreaker|dragonscrew|figurefour|legsweep)$/ };
// moves whose picture says one thing and whose name says another
const PART_ID = [[/^(Cloverleaf|Texas Cloverleaf|Torture Rack Cloverleaf|Stretch Muffler|Single-Leg Takedown|Double-Leg Takedown|Cane to the Knee|Wheelbarrow Bodyscissors|Inverted Deathlock)$/, 'legs'],
  [/^(Stomp on the Hand|Cobra Stretch|Octopus Hold|Crossface Chicken Wing|Full Nelson Slam|Double-Arm Slam)$/, 'arms'],
  [/^(High Kick|Side Thrust Kick|Roundhouse Kick|Spinning Heel Kick|Enzuigiri|Spinning Wheel Kick|Axe Kick|Knee to the Face|Headscissors Takedown|Hurricanrana|Headscissors Hold|Ground Headscissors|Armtriangle Choke|Flying Leg Drop|Boot Choke|Fist Drop|Hammer Fist|Flying Headscissors|Flying Forearm|Flying Clothesline|Top-Rope Hurricanrana|Russian Leg ?sweep|Russian Leg Sweep Elbow|STF)$/, 'head'],
  [/^(Kidney Punch|Body Blow|Body Scissors|Rake the Back|Chest Rake|Chair Across the Back|Belt Whip|Cane Crack|Chain Wrestling Sequence|Bearhug Slam)$/, 'body']];
const partOf = mv => { if (mv.part) return mv.part; const byName = PART_ID.find(x => x[0].test(mv.name)); return mv.part = byName ? byName[1] : Object.keys(PART_ANIM).find(k => PART_ANIM[k].test(mv.anim)) || 'body'; };
const noParts = () => ({ head: 0, body: 0, arms: 0, legs: 0 });
/** The part of a man a move asks the most of when HE does it: a lift needs the back and knees, a dive the knees, a hold the arms. */
const usesPart = mv => LIFTS.test(mv.anim) ? 'body' : ['top', 'running'].includes(mv.setup) || ['aerial', 'kick'].includes(mv.cat) ? 'legs' : ['hold', 'submission', 'strike', 'chop'].includes(mv.cat) ? 'arms' : null;
/** What a man goes after: whatever his big hold needs, or a weak spot a good mechanic picks out for the night. */
function gamePlan(w) {
  const fin = moveOf(w.finisher), p = partOf(fin); if (['hold', 'submission'].includes(fin.cat) || p === 'legs' || p === 'arms') return p;
  const n = k => w.moves.filter(x => partOf(moveOf(x.id)) === k).length, best = n('legs') >= n('arms') ? 'legs' : 'arms';
  return n(best) > 3 && chance(w.stats.tech / 140 + w.stats.psychology / 400) ? best : p;
}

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
const PART_RATE = { head: 0.75, body: 0.75, arms: 1.7, legs: 1.7 }, dmgy = mv => (mv.dmg || 0) >= 2;      // there are fewer ways to hurt a limb, and they do less to his wind
// clips that are not offence: they only ever play when the match calls for them
const NOT_A_MOVE = /^(tag|refbump|bladejob|taunt)$/;
// moves that pick a man off his feet: a lighter man may fail to lift a heavier one
const LIFTS = /^(bodyslam|gorillapress|backbreaker|suplex|brainbuster|german|bellytobelly|piledriver|powerslam|chokeslam|samoandrop|airplanespin|giantswing|atomicdrop|kneebreaker|shoulderbreaker)$/;
const CAGE_MOVE = mv => /^cage/.test(mv.id) || /^cage/.test(mv.anim);      // needs the mesh
const BODY_WEIGHT = { wiry: 190, lean: 215, stocky: 235, muscle: 255, heavy: 290, fat: 315, roided: 315, giant: 385, female: 140 };
const weightOf = w => w.weight || BODY_WEIGHT[w.look && w.look.body] || 235;
/** Picks a man's next move. mem: { oppHp, last:[ids], used:{id:n}, cage } = what this match has seen so far. */
function pickMove(w, phase, defState, isHeel, noDQ, mem) {
  const cats = PHASE_CATS[phase] || PHASE_CATS.shine, M = mem || { oppHp: 50, last: [], used: {}, cage: false };
  const legalMove = mv => mv.id !== w.finisher && !NOT_A_MOVE.test(mv.anim) && (M.cage || !CAGE_MOVE(mv)) && (isHeel || noDQ || !(mv.cheat || mv.cat === 'cheat')) && (noDQ || mv.cat !== 'weapon');
  const own = state => {
    let l = w.moves.map(x => moveOf(x.id)).filter(mv => legalMove(mv) && setupOK(mv, state));
    const inPhase = l.filter(mv => cats.includes(mv.cat)); if (inPhase.length > 2) l = inPhase;
    return phase === 'feel' ? l.filter(mv => mv.tier <= 2) : phase === 'nearfall' && l.some(mv => mv.tier >= 2) ? l.filter(mv => mv.tier >= 2) : l;
  };
  if (defState === 'corner' || defState === 'running') {      // he was just sent there: meet him with something made for it
    const fit = w.moves.map(x => moveOf(x.id)).filter(mv => legalMove(mv) && mv.setup === defState); if (fit.length) return wpick(fit, mv => (moveScore(w, mv) + 0.1) * (M.last.includes(mv.id) ? 0.15 : 1) / (1 + 0.5 * (M.used[mv.id] || 0)) * (partOf(mv) === M.target ? 1.5 : 1));
    return defState === 'running' ? GENERIC.clothes : chance(0.5) ? GENERIC.ten : GENERIC.splash;
  }
  let list = own(defState);
  if (defState === 'down' && chance(!list.length || phase === 'nearfall' ? 0.7 : 0.35)) list = own(defState = 'stand');      // pull him up for the next one
  // the same move again is worth less, and the big ones wait until the other man is worn down
  const fresh = mv => Math.pow(tune.repeatDrop, M.last.filter(id => id === mv.id).length) / (1 + 0.5 * (M.used[mv.id] || 0));
  const gate = mv => Math.exp(-tune.stageGate * Math.max(0, mv.tier - (2 + 3 * (1 - M.oppHp / 100))));
  const G0 = GENERIC, spare = defState === 'down' ? (phase === 'heat' ? [G0.stomp, G0.elbow, G0.kneed, G0.chin] : [G0.stomp, G0.elbow, G0.kneed]) : phase === 'feel' ? [G0.feel, G0.head, G0.drag]
    : phase === 'nearfall' ? [G0.slam, G0.hip, G0.mare] : (phase === 'heat' || phase === 'cutoff') && isHeel ? [G0.rake, G0.choke, G0.forearm, G0.kick] : [G0.strike, G0.forearm, G0.kick, G0.hip];
  // he keeps going back to the part he is working on, and to whatever is already hurt
  const hurt = M.parts || noParts(), smart = tune.partBias * (0.4 + w.stats.psychology / 160), work = mv => (['heat', 'nearfall', 'comeback', 'shine'].includes(phase) && partOf(mv) === M.target ? 1 + smart : 1) * (1 + 0.5 * hurt[partOf(mv)] / 100);
  if (!list.length) return wpick(spare, fresh);
  // everybody can throw a punch: the basics stay in the mix, and come up more as his own moves go stale
  return wpick(list.concat(spare), mv => spare.includes(mv) ? tune.basicsRate * fresh(mv) + 1e-4 : 1e-4 + fresh(mv) * gate(mv) * work(mv) * (cats.includes(mv.cat) ? 2 : 1) * (moveScore(w, mv) + 0.1) * (1 + mv.tier * 0.25) * ((phase === 'heat' || phase === 'cutoff') && (mv.cheat || mv.cat === 'cheat') ? 1.7 : 1) * (mv.sig ? 1.4 : 1));
}

const SAY = {
  feel: ['{a} and {d} lock up — feeling each other out.', '{a} goes to a {m}. Textbook stuff here at ringside.', 'A {m} from {a}. The old-timers in the front row nod.'],
  shine: ['{a} fires up! {m} on {d}!', 'The crowd is behind {a} — {m}!', '{d} wants no more of that {m}!', '{a} with the {m}. {d} is reeling!'],
  cutoff: [['lowblow', '{a} goes low behind the referee\'s back — {m}! The momentum has changed!'], '{a} catches {d} with the {m} — the momentum has changed!', '{a} takes a powder, then catches {d} coming in — {m}!'],
  heat: [['eyerake|powder', '{a} goes to the eyes! The referee missed it!'], '{a} with a {m}. These fans want blood.', ['choke', '{a} cuts off the ring — {m}, and the referee can only count!'], ['chinlock|headlock|bearhug|sleeper|armbar', '{a} slows it right down with the {m}. {d} is fading...'], '{a} cuts off the ring — {m}!', '{m}! {a} is mugging {d} out here!', 'A {m} from {a}. {d} is selling it like he\'s been hit by a truck.'],
  hope: ['{a} fights out — {m}! A glimmer of hope!', 'Here comes {a}... {m}!'],
  comeback: ['{a} is FIRING UP! {m}!', '{a} with a {m}! The roof is coming off this {venue}!', ['tenpunch', 'Ten punches in the corner — the crowd counts along!'], '{a} ducks — {m}! {d} is in trouble!'],
  nearfall: ['{a} hits the {m}!', '{m}! {a} goes for broke!', 'A {m} out of nowhere!'],
  target: ['{a} goes right back to that {p} — {m}!', '{m}! {a} is picking that {p} apart!', 'Smart wrestling from {a}: another {m}, straight at the bad {p}.', '{d} is holding his {p} — and {a} sees it! {m}!'],
  selling: ['{a} hits the {m} — but that {p} is killing him!', '{m}! And {a} is clutching his own {p}!'],
  limb: ['{a} goes for the {x} — his {p} GIVES OUT! {d} is on him with a {m}!', '{a} wants the {x}, but the {p} won\'t hold him! {m} from {d}!'],
  subPart: ['{a} locks in the {m} — on that bad {p}! {d} has nowhere to go — the referee calls for the bell!', 'The {m}! {a} has worked on that {p} all night, and {d} GIVES IT UP!'],
  cover: ['Cover — ONE — TWO — {d} kicks out!', 'ONE! TWO! {d} gets a shoulder up!'],
  coverOne: ['{a} goes for the cover — ONE — and {d} throws him right off!', 'ONE — no! {d} has plenty left.'],
  coverLast: ['Hook the leg! ONE! TWO! Two-and-seven-eighths! {d} got out by a whisker!', 'ONE! TWO! THR— NO! {d} GETS A SHOULDER UP! This {venue} cannot believe it!'],
  whip: ['{a} whips {d} into the ropes...', '{a} shoots {d} off the ropes...'],
  cwhip: ['{a} sends {d} hard into the corner!', '{d} hits the turnbuckles chest-high!'],
  reversal: ['{a} tries the {x} — {d} blocks it! {m}!', '{d} saw the {x} coming — {m}!', '{a} wants the {x}... NO! {d} counters with a {m}!'],
  nolift: ['{a} tries to get {d} up for the {x} — he CAN\'T LIFT HIM! {d} clubs him down!', '{a} strains for the {x}... {d} is just too big! {m}!'],
  lifted: ['{a} GOT HIM UP! {m} on the big man!', 'This time he has him — {m}! What power!'],
  setup: ['{a} drops {d} with a {m} — he has something in mind!', '{m}! {a} is setting {d} up!'],
  signal: ['{a} looks around the {venue}... he\'s calling for the {m}!', '{a} gives the signal — it\'s time for the {m}!'],
  survived: ['ONE! TWO! NO! {d} KICKED OUT OF THE {m}! NOBODY kicks out of that!'],
  swap: ['{a} tags in — and the referee never saw the exchange.', 'Quick tag — {a} keeps the pressure on.'],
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
  const plain = arr.filter(x => typeof x === 'string'), fit = arr.filter(x => typeof x !== 'string' && o.anim && new RegExp(x[0]).test(o.anim)).map(x => x[1]);
  return pick(fit.length && (!plain.length || chance(0.6)) ? fit : plain).replace(/\{(\w+)\}/g, (_, k) => o[k] != null ? o[k] : '').replace(/\b([Aa]) (?=[AEIOUaeiou])/g, '$1n ')
    .replace(/\b[Aa]n? (?=ten punches)/, '').replace(/(^|[!?.] )([a-z])/g, (_, x, y) => x + y.toUpperCase());      // "an arm drag"; sentences start with a capital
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
  if (M.stip === 'firstblood') finish = M.winner === 'draw' ? 'timelimit' : 'firstblood';
  if (finish === 'firstblood' && M.stip !== 'firstblood') finish = 'bloodstop';
  if (M.winner === 'draw' && finish !== 'timelimit') finish = stip.noDQ ? 'timelimit' : 'doublecount';     // nobody is counted out of a cage or a street fight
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
  const beats = []; const hp = {}; all.forEach(w => hp[w.id] = 100);      // health belongs to the man, so a fresh partner is fresh
  const spirit = { a: 50, b: 50 }, memory = { a: { last: [], used: {} }, b: { last: [], used: {} } }, hitAvg = { a: 5, b: 5 };
  let free = 0, reversals = 0, covers = 0, curBeat = 0, sealed = M.stip === 'firstblood'; const cantLift = {};     // free: beats that are not judged as wrestling
  const bleed = {}; all.forEach(w => bleed[w.id] = 0);
  // what each man has taken, part by part. He brings last week's aches with him.
  const parts = {}, began = {}; all.forEach(w => { const p = parts[w.id] = noParts(); PARTS.forEach(k => { p[k] = (w.wear ? w.wear[k] || 0 : 0) * tune.wearCarry; }); began[w.id] = Object.assign({}, p); });
  const plan = {}, worked = {}; all.forEach(w => { plan[w.id] = gamePlan(w); worked[w.id] = 0; }); let gaveOut = 0;
  const partSnap = s => { const w = legalOf(s), p = w ? parts[w.id] : noParts(); return PARTS.map(k => Math.round(p[k])); };
  const wornPart = p => PARTS.reduce((a, k) => p[k] > p[a] ? k : a, 'head');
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
  if (M.stip === 'firstblood') bladers.clear();             // the first cut ends it, so nobody bleeds before the finish
  const hpOf = s => { const w = legalOf(s); return w ? hp[w.id] : 0; }, snap = () => ({ a: Math.round(hpOf('a')), b: Math.round(hpOf('b')) });
  const bleedSnap = () => Object.assign({}, bleed);
  function cut(w, how) {
    if (!w || sealed) return false;
    if (bleed[w.id] >= 3) return false;
    bleed[w.id] = Math.min(3, bleed[w.id] + 1);
    if (!firstBleeder) firstBleeder = w.id;
    return true;
  }
  // where each side's health should be when the finish comes: the booked loser worn down, unless the win is a steal
  const stolen = ['rollup', 'cheat', 'interference', 'screwjob', 'dq', 'countout', 'doublecount', 'timelimit'].includes(finish);
  const goal = { [winSide]: clamp(92 - 2.2 * minutes, 30, 85), [loseSide]: Math.min(60, tune.loserHpEnd + 2 * Math.max(0, 18 - minutes)) + (stolen ? tune.stealHpBonus : 0) };
  function whoAt(ph, i) {
    if (ph === 'feel') return i % 2 ? 'a' : 'b';
    if (ph === 'shine' || ph === 'hope' || ph === 'comeback') return faceHeel ? faceSide : (i % 2 ? 'a' : 'b');
    if (ph === 'heat' || ph === 'cutoff') return faceHeel ? heelSide : (i % 3 ? winSide : loseSide);
    return i % 2 ? winSide : loseSide; // near falls trade
  }
  const hitsLeft = defSide => { let n = 0; for (let j = curBeat; j < phases.length; j++) if (whoAt(phases[j], j) !== defSide) n++; return Math.max(1, n); };
  const lift = (s, v) => { spirit[s] = clamp(spirit[s] + v, 0, 100); };
  function push(b, unjudged) { if (unjudged) free++; b.spirit = { a: Math.round(spirit.a), b: Math.round(spirit.b) }; b.hp = snap(); b.parts = { a: partSnap('a'), b: partSnap('b') }; b.bleed = bleedSnap(); b.state = Object.assign({}, st); beats.push(b); }

  /** A quick counter: something short of his own if he has it. */
  const counter = w => { const l = w.moves.map(x => moveOf(x.id)).filter(m => m.tier <= 2 && m.setup === 'standing' && ['strike', 'kick', 'chop', 'throw', 'grapple'].includes(m.cat) && !m.cheat && !NOT_A_MOVE.test(m.anim) && !CAGE_MOVE(m) && m.id !== w.finisher && !['lockup', 'irishwhip', 'cornerwhip'].includes(m.anim)); return l.length > 1 && chance(0.75) ? pick(l) : pick([GENERIC.hip, GENERIC.drag, GENERIC.kick]); };
  function doBeat(phase, atkSide, mvOverride, kind, o) {
    o = o || {};
    const att = legalOf(atkSide);
    const defSide = atkSide === 'a' ? 'b' : 'a';
    const def = legalOf(defSide);
    if (!att || !def) return;
    // a downed man gets back up for standing offence
    let dState = st[defSide];
    const mem = memory[atkSide]; mem.oppHp = hp[def.id]; mem.cage = !!stip.cage; mem.parts = parts[def.id]; mem.target = plan[att.id];
    const mv = mvOverride || pickMove(att, phase, dState, att.align === 'heel' || appr[att.id] === 'cheat', stip.noDQ, mem);
    // the other man has an answer: a counter takes the place of the move
    if (!mvOverride && dState !== 'down' && ['shine', 'heat', 'comeback', 'nearfall'].includes(phase)) {
      const answer = (kind2, cm, p) => { mem.last.push(mv.id); reversals++; lift(atkSide, -tune.spiritGain); return doBeat(phase, defSide, cm, kind2, { swapped: true, x: mv.name, tried: mv.id, by: att, p }); };
      const gap = weightOf(def) / weightOf(att), key = att.id + '>' + def.id;
      if (LIFTS.test(mv.anim) && gap > tune.liftGap && chance(clamp(1.5 * (gap - tune.liftGap) + (60 - (att.stats.str || 50)) / 100 + (hp[def.id] - 50) / 120, 0, 0.9))) { cantLift[key] = 1; return answer('nolift', GENERIC.forearm); }
      // a worn knee or back gives way under him
      const own = usesPart(mv), sore = own ? parts[att.id][own] : 0;
      if (mv.tier >= 2 && gaveOut < 2 && sore > tune.partFail && chance((sore - tune.partFail) / 100 * tune.partFailRate)) { gaveOut++; return answer('limb', counter(def), own); }
      if (cantLift[key] && LIFTS.test(mv.anim) && gap > tune.liftGap) { o.pop = 1.5; kind = 'lifted'; cantLift[key] = 0; }
      const sp = spirit[defSide], odds = sp >= 100 ? 0.5 : sp >= 81 ? 0.33 : sp >= 61 ? 0.25 : sp >= 31 ? 0.125 : sp >= 11 ? 0.06 : 0.03, early = mv.tier >= 3 ? (hp[def.id] >= 75 ? 4 : hp[def.id] >= 50 ? 2 : 1) : 1;
      if (mv.tier >= 2 && reversals < 1 + minutes / 6 && chance(Math.min(tune.revMax, tune.revScale * odds * early))) return answer('reversal', counter(def));
    }
    const repeated = mem.last.slice(-3).includes(mv.id); mem.last.push(mv.id); if (mem.last.length > 4) mem.last.shift(); mem.used[mv.id] = (mem.used[mv.id] || 0) + 1;
    if (dState === 'down' && !setupOK(mv, 'down')) dState = st[defSide] = 'stand';
    if ((dState === 'corner' || dState === 'running') && !setupOK(mv, dState)) dState = st[defSide] = 'stand';
    const generic = mv.id && mv.id[0] === '_';
    const sc = generic ? 0.7 : moveScore(att, mv);
    const novelty = (mv.era || 1970) > yr ? 1.35 : (mv.era || 1970) > yr - 3 ? 1.15 : 1;
    const tired = clamp((minutes * (beats.length / nBeats) * 3 - att.stats.stamina) / 100, 0, 0.4);
    const style = appr[att.id];
    let risk = (mv.risk || 0.02) * tune.botchScale * (1.35 - sc) * (1 + tired) * (novelty > 1 ? 1.3 : 1) * (1 + att.fatigue / 120) * (1 + (usesPart(mv) ? parts[att.id][usesPart(mv)] : 0) / 200) * (1.3 - (att.stats.timing || 50) / 160)
      * (style === 'highrisk' ? 1.8 : style === 'safe' ? 0.6 : 1);
    const botch = !o.swapped && !o.sure && chance(risk);
    const ks = CAT_SKILL[mv.cat] || ['brawl', 'tech'];
    const skill = (att.stats[ks[0]] || 40) * 0.6 + (att.stats[ks[1]] || 40) * 0.4;
    let q = (sc * (0.15 + skill / 110) * 0.8 + def.stats.selling / 400) * (1 - att.fatigue / 350) * (style === 'stiff' ? 1.08 : 1);
    let crowd = (mv.pop || 2) / 10 * tasteOf(mv) * (0.55 + att.stats.charisma / 400 + (att.stats.aura || 40) / 400) * novelty;
    if (phase === 'comeback') crowd *= 1.25 + (att.stats.spd || 40) / 300;
    if (phase === 'nearfall') crowd *= 1.45;
    if (phase === 'heat' || phase === 'cutoff') crowd *= 0.85 + def.stats.selling / 220 + (att.stats.acting || 40) / 400;
    if (style === 'showboat' || style === 'highrisk') crowd *= 1.15;
    const spot = partOf(mv), bad = parts[def.id][spot], mine = usesPart(mv);
    crowd *= 1 + 0.12 * Math.max(0, bad - 40) / 60;                     // hitting the sore spot: they wince with him
    crowd *= (1 - tune.spiritCrowd / 2 + tune.spiritCrowd * spirit[atkSide] / 100) * (o.pop || 1);
    const v = { a: short(o.by || att), d: short(o.by ? att : def), m: mv.name, x: o.x || '', anim: mv.anim, venue: cx.venueName || 'building', mgr: '', p: PART_NAME[o.p || spot] };
    let text, result = mv.cat === 'pin' ? 'kickout' : 'hit';
    if (botch) {
      botches++; q *= 0.3; crowd *= 0.3; text = say('botch', v); result = 'botch';
      if (chance(0.35 * tune.injuryScale * (1.2 - (def.hidden.durability || def.stats.toughness) / 100) * (1 + (mv.tier || 1) * 0.15) * (1 + def.fatigue / 100) * (0.85 + bad / 200) * (style === 'stiff' ? 1.5 : 1))) {
        const days = (mv.tier || 1) <= 1 ? irnd(2, tune.lightInjury) : irnd(4, 10 + mv.tier * 10);
        const where = pick(PART_HURT[spot]); injuries.push({ id: def.id, days, part: spot, how: `botched ${mv.name}, ${where}` }); notes.push(`${def.name} hurt: ${where} (${days} days)`); parts[def.id][spot] = Math.min(100, parts[def.id][spot] + 35);
      }
    } else {
      const go = ['heat', 'comeback', 'nearfall', 'shine'].includes(phase) && !kind, sore = mine ? parts[att.id][mine] : 0;
      if (go && bad >= tune.partTalk && spot === plan[att.id] && dmgy(mv) && chance(0.5)) text = say('target', v);
      else if (go && sore >= tune.partTalk + 15 && chance(0.3)) text = say('selling', Object.assign({}, v, { p: PART_NAME[mine] }));
      else text = say(kind || phase, v);
    }
    // hardway blood
    let bladed = false;
    if (!botch && (mv.blood || 0) > 0 && chance((mv.blood || 0) * (stip.blood ? 1.5 : 1) * (1.15 - def.stats.toughness / 200))) {
      if (cut(def, 'hardway')) { bladed = true; text += ' ' + say('hardway', v); }
    }
    const dmg = (mv.dmg || 4) * (0.7 + att.stats.str / 300) * (1.2 - def.stats.toughness / 200) * (botch ? 0.3 : 1) * (style === 'stiff' ? 1.3 : 1);
    hitAvg[defSide] += (dmg - hitAvg[defSide]) * 0.25;
    const pace = phase === 'finish' ? 1 : clamp((hp[def.id] - goal[defSide]) / (hitsLeft(defSide) * hitAvg[defSide]), 0.25, tune.paceMax);
    hp[def.id] = clamp(hp[def.id] - dmg * pace, 3, 100);
    if (!botch && dmgy(mv)) { parts[def.id][spot] = clamp(bad + dmg * Math.min(pace, 1.5) * tune.partScale * PART_RATE[spot] * (1 - bad / 160), 0, 100); if (spot === plan[att.id]) worked[att.id]++; }
    hp[att.id] = clamp(hp[att.id] + (att.stats.recovery || 40) / 120 * (1 - parts[att.id].body / 200), 3, 100);
    // spirit swings to the man on top, less for doing the same thing again, and both drift back to the middle
    const gain = botch ? -tune.spiritGain : tune.spiritGain * (0.6 + 0.2 * (mv.tier || 1)) * (repeated ? 0.5 : 1);
    lift(atkSide, gain); if (!botch) lift(defSide, -0.7 * gain * (1 + parts[def.id].head / 250));
    ['a', 'b'].forEach(k => { spirit[k] += clamp(50 - spirit[k], -tune.spiritDrift, tune.spiritDrift); });
    if (bleed[def.id] > 0) { crowd *= 1 + 0.12 * bleed[def.id] * (taste.blood || 1); bloodBeats++; }
    quality += clamp(q, 0, 1.2); crowdSum += clamp(crowd, 0, 1.6);
    // what the move leaves the defender doing
    const res = mv.result || 'hurt';
    st[defSide] = botch ? 'stand' : (res === 'down' || res === 'downfront' || res === 'sit') ? 'down' : res === 'running' ? 'running' : res === 'corner' ? 'corner' : 'stand';
    if ((mv.anim === 'irishwhip' || mv.id === '_cwhip') && !botch) st[defSide] = mv.result === 'corner' ? 'corner' : 'running';
    st[atkSide] = 'stand';
    push({ phase, att: att.id, def: def.id, side: atkSide, move: mv.id, name: mv.name, anim: mv.anim || 'punch', cat: mv.cat, pose: mv.pose || 'punch',
      result, crowd: clamp(crowd, 0, 1.6), text, hardway: bladed, ...(result === 'kickout' ? { count: 2 } : {}), ...(o.tried ? { reversed: o.tried } : {}) });
    return { att, def, mv, botch, dmg: mv.dmg || 4, swapped: !!o.swapped };
  }
  /** A cover that does not win. How close it comes depends on the last move, his health and both men's spirit. */
  function coverBeat(atkSide, lastDmg, kind) {
    const defSide = atkSide === 'a' ? 'b' : 'a', att = legalOf(atkSide), def = legalOf(defSide);
    if (!att || !def) return;
    const v = { a: short(att), d: short(def), m: kind ? moveOf(att.finisher).name : '', venue: cx.venueName || 'building' }, last = lastDmg <= 5 ? 10 : lastDmg <= 8 ? 15 : lastDmg <= 12 ? 20 : 25;
    const T = kind ? 87 : Math.min(87, tune.pinBase + spirit[atkSide] / 5 + last + 2 * covers - spirit[defSide] / 3 - 1.275 * hp[def.id] + tune.partFall * (Math.max(parts[def.id].head, parts[def.id].body) / 100 - 0.35));
    if (T < tune.coverMin) return;
    covers++; const one = T < 60, crowd = kind ? 1.55 : 0.55 + tune.nearFallPop * Math.max(0, T) / 87;
    push({ phase: 'cover', att: att.id, def: def.id, side: atkSide, move: '_cover', name: 'cover', anim: 'cover', cat: 'pin', pose: 'pin', near: Math.round(T),
      result: 'kickout', count: one ? 1 : 2, crowd, text: say(kind || (one ? 'coverOne' : T >= 82 ? 'coverLast' : 'cover'), v) });
    crowdSum += crowd; quality += 0.6; lift(defSide, one ? 4 : 8);
    st[defSide] = 'stand';
  }
  /** Sends him into the ropes or the corner; the next beat is the move that meets him. */
  function whipBeat(ph, atkSide, toCorner) {
    const defSide = atkSide === 'a' ? 'b' : 'a', att = legalOf(atkSide), def = legalOf(defSide), g = toCorner ? GENERIC.cwhip : GENERIC.whip; if (!att || !def) return;
    st[defSide] = toCorner ? 'corner' : 'running';
    push({ phase: ph, att: att.id, def: def.id, side: atkSide, move: g.id, name: g.name, anim: g.anim, cat: g.cat, pose: 'punch', result: 'hit', crowd: 0.5, text: say(toCorner ? 'cwhip' : 'whip', { a: short(att), d: short(def) }) }, true);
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
    const who = whoAt(ph, i), foe = who === 'a' ? 'b' : 'a'; curBeat = i;
    if (ph === 'hope') lift(who, 15);
    if (M.type === 'tag' && ph === 'comeback' && !hotTagDone) {
      hotTagDone = true; legal[faceSide]++;
      const tagger = legalOf(faceSide);
      if (tagger && side(faceSide).length > 1) { push({ phase: 'tag', att: tagger.id, def: tagger.id, side: faceSide, move: '_tag', name: 'hot tag', anim: 'tag', pose: 'taunt', result: 'tag', crowd: 1.25, text: say('tag', { a: short(tagger) }) }); crowdSum += 1.25; quality += 0.8; st[faceSide] = 'stand'; }
    }
    if (M.type === 'tag' && ph === 'heat' && side(heelSide).length > 1 && chance(0.3)) {
      legal[heelSide]++; const t = legalOf(heelSide); st[heelSide] = 'stand';
      push({ phase: 'tag', att: t.id, def: t.id, side: heelSide, move: '_tag', name: 'tag', anim: 'tag', pose: 'taunt', result: 'tag', quiet: true, crowd: 0.4, text: say('swap', { a: short(t) }) }, true);
    }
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
    if (['shine', 'heat', 'comeback', 'nearfall'].includes(ph) && st[foe] === 'stand' && chance(tune.whipRate)) whipBeat(ph, who, M.stip === 'strap' || M.stip === 'dogcollar' || chance(0.45));
    const r = doBeat(ph, who);
    // a big move gets a cover
    if (r && !r.botch && !r.swapped && r.mv.cat !== 'pin' && (ph === 'nearfall' || (ph === 'comeback' && chance(0.3)) || (ph === 'heat' && chance(0.12))) && st[foe] === 'down') coverBeat(who, r.dmg);
    // blood worsens under punishment
    if (r && bleed[r.def.id] > 0 && bleed[r.def.id] < 3 && (ph === 'heat' || stip.blood) && chance(0.22)) cut(r.def);
  });

  // ---- the finish
  const W = legalOf(winSide), L = legalOf(loseSide);
  let refDown = false, paid = false;
  if (W && L) {
    const mgrW = W.manager && S.managers[W.manager];
    const v = { a: short(W), d: short(L), m: '', venue: cx.venueName, mgr: mgrW ? mgrW.name : (side(winSide)[1] ? side(winSide)[1].name : 'a mystery man') };
    if (['cheat', 'interference', 'screwjob'].includes(finish) && chance(0.6)) {
      refDown = true;
      push({ phase: 'finish', att: L.id, def: L.id, side: loseSide, move: '_bump', name: 'ref bump', anim: 'refbump', cat: 'brawl', pose: 'stand', result: 'refbump', crowd: 0.9, text: say('bump', { a: short(L) }) }, true);
    }
    let mv = moveOf(W.finisher), key = 'finish', result = 'hit', follow = 'pin';
    if (finish === 'submission') { const isHold = m => m.cat === 'submission' || m.cat === 'hold', subs = W.moves.map(x => moveOf(x.id)).filter(isHold); const sore = m => m.tier + parts[L.id][partOf(m)] / 40 + (m.finisher ? 0.5 : 0); mv = isHold(mv) ? mv : subs.sort((a, b) => sore(b) - sore(a))[0] || pick((W.stats.tech || 40) > 55 ? [GENERIC.fig4, GENERIC.crab, GENERIC.abar] : [GENERIC.crab, GENERIC.sleep]); key = parts[L.id][partOf(mv)] >= tune.partTalk ? 'subPart' : 'sub'; v.p = PART_NAME[partOf(mv)]; result = 'submit'; follow = null; }
    if (finish === 'rollup') { mv = GENERIC.rollup; key = 'rollup'; result = 'pin'; follow = null; }
    if (finish === 'cheat') { mv = W.moves.map(x => moveOf(x.id)).filter(m => (stip.cage || !CAGE_MOVE(m)) && !NOT_A_MOVE.test(m.anim) && (m.cheat || m.cat === 'cheat' || m.cat === 'weapon') && (m.dmg || 0) >= 4).sort((x, y) => y.dmg - x.dmg)[0] || (chance(0.5) ? GENERIC.object : GENERIC.chair); key = 'cheat'; }
    if (finish === 'interference') { mv = mgrW && mgrW.specialty === 'powder' ? GENERIC.powder : moveOf(W.finisher); key = 'interference'; }
    if (finish === 'dq') { mv = GENERIC.chair; key = 'dq'; result = 'dq'; follow = null; }
    if (finish === 'countout') { mv = GENERIC.post; key = 'countout'; result = 'countout'; follow = null; }
    if (finish === 'doublecount') { mv = GENERIC.post; key = 'doublecount'; result = 'draw'; follow = null; }
    if (finish === 'timelimit') { mv = GENERIC.feel; key = 'timelimit'; result = 'draw'; follow = null; }
    if (finish === 'screwjob') { key = 'screwjob'; }
    if (finish === 'escape') { mv = GENERIC.escape; key = 'escape'; result = 'escape'; follow = null; }
    if (finish === 'firstblood') { sealed = false; if (bleed[L.id] === 0) bladeBeat(L); key = 'firstblood'; result = 'firstblood'; follow = null; }
    if (finish === 'bloodstop') { if (bleed[L.id] < 2) { bladeBeat(L); cut(L); } mv = moveOf(W.finisher); key = 'bloodstop'; result = 'bloodstop'; follow = null; }
    v.m = mv.name; v.anim = mv.anim; v.venue = v.venue || 'building';
    lift(winSide, Math.max(0, 80 - spirit[winSide])); curBeat = phases.length;
    // the finish is set up: he is put where the move needs him, and the big one is called for
    const takedown = w => { const l = w.moves.map(x => moveOf(x.id)).filter(m => m.setup === 'standing' && m.result === 'down' && m.tier <= 3 && ['power', 'throw', 'suplex', 'grapple'].includes(m.cat) && m.id !== w.finisher && !CAGE_MOVE(m)); return l.length ? pick(l) : pick([GENERIC.slam, GENERIC.mare]); };
    const place = () => {
      const need = mv.setup || 'standing';
      if ((need === 'grounded' || need === 'top') && st[loseSide] !== 'down') doBeat('finish', winSide, takedown(W), 'setup', { sure: true });
      else if (need === 'running' || need === 'corner') whipBeat('finish', winSide, need === 'corner');
      else if (need === 'standing' || need === 'behind') st[loseSide] = 'stand';
    };
    if (['clean', 'submission', 'screwjob', 'interference'].includes(finish)) {
      const call = () => push({ phase: 'finish', att: W.id, def: W.id, side: winSide, move: '_signal', name: 'signal', anim: 'taunt', cat: 'brawl', pose: 'taunt', result: 'hit', crowd: 1.2, text: say('signal', v) }, true);
      if (finish === 'clean' && minutes > 7 && chance(tune.signalRate)) call();
      if (finish === 'clean' && (M.length === 'epic' || (cx.feudHeat || 0) > 45) && chance(tune.finisherKick)) {   // the loser survives the first one
        place(); doBeat('finish', winSide, mv, 'finish', { sure: true }); if (st[loseSide] !== 'down') st[loseSide] = 'down'; coverBeat(winSide, mv.dmg || 10, 'survived');
      }
      place();
    }
    const att = finish === 'dq' ? L : W, def = finish === 'dq' ? W : L;
    const fCrowd = (finish === 'clean' || finish === 'submission' || finish === 'escape') ? 1.4 : finish === 'timelimit' ? 1.1 : finish === 'rollup' ? 1.0 : (finish === 'bloodstop' || finish === 'firstblood') ? 1.2 : 0.8;
    const text = say(key, Object.assign({}, v, finish === 'dq' ? { a: v.d, d: v.a } : {}));
    { const dl = finish === 'dq' ? W : L; if (!['escape', 'timelimit', 'firstblood'].includes(finish)) hp[dl.id] = clamp(hp[dl.id] - (mv.dmg || 4) * tune.finisherDmg, 3, 100); }
    if (finish !== 'firstblood') {
      push({ phase: 'finish', att: att.id, def: def.id, side: finish === 'dq' ? loseSide : winSide, move: mv.id, name: mv.name, anim: mv.anim || 'punch', cat: mv.cat, pose: mv.pose || 'slam',
        result, crowd: fCrowd, text, finish });
      if ((mv.blood || 0) > 0.15 && finish === 'cheat') cut(def);
    } else push({ phase: 'finish', att: W.id, def: L.id, side: winSide, move: '_fb', name: 'first blood', anim: 'taunt', cat: 'brawl', pose: 'taunt', result: 'firstblood', crowd: fCrowd, text, finish });
    if (follow === 'pin') { st[loseSide] = 'down'; push({ phase: 'finish', att: W.id, def: L.id, side: winSide, move: '_cover', name: 'cover', anim: 'cover', cat: 'pin', pose: 'pin', result: 'pin', count: 3, crowd: fCrowd, text: say('pin', v), finish, fast: finish === 'screwjob', revive: refDown && finish !== 'screwjob' }, true); }
    crowdSum += fCrowd; quality += moveScore(W, mv);
    const fp = partOf(mv); if (['clean', 'submission'].includes(finish) && fp === plan[W.id] && (['arms', 'legs'].includes(fp) ? worked[W.id] >= 3 && parts[L.id][fp] >= tune.partTalk : worked[W.id] >= 7 && parts[L.id][fp] >= tune.partTalk + 25)) { paid = true; notes.push(`${W.name} worked on the ${PART_NAME[fp]} all match, and the finish paid it off.`); }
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
    if (att && def) push({ phase: 'angle', att: att.id, def: def.id, side: 'a', move: '_angle', name: ANGLES[M.angle].name, anim, pose: 'stomp', result: 'angle', crowd: 1.1, text }, true);
  }

  // ---- the numbers
  const n = Math.max(1, beats.length - free);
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
  if (paid) r += tune.partStory;
  const stars = clamp(Math.round((r * 7.5 - 1.55) * 4) / 4, 0, 5);
  const wear = {}; all.forEach(w => { wear[w.id] = PARTS.map(k => Math.round(parts[w.id][k] - began[w.id][k])); });
  const bled = {}; Object.keys(bleed).forEach(id => { if (bleed[id]) bled[id] = bleed[id]; });
  return { beats, stars, stale: stale > 1, crowd: clamp(crowdAvg * (1 - stale * 0.12), 0, 1.5), injuries, botches, finish, minutes: Math.round(minutes),
    winners: M.winner === 'draw' ? [] : M[winSide].slice(), losers: M.winner === 'draw' ? [] : M[loseSide].slice(),
    winSide: M.winner === 'draw' ? null : winSide, faceSide, feudDelta, notes, bled, wear, bloodBeats, cage: !!stip.cage, refDown };
}
