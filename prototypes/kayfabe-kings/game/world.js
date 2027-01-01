// PROTOTYPE - NOT FOR PRODUCTION
// Question: Is booking a card and watching it play out deep enough for a full season?
// World state: the calendar, wrestlers, promotions, regions, the underworld ledger. Plain
// script; reads rng() and tune. v2: sixteen in-ring stats, a fifteen-trait backstage file,
// AI promotions with their own belts, three seats on one world.
'use strict';

// ---------------------------------------------------------------- helpers
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const pick = arr => arr[Math.floor(rng() * arr.length)];
const chance = p => rng() < p;
const rnd = (a, b) => a + rng() * (b - a);
const irnd = (a, b) => Math.floor(rnd(a, b + 1));
function wpick(items, wf) { // weighted pick
  let tot = 0; const ws = items.map(i => { const w = Math.max(0, wf(i)); tot += w; return w; });
  if (tot <= 0) return items.length ? items[Math.floor(rng() * items.length)] : null;
  let r = rng() * tot;
  for (let i = 0; i < items.length; i++) { r -= ws[i]; if (r <= 0) return items[i]; }
  return items[items.length - 1];
}
const money = n => (n < 0 ? '-$' : '$') + Math.abs(Math.round(n)).toLocaleString('en-US');
const pct = n => Math.round(n) + '%';
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------------------------------------------------------------- calendar
// Day 0 is Monday 5 January 1981.
const EPOCH = Date.UTC(1981, 0, 5);
const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DOW_LONG = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function dayDate(d) { return new Date(EPOCH + d * 86400000); }
function dateStr(d) { const t = dayDate(d); return `${DOW[d % 7]} ${MONTHS[t.getUTCMonth()]} ${t.getUTCDate()}, ${t.getUTCFullYear()}`; }
function shortDate(d) { const t = dayDate(d); return `${MONTHS[t.getUTCMonth()]} ${t.getUTCDate()} '${String(t.getUTCFullYear()).slice(2)}`; }
function yearOf(d) { return dayDate(d).getUTCFullYear(); }
function monthOf(d) { return dayDate(d).getUTCMonth(); }
function dayFromISO(iso) { const [y, m, dd] = String(iso).split('-').map(Number); return Math.round((Date.UTC(y, (m || 1) - 1, dd || 1) - EPOCH) / 86400000); }
const END_DAY = dayFromISO('1989-12-31');
function inflate(d) { return Math.pow(1 + tune.inflation, (d || 0) / 365); }

// ---------------------------------------------------------------- stats
const STAT_KEYS = ['str', 'agi', 'spd', 'tech', 'brawl', 'air', 'stamina', 'toughness', 'recovery', 'selling', 'psychology', 'timing', 'charisma', 'looks', 'aura', 'acting'];
const STAT_NAMES = { str: 'Strength', agi: 'Agility', spd: 'Speed', tech: 'Technique', brawl: 'Brawling', air: 'High-flying', stamina: 'Stamina', toughness: 'Toughness',
  recovery: 'Recovery', selling: 'Selling', psychology: 'Psychology', timing: 'Timing', charisma: 'Mic skills', looks: 'Physique', aura: 'Star aura', acting: 'Character work' };
const STAT_GROUPS = [['IN THE RING', ['str', 'agi', 'spd', 'tech', 'brawl', 'air']], ['THE BODY', ['stamina', 'toughness', 'recovery']], ['THE ART', ['selling', 'psychology', 'timing']], ['THE STAR', ['charisma', 'looks', 'aura', 'acting']]];
const HIDDEN_KEYS = ['ego', 'loyalty', 'pro', 'politics', 'ambition', 'temper', 'greed', 'drink', 'pills', 'coke', 'roids', 'gamble', 'party', 'durability', 'potential'];
const HIDDEN_NAMES = { ego: 'Ego', loyalty: 'Loyalty', pro: 'Professional', politics: 'Backstage politics', ambition: 'Ambition', temper: 'Temper', greed: 'Greed',
  drink: 'Booze', pills: 'Pills', coke: 'Cocaine', roids: 'Steroids', gamble: 'Gambling', party: 'Partying', durability: 'Durability', potential: 'Potential' };
const VICES = ['drink', 'pills', 'coke', 'roids', 'gamble', 'party'];
const BAD_TRAITS = ['ego', 'temper', 'greed', 'politics', 'drink', 'pills', 'coke', 'roids', 'gamble', 'party'];

let MOVE_BY_ID = {}, GIMMICK_BY_ID = {}, REGION_DATA = {}, NPC_BY_ID = {}, EVENT_BY_ID = {};
function indexData() {
  MOVE_BY_ID = {}; (window.MOVES || []).forEach(m => MOVE_BY_ID[m.id] = m);
  GIMMICK_BY_ID = {}; (window.GIMMICKS || []).forEach(g => GIMMICK_BY_ID[g.id] = g);
  REGION_DATA = {}; ((window.HISTORY && HISTORY.regions) || []).forEach(r => REGION_DATA[r.id] = r);
  NPC_BY_ID = {}; ((window.UNDERWORLD && UNDERWORLD.npcs) || []).forEach(n => NPC_BY_ID[n.id] = n);
  EVENT_BY_ID = {}; (window.EVENTS || []).forEach(e => EVENT_BY_ID[e.id] = e);
  // events that are only ever the next step of a chain never fire at random
  CHAIN_TARGETS = {};
  const walk = fx => (fx || []).forEach(f => { if (f.chain) CHAIN_TARGETS[f.chain] = true; if (f.then) walk(f.then); if (f.else) walk(f.else); });
  (window.EVENTS || []).forEach(e => (e.choices || []).forEach(c => walk(c.fx)));
}
let CHAIN_TARGETS = {};
const POSE_ANIM = { punch: 'punch', kick: 'kick', chop: 'chop', elbowdrop: 'elbowdrop', dropkick: 'dropkick', grapple: 'lockup', slam: 'bodyslam', pin: 'rollup', fly: 'topelbow', lift: 'gorillapress', hold: 'headlock', stomp: 'stomp', taunt: 'taunt' };
function moveOf(id) {
  const m = MOVE_BY_ID[id];
  if (m) { if (!m.anim) m.anim = POSE_ANIM[m.pose] || 'punch'; return m; }
  return { id, name: String(id).replace(/^_/, ''), cat: 'strike', anim: 'punch', tier: 1, req: {}, dmg: 5, stam: 4, pop: 2, risk: 0.02, pose: 'punch', finisher: false, era: 1970, desc: '', setup: 'standing', result: 'hurt', blood: 0 };
}

// ---------------------------------------------------------------- buildings
const VENUE_FALLBACK = [
  { tier: 0, name: 'Backyard', cap: 80, rent: 0, ticket: [2, 4], rep: 0 },
  { tier: 1, name: 'Barn', cap: 250, rent: 40, ticket: [3, 5], rep: 8 },
  { tier: 2, name: 'Legion Hall', cap: 600, rent: 150, ticket: [4, 6], rep: 20 },
  { tier: 3, name: 'Armory', cap: 1800, rent: 450, ticket: [5, 8], rep: 35 },
  { tier: 4, name: 'Civic Center', cap: 6000, rent: 1800, ticket: [6, 10], rep: 55 },
  { tier: 5, name: 'Coliseum', cap: 15000, rent: 6000, ticket: [8, 15], rep: 75 },
  { tier: 6, name: 'Stadium', cap: 60000, rent: 40000, ticket: [10, 35], rep: 90 },
];
function venueOf(tier) {
  let v;
  if (tier >= 6) v = ((window.NATIONAL && NATIONAL.venues) || [])[0] || VENUE_FALLBACK[6];
  else v = ((window.HISTORY && HISTORY.venues) || [])[tier] || VENUE_FALLBACK[tier];
  const fb = VENUE_FALLBACK[Math.min(6, tier)];
  const ticket = Array.isArray(v.ticket) ? v.ticket : typeof v.ticket === 'number' ? [Math.round(v.ticket * 0.7), Math.round(v.ticket * 1.6)] : (v.ticketRange || fb.ticket);
  if (tier >= 6) return { tier, name: v.name || fb.name, cap: v.cap || fb.cap, rent: v.rent != null ? v.rent : fb.rent, ticket, rep: Math.max(85, v.rep || 0), setup: v.setup || 0, note: v.notes || v.note || '' };
  return { tier, name: v.name || fb.name, cap: v.cap || v.capacity || fb.cap, rent: v.rent != null ? v.rent : fb.rent,
    ticket, rep: v.rep != null ? v.rep : (v.repNeeded != null ? v.repNeeded : (v.reputation != null ? v.reputation : fb.rep)),
    setup: v.setup || v.setupCost || 0, note: v.note || v.desc || v.notes || '' };
}

// ---------------------------------------------------------------- state
let S = null; // the whole save

function regionIds() { return Object.keys(S.regions); }
function townOf(tid) { const [rid, i] = String(tid).split(':'); return S.regions[rid] && S.regions[rid].towns[+i]; }
function townByName(rid, name) { const r = S.regions[rid]; return r && r.towns.find(t => t.name === name); }
function regionMiles(a, b) {
  const A = S.regions[a], B = S.regions[b];
  if (!A || !B) return 300;
  return Math.round(Math.hypot((A.x - B.x) * 2500, (A.y - B.y) * 1400));
}

/** Fill a wrestler from a roster entry: every v2 stat and trait, derived when the data lacks it. */
function newWrestler(r, employer) {
  const w = JSON.parse(JSON.stringify(r));
  const s = w.stats = w.stats || {};
  const d = (k, v) => { if (s[k] == null) s[k] = Math.round(clamp(v, 5, 99)); };
  ['str', 'agi', 'tech', 'brawl', 'stamina', 'toughness', 'charisma', 'psychology', 'selling', 'looks'].forEach(k => d(k, 40));
  d('spd', s.agi + irnd(-8, 8)); d('air', s.agi - 18 + irnd(-6, 10)); d('recovery', s.toughness + irnd(-10, 6));
  d('timing', s.psychology * 0.6 + s.tech * 0.3 + 8); d('aura', (s.charisma + s.looks) / 2 + irnd(-6, 6)); d('acting', s.charisma + irnd(-10, 8));
  const h = w.hidden = w.hidden || {};
  const dh = (k, v) => { if (h[k] == null) h[k] = Math.round(clamp(v, 0, 100)); };
  ['ego', 'loyalty', 'pro', 'temper', 'drink', 'party', 'gamble'].forEach(k => dh(k, 30));
  if (h.drugs != null) { dh('pills', h.drugs); dh('coke', h.drugs * 0.6); }
  dh('pills', 15); dh('coke', 8); dh('roids', (w.look && (w.look.body === 'roided' || w.look.body === 'muscle')) ? 45 : 12);
  dh('politics', h.ego * 0.6 + irnd(0, 20)); dh('ambition', 40 + irnd(0, 30)); dh('greed', 30 + irnd(0, 30));
  dh('durability', s.toughness * 0.8 + 15); dh('potential', Math.max(50, avgStat(w) + irnd(5, 25)));
  delete h.drugs;
  w.moves = (w.moves || []).filter(id => MOVE_BY_ID[id]).map(id => ({ id, m: irnd(55, 90) }));
  if (w.finisher && MOVE_BY_ID[w.finisher] && !w.moves.some(m => m.id === w.finisher)) w.moves.push({ id: w.finisher, m: 85 });
  if (!w.finisher || !MOVE_BY_ID[w.finisher]) {
    const f = w.moves.map(m => moveOf(m.id)).filter(m => m.finisher).sort((a, b) => b.tier - a.tier)[0];
    w.finisher = f ? f.id : (w.moves[0] && w.moves[0].id) || null;
  }
  if (!w.moves.length) w.moves = ['punch', 'bodyslam', 'headlock'].filter(id => MOVE_BY_ID[id]).map(id => ({ id, m: 60 }));
  w.pop = w.pop != null ? w.pop : 20;
  w.regionPop = {}; w.regionPop[w.region] = clamp(w.pop + 15, 0, 100);
  w.momentum = 0; w.morale = irnd(55, 75); w.fatigue = 0; w.injury = 0; w.miss = 0; w.heat = 0; w.health = 100;
  w.employer = employer || null;
  w.salary = Math.max(10, Math.round(w.salary || 50));
  w.contract = employer ? { perShow: w.salary, until: irnd(120, 500) } : null;
  w.xp = {}; w.record = { w: 0, l: 0, d: 0 }; w.worked = 0; w.ratings = []; w.bleeds = 0;
  w.manager = w.manager && (S.managers || {})[w.manager] ? w.manager : null;
  w.learning = null; w.age = w.age || irnd(22, 36);
  w.align = w.align === 'heel' ? 'heel' : 'face';
  w.look = w.look || {};
  w.addicted = {}; w.push = 40; w.friends = {}; w.wear = noParts();
  return fillMoves(w, r.lite);
}
/**
 * Fills out a man's move list so that he has something of his own for every moment of a match. The list follows his
 * style, his stats and the year, and is the same every time for the same man (it never touches the game's random numbers).
 * lite: a rookie's list, one of each. Safe to call again: it only adds what is missing.
 */
const MOVE_STYLE = { brawler: s => (s.brawl + s.toughness) / 2, technician: s => (s.tech + s.psychology) / 2, powerhouse: s => s.str, giant: s => s.str - 8, highflyer: s => (s.air + s.agi) / 2, showman: s => (s.charisma + s.acting) / 2, shooter: s => (s.tech + s.toughness) / 2 - 4, hardcore: s => (s.brawl + s.toughness) / 2 - 10, any: s => 45 };
const NOT_TAUGHT = /team|two-man|sandwich|double dropkick|ref |outside|apron|on the floor|into the ring|to the floor|illegal tag|handshake|whip reversal|duck and counter|leapfrog|irish whip|whip into|toss|brawl to|steps|guardrail|exposed|^gouge|^rub the cut|eyebrow|gash/i;
function fillMoves(w, lite) {
  const s = w.stats, yr = S ? yearOf(S.day) : 1981, k = lite ? 0 : clamp((avgStat(w) - 28) / 40, 0, 1), heel = w.align === 'heel', own = w.moves.map(x => moveOf(x.id)), fin = moveOf(w.finisher);
  const hash = t => { let h = 2166136261; for (const c of w.id + '|' + t) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); return ((h ^ h >>> 13) >>> 0) / 4294967296; };
  const rude = mv => mv.cheat || mv.cat === 'cheat', is = (set, cats) => mv => set.includes(mv.setup || 'standing') && (!cats || cats.includes(mv.cat)) && !rude(mv) && mv.cat !== 'weapon', n = (a, b) => lite ? 1 : Math.round(a + b * k);
  const slots = [
    [is(['standing'], ['strike', 'chop', 'kick', 'brawl']), lite ? 2 : n(3, 3)], [is(['standing'], ['grapple', 'throw', 'hold']), lite ? 2 : n(3, 2)], [is(['standing'], ['power', 'suplex', 'submission', 'highspot']), n(1, 3.4)],
    [is(['behind'], ['strike', 'kick', 'grapple', 'power', 'hold', 'submission', 'suplex', 'brawl']), lite ? 0 : n(0.6, 1)], [is(['grounded'], ['brawl', 'strike', 'kick', 'aerial', 'power']), n(1.4, 1.8)], [is(['grounded'], ['hold', 'submission']), n(1.2, 1.8)],
    [is(['corner'], ['chop', 'power', 'brawl', 'highspot', 'suplex', 'hold', 'corner']), n(1.2, 1.8)], [is(['running']), n(1, 1.7)], [is(['top']), s.air < 42 ? 0 : lite ? 0 : Math.round(0.7 + (s.air - 42) / 22)],
    [mv => mv.cat === 'pin' && !rude(mv) && mv.setup !== 'grounded' && mv.setup !== 'corner', lite ? 0 : n(0.4, 1)], [mv => heel && rude(mv) && mv.cat !== 'weapon' && mv.cat !== 'pin' && mv.setup !== 'behind', n(1, 2)], [mv => mv.cat === 'weapon', s.brawl >= 55 ? n(0.5, 1) : 0]];
  const cap = lite ? 1 : 1.6 + 3.2 * k, mean = Object.values(MOVE_STYLE).reduce((a, g) => a + g(s), 0) / 9, limb = ['arms', 'legs'].includes(partOf(fin)) ? partOf(fin) : s.tech >= 48 ? (hash('limb') < 0.5 ? 'arms' : 'legs') : null;      // a mechanic has a limb he likes to work on
  const can = (window.MOVES || []).filter(mv => (mv.era || 1950) <= yr && mv.tier <= cap && !NOT_TAUGHT.test(mv.name) && !CAGE_MOVE(mv) && !NOT_A_MOVE.test(mv.anim) && !['lockup', 'refbump', 'railthrow', 'postslam'].includes(mv.anim) && (mv.cat === 'weapon' || (mv.blood || 0) < 0.2)
    && Object.keys(mv.req || {}).reduce((a, q) => a + Math.max(0, mv.req[q] - (s[q] || 0)), 0) <= 4);
  if (limb && !lite) slots.push([mv => partOf(mv) === limb && mv.setup === 'standing', n(1, 1.6)], [mv => partOf(mv) === limb && mv.setup === 'grounded', n(1, 1.6)]);
  for (const [fits, want] of slots) {
    let have = own.filter(fits).length; if (have >= want) continue;
    const list = can.filter(mv => fits(mv) && !own.includes(mv));
    while (have < want && list.length) {
      const score = mv => { const sk = CAT_SKILL[mv.cat] || ['brawl', 'tech']; return ((MOVE_STYLE[mv.style] || MOVE_STYLE.any)(s) - mean) * 0.7 + (s[sk[0]] + s[sk[1]]) * 0.12 + mv.tier * 7 * k + hash(mv.id) * 30 - own.filter(o => o.anim === mv.anim).length * 9 - (mv.finisher ? 22 : 0) + (limb && partOf(mv) === limb ? 16 : 0); };
      let best = 0, bs = -1e9; list.forEach((mv, i) => { const v = score(mv); if (v > bs) { bs = v; best = i; } });
      const mv = list.splice(best, 1)[0], sk = CAT_SKILL[mv.cat] || ['brawl', 'tech']; own.push(mv); have++;
      w.moves.push({ id: mv.id, m: Math.round(lite ? 40 + hash('m' + mv.id) * 15 : clamp(44 + hash('m' + mv.id) * 24 + s[sk[0]] * 0.22, 40, 88)) });
    }
  }
  return w;
}
function avgStat(w) { const s = w.stats || {}; const ks = Object.keys(s); return ks.length ? ks.reduce((a, k) => a + (s[k] || 0), 0) / ks.length : 40; }

const MANAGER_DEFS = [
  { id: 'm_cane', name: 'Sir Reginald Crumpet', kind: 'cane', charisma: 82, cheat: 70, mic: 80, cut: 0.15, pay: 60, align: 'heel', specialty: 'cane', desc: 'An "English baronet" from Duluth with a loaded walking cane.', look: { body: 'lean', skin: '#f0c8a0', hair: 'balding', hairColor: '#c0c0c0', beard: 'moustache', gear: 'tux', gearColor: '#202020', gearColor2: '#f0f0f0', boots: '#101010', acc: 'tophat' } },
  { id: 'm_fur', name: '"Diamond" Desiree Dupree', kind: 'fur', charisma: 88, cheat: 55, mic: 86, cut: 0.2, pay: 90, align: 'heel', specialty: 'contacts', desc: 'Mink coat in July, a rolodex of every booker from Tampa to Tulsa.', look: { body: 'female', skin: '#e0a878', hair: 'long', hairColor: '#f0d050', gear: 'furcoat', gearColor: '#f0f0e0', gearColor2: '#c09030', boots: '#c02030', acc: 'sunglasses' } },
  { id: 'm_mil', name: 'Sgt. Buck Brannigan (Ret.)', kind: 'military', charisma: 70, cheat: 35, mic: 72, cut: 0.12, pay: 45, align: 'face', specialty: 'muscle', desc: 'Drill-sergeant cornerman. Swears he was at Inchon. He was not.', look: { body: 'heavy', skin: '#d8a070', hair: 'buzz', hairColor: '#606060', beard: 'none', gear: 'military', gearColor: '#506030', gearColor2: '#c0a040', boots: '#202020', acc: 'helmet' } },
  { id: 'm_wiz', name: 'The Great Zoltan', kind: 'wizard', charisma: 76, cheat: 85, mic: 70, cut: 0.18, pay: 70, align: 'heel', specialty: 'powder', desc: 'Throws "magic powder" (talc and cayenne) into babyfaces\' eyes.', look: { body: 'wiry', skin: '#c88858', hair: 'long', hairColor: '#e0e0e0', beard: 'full', gear: 'robe', gearColor: '#5020a0', gearColor2: '#f0d040', boots: '#301050', acc: 'none' } },
  { id: 'm_suit', name: 'Mo "The Mouth" Meltzer', kind: 'suit', charisma: 92, cheat: 45, mic: 95, cut: 0.22, pay: 110, align: 'heel', specialty: 'mouth', desc: 'Talks so fast the TV station bleeps him twice a week. Draws money.', look: { body: 'fat', skin: '#f0c8a0', hair: 'curly', hairColor: '#2a1a0a', beard: 'none', gear: 'suit', gearColor: '#c03020', gearColor2: '#f0e0a0', boots: '#402010', acc: 'chain' } },
  { id: 'm_suit2', name: 'Uncle Dewey Pettibone', kind: 'suit', charisma: 64, cheat: 20, mic: 60, cut: 0.1, pay: 30, align: 'face', specialty: 'money', desc: 'Kindly old trainer in a church suit. The marks trust him.', look: { body: 'stocky', skin: '#e0a878', hair: 'balding', hairColor: '#e0e0e0', beard: 'none', gear: 'suit', gearColor: '#405070', gearColor2: '#e0e0e0', boots: '#201810', acc: 'fedora' } },
];

/** A promotion run by the computer: rivals in every region, and later the national invader. */
function aiBelts(name) {
  return [
    { id: 'hw', name: `${name} Heavyweight Title`, short: 'HW', color: '#f0c020', holder: [], prestige: 40, history: [], tag: false },
    { id: 'tag', name: `${name} Tag Team Titles`, short: 'TAG', color: '#e06030', holder: [], prestige: 25, history: [], tag: true },
  ];
}

function newGame(opts) {
  indexData();
  const H = window.HISTORY || { regions: [] };
  S = {
    v: 2, seat: opts.seat || 'promoter', day: 0, over: null, won: false,
    promo: { name: opts.name || 'Backwoods Championship Wrestling', color: opts.color || '#e8b020', home: opts.region,
      cash: Math.round(tune.startCash), rep: 3, scandal: 0, office: 0, ownRing: false, payPolicy: 'fair',
      alliance: false, open: {}, tv: {}, school: false, refs: 1, promoBudget: tune.startAds, fanMail: 0, refId: null, bloodPolicy: 'allowed' },
    regions: {}, wrestlers: {}, managers: {}, rivals: {}, invader: null,
    loop: [], card: { matches: [], tv: { feature: [], angle: 'promo' } }, supercard: null,
    feuds: [], belts: [], ledger: [], week: null, news: [], pending: [], lastShows: [], flags: {},
    stats: { shows: 0, attendance: 0, bestGate: 0, bestRating: 0, bestShow: null, bloodShows: 0, cageMatches: 0, ppvBuys: 0 },
    under: 0, history: [], timelineDone: {}, me: null, eventLog: {}, chains: [],
    // ---- the underworld ledger
    legal: { press: 0, commission: 0, feds: 0, irs: 0 }, mob: 0, npc: {}, loans: [], bribes: {}, drugs: {}, skim: 0, scams: {},
    // ---- the national tier
    national: { on: false, cable: false, synd: 0, ppv: 0, merch: {}, celebs: [], share: 0, hq: false },
    refs: [],
  };
  // regions
  (H.regions || []).forEach(r => {
    const towns = (r.towns || []).map((t, i) => ({ id: `${r.id}:${i}`, name: t.name, pop: t.pop || 50000,
      maxTier: t.venue != null ? t.venue : (t.maxTier != null ? t.maxTier : (t.pop > 400000 ? 5 : t.pop > 150000 ? 4 : t.pop > 60000 ? 3 : 2)),
      miles: 0, lastShows: [] }));
    S.regions[r.id] = { id: r.id, name: r.name, states: r.states || '', x: r.x, y: r.y, towns,
      market: r.market || 5, tvMarket: r.tvMarket || 5, taste: Object.assign({ brawl: 1, tech: 1, aerial: 1, power: 1, mic: 1, blood: 1 }, r.taste || {}),
      culture: r.culture || '', fans: { player: 0, rival: 0, invader: 0 }, tvCost: 0, rivalId: null, econ: 1 };
  });
  regionIds().forEach(rid => S.regions[rid].towns.forEach((t, i) => t.miles = i === 0 ? 15 : irnd(40, 220)));
  // managers before wrestlers (wrestlers may name one)
  const mgrs = (window.MANAGERS && MANAGERS.length) ? MANAGERS : MANAGER_DEFS;
  mgrs.forEach(m => S.managers[m.id] = Object.assign({ employer: null, kind: m.kind || ({ cane: 'cane', powder: 'wizard', voodoo: 'wizard', mouth: 'suit', money: 'suit', contacts: 'fur', loadedpurse: 'fur', muscle: 'military' }[m.specialty] || 'suit'),
    mic: m.mic || m.charisma || 60, cheat: m.cheat || 40, charisma: m.charisma || 60, cut: m.cut || 0.15, pay: m.pay || 50 }, JSON.parse(JSON.stringify(m))));
  // rivals: a promotion in every region, with its own belts
  (H.regions || []).forEach(r => {
    if (!r.rival) return;
    const rv = r.rival, id = rv.id || ('r_' + r.id);
    S.rivals[id] = { id, name: rv.name, owner: rv.owner || 'The Old Man', region: r.id, strength: rv.strength || 50,
      aggression: rv.aggression != null ? rv.aggression : 0.5, color: rv.color || '#c03020', alive: true, cash: 20000 + (rv.strength || 50) * 600,
      belts: aiBelts(rv.name), booker: pick(['size', 'workers', 'talkers', 'family', 'blood']), alliance: true };
    S.regions[r.id].rivalId = id;
    S.regions[r.id].fans.rival = clamp((rv.strength || 50) * 0.75, 10, 80);
  });
  S.promo.open[opts.region] = true;
  S.regions[opts.region].fans.player = 2;
  // wrestlers: stars go to the rival of their region, greenhorns are free; some midcard free agents
  const ALIAS = { tennessee: 'memphis', uppermidwest: 'midwest', pacificnw: 'pacnw', centralstates: 'central' };
  (window.ROSTER || []).forEach(r0 => {
    const r = Object.assign({}, r0, { region: ALIAS[r0.region] || r0.region });
    if (!S.regions[r.region]) r.region = pick(regionIds());
    let emp = null;
    const rv = S.regions[r.region] && S.regions[r.region].rivalId;
    if ((r.pop || 0) >= 45 && rv) emp = chance(0.92) ? rv : null;
    else if (rv) emp = chance(0.7) ? rv : null;   // the cast is 5 a territory, so most of them are on the local books
    const w = newWrestler(r, emp);
    S.wrestlers[w.id] = w;
  });
  regionIds().forEach(rid => { for (let i = 0; i < (rid === opts.region ? 6 : 1); i++) { const g = genWrestler(rid, 'green'); S.wrestlers[g.id] = g; } });
  regionIds().forEach(rid => { for (let i = 0; i < 2; i++) { const g = genWrestler(rid, 'mid'); g.salary = Math.round(g.salary * 0.6); if (i === 0 && S.regions[rid].rivalId) { g.employer = S.regions[rid].rivalId; g.contract = { perShow: g.salary, until: irnd(120, 500) }; } S.wrestlers[g.id] = g; } });
  // managers work for whoever employs their clients
  Object.values(S.wrestlers).forEach(w => { if (w.manager && S.managers[w.manager] && w.employer && w.employer !== 'player') S.managers[w.manager].employer = w.employer; });
  // referees
  S.refs = (window.REFEREES || []).map(r => Object.assign({ employer: null }, JSON.parse(JSON.stringify(r))));
  const myRef = S.refs.find(r => r.region === opts.region && !r.employer) || S.refs[0];
  if (myRef && S.seat === 'promoter') { myRef.employer = 'player'; S.promo.refId = myRef.id; }
  // tag teams stay together
  S.teams = (window.TAGTEAMS || []).map(t => JSON.parse(JSON.stringify(t))).filter(t => t.members.every(id => S.wrestlers[id]));
  // six local hopefuls already answered your ad in the paper
  if (S.seat === 'promoter') Object.values(S.wrestlers).filter(w => !w.employer && w.region === opts.region && w.salary <= 40).sort((a, b) => a.salary - b.salary).slice(0, 6)
    .forEach(w => { w.employer = 'player'; w.contract = { perShow: w.salary, until: irnd(150, 300) }; });
  // AI champions: the most popular worker on each rival roster holds its title
  Object.values(S.rivals).forEach(rv => {
    const ros = promoRoster(rv.id).sort((a, b) => b.pop - a.pop);
    if (ros[0]) rv.belts[0].holder = [ros[0].id];
    const team = S.teams.find(t => t.members.every(id => S.wrestlers[id].employer === rv.id));
    if (team) rv.belts[1].holder = team.members.slice();
  });
  // your belts (vacant: crown your first champion in the ring)
  S.belts = [
    { id: 'hw', name: 'Heavyweight Championship', short: 'HW', color: '#f0c020', holder: [], prestige: 10, history: [], tag: false },
    { id: 'tv', name: 'Television Title', short: 'TV', color: '#c0c8d8', holder: [], prestige: 5, history: [], tag: false, needsTV: true },
    { id: 'tag', name: 'Tag Team Championship', short: 'TAG', color: '#e06030', holder: [], prestige: 5, history: [], tag: true },
  ];
  // the invader
  const inv = H.invader || {};
  S.invader = { name: inv.name || 'Titanic Wrestling Federation', owner: inv.owner || 'Vance McMasters Jr.', color: inv.color || '#3060ff',
    short: inv.short || 'INV', start: dayFromISO(inv.startDate || '1984-01-23'), active: false, strength: 0, regions: [], home: inv.homeRegion || 'northeast',
    buys: (inv.tvBuyOrder || regionIds().map((r, i) => ({ region: r, date: `${1984 + Math.floor(i / 2)}-0${1 + (i % 2) * 6}-01` }))).map(b => ({ region: b.region, day: dayFromISO(b.date) })),
    curve: inv.strength && typeof inv.strength === 'object' ? inv.strength : null, raidCurve: inv.raidChance && typeof inv.raidChance === 'object' ? inv.raidChance : null, bio: inv.ownerBio || '',
    belts: aiBelts(inv.short || 'National'), cash: 5e6 };
  S.invader.belts[0].name = `${inv.short || 'National'} World Heavyweight Title`; S.invader.belts[0].prestige = 70;
  const AL = H.alliance || {};
  S.alliance = { name: AL.name || 'National Wrestling Syndicate', short: AL.short || 'NWS', byTier: (AL.dues && AL.dues.byTier) || { 0: 25, 1: 50, 2: 100, 3: 200, 4: 350, 5: 600 },
    repNeeded: ((AL.rules || []).find(r => r.id === 'rep') || {}).minRep || 15, champ: (AL.champion && AL.champion.name) || 'The Traveling World Champion',
    champTitle: (AL.champion && AL.champion.title) || 'World Heavyweight Championship', guarantee: (AL.champion && AL.champion.guarantee) || 1500, protection: 1, benefits: AL.benefits || [],
    champId: null };
  // the alliance world champion: the biggest name in any member territory
  const top = Object.values(S.wrestlers).filter(w => w.employer && S.rivals[w.employer]).sort((a, b) => b.pop + ovr(b) - a.pop - ovr(a))[0];
  if (top) S.alliance.champId = top.id;
  // underworld NPC favour starts neutral
  Object.keys(NPC_BY_ID).forEach(id => S.npc[id] = 0);
  // the first loop: one backyard show on Saturday in the home hub
  const hub = S.regions[opts.region].towns[0];
  S.loop.push({ dow: 5, town: hub.id, tier: 0, price: venueOf(0).ticket[1] });
  if (S.seat === 'wrestler') setupWrestlerSeat(opts);
  if (S.seat === 'manager') setupManagerSeat(opts);
  S.week = freshWeek();
  if (S.seat === 'promoter') addNews(`${S.promo.name} is open for business in the ${S.regions[opts.region].name}. $${S.promo.cash} in the cigar box and a backyard booked for Saturday.`, 'good');
  return S;
}

function freshWeek() { return { start: S.day, gate: 0, merch: 0, tv: 0, other: 0, payoffs: 0, rent: 0, travel: 0, promo: 0, misc: 0, shows: 0, att: 0, ppv: 0, under: 0 }; }

// ---------------------------------------------------------------- queries
function roster() { return Object.values(S.wrestlers).filter(w => w.employer === 'player' && !w.retired && !w.dead); }
function promoRoster(emp) { return Object.values(S.wrestlers).filter(w => w.employer === emp && !w.retired && !w.dead); }
function freeAgents() { return Object.values(S.wrestlers).filter(w => !w.employer && !w.retired && !w.dead); }
function available(w) { return w && w.employer === 'player' && w.injury <= 0 && w.miss <= 0 && !w.retired && !w.dead; }
function isFit(w) { return w && w.injury <= 0 && w.miss <= 0 && !w.retired && !w.dead; }
function wName(id) { const w = S.wrestlers[id]; return w ? w.name : '???'; }
function ovr(w) { // the nerd number: in-ring overall
  const s = w.stats;
  return Math.round(0.1 * s.str + 0.07 * s.agi + 0.05 * s.spd + 0.12 * s.tech + 0.09 * s.brawl + 0.04 * s.air + 0.08 * s.stamina + 0.05 * s.toughness
    + 0.12 * s.psychology + 0.11 * s.selling + 0.07 * s.timing + 0.05 * s.charisma + 0.05 * (s.aura || s.charisma));
}
function starPower(w) { const s = w.stats; return Math.round(0.35 * s.charisma + 0.25 * (s.aura || 40) + 0.2 * s.looks + 0.2 * (s.acting || 40)); }
function drawPower(w, rid) { // how many butts in seats this wrestler puts there
  const rp = (w.regionPop && w.regionPop[rid]) || 0;
  return clamp(0.42 * w.pop + 0.33 * rp + 0.12 * w.stats.charisma + 0.08 * (w.stats.aura || 40) + 0.05 * w.stats.looks + w.momentum * 0.3 + (w.heat || 0) * 0.15, 0, 120);
}
function beltsOf(w) {
  const mine = S.belts.filter(b => b.holder.includes(w.id));
  const ai = [];
  Object.values(S.rivals).forEach(rv => (rv.belts || []).forEach(b => { if (b.holder.includes(w.id)) ai.push(b); }));
  (S.invader.belts || []).forEach(b => { if (b.holder.includes(w.id)) ai.push(b); });
  if (S.alliance.champId === w.id) ai.push({ id: 'world', name: S.alliance.champTitle, short: 'WORLD', color: '#ffe070', holder: [w.id] });
  return mine.concat(ai);
}
function feudOf(a, b) { return S.feuds.find(f => !f.done && ((f.a === a && f.b === b) || (f.a === b && f.b === a))); }
function askingPrice(w) { // what a wrestler thinks he's worth: his old rate, or what his name draws now
  const byPop = 15 + w.pop * w.pop * 0.075 + Math.max(0, beltsOf(w).length) * 60;
  const base = Math.max(w.salary, byPop) * inflate(S.day) * ((S.flags && S.flags.payrollMult) || 1) * (1 + (w.hidden.greed - 50) / 250);
  return Math.max(10, Math.round(base / 5) * 5);
}
function repTierMax() { let t = 0; for (let i = 0; i < 6; i++) if (S.promo.rep >= venueOf(i).rep) t = i; if (S.national.on && S.promo.rep >= venueOf(6).rep) t = 6; return t; }
const OFFICE = [
  { name: 'Kitchen Table', loop: 2, regions: 1, roster: 8, rent: () => 0 },
  { name: 'Storefront Office', loop: 4, regions: 2, roster: 14, rent: () => tune.officeRent1 },
  { name: 'Downtown Suite', loop: 6, regions: 4, roster: 22, rent: () => tune.officeRent2 },
  { name: 'Corner Office Tower', loop: 9, regions: 10, roster: 40, rent: () => tune.officeRent3 },
  { name: 'National Headquarters', loop: 14, regions: 10, roster: 70, rent: () => tune.officeRent4 },
];
function officeCost(t) { return [0, tune.officeCost1, tune.officeCost2, tune.officeCost3, tune.officeCost4][t]; }
function share(rid) {
  const f = S.regions[rid].fans, tot = f.player + f.rival + f.invader + 15;
  return { player: 100 * f.player / tot, rival: 100 * f.rival / tot, invader: 100 * f.invader / tot };
}
function dominated() { return regionIds().filter(r => share(r).player >= tune.winShare); }
/** National market share: every region weighted by its market size, plus cable reach. */
function nationalShare() {
  let tot = 0, me = 0, inv = 0;
  regionIds().forEach(r => { const m = S.regions[r].market, sh = share(r); tot += m; me += m * sh.player; inv += m * sh.invader; });
  return { player: me / Math.max(1, tot), invader: inv / Math.max(1, tot) };
}

// ---------------------------------------------------------------- news + ledger
function addNews(text, kind) { S.news.unshift({ day: S.day, text, kind: kind || 'info' }); if (S.news.length > 250) S.news.length = 250; }
function spend(amt, cat, note) {
  S.promo.cash -= amt; S.week[cat] = (S.week[cat] || 0) + amt;
  S.ledger.unshift({ day: S.day, amt: -amt, cat, note }); if (S.ledger.length > 500) S.ledger.length = 500;
}
function earn(amt, cat, note) {
  S.promo.cash += amt; S.week[cat] = (S.week[cat] || 0) + amt;
  S.ledger.unshift({ day: S.day, amt, cat, note }); if (S.ledger.length > 500) S.ledger.length = 500;
}
function legalHeat(k, n) { S.legal[k] = clamp((S.legal[k] || 0) + n, 0, 100); }
