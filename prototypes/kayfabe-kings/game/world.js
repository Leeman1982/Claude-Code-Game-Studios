// PROTOTYPE - NOT FOR PRODUCTION
// Question: Is booking a card and watching it play out deep enough for a full season?
// World state: the calendar, wrestlers, promotions, regions. Plain script; reads rng() and tune.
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
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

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
function dayFromISO(iso) { const [y, m, dd] = iso.split('-').map(Number); return Math.round((Date.UTC(y, (m || 1) - 1, dd || 1) - EPOCH) / 86400000); }
const END_DAY = dayFromISO('1989-12-31');
function inflate(d) { return Math.pow(1 + tune.inflation, (d || 0) / 365); }

// ---------------------------------------------------------------- data access (robust to missing fields)
const STAT_KEYS = ['str', 'agi', 'tech', 'brawl', 'stamina', 'toughness', 'charisma', 'psychology', 'selling', 'looks'];
const STAT_NAMES = { str: 'Strength', agi: 'Agility', tech: 'Technique', brawl: 'Brawling', stamina: 'Stamina', toughness: 'Toughness', charisma: 'Charisma', psychology: 'Psychology', selling: 'Selling', looks: 'Look' };
const HIDDEN_KEYS = ['ego', 'loyalty', 'pro', 'drink', 'drugs', 'party', 'gamble', 'temper'];
let MOVE_BY_ID = {}, GIMMICK_BY_ID = {}, REGION_DATA = {};
function indexData() {
  MOVE_BY_ID = {}; (window.MOVES || []).forEach(m => MOVE_BY_ID[m.id] = m);
  GIMMICK_BY_ID = {}; (window.GIMMICKS || []).forEach(g => GIMMICK_BY_ID[g.id] = g);
  REGION_DATA = {}; ((window.HISTORY && HISTORY.regions) || []).forEach(r => REGION_DATA[r.id] = r);
}
function moveOf(id) { return MOVE_BY_ID[id] || { id, name: id, cat: 'strike', tier: 1, req: {}, dmg: 5, stam: 4, pop: 2, risk: 0.02, pose: 'punch', finisher: false, era: 1970, desc: '' }; }
const VENUE_FALLBACK = [
  { tier: 0, name: 'Backyard', cap: 80, rent: 0, ticket: [2, 4], rep: 0 },
  { tier: 1, name: 'Barn', cap: 250, rent: 40, ticket: [3, 5], rep: 8 },
  { tier: 2, name: 'Legion Hall', cap: 600, rent: 150, ticket: [4, 6], rep: 20 },
  { tier: 3, name: 'Armory', cap: 1800, rent: 450, ticket: [5, 8], rep: 35 },
  { tier: 4, name: 'Civic Center', cap: 6000, rent: 1800, ticket: [6, 10], rep: 55 },
  { tier: 5, name: 'Coliseum', cap: 15000, rent: 6000, ticket: [8, 15], rep: 75 },
];
function venueOf(tier) {
  const v = ((window.HISTORY && HISTORY.venues) || [])[tier] || VENUE_FALLBACK[tier];
  const fb = VENUE_FALLBACK[tier];
  const ticket = Array.isArray(v.ticket) ? v.ticket : (v.ticketRange || fb.ticket);
  return { tier, name: v.name || fb.name, cap: v.cap || v.capacity || fb.cap, rent: v.rent != null ? v.rent : fb.rent,
    ticket, rep: v.rep != null ? v.rep : (v.repNeeded != null ? v.repNeeded : (v.reputation != null ? v.reputation : fb.rep)),
    setup: v.setup || v.setupCost || 0, note: v.note || v.desc || v.notes || '' };
}

// ---------------------------------------------------------------- state
let S = null; // the whole save

function regionIds() { return Object.keys(S.regions); }
function townOf(tid) { const [rid, i] = tid.split(':'); return S.regions[rid].towns[+i]; }
function regionMiles(a, b) {
  const A = S.regions[a], B = S.regions[b];
  return Math.round(Math.hypot((A.x - B.x) * 2500, (A.y - B.y) * 1400));
}

function newWrestler(r, employer) {
  const w = JSON.parse(JSON.stringify(r));
  w.stats = w.stats || {}; STAT_KEYS.forEach(k => { if (w.stats[k] == null) w.stats[k] = 40; });
  w.hidden = w.hidden || {}; HIDDEN_KEYS.forEach(k => { if (w.hidden[k] == null) w.hidden[k] = 30; });
  w.moves = (w.moves || []).filter(id => MOVE_BY_ID[id]).map(id => ({ id, m: irnd(55, 90) }));
  if (w.finisher && MOVE_BY_ID[w.finisher] && !w.moves.some(m => m.id === w.finisher)) w.moves.push({ id: w.finisher, m: 85 });
  if (!w.finisher || !MOVE_BY_ID[w.finisher]) {
    const f = w.moves.map(m => moveOf(m.id)).filter(m => m.finisher).sort((a, b) => b.tier - a.tier)[0];
    w.finisher = f ? f.id : (w.moves[0] && w.moves[0].id) || null;
  }
  if (!w.moves.length) w.moves = ['punch', 'bodyslam', 'headlock'].filter(id => MOVE_BY_ID[id]).map(id => ({ id, m: 60 }));
  w.pop = w.pop != null ? w.pop : 20;
  w.regionPop = {}; w.regionPop[w.region] = clamp(w.pop + 15, 0, 100);
  w.momentum = 0; w.morale = irnd(55, 75); w.fatigue = 0; w.injury = 0; w.miss = 0; w.heat = 0;
  w.employer = employer || null;
  w.salary = Math.max(10, Math.round(w.salary || 50));
  w.contract = employer ? { perShow: w.salary, until: irnd(120, 500) } : null;
  w.xp = {}; w.record = { w: 0, l: 0, d: 0 }; w.worked = 0; w.ratings = [];
  w.manager = null; w.learning = null; w.age = w.age || irnd(22, 36);
  w.align = w.align === 'heel' ? 'heel' : 'face';
  w.look = w.look || {};
  return w;
}

const MANAGER_DEFS = [
  { id: 'm_cane', name: 'Sir Reginald Crumpet', kind: 'cane', charisma: 82, cheat: 70, cut: 0.15, pay: 60, align: 'heel', desc: 'An "English baronet" from Duluth with a loaded walking cane.' },
  { id: 'm_fur', name: '"Diamond" Desiree Dupree', kind: 'fur', charisma: 88, cheat: 55, cut: 0.2, pay: 90, align: 'heel', desc: 'Mink coat in July, a rolodex of every booker from Tampa to Tulsa.' },
  { id: 'm_mil', name: 'Sgt. Buck Brannigan (Ret.)', kind: 'military', charisma: 70, cheat: 35, cut: 0.12, pay: 45, align: 'face', desc: 'Drill-sergeant cornerman. Swears he was at Inchon. He was not.' },
  { id: 'm_wiz', name: 'The Great Zoltan', kind: 'wizard', charisma: 76, cheat: 85, cut: 0.18, pay: 70, align: 'heel', desc: 'Throws "magic powder" (talc and cayenne) into babyfaces\' eyes.' },
  { id: 'm_suit', name: 'Mo "The Mouth" Meltzer', kind: 'suit', charisma: 92, cheat: 45, cut: 0.22, pay: 110, align: 'heel', desc: 'Talks so fast the TV station bleeps him twice a week. Draws money.' },
  { id: 'm_suit2', name: 'Uncle Dewey Pettibone', kind: 'suit', charisma: 64, cheat: 20, cut: 0.1, pay: 30, align: 'face', desc: 'Kindly old trainer in a church suit. The marks trust him.' },
];

function newGame(opts) {
  indexData();
  const H = window.HISTORY || { regions: [] };
  S = {
    v: 1, seat: opts.seat || 'promoter', day: 0, over: null, won: false,
    promo: { name: opts.name || 'Backwoods Championship Wrestling', color: opts.color || '#e8b020', home: opts.region,
      cash: Math.round(tune.startCash), rep: 3, scandal: 0, office: 0, ownRing: false, payPolicy: 'fair',
      alliance: false, open: {}, tv: {}, school: false, refs: 1, promoBudget: 50, fanMail: 0 },
    regions: {}, wrestlers: {}, managers: {}, rivals: {}, invader: null,
    loop: [], card: { matches: [], tv: { feature: [], angle: 'promo' } }, supercard: null,
    feuds: [], belts: [], ledger: [], week: null, news: [], pending: [], lastShows: [], flags: {},
    stats: { shows: 0, attendance: 0, bestGate: 0, bestRating: 0, bestShow: null },
    under: 0, history: [], timelineDone: {}, me: null, eventLog: {},
  };
  // regions
  (H.regions || []).forEach(r => {
    const towns = (r.towns || []).map((t, i) => ({ id: `${r.id}:${i}`, name: t.name, pop: t.pop || 50000,
      maxTier: t.venue != null ? t.venue : (t.maxTier != null ? t.maxTier : (t.pop > 400000 ? 5 : t.pop > 150000 ? 4 : t.pop > 60000 ? 3 : 2)),
      miles: 0, lastShows: [] }));
    S.regions[r.id] = { id: r.id, name: r.name, states: r.states || '', x: r.x, y: r.y, towns,
      market: r.market || 5, tvMarket: r.tvMarket || 5, taste: Object.assign({ brawl: 1, tech: 1, aerial: 1, power: 1, mic: 1, blood: 1 }, r.taste || {}),
      culture: r.culture || '', fans: { player: 0, rival: 0, invader: 0 }, tvCost: 0, rivalId: null };
  });
  // towns' miles from the region's hub (town 0)
  regionIds().forEach(rid => S.regions[rid].towns.forEach((t, i) => t.miles = i === 0 ? 15 : irnd(40, 220)));
  // rivals
  (H.regions || []).forEach(r => {
    if (!r.rival) return;
    const rv = r.rival, id = rv.id || ('r_' + r.id);
    S.rivals[id] = { id, name: rv.name, owner: rv.owner || 'The Old Man', region: r.id, strength: rv.strength || 50,
      aggression: rv.aggression != null ? rv.aggression : 0.5, color: rv.color || '#c03020', alive: true, cash: 20000 + (rv.strength || 50) * 600 };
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
    if ((r.pop || 0) >= 45 && rv) emp = chance(0.85) ? rv : null;
    else if ((r.pop || 0) >= 25 && rv) emp = chance(0.5) ? rv : null;
    const w = newWrestler(r, emp);
    S.wrestlers[w.id] = w;
  });
  // every territory has a few kids who want in; the home one has a gym full of them
  regionIds().forEach(rid => { for (let i = 0; i < (rid === opts.region ? 6 : 2); i++) { const g = genWrestler(rid, 'green'); S.wrestlers[g.id] = g; } });
  regionIds().forEach(rid => { for (let i = 0; i < 2; i++) { const g = genWrestler(rid, 'mid'); g.salary = Math.round(g.salary * 0.6); S.wrestlers[g.id] = g; } });
  MANAGER_DEFS.forEach(m => S.managers[m.id] = Object.assign({ employer: null, client: null }, m));
  // six local hopefuls already answered your ad in the paper
  if (S.seat === 'promoter') Object.values(S.wrestlers).filter(w => !w.employer && w.region === opts.region && w.salary <= 40).sort((a, b) => a.salary - b.salary).slice(0, 6)
    .forEach(w => { w.employer = 'player'; w.contract = { perShow: w.salary, until: irnd(150, 300) }; });
  // belts
  S.belts = [
    { id: 'hw', name: 'Heavyweight Championship', short: 'HW', color: '#f0c020', holder: [], prestige: 10, history: [], tag: false },
    { id: 'tv', name: 'Television Title', short: 'TV', color: '#c0c8d8', holder: [], prestige: 5, history: [], tag: false, needsTV: true },
    { id: 'tag', name: 'Tag Team Championship', short: 'TAG', color: '#e06030', holder: [], prestige: 5, history: [], tag: true },
  ];
  // invader
  const inv = H.invader || {};
  S.invader = { name: inv.name || 'Titanic Wrestling Federation', owner: inv.owner || 'Vance McMasters Jr.', color: inv.color || '#3060ff',
    short: inv.short || 'INV', start: dayFromISO(inv.startDate || '1984-01-23'), active: false, strength: 0, regions: [], home: inv.homeRegion || 'northeast',
    buys: (inv.tvBuyOrder || regionIds().map((r, i) => ({ region: r, date: `${1984 + Math.floor(i / 2)}-0${1 + (i % 2) * 6}-01` }))).map(b => ({ region: b.region, day: dayFromISO(b.date) })),
    curve: inv.strength && typeof inv.strength === 'object' ? inv.strength : null, raidCurve: inv.raidChance && typeof inv.raidChance === 'object' ? inv.raidChance : null, bio: inv.ownerBio || '' };
  const AL = H.alliance || {};
  S.alliance = { name: AL.name || 'National Wrestling Syndicate', short: AL.short || 'NWS', byTier: (AL.dues && AL.dues.byTier) || { 0: 25, 1: 50, 2: 100, 3: 200, 4: 350, 5: 600 },
    repNeeded: ((AL.rules || []).find(r => r.id === 'rep') || {}).minRep || 15, champ: (AL.champion && AL.champion.name) || 'The Traveling World Champion',
    champTitle: (AL.champion && AL.champion.title) || 'World Heavyweight Championship', guarantee: (AL.champion && AL.champion.guarantee) || 1500, protection: 1, benefits: AL.benefits || [] };
  // the first loop: one backyard show on Saturday in the home hub
  const hub = S.regions[opts.region].towns[0];
  S.loop.push({ dow: 5, town: hub.id, tier: 0, price: venueOf(0).ticket[1] });
  // a "me" wrestler for the wrestler seat; a manager for the manager seat
  if (S.seat === 'wrestler') setupWrestlerSeat(opts);
  if (S.seat === 'manager') setupManagerSeat(opts);
  S.week = freshWeek();
  if (S.seat === 'promoter') addNews(`${S.promo.name} is open for business in the ${S.regions[opts.region].name}. $${S.promo.cash} in the cigar box and a backyard booked for Saturday.`, 'good');
  else addNews(S.seat === 'wrestler' ? `You signed a handshake deal with ${S.promo.name}: $25 a show, Saturday nights, and "we'll see". Time to get over.` : `You hang out your shingle as a manager in the ${S.regions[opts.region].name}. Every wrestler in ${S.promo.name} needs a mouthpiece — they just don't know it yet.`, 'good');
  return S;
}

function freshWeek() { return { start: S.day, gate: 0, merch: 0, tv: 0, other: 0, payoffs: 0, rent: 0, travel: 0, promo: 0, misc: 0, shows: 0, att: 0 }; }

// ---------------------------------------------------------------- queries
function roster() { return Object.values(S.wrestlers).filter(w => w.employer === 'player'); }
function freeAgents() { return Object.values(S.wrestlers).filter(w => !w.employer && !w.retired); }
function available(w, day) { return w && w.employer === 'player' && w.injury <= 0 && w.miss <= 0 && !w.retired; }
function wName(id) { const w = S.wrestlers[id]; return w ? w.name : '???'; }
function ovr(w) { // the nerd number: in-ring overall
  const s = w.stats; return Math.round(0.14 * s.str + 0.12 * s.agi + 0.16 * s.tech + 0.12 * s.brawl + 0.1 * s.stamina + 0.06 * s.toughness + 0.12 * s.psychology + 0.12 * s.selling + 0.06 * s.charisma);
}
function drawPower(w, rid) { // how many butts in seats this wrestler puts there
  const rp = (w.regionPop && w.regionPop[rid]) || 0;
  return clamp(0.45 * w.pop + 0.35 * rp + 0.15 * w.stats.charisma + 0.05 * w.stats.looks + w.momentum * 0.3 + (w.heat || 0) * 0.15, 0, 120);
}
function beltsOf(w) { return S.belts.filter(b => b.holder.includes(w.id)); }
function feudOf(a, b) { return S.feuds.find(f => !f.done && ((f.a === a && f.b === b) || (f.a === b && f.b === a))); }
function askingPrice(w) { // what a wrestler thinks he's worth: his old rate, or what his name draws now
  const byPop = 15 + w.pop * w.pop * 0.075 + Math.max(0, beltsOf(w).length) * 60;
  const base = Math.max(w.salary, byPop) * inflate(S.day) * ((S.flags && S.flags.payrollMult) || 1);
  return Math.max(10, Math.round(base / 5) * 5);
}
function repTierMax() { let t = 0; for (let i = 0; i < 6; i++) if (S.promo.rep >= venueOf(i).rep) t = i; return t; }
const OFFICE = [
  { name: 'Kitchen Table', loop: 2, regions: 1, rent: () => 0 },
  { name: 'Storefront Office', loop: 4, regions: 2, rent: () => tune.officeRent1 },
  { name: 'Downtown Suite', loop: 6, regions: 4, rent: () => tune.officeRent2 },
  { name: 'Corner Office Tower', loop: 9, regions: 10, rent: () => tune.officeRent3 },
];
function officeCost(t) { return [0, tune.officeCost1, tune.officeCost2, tune.officeCost3][t]; }
function share(rid) {
  const f = S.regions[rid].fans, tot = f.player + f.rival + f.invader + 15;
  return { player: 100 * f.player / tot, rival: 100 * f.rival / tot, invader: 100 * f.invader / tot };
}
function dominated() { return regionIds().filter(r => share(r).player >= tune.winShare); }

// ---------------------------------------------------------------- news + ledger
function addNews(text, kind) { S.news.unshift({ day: S.day, text, kind: kind || 'info' }); if (S.news.length > 200) S.news.length = 200; }
function spend(amt, cat, note) {
  S.promo.cash -= amt; S.week[cat] = (S.week[cat] || 0) + amt;
  S.ledger.unshift({ day: S.day, amt: -amt, cat, note }); if (S.ledger.length > 400) S.ledger.length = 400;
}
function earn(amt, cat, note) {
  S.promo.cash += amt; S.week[cat] = (S.week[cat] || 0) + amt;
  S.ledger.unshift({ day: S.day, amt, cat, note }); if (S.ledger.length > 400) S.ledger.length = 400;
}

// ---------------------------------------------------------------- the other seats (thin stand-ins)
function setupWrestlerSeat(opts) {
  const rid = opts.region, rv = S.regions[rid].rivalId;
  const me = newWrestler({ id: 'w_me', name: opts.wname || '"Rookie" Rex Ramsey', gimmick: opts.gimmick || 'rocker', region: rid, align: 'face', age: 21,
    look: opts.look || { body: 'muscle', skin: '#e8b080', hair: 'mullet', hairColor: '#f0d040', beard: 'none', mask: null, facepaint: null, gear: 'trunks', gearColor: '#e02060', gearColor2: '#ffffff', boots: '#ffffff', acc: 'headband' },
    stats: { str: 42, agi: 45, tech: 35, brawl: 38, stamina: 50, toughness: 45, charisma: 40, psychology: 20, selling: 30, looks: 55 },
    hidden: { ego: 40, loyalty: 60, pro: 70, drink: 20, drugs: 0, party: 30, gamble: 10, temper: 30 },
    moves: ['punch', 'dropkick', 'bodyslam', 'headlock'], finisher: null, salary: 25, pop: 5, catch: 'Let\'s rock this joint!' }, rv || null);
  S.wrestlers.w_me = me; S.me = 'w_me';
  me.employer = rv; me.contract = { perShow: 25, until: 9999 };
  S.promo.name = rv ? S.rivals[rv].name : 'Independent';
}
function setupManagerSeat(opts) {
  const rid = opts.region, rv = S.regions[rid].rivalId;
  S.me = 'manager'; S.promo.name = rv ? S.rivals[rv].name : 'Independent';
  S.mgr = { name: opts.wname || 'Mo "The Mouth" Money', charisma: 70, cheat: 50, clients: [], cash: 800, rep: 5 };
}
