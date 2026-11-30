// PROTOTYPE - NOT FOR PRODUCTION
// Question: Is booking a card and watching it play out deep enough for a full season?
// The office UI: DOM screens over the canvas. Every button is data-act; inputs are data-set.
'use strict';

const UI = { screen: 'office', modal: null, sort: { roster: 'pop' }, prof: null, cardMode: 'weekly', talentFilter: { region: 'all', q: '', who: 'free' }, toast: [] };
const SCREENS = [
  ['office', 'Office', '1'], ['roster', 'Roster', '2'], ['booking', 'Booking', '3'], ['loop', 'Town Loop', '4'], ['tv', 'Television', '5'],
  ['territory', 'Territories', '6'], ['talent', 'Talent', '7'], ['titles', 'Titles/Feuds', '8'], ['ledger', 'Ledger', '9'], ['almanac', 'Almanac', '0'],
];
const $ui = () => document.getElementById('ui');

function bar(v, max, col, w) { const p = clamp(v / (max || 100), 0, 1) * 100; return `<span class="bar" style="width:${w || 70}px"><i style="width:${p}%;background:${col || '#f0c020'}"></i></span>`; }
function statCol(v) { return v >= 80 ? '#40ff80' : v >= 60 ? '#c0f040' : v >= 40 ? '#f0d040' : v >= 25 ? '#f09030' : '#f04040'; }
function sv(v) { return `<b style="color:${statCol(v)}">${Math.round(v)}</b>`; }
function alignTag(w) { return `<span class="tag ${w.align}">${w.align === 'face' ? 'FACE' : 'HEEL'}</span>`; }
function gimName(w) { const g = GIMMICK_BY_ID[w.gimmick]; return g ? g.name : (w.gimmick || ''); }
function status(w) {
  if (w.injury > 0) return `<span class="bad">INJ ${w.injury}d</span>`;
  if (w.miss > 0) return `<span class="bad">AWOL ${w.miss}d</span>`;
  if (w.fatigue > 70) return `<span class="warn">Gassed</span>`;
  return `<span class="good">Ready</span>`;
}
function wlink(id) { const w = S.wrestlers[id]; return w ? `<a data-act="prof" data-arg="${id}">${esc(w.name)}</a>` : '???'; }
function opt(v, label, cur) { return `<option value="${esc(v)}"${String(v) === String(cur) ? ' selected' : ''}>${esc(label)}</option>`; }

// ================================================================ frame
function renderUI() {
  const el = $ui(); if (!el) return;
  if (scene !== 'play') { el.innerHTML = scene === 'setup' ? setupHTML() : ''; el.style.display = scene === 'setup' ? 'block' : 'none'; return; }
  el.style.display = 'block';
  const P = S.promo;
  const top = S.seat === 'promoter' ? `
    <div id="top">
      <div class="promo" style="color:${P.color}">${esc(P.name)}</div>
      <div class="date">${dateStr(S.day)}</div>
      <div class="kv">CASH <b class="${P.cash < 0 ? 'bad' : 'good'}">${money(P.cash)}</b></div>
      <div class="kv">REP ${bar(P.rep, 100, '#40c0ff', 60)} <b>${Math.round(P.rep)}</b></div>
      <div class="kv">SCANDAL ${bar(P.scandal, tune.scandalLicence, '#ff4040', 60)} <b>${Math.round(P.scandal)}</b></div>
      <div class="kv">FANS ${Math.round(share(P.home).player)}%</div>
      <div class="spacer"></div>
      <button class="big" data-act="next">Next day ▸ <small>SPACE</small></button>
      <button class="big hot" data-act="skip">Skip to news ▸▸ <small>N</small></button>
    </div>` : seatTop();
  const nav = S.seat === 'promoter' ? `<div id="nav">${SCREENS.map(([id, n, k]) => `<button class="${UI.screen === id ? 'on' : ''}" data-act="go" data-arg="${id}"><small>${k}</small> ${n}${id === 'office' && S.pending.length ? ' <span class="dot">!</span>' : ''}</button>`).join('')}
      <div class="navfoot"><button data-act="save">Save</button><button data-act="load">Load</button><button data-act="mute">${muted ? 'Unmute' : 'Mute'}</button><button data-act="quit">Quit</button></div></div>` : '';
  let body = '';
  try { body = S.seat === 'promoter' ? (SCREEN_FN[UI.screen] || officeHTML)() : seatHTML(); } catch (e) { body = `<div class="panel bad">Screen error: ${esc(e.message)}</div>`; console.error(e); }
  el.innerHTML = top + nav + `<div id="main" class="${S.seat !== 'promoter' ? 'wide' : ''}">${body}</div>` + modalHTML() + toastHTML();
  if (UI.afterRender) { const f = UI.afterRender; UI.afterRender = null; f(); }
  drawUICanvases();
}
function toast(t) { UI.toast.push({ t, until: performance.now() + 3500 }); }
function toastHTML() { const now = performance.now(); UI.toast = UI.toast.filter(x => x.until > now); return UI.toast.length ? `<div id="toast">${UI.toast.map(x => `<div>${esc(x.t)}</div>`).join('')}</div>` : ''; }

// ================================================================ office
function goals() {
  const g = [];
  const P = S.promo;
  const next = OFFICE[P.office + 1];
  const rt = repTierMax();
  if (!roster().length) g.push(['Now', 'Sign your first wrestlers (Talent tab). Greenhorns work for gas money.']);
  else if (!S.card.matches.length) g.push(['Now', 'Book this week\'s card (Booking tab), or hit Auto-book.']);
  else if (rt < 5) g.push(['Now', `Reach ${venueOf(rt + 1).rep} reputation to run a ${venueOf(rt + 1).name}. (${Math.round(P.rep)} now)`]);
  if (next) g.push(['This year', `Move into a ${next.name} (${money(officeCost(P.office + 1))}): ${next.loop} loop towns, ${next.regions} regions.`]);
  if (!P.alliance && P.rep >= S.alliance.repNeeded - 5) g.push(['This year', `Join the ${S.alliance.name} (rep ${S.alliance.repNeeded}+): protection and World Champion dates.`]);
  const d = dominated().length;
  g.push(['By 1990', `Dominate ${tune.winRegions} regions (≥${tune.winShare}% share). Now: ${d}. ${S.invader.active ? `The ${S.invader.name} is coming.` : `The ${S.invader.name} arrives in ${yearOf(S.invader.start)}.`}`]);
  return g;
}
function officeHTML() {
  const P = S.promo;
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
        ${Object.values(P.tv).some(Boolean) ? '<tr><td>Sat</td><td colspan=4>TV taping airs</td></tr>' : ''}
        </table>
        <div class="row">Week so far: gate ${money(S.week.gate)} · payoffs ${money(S.week.payoffs)} · ${S.week.att.toLocaleString()} paid</div>
      </div>
      ${last ? `<div class="panel"><h3>LAST SHOW — ${esc(last.town)} ${shortDate(last.day)}</h3>
        <div class="row">${last.att}/${last.cap} paid · gate ${money(last.gate)} · net <b class="${last.profit >= 0 ? 'good' : 'bad'}">${money(last.profit)}</b> · rated ${last.rating.toFixed(2)}★</div>
        <button data-act="replay" data-arg="0">Watch the tape</button> <button data-act="showres" data-arg="0">Full results</button></div>` : ''}
    </div>
    <div class="col">
      <div class="panel news"><h3>THE NEWS WIRE</h3>${S.news.slice(0, 40).map(n => `<div class="n ${n.kind}"><span class="nd">${shortDate(n.day)}</span> ${esc(n.text)}</div>`).join('')}</div>
    </div>
  </div>`;
}

// ================================================================ roster
const ROSTER_COLS = [['name', 'Name'], ['align', 'Side'], ['ovr', 'OVR'], ['pop', 'Pop'], ['home', 'Home pop'], ['momentum', 'Mom'], ['morale', 'Mor'], ['fatigue', 'Fat'], ['pay', '$/show'], ['rec', 'W-L-D'], ['star', 'Avg★']];
function rosterVal(w, k) {
  return k === 'ovr' ? ovr(w) : k === 'home' ? (w.regionPop[S.promo.home] || 0) : k === 'pay' ? (w.contract ? w.contract.perShow : 0) : k === 'rec' ? w.record.w - w.record.l : k === 'star' ? avgStars(w) : k === 'name' ? w.name : k === 'align' ? w.align : w[k];
}
function avgStars(w) { return w.ratings.length ? w.ratings.reduce((a, b) => a + b, 0) / w.ratings.length : 0; }
function rosterHTML() {
  const list = roster().slice();
  const k = UI.sort.roster;
  list.sort((a, b) => { const x = rosterVal(a, k), y = rosterVal(b, k); return typeof x === 'string' ? x.localeCompare(y) : y - x; });
  const payroll = list.reduce((s, w) => s + (w.contract ? w.contract.perShow : 0), 0);
  return `<div class="panel"><h3>ROSTER — ${list.length}/${rosterCap()} · payroll ${money(payroll)} per show (if all work) · pay policy:
    <select data-set="payPolicy">${opt('short', 'Short the envelopes (-20%)', S.promo.payPolicy)}${opt('fair', 'Fair payoffs', S.promo.payPolicy)}${opt('generous', 'Generous (+15%)', S.promo.payPolicy)}</select></h3>
  <table class="t sort"><tr>${ROSTER_COLS.map(([id, n]) => `<th data-act="sort" data-arg="${id}" class="${k === id ? 'on' : ''}">${n}</th>`).join('')}<th>Status</th><th>Belts</th><th>Mgr</th></tr>
  ${list.map(w => `<tr><td>${wlink(w.id)}<div class="sub">${esc(gimName(w))} · age ${w.age}</div></td><td>${alignTag(w)}</td><td>${sv(ovr(w))}</td><td>${sv(w.pop)}</td><td>${sv(w.regionPop[S.promo.home] || 0)}</td>
    <td class="${w.momentum >= 0 ? 'good' : 'bad'}">${w.momentum > 0 ? '+' : ''}${Math.round(w.momentum)}</td><td>${sv(w.morale)}</td><td>${bar(w.fatigue, 100, w.fatigue > 70 ? '#f04040' : '#f0a020', 40)}</td>
    <td>${money(w.contract ? w.contract.perShow : 0)}<div class="sub">${w.contract ? Math.max(0, Math.round(w.contract.until / 7)) + 'wk' : ''}</div></td><td>${w.record.w}-${w.record.l}-${w.record.d}</td><td>${avgStars(w).toFixed(2)}</td>
    <td>${status(w)}${w.learning ? `<div class="sub">learning ${esc(moveOf(w.learning.id).name)}</div>` : ''}</td><td>${beltsOf(w).map(b => `<span class="belt" style="background:${b.color}">${b.short}</span>`).join('')}</td><td class="sub">${w.manager ? esc(S.managers[w.manager].name) : ''}</td></tr>`).join('')
    || '<tr><td colspan=14>Nobody. Go to the Talent tab and sign some local boys.</td></tr>'}
  </table></div>`;
}

// ---------------------------------------------------------------- profile (modal)
function profileHTML(id) {
  const w = S.wrestlers[id]; if (!w) return '';
  const mine = w.employer === 'player';
  const learn = mine ? learnable(w).slice(0, 60) : [];
  const fins = w.moves.map(x => moveOf(x.id)).filter(m => m.finisher);
  const emp = w.employer === 'player' ? S.promo.name : w.employer === 'invader' ? S.invader.name : w.employer ? (S.rivals[w.employer] || {}).name : 'Free agent';
  const regions = Object.entries(w.regionPop).filter(([, v]) => v > 1).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([r, v]) => `${S.regions[r] ? S.regions[r].name : r} ${Math.round(v)}`).join(' · ');
  const scout = mine || w.scouted;
  return `<div class="prof">
    <div class="pleft"><canvas class="portrait" data-look="${id}" width="160" height="160"></canvas><canvas class="fullbody" data-body="${id}" width="160" height="200"></canvas></div>
    <div class="pmid">
      <h2>${esc(w.name)} ${alignTag(w)} ${beltsOf(w).map(b => `<span class="belt" style="background:${b.color}">${b.short} CHAMP</span>`).join('')}</h2>
      <div class="sub">${esc(gimName(w))} · ${w.age} yrs · home: ${S.regions[w.region] ? S.regions[w.region].name : w.region} · ${esc(emp)} · "${esc(w.catch || '')}"</div>
      <div class="stats">${STAT_KEYS.map(k => `<div class="st"><span>${STAT_NAMES[k]}</span>${bar(w.stats[k], 100, statCol(w.stats[k]), 110)} ${sv(w.stats[k])}<small>${mine ? Math.round((w.xp[k] || 0) / (6 + w.stats[k] / 6) * 100) + '%' : ''}</small></div>`).join('')}</div>
      <div class="row">OVR ${sv(ovr(w))} · Pop ${sv(w.pop)} · Momentum ${Math.round(w.momentum)} · Heat ${Math.round(w.heat || 0)} · Morale ${sv(w.morale)} · Fatigue ${Math.round(w.fatigue)} · Record ${w.record.w}-${w.record.l}-${w.record.d} · Avg ${avgStars(w).toFixed(2)}★</div>
      <div class="row sub">Drawing power where it counts: ${regions || 'nowhere yet'}</div>
      <h4>BACKSTAGE FILE ${scout ? '' : '(scout him to see — $' + Math.round(25 * inflate(S.day)) + ')'}</h4>
      ${scout ? `<div class="stats small">${HIDDEN_KEYS.map(k => `<div class="st"><span>${{ ego: 'Ego', loyalty: 'Loyalty', pro: 'Professional', drink: 'Booze', drugs: 'Pills/Powder', party: 'Partying', gamble: 'Gambling', temper: 'Temper' }[k]}</span>${bar(w.hidden[k], 100, ['ego', 'drink', 'drugs', 'party', 'gamble', 'temper'].includes(k) ? '#f06040' : '#40c0ff', 90)} ${Math.round(w.hidden[k])}</div>`).join('')}</div>` : `<button data-act="scout" data-arg="${id}">Scout him</button>`}
      ${mine ? `<div class="row">
        <button data-act="turn" data-arg="${id}">Turn ${w.align === 'face' ? 'heel' : 'face'} (on TV)</button>
        <select data-set="manager" data-arg="${id}">${opt('', 'No manager', w.manager || '')}${Object.values(S.managers).filter(m => m.employer === 'player').map(m => opt(m.id, m.name, w.manager || '')).join('')}</select>
        <button data-act="raise" data-arg="${id}">Give a raise (+15%)</button>
        <button data-act="release" data-arg="${id}" class="danger">Release</button></div>` : ''}
    </div>
    <div class="pright">
      <h4>MOVESET (mastery)</h4>
      <div class="moves">${w.moves.map(x => { const m = moveOf(x.id); return `<div class="mv ${x.id === w.finisher ? 'fin' : ''}" title="${esc(m.desc || '')}"><span>${esc(m.name)}</span> <small>${m.cat} T${m.tier}</small> ${bar(x.m, 100, '#80c0ff', 60)}</div>`; }).join('')}</div>
      ${mine ? `<div class="row">Finisher: <select data-set="finisher" data-arg="${id}">${fins.map(m => opt(m.id, m.name, w.finisher)).join('') || opt(w.finisher, moveOf(w.finisher).name, w.finisher)}</select></div>
      <h4>TRAIN A MOVE ${w.learning ? `— learning ${esc(moveOf(w.learning.id).name)} ${Math.round(w.learning.prog / w.learning.need * 100)}%` : ''}</h4>
      ${w.learning ? '' : `<select data-set="learnpick" data-arg="${id}">${opt('', '— pick a move —', UI.learnPick || '')}${learn.map(m => opt(m.id, `${m.name} (${m.cat}, T${m.tier}, ${money(m.tier * 35 * inflate(S.day))})${m.era > yearOf(S.day) ? ' NEW!' : ''}`, UI.learnPick || '')).join('')}</select> <button data-act="learn" data-arg="${id}">Start training</button>
      ${UI.learnPick && MOVE_BY_ID[UI.learnPick] ? `<div class="sub">${esc(MOVE_BY_ID[UI.learnPick].desc || '')} Needs: ${Object.entries(MOVE_BY_ID[UI.learnPick].req || {}).map(([k, v]) => `${STAT_NAMES[k] || k} ${v}`).join(', ') || 'nothing'}. Pop ${MOVE_BY_ID[UI.learnPick].pop}/10, risk ${Math.round((MOVE_BY_ID[UI.learnPick].risk || 0) * 100)}%.</div>` : ''}`}` : ''}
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
  ws.forEach(w => { if (w.injury > 0) out.push(`${w.name} is injured`); else if (w.fatigue > 70) out.push(`${w.name} is gassed`); });
  const A = S.wrestlers[m.a[0]], B = S.wrestlers[m.b[0]];
  if (A && B && A.align === B.align) out.push('Face vs face / heel vs heel: the crowd won\'t know who to cheer');
  if (A && B && m.winner !== 'draw') { const L = m.winner === 'a' ? B : A, Wn = m.winner === 'a' ? A : B; if (L.hidden.ego > 65 && L.pop > Wn.pop + 12) out.push(`${L.name} may refuse to do the job`); }
  if (m.finish === 'timelimit' && ws.some(w => w.stats.stamina < 65)) out.push('Someone will blow up in a broadway');
  if (A && B) { const f = feudOf(A.id, B.id); if (f && f.heat > 50 && FINISHES[m.finish].dirty && (STIPS[m.stip] || {}).blowoff) out.push('Dirty finish on a blowoff: the marks will feel cheated'); }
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
      ${cd ? `<div class="row">Card draw <b>${cd.draw.toFixed(1)}</b> (main event ${cd.main.toFixed(0)}, depth ${cd.depth.toFixed(0)}${cd.feud ? `, feud heat ${Math.round(cd.feud.heat)}` : ''})</div>` : ''}
      <table class="t"><tr><th>Show</th><th>Bldg</th><th>House</th><th>Gate</th><th>Net</th></tr>
      ${(UI.cardMode === 'super' && sc ? [{ e: sc, gm: gateModel(sc, card) }] : loopRows).map(r => { const c = showCosts(r.e, card, r.gm); const net = r.gm.att * r.gm.price * (1 - tune.commissionTax) + r.gm.att * tune.merchPerHead - c.total; return `<tr><td>${DOW[r.e.dow != null ? r.e.dow : r.e.day % 7]} ${esc(r.gm.town.name)}</td><td>${esc(r.gm.venue.name)}</td><td>${r.gm.att}/${r.gm.cap}</td><td>${money(r.gm.att * r.gm.price)}</td><td class="${net >= 0 ? 'good' : 'bad'}">${money(net)}</td></tr>`; }).join('')}
      </table>
      ${cost ? `<div class="sub">Per show: payoffs ${money(cost.payoffs)}, building ${money(cost.rent)}, ring/crew/refs ${money(cost.ring + cost.refs + cost.setup)}, travel ${money(cost.travel)}, promo ${money(cost.promo)}${cost.stipCost ? `, gimmick matches ${money(cost.stipCost)}` : ''}.</div>` : ''}
      <div class="row">Promo budget per show: <input type="range" min="0" max="${Math.max(500, Math.round(S.promo.rep * 60))}" step="10" value="${UI.cardMode === 'super' && sc ? sc.promo : S.promo.promoBudget}" data-set="${UI.cardMode === 'super' ? 'superPromo' : 'promoBudget'}"> ${money(UI.cardMode === 'super' && sc ? sc.promo : S.promo.promoBudget)}</div>
      ${UI.cardMode === 'super' && sc && S.promo.alliance ? `<label><input type="checkbox" data-set="attraction" ${card.attraction ? 'checked' : ''}> Bring in ${esc(S.alliance.champ)} as a special attraction (${money(S.alliance.guarantee * inflate(S.day))} guarantee)</label>` : ''}
    </div>
    <div class="panel"><h3>WHO'S FREE THIS WEEK</h3><div class="chips">${bookable().filter(w => !ids.has(w.id)).sort((a, b) => b.pop - a.pop).map(w => `<span class="chip ${w.align}">${esc(w.name)} <small>${Math.round(w.pop)}${w.injury > 0 ? ' INJ' : ''}</small></span>`).join('') || 'Everyone is booked.'}</div></div>
    <div class="panel"><h3>HOT PROGRAMS</h3>${S.feuds.filter(f => !f.done).sort((a, b) => b.heat - a.heat).slice(0, 6).map(f => `<div class="row">${wlink(f.a)} vs ${wlink(f.b)} ${bar(f.heat, 100, '#ff5030', 80)} ${Math.round(f.heat)} <small>${f.matches} matches</small></div>`).join('') || '<p class="sub">None yet. Angles (beatdowns, run-ins, challenges) or TV build them.</p>'}</div>
  </div></div>`;
}
function matchRow(m, i, n) {
  const sideSel = (sd) => m[sd].map((id, k) => `<select data-set="mw" data-arg="${i}:${sd}:${k}">${wOpts(id)}</select>`).join(' & ');
  const belts = S.belts.filter(b => !!b.tag === (m.type === 'tag'));
  const warn = matchWarnings(m);
  const others = bookable();
  return `<div class="match ${i === n - 1 ? 'main' : ''}">
    <div class="mhead">${i === n - 1 ? 'MAIN EVENT' : i === 0 ? 'OPENER' : 'MATCH ' + (i + 1)} · ${m.type === 'tag' ? 'TAG' : 'SINGLES'}
      <span class="mbtn"><button data-act="mup" data-arg="${i}">▲</button><button data-act="mdown" data-arg="${i}">▼</button><button data-act="mdel" data-arg="${i}" class="danger">✕</button></span></div>
    <div class="mline">${sideSel('a')} <b>vs</b> ${sideSel('b')}</div>
    <div class="mline">
      Winner <select data-set="mf" data-arg="${i}:winner">${opt('a', 'Side A', m.winner)}${opt('b', 'Side B', m.winner)}${opt('draw', 'Draw / no contest', m.winner)}</select>
      Finish <select data-set="mf" data-arg="${i}:finish">${Object.entries(FINISHES).map(([k, f]) => opt(k, f.name, m.finish)).join('')}</select>
      <select data-set="mf" data-arg="${i}:length">${Object.entries(LENGTHS).map(([k, f]) => opt(k, f.name, m.length)).join('')}</select>
    </div>
    <div class="mline">
      Stip <select data-set="mf" data-arg="${i}:stip">${Object.entries(STIPS).map(([k, f]) => opt(k, f.name + (f.cost ? ` ($${f.cost})` : ''), m.stip)).join('')}</select>
      Title <select data-set="mf" data-arg="${i}:belt">${opt('', 'Non-title', m.belt || '')}${belts.map(b => opt(b.id, b.name + (b.holder.length ? '' : ' (vacant)'), m.belt || '')).join('')}</select>
      Angle <select data-set="mf" data-arg="${i}:angle">${Object.entries(ANGLES).map(([k, f]) => opt(k, f.name, m.angle)).join('')}</select>
      ${['save', 'runin'].includes(m.angle) ? `by <select data-set="mf" data-arg="${i}:angleBy">${opt('', '—', m.angleBy || '')}${others.map(w => opt(w.id, w.name, m.angleBy || '')).join('')}</select>` : ''}
    </div>
    <div class="sub">${esc(FINISHES[m.finish].desc)} ${STIPS[m.stip] && STIPS[m.stip].desc ? '· ' + esc(STIPS[m.stip].desc) : ''} ${m.angle !== 'none' ? '· ' + esc(ANGLES[m.angle].desc) : ''}</div>
    ${warn.length ? `<div class="warn">⚠ ${warn.map(esc).join(' · ')}</div>` : ''}
  </div>`;
}

// ================================================================ the loop
function loopHTML() {
  const P = S.promo, cap = OFFICE[P.office].loop;
  const towns = Object.keys(P.open).filter(r => P.open[r]).flatMap(r => S.regions[r].towns.map(t => ({ t, r })));
  const sc = S.supercard;
  const rt = repTierMax();
  return `<div class="grid2">
  <div class="col"><div class="panel"><h3>THE WEEKLY LOOP — ${S.loop.length}/${cap} towns (${OFFICE[P.office].name})</h3>
    <p class="sub">In the territory days the same card ran a different town every night. Each town tires of you if you come back too often. Your reputation allows up to a <b>${esc(venueOf(rt).name)}</b>.</p>
    <table class="t"><tr><th>Day</th><th>Town</th><th>Building</th><th>Ticket</th><th></th></tr>
    ${S.loop.map((e, i) => { const town = townOf(e.town); const maxT = Math.min(town.maxTier, rt); return `<tr>
      <td><select data-set="lf" data-arg="${i}:dow">${DOW_LONG.map((d, k) => opt(k, d, e.dow)).join('')}</select></td>
      <td><select data-set="lf" data-arg="${i}:town">${towns.map(x => opt(x.t.id, `${x.t.name} (${S.regions[x.r].name}, pop ${Math.round(x.t.pop / 1000)}k)`, e.town)).join('')}</select></td>
      <td><select data-set="lf" data-arg="${i}:tier">${[0, 1, 2, 3, 4, 5].filter(k => k <= maxT).map(k => opt(k, `${venueOf(k).name} (${venueOf(k).cap})`, Math.min(e.tier, maxT))).join('')}</select></td>
      <td>$<input type="number" min="1" max="60" step="0.5" value="${e.price}" data-set="lf" data-arg="${i}:price" style="width:60px"></td>
      <td><button data-act="ldel" data-arg="${i}" class="danger">✕</button></td></tr>`; }).join('')}
    </table>
    ${S.loop.length < cap ? '<button data-act="ladd">+ Add a town to the loop</button>' : '<p class="sub">Upgrade the office (Ledger tab) to run more towns.</p>'}
    <h4>Building notes</h4>${[0, 1, 2, 3, 4, 5].map(k => { const v = venueOf(k); return `<div class="sub"><b>${esc(v.name)}</b> — holds ${v.cap}, rent ${money(v.rent * inflate(S.day))}, tickets $${v.ticket[0]}-${v.ticket[1]}, rep ${v.rep}. ${esc(v.note)}</div>`; }).join('')}
  </div></div>
  <div class="col"><div class="panel"><h3>★ SUPERCARD</h3>
    ${sc ? `<p>${esc(townOf(sc.town).name)} ${esc(venueOf(Math.min(sc.tier, rt)).name)} on ${dateStr(sc.day)} — tickets $${sc.price}, promo ${money(sc.promo)}.</p>
      <button data-act="cardmode" data-arg="super">Book the supercard</button> <button data-act="scdel" class="danger">Cancel it</button>`
      : `<p class="sub">A once-a-month blowout in your biggest building: the hottest feuds blown off in cages, belts on the line, triple the advertising. It replaces any loop show that night.</p>
      Town <select data-set="scpick" data-arg="town">${towns.map(x => opt(x.t.id, x.t.name, UI.scTown || '')).join('')}</select>
      in <select data-set="scpick" data-arg="days">${[14, 21, 28, 35, 42].map(d => opt(d, d + ' days', UI.scDays || 21)).join('')}</select>
      <button data-act="scnew">Announce it</button>`}
  </div></div></div>`;
}

// ================================================================ TV
function tvHTML() {
  const P = S.promo; const tv = S.card.tv;
  const open = Object.keys(P.open).filter(r => P.open[r]);
  return `<div class="grid2"><div class="col"><div class="panel"><h3>TELEVISION</h3>
    <p class="sub">Saturday-morning studio wrestling is the commercial for your house shows. TV grows fans in its region every week and makes featured wrestlers famous. Needs a Storefront Office or better.</p>
    <table class="t"><tr><th>Region</th><th>TV market</th><th>Weekly cost</th><th>Status</th><th></th></tr>
    ${open.map(r => `<tr><td>${esc(S.regions[r].name)}</td><td>${S.regions[r].tvMarket}/10</td><td>${money(tvCost(r))}</td><td>${P.tv[r] ? '<span class="good">ON THE AIR</span>' : '—'}${S.invader.regions && S.invader.regions.includes(r) ? ' <span class="bad">invader has TV here</span>' : ''}</td>
      <td>${P.tv[r] ? `<button data-act="tvoff" data-arg="${r}" class="danger">Drop</button>` : `<button data-act="tvon" data-arg="${r}" ${P.office < 1 ? 'disabled' : ''}>Buy the slot</button>`}</td></tr>`).join('')}</table>
  </div></div>
  <div class="col"><div class="panel"><h3>THIS SATURDAY'S TAPING</h3>
    Feature <select data-set="tvf" data-arg="0">${wOpts(tv.feature[0] || '')}</select> and <select data-set="tvf" data-arg="1">${wOpts(tv.feature[1] || '')}</select>
    <div class="row">Segment <select data-set="tvangle">${opt('promo', 'Dueling promos (safe)', tv.angle)}${opt('interview', 'Sit-down interview', tv.angle)}${opt('contract', 'Contract signing (table spot)', tv.angle)}${opt('attack', 'Sneak attack (big heat, injury risk)', tv.angle)}</select></div>
    <p class="sub">Two featured wrestlers on opposite sides start or heat up a program. Charisma does the work here.</p>
  </div></div></div>`;
}

// ================================================================ territories
function territoryHTML() {
  const P = S.promo;
  const nOpen = Object.values(P.open).filter(Boolean).length;
  return `<div class="grid2 wideR"><div class="col"><div class="panel"><canvas id="mapc" width="560" height="340"></canvas>
    <div class="sub">● you &nbsp; ● rival &nbsp; ● ${esc(S.invader.name)} · Invader strength ${Math.round(S.invader.strength)} ${S.invader.active ? '(AT WAR)' : `(arrives ${yearOf(S.invader.start)})`}</div></div></div>
  <div class="col"><div class="panel"><h3>THE TERRITORIES — you run ${nOpen}/${OFFICE[P.office].regions}</h3>
  <table class="t"><tr><th>Region</th><th>Market share</th><th>Rival</th><th>Taste</th><th></th></tr>
  ${regionIds().map(r => { const R = S.regions[r], sh = share(r), rv = R.rivalId && S.rivals[R.rivalId]; const cost = expandCost(r);
    return `<tr class="${r === P.home ? 'home' : ''}"><td><b>${esc(R.name)}</b><div class="sub">${esc(R.states)}</div></td>
    <td><span class="share"><i style="width:${sh.player}%;background:${P.color}"></i><i style="width:${sh.rival}%;background:${rv ? rv.color : '#888'}"></i><i style="width:${sh.invader}%;background:${S.invader.color}"></i></span>
      <div class="sub">you ${Math.round(sh.player)}% · them ${Math.round(sh.rival)}% · ${S.invader.short || 'inv'} ${Math.round(sh.invader)}%</div></td>
    <td>${rv ? `${esc(rv.name)}<div class="sub">${rv.alive ? `${esc(rv.owner)} · str ${Math.round(rv.strength)}` : 'CLOSED'}</div>` : '—'}</td>
    <td class="sub">${Object.entries(R.taste).filter(([, v]) => v >= 1.2).map(([k]) => k).join(', ') || 'balanced'}</td>
    <td>${P.open[r] ? '<span class="good">OPEN</span>' : `<button data-act="expand" data-arg="${r}" ${nOpen >= OFFICE[P.office].regions ? 'disabled' : ''}>Open (${money(cost)})</button>`}</td></tr>`; }).join('')}
  </table><p class="sub">${esc((S.regions[UI.mapSel || P.home] || {}).culture || '')}</p></div></div></div>`;
}
function expandCost(r) { return Math.round((1500 + regionMiles(S.promo.home, r) * 3 + S.regions[r].market * 400) * inflate(S.day)); }

// ================================================================ talent
function talentHTML() {
  const f = UI.talentFilter;
  let list = f.who === 'free' ? freeAgents() : Object.values(S.wrestlers).filter(w => w.employer && w.employer !== 'player' && !w.retired);
  if (f.region !== 'all') list = list.filter(w => w.region === f.region);
  if (f.q) list = list.filter(w => w.name.toLowerCase().includes(f.q.toLowerCase()) || gimName(w).toLowerCase().includes(f.q.toLowerCase()));
  list.sort((a, b) => b.pop - a.pop || ovr(b) - ovr(a));
  return `<div class="panel"><h3>TALENT — ${f.who === 'free' ? 'free agents' : 'working for other promotions'}
    <select data-set="tf" data-arg="who">${opt('free', 'Free agents', f.who)}${opt('others', 'Other promotions (raid)', f.who)}</select>
    <select data-set="tf" data-arg="region">${opt('all', 'All regions', f.region)}${regionIds().map(r => opt(r, S.regions[r].name, f.region)).join('')}</select>
    <input placeholder="search name/gimmick" value="${esc(f.q)}" data-set="tf" data-arg="q"></h3>
  <table class="t"><tr><th>Name</th><th>Side</th><th>OVR</th><th>Pop</th><th>Str/Agi/Tec/Brw</th><th>Cha/Psy</th><th>Age</th><th>Asks</th><th>Where</th><th></th></tr>
  ${list.slice(0, 80).map(w => { const ask = askingPrice(w) * (f.who === 'free' ? 1 : 1.4); return `<tr><td>${wlink(w.id)}<div class="sub">${esc(gimName(w))}</div></td><td>${alignTag(w)}</td><td>${sv(ovr(w))}</td><td>${sv(w.pop)}</td>
    <td>${sv(w.stats.str)}/${sv(w.stats.agi)}/${sv(w.stats.tech)}/${sv(w.stats.brawl)}</td><td>${sv(w.stats.charisma)}/${sv(w.stats.psychology)}</td><td>${w.age}</td><td>${money(ask)}</td>
    <td class="sub">${S.regions[w.region] ? esc(S.regions[w.region].name) : ''}${w.employer ? '<br>' + esc(w.employer === 'invader' ? S.invader.name : (S.rivals[w.employer] || {}).name || '') : ''}</td>
    <td><button data-act="offer" data-arg="${w.id}">${f.who === 'free' ? 'Offer' : 'Raid'}</button></td></tr>`; }).join('') || '<tr><td colspan=10>Nobody fits.</td></tr>'}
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

// ================================================================ titles, feuds, managers
function titlesHTML() {
  return `<div class="grid2"><div class="col"><div class="panel"><h3>CHAMPIONSHIPS</h3>
    ${S.belts.map(b => `<div class="beltrow"><canvas class="beltc" data-belt="${b.id}" width="150" height="40"></canvas>
      <div><b>${esc(b.name)}</b> — ${b.holder.length ? b.holder.map(wlink).join(' & ') : '<span class="warn">VACANT</span> (book it as a title match; the winner takes it)'}
      <div class="sub">Prestige ${bar(b.prestige, 100, b.color, 80)} ${Math.round(b.prestige)} · ${b.history.length} reigns${b.needsTV ? ' · defended best with TV' : ''}</div>
      <div class="sub">${b.history.slice(0, 5).map(h => `${shortDate(h.day)} ${h.holder.map(wName).join(' & ')} (${esc(h.town)})`).join(' · ')}</div></div></div>`).join('')}
  </div>
  <div class="panel"><h3>MANAGERS</h3>${Object.values(S.managers).map(m => `<div class="row"><b>${esc(m.name)}</b> ${m.align === 'heel' ? '<span class="tag heel">HEEL</span>' : '<span class="tag face">FACE</span>'} Cha ${m.charisma} · Cheat ${m.cheat} · ${money(m.pay * inflate(S.day))}/show
    ${m.employer === 'player' ? `<button data-act="mgrfire" data-arg="${m.id}" class="danger">Let go</button>` : m.employer ? '<span class="sub">elsewhere</span>' : `<button data-act="mgrhire" data-arg="${m.id}">Hire</button>`}<div class="sub">${esc(m.desc)}</div></div>`).join('')}
    <p class="sub">A manager at ringside adds charisma to promos, cheats for heels (interference finishes), and gets a heel more heat. Assign one from a wrestler's profile.</p></div></div>
  <div class="col"><div class="panel"><h3>PROGRAMS (FEUDS)</h3>
    <div class="row">Start a program: <select data-set="feudpick" data-arg="0">${wOpts(UI.feudA || '')}</select> vs <select data-set="feudpick" data-arg="1">${wOpts(UI.feudB || '')}</select> <button data-act="newfeud">Start (TV angle)</button></div>
    <table class="t"><tr><th>Program</th><th>Heat</th><th>Matches</th><th>Since</th></tr>
    ${S.feuds.slice().reverse().map(f => `<tr class="${f.done ? 'done' : ''}"><td>${wlink(f.a)} vs ${wlink(f.b)}</td><td>${bar(f.heat, 100, '#ff5030', 90)} ${Math.round(f.heat)}</td><td>${f.matches}</td><td>${shortDate(f.start)}${f.done ? ' — over' : ''}</td></tr>`).join('') || '<tr><td colspan=4>No programs yet.</td></tr>'}
    </table><p class="sub">Heat builds with angles, TV and dirty finishes; decays every day. Blow it off with a clean finish in a cage, loser-leaves-town or mask-vs-hair match when it is red hot. Run it more than ~6 times and the crowd tires.</p></div></div></div>`;
}

// ================================================================ ledger & upgrades
function ledgerHTML() {
  const P = S.promo;
  const nxt = P.office + 1 < OFFICE.length ? OFFICE[P.office + 1] : null;
  return `<div class="grid2"><div class="col"><div class="panel"><h3>THE BOOKS</h3><canvas id="chartc" width="560" height="170"></canvas>
    <div class="sub">Each bar: one show's net (green profit, red loss). Line: paid attendance.</div>
    <table class="t small"><tr><th>Date</th><th>What</th><th>Amount</th></tr>${S.ledger.slice(0, 40).map(l => `<tr><td>${shortDate(l.day)}</td><td>${esc(l.note)}</td><td class="${l.amt >= 0 ? 'good' : 'bad'}">${money(l.amt)}</td></tr>`).join('')}</table></div></div>
  <div class="col"><div class="panel"><h3>INVEST IN THE COMPANY</h3>
    <div class="row">Office: <b>${OFFICE[P.office].name}</b> (loop ${OFFICE[P.office].loop}, regions ${OFFICE[P.office].regions}, roster ${rosterCap()}, rent ${money(OFFICE[P.office].rent() * inflate(S.day))}/mo)
      ${nxt ? `<button data-act="office">Move to ${nxt.name} — ${money(officeCost(P.office + 1))}</button>` : ''}</div>
    <div class="row">Ring & truck: ${P.ownRing ? '<b>owned</b>' : `renting at ${money(tune.ringRental)}/show <button data-act="ring">Buy one — ${money(tune.ringBuyCost)}</button>`}</div>
    <div class="row">Wrestling school: ${P.school ? '<b>open</b> — two graduates a month, greenhorns learn faster' : `<button data-act="school" ${P.office < 1 ? 'disabled' : ''}>Open one — ${money(2000 * inflate(S.day))}</button>`}</div>
    <div class="row">Referees: ${P.refs} <button data-act="refs">Hire another (crowd control, fewer riots)</button></div>
    <div class="row">${esc(S.alliance.name)}: ${P.alliance ? `<b>member</b> <button data-act="alliance" class="danger">Quit</button>` : `<button data-act="alliance" ${P.rep < S.alliance.repNeeded ? 'disabled' : ''}>Apply (rep ${S.alliance.repNeeded}+, dues ${money((S.alliance.byTier[repTierMax()] || 100) * inflate(S.day))}/mo)</button>`}
      <div class="sub">${esc(S.alliance.benefits.slice(0, 3).join(' · '))}</div></div>
  </div>
  <div class="panel"><h3>RECORDS</h3><div class="row">Shows ${S.stats.shows} · total paid ${S.stats.attendance.toLocaleString()} · best gate ${money(S.stats.bestGate)} · best card ${S.stats.bestRating.toFixed(2)}★ ${S.stats.bestShow ? '(' + esc(S.stats.bestShow) + ')' : ''}</div></div></div></div>`;
}

// ================================================================ almanac
function almanacHTML() {
  const H = window.HISTORY || {};
  const seen = (H.timeline || []).filter((t, i) => S.timelineDone[i]);
  return `<div class="grid2"><div class="col"><div class="panel"><h3>THE CARNY DICTIONARY</h3>${(H.glossary || []).map(g => `<div class="row"><b>${esc(g.term)}</b> — ${esc(g.def)}</div>`).join('')}</div></div>
  <div class="col"><div class="panel"><h3>THE DECADE SO FAR</h3>${seen.map(t => `<div class="row"><span class="nd">${esc(t.date)}</span> <b>${esc(t.title)}</b> — ${esc(t.text)}</div>`).join('') || '<p class="sub">History is still being written.</p>'}</div>
  <div class="panel"><h3>MOVE ENCYCLOPEDIA</h3><div class="sub">${(window.MOVES || []).length} moves known to the business.</div>
  ${(window.MOVES || []).slice().sort((a, b) => a.era - b.era || a.name.localeCompare(b.name)).map(m => `<div class="row"><b>${esc(m.name)}</b> <small>${m.cat} · T${m.tier} · ${m.era}${m.finisher ? ' · finisher' : ''}</small> — ${esc(m.desc || '')}</div>`).join('')}</div></div></div>`;
}

const SCREEN_FN = { office: officeHTML, roster: rosterHTML, booking: bookingHTML, loop: loopHTML, tv: tvHTML, territory: territoryHTML, talent: talentHTML, titles: titlesHTML, ledger: ledgerHTML, almanac: almanacHTML };

// ================================================================ modals
function modalHTML() {
  const md = UI.modal; if (!md) return '';
  let inner = '';
  if (md.kind === 'prof') inner = profileHTML(md.id) + '<div class="mfoot"><button data-act="close">Close (Esc)</button></div>';
  if (md.kind === 'offer') inner = offerHTML(md.id);
  if (md.kind === 'event') { const e = S.pending[0]; if (!e) { UI.modal = null; return ''; }
    const w = e.w && S.wrestlers[e.w];
    inner = `<div class="evt">${w ? `<canvas class="portrait" data-look="${e.w}" width="120" height="120"></canvas>` : ''}<div><h2>${esc(fillText(e.title, e))}</h2><p>${esc(fillText(e.text, e))}</p>
      ${e.choices.map((c, i) => `<button class="big choice" data-act="choose" data-arg="${i}">${i + 1}. ${esc(fillText(c.label, e))}</button>`).join('')}</div></div>`; }
  if (md.kind === 'result') inner = md.html + '<div class="mfoot"><button class="big" data-act="close">OK</button></div>';
  if (md.kind === 'shownight') inner = showNightHTML(md.show);
  if (md.kind === 'showres') inner = showResultsHTML(md.show) + '<div class="mfoot"><button class="big" data-act="close">OK</button></div>';
  return `<div id="modalbg"><div class="modal ${md.kind}">${inner}</div></div>`;
}
function showNightHTML(sh) {
  return `<div class="shownight"><canvas id="posterc" width="360" height="460"></canvas><div>
    <h2>${sh.super ? '★ SUPERCARD ★ ' : ''}SHOW NIGHT — ${esc(sh.town)}</h2>
    <div class="sub">${esc(sh.venue)} · ${dateStr(sh.day)}</div>
    <p>The house is in: <b>${sh.att.toLocaleString()}</b> of ${sh.cap.toLocaleString()} at $${sh.price}${sh.att >= sh.cap ? ' — <b class="good">SOLD OUT!</b>' : ''}</p>
    ${sh.results.map((r, i) => `<div class="row">${i === sh.results.length - 1 ? '<b>MAIN:</b> ' : ''}${r.m.a.map(wName).join(' & ')} vs ${r.m.b.map(wName).join(' & ')}${r.m.belt ? ' (title)' : ''}</div>`).join('')}
    <div class="row"><button class="big hot" data-act="watch" data-arg="main">Watch the main event</button>
    <button class="big" data-act="watch" data-arg="all">Watch the whole card</button>
    <button class="big" data-act="watch" data-arg="none">Results only</button></div>
    <p class="sub">Tip: SPACE skips a spot, F fast-forwards, S jumps to the results.</p></div></div>`;
}
function showResultsHTML(sh) {
  const c = sh.costs;
  return `<h2>${esc(sh.town)} — ${esc(sh.venue)}, ${shortDate(sh.day)}</h2>
  <table class="t"><tr><th>Match</th><th>Result</th><th>Rating</th><th>Crowd</th></tr>
  ${sh.results.map(r => `<tr><td>${r.m.a.map(wName).join(' & ')} vs ${r.m.b.map(wName).join(' & ')}${r.m.stip !== 'none' ? ` <small>(${STIPS[r.m.stip].name})</small>` : ''}${r.m.belt ? ' <small>TITLE</small>' : ''}</td>
    <td>${r.res.winners.length ? r.res.winners.map(wName).join(' & ') + ' def.' : 'No contest'} — ${FINISHES[r.res.finish].name}, ${r.res.minutes}:00${r.res.notes.length ? `<div class="sub bad">${esc(r.res.notes.join(' · '))}</div>` : ''}</td>
    <td><b style="color:#ffd040">${r.res.stars.toFixed(2)}★</b></td><td>${Math.round(r.res.crowd * 100)}%</td></tr>`).join('')}</table>
  <div class="grid2"><div><h4>MONEY</h4><table class="t small">
    <tr><td>Gate (${sh.att} × $${sh.price})</td><td class="good">${money(sh.gate)}</td></tr><tr><td>Programs, photos</td><td class="good">${money(sh.merch)}</td></tr>
    <tr><td>Commission tax</td><td class="bad">${money(-sh.tax)}</td></tr><tr><td>Payoffs${c.pol !== 1 ? ` (×${c.pol.toFixed(2)})` : ''}</td><td class="bad">${money(-c.payoffs - c.mgrs)}</td></tr>
    <tr><td>Building</td><td class="bad">${money(-c.rent)}</td></tr><tr><td>Ring, crew, refs, setup</td><td class="bad">${money(-c.ring - c.refs - c.setup - c.stipCost)}</td></tr>
    <tr><td>Travel</td><td class="bad">${money(-c.travel)}</td></tr><tr><td>Advertising${c.attraction ? ' & attraction' : ''}</td><td class="bad">${money(-c.promo - c.attraction)}</td></tr>
    <tr><td><b>NET</b></td><td class="${sh.profit >= 0 ? 'good' : 'bad'}"><b>${money(sh.profit)}</b></td></tr></table></div>
  <div><h4>THE NIGHT</h4><div class="row">Card rating <b style="color:#ffd040">${sh.rating.toFixed(2)}★</b> · crowd ${Math.round(sh.crowd * 100)}%</div>${sh.notes.map(n => `<div class="row warn">${esc(n)}</div>`).join('')}${sh.opp ? `<div class="row bad">Opposition: ${esc(sh.opp)}</div>` : ''}</div></div>`;
}

// ================================================================ setup screen
function setupHTML() {
  const st = UI.setup;
  return `<div id="setup"><h1>NEW CAREER — 1981</h1>
    <div class="grid2"><div class="col panel">
      <h3>1. YOUR SEAT</h3>
      ${[['promoter', 'PROMOTER', 'Run the company. Backyard to arena. Book the cards, sign the talent, count the gate. (Full depth)'],
        ['wrestler', 'WRESTLER', 'Lace up the boots in someone else\'s territory. Train, work, climb to the title. (Early version)'],
        ['manager', 'MANAGER', 'Cane, mouth and a stable of clients. Interfere, cut promos, take your 15%. (Early version)']].map(([id, n, d]) =>
        `<button class="seat ${st.seat === id ? 'on' : ''}" data-act="seat" data-arg="${id}"><b>${n}</b><small>${d}</small></button>`).join('')}
      <h3>2. NAME</h3><input id="pname" value="${esc(st.seat === 'promoter' ? st.name : st.wname)}" data-set="setupname" maxlength="40" style="width:95%">
      ${st.seat === 'promoter' ? `<h3>3. COLOURS</h3>${['#e8b020', '#e04030', '#30a0f0', '#40d070', '#c050e0', '#f07020'].map(c => `<button class="swatch ${st.color === c ? 'on' : ''}" style="background:${c}" data-act="color" data-arg="${c}"></button>`).join('')}` : ''}
    </div><div class="col panel"><h3>${st.seat === 'promoter' ? '4' : '3'}. HOME TERRITORY</h3>
      <canvas id="setupmap" width="540" height="300"></canvas>
      <select data-set="setupregion">${regionIdsData().map(r => opt(r.id, `${r.name} — ${r.states}`, st.region)).join('')}</select>
      <p class="sub">${esc((REGION_DATA[st.region] || {}).culture || '')}</p>
      <p class="sub">Rival: <b>${esc(((REGION_DATA[st.region] || {}).rival || {}).name || '')}</b> run by ${esc(((REGION_DATA[st.region] || {}).rival || {}).owner || '')}.</p>
      <button class="big hot" data-act="begin">BEGIN — ENTER</button></div></div></div>`;
}
function regionIdsData() { return ((window.HISTORY && HISTORY.regions) || []); }

// ================================================================ the other seats' screens (thin stand-ins)
function seatTop() {
  const me = S.me && S.wrestlers[S.me];
  return `<div id="top"><div class="promo">${S.seat === 'wrestler' ? esc(me.name) : esc(S.mgr.name)}</div><div class="date">${dateStr(S.day)}</div>
    <div class="kv">${S.seat === 'wrestler' ? `PAY ${money(me.contract.perShow)}/show · BANK <b>${money(S.promo.cash)}</b>` : `CASH <b>${money(S.mgr.cash)}</b>`}</div>
    <div class="kv">Working for ${esc(S.promo.name)}</div><div class="spacer"></div>
    <button class="big" data-act="next">Next day ▸ <small>SPACE</small></button><button class="big hot" data-act="skip">Skip to Saturday ▸▸ <small>N</small></button>
    <button data-act="save">Save</button><button data-act="quit">Quit</button></div>`;
}
function seatHTML() {
  if (S.seat === 'wrestler') {
    const me = S.wrestlers[S.me];
    return `<div class="panel">${profileHTML(S.me)}</div><div class="grid2"><div class="col">
      <div class="panel"><h3>SATURDAY NIGHT APPROACH</h3>${[['safe', 'Work safe', 'Protect yourself and your opponent. Steady.'], ['stiff', 'Work stiff', 'Potatoes and receipts. Looks real; the office hates it.'], ['showboat', 'Showboat', 'Play to the crowd. Pop up, results down.'], ['highrisk', 'High-risk', 'Fly off the top. Big pop, big botch risk.'], ['cheat', 'Cheat to win', 'Tights, ropes, eye rakes. You become a heel.']].map(([id, n, d]) => `<button class="seat ${(S.flags.approach || 'safe') === id ? 'on' : ''}" data-act="approach" data-arg="${id}"><b>${n}</b><small>${d}</small></button>`).join('')}
      <p class="sub">Get your popularity over 60 with momentum over 15 and the office gives you a title shot. Win it to win the game.</p></div></div>
      <div class="col"><div class="panel"><h3>DAILY GRIND — today: ${esc(S.flags.today || 'rest')}</h3>${[['gym', 'Hit the gym (+Str/Stamina, fatigue)'], ['ring', 'Ring training (+Tech/Agi/Psych, $10)'], ['promo', 'Practice promos in the mirror (+Charisma)'], ['party', 'Party with the boys (+Morale, vices...)'], ['rest', 'Rest (heal, recover)']].map(([id, n]) => `<button class="seat ${(S.flags.today || 'rest') === id ? 'on' : ''}" data-act="today" data-arg="${id}"><b>${n}</b></button>`).join('')}</div>
      <div class="panel news"><h3>NEWS</h3>${S.news.slice(0, 25).map(n => `<div class="n ${n.kind}"><span class="nd">${shortDate(n.day)}</span> ${esc(n.text)}</div>`).join('')}</div></div></div>`;
  }
  const M = S.mgr;
  const avail = Object.values(S.wrestlers).filter(w => w.employer === S.regions[S.promo.home || Object.keys(S.regions)[0]].rivalId && !M.clients.includes(w.id)).sort((a, b) => b.pop - a.pop).slice(0, 12);
  return `<div class="grid2"><div class="col"><div class="panel"><h3>YOUR STABLE (${M.clients.length}/3) — you take 15% of their payoffs</h3>
    ${M.clients.map(id => { const w = S.wrestlers[id]; return `<div class="row">${wlink(id)} ${alignTag(w)} Pop ${sv(w.pop)} Mom ${Math.round(w.momentum)} · Plan <select data-set="plan" data-arg="${id}">${opt('ringside', 'Ringside support', (S.flags.plan || {})[id] || 'ringside')}${opt('interfere', 'Interfere (cheat)', (S.flags.plan || {})[id] || 'ringside')}${opt('promo', 'Cut a promo for him', (S.flags.plan || {})[id] || 'ringside')}</select> <button data-act="drop" data-arg="${id}" class="danger">Drop</button></div>`; }).join('') || '<p>No clients yet. Sign one from the list.</p>'}
    <p class="sub">Get a client a title shot (pop 55+, momentum 12+) and win it to win the game.</p></div>
    <div class="panel"><h3>WRESTLERS LOOKING FOR A MOUTHPIECE</h3>${avail.map(w => `<div class="row">${wlink(w.id)} ${alignTag(w)} Pop ${sv(w.pop)} OVR ${sv(ovr(w))} Cha ${sv(w.stats.charisma)} ${M.clients.length < 3 ? `<button data-act="client" data-arg="${w.id}">Pitch him</button>` : ''}</div>`).join('')}</div></div>
    <div class="col"><div class="panel news"><h3>NEWS</h3>${S.news.slice(0, 30).map(n => `<div class="n ${n.kind}"><span class="nd">${shortDate(n.day)}</span> ${esc(n.text)}</div>`).join('')}</div></div></div>`;
}

// ================================================================ canvases inside the DOM
function drawUICanvases() {
  if (!window.SPRITES) return;
  document.querySelectorAll('canvas[data-look]').forEach(c => { const w = S.wrestlers[c.dataset.look]; if (!w) return; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.fillStyle = '#1a1030'; g.fillRect(0, 0, c.width, c.height); SPRITES.portrait(g, w.look, 0, 0, c.width, w.morale < 35 ? 'angry' : w.momentum > 10 ? 'smug' : 'neutral'); });
  document.querySelectorAll('canvas[data-body]').forEach(c => { const w = S.wrestlers[c.dataset.body]; if (!w) return; const g = c.getContext('2d'); g.fillStyle = '#20183a'; g.fillRect(0, 0, c.width, c.height); SPRITES.wrestler(g, w.look, 'taunt', c.width / 2, c.height - 12, 1.6, 1, 0); });
  document.querySelectorAll('canvas[data-belt]').forEach(c => { const b = S.belts.find(x => x.id === c.dataset.belt); const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); if (SPRITES.belt) SPRITES.belt(g, 5, 4, 140, b.color); });
  const mc = document.getElementById('mapc'); if (mc && SPRITES.map) drawMap(mc, UI.mapSel);
  const sm = document.getElementById('setupmap'); if (sm && SPRITES.map) drawSetupMap(sm);
  const cc = document.getElementById('chartc'); if (cc) drawChart(cc);
  const pc = document.getElementById('posterc'); if (pc && UI.modal && UI.modal.show && SPRITES.poster) {
    const sh = UI.modal.show;
    SPRITES.poster(pc.getContext('2d'), 0, 0, pc.width, pc.height, { promo: S.promo.name, venue: sh.venue, town: sh.town, date: shortDate(sh.day),
      matches: sh.results.slice().reverse().map(r => ({ a: { name: wName(r.m.a[0]), look: S.wrestlers[r.m.a[0]].look }, b: { name: wName(r.m.b[0]), look: S.wrestlers[r.m.b[0]].look }, title: r.m.belt ? (S.belts.find(b => b.id === r.m.belt) || {}).name : null })) });
  }
}
function drawMap(c, sel) {
  const g = c.getContext('2d');
  const regs = regionIds().map(r => { const R = S.regions[r]; const sh = share(r); const rv = R.rivalId && S.rivals[R.rivalId];
    const top = sh.player >= sh.rival && sh.player >= sh.invader ? S.promo.color : sh.invader >= sh.rival ? S.invader.color : (rv && rv.alive ? rv.color : '#777');
    return Object.assign({}, R, { ownerColor: top }); });
  SPRITES.map(g, 0, 0, c.width, c.height, regs, sel || S.promo.home);
}
function drawSetupMap(c) { const g = c.getContext('2d'); SPRITES.map(g, 0, 0, c.width, c.height, regionIdsData().map(r => Object.assign({}, r, { ownerColor: r.id === UI.setup.region ? UI.setup.color : (r.rival || {}).color || '#888' })), UI.setup.region); }
function drawChart(c) {
  const g = c.getContext('2d'), h = S.history.slice(-60);
  g.fillStyle = '#0c0a18'; g.fillRect(0, 0, c.width, c.height);
  if (!h.length) { g.fillStyle = '#888'; g.font = '14px monospace'; g.fillText('No shows yet.', 20, 30); return; }
  const mx = Math.max(100, ...h.map(x => Math.abs(x.profit))), ma = Math.max(50, ...h.map(x => x.att));
  const bw = c.width / h.length, mid = c.height / 2;
  h.forEach((x, i) => { const hh = x.profit / mx * (mid - 10); g.fillStyle = x.profit >= 0 ? '#30c060' : '#e04040'; g.fillRect(i * bw + 1, hh >= 0 ? mid - hh : mid, Math.max(1, bw - 2), Math.abs(hh)); });
  g.strokeStyle = '#ffd040'; g.lineWidth = 2; g.beginPath(); h.forEach((x, i) => { const y = c.height - 6 - x.att / ma * (c.height - 20); i ? g.lineTo(i * bw + bw / 2, y) : g.moveTo(i * bw + bw / 2, y); }); g.stroke();
  g.strokeStyle = '#555'; g.beginPath(); g.moveTo(0, mid); g.lineTo(c.width, mid); g.stroke();
}
