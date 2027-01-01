// PROTOTYPE - NOT FOR PRODUCTION
// Question: Is booking a card and watching it play out deep enough for a full season?
// Date: 2026-11-30
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
window.CONFIG = {
  seed: 1, // every gameplay random call reads rng(), seeded from this (or ?seed= in the address)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },

  // ---- Money (1981 dollars) ----
  startCash: { value: 2500, min: 500, max: 20000, step: 100 },        // $ in the cigar box on day 1
  bankruptLine: { value: -2000, min: -10000, max: 0, step: 100 },     // $ below which the bank starts counting
  bankruptWeeks: { value: 4, min: 1, max: 12, step: 1 },              // consecutive Mondays under the line = game over
  commissionTax: { value: 0.05, min: 0, max: 0.15, step: 0.01 },      // share of gross gate the state athletic commission takes
  merchPerHead: { value: 0.35, min: 0, max: 3, step: 0.05 },          // $ programs/photos per attendee at base charisma
  travelPerMile: { value: 0.18, min: 0.05, max: 1, step: 0.01 },      // $ per mile per car (4 boys per car)
  refPay: { value: 25, min: 5, max: 200, step: 5 },                   // $ per show per referee
  ringCrewPay: { value: 40, min: 0, max: 400, step: 5 },              // $ per show to set up/tear down the ring
  ringRental: { value: 90, min: 0, max: 500, step: 10 },              // $ per show until you buy a ring
  ringBuyCost: { value: 4500, min: 500, max: 20000, step: 100 },      // $ to own a ring + truck
  inflation: { value: 0.045, min: 0, max: 0.12, step: 0.005 },        // yearly price/wage inflation
  officeRent1: { value: 250, min: 0, max: 2000, step: 10 },           // $/month office tier 1
  officeRent2: { value: 1500, min: 0, max: 4000, step: 10 },           // $/month office tier 2
  officeRent3: { value: 5000, min: 0, max: 10000, step: 50 },         // $/month office tier 3
  officeCost1: { value: 1500, min: 0, max: 20000, step: 100 },        // $ to move into office tier 1
  officeCost2: { value: 9000, min: 0, max: 60000, step: 500 },        // $ to move into office tier 2
  officeCost3: { value: 40000, min: 0, max: 200000, step: 1000 },     // $ to move into office tier 3
  officeRent4: { value: 14000, min: 0, max: 40000, step: 100 },        // $/month national headquarters
  officeCost4: { value: 250000, min: 0, max: 2000000, step: 5000 },   // $ to move into national headquarters (going national)

  // ---- Gate model ----
  baseInterest: { value: 0.012, min: 0.001, max: 0.05, step: 0.001 },// share of a town's population that would come to a fully hyped show
  priceElasticity: { value: 1.25, min: 0.2, max: 3, step: 0.05 },    // how hard ticket price over the going rate kills demand
  townFatigue: { value: 0.14, min: 0, max: 0.6, step: 0.01 },         // demand lost per show in the same town in the last 28 days
  oppositionHit: { value: 0.35, min: 0, max: 0.8, step: 0.05 },       // demand lost when a rival runs the same town the same night
  adPerSeat: { value: 0.1, min: 0, max: 1, step: 0.01 },              // $ of posters/radio per seat in the building for full hype (less = emptier house)
  buildingPct: { value: 0.18, min: 0, max: 0.4, step: 0.01 },         // armories and bigger take this share of the gate as rent when it beats the flat rate
  knownRep: { value: 45, min: 10, max: 100, step: 1 },                // reputation at which the whole town has heard of you
  knownCurve: { value: 0.65, min: 0.2, max: 2, step: 0.05 },          // how slowly word spreads before that (higher = nobodies draw fewer)
  knownFloor: { value: 0.17, min: 0, max: 1, step: 0.01 },            // share of the usual demand a total nobody still gets
  wordOfMouth: { value: 0.22, min: 0, max: 1, step: 0.01 },           // demand gained or lost in a town per star above or below what that building expects
  expectStars: { value: 0.5, min: 0, max: 3, step: 0.05 },            // stars a backyard crowd expects
  expectPerTier: { value: 0.25, min: 0, max: 1, step: 0.05 },         // extra stars expected per step up in building
  cardSize: { value: 3, min: 1, max: 8, step: 1 },                    // matches a backyard or barn crowd expects; halls expect one more per step up
  shortCard: { value: 0.08, min: 0, max: 0.4, step: 0.01 },           // demand lost per match the card falls short of that
  repFill: { value: 0.19, min: 0, max: 0.5, step: 0.01 },             // reputation from a full house
  repPerTier: { value: 0.65, min: 0, max: 2, step: 0.05 },             // how much slower a name grows per step up in building
  repStars: { value: 0.12, min: 0, max: 0.5, step: 0.01 },            // reputation per star above what the building expects
  startAds: { value: 10, min: 0, max: 200, step: 5 },                 // $ of ads per show on day 1 (a backyard needs about $8)
  tvHype: { value: 0.35, min: 0, max: 1, step: 0.05 },                // demand boost in a region where you have weekly TV
  mainEventPct: { value: 0.06, min: 0, max: 0.2, step: 0.01 },        // share of the gate the main event splits (on top of their per-show rate)
  talentPool: { value: 0.34, min: 0, max: 0.6, step: 0.01 },          // share of the gate that goes into the payoff envelopes on top of base rates
  hallPay: { value: 40, min: 0, max: 200, step: 5 },                  // $ minimum per man per step up in building (a legion hall is two steps): nobody works a sold-out hall for gas money
  poolFree: { value: 300, min: 0, max: 5000, step: 25 },              // $ of gate before that share starts: nobody asks for points on a backyard
  incomeTax: { value: 0.32, min: 0, max: 0.6, step: 0.01 },           // share of last year's show profit the IRS takes every April
  starPower: { value: 1.6, min: 0.5, max: 4, step: 0.1 },             // how much the main event's draw dominates the gate
  walkUpVariance: { value: 0.12, min: 0, max: 0.4, step: 0.01 },      // random +/- share of the gate (weather, payday, the Steelers game)

  // ---- Match sim ----
  beatsPerMinute: { value: 1.1, min: 0.5, max: 3, step: 0.1 },        // spots per minute of match time
  botchScale: { value: 1, min: 0, max: 3, step: 0.1 },                // multiplies every move's risk
  lightInjury: { value: 8, min: 2, max: 60, step: 1 },                // most days a botched basic move (a punch, a slam) keeps a man out
  injuryScale: { value: 1, min: 0, max: 3, step: 0.1 },               // multiplies the chance a botch hurts someone
  matchViewSpeed: { value: 1, min: 0.25, max: 4, step: 0.25 },        // playback speed of the animated match
  beatSeconds: { value: 1.25, min: 0.4, max: 3, step: 0.05 },         // seconds each spot takes on screen at speed 1
  heatGainBlowoff: { value: 18, min: 0, max: 50, step: 1 },           // feud heat converted to rating at a satisfying blowoff
  screwjobHeat: { value: 10, min: 0, max: 40, step: 1 },              // feud heat a dirty finish adds (rematch fuel)
  screwjobSour: { value: 0.12, min: 0, max: 0.5, step: 0.01 },        // rating lost to a dirty finish on a hot blowoff

  // ---- People ----
  growthRate: { value: 1, min: 0.1, max: 4, step: 0.1 },              // stat XP gain multiplier
  ageDeclineStart: { value: 34, min: 25, max: 45, step: 1 },          // age where physical stats start sliding
  moraleDecay: { value: 0.4, min: 0, max: 3, step: 0.1 },             // morale drift toward 60 per day
  fatiguePerMatch: { value: 14, min: 0, max: 40, step: 1 },           // fatigue a medium match adds
  fatigueRecover: { value: 9, min: 1, max: 30, step: 1 },             // fatigue recovered per day off
  viceRollScale: { value: 1, min: 0, max: 4, step: 0.1 },             // how often vices make news
  raidChance: { value: 0.035, min: 0, max: 0.3, step: 0.005 },        // weekly chance a rival offers your unhappy star a deal

  // ---- World ----
  eventFans: { value: 0.025, min: 0, max: 0.2, step: 0.005 },         // fan points per head an event wins or loses you
  eventPurse0: { value: 0.35, min: 0.05, max: 3, step: 0.05 },        // size of event money while backyards are your biggest building
  eventPurse1: { value: 0.5, min: 0.05, max: 3, step: 0.05 },         // ...barns
  eventPurse2: { value: 0.7, min: 0.05, max: 3, step: 0.05 },         // ...legion halls
  eventPurse3: { value: 1, min: 0.05, max: 3, step: 0.05 },           // ...armories and up
  eventChance: { value: 0.22, min: 0, max: 1, step: 0.01 },           // chance per day a backstage/business event lands on the desk
  rivalGrowth: { value: 1, min: 0, max: 3, step: 0.1 },               // how fast rival territories grow
  invaderScale: { value: 1, min: 0, max: 3, step: 0.1 },              // how brutal the 1984+ national invasion is
  scandalDecay: { value: 0.2, min: 0, max: 2, step: 0.05 },          // scandal points that fade per day
  scandalLicence: { value: 100, min: 50, max: 200, step: 5 },         // scandal at which the commission pulls your licence (game over)
  allianceScandalCap: { value: 70, min: 20, max: 150, step: 5 },      // scandal at which the Alliance throws you out
  winShare: { value: 40, min: 20, max: 80, step: 1 },                 // % market share that counts as dominating a region
  winRegions: { value: 3, min: 1, max: 10, step: 1 },                 // regions to dominate by the end of 1989
  nationalYear: { value: 1983, min: 1981, max: 1989, step: 1 },        // first year you can go national
  nationalRep: { value: 72, min: 30, max: 100, step: 1 },             // reputation needed to go national
  nationalWinShare: { value: 30, min: 10, max: 80, step: 1 },         // % national share (and beating the invader) for the best ending
  tvHomes: { value: 18000000, min: 1000000, max: 80000000, step: 1000000 }, // homes a full national cable+syndication reach can touch (1981, grows 12%/yr)
  ppvHomes: { value: 2500000, min: 100000, max: 20000000, step: 100000 },  // pay-per-view-capable homes in 1985 (grows 35%/yr)
  ppvBuyRate: { value: 0.03, min: 0.001, max: 0.2, step: 0.001 },     // share of PPV homes that buy a well-drawing supercard
  ccAudience: { value: 900000, min: 50000, max: 5000000, step: 10000 },// closed-circuit seats a national supercard can fill
  skimMax: { value: 0.3, min: 0, max: 0.6, step: 0.01 },              // most of the gate you can pocket off the books
  mgrWinEarn: { value: 200000, min: 10000, max: 2000000, step: 5000 },// $ in career cuts (1981 dollars) for the manager's money ending
  repGain: { value: 1.0, min: 0.1, max: 3, step: 0.05 },              // multiplier on reputation earned per show
  hofScore: { value: 450, min: 50, max: 2000, step: 10 },             // Hall of Fame score that counts as a winning wrestler career by 1990
  autoSkipMax: { value: 14, min: 1, max: 60, step: 1 },               // most days "skip to news" fast-forwards
  // the match itself: condition, spirit and choice of moves (they shape how a match goes, never who wins)
  loserHpEnd: { value: 18, min: 3, max: 60, step: 1 },                // health the booked loser is worn down to in a full-length match
  stealHpBonus: { value: 25, min: 0, max: 60, step: 1 },              // how much healthier he is when the win is stolen
  paceMax: { value: 3, min: 1, max: 6, step: 0.25 },                  // most a hit may be stretched to reach that health
  finisherDmg: { value: 1.2, min: 1, max: 2, step: 0.05 },            // finishing move damage multiplier
  repeatDrop: { value: 0.35, min: 0, max: 1, step: 0.05 },            // chance weight left for a move he just used
  basicsRate: { value: 0.2, min: 0, max: 1, step: 0.05 },            // how often punches, kicks and stomps come up beside a man's own moves
  stageGate: { value: 0.9, min: 0, max: 3, step: 0.1 },               // how strictly big moves wait for a worn-down man
  pinBase: { value: 95, min: 60, max: 140, step: 1 },                 // higher: near falls come closer
  coverMin: { value: 15, min: 0, max: 90, step: 5 },                  // a cover below this score is not even tried
  nearFallPop: { value: 0.85, min: 0, max: 1.5, step: 0.05 },         // crowd noise for the closest near fall
  signalRate: { value: 0.5, min: 0, max: 1, step: 0.05 },             // how often the winner calls for his finisher
  finisherKick: { value: 0.12, min: 0, max: 0.5, step: 0.02 },        // chance the loser survives the first finisher (epics, hot feuds)
  spiritGain: { value: 6, min: 0, max: 20, step: 1 },                 // spirit for a clean move
  spiritDrift: { value: 2, min: 0, max: 10, step: 0.5 },              // pull back to the middle after every beat
  spiritCrowd: { value: 0.3, min: 0, max: 1, step: 0.05 },            // how much spirit moves the crowd
  revScale: { value: 0.5, min: 0, max: 2, step: 0.05 },               // how often moves are reversed
  revMax: { value: 0.35, min: 0, max: 0.8, step: 0.05 },              // highest chance of a reversal
  liftGap: { value: 1.3, min: 1, max: 2, step: 0.05 },                // weight ratio above which a lift can fail
  whipRate: { value: 0.2, min: 0, max: 0.6, step: 0.02 },             // how often he goes to the ropes or the corner first
  // body parts: head, back, arms and legs (they shape how a match goes, never who wins)
  partScale: { value: 2.3, min: 0, max: 5, step: 0.1 },               // how fast a part wears down under punishment
  partBias: { value: 3, min: 0, max: 5, step: 0.1 },                // how hard a smart worker sticks to one part
  partTalk: { value: 45, min: 10, max: 100, step: 5 },                // damage at which the announcer and the crowd notice
  partFail: { value: 50, min: 10, max: 100, step: 5 },                // damage above which his own knee, back or arm can give out
  partFailRate: { value: 0.6, min: 0, max: 2, step: 0.05 },           // how often it does
  partFall: { value: 20, min: 0, max: 60, step: 1 },                  // how much closer near falls come on a worn head or back
  partStory: { value: 0.02, min: 0, max: 0.15, step: 0.005 },         // rating bonus when the finish pays off the work on a part
  wearKeep: { value: 0.3, min: 0, max: 1, step: 0.05 },               // share of a night's damage he still feels the next day
  wearHeal: { value: 3, min: 0, max: 20, step: 0.5 },                 // wear that heals per day
  wearCarry: { value: 0.6, min: 0, max: 1, step: 0.05 },              // share of his wear that counts when the bell rings
  ropeBack: { value: 15, min: 5, max: 30, step: 1 },                  // px from a wrestler's middle to his back, where the ropes meet him
  ropeGive: { value: 11, min: 0, max: 25, step: 1 },                  // px the ropes stretch when he hits them
  runSpeed: { value: 250, min: 120, max: 450, step: 10 },             // px per second when he is whipped
  cornerGap: { value: 24, min: 5, max: 50, step: 1 },                 // px from the corner post to a man pinned against it
};
