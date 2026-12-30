// PROTOTYPE - NOT FOR PRODUCTION
// Question: Is booking a card and watching it play out deep enough for a full season?
// The underworld: loan sharks and the vig, envelopes for commissioners and sheriffs, the ring
// doctor's "vitamins", skimming the gate, carny scams, and the four heat meters (press,
// commission, feds, IRS) that decide whether you retire rich or in a federal prison.
'use strict';

const UW_DEFAULT = {
  npcs: [],
  lenders: [
    { id: 'bank', npc: null, name: 'First Farmers & Merchants Bank', rate: 0.012, max: 15000, legit: true, desc: 'A loan officer who thinks wrestling is "the one with the lady in the mud".' },
    { id: 'shark', npc: null, name: 'Fat Sal\'s "Small Business Fund"', rate: 0.06, max: 25000, legit: false, desc: 'No paperwork. No questions. Six points a week, every week.' },
  ],
  bribes: [
    { id: 'commish', role: 'commissioner', name: 'The State Athletic Commissioner', cost: 400, desc: 'An envelope a month and he forgets the blood rules.', fx: { bloodOK: true, taxMult: 0.7 }, fedsRisk: 1.5 },
    { id: 'sheriff', role: 'sheriff', name: 'The County Sheriff', cost: 250, desc: 'His deputies work the door and the riots never make the paper.', fx: { riotGuard: true, scandalDecay: 0.1 }, fedsRisk: 0.8 },
  ],
  drugs: [
    { id: 'pills', name: 'The Candy Man\'s pills', npc: null, cost: 120, desc: 'Uppers to get there, downers to sleep, painkillers for everything between.', fx: { fatigueRecover: 3, injuryHeal: 0.2 }, risk: { addiction: 1.2, overdose: 0.015, feds: 0.3 } },
    { id: 'roids', name: 'The "vitamin program"', npc: null, cost: 200, desc: 'Deca and Dianabol from a vet in Tijuana. Everybody gets bigger.', fx: { looksGain: 0.6, staminaBoost: 0.1 }, risk: { addiction: 0.8, overdose: 0.002, feds: 0.6 } },
  ],
  scams: [
    { id: 'paper', name: 'Paper the house', desc: 'Free tickets to fill the seats. Looks hot on TV; costs merch money and the fire marshal notices.', cashMult: 0, risk: { irs: 0, press: 0.2, feds: 0 } },
    { id: 'phony', name: 'Phony attendance for TV', desc: 'Announce 8,000 when 3,100 paid. Reputation grows; reporters count heads.', cashMult: 0, risk: { irs: 0, press: 0.6, feds: 0 } },
    { id: 'scalp', name: 'Run a scalping ring', desc: 'Your nephew sells the best seats out of a Buick at triple price.', cashMult: 0.35, risk: { irs: 0.2, press: 0.3, feds: 0.1 } },
    { id: 'towels', name: 'Souvenir "blood towels"', desc: 'Red-dyed towels "used in the cage match". Five bucks each.', cashMult: 0.04, risk: { irs: 0, press: 0.2, feds: 0 } },
  ],
};
function UW() { const u = window.UNDERWORLD || {}; return { npcs: u.npcs || [], lenders: (u.lenders && u.lenders.length) ? u.lenders : UW_DEFAULT.lenders, bribes: (u.bribes && u.bribes.length) ? u.bribes : UW_DEFAULT.bribes,
  drugs: (u.drugs && u.drugs.length) ? u.drugs : UW_DEFAULT.drugs, scams: (u.scams && u.scams.length) ? u.scams : UW_DEFAULT.scams }; }

/** Sum (or OR) one fx key over every bribe you are paying. */
function bribeFx(key) {
  let v = 0, any = false;
  UW().bribes.forEach(b => { if (S.bribes && S.bribes[b.id] && b.fx && b.fx[key] != null) { any = true; v = typeof b.fx[key] === 'number' ? (key === 'taxMult' ? (v || 1) * b.fx[key] : v + b.fx[key]) : true; } });
  return any ? v : 0;
}
function drugFx(key) { let v = 0; UW().drugs.forEach(d => { if (S.drugs && S.drugs[d.id] && d.fx && d.fx[key]) v += d.fx[key]; }); return v; }
const DRUG_SCALE = { fatigueRecover: 10, injuryHeal: 1, looksGain: 0.12, addiction: 12, feds: 10 }; // data units → per-day / per-week effects

// ---------------------------------------------------------------- loans
function lenderOf(id) { return UW().lenders.find(l => l.id === id); }
function loanLimit(l) {
  const owed = S.loans.filter(x => x.lender === l.id).reduce((t, x) => t + x.principal, 0);
  let max = l.max * inflate(S.day) - owed;
  if (l.legit) { if (S.seat === 'promoter' && (S.promo.rep < 15 || S.under > 0 || S.legal.feds > 50)) max = 0; max *= S.seat === 'promoter' ? 0.4 + S.promo.rep / 100 : 0.3; }
  return Math.max(0, Math.round(max / 100) * 100);
}
function takeLoan(lenderId, amt, log) {
  const l = lenderOf(lenderId) || UW().lenders[0]; if (!l) return;
  if (amt < 0) { // forgiven or paid down
    let left = Math.round(-amt * inflate(S.day));
    S.loans.filter(x => x.lender === l.id).forEach(x => { const d = Math.min(left, x.principal); x.principal -= d; left -= d; });
    S.loans = S.loans.filter(x => x.principal > 1);
    if (log) log.push(`${l.name} knocked ${money(-amt * inflate(S.day))} off what you owe.`);
    return;
  }
  amt = Math.round(amt * (amt < 50000 ? inflate(S.day) : 1));
  S.loans.push({ lender: l.id, name: l.name, principal: amt, rate: l.rate, legit: !!l.legit, missed: 0, taken: S.day });
  addCash(amt, `Loan from ${l.name}`);
  if (log) log.push(`You took ${money(amt)} from ${l.name} at ${Math.round(l.rate * 1000) / 10}% a week.`);
  if (!l.legit) S.mob = clamp(S.mob + 3, -100, 100);
}
function repayLoan(i, amt) {
  const ln = S.loans[i]; if (!ln) return 'No such loan.';
  amt = Math.min(amt, ln.principal, cashOf());
  if (amt <= 0) return 'No cash to pay with.';
  addCash(-amt, `Paid down ${ln.name}`); ln.principal -= amt;
  if (ln.principal <= 1) { S.loans.splice(i, 1); addNews(`Paid off ${ln.name}. ${ln.legit ? 'The bank sends a calendar.' : 'Sal sends a fruit basket. It is not a threat. Probably.'}`, 'good'); if (!ln.legit) S.mob = clamp(S.mob + 8, -100, 100); }
  return null;
}
function cashOf() { return S.seat === 'promoter' ? S.promo.cash : S.seat === 'wrestler' ? S.career.bank : S.mgr.cash; }
function addCash(n, note) {
  if (S.seat === 'promoter') { if (n >= 0) earn(n, 'other', note); else spend(-n, 'misc', note); }
  else if (S.seat === 'wrestler') S.career.bank += n; else S.mgr.cash += n;
}
function loansWeekly() {
  S.loans.forEach(ln => {
    const due = Math.round(ln.principal * ln.rate);
    if (cashOf() - due >= (S.seat === 'promoter' ? tune.bankruptLine : -200)) { addCash(-due, `${ln.legit ? 'Interest' : 'The vig'}: ${ln.name}`); ln.missed = Math.max(0, ln.missed - 0.25); return; }
    ln.missed++;
    ln.principal += due; // unpaid interest rolls onto the debt
    if (ln.legit) {
      if (ln.missed === 1) addNews(`${ln.name} sent a past-due notice. Then another.`, 'bad');
      if (ln.missed === 3 && S.seat === 'promoter' && S.promo.ownRing) { S.promo.ownRing = false; addNews(`The bank repossessed your ring and truck.`, 'bad'); }
      if (ln.missed >= 5 && S.seat === 'promoter' && S.promo.office > 0) { S.promo.office--; ln.missed = 2; addNews(`The bank foreclosed on the office. You're back to a smaller place.`, 'bad'); }
      return;
    }
    S.mob = clamp(S.mob - 12, -100, 100);
    const victim = S.seat === 'promoter' ? roster().sort((a, b) => b.pop - a.pop)[0] : S.seat === 'wrestler' ? S.wrestlers[S.me] : S.wrestlers[(S.mgr.clients || [])[0]];
    if (ln.missed === 1) queueEvent({ id: '_vig1', title: 'A Visit From the Lender', text: `Two men in leisure suits sit on the hood of your car until you come out. "Sal says you're late. Sal says that's a shame." One of them pats your cheek a little too hard.`,
      choices: [{ label: 'Promise double next week', fx: [{ mob: -5 }, { log: 'They laugh. They leave. For now.' }] }, { label: 'Hand over what\'s in your wallet', fx: [{ cash: -150 }, { mob: 4 }] }] });
    else if (ln.missed === 2 && victim) {
      victim.injury = Math.max(victim.injury, irnd(25, 60));
      addNews(`${victim.name} was jumped in a motel parking lot — both knees. Nobody saw anything. Everyone knows why.`, 'bad');
      legalHeat('press', 4);
    } else if (ln.missed === 3) {
      const loss = Math.round(Math.max(1500 * purse(), Math.abs(cashOf()) * 0.25 + 2000 * purse() * inflate(S.day)));
      addCash(-loss, 'Fire damage (no insurance pays for this)');
      addNews(`Your ${S.seat === 'promoter' ? 'office' : 'apartment'} burned down at 3 a.m. The fire marshal smelled gasoline. You smelled Sal.`, 'bad');
      legalHeat('feds', 6); S.promo.scandal += 4;
    } else if (ln.missed >= 4) {
      S.flags.mobPartner = true; ln.missed = 2;
      addNews(`Sal's people are now your "partners". Fifteen percent of every gate goes in a paper bag, forever.`, 'bad');
      S.mob = clamp(S.mob - 20, -100, 100);
    }
  });
}

// ---------------------------------------------------------------- bribes, drugs, skimming
function toggleBribe(id) { S.bribes[id] = !S.bribes[id]; const b = UW().bribes.find(x => x.id === id); if (b) addNews(S.bribes[id] ? `An envelope now goes to ${b.name} every month.` : `You stopped paying ${b.name}. He'll remember.`, 'info'); if (!S.bribes[id] && b) { legalHeat(b.role === 'commissioner' ? 'commission' : 'press', 6); } }
function toggleDrug(id) { S.drugs[id] = !S.drugs[id]; const d = UW().drugs.find(x => x.id === id); if (d) addNews(S.drugs[id] ? `${d.name}: the doctor is in.` : `${d.name}: cut off. The boys are going to feel that.`, 'info'); }
function toggleScam(id) { S.scams[id] = !S.scams[id]; const sc = UW().scams.find(x => x.id === id); if (sc) addNews(S.scams[id] ? `New hustle: ${sc.name}.` : `Shut down: ${sc.name}.`, 'info'); }
/** Ongoing scams are toggles; the skim is a slider; betting coups and arson are one-off jobs. */
function ongoingScams() { return UW().scams.filter(sc => !/skim_the_gate|betting|arson/.test(sc.id)); }
function scamKind(sc) { return /paper/.test(sc.id) ? 'paper' : /phony/.test(sc.id) ? 'phony' : /towel/.test(sc.id) ? 'towels' : 'cash'; }
function scamOn(kind) { return ongoingScams().some(sc => S.scams[sc.id] && scamKind(sc) === kind) || !!S.scams[kind]; }
/** Extra (off-the-books) cash a show's scams bring in. */
function scamCash(gate, bloodTot) {
  let extra = 0;
  ongoingScams().forEach(sc => {
    if (!S.scams[sc.id]) return;
    const k = scamKind(sc), m = (sc.cashMult || 1) - 1;
    if (k === 'towels') { if (bloodTot) extra += gate * Math.max(0.05, m); }
    else if (k === 'cash' && m > 0) extra += gate * m;
  });
  return extra;
}
function bribesMonthly() {
  UW().bribes.forEach(b => {
    if (!S.bribes[b.id]) return;
    addCash(-Math.round(b.cost * inflate(S.day)), `Envelope: ${b.name}`);
    legalHeat('feds', (b.fedsRisk || 1) * (1 - (bribeFx('raidWarn') ? 0.3 : 0)));
    if (b.fx && b.fx.pressMute) S.legal.press = clamp(S.legal.press - 5, 0, 100);
    if (S.legal.feds > 60 && chance(0.04 * (b.fedsRisk || 1))) {
      S.bribes[b.id] = false;
      addNews(`${b.name} was arrested in an FBI sting. Your name is in his little black book.`, 'bad');
      legalHeat('feds', 15); S.promo.scandal += 10; legalHeat('press', 12);
    }
  });
}
function drugsWeekly() {
  const list = S.seat === 'promoter' ? roster() : S.seat === 'wrestler' ? [] : (S.mgr.clients || []).map(id => S.wrestlers[id]).filter(Boolean);
  UW().drugs.forEach(d => {
    if (!S.drugs[d.id]) return;
    addCash(-Math.round(d.cost * inflate(S.day) * (S.seat === 'promoter' ? 1 + list.length / 10 : 1)), `${d.name}`);
    const late80s = yearOf(S.day) >= 1987 && /roid|vitamin|deca|steroid/i.test(d.id + d.name) ? 2 : 1;
    legalHeat('feds', (d.risk && d.risk.feds || 0.03) * DRUG_SCALE.feds * late80s);
    list.forEach(w => {
      const key = /roid|vitamin|steroid|horse|cattle/i.test(d.id + d.name) ? 'roids' : /coke|cocaine|snow|powder/i.test(d.id + d.name) ? 'coke' : /booze|bar/i.test(d.id + d.name) ? 'drink' : 'pills';
      w.hidden[key] = clamp(w.hidden[key] + (d.risk && d.risk.addiction || 0.1) * DRUG_SCALE.addiction * (1 + w.hidden.party / 150), 0, 100);
      if (d.fx && d.fx.looksGain > 0) { gainXP(w, 'looks', d.fx.looksGain * DRUG_SCALE.looksGain); gainXP(w, 'str', d.fx.looksGain * DRUG_SCALE.looksGain * 0.7); w.health = clamp(w.health - 0.15, 0, 100); }
      if (d.fx && d.fx.staminaBoost < 0 && chance(0.04)) w.stats.stamina = clamp(w.stats.stamina - 1, 5, 100);
    });
  });
}
function overdoseRolls() {
  const list = S.seat === 'promoter' ? roster() : S.seat === 'wrestler' ? [S.wrestlers[S.me]] : (S.mgr.clients || []).map(id => S.wrestlers[id]).filter(Boolean);
  list.forEach(w => {
    if (!w || w.dead) return;
    const v = Math.max(w.hidden.pills, w.hidden.coke, w.hidden.drink * 0.7);
    const programs = UW().drugs.reduce((t, d) => t + (S.drugs[d.id] ? (d.risk && d.risk.overdose || 0.01) : 0), 0);
    const p = Math.pow(v / 100, 3) * (0.004 + programs) * tune.viceRollScale;
    if (!chance(p)) return;
    if (v > 88 && chance(0.25)) {
      queueEvent({ id: '_od_dead', title: 'Found in Room 114', w: w.id, text: `The motel maid found ${w.name} at checkout time. The paramedics didn't run the siren on the way to the hospital. The boys sit in the dressing room tonight and nobody says a word.`,
        choices: [{ label: 'Pay for the funeral and the family', fx: [{ die: 'w' }, { cash: -2500 }, { locker: 8 }] }, { label: 'Keep it quiet — "heart attack"', fx: [{ die: 'w' }, { legal: { press: 10 } }, { locker: -6 }] }] });
    } else {
      queueEvent({ id: '_od', title: 'Overdose', w: w.id, text: `${w.name} turned blue in the back of the van somewhere outside of town. They made it to the ER with about four minutes to spare.`,
        choices: [{ label: 'Send him to rehab (6 weeks)', fx: [{ miss: 'w', days: 42 }, { vice: 'w', key: 'pills', amt: -35 }, { vice: 'w', key: 'coke', amt: -30 }, { cash: -1800 }] },
          { label: 'Ice him down, he works Saturday', fx: [{ injure: 'w', days: 5 }, { morale: 'w', amt: -10 }, { legal: { press: 4 } }] },
          { label: 'Fire him before the papers call', fx: [{ fire: 'w' }, { locker: -5 }] }] });
    }
  });
}
function killWrestler(w, log) {
  w.dead = true; w.retired = true; const was = w.employer; w.employer = null; vacateBelts(w);
  addNews(`★ ${w.name} (${w.age}) has died. ${was === 'player' ? 'The boys will work tonight\'s card in black armbands.' : 'The business mourns, then books the next town.'}`, 'bad');
  if (log) log.push(`${w.name} is dead.`);
  if (was === 'player') { roster().forEach(x => x.morale = clamp(x.morale - 8, 0, 100)); legalHeat('press', 10); S.promo.scandal += 8; }
  if (w.id === S.me) gameOver('dead', `${w.name} died in a motel room at ${w.age}. The business sent flowers.`);
}

// ---------------------------------------------------------------- one-off back-room jobs
const JOBS = [
  { id: 'betting', name: 'Betting coup on a "shoot"', need: () => S.mob >= 10, cost: 2000, desc: 'Tell the bookies a match is a real fight; you know who wins. The Outfit lays the money.',
    run: () => { if (chance(0.62)) { const w = Math.round(2000 * 2.6 * inflate(S.day)); addCash(w, 'Bookmaker winnings'); S.mob = clamp(S.mob + 10, -100, 100); legalHeat('feds', 6); return `It worked. ${money(w)} in a grocery bag.`; } S.mob = clamp(S.mob - 15, -100, 100); legalHeat('feds', 10); return 'Someone talked — the line moved and the Outfit lost money. They blame you.'; } },
  { id: 'stretch', name: 'Have a reporter "stretched"', need: () => S.legal.press > 15, cost: 300, desc: 'Your hooker invites the muckraker to try a hold. He leaves on crutches and writes nothing for a month.',
    run: () => { S.legal.press = clamp(S.legal.press - 22, 0, 100); if (chance(0.25)) { legalHeat('feds', 4); S.promo.scandal += 8; return 'It worked, but he filed assault charges. Your lawyer earned his retainer.'; } return 'The reporter decided wrestling is "too dangerous to cover."'; } },
  { id: 'tires', name: 'Slash the opposition\'s tires', need: () => S.seat === 'promoter' && Object.values(S.rivals).some(r => r.alive && S.promo.open[r.region]), cost: 150, desc: 'Their ring truck never makes it to the building. Their show is cancelled; yours sells out.',
    run: () => { const rv = Object.values(S.rivals).find(r => r.alive && S.promo.open[r.region]); if (!rv) return 'Nobody to hit.'; rv.strength = clamp(rv.strength - 4, 0, 100); S.regions[rv.region].fans.rival = clamp(S.regions[rv.region].fans.rival - 3, 0, 100); legalHeat('press', 3); if (chance(0.2)) { rv.aggression = clamp(rv.aggression + 0.25, 0, 1); return `${rv.name} knows it was you. They'll hit back.`; } return `${rv.name} missed a weekend. The marks came to your shows instead.`; } },
  { id: 'station', name: 'Pay off the rival\'s TV station manager', need: () => S.seat === 'promoter' && Object.values(S.rivals).some(r => r.alive), cost: 3000, desc: 'Their Saturday show "gets preempted" by bowling for a month.',
    run: () => { const rv = Object.values(S.rivals).filter(r => r.alive).sort((a, b) => b.strength - a.strength)[0]; rv.strength = clamp(rv.strength - 9, 0, 100); S.regions[rv.region].fans.rival = clamp(S.regions[rv.region].fans.rival - 6, 0, 100); legalHeat('feds', 3); return `${rv.name} vanished from Saturday TV. Their houses dried up.`; } },
  { id: 'arson', name: 'Insurance fire', need: () => S.seat === 'promoter' && S.promo.office >= 1, cost: 0, desc: 'Burn your own office for the policy. Lose the building, keep the money — if the arson squad is lazy.',
    run: () => { const pay = Math.round(officeCost(S.promo.office) * 0.7); S.promo.office = Math.max(0, S.promo.office - 1); if (chance(0.3)) { legalHeat('feds', 35); S.promo.scandal += 20; return 'The insurance investigator found the gas can in your trunk. No payout, and the feds have a file now.'; } addCash(pay, 'Insurance settlement'); legalHeat('feds', 8); return `${money(pay)} from the insurance company. You "rebuild" in a smaller place.`; } },
  { id: 'shred', name: 'Shred the books', need: () => S.legal.irs > 20 || S.legal.feds > 20, cost: 500, desc: 'A long night with an accountant, a shredder and a bottle of rye.',
    run: () => { S.legal.irs = clamp(S.legal.irs - 18, 0, 100); if (chance(0.15)) { legalHeat('feds', 20); return 'The janitor saw everything and called a number on a card.'; } S.legal.feds = clamp(S.legal.feds - 6, 0, 100); return 'The paper trail is confetti now.'; } },
];
function runJob(id) {
  const j = JOBS.find(x => x.id === id); if (!j || !j.need()) return 'Not possible right now.';
  const cost = Math.round(j.cost * inflate(S.day));
  if (cost && cashOf() < cost) return 'Not enough cash.';
  if (cost) addCash(-cost, j.name);
  S.flags.jobs = S.flags.jobs || {}; S.flags.jobs[id] = S.day;
  const r = j.run(); addNews(`${j.name}: ${r}`, 'event'); return r;
}

// ---------------------------------------------------------------- the clock
function underworldDaily(out) {
  // the doctor's pills keep the boys working
  const fr = drugFx('fatigueRecover') * DRUG_SCALE.fatigueRecover, ih = drugFx('injuryHeal') * DRUG_SCALE.injuryHeal;
  if (fr || ih) (S.seat === 'promoter' ? roster() : []).forEach(w => { w.fatigue = clamp(w.fatigue - fr, 0, 100); if (w.injury > 0 && chance(ih)) w.injury--; });
}
function underworldWeekly() {
  loansWeekly();
  drugsWeekly();
  overdoseRolls();
  // heat cools a little every week
  S.legal.press = clamp(S.legal.press - 1.2 - (bribeFx('pressMute') ? 1.5 : 0), 0, 100);
  S.legal.commission = clamp(S.legal.commission - 1.0, 0, 100);
  S.legal.feds = clamp(S.legal.feds - 0.35, 0, 100);
  S.legal.irs = clamp(S.legal.irs - 0.25, 0, 100);
  S.promo.scandal = clamp(S.promo.scandal - (bribeFx('scandalDecay') || 0) * 7, 0, 999);
  if (scamOn('phony') && S.seat === 'promoter') S.promo.rep = clamp(S.promo.rep + 0.15, 0, 100);
  ongoingScams().forEach(sc => { if (S.scams[sc.id] && sc.risk) for (const h in sc.risk) legalHeat(h, (sc.risk[h] || 0) * 0.1); });
  // the mob takes its cut when it is your partner
  if (S.flags.mobPartner && S.seat === 'promoter' && S.week.gate > 0) { /* taken per week from last week's gate in weekly report */ }
  // press heat becomes front-page exposés
  if (S.legal.press > 55 && chance((S.legal.press - 50) / 200)) {
    addNews(`EXPOSÉ: The ${S.regions[S.promo.home] ? S.regions[S.promo.home].towns[0].name : 'city'} paper runs a three-part series on "the fix, the drugs and the money" in local wrestling.`, 'bad');
    S.promo.scandal += 8; S.promo.rep = clamp(S.promo.rep - 2, 0, 100); legalHeat('commission', 6); S.legal.press -= 15;
  }
}
function underworldMonthly() {
  bribesMonthly();
  // the mob's partnership
  if (S.flags.mobPartner) { const cut = Math.round(Math.max(0, S.history.filter(h => S.day - h.day < 31).reduce((t, h) => t + h.gate, 0)) * 0.15); if (cut) { addCash(-cut, 'The Outfit\'s 15%'); } }
  // IRS audits
  if (S.legal.irs > 40 && chance(S.legal.irs / 260)) {
    const owed = Math.round(Math.max(3000 * inflate(S.day), (S.stats.skimmed || 0) * 0.6 + S.legal.irs * 180 * inflate(S.day)));
    queueEvent({ id: '_audit', title: 'IRS Audit', text: `Two men from the Internal Revenue Service would like every receipt since 1981. They estimate you owe ${money(owed)} in back taxes and penalties.`,
      choices: [{ label: `Pay it (${money(owed)})`, fx: [{ cash: -Math.round(owed / inflate(S.day)) }, { legal: { irs: -40 } }] },
        { label: 'Fight it with a crooked accountant', fx: [{ chance: 0.45, then: [{ cash: -800 }, { legal: { irs: -25 } }], else: [{ cash: -Math.round(owed * 1.4 / inflate(S.day)) }, { legal: { irs: 10, feds: 12 } }] }] },
        { label: 'Stall and keep skimming', fx: [{ legal: { irs: 15, feds: 8 } }] }] });
  }
  // federal raids
  if (S.legal.feds > 70 && chance((S.legal.feds - 60) / 120)) {
    if (bribeFx('raidWarn')) {
      queueEvent({ id: '_raidwarn', title: 'A Phone Call at Midnight', text: 'Your lawyer\'s cousin at the courthouse: "Warrants are being signed. Tomorrow morning. Whatever is in the filing cabinets — tonight."',
        choices: [{ label: 'Clean house tonight', fx: [{ cash: -600 }, { legal: { feds: -25, irs: -10 } }] }, { label: 'Ignore it', fx: [{ legal: { feds: 10 } }] }] });
    } else {
      const seized = Math.round(Math.max(0, cashOf()) * 0.35);
      if (seized) addCash(-seized, 'Seized by federal agents');
      addNews(`FEDERAL RAID on ${S.seat === 'promoter' ? S.promo.name : 'your apartment'}. Agents carried out boxes, the safe and the ring doctor. ${seized ? money(seized) + ' seized.' : ''}`, 'bad');
      S.promo.scandal += 15; legalHeat('press', 15); Object.keys(S.drugs).forEach(k => S.drugs[k] = false);
      if (S.seat === 'promoter') roster().filter(w => w.hidden.pills + w.hidden.coke > 100).forEach(w => { w.miss = Math.max(w.miss, irnd(7, 30)); });
    }
  }
  if (S.legal.irs >= 100) gameOver('indicted', 'Tax evasion. The IRS doesn\'t care how many people you drew; it cares where the money went. You\'re going away for a while.');
}
