// PROTOTYPE - NOT FOR PRODUCTION
// Question: Is booking a card and watching it play out deep enough for a full season?
// The office UI v2: DOM screens over the pixel canvas. Every button is data-act; inputs are
// data-set. Portraits, belts, the map and posters are PIX pixel art upscaled with hard edges.
'use strict';

const UI = { screen: 'office', modal: null, sort: { roster: 'pop' }, prof: null, cardMode: 'weekly', talentFilter: { region: 'all', q: '', who: 'free' }, toast: [], follow: true, blade: false };
const SCREENS_P = [
  ['office', 'Office', '1'], ['roster', 'Roster', '2'], ['booking', 'Booking', '3'], ['loop', 'Town Loop', '4'], ['tv', 'Television', '5'],
  ['territory', 'Territories', '6'], ['talent', 'Talent', '7'], ['titles', 'Titles/Feuds', '8'], ['backroom', 'Back Room', '9'], ['national', 'National', '0'],
  ['ledger', 'Ledger', ''], ['almanac', 'Almanac', ''],
];
const SCREENS_W = [['career', 'Career', '1'], ['gym', 'Gym & Life', '2'], ['locker', 'Locker Room', '3'], ['offers', 'Offers', '4'], ['backroom', 'Back Room', '5'], ['almanac', 'Almanac', '6']];
const SCREENS_M = [['stable', 'Stable', '1'], ['promotion', 'The Office', '2'], ['recruit', 'Recruit', '3'], ['backroom', 'Back Room', '4'], ['almanac', 'Almanac', '5']];
function screensFor() { return !S ? [] : S.seat === 'promoter' ? SCREENS_P : S.seat === 'wrestler' ? SCREENS_W : SCREENS_M; }
const $ui = () => document.getElementById('ui');

function applyPixelCSS() {
  if (!(window.PIX && PIX.css)) return;
  try { const c = PIX.css(); const r = document.documentElement.style;
    if (c.panel) r.setProperty('--frame', `url(${c.panel})`); if (c.button) r.setProperty('--btn', `url(${c.button})`); if (c.buttonHot) r.setProperty('--btnhot', `url(${c.buttonHot})`);
    r.setProperty('--pslice', String(c.panelSlice || 8)); r.setProperty('--bslice', String(c.buttonSlice || 6));
  } catch (e) { console.warn(e); }
}
function bar(v, max, col, w) { const p = clamp(v / (max || 100), 0, 1) * 100; return `<span class="bar" style="width:${w || 70}px"><i style="width:${p}%;background:${col || '#f0c020'}"></i></span>`; }
function statCol(v) { return v >= 80 ? '#40ff80' : v >= 60 ? '#c0f040' : v >= 40 ? '#f0d040' : v >= 25 ? '#f09030' : '#f04040'; }
function sv(v) { return `<b style="color:${statCol(v)}">${Math.round(v)}</b>`; }
function alignTag(w) { return `<span class="tag ${w.align}">${w.align === 'face' ? 'FACE' : 'HEEL'}</span>`; }
function gimName(w) { const g = GIMMICK_BY_ID[w.gimmick]; return g ? g.name : (w.gimmick || ''); }
function status(w) {
  if (w.dead) return '<span class="bad">DEAD</span>';
  if (w.injury > 0) return `<span class="bad">INJ ${w.injury}d</span>`;
  if (w.miss > 0) return `<span class="bad">AWOL ${w.miss}d</span>`;
  if (w.fatigue > 70) return `<span class="warn">Gassed</span>`;
  const sore = w.wear && PARTS.filter(k => w.wear[k] >= 50); if (sore && sore.length) return `<span class="warn">Bad ${sore.map(k => PART_NAME[k]).join(', ')}</span>`;
  return `<span class="good">Ready</span>`;
}
function viceFlag(w) { const v = VICES.filter(k => w.hidden[k] >= 60); return v.length ? `<span class="bad" title="${v.map(k => HIDDEN_NAMES[k]).join(', ')}">${v.map(k => ({ drink: 'B', pills: 'P', coke: 'C', roids: 'R', gamble: 'G', party: 'X' }[k])).join('')}</span>` : ''; }
function wlink(id) { const w = S.wrestlers[id]; return w ? `<a data-act="prof" data-arg="${id}">${esc(w.name)}</a>` : '???'; }
function opt(v, label, cur) { return `<option value="${esc(v)}"${String(v) === String(cur) ? ' selected' : ''}>${esc(label)}</option>`; }
function heatRow(label, v, col) { return `<div class="heat"><span>${label}</span>${bar(v, 100, col, 200)}<b>${Math.round(v)}</b></div>`; }

// ================================================================ frame
function renderUI() {
  const el = $ui(); if (!el) return;
  if (scene !== 'play') { el.innerHTML = scene === 'setup' ? setupHTML() : ''; el.style.display = scene === 'setup' ? 'block' : 'none'; if (scene === 'setup') drawUICanvases(); return; }
  el.style.display = 'block';
  const P = S.promo;
  const top = S.seat === 'promoter' ? `
    <div id="top">
      <div class="promo" style="color:${P.color}">${esc(P.name)}</div>
      <div class="date">${dateStr(S.day)}</div>
      <div class="kv">CASH <b class="${P.cash < 0 ? 'bad' : 'good'}">${money(P.cash)}</b></div>
      <div class="kv">REP ${bar(P.rep, 100, '#40c0ff', 50)} <b>${Math.round(P.rep)}</b></div>
      <div class="kv" title="Public scandal">SCANDAL ${bar(P.scandal, tune.scandalLicence, '#ff4040', 40)}</div>
      <div class="kv" title="Federal heat">FEDS ${bar(S.legal.feds, 100, '#ff8020', 34)}</div>
      <div class="kv">${S.national.on ? `NATL ${Math.round(nationalShare().player)}%` : `FANS ${Math.round(share(P.home).player)}%`}</div>
      <div class="spacer"></div>
      <button class="big" data-act="next">Next day ▸ <small>SPACE</small></button>
      <button class="big hot" data-act="skip">Skip ▸▸ <small>N</small></button>
    </div>` : seatTop();
  const nav = `<div id="nav">${screensFor().map(([id, n, k]) => `<button class="${UI.screen === id ? 'on' : ''}" data-act="go" data-arg="${id}"><small>${k}</small> ${n}${id === 'office' && S.pending.length ? ' <span class="dot">!</span>' : ''}${id === 'offers' && S.career && S.career.offers.length ? ` <span class="dot">${S.career.offers.length}</span>` : ''}</button>`).join('')}
      <div class="navfoot"><button data-act="save">Save</button><button data-act="load">Load</button><button data-act="mute">${muted ? 'Unmute' : 'Mute'}</button><button data-act="quit">Quit</button></div></div>`;
  let body = '';
  try { body = (SCREEN_FN[UI.screen] || (S.seat === 'promoter' ? officeHTML : S.seat === 'wrestler' ? careerHTML : stableHTML))(); } catch (e) { body = `<div class="panel bad">Screen error: ${esc(e.message)}</div>`; console.error(e); }
  el.innerHTML = top + nav + `<div id="main">${body}</div>` + modalHTML() + toastHTML();
  drawUICanvases();
}
function toast(t) { UI.toast.push({ t, until: performance.now() + 3500 }); }
function toastHTML() { const now = performance.now(); UI.toast = UI.toast.filter(x => x.until > now); return UI.toast.length ? `<div id="toast">${UI.toast.map(x => `<div>${esc(x.t)}</div>`).join('')}</div>` : ''; }
function newsHTML(n) { return `<div class="panel news"><h3>THE NEWS WIRE</h3>${S.news.slice(0, n || 40).map(x => `<div class="n ${x.kind}"><span class="nd">${shortDate(x.day)}</span> ${esc(x.text)}</div>`).join('')}</div>`; }

// ================================================================ office
function goals() {
  const g = [];
  const P = S.promo;
  const next = OFFICE[P.office + 1];
  const rt = repTierMax();
  if (!roster().length) g.push(['Now', 'Sign your first wrestlers (Talent tab). Greenhorns work for gas money.']);
  else if (!S.card.matches.length) g.push(['Now', 'Book this week\'s card (Booking tab), or hit Auto-book.']);
  else if (rt < 5) g.push(['Now', `Reach ${venueOf(rt + 1).rep} reputation to run a ${venueOf(rt + 1).name}. (${Math.round(P.rep)} now)`]);
  const fit = roster().filter(available).length;
  if (roster().length && fit < 6) g.push(['Now', `Only ${fit} of your crew can work. Sign cheap help (Talent tab): a thin card draws a thin house.`]);
  if (S.card.matches.length) {
    const nets = S.loop.map(e => ({ e, net: projectNet(e, S.card) })), worst = nets.slice().sort((a, b) => a.net - b.net)[0];
    if (worst && worst.net < 0) g.push(['Now', `${townOf(worst.e.town).name} is projected to lose ${money(-worst.net)} a show. Try a smaller building, a cheaper ticket or another town (Town Loop).`]);
    const up = nets.map(n => ({ n, b: bestDate(S.card, n.e.town) })).filter(x => x.b && x.b.net > Math.max(20, x.n.net * 1.15) && x.b.entry.tier > x.n.e.tier).sort((a, b) => b.b.net - b.n.net - a.b.net + a.n.net)[0];
    if (up) g.push(['Now', `${townOf(up.n.e.town).name} could move up to a ${venueOf(up.b.entry.tier).name} at $${up.b.entry.price}: about ${money(up.b.net)} a show instead of ${money(up.n.net)}.`]);
  }
  if (next && P.office < 3) g.push(['This year', `Move into a ${next.name} (${money(officeCost(P.office + 1))}): ${next.loop} loop towns, ${next.regions} regions.`]);
  if (!P.alliance && P.rep >= S.alliance.repNeeded - 5) g.push(['This year', `Join the ${S.alliance.name} (rep ${S.alliance.repNeeded}+): protection and World Champion dates.`]);
  if (!S.national.on && yearOf(S.day) >= tune.nationalYear - 1) g.push(['The big leagues', `Go national: reputation ${tune.nationalRep}, a Corner Office, ${money(officeCost(4))}. (National tab)`]);
  const d = dominated().length, ns = nationalShare();
  g.push(['By 1990', S.national.on ? `Win the war: ${tune.nationalWinShare}%+ national share and more than the ${S.invader.name}. Now ${Math.round(ns.player)}% vs ${Math.round(ns.invader)}%.` : `Dominate ${tune.winRegions} regions (≥${tune.winShare}% share) — or go national. Now: ${d}.`]);
  return g;
}
function officeHTML() {
  const up = [];
  for (let d = S.day + 1; d <= S.day + 7; d++) showsOn(d).forEach(e => { const gm = gateModel(e, cardFor(e)); up.push({ d, e, gm }); });
  const last = S.lastShows[0];
  const ev = S.pending[0];
  return `
  <div class="grid2">
    <div class="col">
      ${ev ? `<div class="panel alert"><h3>☎ ON YOUR DESK</h3><p>${esc(fillText(ev.title, ev))}</p><button class="big hot" data-act="event">Deal with it</button></div>` : ''}
      <div class="panel"><h3>GOALS</h3>${goals().map(([k, t]) => `<div class="goal"><span class="tag">${k}</span> ${esc(t)}</div>`).join('')}</div>
      <div class="panel"><h3>THIS WEEK</h3>
        <table class="t"><tr><th>Day</th><th>Town</th><th>Building</th><th>Proj. house</th><th>Proj. gate</th></tr>
        ${up.map(u => `<tr><td>${DOW[u.d % 7]}${u.e.super ? ' ★' : ''}</td><td>${esc(u.gm.town.name)}</td><td>${esc(u.gm.venue.name)}</td><td>${u.gm.att}/${u.gm.cap}</td><td>${money(u.gm.att * u.gm.price)}</td></tr>`).join('') || '<tr><td colspan=5>No shows booked this week. Set up the Town Loop.</td></tr>'}
        ${Object.values(S.promo.tv).some(Boolean) ? '<tr><td>Sat</td><td colspan=4>TV taping airs</td></tr>' : ''}
        </table>
        <div class="row">Week so far: gate ${money(S.week.gate)} · payoffs ${money(S.week.payoffs)} · ${S.week.att.toLocaleString()} paid${S.week.under ? ` · <span class="warn">${money(S.week.under)} off the books</span>` : ''}</div>
      </div>
      ${last ? `<div class="panel"><h3>LAST SHOW — ${esc(last.town)} ${shortDate(last.day)}</h3>
        <div class="row">${last.att}/${last.cap} paid · gate ${money(last.gate)} · net <b class="${last.profit >= 0 ? 'good' : 'bad'}">${money(last.profit)}</b> · rated ${last.rating.toFixed(2)}★${last.bloodTot ? ' · <span class="bad">blood</span>' : ''}</div>
        <button data-act="replay" data-arg="0">Watch the tape</button> <button data-act="showres" data-arg="0">Full results</button></div>` : ''}
      <div class="panel"><h3>THE HEAT</h3>${heatRow('Press', S.legal.press, '#f0d040')}${heatRow('Commission', S.legal.commission, '#f09030')}${heatRow('Federal', S.legal.feds, '#ff5020')}${heatRow('IRS', S.legal.irs, '#c050e0')}
        <div class="sub">The Outfit's opinion of you: <b class="${S.mob >= 0 ? 'good' : 'bad'}">${S.mob >= 25 ? 'friendly' : S.mob <= -25 ? 'hostile' : 'neutral'} (${Math.round(S.mob)})</b>${S.loans.length ? ` · You owe ${money(S.loans.reduce((t, l) => t + l.principal, 0))}` : ''}</div></div>
    </div>
    <div class="col">${newsHTML(45)}</div>
  </div>`;
}

// ================================================================ roster
const ROSTER_COLS = [['name', 'Name'], ['align', 'Side'], ['ovr', 'OVR'], ['star', 'STAR'], ['pop', 'Pop'], ['home', 'Home'], ['momentum', 'Mom'], ['morale', 'Mor'], ['fatigue', 'Fat'], ['health', 'Hlth'], ['pay', '$/show'], ['rec', 'W-L-D']];
function rosterVal(w, k) {
  return k === 'ovr' ? ovr(w) : k === 'star' ? starPower(w) : k === 'home' ? (w.regionPop[S.promo.home] || 0) : k === 'pay' ? (w.contract ? w.contract.perShow : 0) : k === 'rec' ? w.record.w - w.record.l : k === 'name' ? w.name : k === 'align' ? w.align : w[k];
}
function avgStars(w) { return w.ratings.length ? w.ratings.reduce((a, b) => a + b, 0) / w.ratings.length : 0; }
function rosterHTML() {
  const list = roster().slice();
  const k = UI.sort.roster;
  list.sort((a, b) => { const x = rosterVal(a, k), y = rosterVal(b, k); return typeof x === 'string' ? x.localeCompare(y) : y - x; });
  const payroll = list.reduce((s, w) => s + (w.contract ? w.contract.perShow : 0), 0);
  return `<div class="panel"><h3>ROSTER — ${list.length}/${rosterCap()} · base payroll ${money(payroll)} per show · envelopes:
    <select data-set="payPolicy">${opt('short', 'Short them (-20%)', S.promo.payPolicy)}${opt('fair', 'Fair payoffs', S.promo.payPolicy)}${opt('generous', 'Generous (+15%)', S.promo.payPolicy)}</select></h3>
  <table class="t sort"><tr><th></th>${ROSTER_COLS.map(([id, n]) => `<th data-act="sort" data-arg="${id}" class="${k === id ? 'on' : ''}">${n}</th>`).join('')}<th>Status</th><th>Vices</th><th>Belts</th></tr>
  ${list.map(w => `<tr><td><canvas data-look="${w.id}" width="48" height="48" style="width:48px;height:48px"></canvas></td><td>${wlink(w.id)}<div class="sub">${[gimName(w), w.age, w.style].filter(Boolean).map(esc).join(' · ')}</div></td><td>${alignTag(w)}</td><td>${sv(ovr(w))}</td><td>${sv(starPower(w))}</td><td>${sv(w.pop)}</td><td>${sv(w.regionPop[S.promo.home] || 0)}</td>
    <td class="${w.momentum >= 0 ? 'good' : 'bad'}">${w.momentum > 0 ? '+' : ''}${Math.round(w.momentum)}</td><td>${sv(w.morale)}</td><td>${bar(w.fatigue, 100, w.fatigue > 70 ? '#f04040' : '#f0a020', 36)}</td><td>${sv(w.health)}</td>
    <td>${money(w.contract ? w.contract.perShow : 0)}<div class="sub">${w.contract ? Math.max(0, Math.round(w.contract.until / 7)) + 'wk' : ''}</div></td><td>${w.record.w}-${w.record.l}-${w.record.d}</td>
    <td>${status(w)}${w.learning ? `<div class="sub">learning ${esc(moveOf(w.learning.id).name)}</div>` : ''}</td><td>${w.scouted ? viceFlag(w) : '<span class="sub">?</span>'}</td><td>${beltsOf(w).map(b => `<span class="belt" style="background:${b.color}">${esc(b.short)}</span>`).join('')}</td></tr>`).join('')
    || '<tr><td colspan=16>Nobody. Go to the Talent tab and sign some local boys.</td></tr>'}
  </table><p class="sub">Vices: B booze · P pills · C cocaine · R steroids · G gambling · X partying (scout a man to see his file).</p></div>`;
}

// ---------------------------------------------------------------- profile (modal)
function profileHTML(id) {
  const w = S.wrestlers[id]; if (!w) return '';
  const mine = w.employer === 'player' || w.id === S.me;
  const learn = mine && S.seat === 'promoter' ? learnable(w).slice(0, 80) : [];
  const fins = w.moves.map(x => moveOf(x.id)).filter(m => m.finisher);
  const emp = w.employer === 'player' ? S.promo.name : w.employer === 'invader' ? S.invader.name : w.employer ? (S.rivals[w.employer] || {}).name : (w.retired ? 'Retired' : 'Free agent');
  const regions = Object.entries(w.regionPop).filter(([, v]) => v > 1).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([r, v]) => `${S.regions[r] ? S.regions[r].name : r} ${Math.round(v)}`).join(' · ');
  const scout = mine || w.scouted || (S.mgr && S.mgr.clients.includes(w.id));
  return `<div class="prof">
    <div class="phead">
      <h2>${esc(w.name)} ${alignTag(w)} ${beltsOf(w).map(b => `<span class="belt" style="background:${b.color}">${esc(b.short)}</span>`).join('')}</h2>
      <div>${[gimName(w), w.age + ' yrs', [w.height, w.weight && w.weight + ' lbs'].filter(Boolean).join(' '), 'billed from ' + (w.billed || (S.regions[w.region] || {}).name || ''), emp].filter(Boolean).map(esc).join(' · ')}</div>
      ${w.catch ? `<div class="sub">"${esc(w.catch)}"</div>` : ''}
    </div>
    <div class="pleft"><canvas data-look="${id}" width="96" height="96" style="width:192px;height:192px"></canvas><canvas class="fullbody" data-body="${id}" width="96" height="112" style="width:192px;height:224px"></canvas></div>
    <div class="pmid">
      ${STAT_GROUPS.map(([g, ks]) => `<h4>${g}</h4><div class="stats">${ks.map(k => `<div class="st"><span>${STAT_NAMES[k]}</span>${bar(w.stats[k], 100, statCol(w.stats[k]), 100)} ${sv(w.stats[k])}<small>${mine ? Math.round((w.xp[k] || 0) / (6 + w.stats[k] / 6) * 100) + '%' : ''}</small></div>`).join('')}</div>`).join('')}
      <div class="row">OVR ${sv(ovr(w))} · Star power ${sv(starPower(w))} · Pop ${sv(w.pop)} · Push ${Math.round(w.push || 0)} · Momentum ${Math.round(w.momentum)} · Heat ${Math.round(w.heat || 0)} · Morale ${sv(w.morale)} · Health ${sv(w.health)} · Times bled ${w.bleeds || 0}</div>
      <div class="row">Record ${w.record.w}-${w.record.l}-${w.record.d} · Avg ${avgStars(w).toFixed(2)}★ · ${status(w)}</div>
      <div class="row" title="Wear carries into his next match: a bad knee gives out on dives, a bad back on lifts. Days off heal it.">Aches: ${PARTS.map(k => { const v = Math.round((w.wear || {})[k] || 0); return `${PART_NAME[k]} ${bar(v, 100, v >= 50 ? '#f04040' : v >= 25 ? '#f0a030' : '#40e080', 44)} ${v}`; }).join(' · ')}</div>
      <div class="row sub">Drawing power where it counts: ${regions || 'nowhere yet'}</div>
      <h4>BACKSTAGE FILE ${scout ? '' : '(scout him to see — $' + Math.round(25 * inflate(S.day)) + ')'}</h4>
      ${scout ? `<div class="stats small">${HIDDEN_KEYS.map(k => `<div class="st"><span>${HIDDEN_NAMES[k]}</span>${bar(w.hidden[k], 100, BAD_TRAITS.includes(k) ? '#f06040' : '#40c0ff', 80)} ${Math.round(w.hidden[k])}</div>`).join('')}</div>` : `<button data-act="scout" data-arg="${id}">Scout him</button>`}
      ${mine && S.seat === 'promoter' ? `<div class="row">
        <button data-act="turn" data-arg="${id}">Turn ${w.align === 'face' ? 'heel' : 'face'} (on TV)</button>
        <select data-set="manager" data-arg="${id}">${opt('', 'No manager', w.manager || '')}${Object.values(S.managers).filter(m => m.employer === 'player').map(m => opt(m.id, m.name, w.manager || '')).join('')}</select>
        <button data-act="raise" data-arg="${id}">Give a raise (+15%)</button>
        <button data-act="release" data-arg="${id}" class="danger">Release</button></div>` : ''}
    </div>
    <div class="pright">
      <h4>MOVESET (mastery) — ${w.moves.length}</h4>
      <div class="moves">${w.moves.map(x => { const m = moveOf(x.id); return `<div class="mv ${x.id === w.finisher ? 'fin' : ''}" title="${esc(m.desc || '')}"><span>${esc(m.name)}</span> <small>${m.cat} T${m.tier} · ${PART_NAME[partOf(m)]}</small> ${bar(x.m, 100, '#80c0ff', 50)}</div>`; }).join('')}</div>
      ${mine ? `<div class="row">Finisher: <select data-set="finisher" data-arg="${id}">${fins.map(m => opt(m.id, m.name, w.finisher)).join('') || opt(w.finisher, moveOf(w.finisher).name, w.finisher)}</select></div>` : ''}
      ${learn.length ? `<h4>TRAIN A MOVE ${w.learning ? `— learning ${esc(moveOf(w.learning.id).name)} ${Math.round(w.learning.prog / w.learning.need * 100)}%` : ''}</h4>
      ${w.learning ? '' : `<select data-set="learnpick" data-arg="${id}">${opt('', '— pick a move —', UI.learnPick || '')}${learn.map(m => opt(m.id, `${m.name} (${m.cat}, T${m.tier}, ${money(m.tier * 35 * inflate(S.day))})${m.era > yearOf(S.day) - 2 ? ' NEW!' : ''}`, UI.learnPick || '')).join('')}</select> <button data-act="learn" data-arg="${id}">Start training</button>
      ${UI.learnPick && MOVE_BY_ID[UI.learnPick] ? `<div class="sub">${esc(MOVE_BY_ID[UI.learnPick].desc || '')} Needs: ${Object.entries(MOVE_BY_ID[UI.learnPick].req || {}).map(([k, v]) => `${STAT_NAMES[k] || k} ${v}`).join(', ') || 'nothing'}. Pop ${MOVE_BY_ID[UI.learnPick].pop}/10, risk ${Math.round((MOVE_BY_ID[UI.learnPick].risk || 0) * 100)}%${MOVE_BY_ID[UI.learnPick].blood ? `, blood ${Math.round(MOVE_BY_ID[UI.learnPick].blood * 100)}%` : ''}.</div>` : ''}`}` : ''}
    </div></div>`;
}

// ================================================================ booking
function curCard() { return UI.cardMode === 'super' && S.supercard ? S.supercard.card : S.card; }
function bookable() { return roster().filter(w => !w.retired); }
function wOpts(cur) {
  return opt('', '— pick —', cur) + bookable().sort((a, b) => b.pop - a.pop).map(w => opt(w.id, `${w.name} [${w.align === 'face' ? 'F' : 'H'} ${Math.round(w.pop)}]${w.injury > 0 ? ' INJ' : w.fatigue > 70 ? ' tired' : ''}`, cur)).join('');
}
function matchWarnings(m) {
  const out = [];
  const ws = m.a.concat(m.b).map(id => S.wrestlers[id]).filter(Boolean);
  ws.forEach(w => { if (w.injury > 0) out.push(`${w.name} is injured`); else if (w.fatigue > 70) out.push(`${w.name} is gassed`); const bad = PARTS.filter(k => ((w.wear || {})[k] || 0) >= 50); if (bad.length) out.push(`${w.name} has a bad ${bad.map(k => PART_NAME[k]).join(' and ')}`); });
  const A = S.wrestlers[m.a[0]], B = S.wrestlers[m.b[0]];
  if (A && B && A.align === B.align) out.push('Face vs face / heel vs heel: the crowd won\'t know who to cheer');
  const sx = x => x.gender || (x.look && x.look.body === 'female' ? 'f' : 'm');
  if (A && B && sx(A) !== sx(B)) out.push('Man vs woman: a 1980s crowd and the commission will NOT like this');
  if (A && B && m.winner !== 'draw') { const L = m.winner === 'a' ? B : A, Wn = m.winner === 'a' ? A : B; if (L.hidden.ego > 65 && L.pop > Wn.pop + 12) out.push(`${L.name} may refuse to do the job`); }
  if (m.finish === 'timelimit' && ws.some(w => w.stats.stamina < 65)) out.push('Someone will blow up in a broadway');
  if (A && B) { const f = feudOf(A.id, B.id); if (f && f.heat > 50 && FINISHES[m.finish].dirty && (STIPS[m.stip] || {}).blowoff) out.push('Dirty finish on a blowoff: the marks will feel cheated'); }
  if (m.blood && m.blood !== 'none' && !bribeFx('bloodOK') && S.legal.commission >= 35) out.push('The commission is watching: blood will draw fines');
  if (m.finish === 'escape' && m.stip !== 'cage') out.push('An escape finish needs a steel cage');
  if (STIPS[m.stip] && STIPS[m.stip].unlock && yearOf(S.day) < STIPS[m.stip].unlock) out.push(`Nobody has seen a ${STIPS[m.stip].name} match yet (${STIPS[m.stip].unlock}+): a novelty`);
  return out;
}
function bookingHTML() {
  const card = curCard();
  const sc = S.supercard;
  const loopRows = S.loop.map(e => ({ e, gm: gateModel(e, card) }));
  const firstGm = UI.cardMode === 'super' && sc ? gateModel(sc, card) : (loopRows[0] && loopRows[0].gm);
  const cost = firstGm ? showCosts(UI.cardMode === 'super' ? sc : S.loop[0], card, firstGm) : null;
  const ids = new Set(card.matches.flatMap(m => m.a.concat(m.b)));
  const cd = firstGm ? cardDraw(card, firstGm.rid) : null;
  const N = NAT();
  return `<div class="grid2 wideL">
  <div class="col">
    <div class="panel"><h3>${UI.cardMode === 'super' && sc ? `★ SUPERCARD — ${esc(townOf(sc.town).name)}, ${shortDate(sc.day)}` : 'THIS WEEK\'S CARD — runs at every town on the loop'}
      ${sc ? `<button data-act="cardmode" data-arg="${UI.cardMode === 'super' ? 'weekly' : 'super'}">Edit ${UI.cardMode === 'super' ? 'weekly card' : 'supercard'}</button>` : ''}
      <button data-act="autobook">Auto-book</button> <button data-act="addmatch">+ Match</button> <button data-act="addtag">+ Tag match</button></h3>
    ${card.matches.map((m, i) => matchRow(m, i, card.matches.length)).join('') || '<p>No matches. Add one, or Auto-book.</p>'}
    </div>
  </div>
  <div class="col">
    <div class="panel"><h3>THE OFFICE'S NUMBERS</h3>
      ${cd ? `<div class="row">Card draw <b>${cd.draw.toFixed(1)}</b> (main event ${cd.main.toFixed(0)}, depth ${cd.depth.toFixed(0)}${cd.feud ? `, feud heat ${Math.round(cd.feud.heat)}` : ''})</div>
        <div class="row sub">${esc(firstGm.town.name)}: ${Math.round(firstGm.known * 100)}% have heard of you (reputation) · word of mouth <b class="${firstGm.buzz >= 1 ? 'good' : 'bad'}">${firstGm.buzz >= 1 ? '+' : ''}${Math.round(firstGm.buzz * 100 - 100)}%</b> · they expect ${expectedStars(firstGm.tier).toFixed(1)}★ and ${expectedMatches(firstGm.tier)} matches${firstGm.short ? ` <span class="bad">(${firstGm.short} short)</span>` : ''}</div>` : ''}
      <table class="t"><tr><th>Show</th><th>Bldg</th><th>House</th><th>Gate</th><th>Net*</th></tr>
      ${(UI.cardMode === 'super' && sc ? [{ e: sc, gm: gateModel(sc, card) }] : loopRows).map(r => { const c = showCosts(r.e, card, r.gm); const net = projectNet(r.e, card, r.gm); return `<tr><td>${DOW[r.e.dow != null ? r.e.dow : r.e.day % 7]} ${esc(r.gm.town.name)}</td><td>${esc(r.gm.venue.name)}</td><td>${r.gm.att}/${r.gm.cap}</td><td>${money(r.gm.att * r.gm.price)}</td><td class="${net >= 0 ? 'good' : 'bad'}">${money(net)}</td></tr>`; }).join('')}
      </table>
      ${cost ? `<div class="sub">*Per show: payoffs ${money(cost.payoffs)}, building ${money(cost.rent)}, ring/crew/refs ${money(cost.ring + cost.refs + cost.setup)}, travel ${money(cost.travel)}, ads ${money(cost.promo)}${cost.stipCost ? `, gimmick matches ${money(cost.stipCost)}` : ''}.</div>` : ''}
      <div class="row">Ads per show: <input type="range" min="0" max="${Math.max(500, Math.round((firstGm ? firstGm.cap : 500) * 0.4 * inflate(S.day)))}" step="10" value="${UI.cardMode === 'super' && sc ? sc.promo : S.promo.promoBudget}" data-set="${UI.cardMode === 'super' ? 'superPromo' : 'promoBudget'}"> ${money(UI.cardMode === 'super' && sc ? sc.promo : S.promo.promoBudget)}${firstGm ? ` <span class="sub">(a ${esc(firstGm.venue.name)} needs about ${money(firstGm.adNeed)}; more does little)</span>` : ''}</div>
      ${UI.cardMode === 'super' && sc ? `
        ${S.promo.alliance ? `<label><input type="checkbox" data-set="attraction" ${card.attraction ? 'checked' : ''}> Bring in ${esc(S.alliance.champ)} (${money(S.alliance.guarantee * inflate(S.day))})</label>` : ''}
        <div class="row">Broadcast: <select data-set="broadcast">${opt('none', 'Live gate only', sc.broadcast)}${yearOf(S.day) >= N.cc.unlock ? opt('cc', `Closed-circuit (${money(N.cc.cost * inflate(S.day))} setup)`, sc.broadcast) : ''}${yearOf(S.day) >= N.ppv.unlock && S.national.cable ? opt('ppv', `Pay-per-view (${money(N.ppv.cost * inflate(S.day))})`, sc.broadcast) : ''}</select></div>
        ${S.national.on ? `<div class="row">Celebrity: <select data-set="celeb">${opt('', 'None', sc.celeb)}${N.celebs.map(c => opt(c.id, `${c.name} (${c.type}, ${money(c.cost * inflate(S.day))})`, sc.celeb)).join('')}</select></div>` : ''}` : ''}
    </div>
    <div class="panel"><h3>WHO'S FREE THIS WEEK</h3><div class="chips">${bookable().filter(w => !ids.has(w.id)).sort((a, b) => b.pop - a.pop).map(w => `<span class="chip ${w.align}">${esc(w.name)} <small>${Math.round(w.pop)}${w.injury > 0 ? ' INJ' : ''}</small></span>`).join('') || 'Everyone is booked.'}</div></div>
    <div class="panel"><h3>HOT PROGRAMS</h3>${S.feuds.filter(f => !f.done).sort((a, b) => b.heat - a.heat).slice(0, 6).map(f => `<div class="row">${wlink(f.a)} vs ${wlink(f.b)} ${bar(f.heat, 100, '#ff5030', 80)} ${Math.round(f.heat)} <small>${f.matches} matches</small></div>`).join('') || '<p class="sub">None yet. Angles (beatdowns, run-ins, challenges, blood) or TV build them.</p>'}
      <div class="row">House rule on blood: <button data-act="bloodpolicy">${S.promo.bloodPolicy === 'banned' ? 'Blood BANNED (click to allow)' : 'Blood allowed (click to ban)'}</button></div></div>
  </div></div>`;
}
function matchFaces(ids) { return `<span class="faces">${ids.filter(Boolean).map(id => `<canvas data-look="${id}" width="48" height="48" style="width:48px;height:48px"></canvas>`).join('')}</span>`; }
function matchRow(m, i, n) {
  const sideSel = (sd) => m[sd].map((id, k) => `<select data-set="mw" data-arg="${i}:${sd}:${k}">${wOpts(id)}</select>`).join(' & ');
  const belts = S.belts.filter(b => !!b.tag === (m.type === 'tag'));
  const warn = matchWarnings(m);
  const others = bookable();
  return `<div class="match ${i === n - 1 ? 'main' : ''}">
    <div class="mhead">${i === n - 1 ? 'MAIN EVENT' : i === 0 ? 'OPENER' : 'MATCH ' + (i + 1)} · ${m.type === 'tag' ? 'TAG' : 'SINGLES'}
      <span class="mbtn"><button data-act="mup" data-arg="${i}">▲</button><button data-act="mdown" data-arg="${i}">▼</button><button data-act="mdel" data-arg="${i}" class="danger">✕</button></span></div>
    <div class="mvs">${matchFaces(m.a)}<div>${sideSel('a')}</div><b>VS</b><div>${sideSel('b')}</div>${matchFaces(m.b)}</div>
    <div class="mgrid">
      <label>Winner <select data-set="mf" data-arg="${i}:winner">${opt('a', 'Side A', m.winner)}${opt('b', 'Side B', m.winner)}${opt('draw', 'Draw / no contest', m.winner)}</select></label><label>Finish <select data-set="mf" data-arg="${i}:finish">${Object.entries(FINISHES).map(([k, f]) => opt(k, f.name, m.finish)).join('')}</select></label><label>Length <select data-set="mf" data-arg="${i}:length">${Object.entries(LENGTHS).map(([k, f]) => opt(k, f.name, m.length)).join('')}</select></label>
      <label>Stip <select data-set="mf" data-arg="${i}:stip">${Object.entries(STIPS).map(([k, f]) => opt(k, f.name + (f.cost ? ` ($${f.cost})` : ''), m.stip)).join('')}</select></label><label>Juice <select data-set="mf" data-arg="${i}:blood">${Object.entries(BLOOD_PLANS).map(([k, f]) => opt(k, f, m.blood || 'none')).join('')}</select></label><label>Title <select data-set="mf" data-arg="${i}:belt">${opt('', 'Non-title', m.belt || '')}${belts.map(b => opt(b.id, b.name + (b.holder.length ? '' : ' (vacant)'), m.belt || '')).join('')}</select></label>
      <label>Angle <select data-set="mf" data-arg="${i}:angle">${Object.entries(ANGLES).map(([k, f]) => opt(k, f.name, m.angle)).join('')}</select></label>${['save', 'runin'].includes(m.angle) ? `<label>By <select data-set="mf" data-arg="${i}:angleBy">${opt('', '—', m.angleBy || '')}${others.map(w => opt(w.id, w.name, m.angleBy || '')).join('')}</select></label>` : ''}
    </div>
    <div class="sub">${esc(FINISHES[m.finish].desc)} ${STIPS[m.stip] && STIPS[m.stip].desc ? '· ' + esc(STIPS[m.stip].desc) : ''} ${m.angle !== 'none' ? '· ' + esc(ANGLES[m.angle].desc) : ''}</div>
    ${warn.length ? `<div class="warn">⚠ ${warn.map(esc).join(' · ')}</div>` : ''}
  </div>`;
}

// ================================================================ the loop
function useCircuit(rid) {
  const C = (window.CIRCUITS || {})[rid]; if (!C) return 'No classic circuit known for that region.';
  const cap = OFFICE[S.promo.office].loop;
  if (!S.promo.open[rid]) return 'Open that territory first.';
  S.loop = (C.loop || []).slice(0, cap).map(e => { const t = townByName(rid, e.town) || S.regions[rid].towns[0]; const tier = Math.min(repTierMax(), t.maxTier, 5); return { dow: e.dow, town: t.id, tier, price: venueOf(tier).ticket[1] }; });
  return `You're running the classic ${S.regions[rid].name} circuit: ${S.loop.map(e => `${DOW[e.dow]} ${townOf(e.town).name}`).join(', ')}.`;
}
function loopHTML() {
  const P = S.promo, cap = OFFICE[P.office].loop;
  const towns = Object.keys(P.open).filter(r => P.open[r]).flatMap(r => S.regions[r].towns.map(t => ({ t, r })));
  const sc = S.supercard;
  const rt = repTierMax();
  return `<div class="grid2">
  <div class="col"><div class="panel"><h3>THE WEEKLY LOOP — ${S.loop.length}/${cap} towns (${OFFICE[P.office].name})</h3>
    <p class="sub">In the territory days the same card ran a different town every night. Each town tires of you if you come back too often. Your reputation allows up to a <b>${esc(venueOf(Math.min(5, rt)).name)}</b>.</p>
    <table class="t"><tr><th>Day</th><th>Town</th><th>Building</th><th>Ticket</th><th></th></tr>
    ${S.loop.map((e, i) => { const town = townOf(e.town); const maxT = Math.min(town.maxTier, rt, 5); return `<tr>
      <td><select data-set="lf" data-arg="${i}:dow">${DOW_LONG.map((d, k) => opt(k, d, e.dow)).join('')}</select></td>
      <td><select data-set="lf" data-arg="${i}:town">${towns.map(x => opt(x.t.id, `${x.t.name} (${S.regions[x.r].name}, ${Math.round(x.t.pop / 1000)}k)`, e.town)).join('')}</select></td>
      <td><select data-set="lf" data-arg="${i}:tier">${[0, 1, 2, 3, 4, 5].filter(k => k <= maxT).map(k => opt(k, `${venueOf(k).name} (${venueOf(k).cap})`, Math.min(e.tier, maxT))).join('')}</select></td>
      <td>$<input type="number" min="1" max="60" step="0.5" value="${e.price}" data-set="lf" data-arg="${i}:price" style="width:60px"></td>
      <td><button data-act="ldel" data-arg="${i}" class="danger">✕</button></td></tr>`; }).join('')}
    </table>
    ${S.loop.length < cap ? '<button data-act="ladd">+ Add a town</button>' : '<p class="sub">Upgrade the office (Ledger tab) to run more towns.</p>'}
    ${Object.keys(P.open).filter(r => P.open[r] && (window.CIRCUITS || {})[r]).map(r => `<button data-act="circuit" data-arg="${r}">Run the classic ${esc(S.regions[r].name)} circuit</button>`).join(' ')}
    <h4>Buildings</h4>${[0, 1, 2, 3, 4, 5, 6].map(k => { const v = venueOf(k); return `<div class="sub"><b>${esc(v.name)}</b> — holds ${v.cap.toLocaleString()}, rent ${money(v.rent * inflate(S.day))}, tickets $${v.ticket[0]}-${v.ticket[1]}, rep ${v.rep}${k === 6 ? ' (national supercards only)' : ''}. ${esc(v.note)}</div>`; }).join('')}
  </div></div>
  <div class="col"><div class="panel"><h3>★ SUPERCARD</h3>
    ${sc ? `<p>${esc(townOf(sc.town).name)} ${esc(venueOf(Math.min(sc.tier, rt)).name)} on ${dateStr(sc.day)} — tickets $${sc.price}, ads ${money(sc.promo)}${sc.broadcast && sc.broadcast !== 'none' ? `, on ${sc.broadcast === 'ppv' ? 'pay-per-view' : 'closed-circuit'}` : ''}.</p>
      <button data-act="cardmode" data-arg="super">Book the supercard</button> <button data-act="scdel" class="danger">Cancel it</button>`
      : `<p class="sub">A once-a-month blowout in your biggest building: the hottest feuds blown off in cages, belts on the line, triple the advertising.${S.national.on ? ' National promotions run them in STADIUMS, on closed-circuit and pay-per-view.' : ''}</p>
      Town <select data-set="scpick" data-arg="town">${towns.map(x => opt(x.t.id, x.t.name, UI.scTown || '')).join('')}</select>
      in <select data-set="scpick" data-arg="days">${[14, 21, 28, 35, 42].map(d => opt(d, d + ' days', UI.scDays || 21)).join('')}</select>
      <button data-act="scnew">Announce it</button>`}
  </div>
  ${Object.keys(P.open).filter(r => P.open[r] && (window.CIRCUITS || {})[r]).map(r => { const C = CIRCUITS[r]; return `<div class="panel"><h3>${esc(S.regions[r].name.toUpperCase())} — THE WAY IT'S DONE</h3><div class="sub"><b>${esc((C.tv || {}).name || '')}</b> on ${esc((C.tv || {}).station || '')}, ${esc((C.tv || {}).town || '')}. ${esc((C.tv || {}).format || '')}</div><div class="sub">${esc(C.notes || '')}</div>${(C.quirks || []).slice(0, 4).map(q => `<div class="sub">· ${esc(q)}</div>`).join('')}</div>`; }).join('')}
  </div></div>`;
}

// ================================================================ TV
function tvHTML() {
  const P = S.promo; const tv = S.card.tv;
  const open = Object.keys(P.open).filter(r => P.open[r]);
  return `<div class="grid2"><div class="col"><div class="panel"><h3>LOCAL TELEVISION</h3>
    <p class="sub">Saturday-morning studio wrestling is the commercial for your house shows. TV grows fans in its region every week and makes featured wrestlers famous. Needs a Storefront Office or better.</p>
    <table class="t"><tr><th>Region</th><th>TV market</th><th>Weekly cost</th><th>Status</th><th></th></tr>
    ${open.map(r => `<tr><td>${esc(S.regions[r].name)}</td><td>${S.regions[r].tvMarket}/10</td><td>${money(tvCost(r))}</td><td>${P.tv[r] ? '<span class="good">ON THE AIR</span>' : '—'}${S.invader.regions && S.invader.regions.includes(r) ? ' <span class="bad">invader has TV here</span>' : ''}</td>
      <td>${P.tv[r] ? `<button data-act="tvoff" data-arg="${r}" class="danger">Drop</button>` : `<button data-act="tvon" data-arg="${r}" ${P.office < 1 ? 'disabled' : ''}>Buy the slot</button>`}</td></tr>`).join('')}</table>
  </div></div>
  <div class="col"><div class="panel"><h3>THIS SATURDAY'S TAPING</h3>
    Feature <select data-set="tvf" data-arg="0">${wOpts(tv.feature[0] || '')}</select> and <select data-set="tvf" data-arg="1">${wOpts(tv.feature[1] || '')}</select>
    <div class="row">Segment <select data-set="tvangle">${opt('promo', 'Dueling promos (safe)', tv.angle)}${opt('interview', 'Sit-down interview', tv.angle)}${opt('contract', 'Contract signing (table spot)', tv.angle)}${opt('attack', 'Sneak attack (big heat, injury risk)', tv.angle)}</select></div>
    <p class="sub">Two featured wrestlers on opposite sides start or heat up a program. Mic skills and character work do the work here.</p>
  </div></div></div>`;
}

// ================================================================ territories
function territoryHTML() {
  const P = S.promo;
  const nOpen = Object.values(P.open).filter(Boolean).length;
  const sel = UI.mapSel || P.home;
  const C = (window.CIRCUITS || {})[sel];
  return `<div class="grid2 wideR"><div class="col"><div class="panel"><canvas id="mapc" width="280" height="170" style="width:560px;height:340px"></canvas>
    <div class="sub">Invader strength ${Math.round(S.invader.strength)} ${S.invader.active ? '(AT WAR)' : `(arrives ${yearOf(S.invader.start)})`} · National share: you ${Math.round(nationalShare().player)}%, ${esc(S.invader.short || 'them')} ${Math.round(nationalShare().invader)}%</div></div>
    <div class="panel"><h3>${esc((S.regions[sel] || {}).name || '').toUpperCase()}</h3><p class="sub">${esc((S.regions[sel] || {}).culture || '')}</p>${C ? `<div class="sub">TV: <b>${esc(C.tv.name)}</b> (${esc(C.tv.station)}). Flagship: ${esc(C.flagship)}. Loop: ${C.loop.map(e => `${DOW[e.dow]} ${esc(e.town)}`).join(', ')}.</div>` : ''}</div></div>
  <div class="col"><div class="panel"><h3>THE TERRITORIES — you run ${nOpen}/${OFFICE[P.office].regions}</h3>
  <table class="t"><tr><th>Region</th><th>Market share</th><th>Rival</th><th>Taste</th><th></th></tr>
  ${regionIds().map(r => { const R = S.regions[r], sh = share(r), rv = R.rivalId && S.rivals[R.rivalId]; const cost = expandCost(r);
    return `<tr class="${r === P.home ? 'home' : ''}"><td><b>${esc(R.name)}</b><div class="sub">${esc(R.states)}</div></td>
    <td><span class="share"><i style="width:${sh.player}%;background:${P.color}"></i><i style="width:${sh.rival}%;background:${rv ? rv.color : '#888'}"></i><i style="width:${sh.invader}%;background:${S.invader.color}"></i></span>
      <div class="sub">you ${Math.round(sh.player)}% · them ${Math.round(sh.rival)}% · ${esc(S.invader.short || 'inv')} ${Math.round(sh.invader)}%</div></td>
    <td>${rv ? `${esc(rv.name)}<div class="sub">${rv.alive ? `${esc(rv.owner)} · str ${Math.round(rv.strength)}` : 'CLOSED'}</div>` : '—'}</td>
    <td class="sub">${Object.entries(R.taste).filter(([, v]) => v >= 1.2).map(([k]) => k).join(', ') || 'balanced'}</td>
    <td>${P.open[r] ? '<span class="good">OPEN</span>' : `<button data-act="expand" data-arg="${r}" ${nOpen >= OFFICE[P.office].regions ? 'disabled' : ''}>Open (${money(cost)})</button>`}</td></tr>`; }).join('')}
  </table></div></div></div>`;
}
function expandCost(r) { return Math.round((1500 + regionMiles(S.promo.home, r) * 3 + S.regions[r].market * 400) * inflate(S.day)); }

// ================================================================ talent
function talentHTML() {
  const f = UI.talentFilter;
  let list = f.who === 'free' ? freeAgents() : Object.values(S.wrestlers).filter(w => w.employer && w.employer !== 'player' && !w.retired && !w.dead && w.id !== S.me);
  if (f.region !== 'all') list = list.filter(w => w.region === f.region);
  if (f.q) list = list.filter(w => w.name.toLowerCase().includes(f.q.toLowerCase()) || gimName(w).toLowerCase().includes(f.q.toLowerCase()));
  list.sort((a, b) => b.pop - a.pop || ovr(b) - ovr(a));
  return `<div class="panel"><h3>TALENT — ${f.who === 'free' ? 'free agents' : 'working for other promotions'}
    <select data-set="tf" data-arg="who">${opt('free', 'Free agents', f.who)}${opt('others', 'Other promotions (raid)', f.who)}</select>
    <select data-set="tf" data-arg="region">${opt('all', 'All regions', f.region)}${regionIds().map(r => opt(r, S.regions[r].name, f.region)).join('')}</select>
    <input placeholder="search name/gimmick" value="${esc(f.q)}" data-set="tf" data-arg="q"></h3>
  <table class="t"><tr><th></th><th>Name</th><th>Side</th><th>OVR</th><th>STAR</th><th>Pop</th><th>Str/Agi/Tec/Brw/Air</th><th>Mic/Psy</th><th>Age</th><th>Pot</th><th>Asks</th><th>Where</th><th></th></tr>
  ${list.slice(0, 70).map(w => { const ask = askingPrice(w) * (f.who === 'free' ? 1 : 1.4); return `<tr><td><canvas data-look="${w.id}" width="32" height="32" style="width:32px;height:32px"></canvas></td><td>${wlink(w.id)}<div class="sub">${esc(gimName(w))}</div></td><td>${alignTag(w)}</td><td>${sv(ovr(w))}</td><td>${sv(starPower(w))}</td><td>${sv(w.pop)}</td>
    <td>${sv(w.stats.str)}/${sv(w.stats.agi)}/${sv(w.stats.tech)}/${sv(w.stats.brawl)}/${sv(w.stats.air)}</td><td>${sv(w.stats.charisma)}/${sv(w.stats.psychology)}</td><td>${w.age}</td><td>${w.scouted ? sv(w.hidden.potential) : '?'}</td><td>${money(ask)}</td>
    <td class="sub">${S.regions[w.region] ? esc(S.regions[w.region].name) : ''}${w.employer ? '<br>' + esc(w.employer === 'invader' ? S.invader.name : (S.rivals[w.employer] || {}).name || '') : ''}</td>
    <td><button data-act="offer" data-arg="${w.id}">${f.who === 'free' ? 'Offer' : 'Raid'}</button></td></tr>`; }).join('') || '<tr><td colspan=13>Nobody fits.</td></tr>'}
  </table></div>`;
}
function offerHTML(id) {
  const w = S.wrestlers[id]; const raid = w.employer && w.employer !== 'player';
  const ask = Math.round(askingPrice(w) * (raid ? 1.4 : 1));
  const cur = UI.offerAmt || ask;
  return `<h2>${raid ? 'Raid' : 'Sign'} ${esc(w.name)}</h2><div class="sub">${esc(gimName(w))} · OVR ${ovr(w)} · Pop ${Math.round(w.pop)}. His people say he wants about ${money(ask)} a show.</div>
    <div class="row">Offer per show: <input type="range" min="${Math.round(ask * 0.5)}" max="${Math.round(ask * 2)}" step="5" value="${cur}" data-set="offerAmt"> <b>${money(cur)}</b></div>
    ${raid ? '<p class="warn">Raiding another office makes enemies. The rival will hit back harder.</p>' : ''}
    <button class="big" data-act="dooffer" data-arg="${id}">Make the offer</button> <button data-act="close">Never mind</button>`;
}

// ================================================================ titles, feuds, managers, referees
function titlesHTML() {
  return `<div class="grid2"><div class="col"><div class="panel"><h3>CHAMPIONSHIPS</h3>
    ${S.belts.map((b, i) => `<div class="beltrow"><canvas class="beltc" data-belt="${b.id}" data-style="${i}" width="50" height="18" style="width:150px;height:54px"></canvas>
      <div><b>${esc(b.name)}</b> — ${b.holder.length ? b.holder.map(wlink).join(' & ') : '<span class="warn">VACANT</span> (book it as a title match; the winner takes it)'}
      <div class="sub">Prestige ${bar(b.prestige, 100, b.color, 80)} ${Math.round(b.prestige)} · ${b.history.length} reigns${b.needsTV ? ' · defended best with TV' : ''}</div>
      <div class="sub">${b.history.slice(0, 5).map(h => `${shortDate(h.day)} ${h.holder.map(wName).join(' & ')} (${esc(h.town)})`).join(' · ')}</div></div></div>`).join('')}
    <div class="sub">The ${esc(S.alliance.champTitle)}: ${S.alliance.champId ? wlink(S.alliance.champId) : 'vacant'} · ${esc(S.invader.belts[0].name)}: ${S.invader.belts[0].holder.length ? wlink(S.invader.belts[0].holder[0]) : 'vacant'}</div>
  </div>
  <div class="panel"><h3>MANAGERS</h3>${Object.values(S.managers).map(m => `<div class="row"><canvas data-mlook="${m.id}" width="32" height="32" style="width:32px;height:32px;vertical-align:middle"></canvas> <b>${esc(m.name)}</b> ${m.align === 'heel' ? '<span class="tag heel">HEEL</span>' : '<span class="tag face">FACE</span>'} Mic ${m.mic || m.charisma} · Cheat ${m.cheat} · ${money(m.pay * inflate(S.day))}/show
    ${m.employer === 'player' ? `<button data-act="mgrfire" data-arg="${m.id}" class="danger">Let go</button>` : m.employer ? '<span class="sub">elsewhere</span>' : `<button data-act="mgrhire" data-arg="${m.id}">Hire</button>`}<div class="sub">${esc(m.desc || '')}</div></div>`).join('')}</div></div>
  <div class="col"><div class="panel"><h3>PROGRAMS (FEUDS)</h3>
    <div class="row">Start a program: <select data-set="feudpick" data-arg="0">${wOpts(UI.feudA || '')}</select> vs <select data-set="feudpick" data-arg="1">${wOpts(UI.feudB || '')}</select> <button data-act="newfeud">Start (TV angle)</button></div>
    <table class="t"><tr><th>Program</th><th>Heat</th><th>Matches</th><th>Since</th></tr>
    ${S.feuds.slice().reverse().slice(0, 30).map(f => `<tr class="${f.done ? 'done' : ''}"><td>${wlink(f.a)} vs ${wlink(f.b)}</td><td>${bar(f.heat, 100, '#ff5030', 90)} ${Math.round(f.heat)}</td><td>${f.matches}</td><td>${shortDate(f.start)}${f.done ? ' — over' : ''}</td></tr>`).join('') || '<tr><td colspan=4>No programs yet.</td></tr>'}
    </table><p class="sub">Heat builds with angles, TV, blood and dirty finishes; decays every day. Blow it off with a clean finish in a cage, dog-collar, loser-leaves-town or mask-vs-hair match when it is red hot.</p></div>
  <div class="panel"><h3>REFEREES</h3>${S.refs.slice(0, 14).map(r => `<div class="row"><b>${esc(r.name)}</b> · crooked ${r.crooked} · fast count ${r.fastCount} ${r.employer === 'player' ? '<span class="good">YOUR SENIOR REF</span>' : `<button data-act="refhire" data-arg="${r.id}">Hire as senior ref</button>`}</div>`).join('') || '<p class="sub">No referees on file.</p>'}
    <p class="sub">A crooked ref makes screwjobs land harder (and riots more likely).</p></div></div></div>`;
}

// ================================================================ the back room
function backroomHTML() {
  const U = UW();
  const promoter = S.seat === 'promoter';
  const loans = S.loans;
  return `<div class="grid2"><div class="col">
    <div class="panel"><h3>THE HEAT</h3>${heatRow('Press', S.legal.press, '#f0d040')}${heatRow('Commission', S.legal.commission, '#f09030')}${heatRow('Federal', S.legal.feds, '#ff5020')}${heatRow('IRS', S.legal.irs, '#c050e0')}
      <div class="sub">Press 55+: exposés. Commission 100: licence pulled. Federal 70+: raids, 100: indictment. IRS 40+: audits, 100: tax-evasion charges. The Outfit: <b class="${S.mob >= 0 ? 'good' : 'bad'}">${Math.round(S.mob)}</b>${S.flags.mobPartner ? ' — <span class="bad">they take 15% of every gate</span>' : ''}.</div></div>
    <div class="panel"><h3>THE MONEY MEN</h3>
      <div class="row">Amount: <input type="number" min="100" step="100" value="${UI.loanAmt || 1000}" data-set="loanAmt" style="width:90px"></div>
      ${U.lenders.map(l => `<div class="row"><b>${esc(l.name)}</b> ${l.legit ? '<span class="tag face">BANK</span>' : '<span class="tag heel">SHARK</span>'} ${Math.round(l.rate * 1000) / 10}%/week · up to ${money(loanLimit(l))} <button data-act="borrow" data-arg="${l.id}" ${loanLimit(l) <= 0 ? 'disabled' : ''}>Borrow</button><div class="sub">${esc(l.desc || '')}</div></div>`).join('')}
      ${loans.length ? `<h4>WHAT YOU OWE</h4><div class="row">Pay down: <input type="number" min="100" step="100" value="${UI.repayAmt || 1000}" data-set="repayAmt" style="width:90px"></div>${loans.map((l, i) => `<div class="row">${esc(l.name)}: <b>${money(l.principal)}</b> at ${Math.round(l.rate * 1000) / 10}%/wk = ${money(l.principal * l.rate)} a week ${l.missed >= 1 ? `<span class="bad">${Math.floor(l.missed)} missed</span>` : ''} <button data-act="repay" data-arg="${i}">Pay down</button></div>`).join('')}` : ''}
    </div>
    ${promoter ? `<div class="panel"><h3>THE SKIM</h3><div class="row">Pocket <input type="range" min="0" max="${Math.round(tune.skimMax * 100)}" step="1" value="${Math.round((S.skim || 0) * 100)}" data-set="skim"> <b>${Math.round((S.skim || 0) * 100)}%</b> of every gate off the books.</div>
      <div class="sub">Skimmed money skips the commission tax and the boys' envelopes — and the IRS hears about it eventually. Skimmed so far: ${money(S.stats.skimmed || 0)}.</div></div>` : ''}
  </div><div class="col">
    ${promoter ? `<div class="panel"><h3>ENVELOPES (monthly)</h3>${U.bribes.map(b => `<div class="row"><b>${esc(b.name)}</b> ${money(b.cost * inflate(S.day))}/mo <button data-act="bribe" data-arg="${b.id}" class="${S.bribes[b.id] ? 'hot' : ''}">${S.bribes[b.id] ? 'Paying' : 'Start paying'}</button><div class="sub">${esc(b.desc || '')} <i>${Object.keys(b.fx || {}).filter(k => b.fx[k]).join(', ')}</i></div></div>`).join('')}</div>
    <div class="panel"><h3>THE RING DOCTOR (weekly)</h3>${U.drugs.map(d => `<div class="row"><b>${esc(d.name)}</b> ${money(d.cost * inflate(S.day))}/wk + per man <button data-act="drug" data-arg="${d.id}" class="${S.drugs[d.id] ? 'hot' : ''}">${S.drugs[d.id] ? 'Supplying' : 'Supply the boys'}</button><div class="sub">${esc(d.desc || '')}</div></div>`).join('')}
      <p class="sub">The boys work hurt, heal fast and look like Greek statues. They also get hooked, overdose, and bring the Feds — steroids especially after 1987.</p></div>
    <div class="panel"><h3>HUSTLES</h3>${ongoingScams().map(sc => `<div class="row"><b>${esc(sc.name)}</b> <button data-act="scam" data-arg="${sc.id}" class="${S.scams[sc.id] ? 'hot' : ''}">${S.scams[sc.id] ? 'Running' : 'Run it'}</button><div class="sub">${esc(sc.desc || '')}</div></div>`).join('')}</div>` : ''}
    <div class="panel"><h3>JOBS (one-off)</h3>${JOBS.map(j => `<div class="row"><b>${esc(j.name)}</b> ${j.cost ? money(j.cost * inflate(S.day)) : ''} <button data-act="job" data-arg="${j.id}" ${j.need() ? '' : 'disabled'}>Do it</button><div class="sub">${esc(j.desc)}</div></div>`).join('')}</div>
    <div class="panel"><h3>THE ROLODEX</h3>${U.npcs.slice(0, 40).map(n => `<div class="row"><b>${esc(n.name)}</b> <span class="sub">${esc(n.role)}${n.region && S.regions[n.region] ? ' · ' + esc(S.regions[n.region].name) : ''} · favour ${Math.round(S.npc[n.id] || 0)}</span><div class="sub">${esc(n.desc || '')}</div></div>`).join('') || '<p class="sub">Nobody returns your calls yet.</p>'}</div>
  </div></div>`;
}

// ================================================================ national
function nationalHTML() {
  const N = NAT(), why = canGoNational(), ns = nationalShare();
  return `<div class="grid2"><div class="col">
    <div class="panel"><h3>THE BIG LEAGUES</h3>
      ${S.national.on ? `<p><b class="good">${esc(S.promo.name)} is a NATIONAL promotion.</b> National share: <b>${Math.round(ns.player)}%</b> vs the ${esc(S.invader.name)} ${Math.round(ns.invader)}%. Win the war: ${tune.nationalWinShare}%+ and more than them by 1990.</p>`
        : `<p>From a territory to a national federation: a penthouse office, a cable superstation, stadium supercards, pay-per-view and toys in every K-Mart. And a war with the ${esc(S.invader.name)} for every city in America.</p>
           <p>${why.length ? `Not yet: ${why.map(esc).join(' · ')}` : '<b class="good">You can go national now.</b>'}</p><button class="big hot" data-act="national" ${why.length ? 'disabled' : ''}>GO NATIONAL (${money(officeCost(4))})</button>`}
    </div>
    <div class="panel"><h3>NATIONAL TELEVISION</h3>
      <div class="row"><b>${esc(N.synd.name)}</b> (${N.synd.unlock}+) — ${money(N.synd.costWeek * inflate(S.day))}/wk <button data-act="sign" data-arg="synd" class="${S.national.synd ? 'hot' : ''}">${S.national.synd ? 'On the air' : 'Sign'}</button><div class="sub">${esc(N.synd.desc || '')}</div></div>
      <div class="row"><b>${esc(N.cable.name)}</b> (${N.cable.unlock}+, national only) — ${money(N.cable.costWeek * inflate(S.day))}/wk <button data-act="sign" data-arg="cable" class="${S.national.cable ? 'hot' : ''}" ${S.national.on ? '' : 'disabled'}>${S.national.cable ? 'On the air' : 'Sign'}</button><div class="sub">${esc(N.cable.desc || '')}</div></div>
      <div class="sub">Audience this week: ${Math.round(nationalAudience()).toLocaleString()} homes.</div></div>
    <div class="panel"><h3>SUPERCARDS ON SCREENS</h3><div class="sub"><b>${esc(N.cc.name)}</b> (${N.cc.unlock}+): ${esc(N.cc.desc || '')}</div><div class="sub"><b>${esc(N.ppv.name)}</b> (${N.ppv.unlock}+, needs cable): ${esc(N.ppv.desc || '')}</div><p class="sub">Pick the broadcast when you book a supercard. Buys so far: ${(S.stats.ppvBuys || 0).toLocaleString()}.</p></div>
  </div><div class="col">
    <div class="panel"><h3>MERCHANDISE</h3>${N.merch.map(m => `<div class="row"><b>${esc(m.name)}</b> (${m.unlock || 1981}+) ${money(m.cost * inflate(S.day))} ${S.national.merch[m.id] ? '<span class="good">SELLING</span>' : `<button data-act="merch" data-arg="${m.id}" ${yearOf(S.day) < (m.unlock || 1981) ? 'disabled' : ''}>Launch</button>`}<div class="sub">${esc(m.desc || '')}</div></div>`).join('')}</div>
    <div class="panel"><h3>CELEBRITIES</h3>${N.celebs.map(c => `<div class="row"><b>${esc(c.name)}</b> <span class="sub">${esc(c.type)} · ${money(c.cost * inflate(S.day))}</span><div class="sub">${esc(c.desc || '')}</div></div>`).join('')}<p class="sub">Hire one for a supercard from the booking screen once you're national.</p></div>
    <div class="panel"><h3>JAPAN</h3>${N.japan.map(j => `<div class="row"><b>${esc(j.name)}</b> <span class="sub">${money(j.fee * inflate(S.day))} · ${j.weeks} weeks</span><div class="sub">${esc(j.desc || '')}</div></div>`).join('')}</div>
  </div></div>`;
}

// ================================================================ ledger & upgrades
function ledgerHTML() {
  const P = S.promo;
  const nxt = P.office + 1 < 4 ? OFFICE[P.office + 1] : null;
  return `<div class="grid2"><div class="col"><div class="panel"><h3>THE BOOKS</h3><canvas id="chartc" width="560" height="170"></canvas>
    <div class="sub">Each bar: one show's net (green profit, red loss). Line: paid attendance.</div>
    <table class="t small"><tr><th>Date</th><th>What</th><th>Amount</th></tr>${S.ledger.slice(0, 50).map(l => `<tr><td>${shortDate(l.day)}</td><td>${esc(l.note)}</td><td class="${l.amt >= 0 ? 'good' : 'bad'}">${money(l.amt)}</td></tr>`).join('')}</table></div></div>
  <div class="col"><div class="panel"><h3>INVEST IN THE COMPANY</h3>
    <div class="row">Office: <b>${OFFICE[P.office].name}</b> (loop ${OFFICE[P.office].loop}, regions ${OFFICE[P.office].regions}, roster ${rosterCap()}, rent ${money(OFFICE[P.office].rent() * inflate(S.day))}/mo)
      ${nxt ? `<button data-act="office">Move to ${nxt.name} — ${money(officeCost(P.office + 1))}</button>` : P.office < 4 ? '<span class="sub">Next: go national.</span>' : ''}</div>
    <div class="row">Ring & truck: ${P.ownRing ? '<b>owned</b>' : `renting at ${money(tune.ringRental)}/show <button data-act="ring">Buy one — ${money(tune.ringBuyCost)}</button>`}</div>
    <div class="row">Wrestling school: ${P.school ? '<b>open</b> — two graduates a month, greenhorns learn faster' : `<button data-act="school" ${P.office < 1 ? 'disabled' : ''}>Open one — ${money(2000 * inflate(S.day))}</button>`}</div>
    <div class="row">Referees on a show: ${P.refs} <button data-act="refs">Add another</button></div>
    <div class="row">${esc(S.alliance.name)}: ${P.alliance ? `<b>member</b> <button data-act="alliance" class="danger">Quit</button>` : `<button data-act="alliance" ${P.rep < S.alliance.repNeeded ? 'disabled' : ''}>Apply (rep ${S.alliance.repNeeded}+, dues ${money((S.alliance.byTier[Math.min(5, repTierMax())] || 100) * inflate(S.day))}/mo)</button>`}
      <div class="sub">${esc((S.alliance.benefits || []).slice(0, 3).join(' · '))}</div></div>
  </div>
  <div class="panel"><h3>RECORDS</h3><div class="row">Shows ${S.stats.shows} · paid ${S.stats.attendance.toLocaleString()} · best gate ${money(S.stats.bestGate)} · best card ${S.stats.bestRating.toFixed(2)}★ ${S.stats.bestShow ? '(' + esc(S.stats.bestShow) + ')' : ''} · bloody shows ${S.stats.bloodShows} · cage matches ${S.stats.cageMatches} · PPV buys ${(S.stats.ppvBuys || 0).toLocaleString()}</div></div></div></div>`;
}

// ================================================================ almanac
function almanacHTML() {
  const H = window.HISTORY || {};
  const seen = (H.timeline || []).filter((t, i) => S.timelineDone[i]);
  return `<div class="grid2"><div class="col"><div class="panel"><h3>THE CARNY DICTIONARY</h3>${(H.glossary || []).map(g => `<div class="row"><b>${esc(g.term)}</b> — ${esc(g.def)}</div>`).join('')}</div></div>
  <div class="col"><div class="panel"><h3>THE DECADE SO FAR</h3>${seen.map(t => `<div class="row"><span class="nd">${esc(t.date)}</span> <b>${esc(t.title)}</b> — ${esc(t.text)}</div>`).join('') || '<p class="sub">History is still being written.</p>'}</div>
  <div class="panel"><h3>MOVE ENCYCLOPEDIA — ${(window.MOVES || []).length} moves</h3>
  ${(window.MOVES || []).slice().sort((a, b) => a.era - b.era || a.name.localeCompare(b.name)).map(m => `<div class="row"><b>${esc(m.name)}</b> <small>${m.cat} · T${m.tier} · ${m.era}${m.finisher ? ' · finisher' : ''}${m.cheat ? ' · illegal' : ''}${m.blood ? ' · draws blood' : ''}</small> — ${esc(m.desc || '')}</div>`).join('')}</div></div></div>`;
}

// ================================================================ the wrestler's screens
function seatTop() {
  if (S.seat === 'wrestler') {
    const me = S.wrestlers[S.me], C = S.career;
    return `<div id="top"><div class="promo">${esc(me.name)}</div><div class="date">${dateStr(S.day)}</div>
      <div class="kv">BANK <b class="${C.bank < 0 ? 'bad' : 'good'}">${money(C.bank)}</b></div><div class="kv">POP ${bar(me.pop, 100, '#40c0ff', 44)} <b>${Math.round(me.pop)}</b></div>
      <div class="kv">SPOT <b>${spotOf(me.push || 0)}</b></div><div class="kv">BOOKER ${bar(C.favor + 100, 200, C.favor >= 0 ? '#40e080' : '#f04040', 44)}</div>
      <div class="kv">${esc(me.employer ? empName(me.employer) : 'UNEMPLOYED')}</div><div class="spacer"></div>
      <button class="big" data-act="next">Next day ▸ <small>SPACE</small></button><button class="big hot" data-act="skip">Skip ▸▸ <small>N</small></button></div>`;
  }
  const M = S.mgr;
  return `<div id="top"><div class="promo">${esc(M.name)}</div><div class="date">${dateStr(S.day)}</div>
    <div class="kv">CASH <b class="${M.cash < 0 ? 'bad' : 'good'}">${money(M.cash)}</b></div><div class="kv">OFFICE TRUST ${bar(M.trust, 100, '#40e080', 44)}</div><div class="kv">FAN HATRED ${bar(M.heat, 100, '#f04040', 44)}</div>
    <div class="kv">${esc(empName(M.employer))}${M.banned ? ` · <span class="bad">BANNED ${M.banned}d</span>` : ''}</div><div class="spacer"></div>
    <button class="big" data-act="next">Next day ▸ <small>SPACE</small></button><button class="big hot" data-act="skip">Skip ▸▸ <small>N</small></button></div>`;
}
const APPROACHES = { safe: ['Work safe', 'Protect him, protect yourself. Fewer botches.'], carry: ['Carry him', 'Make the other guy look like a million bucks. Bookers notice.'], stiff: ['Work stiff', 'Potatoes and receipts. Looks real; hurts real.'], showboat: ['Showboat', 'Play to the crowd. Pop up, timing down.'], highrisk: ['High-risk', 'Off the top. Big pop, big botch risk.'], cheat: ['Cheat', 'Tights, ropes, eye rakes. Heat — and a heel turn coming.'] };
function careerHTML() {
  const me = S.wrestlers[S.me], C = S.career, o = me.employer && empObj(me.employer);
  return `<div class="panel">${profileHTML(S.me)}</div><div class="grid2">
    <div class="col">
      <div class="panel"><h3>THE OFFICE — ${esc(me.employer ? empName(me.employer) : 'nobody')}</h3>
        <div class="row">Spot on the card: <b>${spotOf(me.push || 0)}</b> (push ${Math.round(me.push || 0)}) · booker favour <b class="${C.favor >= 0 ? 'good' : 'bad'}">${Math.round(C.favor)}</b> · locker-room respect ${Math.round(C.respect)}</div>
        <div class="row">Contract: ${me.contract ? money(me.contract.perShow) + ' a show, 5 towns a week' : 'none'} · career earnings ${money(C.earned)} · Hall of Fame score ${C.hof}</div>
        ${o ? `<div class="row">Champion: ${o.belts && o.belts[0].holder.length ? wlink(o.belts[0].holder[0]) : 'vacant'} · World champion (${esc(S.alliance.short)}): ${S.alliance.champId ? wlink(S.alliance.champId) : 'vacant'}</div>` : ''}
        ${C.japan ? `<div class="row good">On tour: ${esc(C.japan.name)} until ${shortDate(C.japan.until)}.</div>` : ''}
        <h4>THIS WEEK (once each)</h4>
        ${[['kiss', 'Carry the booker\'s bags'], ['push', 'Ask for a bigger push'], ['raise', 'Ask for a raise'], ['trainer', `Pay an old shooter to teach a move (${money(150 * inflate(S.day))})`], ['turn', `Turn ${me.align === 'face' ? 'heel' : 'face'}`]].map(([id, n]) => `<button data-act="cact" data-arg="${id}" ${C.weekActs[id] ? 'disabled' : ''}>${n}</button>`).join(' ')}
      </div>
      <div class="panel"><h3>HOW YOU WORK (default for the booking sheet)</h3>${Object.entries(APPROACHES).map(([id, [n, d]]) => `<button class="seat ${C.approach === id ? 'on' : ''}" data-act="approach" data-arg="${id}"><b>${n}</b><small>${d}</small></button>`).join('')}</div>
    </div><div class="col">
      <div class="panel"><h3>LAST MATCHES</h3>${C.last.map(l => `<div class="row"><span class="nd">${shortDate(l.day)}</span> ${l.won ? '<span class="good">W</span>' : '<span class="bad">L</span>'} vs ${esc(l.opp)} · ${l.stars.toFixed(2)}★ · booked to ${l.booked} · ${money(l.pay)}</div>`).join('') || '<p class="sub">No matches yet.</p>'}</div>
      ${newsHTML(18)}
    </div></div>`;
}
function gymHTML() {
  const me = S.wrestlers[S.me], C = S.career;
  return `<div class="grid2"><div class="col">
    <div class="panel"><h3>DAILY ROUTINE — now: ${esc(C.today)}</h3>${[['gym', 'Pump iron (+Strength/Stamina/Physique, fatigue)'], ['ring', 'Ring training (+Technique/Agility/Timing/Psychology, $4)'], ['air', 'Practice off the top rope (+High-flying, injury risk)'], ['promo', 'Promos in the mirror (+Mic/Character/Aura)'], ['road', 'Ride with the boys (+respect)'], ['party', 'Party with the boys (+morale, +respect, vices)'], ['rest', 'Rest (heal, recover)']].map(([id, n]) => `<button class="seat ${C.today === id ? 'on' : ''}" data-act="today" data-arg="${id}"><b>${n}</b></button>`).join('')}</div>
    <div class="panel"><h3>LIFESTYLE</h3>${[['motel', 'Four to a motel room, five to a car ($40/wk)'], ['apartment', 'A one-bedroom near the TV studio ($110/wk, +morale)'], ['house', 'A house with a pool and a Corvette ($260/wk, ++morale)']].map(([id, n]) => `<button class="seat ${C.lifestyle === id ? 'on' : ''}" data-act="lifestyle" data-arg="${id}"><b>${n}</b></button>`).join('')}</div>
  </div><div class="col">
    <div class="panel"><h3>WHAT YOU PUT IN YOUR BODY</h3>
      <div class="row"><button data-act="cact" data-arg="pills" class="${C.pills ? 'hot' : ''}">${C.pills ? 'Taking pills (click to quit)' : 'Take the ring doctor\'s pills'}</button> <span class="sub">Recover fast, work hurt. Addiction, overdoses.</span></div>
      <div class="row"><button data-act="cact" data-arg="roids" class="${C.roids ? 'hot' : ''}">${C.roids ? 'On the gear (click to come off)' : 'Start a "vitamin program"'}</button> <span class="sub">Size and a physique the bookers love. Health, the Feds after 1987.</span></div>
      <div class="row"><button data-act="cact" data-arg="rehab">Check into rehab (${money(2500 * inflate(S.day))}, 4 weeks)</button></div>
      <h4>YOUR FILE</h4><div class="stats small">${HIDDEN_KEYS.map(k => `<div class="st"><span>${HIDDEN_NAMES[k]}</span>${bar(me.hidden[k], 100, BAD_TRAITS.includes(k) ? '#f06040' : '#40c0ff', 80)} ${Math.round(me.hidden[k])}</div>`).join('')}</div>
      <div class="row">Health ${sv(me.health)} · fatigue ${Math.round(me.fatigue)} · morale ${Math.round(me.morale)} · times bled ${me.bleeds || 0}</div></div>
  </div></div>`;
}
function lockerHTML() {
  const me = S.wrestlers[S.me];
  const ros = me.employer ? promoRoster(me.employer).sort((a, b) => b.pop - a.pop) : [];
  return `<div class="panel"><h3>THE LOCKER ROOM — ${esc(me.employer ? empName(me.employer) : 'nobody')}</h3>
    <table class="t"><tr><th></th><th>Name</th><th>Side</th><th>OVR</th><th>Pop</th><th>Spot</th><th>Belts</th><th>Record</th></tr>
    ${ros.map(w => `<tr class="${w.id === S.me ? 'home' : ''}"><td><canvas data-look="${w.id}" width="32" height="32" style="width:32px;height:32px"></canvas></td><td>${wlink(w.id)}</td><td>${alignTag(w)}</td><td>${sv(ovr(w))}</td><td>${sv(w.pop)}</td><td>${spotOf(w.push || 0)}</td><td>${beltsOf(w).map(b => `<span class="belt" style="background:${b.color}">${esc(b.short)}</span>`).join('')}</td><td>${w.record.w}-${w.record.l}</td></tr>`).join('')}
    </table></div>`;
}
function offersHTML() {
  const C = S.career;
  return `<div class="grid2"><div class="col"><div class="panel"><h3>OFFERS</h3>
    ${C.offers.map((o, i) => `<div class="row"><b>${esc(empName(o.emp))}</b>${o.national ? ' <span class="tag face">NATIONAL</span>' : ''} — ${money(o.perShow)} a show as a ${esc(o.spot)} (until ${shortDate(o.until)}) <button data-act="accept" data-arg="${i}">Sign</button> <button data-act="decline" data-arg="${i}">Pass</button></div>`).join('') || '<p class="sub">No offers. Get hotter.</p>'}
    ${C.japanOffer && C.japanOffer.until > S.day ? `<h4>JAPAN</h4><div class="row"><b>${esc(C.japanOffer.name)}</b>: ${money(C.japanOffer.pay)} for ${C.japanOffer.weeks} weeks. <button data-act="cact" data-arg="japan">Go</button></div><div class="sub">${esc(C.japanOffer.desc || '')}</div>` : ''}
    <h4>BURN THE BRIDGE</h4><button data-act="cact" data-arg="quit" class="danger">Give notice and walk out</button></div></div>
  <div class="col">${newsHTML(25)}</div></div>`;
}

// ================================================================ the manager's screens
function stableHTML() {
  const M = S.mgr;
  return `<div class="grid2"><div class="col"><div class="panel"><h3>YOUR STABLE (${M.clients.length}/4) — your cut: ${Math.round(M.cut * 100)}%</h3>
    ${M.clients.map(id => { const w = S.wrestlers[id]; if (!w) return ''; return `<div class="match"><canvas data-look="${id}" width="48" height="48" style="width:48px;height:48px;float:left;margin-right:6px"></canvas>${wlink(id)} ${alignTag(w)} OVR ${sv(ovr(w))} Pop ${sv(w.pop)} · ${spotOf(w.push || 0)} · ${money(w.contract ? w.contract.perShow : 0)}/show ${beltsOf(w).map(b => `<span class="belt" style="background:${b.color}">${esc(b.short)}</span>`).join('')}
      <div class="mline">Ringside plan: <select data-set="plan" data-arg="${id}">${Object.entries(PLANS).map(([k, p]) => opt(k, p.name, M.plans[id] || 'ringside')).join('')}</select> ${status(w)}</div>
      <div class="mline"><button data-act="mact" data-arg="promo:${id}">Cut a TV promo</button> <button data-act="mact" data-arg="lobby:${id}">Lobby the booker</button> <button data-act="mact" data-arg="raise:${id}">Squeeze the office for money</button> <button data-act="mact" data-arg="drop:${id}" class="danger">Drop</button></div></div>`; }).join('') || '<p>No clients. Recruit some.</p>'}
    <p class="sub">Dirty plans steal wins and build heat, but referees catch managers: DQs, bans and an office that stops trusting you. Win: your stable holds the promotion's heavyweight AND tag titles, a client wins a world title, or you bank ${money(tune.mgrWinEarn * inflate(S.day))} in cuts.</p></div></div>
    <div class="col"><div class="panel"><h3>YOU</h3><canvas data-mgr="1" width="96" height="112" style="width:192px;height:224px;float:right"></canvas>
      <div class="row">Mic ${sv(M.mic)} · Cheating ${sv(M.cheat)} · Cunning ${sv(M.cunning)} · Presence ${sv(M.presence)}</div>
      <div class="row">Vices: booze ${M.vices.drink} · cocaine ${M.vices.coke} · gambling ${M.vices.gamble}</div>
      <div class="row"><button data-act="mact" data-arg="drink">Close the bar with the booker</button></div>
      <div class="row">Career cuts: ${money(M.earned)}</div></div>${newsHTML(22)}</div></div>`;
}
function promotionHTML() {
  const M = S.mgr, o = empObj(M.employer);
  const ros = promoRoster(M.employer).sort((a, b) => b.pop - a.pop);
  return `<div class="grid2"><div class="col"><div class="panel"><h3>${esc(empName(M.employer))}</h3>
    ${o && o.belts ? o.belts.map(b => `<div class="row"><b>${esc(b.name)}</b>: ${b.holder.length ? b.holder.map(wlink).join(' & ') : 'vacant'}</div>`).join('') : ''}
    <table class="t"><tr><th>Name</th><th>Side</th><th>Pop</th><th>Spot</th><th>Manager</th></tr>${ros.map(w => `<tr><td>${wlink(w.id)}</td><td>${alignTag(w)}</td><td>${sv(w.pop)}</td><td>${spotOf(w.push || 0)}</td><td class="sub">${w.manager === 'me' ? 'YOU' : w.manager && S.managers[w.manager] ? esc(S.managers[w.manager].name) : ''}</td></tr>`).join('')}</table></div></div>
    <div class="col"><div class="panel"><h3>JUMP TO ANOTHER OFFICE</h3>${Object.values(S.rivals).filter(r => r.alive && r.id !== M.employer).map(r => `<div class="row">${esc(r.name)} (${esc(S.regions[r.region].name)}) <button data-act="mact" data-arg="jump:${r.id}">Jump</button></div>`).join('')}<p class="sub">Loyal clients follow you. Others stay.</p></div></div></div>`;
}
function recruitHTML() {
  const M = S.mgr;
  const ros = promoRoster(M.employer).filter(w => !M.clients.includes(w.id)).sort((a, b) => b.pop - a.pop);
  return `<div class="panel"><h3>WRESTLERS WHO NEED A MOUTHPIECE — ${esc(empName(M.employer))}</h3><table class="t"><tr><th></th><th>Name</th><th>Side</th><th>OVR</th><th>Pop</th><th>Mic</th><th>Pot</th><th>Manager now</th><th></th></tr>
    ${ros.map(w => `<tr><td><canvas data-look="${w.id}" width="32" height="32" style="width:32px;height:32px"></canvas></td><td>${wlink(w.id)}</td><td>${alignTag(w)}</td><td>${sv(ovr(w))}</td><td>${sv(w.pop)}</td><td>${sv(w.stats.charisma)}</td><td>${sv(w.hidden.potential)}</td><td class="sub">${w.manager && S.managers[w.manager] ? esc(S.managers[w.manager].name) : ''}</td><td>${M.clients.length < 4 ? `<button data-act="mact" data-arg="pitch:${w.id}">Pitch him</button>` : ''}</td></tr>`).join('')}</table></div>`;
}

const SCREEN_FN = { office: officeHTML, roster: rosterHTML, booking: bookingHTML, loop: loopHTML, tv: tvHTML, territory: territoryHTML, talent: talentHTML, titles: titlesHTML, backroom: backroomHTML, national: nationalHTML, ledger: ledgerHTML, almanac: almanacHTML,
  career: careerHTML, gym: gymHTML, locker: lockerHTML, offers: offersHTML, stable: stableHTML, promotion: promotionHTML, recruit: recruitHTML };

// ================================================================ modals
function modalHTML() {
  const md = UI.modal; if (!md) return '';
  let inner = '';
  if (md.kind === 'prof') inner = profileHTML(md.id) + '<div class="mfoot"><button data-act="close">Close (Esc)</button></div>';
  if (md.kind === 'offer') inner = offerHTML(md.id);
  if (md.kind === 'event') { const e = S.pending[0]; if (!e) { UI.modal = null; return ''; }
    const w = e.w && S.wrestlers[e.w];
    inner = `<div class="evt">${w ? `<canvas data-look="${e.w}" data-mood="hurt" width="96" height="96" style="width:192px;height:192px;flex:none"></canvas>` : ''}<div><h2>${esc(fillText(e.title, e))}</h2><p>${esc(fillText(e.text, e))}</p>
      ${e.choices.map((c, i) => `<button class="big choice" data-act="choose" data-arg="${i}">${i + 1}. ${esc(choiceLabel(c, e))}</button>`).join('')}</div></div>`; }
  if (md.kind === 'result') inner = md.html + '<div class="mfoot"><button class="big" data-act="close">OK</button></div>';
  if (md.kind === 'shownight') inner = showNightHTML(md.show);
  if (md.kind === 'showres') inner = showResultsHTML(md.show) + '<div class="mfoot"><button class="big" data-act="close">OK</button></div>';
  if (md.kind === 'wsheet') inner = wsheetHTML();
  if (md.kind === 'msheet') inner = msheetHTML();
  return `<div id="modalbg"><div class="modal m-${md.kind}">${inner}</div></div>`;
}
function showNightHTML(sh) {
  return `<div class="shownight"><canvas id="posterc" width="180" height="240" style="width:360px;height:480px;flex:none"></canvas><div style="flex:1;min-width:0">
    <h2>${sh.super ? '★ SUPERCARD ★ ' : ''}SHOW NIGHT — ${esc(sh.town)}</h2>
    <div class="sub">${esc(sh.venue)} · ${dateStr(sh.day)}</div>
    <p>The house is in: <b>${sh.att.toLocaleString()}</b> of ${sh.cap.toLocaleString()} at $${sh.price}${sh.att >= sh.cap ? ' — <b class="good">SOLD OUT!</b>' : ''}${sh.ppv ? ` · <b>${sh.ppv.buyers.toLocaleString()}</b> buys at home` : ''}</p>
    ${sh.results.map((r, i) => `<div class="row">${i === sh.results.length - 1 ? '<b>MAIN:</b> ' : ''}${r.m.a.map(wName).join(' & ')} vs ${r.m.b.map(wName).join(' & ')}${r.m.belt ? ' (title)' : ''}${r.m.stip && r.m.stip !== 'none' ? ` — ${esc(STIPS[r.m.stip].name)}` : ''}</div>`).join('')}
    <div class="faceoff"><canvas data-body="${sh.results[sh.results.length - 1].m.a[0]}" width="96" height="112" style="width:192px;height:224px"></canvas><b>VS</b><canvas data-body="${sh.results[sh.results.length - 1].m.b[0]}" data-flip="1" width="96" height="112" style="width:192px;height:224px"></canvas></div>
    <div class="row"><button class="big hot" data-act="watch" data-arg="main">Watch the main event</button>
    <button class="big" data-act="watch" data-arg="all">Watch the whole card</button>
    <button class="big" data-act="watch" data-arg="none">Results only</button></div>
    <p class="sub">Tip: SPACE skips a spot, F fast-forwards, S jumps to the results. The small lamps under each health bar show a man's spirit: when it is high he reverses more moves. The little man beside the bar turns yellow, orange and red where he is hurt: a bad knee gives out on dives, a bad back on lifts.</p></div></div>`;
}
function showResultsHTML(sh) {
  const c = sh.costs;
  return `<h2>${esc(sh.town)} — ${esc(sh.venue)}, ${shortDate(sh.day)}</h2>
  <table class="t"><tr><th>Match</th><th>Result</th><th>Rating</th><th>Crowd</th></tr>
  ${sh.results.map(r => `<tr><td>${r.m.a.map(wName).join(' & ')} vs ${r.m.b.map(wName).join(' & ')}${r.m.stip !== 'none' ? ` <small>(${STIPS[r.m.stip].name})</small>` : ''}${r.m.belt ? ' <small>TITLE</small>' : ''}${Object.keys(r.res.bled || {}).length ? ' <small class="bad">BLOOD</small>' : ''}</td>
    <td>${r.res.winners.length ? r.res.winners.map(wName).join(' & ') + ' def.' : 'No contest'} — ${FINISHES[r.res.finish].name}, ${r.res.minutes}:00${r.res.notes.length ? `<div class="sub bad">${esc(r.res.notes.join(' · '))}</div>` : ''}</td>
    <td><b style="color:#ffd040">${r.res.stars.toFixed(2)}★</b></td><td>${Math.round(r.res.crowd * 100)}%</td></tr>`).join('')}</table>
  <div class="grid2"><div><h4>MONEY</h4><table class="t small">
    <tr><td>Gate (${sh.att} × $${sh.price})</td><td class="good">${money(sh.gate)}</td></tr><tr><td>Programs, photos</td><td class="good">${money(sh.merch)}</td></tr>
    ${sh.ppv ? `<tr><td>${esc(sh.ppv.note)}</td><td class="${sh.ppv.net >= 0 ? 'good' : 'bad'}">${money(sh.ppv.net)}</td></tr>` : ''}
    <tr><td>Commission tax</td><td class="bad">${money(-sh.tax)}</td></tr><tr><td>Payoffs${c.pol !== 1 ? ` (×${c.pol.toFixed(2)})` : ''}</td><td class="bad">${money(-c.payoffs - c.mgrs)}</td></tr>
    <tr><td>Building</td><td class="bad">${money(-c.rent)}</td></tr><tr><td>Ring, crew, refs, setup</td><td class="bad">${money(-c.ring - c.refs - c.setup - c.stipCost)}</td></tr>
    <tr><td>Travel</td><td class="bad">${money(-c.travel)}</td></tr><tr><td>Advertising${c.attraction ? ' & attractions' : ''}</td><td class="bad">${money(-c.promo - c.attraction)}</td></tr>
    ${sh.fine ? `<tr><td>Commission fine</td><td class="bad">${money(-sh.fine)}</td></tr>` : ''}
    <tr><td><b>NET</b></td><td class="${sh.profit >= 0 ? 'good' : 'bad'}"><b>${money(sh.profit)}</b></td></tr></table></div>
  <div><h4>THE NIGHT</h4><div class="row">Card rating <b style="color:#ffd040">${sh.rating.toFixed(2)}★</b> · crowd ${Math.round(sh.crowd * 100)}%</div>${sh.notes.map(n => `<div class="row warn">${esc(n)}</div>`).join('')}${sh.opp ? `<div class="row bad">Opposition: ${esc(sh.opp)}</div>` : ''}</div></div>`;
}
function wsheetHTML() {
  const C = S.career, sh = C.sheet; if (!sh) { UI.modal = null; return ''; }
  const M = sh.M, me = S.wrestlers[S.me], opp = S.wrestlers[M.b[0]];
  const won = M.winner === 'a';
  return `<div class="evt"><canvas data-look="${opp.id}" data-mood="angry" width="96" height="96" style="width:192px;height:192px;flex:none"></canvas><div>
    <h2>THE BOOKING SHEET — ${sh.tv ? 'TV TAPING' : 'HOUSE SHOW'}</h2>
    <p>Tonight: <b>${esc(me.name)}</b> vs <b>${wlink(opp.id)}</b> ${alignTag(opp)} (OVR ${ovr(opp)}, pop ${Math.round(opp.pop)})${M.belt ? ' — <b class="good">FOR THE TITLE</b>' : ''}${M.stip !== 'none' ? ` — ${esc(STIPS[M.stip].name)}` : ''}. Spot: ${esc(M.spot)}.</p>
    <p>The booker's finish: <b class="${won ? 'good' : 'bad'}">${won ? 'You go over' : 'You do the job'}</b> — ${esc(FINISHES[M.finish].name)}.${M.blood !== 'none' ? ` <span class="bad">${M.blood === 'a' ? 'You blade.' : M.blood === 'b' ? 'He blades.' : 'Both blade.'}</span>` : ''}</p>
    <div class="row">How you work it: <select data-set="sapproach">${Object.entries(APPROACHES).map(([k, [n]]) => opt(k, n, C.approach)).join('')}</select>
      <label><input type="checkbox" data-set="blade" ${UI.blade ? 'checked' : ''}> Get color (blade)</label></div>
    ${won ? '' : `<div class="row">Do the job? <select data-set="follow">${opt('yes', 'Yes — lay down like a pro', UI.follow !== false ? 'yes' : 'no')}${opt('no', 'NO — go into business for yourself', UI.follow !== false ? 'yes' : 'no')}</select></div>`}
    <div class="row"><button class="big hot" data-act="work" data-arg="watch">Work the match & watch</button> <button class="big" data-act="work" data-arg="quick">Work it (results only)</button></div></div></div>`;
}
function msheetHTML() {
  const MG = S.mgr, sh = MG.sheet; if (!sh) { UI.modal = null; return ''; }
  return `<h2>SHOW NIGHT — YOUR CLIENTS ${MG.banned ? `<span class="bad">(you're banned from ringside ${MG.banned} more days)</span>` : ''}</h2>
    ${sh.ms.map(M => { const w = S.wrestlers[M.a[0]], o = S.wrestlers[M.b[0]]; return `<div class="match"><b>${esc(w.name)}</b> vs ${wlink(o.id)}${M.belt ? ' <b class="good">TITLE</b>' : ''} — booked: <b class="${M.winner === 'a' ? 'good' : 'bad'}">${M.winner === 'a' ? 'your man goes over' : 'your man loses'}</b> (${esc(FINISHES[M.finish].name)})
      <div class="mline">Plan: <select data-set="plan" data-arg="${w.id}">${Object.entries(PLANS).map(([k, p]) => opt(k, p.name, MG.plans[w.id] || 'ringside')).join('')}</select></div></div>`; }).join('')}
    <div class="row"><button class="big hot" data-act="mwork" data-arg="watch">Go to ringside & watch</button> <button class="big" data-act="mwork" data-arg="quick">Results only</button></div>`;
}

// ================================================================ setup screen
function setupHTML() {
  const st = UI.setup, c = st.create, L = c.look;
  const seatBtns = [['promoter', 'PROMOTER', 'Run the company. Backyard to arena to the national stage. Book the cards, sign the talent, count the gate, pay the envelopes.'],
    ['wrestler', 'WRESTLER', 'Create a greenhorn and lace up the boots. The booker decides who wins; you decide how you work, what you put in your body, and whose boots you lick.'],
    ['manager', 'MANAGER', 'A mouth, a loaded purse and a stable of clients. Interfere, cut promos, squeeze the office, take your 15%.']];
  const col = k => `<input type="color" value="${L[k] || '#ffffff'}" data-set="clookc" data-arg="${k}" style="width:44px;height:24px;padding:0">`;
  const create = st.seat === 'wrestler' ? `<h3>3. CREATE YOUR WRESTLER</h3>
      <div class="create"><canvas id="cpreview" width="96" height="112" style="width:192px;height:224px"></canvas><div>
        <div class="picks">${PIX.TEMPLATES.map(t => `<span class="pick ${L.tpl === t.id ? 'on' : ''}" title="${esc(t.look.name || '')}" data-act="ctpl" data-arg="${t.id}"><canvas data-tpl="${t.id}" width="48" height="48" style="width:48px;height:48px"></canvas></span>`).join('')}</div>
        <div class="row"><b>${esc(L.name || '')}</b> · start as <select data-set="calign">${opt('face', 'Babyface', c.align)}${opt('heel', 'Heel', c.align)}</select> <button data-act="crandom">Random look</button></div>
        <div class="cw"><label>Skin ${col('skin')}</label><label>Hair ${col('hairColor')}</label><label>Gear ${col('gearColor')}</label><label>Trim ${col('gearColor2')}</label><label>Boots ${col('boots')}</label><label>Pads ${col('kneepads')}</label></div>
      </div></div>
      <div class="row">Style: ${Object.entries(STYLES).map(([k, s]) => `<button class="${c.style === k ? 'hot' : ''}" data-act="cstyle" data-arg="${k}">${s.name}</button>`).join('')}</div>`
    : st.seat === 'manager' ? `<h3>3. YOUR GIMMICK</h3><div class="row">Specialty <select data-set="cspec">${['mouth', 'cane', 'powder', 'loadedpurse', 'money', 'contacts', 'voodoo', 'muscle'].map(k => opt(k, k, c.specialty)).join('')}</select></div>` : '';
  const bonus = st.seat === 'wrestler' ? `<h4>BONUS POINTS: ${c.points} left</h4><div class="cw pts">${['str', 'agi', 'tech', 'brawl', 'air', 'stamina', 'toughness', 'charisma', 'psychology', 'looks'].map(k => `<label>${STAT_NAMES[k]} <span><button data-act="cpt" data-arg="${k}:-1">-</button> <b>${c.bonus[k] || 0}</b> <button data-act="cpt" data-arg="${k}:1">+</button></span></label>`).join('')}</div>` : '';
  return `<div id="setup"><h1>NEW CAREER — 1981</h1>
    <div class="grid2"><div class="col panel">
      <h3>1. YOUR SEAT</h3>
      ${seatBtns.map(([id, n, d]) => `<button class="seat ${st.seat === id ? 'on' : ''}" data-act="seat" data-arg="${id}"><b>${n}</b><small>${d}</small></button>`).join('')}
      <h3>2. NAME</h3><input id="pname" value="${esc(st.seat === 'promoter' ? st.name : st.wname)}" data-set="setupname" maxlength="40" style="width:95%">
      ${st.seat === 'promoter' ? `<h3>3. COLOURS</h3>${['#e8b020', '#e04030', '#30a0f0', '#40d070', '#c050e0', '#f07020'].map(cc => `<button class="swatch ${st.color === cc ? 'on' : ''}" style="background:${cc}" data-act="color" data-arg="${cc}"></button>`).join('')}` : create}
    </div><div class="col panel"><h3>4. HOME TERRITORY</h3>
      <canvas id="setupmap" width="270" height="150" style="width:540px;height:300px"></canvas>
      <select data-set="setupregion">${regionIdsData().map(r => opt(r.id, `${r.name} — ${r.states}`, st.region)).join('')}</select>
      <p class="sub">${esc((REGION_DATA[st.region] || {}).culture || '')}</p>
      <p class="sub">${st.seat === 'promoter' ? 'Rival' : 'You start with'}: <b>${esc(((REGION_DATA[st.region] || {}).rival || {}).name || '')}</b>, run by ${esc(((REGION_DATA[st.region] || {}).rival || {}).owner || '')}.</p>
      ${bonus}
      <button class="big hot" data-act="begin">BEGIN — ENTER</button></div></div></div>`;
}
function regionIdsData() { return ((window.HISTORY && HISTORY.regions) || []); }

// ================================================================ canvases inside the DOM
/** Full-body figures on the profile, manager and creator screens; called ten times a second so they move. */
function drawLiveCanvases() {
  const t = performance.now() / 1000, show = ['stand', 'taunt', 'stand', 'cheer'];
  const body = (c, L, poses) => { const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.fillStyle = '#2a2050'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#3a2f6c'; g.fillRect(0, c.height - 16, c.width, 16); if (PIX.ready(L)) PIX.drawSprite(g, L, poses[Math.floor(t / 2.4) % poses.length], c.width / 2, c.height - 8, { facing: c.dataset.flip ? -1 : 1, t }); else PIX.load([L]); };
  document.querySelectorAll('canvas[data-body]').forEach(c => { const w = S && S.wrestlers[c.dataset.body]; if (w) body(c, w.look, show); });
  document.querySelectorAll('canvas[data-mgr]').forEach(c => { if (S && S.mgr) body(c, S.mgr.look, ['stand', 'point', 'stand', 'cheer']); });
  const cp = document.getElementById('cpreview'); if (cp && UI.setup) body(cp, UI.setup.create.look, show);
}
function tplLook(id) { return Object.assign({}, PIX.TEMPLATES.find(t => t.id === id).look, { tpl: id }); }
function drawUICanvases() {
  if (!(window.PIX && PIX.portrait)) return;
  const prep = (c, bg) => { const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.clearRect(0, 0, c.width, c.height); if (bg) { g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); } return g; };
  const face = (c, L) => { const g = prep(c, '#2a2050'); g.drawImage(PIX.portrait(L, 'neutral', c.width), 0, 0, c.width, c.height); };
  document.querySelectorAll('canvas[data-look]').forEach(c => { const w = S && S.wrestlers[c.dataset.look]; if (w) face(c, w.look); });
  document.querySelectorAll('canvas[data-mlook]').forEach(c => { const m = S && S.managers[c.dataset.mlook]; if (m && m.look) face(c, m.look); });
  document.querySelectorAll('canvas[data-tpl]').forEach(c => { const L = UI.setup.create.look; face(c, L.tpl === c.dataset.tpl ? L : Object.assign({}, tplLook(c.dataset.tpl), { skin: L.skin, gearColor: L.gearColor, gearColor2: L.gearColor2, boots: L.boots })); });
  drawLiveCanvases();
  document.querySelectorAll('canvas[data-belt]').forEach(c => { const b = S.belts.find(x => x.id === c.dataset.belt); const g = prep(c); if (PIX.belt && b) PIX.belt(g, 3, 2, +(c.dataset.style || 0), b.color); });
  const mc = document.getElementById('mapc'); if (mc && PIX.map && S) drawMap(mc, UI.mapSel);
  const sm = document.getElementById('setupmap'); if (sm && PIX.map) drawSetupMap(sm);
  const cc = document.getElementById('chartc'); if (cc) drawChart(cc);
  const pc = document.getElementById('posterc'); if (pc && UI.modal && UI.modal.show && PIX.poster) {
    const sh = UI.modal.show; const g = prep(pc);
    PIX.poster(g, pc.width, pc.height, { promo: S.promo.name, venue: sh.venue, town: sh.town, date: shortDate(sh.day),
      matches: sh.results.slice().reverse().map(r => ({ a: { name: wName(r.m.a[0]), look: S.wrestlers[r.m.a[0]].look }, b: { name: wName(r.m.b[0]), look: S.wrestlers[r.m.b[0]].look }, title: r.m.belt ? (S.belts.find(b => b.id === r.m.belt) || {}).name : null })) });
  }
}
function drawMap(c, sel) {
  const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  const regs = regionIds().map(r => { const R = S.regions[r]; const sh = share(r); const rv = R.rivalId && S.rivals[R.rivalId];
    const top = sh.player >= sh.rival && sh.player >= sh.invader ? S.promo.color : sh.invader >= sh.rival ? S.invader.color : (rv && rv.alive ? rv.color : '#777');
    return Object.assign({}, R, { ownerColor: top }); });
  PIX.map(g, 0, 0, c.width, c.height, regs, sel || S.promo.home);
}
function drawSetupMap(c) { const g = c.getContext('2d'); g.imageSmoothingEnabled = false; PIX.map(g, 0, 0, c.width, c.height, regionIdsData().map(r => Object.assign({}, r, { ownerColor: r.id === UI.setup.region ? UI.setup.color : (r.rival || {}).color || '#888' })), UI.setup.region); }
function drawChart(c) {
  const g = c.getContext('2d'), h = S.history.slice(-60);
  g.fillStyle = '#0c0a18'; g.fillRect(0, 0, c.width, c.height);
  if (!h.length) { g.fillStyle = '#888'; g.font = '14px monospace'; g.fillText('No shows yet.', 20, 30); return; }
  const mx = Math.max(100, ...h.map(x => Math.abs(x.profit))), ma = Math.max(50, ...h.map(x => x.att));
  const bw = c.width / h.length, mid = c.height / 2;
  h.forEach((x, i) => { const hh = x.profit / mx * (mid - 10); g.fillStyle = x.profit >= 0 ? '#30c060' : '#e04040'; g.fillRect(Math.round(i * bw + 1), Math.round(hh >= 0 ? mid - hh : mid), Math.max(1, Math.round(bw - 2)), Math.round(Math.abs(hh))); });
  g.strokeStyle = '#ffd040'; g.lineWidth = 2; g.beginPath(); h.forEach((x, i) => { const y = c.height - 6 - x.att / ma * (c.height - 20); i ? g.lineTo(i * bw + bw / 2, y) : g.moveTo(i * bw + bw / 2, y); }); g.stroke();
  g.strokeStyle = '#555'; g.beginPath(); g.moveTo(0, mid); g.lineTo(c.width, mid); g.stroke();
}
