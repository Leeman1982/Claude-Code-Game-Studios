// PROTOTYPE - NOT FOR PRODUCTION
// Plays promoter careers without graphics, to check the money before changing a number in config.js.
//   node balance/probe.js . 365 0 19 novice,listens,sensible [knob=value ...] | node balance/summary.js
// (game folder, days, first seed, last seed, players, config overrides). The players: novice = default settings and
// coin-flip choices; listens = the same, but follows the office's hints; sensible = reads the numbers every week;
// reckless = always takes the most cash. Seeds walk through the ten home regions.
const vm=require('vm'),fs=require('fs'),dir=process.argv[2],DAYS=+process.argv[3],s0=+process.argv[4],s1=+process.argv[5],pols=process.argv[6].split(','),ov=process.argv.slice(7).map(x=>x.split('='));
const files=['config.js','data/history.js','data/territory.js','data/underworld.js','data/moves.js','data/gimmicks.js','data/cast.js','data/events.js','game/world.js','game/match.js','game/business.js','game/underworld.js','game/national.js','game/career.js'].map(f=>[f,fs.readFileSync(dir+'/'+f,'utf8')]);
const REG=['midsouth','georgia','midatlantic','florida','texas','memphis','midwest','pacnw','central','northeast'];
const bot=`
var seed=SD; function rng(){seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^(seed>>>15),seed|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;}
var tune=new Proxy({},{get:(_,k)=>{ if(!CONFIG[k]) throw new Error('no config '+k); return CONFIG[k].value; }});
var seedB=SD*7+1; function br(){seedB=(seedB*1103515245+12345)&0x7fffffff;return seedB/0x7fffffff;} // the player's own coin, apart from the game's
OV.forEach(([k,v])=>{ if(!CONFIG[k]) throw new Error('cfg '+k); CONFIG[k].value=+v; });
indexData(); newGame({seat:'promoter',region:REGION,name:'Test'});
var cat={},R={seed:SD,region:REGION,pol:POL,low:S.promo.cash,cash:{},rep:{},tier:{},first:null,shows:0,lossShows:0};
var inShow=0; {const _s=spend,_e=earn; spend=function(a,c,n){const k=/^Payoffs|^Managers/.test(n)?'payoffs':/^Building/.test(n)?'rent':/^Ring, crew/.test(n)?'ring':/^Gas/.test(n)?'travel':/^Posters/.test(n)?'ads':/commission tax/.test(n)?'tax':/dues/.test(n)?'dues':/IRS/.test(n)?'irs':/Office rent/.test(n)?'office':/^BOT/.test(n)?'invest':/Riot|fine/.test(n)?'fines':'events';cat[k]=(cat[k]||0)-a;return _s(a,c,n);}; earn=function(a,c,n){const k=/^Gate/.test(n)?'gate':/^Programs/.test(n)?'merch':'eventsIn';cat[k]=(cat[k]||0)+a;return _e(a,c,n);};}
function val(fx,k){return (fx||[]).reduce((t,f)=>t+(typeof f[k]==='number'?f[k]:0)+(f.then?(f.chance||.5)*val(f.then,k)+(1-(f.chance||.5))*val(f.else,k):0),0);}
function proj(e){const gm=gateModel(e,S.card,true),c=showCosts(e,S.card,gm);return {gm,p:gm.att*gm.price*(1-tune.commissionTax)+gm.att*tune.merchPerHead*.7-c.total};}
for(let d=0;d<DAYS&&!S.over;d++){
  const P=S.promo;
  if(POL==='novice'||POL==='listens'){ // default settings, auto-book button once a week, adds a town when the screen lets him, coin-flip event choices
    if(d%7===0||d%7===3&&!S.card.matches.length) S.card.matches=autoBook(roster(),P.home);
    if(d%7===0&&d>=21&&S.loop.length<OFFICE[P.office].loop&&P.cash>1500){if(typeof bestDate==='function'){const q=bestDate(S.card);if(q)S.loop.push(Object.assign({dow:[5,4,6,2,3,1,0].find(d=>!S.loop.some(e=>e.dow===d))},q.entry));}else {const ts=S.regions[P.home].towns;const t=ts.find(x=>!S.loop.some(e=>e.town===x.id))||ts[0];const tier=Math.min(repTierMax(),t.maxTier,5);S.loop.push({dow:(S.loop.length*2+1)%7,town:t.id,tier,price:venueOf(tier).ticket[1]});}}
    if(d%28===0) S.loop.forEach(e=>{const t=Math.min(repTierMax(),townOf(e.town).maxTier,5); if(t>e.tier){e.tier=t;e.price=venueOf(t).ticket[1];}});
    if(d%28===14&&P.cash>2000&&roster().length<rosterCap()){const f=freeAgents().filter(w=>P.open[w.region]&&askingPrice(w)<120)[0]; if(f) signOffer(f,askingPrice(f));}
    if(P.office<1&&P.cash>3500){spend(officeCost(1),'misc','BOT office');P.office=1;}
    if(POL==='listens'&&d%7===0){
      if(roster().filter(available).length<6&&roster().length<rosterCap()&&P.cash>300){const f=freeAgents().filter(w=>P.open[w.region]&&askingPrice(w)<=45&&P.rep+25>=w.pop*.8).sort((x,y)=>askingPrice(x)-askingPrice(y))[0];if(f)signOffer(f,askingPrice(f));}
      S.loop.slice().forEach(e=>{const n=projectNet(e,S.card),q=bestDate(S.card,e.town);if(n<0||q.entry.tier>e.tier&&q.net>n*1.15+20){if(q.net<0&&S.loop.length>1)S.loop.splice(S.loop.indexOf(e),1);else Object.assign(e,q.entry);}});
    }
  } else if(POL==='sensible'){ // reads the projection on the booking screen; picks building, price, ads and town by it; keeps a cushion
    if(d%7===0){ S.card.matches=autoBook(roster(),P.home);
      const mix=(E)=>{const bak=P.promoBudget;let best=null;const t=townOf(E.town);for(let k=0;k<=Math.min(repTierMax(),t.maxTier,5);k++){const v=venueOf(k);for(const pr of [v.ticket[0],(v.ticket[0]+v.ticket[1])/2,v.ticket[1]])for(const ad of [0,.3,.6,1]){P.promoBudget=Math.round(v.cap*tune.adPerSeat*ad*inflate(S.day));const q=proj({dow:E.dow,town:E.town,tier:k,price:pr*inflate(S.day)});const sc=q.p+q.gm.att*.12;if(!best||sc>best.sc)best={sc,k,pr:pr*inflate(S.day),ad:P.promoBudget,p:q.p};}}P.promoBudget=bak;return best;};
      const opts=S.regions[P.home].towns.map(t=>({t,b:mix({dow:5,town:t.id})})).sort((a,b)=>b.b.sc-a.b.sc);
      const cap=OFFICE[P.office].loop,days=[5,4,6,2,3,1,0];S.loop=[];let ad=0;
      for(const o of opts){if(S.loop.length>=cap)break;if(S.loop.length&&o.b.p<15)break;S.loop.push({dow:days[S.loop.length%7],town:o.t.id,tier:o.b.k,price:o.b.pr});ad=Math.max(ad,o.b.ad);}
      P.promoBudget=S.loop.length?Math.round(opts.slice(0,S.loop.length).reduce((t,o)=>t+o.b.ad,0)/S.loop.length):0;
      const reserve=1200;
      if(P.office<1&&P.cash>officeCost(1)+reserve){spend(officeCost(1),'misc','BOT office');P.office=1;}
      else if(P.office===1&&P.cash>officeCost(2)*1.6){spend(officeCost(2),'misc','BOT office');P.office=2;}
      if(!P.ownRing&&P.cash>tune.ringBuyCost*1.7&&S.loop.length>=3){spend(tune.ringBuyCost,'misc','BOT ring');P.ownRing=true;}
      if(P.cash>reserve&&roster().length<rosterCap()&&d%14===0){const f=freeAgents().filter(w=>P.open[w.region]&&askingPrice(w)<P.cash/30&&P.rep+25>=w.pop*.8).sort((a,b)=>drawPower(b,P.home)/ (40+askingPrice(b))-drawPower(a,P.home)/(40+askingPrice(a)))[0];if(f)signOffer(f,Math.round(askingPrice(f)*1.15));}
    }
  } else { // reckless: the old smoke bot
    if(d%7===6)S.card.matches=autoBook(roster(),P.home);
    if(d%30===0){ if(P.cash>3000&&roster().length<rosterCap()){freeAgents().filter(w=>P.open[w.region]&&askingPrice(w)<P.cash/60).find(w=>signOffer(w,Math.round(askingPrice(w)*1.1)).ok);}
      if(S.loop.length<OFFICE[P.office].loop){const t=S.regions[P.home].towns[S.loop.length%S.regions[P.home].towns.length];S.loop.push({dow:(S.loop.length*2+1)%7,town:t.id,tier:0,price:4});}
      P.promoBudget=Math.round(venueOf(Math.min(5,repTierMax())).cap*0.1*inflate(S.day));
      S.loop.forEach(e=>{e.tier=Math.min(repTierMax(),townOf(e.town).maxTier,5);e.price=venueOf(e.tier).ticket[1]*inflate(S.day);});
      if(P.office<3&&P.cash>officeCost(P.office+1)*2){spend(officeCost(P.office+1),'misc','BOT o');P.office++;} }
  }
  while(S.pending.length){const e=S.pending[0];let b=0,bv=-1e18;e.choices.forEach((c,i)=>{const m=val(c.fx,'cash')+val(c.fx,'money');let v;
      if(POL==='novice'||POL==='listens')v=br();
      else if(POL==='sensible'){const raise=(c.fx||[]).reduce((t,f)=>t+(f._raise||0),0);v=m-60*val(c.fx,'scandal')+80*val(c.fx,'rep')+60*val(c.fx,'fans')-raise*8+((c.fx||[]).some(f=>f._leave||f.quit)?-250:0); if(m<0&&P.cash+m<300)v-=2000;}
      else v=m; if(v>bv){bv=v;b=i;}});resolveEvent(e,b);}
  const out=advanceDay();
  out.shows.forEach(s=>{const Z=(R.z=R.z||{})[s.tier]=(R.z||{})[s.tier]||{};const ad=(k,v)=>Z[k]=(Z[k]||0)+v;for(const k in s.costs)if(k!=='pol'&&k!=='total')ad(k,s.costs[k]);ad('tax',s.tax);ad('merch',s.merch);ad('stars',s.rating*100);ad('men',100*new Set(s.card.matches.flatMap(m=>m.a.concat(m.b))).size);R.shows++;if(s.profit<0)R.lossShows++;const k=s.tier;R.tier[k]=R.tier[k]||[0,0,0,0];const T=R.tier[k];T[0]++;T[1]+=s.profit;T[2]+=s.att/s.cap;T[3]+=s.gate; if(R['t'+k]==null)R['t'+k]=d;});
  R.low=Math.min(R.low,P.cash); if([28,91,182,364,729].includes(d)){(R.fan=R.fan||{})[d]=Math.round(S.regions[P.home].fans.player);(R.wk=R.wk||{})[d]=S.loop.length;R.cash[d]=Math.round(P.cash);R.rep[d]=+P.rep.toFixed(1);}
  if(R.red==null&&P.cash<0)R.red=d;
}
R.fans=+S.regions[S.promo.home].fans.player.toFixed(0);R.end=S.over?S.over.kind:'alive';R.day=S.day;R.cat=cat;R.low=Math.round(R.low);R.office=S.promo.office;R.roster=roster().length;R.fee=roster().reduce((t,w)=>t+w.contract.perShow,0);
`;
for(let sd=s0;sd<=s1;sd++)for(const pol of pols){const ctx={SD:sd,REGION:REG[sd%10],POL:pol,DAYS,OV:ov,console,performance:{now:()=>0}};ctx.window=ctx;vm.createContext(ctx);try{for(const [f,t] of files)vm.runInContext(t,ctx,{filename:f});vm.runInContext(bot,ctx,{filename:'bot'});console.log(JSON.stringify(vm.runInContext('R',ctx)));}catch(e){console.log(JSON.stringify({seed:sd,pol,err:String(e.stack).slice(0,300)}));}}
