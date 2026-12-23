// PROTOTYPE - NOT FOR PRODUCTION
// Question: Is booking a card and watching it play out deep enough for a full season?
// The other two seats, on the same world: a WRESTLER working for computer-run promotions
// (the booker decides who goes over; you decide how you work, what you put in your body, and
// whose boots you lick), and a MANAGER with a stable of clients, a mouth and a loaded purse.
'use strict';

const SPOTS = [['Jobber', 0], ['Opener', 22], ['Midcard', 42], ['Upper midcard', 62], ['Main event', 80]];
function spotOf(push) { let s = SPOTS[0][0]; SPOTS.forEach(([n, v]) => { if (push >= v) s = n; }); return s; }
function empObj(emp) { return emp === 'invader' ? S.invader : S.rivals[emp]; }
function empName(emp) { const o = empObj(emp); return o ? o.name : 'nobody'; }
function empRegion(emp) { return emp === 'invader' ? (S.invader.regions[S.invader.regions.length - 1] || S.invader.home) : (S.rivals[emp] || {}).region; }
function empTier(emp) { if (emp === 'invader') return S.invader.active ? 5 : 4; const rv = S.rivals[emp]; return rv ? clamp(Math.round(rv.strength / 22) + 1, 1, 5) : 2; }
function empAlive(emp) { return emp === 'invader' ? true : !!(S.rivals[emp] && S.rivals[emp].alive); }
const SHOW_DAYS = [0, 1, 3, 4, 5]; // a five-town loop; Saturday is the TV taping
const bigNight = (M, day) => day % 7 === 5 || !!M.belt || (M.stip && M.stip !== 'none') || !!feudOf(M.a[0], M.b[0]);
const STYLES = {
  brawler: { name: 'Brawler', stats: { str: 55, brawl: 60, toughness: 55, tech: 30, agi: 35, air: 15 }, moves: ['punch', 'headbutt', 'stomp', 'bodyslam', 'clothesline'] },
  technician: { name: 'Technician', stats: { tech: 60, psychology: 40, agi: 45, str: 40, brawl: 30, air: 20 }, moves: ['headlock', 'armbar', 'suplex', 'dropkick', 'hiptoss'] },
  powerhouse: { name: 'Powerhouse', stats: { str: 65, toughness: 55, stamina: 50, tech: 30, agi: 25, air: 10 }, moves: ['bodyslam', 'bearhug', 'backbreaker', 'clothesline', 'punch'] },
  highflyer: { name: 'High-flyer', stats: { agi: 62, air: 55, spd: 60, str: 30, toughness: 35, tech: 40 }, moves: ['dropkick', 'hiptoss', 'armdrag', 'punch', 'crossbody'] },
  showman: { name: 'Showman', stats: { charisma: 60, aura: 50, looks: 55, acting: 55, tech: 30, brawl: 35 }, moves: ['punch', 'bodyslam', 'elbowdrop', 'kneedrop', 'headlock'] },
};

// ================================================================ setup
function setupWrestlerSeat(opts) {
  const c = opts.create || {};
  const rid = opts.region, emp = S.regions[rid].rivalId;
  const style = STYLES[c.style] || STYLES.brawler;
  const stats = { str: 35, agi: 35, spd: 35, tech: 30, brawl: 32, air: 15, stamina: 45, toughness: 40, recovery: 40, selling: 28, psychology: 18, timing: 25, charisma: 32, looks: 45, aura: 25, acting: 25 };
  Object.assign(stats, style.stats);
  Object.keys(c.bonus || {}).forEach(k => { if (stats[k] != null) stats[k] = clamp(stats[k] + c.bonus[k], 5, 75); });
  const me = newWrestler({ id: 'w_me', name: opts.wname || '"Rookie" Rex Ramsey', gimmick: c.gimmick || 'rocker', region: rid, align: c.align || 'face', age: 21,
    look: c.look || { body: 'muscle', skin: '#e8b080', hair: 'mullet', hairColor: '#f0d040', beard: 'none', mask: null, facepaint: null, gear: 'trunks', gearColor: '#e02060', gearColor2: '#ffffff', boots: '#ffffff', acc: 'headband' },
    stats, hidden: { ego: 40, loyalty: 60, pro: 70, politics: 30, ambition: 80, temper: 35, greed: 40, drink: 15, pills: 0, coke: 0, roids: 0, gamble: 10, party: 25, durability: 60, potential: 88 },
    moves: style.moves.filter(id => MOVE_BY_ID[id]), finisher: null, salary: 35, pop: 4, catch: c.catch || 'Let\'s rock this joint!' }, emp || null);
  S.wrestlers.w_me = me; S.me = 'w_me';
  me.employer = emp; me.contract = { perShow: 35, until: 365 }; me.push = 12;
  S.promo.name = empName(emp);
  S.career = { favor: 5, respect: 15, bank: 600, lifestyle: 'motel', today: 'gym', approach: 'safe', offers: [], japan: null, broke: 0, sheet: null, weekActs: {},
    earned: 0, titles: [], hof: 0, fired: 0, weeksHere: 0, last: [] };
  addNews(`You signed a handshake deal with ${empName(emp)}: $35 a show, three nights a week, and "we'll see". Time to get over.`, 'good');
}
function setupManagerSeat(opts) {
  const rid = opts.region, emp = S.regions[rid].rivalId;
  const c = opts.create || {};
  S.me = 'manager'; S.promo.name = empName(emp);
  S.mgr = { name: opts.wname || 'Mo "The Mouth" Money', look: c.look || { body: 'fat', skin: '#f0c8a0', hair: 'pompadour', hairColor: '#202020', beard: 'moustache', gear: 'suit', gearColor: '#c0a020', gearColor2: '#202020', boots: '#402010', acc: 'sunglasses' },
    mic: 62, cheat: 50, cunning: 55, presence: 50, cash: 900, trust: 30, heat: 10, employer: emp, clients: [], plans: {}, banned: 0, cut: 0.15,
    vices: { drink: 20, coke: 5, gamble: 30 }, earned: 0, specialty: c.specialty || 'mouth', rivals: [], sheet: null, xp: {} };
  // one hungry kid already signed with you
  const kid = promoRoster(emp).filter(w => w.pop < 30).sort((a, b) => b.hidden.potential - a.hidden.potential)[0];
  if (kid) { S.mgr.clients.push(kid.id); kid.manager = 'me'; S.mgr.plans[kid.id] = 'ringside'; }
  addNews(`You hang out your shingle as a manager with ${empName(emp)}. ${kid ? `${kid.name} is your first client.` : ''} Every wrestler needs a mouthpiece — they just don't know it yet.`, 'good');
}

// ================================================================ the computer booker
/** How the AI booker rates a worker for his card: popularity, push, his own taste. */
function bookerValue(w, emp) {
  const o = empObj(emp) || {};
  let v = w.pop * 0.5 + (w.push || 30) * 0.4 + ovr(w) * 0.2 + w.momentum * 0.3;
  if (o.booker === 'size') v += (w.stats.str - 50) * 0.3 + (w.look.body === 'giant' || w.look.body === 'roided' ? 10 : 0);
  if (o.booker === 'workers') v += (w.stats.tech + w.stats.psychology - 100) * 0.2;
  if (o.booker === 'talkers') v += (w.stats.charisma - 50) * 0.35;
  if (o.booker === 'blood') v += (w.stats.toughness - 50) * 0.2 + (w.bleeds || 0) * 0.3;
  if (w.id === S.me) v += S.career.favor * 0.25;
  if (S.mgr && S.mgr.clients.includes(w.id)) v += S.mgr.trust * 0.12;
  return v;
}
/** Book the match for one of "your" workers on a computer promotion's show. */
function aiBookFor(w, emp, opts) {
  const sex = x => x.gender || (x.look && x.look.body === 'female' ? 'f' : 'm');
  let ros = promoRoster(emp).filter(x => x.id !== w.id && isFit(x) && !(opts.used && opts.used.has(x.id)));
  const same = ros.filter(x => sex(x) === sex(w));
  if (same.length) ros = same; // the women's division works its own matches
  if (!ros.length) return null;
  const myV = bookerValue(w, emp);
  const o = empObj(emp);
  const champBelt = o.belts && o.belts[0];
  const isChamp = champBelt && champBelt.holder.includes(w.id);
  let opp = null, belt = null;
  const f = S.feuds.find(x => !x.done && (x.a === w.id || x.b === w.id) && ros.some(r => r.id === (x.a === w.id ? x.b : x.a)));
  if (f) opp = S.wrestlers[f.a === w.id ? f.b : f.a];
  // number-one contender: title shot
  if (!opp && champBelt && !isChamp && (w.push || 0) >= 80 && w.pop >= 55 && (w.id !== S.me || S.career.favor >= 15) && chance(0.4)) {
    const ch = S.wrestlers[champBelt.holder[0]];
    if (ch && isFit(ch) && ch.employer === emp) { opp = ch; belt = 'hw'; }
  }
  if (isChamp && !opp) { opp = ros.sort((a, b) => Math.abs(bookerValue(a, emp) - myV * 0.92) - Math.abs(bookerValue(b, emp) - myV * 0.92))[0]; belt = 'hw'; }
  if (!opp) opp = ros.sort((a, b) => Math.abs(bookerValue(a, emp) - myV) - Math.abs(bookerValue(b, emp) - myV))[irnd(0, Math.min(3, ros.length - 1))];
  const oppV = bookerValue(opp, emp);
  // who goes over: the booker's call
  let pWin = clamp(0.5 + (myV - oppV) / 70, 0.08, 0.92);
  if (belt && !isChamp) pWin *= 0.45 + (w.id === S.me ? S.career.favor / 200 : 0.1); // titles change rarely
  if (f) pWin = f.heat > 65 && f.matches > 3 ? (w.align === 'face' ? 0.75 : 0.35) : (w.align === 'heel' ? 0.6 : 0.35);
  const winner = chance(pWin) ? 'a' : 'b';
  const winW = winner === 'a' ? w : opp, loseW = winner === 'a' ? opp : w;
  let finish = 'clean';
  if (winW.align === 'heel' && chance(0.55)) finish = pick(['cheat', 'interference', 'cheat', 'rollup']);
  else if (chance(0.15)) finish = 'rollup';
  if (f && f.heat > 65 && f.matches > 3) finish = 'clean';
  if (loseW.pop > winW.pop + 15 && finish === 'clean') finish = pick(['rollup', 'cheat', 'countout']);
  if (finish === 'interference' && !(winW.manager)) finish = 'cheat';
  const spot = spotOf(w.push || 0);
  const length = belt ? 'long' : spot === 'Main event' ? 'long' : spot === 'Jobber' || spot === 'Opener' ? 'short' : 'medium';
  const stip = f && f.heat > 65 && f.matches > 3 ? (empObj(emp).booker === 'blood' || chance(0.5) ? 'cage' : 'texas') : 'none';
  const blood = stip !== 'none' || (f && f.heat > 50 && chance(0.4)) ? (w.align === 'face' ? 'a' : 'b') : 'none';
  if (opts.used) { opts.used.add(w.id); opts.used.add(opp.id); }
  return { type: 'singles', a: [w.id], b: [opp.id], winner, finish, stip, length, angle: f && f.heat < 50 && chance(0.4) ? 'beatdown' : 'none', belt, blood, emp, spot };
}
/** Run one computer-promotion match for the career seats: sim, apply, belts, money. */
function workMatch(M, approach) {
  const emp = M.emp, rid = empRegion(emp) || S.wrestlers[M.a[0]].region;
  const f = feudOf(M.a[0], M.b[0]);
  const res = simulateMatch(M, { region: rid, venueTier: empTier(emp), venueName: venueOf(empTier(emp)).name.toLowerCase(), feudHeat: f ? f.heat : 0, ref: { crooked: 40, fastCount: 30 }, bloodOK: true });
  applyMatchResult(M, res, { rid, main: M.spot === 'Main event' || !!M.belt, entry: { town: (S.regions[rid] || S.regions[regionIds()[0]]).towns[0].id }, tier: empTier(emp), ai: emp });
  // an AI belt changes hands
  if (M.belt && res.winners.length) {
    const o = empObj(emp), b = o && o.belts && o.belts.find(x => x.id === M.belt);
    const changes = !['dq', 'countout', 'doublecount', 'timelimit'].includes(res.finish);
    if (b && changes && !res.winners.every(id => b.holder.includes(id))) {
      b.holder = res.winners.slice(); b.history.unshift({ day: S.day, holder: b.holder.slice(), town: (S.regions[rid] || {}).name || '' });
      addNews(`AND NEW ${b.name.toUpperCase()}: ${b.holder.map(wName).join(' & ')}!`, 'good');
    }
  }
  return res;
}

// ================================================================ the wrestler seat
function myW() { return S.wrestlers[S.me]; }
function wrestlerDaily(out) {
  const me = myW(), C = S.career; if (!me || me.dead) return;
  if (C.japan) { // on tour: work, learn, get paid
    if (S.day >= C.japan.until) { addNews(`Back from ${C.japan.name}. Jet-lagged, richer, and stiffer than when you left.`, 'good'); C.japan = null; }
    else { if (S.day % 2) { C.bank += Math.round(C.japan.pay / 6); ['tech', 'stamina', 'toughness', 'timing'].forEach(k => gainXP(me, k, 0.5)); me.fatigue = clamp(me.fatigue + 8, 0, 100); } return; }
  }
  // the daily routine
  const a = C.today;
  if (a === 'gym') { gainXP(me, 'str', 0.6); gainXP(me, 'stamina', 0.5); gainXP(me, 'looks', 0.25); me.fatigue = clamp(me.fatigue + 6, 0, 100); C.bank -= 1; }
  if (a === 'ring') { gainXP(me, 'tech', 0.5); gainXP(me, 'agi', 0.3); gainXP(me, 'timing', 0.3); gainXP(me, 'psychology', 0.25); C.bank -= 4; me.fatigue = clamp(me.fatigue + 5, 0, 100);
    if (chance(0.05)) { const l = learnable(me).filter(m => m.tier <= 1 + Math.floor(me.stats.tech / 25)); if (l.length) { const mv = pick(l); me.moves.push({ id: mv.id, m: 40 }); addNews(`You picked up the ${mv.name} in the ring today!`, 'good'); if (mv.finisher && !(moveOf(me.finisher || '').finisher)) me.finisher = mv.id; } } }
  if (a === 'air') { gainXP(me, 'air', 0.55); gainXP(me, 'agi', 0.3); me.fatigue = clamp(me.fatigue + 7, 0, 100); if (chance(0.015)) { me.injury = irnd(5, 20); addNews('You landed wrong practicing off the top rope. Out a while.', 'bad'); } }
  if (a === 'promo') { gainXP(me, 'charisma', 0.5); gainXP(me, 'acting', 0.4); gainXP(me, 'aura', 0.15); }
  if (a === 'party') { me.morale = clamp(me.morale + 4, 0, 100); C.respect = clamp(C.respect + 0.4, 0, 100); me.hidden.drink = clamp(me.hidden.drink + 0.6, 0, 100); me.hidden.party = clamp(me.hidden.party + 0.3, 0, 100); C.bank -= 15;
    if (chance(me.hidden.coke > 20 ? 0.12 : 0.04)) me.hidden.coke = clamp(me.hidden.coke + 2, 0, 100);
    if (chance(me.hidden.drink / 1200)) { C.favor -= 12; C.bank -= 250; legalHeat('press', 3); addNews('You got arrested after a bar fight with a "tough guy" who wanted to see if it was real. The office is NOT happy.', 'bad'); } }
  if (a === 'rest') { me.fatigue = clamp(me.fatigue - 10, 0, 100); if (me.injury > 0 && chance(0.4)) me.injury--; }
  if (a === 'road') { C.respect = clamp(C.respect + 0.6, 0, 100); C.favor += chance(0.15) ? 1 : 0; me.hidden.party = clamp(me.hidden.party + 0.2, 0, 100); }
  // personal chemistry: pills and roids
  if (C.pills) { me.fatigue = clamp(me.fatigue - 6, 0, 100); me.hidden.pills = clamp(me.hidden.pills + 0.5, 0, 100); C.bank -= 6; }
  if (C.roids) { gainXP(me, 'str', 0.35); gainXP(me, 'looks', 0.4); me.hidden.roids = clamp(me.hidden.roids + 0.4, 0, 100); me.health = clamp(me.health - 0.05, 0, 100); C.bank -= 8; if (yearOf(S.day) >= 1987) legalHeat('feds', 0.05); }
  // show night: the booking sheet
  if (SHOW_DAYS.includes(S.day % 7) && isFit(me) && empAlive(me.employer)) {
    const M = aiBookFor(me, me.employer, { used: new Set() });
    if (M) {
      C.sheet = { M, day: S.day, tv: S.day % 7 === 5 };
      if (bigNight(M, S.day)) out.sheet = C.sheet; // TV, titles, gimmick matches and feuds come to you
      else workSheet({ approach: C.approach === 'cheat' && me.align === 'face' ? 'safe' : C.approach, follow: true, blade: false }); // an ordinary house show works itself
    }
  } else if (SHOW_DAYS.includes(S.day % 7) && !isFit(me)) {
    if (me.injury > 0) C.favor -= 0.3;
    else if (me.miss > 0) { C.favor -= 4; addNews('You missed a booking. The booker wrote your name in his little book.', 'bad'); }
  }
}
/** The player works the booked match. choice = { approach, follow:true|false, blade:bool }. */
function workSheet(choice) {
  const C = S.career, me = myW(), sh = C.sheet; if (!sh) return null;
  const M = JSON.parse(JSON.stringify(sh.M));
  const oppId = M.b[0], opp = S.wrestlers[oppId];
  const bookedWin = M.winner === 'a';
  M.approach = {}; M.approach[me.id] = choice.approach;
  if (choice.blade) { M.blood = M.blood === 'b' ? 'both' : 'a'; }
  let notes = [];
  if (!bookedWin && choice.follow === false) {
    // refusing the job: you go over, the office remembers
    M.winner = 'a'; M.finish = me.align === 'heel' ? 'cheat' : 'rollup';
    C.favor -= 22 + me.pop / 10; C.respect = clamp(C.respect - 8, 0, 100); opp.morale -= 15;
    notes.push(`You refused to do the job for ${opp.name}. The booker turned purple.`);
    if (S.feuds.some(f => !f.done && (f.a === oppId || f.b === oppId))) C.favor -= 10;
  }
  if (choice.approach === 'stiff') { C.respect = clamp(C.respect + (me.stats.toughness > 60 ? 2 : -1), 0, 100); C.favor -= 3; opp.morale -= 8; }
  if (choice.approach === 'carry' ) { /* make the other guy look good */ }
  const res = workMatch(M, choice.approach);
  const pay = Math.round(me.contract.perShow * (M.belt ? 2 : 1) * (sh.tv ? 0.6 : 1) + (M.spot === 'Main event' ? res.crowd * 60 * inflate(S.day) : M.spot === 'Upper midcard' ? res.crowd * 20 * inflate(S.day) : 0));
  C.bank += pay; C.earned += pay;
  // the booker grades the night
  let grade = (res.stars - 2) * 3 + (res.crowd - 0.6) * 6;
  if (choice.approach === 'carry' && opp.stats.psychology < me.stats.psychology) grade += 3;
  if (bookedWin === false && choice.follow !== false) { grade += 2.5; C.respect = clamp(C.respect + 1, 0, 100); }
  if (res.botches) grade -= res.botches * 3;
  if (choice.approach === 'showboat') { me.pop = clamp(me.pop + 0.8, 0, 100); grade -= 0.5; }
  if (choice.approach === 'highrisk') me.pop = clamp(me.pop + 1.2, 0, 100);
  if (choice.blade) { C.respect = clamp(C.respect + 1.5, 0, 100); grade += 1.5; }
  C.favor = clamp(C.favor + grade * 0.6, -100, 100);
  me.push = clamp((me.push || 0) + grade * 0.45 + C.favor / 120 + (res.winners.includes(me.id) ? 0.6 : -0.3), 0, 100);
  C.last.unshift({ day: S.day, opp: opp.name, won: res.winners.includes(me.id), stars: res.stars, pay, booked: bookedWin ? 'win' : 'loss' }); if (C.last.length > 15) C.last.length = 15;
  if (sh.tv || bigNight(M, S.day) || notes.length) addNews(`${M.belt ? '★ TITLE MATCH ★ ' : ''}${me.name} ${res.winners.includes(me.id) ? 'beat' : res.winners.length ? 'lost to' : 'drew with'} ${opp.name} (${res.stars.toFixed(2)}★, ${FINISHES[res.finish].name}). Payoff ${money(pay)}.`, res.winners.includes(me.id) ? 'good' : 'info');
  notes.forEach(n => addNews(n, 'bad'));
  C.sheet = null;
  if (C.favor <= -60 && !S.over) fireMe(`${empName(me.employer)} fired you. "You'll never work in this town again."`);
  return { m: M, res };
}
function fireMe(why) {
  const C = S.career, me = myW();
  addNews(why, 'bad'); C.fired++; vacateBelts(me);
  me.employer = null; me.contract = null; C.favor = 0;
  const offers = Object.values(S.rivals).filter(r => r.alive && r.id !== me.employer && chance(0.4 + me.pop / 150 - C.fired * 0.15));
  C.offers = offers.slice(0, 3).map(r => ({ emp: r.id, perShow: Math.round(askingPrice(me) * rnd(0.7, 1.1)), spot: spotOf(Math.max(10, (me.push || 20) - 15)), until: S.day + 21 }));
  if (!C.offers.length && C.fired >= 3) gameOver('blackballed', 'Blackballed. No promoter in America will return your calls. You sell used cars in your hometown and tell people you used to wrestle.');
}
function wrestlerWeekly() {
  const C = S.career, me = myW(); if (!me) return;
  const cost = { motel: 40, apartment: 110, house: 260 }[C.lifestyle] || 40; // four to a room, five to a car
  C.bank -= Math.round(cost * inflate(S.day)); // road expenses: gas, motels, food, the lifestyle
  if (me.injury > 7) C.bank -= Math.round(60 * inflate(S.day)); // no insurance: the doctor bills
  me.morale = clamp(me.morale + ({ motel: -1, apartment: 0.5, house: 1.5 }[C.lifestyle] || 0), 0, 100);
  C.weeksHere++;
  C.favor = clamp(C.favor * 0.98 + (C.respect - 30) / 100, -100, 100);
  C.weekActs = {};
  if (C.bank < -1000) { C.broke++; addNews(`You're ${money(C.bank)} in the hole. The motel took your car keys as collateral.`, 'bad'); } else C.broke = 0;
  if (C.broke >= 8) gameOver('broke', 'Broke. You pawned the boots, the robe and the title belt replica. Wrestling is over for you.');
  // the score for the Hall of Fame
  C.hof = Math.round(me.record.w * 0.4 + me.pop * 2 + (me.ratings.length ? me.ratings.reduce((a, b) => a + b, 0) / me.ratings.length * 20 : 0) + C.titles.length * 40);
  if (me.health < 10 && !S.over) gameOver('retired', `Your body is done at ${me.age}. Two new knees, a fused neck, and a scrapbook. Hall of Fame score: ${C.hof}.`);
}
function wrestlerMonthly() {
  const C = S.career, me = myW(); if (!me) return;
  // offers from other offices, scaled by how hot you are
  C.offers = C.offers.filter(o => o.until > S.day);
  const hot = me.pop + (me.push || 0) / 2;
  Object.values(S.rivals).filter(r => r.alive && r.id !== me.employer).forEach(r => {
    if (chance(clamp((hot - 30) / 160, 0, 0.35)) && C.offers.length < 4) C.offers.push({ emp: r.id, perShow: Math.round(askingPrice(me) * rnd(1, 1.4)), spot: spotOf(clamp((me.push || 30) + irnd(-5, 15), 0, 100)), until: S.day + 21 });
  });
  if (S.invader.active && me.employer !== 'invader' && me.pop >= 62 && chance(0.35) && C.offers.length < 5) C.offers.push({ emp: 'invader', perShow: Math.round(askingPrice(me) * rnd(1.8, 2.6)), spot: spotOf(clamp((me.push || 40) - 10, 0, 100)), until: S.day + 21, national: true });
  if (C.offers.length) addNews(`The phone is ringing: ${C.offers.length} office${C.offers.length > 1 ? 's want' : ' wants'} you. (Career screen)`, 'good');
  // Japan
  if (!C.japan && ovr(me) >= 48 && me.pop >= 25 && chance(0.25)) {
    const jp = (window.NATIONAL && NATIONAL.japan && NATIONAL.japan.promos) || [{ id: 'jp', name: 'a Tokyo tour', fee: 6000, weeks: 3 }];
    const t = pick(jp); C.japanOffer = { name: t.name, pay: Math.round((t.fee || 6000) * (0.5 + me.pop / 100) * inflate(S.day)), weeks: t.weeks || 3, until: S.day + 14, desc: t.desc || '' };
    addNews(`${t.name} wants you for a ${t.weeks || 3}-week tour of Japan. (Career screen)`, 'good');
  }
  // the world title talk
  const o = empObj(me.employer);
  if (o && me.employer !== 'invader' && me.pop >= 78 && (me.push || 0) >= 85 && C.favor >= 35 && S.alliance.champId !== me.id && chance(0.3) && !C.worldShot) {
    C.worldShot = true;
    const champ = S.wrestlers[S.alliance.champId];
    queueEvent({ id: '_world', title: 'The Alliance Board Calls', text: `The ${S.alliance.name}'s board met in a Kansas City hotel suite and voted. ${champ ? champ.name + ' drops the World Heavyweight Championship' : 'The World Heavyweight Championship is yours'} — to you. One condition: you work every territory that books you, every night, for as long as they say.`,
      choices: [{ label: 'Accept the World Title', fx: [{ log: 'You are the WORLD HEAVYWEIGHT CHAMPION.' }, { flag: 'worldChamp' }] }, { label: 'Turn it down (stay home)', fx: [{ log: 'The board will not ask twice.' }] }] });
  }
  if (S.flags.worldChamp && S.alliance.champId !== me.id) { S.alliance.champId = me.id; C.titles.push({ name: S.alliance.champTitle, day: S.day }); }
  if (me.employer === 'invader' && me.pop >= 85 && (me.push || 0) >= 88 && S.invader.belts[0].holder[0] !== me.id && chance(0.35)) {
    const ch = S.wrestlers[S.invader.belts[0].holder[0]];
    if (ch && chance(0.5 + C.favor / 200)) { S.invader.belts[0].holder = [me.id]; C.titles.push({ name: S.invader.belts[0].name, day: S.day }); addNews(`★★★ ${me.name} is the NEW ${S.invader.belts[0].name.toUpperCase()}! ★★★`, 'good'); }
  }
}
function acceptOffer(i) {
  const C = S.career, me = myW(), o = C.offers[i]; if (!o) return 'Gone.';
  vacateBelts(me);
  me.employer = o.emp; me.contract = { perShow: o.perShow, until: 365 }; me.region = empRegion(o.emp) || me.region;
  me.push = SPOTS.find(s => s[0] === o.spot) ? SPOTS.find(s => s[0] === o.spot)[1] + 5 : me.push;
  C.favor = 10; C.weeksHere = 0; C.offers = []; S.promo.name = empName(o.emp);
  addNews(`You jumped to ${empName(o.emp)} at ${money(o.perShow)} a show${o.national ? ' — the BIG LEAGUES' : ''}. Your old booker is telling everyone you're a snake.`, 'good');
  return null;
}
function careerAct(id) {
  const C = S.career, me = myW();
  if (C.weekActs[id]) return 'You already did that this week.';
  C.weekActs[id] = true;
  const pol = me.hidden.politics, cha = me.stats.charisma;
  switch (id) {
    case 'kiss': { const ok = chance(0.45 + pol / 200); C.favor += ok ? irnd(3, 8) : -2; C.respect = clamp(C.respect - 2, 0, 100); return ok ? 'You carried the booker\'s bags and laughed at his jokes. He likes you a little more.' : 'The booker caught you brown-nosing and the boys saw it.'; }
    case 'push': { if (C.favor < 0) { C.favor -= 6; return 'The booker laughed you out of the office.'; } const ok = chance(0.2 + pol / 300 + cha / 400 + C.favor / 200); if (ok) { me.push = clamp((me.push || 0) + irnd(6, 14), 0, 100); return 'He leaned back and said, "Okay, kid. Let\'s see what you got." You\'re moving up the card.'; } C.favor -= 4; return '"Get over first," he said. "Then we\'ll talk."'; }
    case 'raise': { const ask = askingPrice(me); if (me.contract.perShow >= ask) { C.favor -= 5; return 'You asked for more money. He showed you the door.'; } const ok = chance(0.35 + C.favor / 150 + me.pop / 250); if (ok) { me.contract.perShow = Math.round((me.contract.perShow + ask) / 2); return `Raise! ${money(me.contract.perShow)} a show.`; } C.favor -= 6; return 'He said the house is down. It isn\'t.'; }
    case 'trainer': { const l = learnable(me).filter(m => m.tier <= 2 + Math.floor((me.stats.tech + me.stats.agi) / 70)); if (!l.length) return 'Nothing new to learn at your level.'; const cost = Math.round(150 * inflate(S.day)); if (C.bank < cost) return 'You can\'t afford the old shooter\'s fee.'; C.bank -= cost; const mv = pick(l); me.moves.push({ id: mv.id, m: 45 }); if (mv.finisher && (!me.finisher || !moveOf(me.finisher).finisher || mv.tier > moveOf(me.finisher).tier)) me.finisher = mv.id; return `An old shooter in a sweaty gym taught you the ${mv.name} (${money(cost)}).`; }
    case 'turn': { me.align = me.align === 'face' ? 'heel' : 'face'; me.heat = clamp((me.heat || 0) + 15, 0, 100); C.favor -= 3; return `You turned ${me.align}. The booker shrugs: "Your funeral, kid."`; }
    case 'pills': C.pills = !C.pills; return C.pills ? 'The ring doctor slipped you a bottle. You feel GREAT.' : 'You flushed the pills. Thursday is going to hurt.';
    case 'roids': C.roids = !C.roids; return C.roids ? 'A bodybuilder at the gym set you up with a "vitamin program". Your shirts stop fitting.' : 'You came off the gear. The shrinkage is real.';
    case 'rehab': { const cost = Math.round(2500 * inflate(S.day)); if (C.bank < cost) return 'Rehab costs money you don\'t have.'; C.bank -= cost; ['drink', 'pills', 'coke'].forEach(k => me.hidden[k] = clamp(me.hidden[k] - 30, 0, 100)); C.pills = false; me.miss = 28; return 'Four weeks in a place with a lake and a lot of group hugs. You feel human.'; }
    case 'japan': { const j = C.japanOffer; if (!j || j.until < S.day) return 'No tour on the table.'; C.japan = { name: j.name, pay: j.pay, until: S.day + j.weeks * 7 }; C.japanOffer = null; C.favor -= 3; return `You're off to ${j.name}. ${money(j.pay)} for ${j.weeks} weeks.`; }
    case 'quit': { vacateBelts(me); const was = empName(me.employer); me.employer = null; me.contract = null; C.offers = Object.values(S.rivals).filter(r => r.alive && chance(0.4 + me.pop / 120)).slice(0, 3).map(r => ({ emp: r.id, perShow: Math.round(askingPrice(me)), spot: spotOf(me.push || 30), until: S.day + 21 })); return `You gave notice to ${was}. ${C.offers.length} office(s) on the line.`; }
  }
  return null;
}

// ================================================================ the manager seat
function mgrDaily(out) {
  const M = S.mgr; if (!M) return;
  if (M.banned > 0) M.banned--;
  if (SHOW_DAYS.includes(S.day % 7) && empAlive(M.employer)) {
    const used = new Set();
    const ms = M.clients.map(id => S.wrestlers[id]).filter(w => w && isFit(w) && w.employer === M.employer).map(w => aiBookFor(w, M.employer, { used })).filter(Boolean);
    if (ms.length) { M.sheet = { ms, day: S.day, tv: S.day % 7 === 5 }; if (ms.some(x => bigNight(x, S.day))) out.sheet = M.sheet; else workMgrSheet(); }
  }
}
const PLANS = {
  none: { name: 'Stay in the back', heat: 0, win: 0, risk: 0 },
  ringside: { name: 'Ringside support', heat: 0.04, win: 0, risk: 0 },
  distract: { name: 'Distract the referee', heat: 0.08, win: 0.06, risk: 0.06 },
  trip: { name: 'Trip him from the floor', heat: 0.1, win: 0.1, risk: 0.1 },
  object: { name: 'Slip him a foreign object', heat: 0.12, win: 0.14, risk: 0.15 },
  powder: { name: 'Powder in the eyes', heat: 0.14, win: 0.16, risk: 0.18 },
  interfere: { name: 'Hit the ring yourself', heat: 0.18, win: 0.22, risk: 0.3 },
};
/** Work the sheet: each client's booked match with your plan for it. */
function workMgrSheet() {
  const MG = S.mgr, sh = MG.sheet; if (!sh) return null;
  const out = [];
  let earned = 0;
  sh.ms.forEach(M0 => {
    const M = JSON.parse(JSON.stringify(M0));
    const cid = M.a[0], w = S.wrestlers[cid];
    const plan = MG.banned > 0 ? 'none' : (MG.plans[cid] || 'ringside');
    const P = PLANS[plan] || PLANS.ringside;
    // a dirty plan can steal a loss the booker didn't book — or get you thrown out
    let caught = false;
    if (P.risk && chance(P.risk * (1.2 - MG.cheat / 120))) caught = true;
    if (!caught && M.winner === 'b' && chance(P.win * (MG.cheat / 60))) { M.winner = 'a'; M.finish = 'interference'; MG.trust = clamp(MG.trust - 6, 0, 100); }
    else if (M.winner === 'a' && P.win && !caught) M.finish = 'interference';
    if (caught) { M.winner = 'b'; M.finish = 'dq'; MG.banned = irnd(7, 21); MG.trust = clamp(MG.trust - 4, 0, 100); }
    if (w) w.manager = 'me';
    const res = workMatch(M, null);
    if (w) { w.heat = clamp((w.heat || 0) + P.heat * 30 + MG.presence / 60, 0, 100); w.pop = clamp(w.pop + P.heat * 2 * (MG.mic / 70), 0, 100); w.push = clamp((w.push || 0) + (res.stars - 2) * 0.8 + P.heat * 4, 0, 100); }
    MG.heat = clamp(MG.heat + P.heat * 6, 0, 100);
    const pay = w ? Math.round(w.contract.perShow * (M.belt ? 2 : 1)) : 0;
    const cut = Math.round(pay * MG.cut); earned += cut;
    if (caught) addNews(`The referee caught you at ringside — ${w ? w.name : 'your man'} was DQ'd and you're banned from ringside for ${MG.banned} days.`, 'bad');
    out.push({ m: M, res, cut });
  });
  MG.cash += earned; MG.earned += earned;
  MG.trust = clamp(MG.trust + out.reduce((t, x) => t + (x.res.stars - 2) * 0.6, 0), 0, 100);
  // fans who hate you wait in the parking lot
  if (MG.heat > 70 && chance((MG.heat - 60) / 400)) { MG.banned = Math.max(MG.banned, irnd(5, 12)); MG.cash -= Math.round(200 * inflate(S.day)); addNews('A fan jumped you in the parking lot with a car antenna. Stitches, and a week off.', 'bad'); }
  if (sh.tv || out.some(x => bigNight(x.m, S.day))) addNews(`Show night: your clients went ${out.filter(x => x.res.winners.includes(x.m.a[0])).length}-${out.filter(x => x.res.losers.includes(x.m.a[0])).length}. Your cut: ${money(earned)}.`, 'info');
  MG.sheet = null;
  checkMgrWin();
  return out;
}
function checkMgrWin() {
  const MG = S.mgr, o = empObj(MG.employer); if (!o || S.won) return;
  const hw = o.belts && o.belts[0], tag = o.belts && o.belts[1];
  const hasHW = hw && hw.holder.some(id => MG.clients.includes(id));
  const hasTag = tag && tag.holder.length && tag.holder.every(id => MG.clients.includes(id));
  const world = MG.clients.includes(S.alliance.champId) || MG.clients.includes(S.invader.belts[0].holder[0]);
  if ((hasHW && hasTag) || world) { S.won = true; gameOver('won', `${MG.name}'s stable holds ${world ? 'the WORLD title' : 'every belt in ' + o.name}. The marks hate you, the bookers need you, and your cut buys a Cadillac a month.`); }
  if (MG.earned >= tune.mgrWinEarn * inflate(S.day)) { S.won = true; gameOver('won', `${money(MG.earned)} in cuts. ${MG.name} retires to a condo in Boca with a bad toupee and a scrapbook.`); }
}
function mgrWeekly() {
  const MG = S.mgr;
  MG.cash -= Math.round((70 + MG.vices.drink + MG.vices.coke * 3 + MG.vices.gamble) * inflate(S.day));
  if (MG.vices.gamble > 40 && chance(MG.vices.gamble / 400)) { const loss = Math.round(irnd(200, 1200) * inflate(S.day)); MG.cash -= loss; addNews(`You lost ${money(loss)} at the dog track. Again.`, 'bad'); }
  // clients drift: loyalty, poaching by rival managers
  MG.clients.slice().forEach(id => {
    const w = S.wrestlers[id]; if (!w || w.dead || w.retired) { MG.clients = MG.clients.filter(x => x !== id); return; }
    const happy = w.morale + w.hidden.loyalty / 2 + MG.mic / 4 + (w.push || 0) / 4;
    if (happy < 80 && chance(0.04)) { MG.clients = MG.clients.filter(x => x !== id); w.manager = null; addNews(`${w.name} fired you as his manager. "You ain't done nothing for me."`, 'bad'); }
  });
  if (MG.cash < -800) { MG.broke = (MG.broke || 0) + 1; } else MG.broke = 0;
  if (MG.broke >= 6) gameOver('broke', 'Broke. Your clients stopped answering your calls and the landlord changed the locks.');
  if (MG.trust <= 0 && !S.over) { addNews(`${empName(MG.employer)} doesn't want you around anymore.`, 'bad'); MG.trust = 15; mgrJump(); }
}
function mgrJump(toEmp) {
  const MG = S.mgr;
  const to = toEmp || pick(Object.values(S.rivals).filter(r => r.alive && r.id !== MG.employer).map(r => r.id));
  if (!to) return 'Nowhere to go.';
  MG.employer = to; S.promo.name = empName(to);
  const keep = [];
  MG.clients.forEach(id => { const w = S.wrestlers[id]; if (w && (w.hidden.loyalty + w.morale > 110 || chance(0.4))) { w.employer = to; w.region = empRegion(to) || w.region; w.contract = { perShow: w.contract ? w.contract.perShow : w.salary, until: 365 }; keep.push(id); } else if (w) w.manager = null; });
  MG.clients = keep;
  addNews(`You jumped to ${empName(to)}${keep.length ? ` and brought ${keep.map(wName).join(', ')} with you` : ' alone'}.`, 'info');
  return null;
}
function mgrAct(id, arg) {
  const MG = S.mgr;
  MG.weekActs = MG.weekActs || {};
  if (MG.weekActs[id + (arg || '')]) return 'Already done this week.';
  MG.weekActs[id + (arg || '')] = true;
  switch (id) {
    case 'pitch': { const w = S.wrestlers[arg]; if (!w) return 'Who?'; if (MG.clients.length >= 4) return 'Your stable is full (4).'; const ok = chance(0.25 + MG.mic / 250 + MG.cunning / 400 - w.pop / 220 - (w.manager && w.manager !== 'me' ? 0.15 : 0)); if (ok) { MG.clients.push(arg); w.manager = 'me'; MG.plans[arg] = 'ringside'; return `${w.name} signed with you! "Make me a star, mouth."`; } return `${w.name} isn't interested. Yet.`; }
    case 'promo': { const w = S.wrestlers[arg]; if (!w) return 'Who?'; const q = MG.mic + irnd(-20, 20); w.pop = clamp(w.pop + q / 60, 0, 100); w.heat = clamp((w.heat || 0) + q / 25, 0, 100); w.push = clamp((w.push || 0) + q / 50, 0, 100); MG.xp.mic = (MG.xp.mic || 0) + 1; if (MG.xp.mic % 5 === 0) MG.mic = clamp(MG.mic + 1, 0, 99); return q > 70 ? `A legendary TV promo for ${w.name}. The switchboard lit up.` : `A decent promo for ${w.name}.`; }
    case 'lobby': { const w = S.wrestlers[arg]; if (!w) return 'Who?'; const ok = chance(0.3 + MG.cunning / 200 + MG.trust / 300); if (ok) { w.push = clamp((w.push || 0) + irnd(5, 12), 0, 100); return `The booker agreed to give ${w.name} a bigger push.`; } MG.trust = clamp(MG.trust - 3, 0, 100); return 'The booker told you to stop lobbying and start drawing.'; }
    case 'raise': { const w = S.wrestlers[arg]; if (!w) return 'Who?'; const ok = chance(0.3 + MG.cunning / 200 + w.pop / 300); if (ok) { w.contract.perShow = Math.round(w.contract.perShow * 1.25); w.morale = clamp(w.morale + 10, 0, 100); MG.trust = clamp(MG.trust - 4, 0, 100); return `You squeezed the office: ${w.name} now gets ${money(w.contract.perShow)} a show (and so does your cut).`; } MG.trust = clamp(MG.trust - 6, 0, 100); return 'The office said no and remembered you asked.'; }
    case 'drop': MG.clients = MG.clients.filter(x => x !== arg); if (S.wrestlers[arg]) S.wrestlers[arg].manager = null; return `You dropped ${wName(arg)}.`;
    case 'jump': return mgrJump(arg);
    case 'drink': MG.vices.drink = clamp(MG.vices.drink + 4, 0, 100); MG.trust = clamp(MG.trust + 1, 0, 100); return 'You closed the bar with the booker. He likes you better; your liver doesn\'t.';
  }
  return null;
}

// ================================================================ hooks the clock calls
function seatDay(out) {
  if (S.seat === 'wrestler') wrestlerDaily(out);
  if (S.seat === 'manager') mgrDaily(out);
}
function careerWeekly() {
  if (S.seat === 'wrestler') wrestlerWeekly();
  if (S.seat === 'manager') mgrWeekly();
  aiWorldWeekly();
}
function careerMonthly() {
  if (S.seat === 'wrestler') wrestlerMonthly();
  if (S.seat === 'manager') S.mgr.weekActs = {};
}
/** Off-screen life of the computer promotions: their stars rise and fall, belts change hands. */
function aiWorldWeekly() {
  const emps = Object.values(S.rivals).filter(r => r.alive).map(r => r.id).concat(S.invader.active ? ['invader'] : []);
  emps.forEach(emp => {
    const ros = promoRoster(emp);
    ros.forEach(w => { if (w.id === S.me || (S.mgr && S.mgr.clients.includes(w.id))) return; w.pop = clamp(w.pop + rnd(-0.6, 0.7) + (w.push || 40) / 400 - 0.1, 0, 100); w.push = clamp((w.push || 40) + rnd(-1.5, 1.5) + (w.pop - (w.push || 40)) / 60, 0, 100); });
    const o = empObj(emp);
    if (o && o.belts && chance(0.04)) {
      const b = o.belts[0], champ = S.wrestlers[b.holder[0]];
      const top = ros.filter(w => w.id !== S.me && !(S.mgr && S.mgr.clients.includes(w.id)) && isFit(w)).sort((a, b2) => bookerValue(b2, emp) - bookerValue(a, emp))[0];
      if (top && (!champ || champ.employer !== emp || top.id !== champ.id)) { b.holder = [top.id]; b.history.unshift({ day: S.day, holder: [top.id], town: '' }); }
    }
  });
  // the alliance champion travels; if he leaves the alliance, the board picks another
  const wc = S.wrestlers[S.alliance.champId];
  if (!wc || wc.dead || wc.retired || wc.employer === 'invader' || wc.employer === 'player' && !S.promo.alliance) {
    const top = Object.values(S.wrestlers).filter(w => w.employer && S.rivals[w.employer] && S.rivals[w.employer].alive && isFit(w) && w.id !== S.me).sort((a, b) => b.pop + ovr(b) - a.pop - ovr(a))[0];
    if (top) { S.alliance.champId = top.id; addNews(`The ${S.alliance.name} board named ${top.name} the new ${S.alliance.champTitle}.`, 'world'); }
  }
}
/** Effects in events, translated for the seat you're in. Returns true when handled. */
function seatFx(k, fx, e, log) {
  const v = fx[k];
  if (S.seat === 'wrestler') {
    const C = S.career;
    if (k === 'cash' || k === 'money') { const n = Math.round((typeof v === 'number' ? v : fx.amt || 0) * inflate(S.day)); C.bank += n; log.push(`${n >= 0 ? '+' : ''}${money(n)}.`); return true; }
    if (k === 'rep' || k === 'push') { const n = typeof v === 'number' ? v : fx.amt || 0; C.favor = clamp(C.favor + n * 1.5, -100, 100); log.push(`Booker favour ${n >= 0 ? '+' : ''}${Math.round(n * 1.5)}.`); return true; }
    if (k === 'scandal') { C.favor = clamp(C.favor - v * 0.8, -100, 100); legalHeat('press', v * 0.5); return true; }
    if (k === 'fans') { const me = myW(); me.pop = clamp(me.pop + (Math.abs(v) > 10 ? v / 10 : v) * 0.5, 0, 100); return true; }
    if (k === 'locker') { C.respect = clamp(C.respect + v, 0, 100); return true; }
  }
  if (S.seat === 'manager') {
    const MG = S.mgr;
    if (k === 'cash' || k === 'money') { const n = Math.round((typeof v === 'number' ? v : fx.amt || 0) * inflate(S.day)); MG.cash += n; log.push(`${n >= 0 ? '+' : ''}${money(n)}.`); return true; }
    if (k === 'rep' || k === 'push') { const n = typeof v === 'number' ? v : fx.amt || 0; MG.trust = clamp(MG.trust + n, 0, 100); log.push(`Office trust ${n >= 0 ? '+' : ''}${n}.`); return true; }
    if (k === 'scandal') { MG.trust = clamp(MG.trust - v * 0.5, 0, 100); MG.heat = clamp(MG.heat + v * 0.5, 0, 100); return true; }
    if (k === 'fans' || k === 'locker') return true;
  }
  return false;
}
