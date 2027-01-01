// PROTOTYPE - NOT FOR PRODUCTION
// Question: Is booking a card and watching it play out deep enough for a full season?
// The business: shows and the gate, the day/week/month clock, rivals, the invasion, events,
// training and contracts, and the end of the game. v2: blood and the commission, skimming and
// scams, supercards on closed-circuit and pay-per-view, the national tier, event chains.
'use strict';

// ================================================================ shows
function cardFor(entry) { return entry.super ? entry.card : S.card; }
function showsOn(day) {
  const out = [];
  if (S.seat !== 'promoter') return out;
  S.loop.forEach((e, i) => { if (e.dow === day % 7 && !(S.supercard && S.supercard.day === day)) out.push(Object.assign({ idx: i }, e)); });
  if (S.supercard && S.supercard.day === day) out.push(Object.assign({ super: true }, S.supercard));
  return out;
}
function regionOfTown(tid) { return tid.split(':')[0]; }
function gm0tier(entry) { return Math.min(entry.tier, townOf(entry.town).maxTier, repTierMax()); }

function projectGate(entry, card) { // the office's back-of-envelope; used by the booking screen
  const r = gateModel(entry, card, true); return r;
}
function cardDraw(card, rid) {
  const ms = card.matches.filter(m => m.a.length && m.b.length);
  if (!ms.length) return { main: 0, depth: 0, draw: 0 };
  const main = ms[ms.length - 1];
  const md = Math.max(...main.a.concat(main.b).map(id => S.wrestlers[id] ? drawPower(S.wrestlers[id], rid) : 0));
  const ids = [...new Set(ms.flatMap(m => m.a.concat(m.b)))];
  const depth = ids.reduce((s, id) => s + (S.wrestlers[id] ? drawPower(S.wrestlers[id], rid) : 0), 0) / Math.max(1, ids.length);
  const f = feudOf(main.a[0], main.b[0]);
  const feudBoost = f ? f.heat * 0.5 : 0;
  const beltBoost = main.belt ? (S.belts.find(b => b.id === main.belt) || { prestige: 0 }).prestige * 0.3 : 0;
  const stipBoost = (STIPS[main.stip] && STIPS[main.stip].blowoff) ? 10 : 0;
  const attraction = card.attraction ? 45 : 0;
  const draw = (md * tune.starPower + depth) / (tune.starPower + 1) + feudBoost + beltBoost + stipBoost + attraction + Math.min(ms.length, 8) * 1.5;
  return { main: md, depth, draw, feud: f };
}
/** Stars the crowd in a building of this size expects before it goes home happy. */
function expectedStars(tier) { return tune.expectStars + tune.expectPerTier * tier; }
/** Matches that crowd expects on the card. */
function expectedMatches(tier) { return tune.cardSize + Math.max(0, tier - 1); }
function gateModel(entry, card, quiet) {
  const town = townOf(entry.town), rid = regionOfTown(entry.town), reg = S.regions[rid];
  const tier = Math.min(entry.tier, town.maxTier, repTierMax());
  const venue = venueOf(tier);
  const going = (venue.ticket[0] + venue.ticket[1]) / 2 * inflate(S.day);
  const price = entry.price || going;
  const cd = cardDraw(card, rid);
  const awareness = 0.12 + share(rid).player / 100 * 1.1;
  const promoSpend = entry.super ? (entry.promo || 0) : S.promo.promoBudget;
  const adNeed = venue.cap * tune.adPerSeat * inflate(S.day);          // what it takes to tell a town this size
  let hype = 0.55 + 0.45 * Math.min(1, promoSpend / Math.max(1, adNeed)) + Math.min(0.4, Math.max(0, promoSpend - adNeed) / Math.max(1, adNeed) * 0.2);
  if (S.promo.tv[rid]) hype += tune.tvHype;
  if (S.national.cable) hype += tune.tvHype * 0.7;
  if (entry.super) hype += 0.6 + (entry.celeb ? 0.35 : 0);
  if (scamOn('paper')) hype += 0.1;
  const priceF = Math.pow(going / Math.max(0.5, price), tune.priceElasticity);
  const recent = (town.lastShows || []).filter(d => S.day - d < 28 && d !== S.day).length;
  const fatigueF = Math.max(0.25, 1 - recent * tune.townFatigue);
  const known = Math.max(tune.knownFloor, Math.min(1, Math.pow(S.promo.rep / tune.knownRep, tune.knownCurve))); // nobody drives out for a name they've never heard
  const buzz = clamp(1 + (town.buzz || 0) * tune.wordOfMouth, 0.6, 1.4); // what the last few crowds told their neighbours
  const short = Math.max(0, expectedMatches(tier) - card.matches.filter(m => m.a.length && m.b.length).length);
  const sizeF = Math.max(0.4, 1 - short * tune.shortCard);
  const raw = town.pop * tune.baseInterest * awareness * known * buzz * sizeF * (cd.draw / 55) * hype * priceF * fatigueF * (S.flags.ticketMult || 1) * (reg.econ || 1);
  const att = Math.round(clamp(raw, 0, venue.cap));
  return { town, rid, reg, tier, venue, price, going, cd, awareness, hype, priceF, fatigueF, known, buzz, short, adNeed, raw, att, cap: venue.cap };
}

function showCosts(entry, card, gm) {
  const pol = ({ short: 0.8, fair: 1, generous: 1.15 }[S.promo.payPolicy] || 1) * (S.flags.payrollMult || 1);
  const ids = [...new Set(card.matches.flatMap(m => m.a.concat(m.b)))];
  let payoffs = 0;
  ids.forEach(id => { const w = S.wrestlers[id]; if (w && w.employer === 'player') payoffs += Math.max(w.contract ? w.contract.perShow : w.salary, tune.hallPay * gm.tier * inflate(S.day)) * pol; });
  const main = card.matches[card.matches.length - 1];
  const mainPct = main ? tune.mainEventPct * gm.att * gm.price * (gm.tier >= 3 ? 1 : 0.5) : 0;
  payoffs += mainPct * pol;
  payoffs += tune.talentPool * Math.max(0, gm.att * gm.price - tune.poolFree * inflate(S.day)) * (1 - (S.skim || 0)) * pol; // the boys' share of the house — of the gate you REPORT
  const mgrs = Object.values(S.managers).filter(m => m.employer === 'player').reduce((s, m) => s + m.pay * inflate(S.day), 0);
  const rent = Math.max(gm.venue.rent * inflate(S.day), gm.tier >= 3 ? tune.buildingPct * gm.att * gm.price : 0); // big buildings take a cut
  const tierK = [0.15, 0.35, 0.6, 1, 1.5, 2.2, 4][gm.tier];
  const ring = ((S.promo.ownRing ? 0 : tune.ringRental) + tune.ringCrewPay) * tierK;
  const refs = tune.refPay * Math.max(1, S.promo.refs) * Math.max(0.4, tierK);
  const hubMiles = regionMiles(S.promo.home, gm.rid) + gm.town.miles;
  const cars = Math.max(1, Math.ceil(ids.length / 4));
  const travel = hubMiles * 2 * cars * tune.travelPerMile;
  const stipCost = card.matches.reduce((s, m) => s + ((STIPS[m.stip] || {}).cost || 0), 0);
  const promo = entry.super ? (entry.promo || 0) : S.promo.promoBudget;
  const attraction = (card.attraction ? S.alliance.guarantee * inflate(S.day) : 0) + (entry.celeb ? celebCost(entry.celeb) : 0);
  const setup = gm.venue.setup * inflate(S.day) * 0.5;
  return { payoffs, mgrs, rent, ring, refs, travel, stipCost, promo, attraction, setup, total: payoffs + mgrs + rent + ring + refs + travel + stipCost + promo + attraction + setup, pol };
}

/** What the office expects to clear on one show, after everybody is paid. */
function projectNet(entry, card, gm) {
  gm = gm || gateModel(entry, card);
  return gm.att * gm.price * (1 - tune.commissionTax) + gm.att * tune.merchPerHead * inflate(S.day) * (gm.tier >= 2 ? 1 : 0.5) - showCosts(entry, card, gm).total;
}
/** The best building and ticket price for a town, or (no town given) the best town not yet on the loop. */
function bestDate(card, townId) {
  const towns = townId ? [townOf(townId)] : Object.keys(S.promo.open).filter(r => S.promo.open[r]).flatMap(r => S.regions[r].towns).filter(t => !S.loop.some(e => e.town === t.id));
  let best = null;
  towns.forEach(t => { for (let tier = 0; tier <= Math.min(repTierMax(), t.maxTier, 5); tier++) venueOf(tier).ticket.forEach(p => {
    const e = { town: t.id, tier, price: Math.round(p * inflate(S.day) * 2) / 2 }, net = projectNet(e, card); if (!best || net > best.net) best = { entry: e, net }; }); });
  return best;
}
/** Run one show: subs for no-shows, refusals to job, the gate, every match. Returns the show record. */
function runShow(entry) {
  const card = JSON.parse(JSON.stringify(cardFor(entry)));
  const rid = regionOfTown(entry.town), notes = [];
  // ---- no-shows and subs
  const used = new Set(card.matches.flatMap(m => m.a.concat(m.b)));
  card.matches.forEach(m => {
    ['a', 'b'].forEach(sd => {
      m[sd] = m[sd].map(id => {
        const w = S.wrestlers[id];
        if (available(w)) return id;
        const sub = roster().filter(x => available(x) && !used.has(x.id)).sort((x, y) => drawPower(y, rid) - drawPower(x, rid))[0];
        notes.push(`${w ? w.name : 'Someone'} no-showed${w && w.injury > 0 ? ' (injured)' : w && w.miss > 0 ? ' (missing)' : ''}. ${sub ? sub.name + ' filled in.' : 'Nobody to fill in.'}`);
        if (sub) { used.add(sub.id); return sub.id; }
        return null;
      }).filter(Boolean);
    });
  });
  card.matches = card.matches.filter(m => m.a.length && m.b.length);
  // ---- refusing to do the job
  card.matches.forEach(m => {
    if (m.winner === 'draw') return;
    const loser = S.wrestlers[(m.winner === 'a' ? m.b : m.a)[0]], winner = S.wrestlers[(m.winner === 'a' ? m.a : m.b)[0]];
    if (!loser || !winner) return;
    if (loser.hidden.ego > 65 && loser.pop > winner.pop + 12 && chance((loser.hidden.ego - 60) / 120 * (1.2 - loser.hidden.pro / 100))) {
      m.winner = m.winner === 'a' ? 'b' : 'a';
      if (m.finish === 'rollup') m.finish = 'clean';
      notes.push(`${loser.name} REFUSED to do the job and went over ${winner.name} instead. The locker room saw it.`);
      winner.morale -= 12; loser.morale += 4; S.flags.lockerHit = (S.flags.lockerHit || 0) + 1;
      roster().forEach(w => w.morale -= 2);
      addNews(`${loser.name} refused to put over ${winner.name} in ${townOf(entry.town).name}. The boys are grumbling.`, 'bad');
    }
  });
  // ---- opposition
  const rv = S.regions[rid].rivalId && S.rivals[S.regions[rid].rivalId];
  let opp = null;
  if (S.flags.oppNext && S.rivals[S.flags.oppNext]) { opp = S.rivals[S.flags.oppNext]; S.flags.oppNext = null; }
  if (rv && rv.alive && S.regions[rid].fans.player > 8 && gm0tier(entry) >= 2 && chance(rv.aggression * 0.12 * (1 + S.regions[rid].fans.player / 40))) opp = rv;
  if (S.invader.active && S.invader.regions && S.invader.regions.includes(rid) && chance(0.15 * tune.invaderScale)) opp = { name: S.invader.name };
  // ---- the gate
  const gm = gateModel(entry, card);
  let att = gm.att;
  if (opp) { att = Math.round(att * (1 - tune.oppositionHit)); notes.push(`${opp.name} ran opposition across town the same night.`); }
  att = Math.round(clamp(att * (1 + rnd(-tune.walkUpVariance, tune.walkUpVariance)), 0, gm.cap));
  if (!card.matches.length) att = Math.round(att * 0.1);
  const gate = att * gm.price;
  const avgCha = card.matches.length ? card.matches.flatMap(m => m.a.concat(m.b)).reduce((s, id) => s + S.wrestlers[id].stats.charisma, 0) / card.matches.flatMap(m => m.a.concat(m.b)).length : 40;
  const merch = att * tune.merchPerHead * (avgCha / 55) * inflate(S.day) * (gm.tier >= 2 ? 1 : 0.5) * (S.flags.merchMult || 1);
  const taxMult = bribeFx('taxMult') || 1;
  const tax = gate * (1 - (S.skim || 0)) * tune.commissionTax * taxMult;
  const costs = showCosts(entry, card, gm);
  const ref = S.refs.find(r => r.id === S.promo.refId) || { crooked: 30, fastCount: 30 };
  const bloodOK = !!bribeFx('bloodOK'); // an envelope makes the commissioner look away
  // ---- the matches
  const results = [];
  const venueName = gm.venue.name.toLowerCase();
  card.matches.forEach((m, i) => {
    const f = feudOf(m.a[0], m.b[0]);
    const key = m.a.concat(m.b).slice().sort().join('|');
    S.pairs = S.pairs || {};
    const seen = (S.pairs[key] || []).filter(d => S.day - d < 35 && Math.floor(d / 7) !== Math.floor(S.day / 7)).length; // same match, earlier weeks
    if (S.promo.bloodPolicy === 'banned') m.blood = 'none';
    const res = simulateMatch(m, { region: rid, venueTier: gm.tier, venueName, feudHeat: f ? f.heat : 0, stale: f ? Math.max(0, seen - 3) : seen, ref, bloodOK });
    S.pairs[key] = (S.pairs[key] || []).filter(d => S.day - d < 35).concat([S.day]);
    if (res.stale) notes.push(`The crowd has seen ${m.a.map(wName).join('/')} vs ${m.b.map(wName).join('/')} before. They sat on their hands.`);
    applyMatchResult(m, res, { rid, main: i === card.matches.length - 1, entry, tier: gm.tier });
    results.push({ m, res });
  });
  // ---- blood and the commission
  const bloodTot = results.reduce((t, r) => t + Object.values(r.res.bled || {}).reduce((a, b) => a + b, 0), 0);
  let fine = 0;
  if (bloodTot) {
    S.stats.bloodShows++;
    if (!bloodOK) { legalHeat('commission', bloodTot * 0.15); legalHeat('press', bloodTot * 0.05); if (S.legal.commission > 50) { fine = Math.round((150 + bloodTot * 60) * inflate(S.day)); notes.push(`The commission fined you ${money(fine)} for blood in the ring.`); } }

  }
  if (results.some(r => r.res.cage)) S.stats.cageMatches++;
  // ---- the money
  earn(Math.round(gate), 'gate', `Gate: ${gm.town.name} (${att})`);
  if (S.skim > 0) { legalHeat('irs', gate * S.skim / (1500 * inflate(S.day))); S.week.under += Math.round(gate * S.skim); }
  const hustle = Math.round(scamCash(gate, bloodTot));
  if (hustle) { earn(hustle, 'other', 'Hustles: scalpers, concessions, towels, ghost payroll'); S.week.under += hustle; S.stats.skimmed = (S.stats.skimmed || 0) + hustle; }
  if (S.skim > 0) S.stats.skimmed = (S.stats.skimmed || 0) + Math.round(gate * S.skim);
  if (scamOn('paper')) att = Math.min(gm.cap, Math.round(att * 1.12));
  if (fine) spend(fine, 'misc', 'Commission fine (blood)');
  const ppv = entry.super ? supercardBroadcast(entry, card, gm, results) : null;
  if (ppv) notes.push(ppv.note);
  earn(Math.round(merch), 'merch', `Programs & photos: ${gm.town.name}`);
  spend(Math.round(tax), 'misc', 'Athletic commission tax');
  spend(Math.round(costs.payoffs), 'payoffs', `Payoffs: ${gm.town.name}`);
  if (costs.mgrs) spend(Math.round(costs.mgrs), 'payoffs', 'Managers');
  spend(Math.round(costs.rent), 'rent', `Building: ${gm.venue.name}`);
  spend(Math.round(costs.ring + costs.refs + costs.stipCost + costs.setup), 'misc', 'Ring, crew, referees, setup');
  spend(Math.round(costs.travel), 'travel', 'Gas & motels');
  if (costs.promo) spend(Math.round(costs.promo), 'promo', 'Posters, radio spots, newspaper ads');
  if (costs.attraction) spend(Math.round(costs.attraction), 'misc', 'Alliance attraction booking fee');
  if (entry.super) S.supercard = null;
  // ---- the fallout
  const w8 = results.map((r, i) => i === results.length - 1 ? 2.2 : 1);
  const rating = results.length ? results.reduce((s, r, i) => s + r.res.stars * w8[i], 0) / w8.reduce((a, b) => a + b, 0) : 0;
  const crowd = results.length ? results.reduce((s, r) => s + r.res.crowd, 0) / results.length : 0;
  const fill = att / gm.cap;
  const reg = S.regions[rid];
  const weekK = 1 / (1 + 0.3 * S.week.shows); // the fifth show this week adds less than the first
  const fanGain = ((rating - expectedStars(gm.tier)) * 0.15 + Math.min(1.6, att / 1500 * 0.6) + fill * 0.05 + (opp ? -0.3 : 0)) * (1 - reg.fans.player / 105) * weekK * (entry.super ? 2.5 : 1);
  reg.fans.player = clamp(reg.fans.player + fanGain, 0, 100);
  if (reg.rivalId && S.rivals[reg.rivalId].alive) reg.fans.rival = clamp(reg.fans.rival - Math.max(0, rating - 2) * 0.25, 0, 100);
  S.promo.rep = clamp(S.promo.rep + (0.05 + (rating - expectedStars(gm.tier)) * tune.repStars + fill * tune.repFill + Math.min(0.4, att / 8000)) * tune.repGain * weekK / (1 + tune.repPerTier * gm.tier) * (1 - S.promo.rep / 110) * (entry.super ? 3 : 1), 0, 100);
  if (results.length) gm.town.buzz = lerp(gm.town.buzz || 0, rating - expectedStars(gm.tier), 0.4);
  gm.town.lastShows = (gm.town.lastShows || []).filter(d => S.day - d < 30); gm.town.lastShows.push(S.day);
  S.stats.shows++; S.stats.attendance += att; S.week.shows++; S.week.att += att;
  const profit = gate + merch - tax - costs.total - fine + (ppv ? ppv.net : 0) + hustle;
  if (gate > S.stats.bestGate) S.stats.bestGate = Math.round(gate);
  if (rating > S.stats.bestRating) { S.stats.bestRating = rating; S.stats.bestShow = `${gm.town.name}, ${shortDate(S.day)}`; }
  // riots after screwjobs in hot towns
  results.forEach(r => {
    if (r.res.finish === 'screwjob' && r.res.crowd > 0.7 && chance(0.25 + (S.regions[rid].taste.brawl || 1) * 0.1)) {
      notes.push('A RIOT broke out after the screwjob. Chairs thrown, cops called.');
      if (bribeFx('riotGuard')) { notes.push('...but the sheriff\'s boys kept it out of the papers.'); return; }
      S.promo.scandal += 12; legalHeat('press', 6); spend(Math.round(300 * inflate(S.day)), 'misc', 'Riot damages'); reg.fans.player = clamp(reg.fans.player + 1.5, 0, 100);
      addNews(`Riot in ${gm.town.name}! The papers call it a disgrace. The phones won't stop ringing for tickets.`, 'bad');
    }
  });
  const rec = { day: S.day, town: gm.town.name, rid, tier: gm.tier, venue: gm.venue.name, att, cap: gm.cap, price: gm.price, gate: Math.round(gate), merch: Math.round(merch), tax: Math.round(tax), costs, profit: Math.round(profit), rating, crowd, results, notes, opp: opp && opp.name, super: !!entry.super, title: entry.title || null, card, fine, ppv, bloodTot };
  S.lastShows.unshift(rec); if (S.lastShows.length > 12) S.lastShows.length = 12;
  S.history.push({ day: S.day, town: gm.town.name, att, gate: Math.round(gate), profit: Math.round(profit), rating: Math.round(rating * 100) / 100 });
  if (S.history.length > 900) S.history.shift();
  addNews(`${entry.super ? '★ SUPERCARD ★ ' : ''}${gm.town.name} ${gm.venue.name}: ${att.toLocaleString()} paid${att >= gm.cap ? ' (SELLOUT!)' : ''}, ${money(gate)} gate, card rated ${rating.toFixed(2)}★. Net ${money(profit)}.`, profit >= 0 ? 'good' : 'bad');
  notes.forEach(n => addNews(n, 'info'));
  return rec;
}

function gainXP(w, k, amt) {
  w.xp[k] = (w.xp[k] || 0) + amt * tune.growthRate;
  const need = 6 + w.stats[k] / 6;
  while (w.xp[k] >= need && w.stats[k] < 99) { w.xp[k] -= need; w.stats[k]++; }
}
function applyMatchResult(m, res, ctx) {
  const rid = ctx.rid;
  const all = m.a.concat(m.b).map(id => S.wrestlers[id]).filter(Boolean);
  const lenF = { short: 0.6, medium: 1, long: 1.5, epic: 2.2 }[m.length] || 1;
  const bestPsych = Math.max(...all.map(w => w.stats.psychology));
  all.forEach(w => {
    w.worked++; w.fatigue = clamp(w.fatigue + tune.fatiguePerMatch * lenF * (1.3 - w.stats.stamina / 200), 0, 100);
    const won = res.winners.includes(w.id), lost = res.losers.includes(w.id);
    if (won) w.record.w++; else if (lost) w.record.l++; else w.record.d++;
    const clean = !FINISHES[res.finish].dirty;
    w.momentum = clamp(w.momentum + (won ? (clean ? 5 : 3) : lost ? (res.finish === 'rollup' || !clean ? -1 : -4) : 0), -50, 50);
    const tier = ctx.tier != null ? ctx.tier : 3;
    const stage = [0.06, 0.12, 0.25, 0.45, 0.75, 1][tier]; // nobody gets famous in a backyard
    const ceiling = 18 + tier * 16;                         // ...or past what the building can make him
    const popGain = (res.stars * 0.35 + res.crowd * 0.6 + (won ? 0.6 : 0) + (ctx.main ? 0.5 : 0) - (lost && clean ? 0.4 : 0)) * stage * (w.pop > ceiling ? 0.15 : 1);
    w.pop = clamp(w.pop + popGain * (1 - w.pop / 130), 0, 100);
    w.regionPop[rid] = clamp((w.regionPop[rid] || 0) + popGain * 2.2 * ((w.regionPop[rid] || 0) > ceiling + 15 ? 0.2 : 1), 0, 100);
    w.morale = clamp(w.morale + (won ? 3 : lost ? -2 - w.hidden.ego / 30 : 0) + (ctx.main ? 2 : 0), 0, 100);
    // growth: in-ring XP, psychology from working with better hands, up to his potential
    const potK = clamp((w.hidden.potential - avgStat(w)) / 30, 0.15, 1.4);
    ['str', 'agi', 'spd', 'tech', 'brawl', 'stamina', 'selling', 'timing'].forEach(k => gainXP(w, k, 0.3 * lenF * potK));
    if (res.beats.some(b => b.att === w.id && (b.cat === 'aerial' || b.cat === 'highspot'))) gainXP(w, 'air', 0.5 * potK);
    gainXP(w, 'acting', 0.12); if (ctx.main) gainXP(w, 'aura', 0.25 * potK);
    // the body keeps the score
    const bl = (res.bled && res.bled[w.id]) || 0;
    if (bl) { w.bleeds = (w.bleeds || 0) + bl; if (w.bleeds >= 12 && !w.look.scars) { w.look.scars = true; addNews(`${w.name}'s forehead looks like a road map now. Blade scars, the old-timers' badge.`, 'info'); } w.health = clamp(w.health - bl * 0.6, 0, 100); }
    w.health = clamp(w.health - 0.08 * lenF - (res.cage ? 0.3 : 0), 0, 100);
    if (bestPsych > w.stats.psychology) gainXP(w, 'psychology', (bestPsych - w.stats.psychology) / 40 * lenF + 0.2);
    gainXP(w, 'charisma', ctx.main ? 0.4 : 0.15);
    w.ratings.push(res.stars); if (w.ratings.length > 20) w.ratings.shift();
  });
  res.beats.forEach(b => { const w = S.wrestlers[b.att]; if (!w) return; const mv = w.moves.find(x => x.id === b.move); if (mv) mv.m = clamp(mv.m + (b.result === 'botch' ? -1 : 1.2), 0, 100); });
  // the aches he takes home, part by part
  Object.keys(res.wear || {}).forEach(id => { const w = S.wrestlers[id]; if (!w) return; w.wear = w.wear || noParts(); PARTS.forEach((k, i) => { w.wear[k] = clamp(w.wear[k] + Math.max(0, res.wear[id][i]) * tune.wearKeep, 0, 100); }); });
  res.injuries.forEach(j => { const w = S.wrestlers[j.id]; if (w) { w.injury = Math.max(w.injury, j.days); addNews(`${w.name} is hurt — ${j.how}. Out ${j.days} days.`, 'bad'); } });
  // feuds
  const A = S.wrestlers[m.a[0]], B = S.wrestlers[m.b[0]];
  let f = A && B ? feudOf(A.id, B.id) : null;
  if (!f && A && B && A.align !== B.align && ['beatdown', 'challenge', 'runin', 'save'].includes(m.angle)) {
    f = { a: A.id, b: B.id, heat: 15, matches: 0, start: S.day, done: false }; S.feuds.push(f);
    addNews(`A new program is born: ${A.name} vs ${B.name}.`, 'info');
  }
  if (m.angle === 'runin' && m.angleBy && S.wrestlers[m.angleBy]) {
    const vic = S.wrestlers[(res.winners[0] || m.a[0])];
    if (vic && !feudOf(m.angleBy, vic.id)) S.feuds.push({ a: m.angleBy, b: vic.id, heat: 20, matches: 0, start: S.day, done: false });
  }
  if (f) {
    f.matches++;
    f.heat = clamp(f.heat + 2 + res.stars * 1.5 + res.feudDelta + (m.angle !== 'none' ? 6 : 0) - Math.max(0, f.matches - 6) * 3, 0, 100);
    const stip = STIPS[m.stip] || STIPS.none;
    if (stip.blowoff && !FINISHES[res.finish].dirty && f.heat > 40) {
      f.done = true; f.end = S.day; addNews(`The ${A.name}–${B.name} feud is BLOWN OFF. ${res.stars >= 3 ? 'The fans went home happy.' : 'It fizzled.'}`, 'good');
      if (res.winners.length) res.winners.forEach(id => S.wrestlers[id].pop = clamp(S.wrestlers[id].pop + f.heat / 12, 0, 100));
    }
  }
  // turns
  if (m.angle === 'turnA' || m.angle === 'turnB') {
    const w = S.wrestlers[(m.angle === 'turnA' ? m.a : m.b)[0]];
    if (w) {
      w.align = w.align === 'face' ? 'heel' : 'face'; fillMoves(w, w.id === S.me);
      const good = w.momentum < 0 || (w.worked > 20 && chance(0.6));
      w.heat = clamp((w.heat || 0) + (good ? 25 : 5), 0, 100); w.pop = clamp(w.pop + (good ? 6 : -3), 0, 100);
      addNews(`${w.name} has turned ${w.align}! ${good ? 'The crowd was begging for it.' : 'The crowd isn\'t sure what to make of it.'}`, good ? 'good' : 'info');
    }
  }
  if (m.angle === 'blood') { S.promo.scandal += 1.5; legalHeat('commission', 2); }
  // belts
  if (m.belt && res.winners.length) {
    const belt = S.belts.find(b => b.id === m.belt);
    const changes = ['clean', 'submission', 'rollup', 'cheat', 'interference', 'screwjob', 'escape', 'firstblood', 'bloodstop'].includes(res.finish);
    if (belt && changes && !res.winners.every(id => belt.holder.includes(id))) {
      belt.holder = res.winners.slice(); belt.history.unshift({ day: S.day, holder: belt.holder.slice(), town: townOf(ctx.entry.town).name });
      belt.prestige = clamp(belt.prestige + res.stars * 2, 0, 100);
      addNews(`AND NEW ${belt.name.toUpperCase()}: ${belt.holder.map(wName).join(' & ')}!`, 'good');
    } else if (belt) belt.prestige = clamp(belt.prestige + res.stars, 0, 100);
  }
  // stipulations with consequences
  if (m.stip === 'loserleaves' && res.losers.length) {
    res.losers.forEach(id => { const w = S.wrestlers[id]; if (w.employer === 'player') { w.employer = null; w.contract = null; w.region = pick(regionIds().filter(r => r !== rid)) || w.region; addNews(`${w.name} has left the territory, as stipulated. Loser leaves town.`, 'info'); } });
  }
  if (m.stip === 'mask' && res.losers.length) {
    const w = S.wrestlers[res.losers[0]];
    if (w.look.mask) { w.look.mask = null; w.pop = clamp(w.pop - 8, 0, 100); addNews(`${w.name} has been UNMASKED! Turns out he's a used-car salesman from Biloxi.`, 'info'); }
    else { w.look.hair = 'bald'; addNews(`${w.name} has been shaved bald in the middle of the ring!`, 'info'); }
  }
}

// ================================================================ TV
function tvCost(rid) { const t = (window.HISTORY && HISTORY.economy && HISTORY.economy.tvLocal) || {}; const m = S.regions[rid].tvMarket; return Math.round((t[m] || m * 90) * inflate(S.day) * (S.flags.tvCostMult || 1)); }
function runTV() {
  const rids = Object.keys(S.promo.tv).filter(r => S.promo.tv[r]);
  if (!rids.length) return null;
  const tv = S.card.tv || { feature: [], angle: 'promo' };
  const feats = tv.feature.map(id => S.wrestlers[id]).filter(w => available(w));
  let cost = 0;
  rids.forEach(rid => {
    cost += tvCost(rid);
    S.regions[rid].fans.player = clamp(S.regions[rid].fans.player + 0.8 + S.promo.rep / 60, 0, 100);
    roster().forEach(w => w.regionPop[rid] = clamp((w.regionPop[rid] || 0) + 0.5, 0, 100));
    feats.forEach(w => { w.regionPop[rid] = clamp((w.regionPop[rid] || 0) + 1.5 + w.stats.charisma / 50, 0, 100); });
  });
  feats.forEach(w => { w.pop = clamp(w.pop + 0.4 + w.stats.charisma / 100, 0, 100); gainXP(w, 'charisma', 0.6); });
  if (feats.length === 2) {
    let f = feudOf(feats[0].id, feats[1].id);
    if (!f && feats[0].align !== feats[1].align) { f = { a: feats[0].id, b: feats[1].id, heat: 10, matches: 0, start: S.day, done: false }; S.feuds.push(f); }
    if (f) f.heat = clamp(f.heat + ({ promo: 4, attack: 9, contract: 7, interview: 5 }[tv.angle] || 4) * (0.6 + (feats[0].stats.charisma + feats[1].stats.charisma) / 200), 0, 100);
    if (tv.angle === 'attack') { const v = feats.find(w => w.align === 'face') || feats[1]; if (chance(0.06)) { v.injury = Math.max(v.injury, irnd(3, 10)); addNews(`The TV attack angle on ${v.name} went too far. He's legitimately banged up.`, 'bad'); } }
  }
  spend(cost, 'tv', `Weekly TV time (${rids.length} market${rids.length > 1 ? 's' : ''})`);
  addNews(`Saturday TV aired in ${rids.map(r => S.regions[r].name).join(', ')}${feats.length ? ` featuring ${feats.map(w => w.name).join(' & ')}` : ''}.`, 'info');
  return true;
}

// ================================================================ the clock
/** A day's healing for every part that aches. */
function healWear(w, days) { if (w.wear) for (const k of PARTS) if (w.wear[k] > 0) w.wear[k] = Math.max(0, w.wear[k] - tune.wearHeal * days * (0.6 + (w.stats.recovery || 40) / 100)); }
/** Advance one day. Returns { shows:[records], events:n, report } for the UI. */
function advanceDay() {
  if (S.over) return { shows: [] };
  S.day++;
  const out = { shows: [], report: null, timeline: [] };
  const dow = S.day % 7;
  // people
  Object.values(S.wrestlers).forEach(w => {
    if (w.injury > 0) w.injury--;
    healWear(w, 1);
    if (w.miss > 0) w.miss--;
    w.fatigue = clamp(w.fatigue - tune.fatigueRecover * (w.injury > 0 ? 0.5 : 1), 0, 100);
    w.morale = clamp(w.morale + (60 - w.morale) * tune.moraleDecay / 100 - (w.fatigue > 70 ? 0.3 : 0), 0, 100);
    w.heat = clamp((w.heat || 0) - 0.2, 0, 100);
    if (w.employer === 'player' && w.learning) {
      w.learning.prog += 1 + (S.promo.school ? 0.5 : 0) + w.stats.tech / 200;
      if (w.learning.prog >= w.learning.need) {
        const mv = moveOf(w.learning.id); w.moves.push({ id: mv.id, m: 45 }); addNews(`${w.name} has learned the ${mv.name}!`, 'good'); w.learning = null;
      }
    }
    if (w.employer === 'player' && S.promo.school && w.stats.psychology < 50 && w.age < 26) ['tech', 'psychology', 'selling'].forEach(k => gainXP(w, k, 0.08));
  });
  S.feuds.forEach(f => { if (!f.done) f.heat = clamp(f.heat - 0.45, 0, 100); if (!f.done && f.heat <= 0 && S.day - f.start > 30) { f.done = true; f.end = S.day; } });
  S.promo.scandal = clamp(S.promo.scandal - tune.scandalDecay, 0, 999);
  // shows tonight
  showsOn(S.day).forEach(e => {
    if (!cardFor(e).matches.some(m => m.a.filter(Boolean).length && m.b.filter(Boolean).length)) {
      S.promo.rep = clamp(S.promo.rep - 1, 0, 100); S.regions[regionOfTown(e.town)].fans.player = clamp(S.regions[regionOfTown(e.town)].fans.player - 1, 0, 100);
      addNews(`No card was booked — the ${townOf(e.town).name} show was CANCELLED. Refunds, angry phone calls, -1 reputation.`, 'bad'); return;
    }
    out.shows.push(runShow(e));
  });
  if (dow === 5 && S.seat === 'promoter') runTV();
  // event chains come due
  S.chains = (S.chains || []).filter(c => { if (S.day < c.day) return true; const e = EVENT_BY_ID[c.id]; if (e) queueEvent(Object.assign({}, e, { w: c.w, w2: c.w2, purse: purse() })); return false; });
  underworldDaily(out);
  // timeline
  timelineTick(out);
  // the first time your name is big enough for the next building, say so
  if (S.seat === 'promoter' && repTierMax() > (S.flags.topTier || 0)) { S.flags.topTier = repTierMax(); if (S.flags.topTier < 6) addNews(`Word is out: ${S.promo.name} is big enough to run a ${venueOf(S.flags.topTier).name} now. The Town Loop has the numbers.`, 'good'); }
  // weekly on Monday
  if (dow === 0) out.report = weekly();
  if (dayDate(S.day).getUTCDate() === 1) monthly();
  if (S.seat !== 'promoter') seatDay(out);
  // random events
  if (!S.over && chance(tune.eventChance)) rollEvent();
  // the end
  checkEnd();
  return out;
}

function weekly() {
  const W = S.week;
  const rep = Object.assign({}, W, { end: S.day, cash: S.promo.cash, net: W.gate + W.merch + W.other - W.payoffs - W.rent - W.travel - W.promo - W.misc - W.tv });
  S.week = freshWeek();
  if (S.seat === 'promoter') {
    if (S.promo.cash < tune.bankruptLine) { S.under++; addNews(`The bank called. Week ${S.under} of ${tune.bankruptWeeks} in the red past ${money(tune.bankruptLine)}.`, 'bad'); }
    else S.under = 0;
    if (S.under >= tune.bankruptWeeks) gameOver('bankrupt', 'The bank padlocked the office and repossessed the ring truck. The boys scattered to other territories.');
  }
  // fans drift
  regionIds().forEach(rid => {
    const reg = S.regions[rid];
    const ran = S.history.some(h => S.day - h.day < 7 && S.regions[rid].towns.some(t => t.name === h.town));
    if (!ran) reg.fans.player = clamp(reg.fans.player - (S.promo.tv[rid] ? 0.1 : 0.6), 0, 100);
  });
  // month two: the old man next door notices you
  if (S.seat === 'promoter' && !S.flags.firstRaid && S.day >= 35) {
    const rv = S.rivals[S.regions[S.promo.home].rivalId];
    const best = roster().sort((a, b) => b.pop + ovr(b) - a.pop - ovr(a))[0];
    if (rv && rv.alive && best) { S.flags.firstRaid = true; S.flags.oppNext = rv.id; raidEvent(best, rv.name, rv.id, 1.6); addNews(`${rv.owner} has noticed you. ${rv.name} will run a show across town on your next date.`, 'bad'); }
  }
  rivalsWeekly();
  invaderWeekly();
  contractsWeekly();
  underworldWeekly();
  nationalWeekly();
  if (S.seat !== 'promoter') careerWeekly();
  if (S.seat === 'promoter' && S.promo.alliance && S.promo.scandal >= tune.allianceScandalCap) {
    S.promo.alliance = false; S.promo.rep = clamp(S.promo.rep - 12, 0, 100);
    addNews(`The ${S.alliance.name} has expelled ${S.promo.name} over the scandals. No more World Champion dates.`, 'bad');
  }
  return rep;
}
function monthly() {
  agingAndChurn();
  if (S.seat !== 'promoter') { careerMonthly(); return; }
  underworldMonthly();
  nationalMonthly();
  const rent = OFFICE[S.promo.office].rent() * inflate(S.day);
  if (rent) spend(Math.round(rent), 'rent', `Office rent: ${OFFICE[S.promo.office].name}`);
  if (S.promo.alliance) spend(Math.round((S.alliance.byTier[repTierMax()] || 100) * (S.flags.duesMult || 1) * inflate(S.day)), 'misc', `${S.alliance.name} dues`);
  if (S.promo.school) spend(Math.round(120 * inflate(S.day)), 'misc', 'Wrestling school: mats, gym rent');
  // the IRS comes every April for last year's profit
  if (monthOf(S.day) === 3) {
    const y = yearOf(S.day) - 1, prof = S.history.filter(h => yearOf(h.day) === y).reduce((t, h) => t + h.profit, 0);
    if (prof > 5000) { const tax = Math.round(prof * tune.incomeTax); spend(tax, 'misc', `IRS: ${y} income tax`); addNews(`Uncle Sam took ${money(tax)} of ${y}'s ${money(prof)} profit.${S.flags.cookedBooks ? ' The cooked books saved a little.' : ''}`, 'info'); }
  }
  if (S.promo.school) for (let i = 0; i < 2; i++) { const g = genWrestler(S.promo.home, 'green'); g.stats.tech += 8; g.stats.psychology += 6; g.morale = 80; g.hidden.loyalty += 25; S.wrestlers[g.id] = g; addNews(`A new graduate of your wrestling school is ready: ${g.name}.`, 'good'); }
}

/** Every month: birthdays, wear and tear, retirements, and kids walking into gyms. */
function agingAndChurn() {
  if (monthOf(S.day) === 0) Object.values(S.wrestlers).forEach(w => {
    w.age++;
    if (w.age >= tune.ageDeclineStart) ['str', 'agi', 'spd', 'air', 'stamina', 'toughness', 'recovery'].forEach(k => w.stats[k] = clamp(w.stats[k] - irnd(1, 2 + (w.age - tune.ageDeclineStart) / 3), 5, 100));
    if (w.age >= tune.ageDeclineStart) ['psychology', 'timing'].forEach(k => w.stats[k] = clamp(w.stats[k] + 1, 0, 100));
    if (w.hidden.roids > 60) w.health = clamp(w.health - 2, 0, 100);
  });
  Object.values(S.wrestlers).forEach(w => {
    if (w.retired || w.dead) return;
    if ((w.age > 48 && chance(0.06)) || w.health < 12) {
      if (w.id === S.me) return; // your own career ends in career.js
      w.retired = true; const was = w.employer; w.employer = null;
      if (was === 'player') addNews(`${w.name} has hung up the boots${w.health < 12 ? ' — his body is done' : ' after a long career'}.`, 'info');
      vacateBelts(w);
    }
  });
  regionIds().forEach(rid => { if (chance(0.35)) { const g = genWrestler(rid, 'green'); S.wrestlers[g.id] = g; } });
}
function vacateBelts(w) {
  S.belts.forEach(b => { if (b.holder.includes(w.id)) { b.holder = []; b.prestige *= 0.8; addNews(`The ${b.name} is vacant.`, 'info'); } });
  Object.values(S.rivals).concat([S.invader]).forEach(p => (p.belts || []).forEach(b => { if (b.holder.includes(w.id)) b.holder = []; }));
  if (S.alliance.champId === w.id) S.alliance.champId = null;
}
function contractsWeekly() {
  roster().forEach(w => {
    if (w.contract && w.contract.perShow < askingPrice(w) * 0.65) w.morale = clamp(w.morale - 2, 0, 100);
    if (w.fatigue > 75) w.morale = clamp(w.morale - 1.5, 0, 100);
    if (!w.contract) return;
    w.contract.until -= 7;
    if (w.contract.until <= 0) {
      const ask = askingPrice(w);
      const happy = w.morale + w.hidden.loyalty / 2;
      if (happy > 65) { w.contract.until = irnd(180, 360); w.contract.perShow = Math.max(w.contract.perShow, ask); addNews(`${w.name} re-signed a handshake deal at ${money(w.contract.perShow)} a show.`, 'info'); }
      else queueEvent({ id: '_contract', title: 'Contract is up', text: `${w.name}'s deal is up. He wants ${money(ask)} a show to stay (now ${money(w.contract.perShow)}). His morale is ${Math.round(w.morale)}.`, w: w.id,
        choices: [{ label: `Pay ${money(ask)}/show`, fx: [{ _raise: ask }, { morale: 'w', amt: 10 }] }, { label: 'Lowball him', fx: [{ chance: 0.4, then: [{ _raise: Math.round((ask + w.contract.perShow) / 2) }, { morale: 'w', amt: -8 }], else: [{ quit: 'w' }] }] }, { label: 'Let him walk', fx: [{ quit: 'w' }] }] });
    }
  });
}

// ================================================================ rivals and the invasion
function rivalsWeekly() {
  Object.values(S.rivals).forEach(rv => {
    if (!rv.alive) return;
    const reg = S.regions[rv.region];
    const target = rv.strength * 0.8 * (S.invader.active && S.invader.regions && S.invader.regions.includes(rv.region) ? 0.6 : 1);
    reg.fans.rival = clamp(reg.fans.rival + (target - reg.fans.rival) * 0.05 * tune.rivalGrowth, 0, 100);
    const ps = share(rv.region).player, rs = share(rv.region).rival;
    rv.strength = clamp(rv.strength + (rs > ps ? 0.1 : -0.25 - ps / 200) * tune.rivalGrowth - (S.invader.active && S.invader.regions.includes(rv.region) ? 0.5 * tune.invaderScale : 0), 0, 100);
    rv.aggression = clamp(rv.aggression + (ps > rs ? 0.01 : -0.005), 0.1, 1);
    // raids
    if (S.seat === 'promoter' && reg.fans.player > 8 && chance(tune.raidChance * rv.aggression * (S.promo.alliance ? 0.5 * S.alliance.protection + 0.5 * (1 - S.alliance.protection) : 1))) {
      const tgt = roster().filter(w => w.pop > 25).sort((a, b) => (a.morale + a.hidden.loyalty) - (b.morale + b.hidden.loyalty))[0];
      if (tgt && tgt.morale + tgt.hidden.loyalty < 150) raidEvent(tgt, rv.name, rv.id, 1.35);
    }
    // weak rivals sell out
    if (S.seat === 'promoter' && rv.strength < 30 && !rv.offered && S.promo.rep > 25 && chance(0.15)) {
      rv.offered = true; const price = Math.round((8000 + rv.strength * 400 + reg.fans.rival * 150) * inflate(S.day));
      queueEvent({ id: '_buyout', title: `${rv.owner} wants out`, text: `${rv.owner} calls from a pay phone. "${rv.name} is done, kid. My TV slot, my towns and my boys — ${money(price)} and it's yours." He coughs for a full minute.`,
        choices: [{ label: `Buy ${rv.name} (${money(price)})`, fx: [{ _buy: rv.id, price }] }, { label: 'Wait for it to die', fx: [{ log: 'You let the old man twist.' }] }] });
    }
    if (rv.strength < 12 && reg.fans.rival < 10) rivalDies(rv, null);
  });
}
function rivalDies(rv, buyer) {
  rv.alive = false;
  const reg = S.regions[rv.region];
  Object.values(S.wrestlers).forEach(w => { if (w.employer === rv.id) { w.employer = buyer || null; if (buyer) w.contract = { perShow: w.salary, until: irnd(90, 300) }; else w.contract = null; } });
  if (buyer) { reg.fans.player = clamp(reg.fans.player + reg.fans.rival * 0.8, 0, 100); S.promo.open[rv.region] = true; if (S.promo.tv) S.promo.tv[rv.region] = true; }
  reg.fans.rival = 0;
  addNews(buyer ? `${S.promo.name} has bought out ${rv.name}! Their towns, TV and roster are yours.` : `${rv.name} has closed its doors. Its wrestlers are free agents.`, buyer ? 'good' : 'info');
}
function raidEvent(w, who, whoId, mult) {
  if (w.raidedAt && S.day - w.raidedAt < 150) return;
  if (S.pending.some(e => e.w === w.id)) return;
  w.raidedAt = S.day;
  const offer = Math.max(w.contract.perShow + 10, Math.round(askingPrice(w) * mult / 5) * 5);
  queueEvent({ id: '_raid', title: 'Talent raid!', w: w.id, text: `${w.name} tells you ${who} offered him ${money(offer)} a show and a top spot. "Match it, or I'm gone after the weekend."`,
    choices: [{ label: `Match it (${money(offer)}/show)`, fx: [{ _raise: offer }, { loyalty: 'w', amt: 6 }] },
      { label: 'Guilt-trip him (Charisma check)', fx: [{ chance: 0.35 + S.promo.rep / 250, then: [{ loyalty: 'w', amt: 10 }, { morale: 'w', amt: -5 }], else: [{ _leave: whoId }] }] },
      { label: 'Let him go', fx: [{ _leave: whoId }] }] });
}
function invaderTarget() {
  const I = S.invader, y = yearOf(S.day);
  if (I.curve) return (I.curve[y] != null ? I.curve[y] : I.curve[Math.min(...Object.keys(I.curve).map(Number).filter(k => k >= y).concat([1989]))]) || 0;
  return y < 1984 ? 5 : clamp((y - 1983) * 18, 0, 100);
}
function invaderWeekly() {
  const I = S.invader;
  // TV buys happen on their dates (the home region first, before the full invasion)
  I.buys.forEach(b => {
    if (S.day < b.day || I.regions.includes(b.region) || !S.regions[b.region]) return;
    I.regions.push(b.region);
    if (b.region !== I.home || S.day >= I.start) addNews(`${I.name} bought the TV slot in the ${S.regions[b.region].name}.${S.promo.tv[b.region] ? ' Your station manager says your contract "is under review".' : ''}`, 'bad');
    if (S.promo.tv[b.region] && chance(0.4 * tune.invaderScale)) { S.promo.tv[b.region] = false; addNews(`You LOST your TV slot in the ${S.regions[b.region].name} to ${I.name}.`, 'bad'); }
  });
  if (!I.active && S.day >= I.start) {
    I.active = true;
    queueEvent({ id: '_invader', title: 'The Invasion Begins', text: `${I.owner}'s ${I.name} has gone national. ${I.bio} Cable TV, network specials, rock stars at ringside, and a checkbook with no bottom. Territory by territory, they are buying the TV slots. The old men are panicking. You are not old. Yet.`, choices: [{ label: 'Fight for every town', fx: [{ log: 'War.' }] }] });
  }
  I.strength = clamp(I.strength + (invaderTarget() - I.strength) * 0.06, 0, 100);
  I.regions.forEach(rid => {
    const reg = S.regions[rid];
    reg.fans.invader = clamp(reg.fans.invader + I.strength * 0.02 * tune.invaderScale - reg.fans.invader * 0.004, 0, 100);
    reg.fans.player = clamp(reg.fans.player * (1 - I.strength / 100 * 0.014 * tune.invaderScale * (S.promo.tv[rid] ? 0.7 : 1)), 0, 100);
    if (reg.fans.rival) reg.fans.rival = clamp(reg.fans.rival * (1 - I.strength / 100 * 0.01 * tune.invaderScale), 0, 100);
  });
  if (!I.active) return;
  const rc = I.raidCurve ? (I.raidCurve[yearOf(S.day)] || 0.2) : 0.15;
  if (S.seat === 'promoter' && chance(rc / 3 * tune.invaderScale * (S.flags.raidMult || 1) * (S.promo.alliance ? 1 - 0.5 * S.alliance.protection : 1))) {
    const tgt = roster().filter(w => w.pop > 40).sort((a, b) => b.pop - a.pop)[0];
    if (tgt) raidEvent(tgt, I.name, 'invader', 2.2);
  }
}
function timelineTick(out) {
  ((window.HISTORY && HISTORY.timeline) || []).forEach((t, i) => {
    if (S.timelineDone[i]) return;
    const d = dayFromISO(t.date || '1999-01-01');
    if (S.day < d) return;
    S.timelineDone[i] = true;
    addNews(`${t.title}: ${t.text}`, 'world');
    applyTimelineFx(t.fx || {});
    out.timeline.push(t);
  });
}
function applyTimelineFx(fx) {
  const I = S.invader;
  for (const k in fx) {
    const v = fx[k];
    if (k === 'invaderStrength') I.strength = clamp(I.strength + v * tune.invaderScale, 0, 100);
    else if (k === 'tvCostMult') S.flags.tvCostMult = (S.flags.tvCostMult || 1) * v;
    else if (k === 'regionTV' && I.active) { if (!I.regions.includes(v) && S.regions[v]) I.regions.push(v); }
    else if (k === 'talentRaid') S.flags.raidMult = (S.flags.raidMult || 1) + v * 0.25;
    else if (k === 'fansShift') regionIds().forEach(r => S.regions[r].fans.player = clamp(S.regions[r].fans.player * (1 + v), 0, 100));
    else if (k === 'rivalStrength') Object.values(S.rivals).forEach(r => r.strength = clamp(r.strength + v, 0, 100));
    else if (k === 'scandal') S.promo.scandal += v;
    else if (k === 'rep') S.promo.rep = clamp(S.promo.rep + v, 0, 100);
    else if (k === 'cash') S.promo.cash += v;
    else if (k === 'merchMult') S.flags.merchMult = (S.flags.merchMult || 1) * v;
    else if (k === 'ticketMult') S.flags.ticketMult = (S.flags.ticketMult || 1) * v;
    else if (k === 'payrollMult') S.flags.payrollMult = (S.flags.payrollMult || 1) * v;
    else if (k === 'scandalAll') S.promo.scandal += v;
    else if (k === 'commissionHeat') S.flags.commission = (S.flags.commission || 0) + v;
    else if (k === 'unlock') { S.flags.unlocks = S.flags.unlocks || {}; S.flags.unlocks[v] = true; }
    else if (k === 'rivalHit') { const r = Object.values(S.rivals).find(x => x.region === v.region); if (r) r.strength = clamp(r.strength + v.amt, 0, 100); }
    else if (k === 'rivalFold') { const r = Object.values(S.rivals).find(x => x.region === v && x.alive); if (r) { if (S.seat === 'promoter' && S.promo.rep > 20 && !r.offered) { r.offered = true; r.strength = Math.min(r.strength, 25); const price = Math.round((6000 + r.strength * 300) * inflate(S.day)); queueEvent({ id: '_buyout', title: `${r.name} is for sale`, text: `${r.owner} is folding ${r.name}. Towns, TV time and the boys under contract — ${money(price)}, cash.`, choices: [{ label: `Buy it (${money(price)})`, fx: [{ _buy: r.id, price }] }, { label: 'Pass — pick the bones later', fx: [{ log: 'You passed.' }] }] }); } else rivalDies(r, null); } }
    else if (k === 'regionEcon') { const r = S.regions[v.region]; if (r) r.econ = (r.econ || 1) * v.mult; }
    else if (k === 'allianceChange') { S.flags.duesMult = (S.flags.duesMult || 1) * (v.duesMult || 1); if (v.protection != null) S.alliance.protection = v.protection; }
    else if (k === 'headline') addNews(v, 'world');
    else S.flags[k] = v; // documented in data/history.js; unknown keys are kept as flags
  }
}

// ================================================================ events
function rosterFor(need) {
  let list = (S.seat === 'promoter' ? roster() : S.seat === 'wrestler' ? [S.wrestlers[S.me]] : (S.mgr.clients || []).map(id => S.wrestlers[id])).filter(w => w && w.injury <= 0);
  if (!list.length) return null;
  let w = null, w2 = null;
  for (const n of need || []) {
    if (n.startsWith('vice:')) { const v = n.slice(5); list = list.filter(x => (x.hidden[v] || 0) > 35); if (!list.length) return null; w = wpick(list, x => x.hidden[v] * tune.viceRollScale); }
    else if (n === 'heel') { list = list.filter(x => x.align === 'heel'); if (!list.length) return null; }
    else if (n === 'face') { list = list.filter(x => x.align === 'face'); if (!list.length) return null; }
    else if (n === 'champ') { list = list.filter(x => beltsOf(x).length); if (!list.length) return null; }
    else if (n === 'ego') { list = list.filter(x => x.hidden.ego > 60); if (!list.length) return null; }
    else if (n === 'temper') { list = list.filter(x => x.hidden.temper > 50); if (!list.length) return null; }
    else if (n === 'wrestler') { /* anyone */ }
    else if (n === 'rival') { if (!Object.values(S.rivals).some(r => r.alive)) return null; }
    else if (n === 'tv') { if (!Object.values(S.promo.tv).some(Boolean)) return null; }
    else if (n === 'alliance') { if (!S.promo.alliance) return null; }
    else if (n === 'invader') { if (!S.invader.active) return null; }
    else if (n.startsWith('seat:')) { if (S.seat !== n.slice(5)) return null; }
    else if (n === 'loan') { if (!S.loans.length) return null; }
    else if (n === 'doctor') { if (!Object.keys(S.drugs).some(k => S.drugs[k])) return null; }
    else if (n === 'skim') { if (!(S.skim > 0)) return null; }
    else if (n === 'mobfriend') { if (S.mob < 25) return null; }
    else if (n === 'mobenemy') { if (S.mob > -25) return null; }
    else if (n === 'national') { if (!S.national.on) return null; }
    else if (n === 'cage') { if (!S.stats.cageMatches) return null; }
    else if (n === 'blood') { if (!S.stats.bloodShows) return null; }
  }
  if (!w) w = pick(list);
  if ((need || []).includes('two')) {
    const pool2 = S.seat === 'promoter' ? roster() : promoRoster(w.employer);
    const o = pool2.filter(x => x.id !== w.id && x.injury <= 0); if (!o.length) return null; w2 = pick(o);
  }
  return { w, w2 };
}
function rollEvent() {
  const tierNow = S.seat === 'promoter' ? repTierMax() : 3;
  const pool = (window.EVENTS || []).filter(e => {
    const wh = e.when || {};
    if (wh.minDay && S.day < wh.minDay) return false;
    if (wh.tier && (tierNow < wh.tier[0] || tierNow > wh.tier[1])) return false;
    if (wh.minYear && yearOf(S.day) < wh.minYear) return false;
    if (wh.maxYear && yearOf(S.day) > wh.maxYear) return false;
    if (wh.years && (yearOf(S.day) < wh.years[0] || yearOf(S.day) > wh.years[1])) return false;
    if (wh.reqFlag && !S.flags[wh.reqFlag]) return false;
    if (S.eventLog[e.id] && S.day - S.eventLog[e.id] < (e.chainOnly ? 99999 : 60)) return false;
    const seatNeed = ((wh.need || []).find(n => n.startsWith('seat:')) || 'seat:promoter').slice(5);
    if (seatNeed !== S.seat) return false;
    if (CHAIN_TARGETS[e.id]) return false; // chain targets only fire from their chain
    return true;
  });
  for (let tries = 0; tries < 6 && pool.length; tries++) {
    const e = wpick(pool, x => x.weight || 1);
    const need = (e.when && e.when.need) || [];
    const META = ['rival', 'tv', 'alliance', 'invader', 'loan', 'doctor', 'skim', 'mobfriend', 'mobenemy', 'national', 'cage', 'blood'];
    const ppl = (need.some(n => n === 'wrestler' || n === 'two' || n.startsWith('vice:') || ['heel', 'face', 'champ', 'ego', 'temper'].includes(n)) || /\{w\}/.test(e.text)) ? rosterFor(need) : rosterFor(need.filter(n => META.includes(n) || n.startsWith('seat:'))) || { w: null, w2: null };
    if (!ppl) continue;
    if (/\{w\}/.test(e.text + JSON.stringify(e.choices)) && !ppl.w) continue;
    S.eventLog[e.id] = S.day;
    queueEvent(Object.assign({}, e, { w: ppl.w && ppl.w.id, w2: ppl.w2 && ppl.w2.id, purse: purse() }));
    return;
  }
}
function fillText(s, e) {
  const rv = Object.values(S.rivals).find(r => r.alive && r.region === S.promo.home) || Object.values(S.rivals).find(r => r.alive) || { name: 'the opposition', owner: 'the old man' };
  const home = S.regions[S.promo.home] || S.regions[regionIds()[0]];
  return String(s).replace(/\{npc:([\w-]+)\}/g, (_, id) => (NPC_BY_ID[id] || { name: 'a man in a good suit' }).name).replace(/\{(\w+)\}/g, (_, k) => ({
    w: e.w ? wName(e.w) : 'one of the boys', w2: e.w2 ? wName(e.w2) : 'another wrestler', promo: S.promo.name, region: home.name,
    town: (S.loop[0] && townOf(S.loop[0].town).name) || home.towns[0].name, rival: rv.name, owner: rv.owner, year: yearOf(S.day),
    invader: S.invader.name, alliance: S.alliance.name,
  })[k] || '').replace(/\{npc:([\w-]+)\}/g, (_, id) => (NPC_BY_ID[id] || { name: 'a man in a good suit' }).name);
}
function queueEvent(e) { S.pending.push(e); }
/** Event money comes in the size of business you run: a hospital bill in the backyard days is not an arena's. */
function purse() { return S.seat === 'promoter' ? [tune.eventPurse0, tune.eventPurse1, tune.eventPurse2][repTierMax()] || tune.eventPurse3 : 1; }
function purseRound(n) { const a = Math.abs(n), k = a < 100 ? 5 : a < 1000 ? 10 : 100; return Math.sign(n) * Math.max(5, Math.round(a / k) * k); }
function eventCash(v, e) { return !v ? 0 : Math.round((e.purse ? purseRound(v * e.purse) : v) * inflate(S.day)); }
/** A choice's label with its dollar amounts in today's size, so the button says what the ledger will. */
function choiceLabel(c, e) {
  const amts = new Set(), walk = l => (l || []).forEach(f => { if (typeof f.cash === 'number') amts.add(Math.abs(f.cash)); if (f.loan) amts.add(Math.abs(f.loan.amt)); walk(f.then); walk(f.else); });
  walk(c.fx);
  return fillText(c.label, e).replace(/\$(\d[\d,]*)/g, (t, n) => { const v = +n.replace(/,/g, ''); return amts.has(v) ? money(Math.abs(eventCash(v, e))) : t; });
}
function resolveEvent(e, ci) {
  const c = e.choices[ci]; const log = [];
  applyFx(c.fx || [], e, log);
  if (c.text) log.unshift(fillText(c.text, e));
  addNews(`${fillText(e.title, e)}: ${log.filter(Boolean).join(' ') || choiceLabel(c, e)}`, 'event');
  S.pending.shift();
  return log;
}
function applyFx(list, e, log) {
  const W = k => S.wrestlers[k === 'w2' ? e.w2 : e.w];
  (list || []).forEach(fx => {
    if (fx.chance != null) { if (chance(fx.chance)) applyFx(fx.then, e, log); else applyFx(fx.else, e, log); return; }
    const k = Object.keys(fx).find(x => x !== 'amt' && x !== 'days' && x !== 'key' && x !== 'price');
    if (S.seat !== 'promoter' && seatFx(k, fx, e, log)) return; // career.js turns promoter money into personal money
    const v = fx[k];
    const w = typeof v === 'string' && (v === 'w' || v === 'w2') ? W(v) : null;
    switch (k) {
      case 'cash': { const c = eventCash(v, e); if (c >= 0) earn(c, 'other', fillText(e.title || 'Business', e)); else spend(-c, 'misc', fillText(e.title || 'Business', e)); log.push(`${c >= 0 ? '+' : ''}${money(c)}.`); break; }
      case 'rep': { const d = Math.round(v * 0.4 * 10) / 10; S.promo.rep = clamp(S.promo.rep + d, 0, 100); log.push(`Reputation ${d >= 0 ? '+' : ''}${d}.`); break; }
      case 'scandal': S.promo.scandal = Math.max(0, S.promo.scandal + v); if (v) log.push(`Scandal ${v >= 0 ? '+' : ''}${v}.`); break;
      case 'heat': if (w) w.heat = clamp((w.heat || 0) + fx.amt, 0, 100); break;
      case 'pop': if (w) w.pop = clamp(w.pop + fx.amt, 0, 100); break;
      case 'morale': if (w) w.morale = clamp(w.morale + fx.amt, 0, 100); break;
      case 'loyalty': if (w) w.hidden.loyalty = clamp(w.hidden.loyalty + fx.amt, 0, 100); break;
      case 'stat': if (w && w.stats[fx.key] != null) w.stats[fx.key] = clamp(w.stats[fx.key] + fx.amt, 0, 100); break;
      case 'injure': if (w) { w.injury = Math.max(w.injury, fx.days || 7); log.push(`${w.name} out ${fx.days} days.`); } break;
      case 'miss': if (w) { w.miss = Math.max(w.miss, fx.days || 3); log.push(`${w.name} unavailable ${fx.days} days.`); } break;
      case 'fire': case 'quit': if (w) { w.employer = null; w.contract = null; w.manager = null; S.belts.forEach(b => { if (b.holder.includes(w.id)) { b.holder = []; b.prestige *= 0.7; addNews(`The ${b.name} is vacant.`, 'info'); } }); log.push(`${w.name} is gone.`); } break;
      case 'turn': if (w) { w.align = w.align === 'face' ? 'heel' : 'face'; fillMoves(w, w.id === S.me); log.push(`${w.name} is now a ${w.align}.`); } break;
      case 'fans': { const r = S.regions[S.promo.home]; const d = Math.round(v * tune.eventFans * (v > 0 ? 1 - r.fans.player / 105 : 1) * 10) / 10; r.fans.player = clamp(r.fans.player + d, 0, 100); if (d) log.push(`Fans ${d >= 0 ? '+' : ''}${d}.`); break; }
      case 'locker': roster().forEach(x => x.morale = clamp(x.morale + v, 0, 100)); break;
      case 'flag': S.flags[v] = true; break;
      case 'log': log.push(fillText(v, e)); break;
      case '_raise': { const x = S.wrestlers[e.w]; if (x) { x.contract = x.contract || { perShow: v, until: 0 }; x.contract.perShow = v; x.contract.until = irnd(180, 360); } break; }
      case '_leave': { const x = S.wrestlers[e.w]; if (x) { x.employer = v === 'invader' ? 'invader' : v; x.contract = null; S.belts.forEach(b => { if (b.holder.includes(x.id)) { b.holder = []; addNews(`${x.name} walked out with the ${b.name} — it is vacant.`, 'bad'); } }); log.push(`${x.name} jumped ship.`); } break; }
      case 'legal': for (const h in v) { legalHeat(h, v[h]); if (v[h]) log.push(`${{ press: 'Press', commission: 'Commission', feds: 'Federal', irs: 'IRS' }[h] || h} heat ${v[h] >= 0 ? '+' : ''}${v[h]}.`); } break;
      case 'mob': S.mob = clamp(S.mob + v, -100, 100); log.push(v >= 0 ? 'The Outfit is pleased.' : 'The Outfit is NOT pleased.'); break;
      case 'vice': if (w && fx.key) { w.hidden[fx.key] = clamp((w.hidden[fx.key] || 0) + fx.amt, 0, 100); } break;
      case 'loan': takeLoan(v.lender, e.purse ? purseRound(v.amt * e.purse) : v.amt, log); break;
      case 'die': if (w) { killWrestler(w, log); } break;
      case 'retire': if (w) { w.retired = true; w.employer = null; vacateBelts(w); log.push(`${w.name} has retired.`); } break;
      case 'jail': if (w) { w.miss = Math.max(w.miss, fx.days || 14); log.push(`${w.name} is in jail for ${fx.days || 14} days.`); } break;
      case 'chain': S.chains = S.chains || []; S.chains.push({ id: v, day: S.day + (fx.days || 7), w: e.w, w2: e.w2 }); break;
      case 'npc': S.npc[v] = clamp((S.npc[v] || 0) + (fx.amt || 0), -100, 100); break;
      case 'money': case 'push': break; // the other seats (career.js)
      case '_buy': { const rv = S.rivals[v]; if (S.promo.cash >= fx.price) { spend(fx.price, 'misc', `Bought ${rv.name}`); rivalDies(rv, 'player'); } else log.push('You didn\'t have the cash. The old man hung up.'); break; }
      default: break;
    }
  });
}

// ================================================================ people management
function signOffer(w, perShow) {
  const ask = askingPrice(w);
  if (S.promo.rep + 25 < w.pop * 0.8) return { ok: false, why: `${w.name} laughs. "Work your ${OFFICE[S.promo.office].name.toLowerCase()}? Call me when you're somebody." (needs more reputation)` };
  if (roster().length >= rosterCap()) return { ok: false, why: 'Your office can\'t handle a bigger roster. Upgrade the office.' };
  const p = clamp(0.25 + (perShow / ask - 1) * 2.2 + S.promo.rep / 200, 0, 0.97);
  if (chance(p)) {
    w.employer = 'player'; w.contract = { perShow, until: irnd(180, 365) }; w.morale = clamp(w.morale + (perShow / ask - 1) * 30, 20, 100);
    w.regionPop[S.promo.home] = w.regionPop[S.promo.home] || w.pop * 0.3;
    addNews(`Signed ${w.name} at ${money(perShow)} a show.`, 'good'); return { ok: true };
  }
  w.offended = S.day;
  return { ok: false, why: `${w.name} turned you down. (He wanted about ${money(ask)}.)` };
}
function rosterCap() { return OFFICE[S.promo.office].roster; }
function release(w) { w.employer = null; w.contract = null; w.manager = null; vacateBelts(w); roster().forEach(x => x.morale -= x.hidden.loyalty > 60 ? 1 : 0); addNews(`Released ${w.name}.`, 'info'); }
function learnable(w) {
  return (window.MOVES || []).filter(mv => !w.moves.some(x => x.id === mv.id) && (!(mv.cheat || mv.cat === 'cheat') || w.align === 'heel') && (mv.era || 1970) <= yearOf(S.day) + 1)
    .filter(mv => { const req = mv.req || {}; let s = 0; for (const k in req) s += Math.max(0, req[k] - (w.stats[k] || 0)); return s <= 12; })
    .sort((a, b) => a.tier - b.tier || a.name.localeCompare(b.name));
}
function startLearning(w, mv) {
  const cost = Math.round(mv.tier * 35 * inflate(S.day));
  if (S.promo.cash < cost) return 'Not enough cash.';
  spend(cost, 'misc', `Training: ${w.name} — ${mv.name}`);
  w.learning = { id: mv.id, prog: 0, need: 4 + mv.tier * 5 }; return null;
}

const NAME_FIRST = ['Buck', 'Dewey', 'Rusty', 'Earl', 'Tex', 'Duke', 'Randy', 'Billy Joe', 'Clem', 'Vic', 'Lenny', 'Moose', 'Skip', 'Dusty', 'Lyle', 'Hoss', 'Tommy', 'Rocco', 'Dino', 'Chet', 'Wade', 'Boyd', 'Curt', 'Marv', 'Gus', 'Lonnie', 'Otis', 'Ricky', 'Sal', 'Jimbo'];
const NAME_LAST = ['Pickett', 'Hollister', 'Duggan', 'Varnell', 'Crisco', 'Tatum', 'Bodine', 'Sizemore', 'Rourke', 'Gallo', 'Puckett', 'Strunk', 'McGraw', 'Lattimore', 'Fenske', 'Wozniak', 'LaRue', 'Boggs', 'Hatfield', 'Kowalski', 'Mertz', 'Purdy', 'Haskins', 'Spano', 'Yoder', 'Grubbs'];
const NICKS = ['"Big Country"', '"The Mechanic"', '"Hot Rod"', '"Cowpie"', '"The Hammer"', '"Lightning"', '"Tiger"', '"Bulldog"', '"Mad Dog"', '"Pretty Boy"', '"The Professor"', '"Gator"', '"Spud"', '"Rowdy"', '"Ironside"', '"Hacksaw"', '"Rebel"', '"Bubba"', '"Kid"', '"Jungle"'];
let GEN_ID = 0;
function genWrestler(rid, level) {
  const g = window.GIMMICKS && GIMMICKS.length ? pick(GIMMICKS) : { id: 'generic', stats: {}, looks: {}, favMoves: [] };
  const lv = level === 'green' ? [12, 38] : level === 'mid' ? [35, 65] : [55, 85];
  const st = {}; STAT_KEYS.forEach(k => { const r = g.stats && g.stats[k]; st[k] = irnd(lv[0], lv[1]); if (r) st[k] = Math.round((st[k] + irnd(r[0], r[1]) * (level === 'green' ? 0.5 : 1)) / (level === 'green' ? 1.5 : 2)); });
  const L = g.looks || {};
  const pl = (a, d) => (a && a.length ? pick(a) : d);
  const skins = ['#f0c8a0', '#e0a878', '#c88858', '#a06840', '#7a4a2a', '#5a3420', '#f4d4b4'];
  const cols = ['#e02020', '#2040e0', '#20a040', '#f0c020', '#a020c0', '#f07020', '#101010', '#f0f0f0', '#20c0d0', '#e040a0'];
  const look = { body: pl(L.body, 'lean'), skin: pick(skins), hair: pl(L.hair, 'short'), hairColor: pick(['#2a1a0a', '#5a3a1a', '#d0b040', '#101010', '#a03010', '#c0c0c0']),
    beard: pl(L.beard, 'none'), mask: null, facepaint: null, gear: pl(L.gear, 'trunks'), gearColor: pick(cols), gearColor2: pick(cols), boots: pick(['#202020', '#f0f0f0', '#a01010', '#2030a0']), acc: pl(L.acc, 'none') };
  if (/luchador|masked|ninja/i.test(g.name || g.id)) look.mask = { color: look.gearColor, color2: look.gearColor2, style: 'full' };
  const moves = (g.favMoves || []).filter(id => MOVE_BY_ID[id]).slice(0, level === 'green' ? 3 : 6);
  ['punch', 'bodyslam', 'headlock', 'dropkick', 'elbowdrop'].forEach(id => { if (MOVE_BY_ID[id] && moves.length < 5 && !moves.includes(id)) moves.push(id); });
  const fin = moves.map(moveOf).filter(m => m.finisher).sort((a, b) => b.tier - a.tier)[0];
  const r = { id: 'g_' + (++GEN_ID) + '_' + S.day, name: `${chance(0.6) ? pick(NICKS) + ' ' : ''}${pick(NAME_FIRST)} ${pick(NAME_LAST)}`, gimmick: g.id, region: rid,
    align: chance(0.5) ? 'face' : 'heel', age: level === 'green' ? irnd(18, 24) : irnd(23, 34), look, stats: st,
    hidden: { ego: irnd(10, 70), loyalty: irnd(30, 80), pro: irnd(30, 90), drink: irnd(0, 70), drugs: irnd(0, 40), party: irnd(0, 70), gamble: irnd(0, 50), temper: irnd(0, 70) },
    moves, finisher: fin ? fin.id : null, salary: level === 'green' ? irnd(15, 35) : irnd(60, 200), pop: level === 'green' ? irnd(0, 10) : irnd(20, 45), catch: pick((g.catchphrases || ['Let\'s go!'])) };
  return newWrestler(r, null);
}

// ================================================================ the auto-booker (also used for AI-run promotions)
/** Earlier weeks in the last five that these two already wrestled each other for you. */
function pairSeen(a, b) { return new Set(((S.pairs || {})[[a, b].sort().join('|')] || []).filter(d => S.day - d < 35).map(d => Math.floor(d / 7))).size; }
function autoBook(list, rid) {
  const pool = list.filter(w => available(w) || (w.employer !== 'player' && w.injury <= 0)).sort((a, b) => drawPower(b, rid) - drawPower(a, rid));
  const used = new Set(); const ms = [];
  const take = pred => { const w = pool.find(x => !used.has(x.id) && pred(x)); if (w) used.add(w.id); return w; };
  const nMatch = clamp(Math.floor(pool.length / 2), 0, 6);
  // the main event: honour a hot feud
  const hot = S.feuds.filter(f => !f.done && list.some(w => w.id === f.a) && list.some(w => w.id === f.b) && available(S.wrestlers[f.a]) && available(S.wrestlers[f.b])).sort((a, b) => b.heat - a.heat)[0];
  for (let i = 0; i < nMatch; i++) {
    let a, b;
    if (i === 0 && hot) { a = S.wrestlers[hot.a]; b = S.wrestlers[hot.b]; used.add(a.id); used.add(b.id); }
    else {
      a = take(x => x.align === 'face') || take(() => true);
      const sx = x => x && (x.gender || (x.look && x.look.body === 'female' ? 'f' : 'm'));
      // a fresh opponent first: a small crew that repeats the same three matches kills its own town
      const fresh = pool.filter(x => a && !used.has(x.id) && x.align !== a.align && sx(x) === sx(a)).sort((x, y) => drawPower(y, rid) - 15 * pairSeen(a.id, y.id) - drawPower(x, rid) + 15 * pairSeen(a.id, x.id))[0];
      b = take(x => x === fresh) || take(x => a && sx(x) === sx(a)) || take(() => true);
    }
    if (!a || !b) break;
    const face = a.align === 'face' ? a : b;
    const heel = face === a ? b : a;
    const f = feudOf(a.id, b.id);
    let winner = face.id === a.id ? 'a' : 'b', finish = 'clean';
    if (f && f.heat > 60 && f.matches > 3) { finish = 'clean'; }
    else if (f) { winner = heel.id === a.id ? 'a' : 'b'; finish = pick(['cheat', 'interference', 'countout', 'dq']); if (finish === 'dq' || finish === 'countout') winner = face.id === a.id ? 'a' : 'b'; }
    else if (drawPower(heel, rid) > drawPower(face, rid) + 10) { winner = heel.id === a.id ? 'a' : 'b'; finish = 'cheat'; }
    const belt = i === 0 ? S.belts.find(x => !x.tag && x.id === 'hw' && (x.holder.includes(a.id) || x.holder.includes(b.id))) : null;
    const blowoff = f && f.heat > 60 && f.matches > 3;
    const bloodTown = (S.regions[rid] && S.regions[rid].taste.blood || 1) > 1.15;
    ms.unshift({ type: 'singles', a: [a.id], b: [b.id], winner, finish, stip: blowoff ? (bloodTown && chance(0.4) ? 'dogcollar' : 'cage') : 'none', length: i === 0 ? 'long' : i < 3 ? 'medium' : 'short',
      angle: f && f.heat < 60 && i === 0 ? 'beatdown' : 'none', belt: belt ? belt.id : null, blood: (blowoff || (i === 0 && f && f.heat > 50 && bloodTown)) && S.promo.bloodPolicy !== 'banned' ? (face.id === a.id ? 'a' : 'b') : 'none' });
  }
  return ms;
}

// ================================================================ end of the game
function gameOver(kind, text) { if (S.over) return; S.over = { kind, text, day: S.day }; addNews(text, 'bad'); }
function checkEnd() {
  if (S.over) return;
  if (S.seat === 'promoter') {
    if (S.promo.scandal >= tune.scandalLicence) gameOver('scandal', 'The State Athletic Commission has revoked your promoter\'s licence. Too many arrests, riots and front-page exposés. The Feds are asking about the books.');
    if (S.legal.commission >= 100) gameOver('licence', 'The Athletic Commission pulled your licence. Blood, riots, unlicensed workers — the hearing took eleven minutes.');
    if (S.legal.feds >= 100) gameOver('indicted', 'FEDERAL INDICTMENT. Racketeering, wire fraud, conspiracy to distribute. The Feds hauled the filing cabinets out in front of the TV cameras.');
    if (S.day >= END_DAY) {
      const d = dominated();
      const ns = nationalShare();
      if (S.national.on && ns.player >= tune.nationalWinShare && ns.player > ns.invader) { S.won = true; S.wonKind = 'emperor'; gameOver('won', `It's 1990. ${S.promo.name} is THE national promotion — ${Math.round(ns.player)}% of America's wrestling fans, cable in every home, the ${S.invader.name} reduced to a footnote. You didn't survive the war. You won it.`); }
      else if (d.length >= tune.winRegions) { S.won = true; S.wonKind = 'king'; gameOver('won', `It's 1990. The territories are dead — except yours. ${S.promo.name} dominates ${d.length} regions. You are a KING.`); }
      else gameOver('time', `It's 1990. The national promotion ate the territories, and ${S.promo.name} dominates only ${d.length} region${d.length === 1 ? '' : 's'} (needed ${tune.winRegions}).`);
    }
  } else if (S.day >= END_DAY) {
    if (S.seat === 'wrestler') {
      const me = S.wrestlers[S.me], C = S.career;
      if (C.titles.length || C.hof >= tune.hofScore) { S.won = true; gameOver('won', `1990. ${me.name}: ${me.record.w} wins, ${C.titles.length} world title${C.titles.length === 1 ? '' : 's'}, a Hall of Fame score of ${C.hof}. They'll be telling road stories about you for forty years.`); }
      else gameOver('time', `1990. ${me.name} never made it to the top. Hall of Fame score ${C.hof} (needed ${tune.hofScore} or a world title). Plenty of guys would kill for that career; you're not one of them.`);
    } else {
      const M = S.mgr;
      if (M.earned >= tune.mgrWinEarn * inflate(S.day) * 0.5) { S.won = true; gameOver('won', `1990. ${M.name} banked ${money(M.earned)} in cuts. Not bad for a guy with a cane and a mouth.`); }
      else gameOver('time', `1990. ${M.name} banked ${money(M.earned)} in cuts. The business moved on without you.`);
    }
  }
}
