// PROTOTYPE - NOT FOR PRODUCTION
// Question: Is booking a card and watching it play out deep enough for a full season?
// The national tier: from a territory to the big leagues. Syndication, a cable superstation,
// closed-circuit and pay-per-view supercards, stadium shows, a merchandise empire, celebrities
// at ringside — and a war for America with the national invader.
'use strict';

function NAT() {
  const n = window.NATIONAL || {};
  return {
    cable: n.cable || { name: 'Cable Superstation', unlock: 1984, costWeek: 2500, reach: 0.55, desc: '' },
    synd: n.syndication || { name: 'Syndication Package', unlock: 1983, costWeek: 1800, reach: 0.4, desc: '' },
    cc: n.closedCircuit || { name: 'Closed-Circuit', unlock: 1983, cost: 40000, price: 12, reach: 0.25, desc: '' },
    ppv: n.ppv || { name: 'Pay-Per-View', unlock: 1985, cost: 120000, price: 14.95, reach: 0.5, desc: '' },
    venues: n.venues || [], merch: n.merch || [], celebs: n.celebrities || [], japan: (n.japan && n.japan.promos) || [],
  };
}
const yr = () => yearOf(S.day);
function canGoNational() {
  const why = [];
  if (yr() < tune.nationalYear) why.push(`not before ${tune.nationalYear}`);
  if (S.promo.rep < tune.nationalRep) why.push(`reputation ${tune.nationalRep}+ (now ${Math.round(S.promo.rep)})`);
  if (S.promo.office < 3) why.push('a Corner Office Tower first');
  if (S.promo.cash < officeCost(4)) why.push(`${money(officeCost(4))} for the national headquarters`);
  return why;
}
function goNational() {
  const why = canGoNational(); if (why.length) return 'Not yet: ' + why.join(', ') + '.';
  spend(officeCost(4), 'misc', 'National headquarters');
  S.promo.office = 4; S.national.on = true; S.national.hq = true;
  regionIds().forEach(r => { S.promo.open[r] = true; S.regions[r].fans.player = Math.max(S.regions[r].fans.player, 1.5); });
  S.invader.strength = clamp(S.invader.strength + 5, 0, 100);
  addNews(`${S.promo.name} GOES NATIONAL. A penthouse office, a phone bank, and a map of America on the wall with pins in every city. The ${S.invader.name} just found out it has a war.`, 'good');
  return null;
}
function signTV(kind) {
  const N = NAT(), d = kind === 'cable' ? N.cable : N.synd;
  if (yr() < d.unlock) return `${d.name} isn't available until ${d.unlock}.`;
  if (kind === 'cable' && !S.national.on) return 'Go national first.';
  if (kind === 'synd' && S.promo.office < 2) return 'You need a Downtown Suite or better to run a syndication package.';
  S.national[kind === 'cable' ? 'cable' : 'synd'] = !S.national[kind === 'cable' ? 'cable' : 'synd'];
  addNews(S.national[kind === 'cable' ? 'cable' : 'synd'] ? `${S.promo.name} signs with ${d.station || d.name}. ${money(d.costWeek * inflate(S.day))} a week.` : `${S.promo.name} dropped ${d.name}.`, 'info');
  return null;
}
function buyMerch(id) {
  const m = NAT().merch.find(x => x.id === id); if (!m) return 'No such line.';
  if (yr() < (m.unlock || 1981)) return `Not until ${m.unlock}.`;
  const c = Math.round(m.cost * inflate(S.day)); if (S.promo.cash < c) return 'Not enough cash.';
  spend(c, 'misc', `Merchandise line: ${m.name}`); S.national.merch[id] = true; addNews(`New merchandise: ${m.name}.`, 'good'); return null;
}
function celebOf(id) { return NAT().celebs.find(c => c.id === id); }
function celebCost(id) { const c = celebOf(id); return c ? c.cost * inflate(S.day) : 0; }
/** National TV audience: the homes that can see you this week. */
function nationalAudience() {
  const N = NAT(); let reach = 0;
  if (S.national.cable) reach += N.cable.reach;
  if (S.national.synd) reach += N.synd.reach * 0.6;
  const homes = tune.tvHomes * (1 + (yr() - 1981) * 0.12);
  return homes * Math.min(1, reach);
}
/** Closed-circuit or PPV revenue for a supercard. Returns { net, note } or null. */
function supercardBroadcast(entry, card, gm, results) {
  const mode = entry.broadcast; if (!mode || mode === 'none') return null;
  const N = NAT(), d = mode === 'ppv' ? N.ppv : N.cc;
  if (yr() < d.unlock) return null;
  const ns = nationalShare().player;
  const draw = clamp(gm.cd.draw / 80, 0.3, 2.2);
  const celeb = entry.celeb && celebOf(entry.celeb);
  const gm2 = celeb && celeb.fx && celeb.fx.gateMult ? celeb.fx.gateMult : 1;
  let buyers;
  if (mode === 'ppv') buyers = tune.ppvHomes * (1 + (yr() - 1985) * 0.35) * tune.ppvBuyRate * draw * (0.25 + ns / 50) * gm2 * (S.national.cable ? 1.4 : 0.8);
  else buyers = tune.ccAudience * d.reach * draw * (0.2 + ns / 60) * gm2;
  buyers = Math.round(buyers);
  const price = (d.price || 12) * inflate(S.day);
  const gross = buyers * price, net = gross * 0.5 - (d.cost || 40000) * inflate(S.day);
  S.stats.ppvBuys = (S.stats.ppvBuys || 0) + buyers;
  if (net >= 0) earn(Math.round(net), 'ppv', `${d.name}: ${buyers.toLocaleString()} buys`); else spend(Math.round(-net), 'ppv', `${d.name}: ${buyers.toLocaleString()} buys (loss)`);
  // a bad main event on national TV costs reputation
  const main = results[results.length - 1];
  if (main && FINISHES[main.res.finish].dirty) { S.promo.rep = clamp(S.promo.rep - 3, 0, 100); legalHeat('press', 3); }
  if (main && main.res.stars >= 4) S.promo.rep = clamp(S.promo.rep + 2, 0, 100);
  return { net: Math.round(net), buyers, note: `${mode === 'ppv' ? 'Pay-per-view' : 'Closed-circuit'}: ${buyers.toLocaleString()} buys at ${money(price)} — net ${money(net)}.` };
}
function nationalWeekly() {
  if (S.seat !== 'promoter') return;
  const N = NAT();
  if (S.national.synd) {
    spend(Math.round(N.synd.costWeek * inflate(S.day) * (S.flags.tvCostMult || 1)), 'tv', `${N.synd.name}`);
    regionIds().forEach(r => { const reg = S.regions[r]; if (S.promo.open[r]) reg.fans.player = clamp(reg.fans.player + 0.25 * N.synd.reach * (1 - reg.fans.player / 110), 0, 100); });
  }
  if (S.national.cable) {
    spend(Math.round(N.cable.costWeek * inflate(S.day) * (S.flags.tvCostMult || 1)), 'tv', `${N.cable.name}`);
    regionIds().forEach(r => { const reg = S.regions[r]; reg.fans.player = clamp(reg.fans.player + 0.55 * N.cable.reach * (0.5 + S.promo.rep / 100) * (1 - reg.fans.player / 110), 0, 100); });
    roster().forEach(w => { w.pop = clamp(w.pop + 0.15 * (1 - w.pop / 110), 0, 100); });
  }
  // merchandise: programs at the door, posters and dolls in every K-Mart
  const lines = N.merch.filter(m => S.national.merch[m.id]);
  if (lines.length) {
    const stars = roster().sort((a, b) => b.pop - a.pop).slice(0, 5);
    const starF = stars.length ? stars.reduce((t, w) => t + w.pop + starPower(w) * 0.5, 0) / stars.length / 70 : 0.3;
    const per = lines.reduce((t, m) => t + (m.perHead || 0.2), 0);
    const income = per * (S.week.att + nationalAudience() / 40) * starF * inflate(S.day) * (S.flags.merchMult || 1);
    if (income > 1) earn(Math.round(income), 'merch', `Merchandise (${lines.length} line${lines.length > 1 ? 's' : ''})`);
  }
  // the war for America
  if (S.national.on && S.invader.active) {
    const ns = nationalShare();
    S.national.share = ns.player;
    if (ns.player > ns.invader) S.invader.strength = clamp(S.invader.strength - (ns.player - ns.invader) / 60, 0, 100);
    if (chance(0.05)) { const tgt = roster().filter(w => w.pop > 55).sort((a, b) => b.pop - a.pop)[0]; if (tgt) raidEvent(tgt, S.invader.name, 'invader', 2.6); }
  }
}
function nationalMonthly() { /* national events arrive through EVENTS with need 'national' */ }
