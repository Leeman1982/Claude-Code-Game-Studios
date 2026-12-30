// PROTOTYPE - NOT FOR PRODUCTION
/*
 * Kayfabe Kings -- HISTORY data (1981-1989). All promotions, owners and wrestlers are FICTIONAL.
 * Regions, towns and populations (1980, rounded) are real. Money is 1981 dollars; apply economy.inflation per year.
 *
 * REGION IDS (used by gimmicks.drawRegions and fx): midsouth, georgia, midatlantic, florida, texas, memphis,
 *   midwest (Upper Midwest), pacnw (Pacific Northwest), central (Central States), northeast.
 *
 * TIMELINE fx KEYS (each timeline[i].fx is a plain object; apply once when the date passes; keys may combine):
 *   invaderStrength: n      add n to invader.strength (0-100, clamp). Also drives raid pressure and fan pull.
 *   regionTV: 'regionid'    invader buys the main TV slot in that region: mark region.invaderTV = true,
 *                           player's TV deal there is cancelled/devalued (fans shift gradually in that region).
 *   tvCostMult: x           multiply all TV slot costs (economy.tvLocal / syndication) by x (cumulative).
 *   talentRaid: n           invader attempts to poach n wrestlers from the player's roster (stars first);
 *                           each attempt resolved with invader.raidChance[year] and loyalty/salary.
 *   fansShift: x            fractional change to player's regional fan base in regions where the invader has
 *                           TV (e.g. -0.05 = lose 5%). Positive x = boom for everyone.
 *   ticketMult: x           multiply demand/attendance potential of all shows (national boom or bust).
 *   payrollMult: x          multiply wrestler payoff expectations (cumulative payoff inflation).
 *   merchMult: x            multiply merch/program/photo per-head income (cumulative).
 *   scandalAll: n           add n to player's scandal (0-100) once.
 *   commissionHeat: n       add n to commission strictness (fines and licence checks scale with it).
 *   unlock: 'id'            enable a feature; ids: 'cable', 'closedCircuit', 'ppv', 'video', 'merchBoom',
 *                           'celebrity', 'japanTour'.
 *   rivalHit: {region:'id', amt:n}   add n (can be negative) to that region's rival.strength.
 *   rivalFold: 'regionid'   that region's rival promotion closes or is sold (player may buy its towns/talent).
 *   regionEcon: {region:'id', mult:x}  multiply that region's fan spending (oil bust, farm crisis...).
 *   allianceChange: {duesMult:x, protection:x}  scale alliance dues and its territory protection (0-1).
 *   headline: 'text'        optional extra news-ticker line.
 *
 * EVENTS extension (used by events.js, harmless to ignore): when.years:[from,to] limits an event to years;
 *   when.reqFlag:'name' requires a flag set by a previous effect {flag:'name'}.
 */
window.HISTORY = {
  startYear: 1981,
  endYear: 1989,

  regions: [
    {
      id: 'midsouth', name: 'Mid-South', states: 'LA · OK · MS · AR', x: 0.56, y: 0.68,
      towns: [
        { name: 'New Orleans', pop: 557000, venue: 5 },
        { name: 'Tulsa', pop: 360000, venue: 5 },
        { name: 'Oklahoma City', pop: 403000, venue: 4 },
        { name: 'Shreveport', pop: 205000, venue: 4 },
        { name: 'Baton Rouge', pop: 220000, venue: 4 },
        { name: 'Jackson', pop: 202000, venue: 4 },
        { name: 'Little Rock', pop: 158000, venue: 4 },
        { name: 'Lafayette', pop: 80000, venue: 3 },
        { name: 'Lake Charles', pop: 75000, venue: 3 },
        { name: 'Monroe', pop: 57000, venue: 2 },
        { name: 'Alexandria', pop: 51000, venue: 2 }
      ],
      market: 7, tvMarket: 7,
      taste: { brawl: 1.4, tech: 0.8, aerial: 0.8, power: 1.1, mic: 1.2, blood: 1.5 },
      culture: 'Oil money, Friday-night football religion and hard-eyed crowds who want the hero to suffer, then win. Mean heels draw riots. A fan base that keeps score and brings knives.',
      rival: { id: 'r_midsouth', name: 'Delta Championship Wrestling', owner: 'Big Earl Boudreaux', strength: 62, aggression: 0.55, color: '#c03020' }
    },
    {
      id: 'georgia', name: 'Georgia', states: 'GA · AL · N. FL panhandle', x: 0.75, y: 0.66,
      towns: [
        { name: 'Atlanta', pop: 425000, venue: 5 },
        { name: 'Columbus', pop: 169000, venue: 4 },
        { name: 'Savannah', pop: 142000, venue: 4 },
        { name: 'Macon', pop: 117000, venue: 4 },
        { name: 'Albany', pop: 74000, venue: 3 },
        { name: 'Augusta', pop: 48000, venue: 3 },
        { name: 'Athens', pop: 42000, venue: 3 },
        { name: 'Valdosta', pop: 37000, venue: 2 },
        { name: 'Rome', pop: 29000, venue: 2 }
      ],
      market: 8, tvMarket: 10,
      taste: { brawl: 1.1, tech: 1.0, aerial: 1.0, power: 1.0, mic: 1.0, blood: 1.2 },
      culture: 'The cable superstation lives here, so every angle can be seen nationwide on Saturday night. Good ol\' boys, old-time Southern manners, and a fan base proud to be on TV.',
      rival: { id: 'r_georgia', name: 'Peach State Championship Wrestling', owner: 'Colonel Hollis Pruitt', strength: 58, aggression: 0.4, color: '#e08030' }
    },
    {
      id: 'midatlantic', name: 'Mid-Atlantic', states: 'NC · SC · VA', x: 0.81, y: 0.52,
      towns: [
        { name: 'Charlotte', pop: 314000, venue: 5 },
        { name: 'Norfolk', pop: 267000, venue: 5 },
        { name: 'Richmond', pop: 219000, venue: 4 },
        { name: 'Greensboro', pop: 155000, venue: 5 },
        { name: 'Raleigh', pop: 150000, venue: 4 },
        { name: 'Winston-Salem', pop: 132000, venue: 3 },
        { name: 'Roanoke', pop: 100000, venue: 3 },
        { name: 'Columbia', pop: 99000, venue: 4 },
        { name: 'Charleston', pop: 69000, venue: 3 },
        { name: 'Fayetteville', pop: 59000, venue: 3 },
        { name: 'Greenville', pop: 58000, venue: 3 },
        { name: 'Spartanburg', pop: 43000, venue: 2 }
      ],
      market: 8, tvMarket: 8,
      taste: { brawl: 1.0, tech: 1.2, aerial: 0.9, power: 1.0, mic: 1.1, blood: 1.1 },
      culture: 'Stock-car country with a wrestling Friday-night habit: a wide loop of mid-size civic centers and packed Coliseums. Real money, real TV, and a promoter-dynasty that loves a big supercard.',
      rival: { id: 'r_midatlantic', name: 'Carolina Crown Wrestling', owner: 'Jimmy "Junior" Crowder III', strength: 72, aggression: 0.6, color: '#d0a020' }
    },
    {
      id: 'florida', name: 'Florida', states: 'FL', x: 0.80, y: 0.88,
      towns: [
        { name: 'Miami', pop: 347000, venue: 5 },
        { name: 'Jacksonville', pop: 541000, venue: 5 },
        { name: 'Tampa', pop: 272000, venue: 5 },
        { name: 'Fort Lauderdale', pop: 153000, venue: 4 },
        { name: 'Orlando', pop: 128000, venue: 4 },
        { name: 'Tallahassee', pop: 82000, venue: 3 },
        { name: 'Pensacola', pop: 58000, venue: 3 },
        { name: 'West Palm Beach', pop: 63000, venue: 3 },
        { name: 'Sarasota', pop: 48000, venue: 2 },
        { name: 'Lakeland', pop: 47000, venue: 2 }
      ],
      market: 8, tvMarket: 8,
      taste: { brawl: 0.9, tech: 1.1, aerial: 1.2, power: 1.0, mic: 1.2, blood: 0.9 },
      culture: 'Retirees, tourists, cruise-ship crowds and a loud Cuban section. Heels who talk smooth, babyfaces with a tan. Fans come for the show and the air conditioning.',
      rival: { id: 'r_florida', name: 'Sunshine State Championship Wrestling', owner: 'Gordon "Gator" Malone', strength: 55, aggression: 0.35, color: '#20a0d0' }
    },
    {
      id: 'texas', name: 'Texas', states: 'TX', x: 0.46, y: 0.76,
      towns: [
        { name: 'Houston', pop: 1595000, venue: 5 },
        { name: 'Dallas', pop: 905000, venue: 5 },
        { name: 'San Antonio', pop: 786000, venue: 5 },
        { name: 'El Paso', pop: 425000, venue: 4 },
        { name: 'Fort Worth', pop: 385000, venue: 4 },
        { name: 'Austin', pop: 345000, venue: 4 },
        { name: 'Corpus Christi', pop: 232000, venue: 4 },
        { name: 'Lubbock', pop: 173000, venue: 4 },
        { name: 'Amarillo', pop: 149000, venue: 3 },
        { name: 'Waco', pop: 101000, venue: 3 },
        { name: 'Abilene', pop: 98000, venue: 3 }
      ],
      market: 10, tvMarket: 9,
      taste: { brawl: 1.2, tech: 0.9, aerial: 1.0, power: 1.2, mic: 1.1, blood: 1.2 },
      culture: 'Big, loud and proud. A famous wrestling family-style dynasty promotes the Friday shrine show; everyone else fights over table scraps. Hair, boots, and flashy cowboy hats.',
      rival: { id: 'r_texas', name: 'Lone Star Dynasty Wrestling', owner: 'Kenny "Colonel" Brazos', strength: 68, aggression: 0.5, color: '#b02030' }
    },
    {
      id: 'memphis', name: 'Tennessee / Memphis', states: 'TN · KY · N. MS · E. AR', x: 0.66, y: 0.58,
      towns: [
        { name: 'Memphis', pop: 646000, venue: 5 },
        { name: 'Nashville', pop: 455000, venue: 5 },
        { name: 'Louisville', pop: 298000, venue: 4 },
        { name: 'Lexington', pop: 204000, venue: 4 },
        { name: 'Knoxville', pop: 175000, venue: 4 },
        { name: 'Evansville', pop: 130000, venue: 3 },
        { name: 'Jackson, TN', pop: 49000, venue: 2 },
        { name: 'Jonesboro', pop: 31000, venue: 2 },
        { name: 'Paducah', pop: 29000, venue: 2 },
        { name: 'Tupelo', pop: 23000, venue: 2 }
      ],
      market: 6, tvMarket: 7,
      taste: { brawl: 1.2, tech: 0.8, aerial: 1.1, power: 0.9, mic: 1.5, blood: 1.2 },
      culture: 'Saturday-morning TV is a religion. Stunts, gimmicks, stick-it-in-your-face interviews and wild angles. Every town expects an angle at the weekly taping.',
      rival: { id: 'r_memphis', name: 'River City Wrestling Association', owner: 'Jerry "Hoss" Plunkett', strength: 60, aggression: 0.65, color: '#8030a0' }
    },
    {
      id: 'midwest', name: 'Upper Midwest', states: 'MN · WI · ND · SD · N. IA', x: 0.50, y: 0.23,
      towns: [
        { name: 'Milwaukee', pop: 636000, venue: 5 },
        { name: 'Minneapolis', pop: 370000, venue: 5 },
        { name: 'St. Paul', pop: 270000, venue: 5 },
        { name: 'Madison', pop: 170000, venue: 4 },
        { name: 'Duluth', pop: 93000, venue: 3 },
        { name: 'Green Bay', pop: 88000, venue: 4 },
        { name: 'Sioux Falls', pop: 81000, venue: 3 },
        { name: 'Fargo', pop: 61000, venue: 3 },
        { name: 'Rochester', pop: 57000, venue: 3 }
      ],
      market: 6, tvMarket: 6,
      taste: { brawl: 0.8, tech: 1.4, aerial: 1.0, power: 1.1, mic: 0.9, blood: 0.7 },
      culture: 'Polite, Lutheran and tough. Fans respect real wrestlers: amateur pedigree, hooks, bear-hugs. The veteran champion is a local saint. Blood makes the church ladies write letters.',
      rival: { id: 'r_midwest', name: 'North Star Wrestling League', owner: 'Verne Haugland', strength: 66, aggression: 0.3, color: '#4060c0' }
    },
    {
      id: 'pacnw', name: 'Pacific Northwest', states: 'OR · WA · ID', x: 0.10, y: 0.16,
      towns: [
        { name: 'Seattle', pop: 494000, venue: 5 },
        { name: 'Portland', pop: 366000, venue: 5 },
        { name: 'Spokane', pop: 171000, venue: 4 },
        { name: 'Tacoma', pop: 158000, venue: 4 },
        { name: 'Eugene', pop: 105000, venue: 3 },
        { name: 'Boise', pop: 102000, venue: 3 },
        { name: 'Salem', pop: 89000, venue: 3 },
        { name: 'Yakima', pop: 49000, venue: 2 },
        { name: 'Bellingham', pop: 45000, venue: 2 },
        { name: 'Medford', pop: 39000, venue: 2 }
      ],
      market: 6, tvMarket: 6,
      taste: { brawl: 1.1, tech: 1.0, aerial: 1.3, power: 0.9, mic: 1.3, blood: 1.0 },
      culture: 'Lumberjacks, college kids and a storytelling crowd that loves a long program. Isolated by mountains, so the local promoter feels safe. Until the satellite dish.',
      rival: { id: 'r_pacnw', name: 'Cascade Pro Wrestling', owner: 'Gordo Thackeray', strength: 52, aggression: 0.3, color: '#30a070' }
    },
    {
      id: 'central', name: 'Central States', states: 'KS · MO · NE · W. IA', x: 0.49, y: 0.47,
      towns: [
        { name: 'St. Louis', pop: 453000, venue: 5 },
        { name: 'Kansas City', pop: 448000, venue: 5 },
        { name: 'Omaha', pop: 314000, venue: 5 },
        { name: 'Wichita', pop: 279000, venue: 4 },
        { name: 'Lincoln', pop: 172000, venue: 4 },
        { name: 'Topeka', pop: 119000, venue: 3 },
        { name: 'Springfield, MO', pop: 133000, venue: 3 },
        { name: 'Sioux City', pop: 82000, venue: 3 },
        { name: 'Joplin', pop: 39000, venue: 2 },
        { name: 'Salina', pop: 41000, venue: 2 }
      ],
      market: 6, tvMarket: 6,
      taste: { brawl: 1.0, tech: 1.2, aerial: 0.9, power: 1.0, mic: 1.0, blood: 0.9 },
      culture: 'Farm-belt loop of Armory shows and Friday night auditoriums; football-sized audiences for the old champion\'s homecoming. Stubborn, loyal, hard to sell on new things.',
      rival: { id: 'r_central', name: 'Heartland Championship Wrestling', owner: 'Bob "Buzz" Hartnett', strength: 54, aggression: 0.4, color: '#a06020' }
    },
    {
      id: 'northeast', name: 'Northeast', states: 'NY · PA · NJ · New England · MD', x: 0.89, y: 0.32,
      towns: [
        { name: 'New York', pop: 7072000, venue: 5 },
        { name: 'Philadelphia', pop: 1688000, venue: 5 },
        { name: 'Baltimore', pop: 787000, venue: 5 },
        { name: 'Washington', pop: 638000, venue: 5 },
        { name: 'Boston', pop: 563000, venue: 5 },
        { name: 'Pittsburgh', pop: 424000, venue: 5 },
        { name: 'Buffalo', pop: 358000, venue: 4 },
        { name: 'Providence', pop: 157000, venue: 4 },
        { name: 'Hartford', pop: 136000, venue: 4 },
        { name: 'Albany', pop: 101000, venue: 4 },
        { name: 'Allentown', pop: 104000, venue: 3 },
        { name: 'Springfield, MA', pop: 152000, venue: 3 }
      ],
      market: 10, tvMarket: 10,
      taste: { brawl: 0.9, tech: 0.9, aerial: 1.0, power: 1.4, mic: 1.2, blood: 0.6 },
      culture: 'Biggest cities, strongest ethnic heroes (Italian, Irish, Polish, Puerto Rican sections), strictest commissions and the best gates. Fans want giants, cartoon heroes, and a clean-cut champion. Blood is cause for hearings.',
      rival: { id: 'r_northeast', name: 'Liberty Bell Wrestling Circuit', owner: 'Vic Maddox Sr.', strength: 75, aggression: 0.2, color: '#2060a0' }
    }
  ],

  venues: [
    { tier: 0, name: 'Backyard', cap: 80, rent: 0, ticket: [2, 4], setup: 40, repNeeded: 0, fireMarshal: false,
      notes: 'Folding chairs, a ring in a hay field. Beer from a cooler. Cops come if the neighbors do.' },
    { tier: 1, name: 'Barn / Farm Hall', cap: 250, rent: 40, ticket: [3, 5], setup: 90, repNeeded: 8, fireMarshal: false,
      notes: 'Hay bales, a PA from a church. Hot in summer; cold in winter.' },
    { tier: 2, name: 'VFW / Legion Hall', cap: 500, rent: 180, ticket: [3, 6], setup: 160, repNeeded: 20, fireMarshal: true,
      notes: 'Wood panel, folding chairs, a bar. The Legion keeps half the beer money.' },
    { tier: 3, name: 'Armory / High School Gym', cap: 1500, rent: 250, ticket: [4, 8], setup: 400, repNeeded: 38, fireMarshal: true,
      notes: 'Bleachers, a PA, and a coach who wants the floor back by Monday.' },
    { tier: 4, name: 'Civic Center / Auditorium', cap: 5000, rent: 900, ticket: [5, 10], setup: 1100, repNeeded: 58, fireMarshal: true,
      notes: 'Union stagehands, a real light rig and a city that wants its 8% of the gate.' },
    { tier: 5, name: 'Arena / Coliseum', cap: 15000, rent: 3500, ticket: [6, 14], setup: 3500, repNeeded: 80, fireMarshal: true,
      notes: 'Dome shows, TV trucks, a hundred cops. Rents, taxes, and all the sponsors want in.' }
  ],

  economy: {
    notes: '1981 dollars. Multiply money by (1+inflation)^(year-1981). Payoff ranges are per night per wrestler.',
    payoff: {
      prelim: [25, 60],       // openers, local boys, jobbers
      midcard: [75, 200],     // regular workers
      upper: [250, 800],      // top heel/face, semi-main
      main: [500, 3000],      // main event; percent of net gate, see mainPct
      champ: [1000, 4000],    // touring champion per night, guaranteed or percent
      mainPct: [0.05, 0.12],  // share of net gate for headliner
      jobber: [20, 40]        // enhancement talent
    },
    promoterCutPct: [0.30, 0.45],      // fraction of net gate promoter keeps after all costs
    wrestlerPoolPct: 0.30,            // fraction of net gate budgeted for the boys' payoffs
    bookingFeePct: 0.10,              // booking-office fee when a booker supplies talent to a town
    cityTaxPct: 0.08,                 // city/state admissions tax (arena tiers)
    ringTruck: { rentPerShow: 90, buyPrice: 4500, breakdownChance: 0.04 },
    referee: [30, 60],
    ringAnnouncer: [20, 40],
    commission: { licencePerWrestler: 15, refLicence: 25, finePerViolation: [100, 1000], scandalCap: 100 },
    studioTVShowPerWeek: [400, 1200],  // cost to tape a weekly studio show
    tvLocal: {                         // weekly cost of a local TV slot by market size 1-10 (per week)
      1: 75, 2: 100, 3: 150, 4: 250, 5: 400, 6: 600, 7: 900, 8: 1500, 9: 2500, 10: 4500
    },
    syndication: { perMarketWeekBase: 50, perMarketWeekMax: 2500, perMarketFormula: '50 * 1.5^(marketSize-1)' },
    cableSuperstationWeek: 6000,      // weekly cost of a national cable slot once unlocked (1983+)
    merchPerHead: { programs: 0.5, photos: 0.4, posters: 0.2, tshirts: 0.0, concessionShare: 0.25 },
    merchBoomMult: 3.0,               // after unlock('merchBoom') (1985+)
    closedCircuit: { ticket: 10, theaters: 40, theaterSplit: 0.5, setup: 40000 },
    ppv: { price: 10, homesBuyPctOfCable: 0.01, splitToPromoter: 0.5 },
    inflation: { perYear: 0.06, 1984: 0.04, 1986: 0.03, 1988: 0.04 },
    talentInflation: { 1984: 0.15, 1985: 0.20, 1986: 0.10 },  // extra wage push as invader raids stars
    travelPerMile: 0.18,
    gasPerGallon: 1.38,
    motelPerNight: 18,                // two or three boys sharing
    mealsPerDay: 8,
    driverFeeBonus: 10
  },

  timeline: [
    { date: '1981-01-05', title: 'The Superstation Goes Coast to Coast',
      text: 'A scrappy Atlanta UHF station beams its Saturday wrestling show to cable systems across the country by satellite. Kids in Montana learn the name of a Georgia promoter. Nobody in the territories notices that the walls just got thinner.',
      fx: { unlock: 'cable', invaderStrength: 1 } },
    { date: '1981-06-15', title: 'Oil Boom Peaks',
      text: 'Fat oil checks pour into Louisiana, Oklahoma and Texas. Roughnecks pack the arenas with fistfuls of cash. Promoters raise ticket prices and nobody blinks.',
      fx: { ticketMult: 1.08, regionEcon: { region: 'texas', mult: 1.1 } } },
    { date: '1981-10-01', title: 'Premium Movie Channel Spreads',
      text: 'Pay cable reaches a third of Southern homes. Wrestling is not on it, but your fans are staying home Friday nights to watch it.',
      fx: { ticketMult: 0.97 } },
    { date: '1982-03-02', title: 'Blood Rules Tighten',
      text: 'After a Northeast commission hearing on bleeding in the ring, three states require a ringside doctor and ban "deliberate lacerations". Promoters shrug and keep the razor blades handy.',
      fx: { commissionHeat: 8 } },
    { date: '1982-06-20', title: 'The Son Buys Out the Old Man',
      text: 'The young heir of the Liberty Bell circuit quietly buys his father\'s stock and starts hiring ad men instead of old wrestlers. Whispers say he wants "the whole country".',
      fx: { invaderStrength: 5, rivalHit: { region: 'northeast', amt: -10 } } },
    { date: '1982-09-12', title: 'A Cable Sports Network Picks Up Wrestling',
      text: 'A new all-sports cable channel needs cheap content. Wrestling is cheap and fills hours. Your boys are suddenly on a screen nobody in your territory controls.',
      fx: { unlock: 'cable', tvCostMult: 1.05, invaderStrength: 3 } },
    { date: '1982-11-05', title: 'The Dallas Dynasty Goes National',
      text: 'A glamorous Texas family\'s weekly show is syndicated into stations from Los Angeles to Detroit. Hair, tans, big gates. Every promoter in the land wants a piece of it.',
      fx: { tvCostMult: 1.08, rivalHit: { region: 'texas', amt: 6 }, fansShift: 0.02 } },
    { date: '1983-02-14', title: 'The VCR Boom',
      text: 'Home videocassette decks hit a fifth of American homes. Fans want tapes; promoters discover that old matches can be sold twice.',
      fx: { unlock: 'video', merchMult: 1.2 } },
    { date: '1983-06-01', title: 'Talent Gets Wise',
      text: 'The boys have heard that a New York promoter is paying real money and guaranteeing contracts. Every dressing room is whispering the number. Payroll jumps.',
      fx: { payrollMult: 1.05, invaderStrength: 4 } },
    { date: '1983-11-24', title: 'Thanksgiving Supercard in the Carolinas',
      text: 'A Carolina promoter books a Greensboro supershow, sends it by closed circuit to theaters across the South, and turns a half-million dollars in one night. Every booker in the country starts adding up.',
      fx: { unlock: 'closedCircuit', rivalHit: { region: 'midatlantic', amt: 8 }, fansShift: 0.03 } },
    { date: '1983-12-10', title: 'A Pop Star Needs a Villain',
      text: 'A quirky female pop star uses a wrestling manager in a music video. MTV loops it. Teenagers who never watched a match now know what a heel is.',
      fx: { unlock: 'celebrity', ticketMult: 1.03, headline: 'MTV plays wrestling video on a loop.' } },
    { date: '1984-01-23', title: 'The New Champion Is a Cartoon',
      text: 'The Liberty Bell circuit crowns a bleach-blond, handlebar-mustached giant as world champion in front of a sold-out Garden. Kids in Peoria buy red-and-yellow bandanas. The empire-builder smells blood in the water.',
      fx: { invaderStrength: 8, merchMult: 1.1, headline: 'A giant in yellow rules the Garden.' } },
    { date: '1984-03-12', title: 'The Invader Signs an Exclusive With a Cable Channel',
      text: 'The Maddox circuit lands a weekly slot on a national cable network, then a second one. Territory TV deals in the same time slots begin to wobble.',
      fx: { invaderStrength: 7, tvCostMult: 1.08 } },
    { date: '1984-04-15', title: 'Mortgaging the Future',
      text: 'The Atlanta promoters\' partners quietly sell their shares to the young New York impresario for a sum that gets bigger every time somebody tells the story. They call it "retirement".',
      fx: { invaderStrength: 6, rivalHit: { region: 'georgia', amt: -12 } } },
    { date: '1984-07-14', title: 'Black Saturday II',
      text: 'The Georgia broadcast that built a hundred promoters goes dark. At six o\'clock, the cable superstation airs the invader\'s show in the old Saturday slot. Georgia fans call the station; the station calls its lawyers. In a week the station gives the old crew a 7:30 AM slot.',
      fx: { invaderStrength: 12, regionTV: 'georgia', fansShift: -0.05, tvCostMult: 1.1, rivalHit: { region: 'georgia', amt: -20 } } },
    { date: '1984-07-23', title: 'Rock \'n\' Wrestling Goes Live',
      text: 'A music-video network broadcasts a live wrestling card from the Garden with the pop star in the corner and the manager in her ear. Rating: massive. Fans: teenage girls. Dollars: every kind.',
      fx: { invaderStrength: 5, ticketMult: 1.06, merchMult: 1.3, unlock: 'merchBoom' } },
    { date: '1984-09-10', title: 'Talent Raid Season',
      text: 'The invader sends offer letters to every top name in every territory. The offers have a lot of zeros and a promise of "a national run". Promoters wake up to find their top draws on a train to New York.',
      fx: { talentRaid: 2, payrollMult: 1.15, invaderStrength: 5, allianceChange: { duesMult: 1.0, protection: 0.9 } } },
    { date: '1984-12-28', title: 'A Heel Slaps a Newsman',
      text: 'A big brawling heel slaps a reporter backstage for asking if the matches are fixed. The reporter\'s lawyer arrives at the same speed as the television crew. The commission suspends the heel.',
      fx: { commissionHeat: 5, scandalAll: 3, headline: 'Wrestler slaps reporter: "I shoot, you work!"' } },
    { date: '1985-02-21', title: 'The Network Newsmagazine Segment',
      text: 'A top-rated primetime newsmagazine devotes eight minutes to "Is wrestling fake?" Old wrestlers admit it; promoters sweat; commissions in three states announce hearings.',
      fx: { commissionHeat: 10, scandalAll: 5, ticketMult: 0.97, headline: 'Wrestling: fake? A national debate.' } },
    { date: '1985-03-31', title: 'The Garden Mega-Show',
      text: 'The invader runs a closed-circuit mega-card from the Garden with a pop star, a boxer, a TV star and a bald celebrity. Theaters in 130 cities sell out. Pay cable carries it on the side. The territories are about to find out how big "big" can be.',
      fx: { invaderStrength: 15, unlock: 'closedCircuit', ticketMult: 1.08, merchMult: 1.5, fansShift: -0.04, talentRaid: 1 } },
    { date: '1985-06-14', title: 'The Invader Buys the Midwest Slot',
      text: 'The old upper-Midwest champion is lured away; a famous voice leaves; the sports cable channel drops the Minnesota show and picks up the invader. By fall the first-name stars of the region are on the new roster.',
      fx: { regionTV: 'midwest', invaderStrength: 8, rivalHit: { region: 'midwest', amt: -15 }, fansShift: -0.04 } },
    { date: '1985-09-20', title: 'A Third-Party Rent-A-Slot Bonanza',
      text: 'Independent TV stations discover that wrestling pays. The invader buys the Saturday-afternoon slot in Florida; a local station owner cries all the way to the bank.',
      fx: { regionTV: 'florida', tvCostMult: 1.1, invaderStrength: 6, rivalHit: { region: 'florida', amt: -12 } } },
    { date: '1985-11-24', title: 'Carolina Supershow II',
      text: 'The Carolina promoter\'s Thanksgiving supercard doubles its closed-circuit footprint. Sold out. A cheering crowd, a locker room in tears, a champion crowned. For the last time the old guard gets to feel like kings.',
      fx: { rivalHit: { region: 'midatlantic', amt: 5 }, ticketMult: 1.03 } },
    { date: '1986-02-08', title: 'Oil Bust',
      text: 'Crude oil drops from $30 to $10. Roughnecks are laid off; arenas in Louisiana, Oklahoma and Texas see ticket sales fall off a cliff. The old boomtown promoters start missing payoffs.',
      fx: { regionEcon: { region: 'midsouth', mult: 0.7 }, ticketMult: 0.97 } },
    { date: '1986-03-10', title: 'Syndicated Relaunch',
      text: 'The Mid-South promoter relaunches as a national federation with two weekly syndicated shows to challenge the invader\'s turf directly. The ratings are good. The money is not.',
      fx: { tvCostMult: 1.05, rivalHit: { region: 'midsouth', amt: 5 } } },
    { date: '1986-05-18', title: 'The First Pay-Per-View Wrestling Special',
      text: 'Cable systems let you buy a single event with a button on your remote. The invader\'s second mega-show is on PPV and it sells half a million buys. Promoters learn the phrase "buy rate".',
      fx: { unlock: 'ppv', invaderStrength: 8, ticketMult: 1.05 } },
    { date: '1986-08-05', title: 'The Wrestling Boom Arrives',
      text: 'Attendance spikes nationwide as wrestling hits network Saturday morning. Anybody with a ring and a TV time slot is selling out. The danger: so are the invaders.',
      fx: { ticketMult: 1.12, merchMult: 1.2, payrollMult: 1.1, fansShift: 0.03 } },
    { date: '1986-11-03', title: 'Steroids on the Sports Page',
      text: 'A star football player is suspended for steroids; the newspapers ask about wrestlers. Doctors in Tampa and Dallas get "visits" from sportswriters.',
      fx: { scandalAll: 4, commissionHeat: 4 } },
    { date: '1987-04-09', title: 'The Delta Sells Out',
      text: 'The Louisiana promoter, broke from the oil crash and a million-dollar syndication gamble, sells to the Carolina promoter. Half the roster leaves for New York overnight.',
      fx: { rivalFold: 'midsouth', talentRaid: 2, invaderStrength: 4 } },
    { date: '1987-07-01', title: 'Alliance Cracks',
      text: 'The old-guard alliance meeting devolves into a shouting match over who owes dues. Three members stop sending the champion.',
      fx: { allianceChange: { duesMult: 1.25, protection: 0.7 } } },
    { date: '1987-11-26', title: 'Thanksgiving Night Showdown',
      text: 'Two PPV cards on the same night. The invader tells cable companies that anyone carrying the Carolina show won\'t get its next supercard. Half the systems fold. The Carolina show loses $1 million.',
      fx: { invaderStrength: 8, rivalHit: { region: 'midatlantic', amt: -15 }, tvCostMult: 1.1 } },
    { date: '1987-12-31', title: 'Closing the Books',
      text: 'The Florida, Central States and Pacific Northwest promoters close the year with a pile of IOUs. Several announce "temporary suspensions" which everyone knows are permanent.',
      fx: { rivalFold: 'florida', rivalHit: { region: 'central', amt: -15 } } },
    { date: '1988-01-15', title: 'The Northwest Pulls the Plug',
      text: 'The Portland-Seattle promoter runs his last TV taping in a half-empty studio, then sells the ring and the tape library to a pizza-parlor chain. The mountains did not protect him after all.',
      fx: { rivalHit: { region: 'pacnw', amt: -30 }, fansShift: -0.02 } },
    { date: '1988-03-14', title: 'Memphis Hangs On',
      text: 'The last great studio-TV territory loses its Saturday syndication slot to the invader and keeps going on two stations and cheap outrage. Nothing is more stubborn than a Memphis promoter.',
      fx: { rivalHit: { region: 'memphis', amt: -8 }, regionTV: 'memphis', invaderStrength: 4 } },
    { date: '1988-07-12', title: 'The Cable Mogul Buys the Carolina Empire',
      text: 'The superstation owner, who invented the whole mess, buys the Carolina promotion lock, stock and tapes. The old promoter retires to a lake house. The NWA-ish alliance now has a TV owner as its biggest member.',
      fx: { rivalFold: 'midatlantic', allianceChange: { duesMult: 0.8, protection: 0.4 }, invaderStrength: 2 } },
    { date: '1988-10-01', title: 'Last Territories Standing',
      text: 'The alliance holds its annual convention in a motel conference room with seven members. The champion arrives by Greyhound. The bar bill is paid by the promoter who lost the vote.',
      fx: { allianceChange: { duesMult: 1.0, protection: 0.2 } } },
    { date: '1989-01-20', title: 'A Federal Steroid Bill Gets Introduced',
      text: 'Congress introduces a bill to put anabolic steroids on a controlled-substance list. Every wrestler in America finds out how many hot-shot doctors are lawyers\' friends.',
      fx: { scandalAll: 5, commissionHeat: 6, headline: 'Steroid bill hits the Hill.' } },
    { date: '1989-06-01', title: 'Final Territories',
      text: 'There are maybe four true territories left, each bleeding. The invader is on every screen. The independents run small towns on Saturday night, and the loyal fans know the old names. The era is over.',
      fx: { invaderStrength: 5, fansShift: -0.03 } }
  ],

  invader: {
    name: 'Behemoth Wrestling Federation',
    short: 'BWF',
    owner: 'Vic Maddox Jr.',
    ownerBio: 'A slick, big-voiced second-generation promoter from the Northeast who fires old wrestlers, hires ad men, and believes wrestling is entertainment first and sport never.',
    color: '#7a1fa2',
    startDate: '1984-01-23',
    homeRegion: 'northeast',
    // 0-100 national strength by year; the sim interpolates between dates using timeline invaderStrength too.
    strength: { 1981: 5, 1982: 8, 1983: 15, 1984: 35, 1985: 55, 1986: 70, 1987: 85, 1988: 95, 1989: 100 },
    // chance per year that a given top wrestler on the player's roster is poached (0-1; loyalty/pay reduce it).
    raidChance: { 1981: 0.00, 1982: 0.02, 1983: 0.05, 1984: 0.15, 1985: 0.25, 1986: 0.30, 1987: 0.30, 1988: 0.25, 1989: 0.20 },
    // order in which invader buys local TV slot, with earliest date each purchase may occur.
    tvBuyOrder: [
      { region: 'northeast', date: '1983-01-01' },
      { region: 'georgia',   date: '1984-07-14' },
      { region: 'midwest',   date: '1985-06-14' },
      { region: 'florida',   date: '1985-09-20' },
      { region: 'pacnw',     date: '1985-12-01' },
      { region: 'central',   date: '1986-02-01' },
      { region: 'texas',     date: '1986-06-01' },
      { region: 'midatlantic', date: '1986-10-01' },
      { region: 'midsouth',  date: '1987-04-09' },
      { region: 'memphis',   date: '1988-03-14' }
    ],
    // after these dates the invader may attempt to buy the player's promotion outright
    buyoutOffers: [
      { date: '1985-01-01', priceMultOfValue: 1.2 },
      { date: '1987-01-01', priceMultOfValue: 1.0 },
      { date: '1988-06-01', priceMultOfValue: 0.7 }
    ],
    tactics: ['buys TV slots', 'offers contracts with benefits', 'celebrity tie-ins', 'closed-circuit/PPV', 'merchandise']
  },

  alliance: {
    name: 'National Grappling Alliance',
    short: 'NGA',
    president: 'Buck Tremaine (rotating annual)',
    dues: { monthly: 100, byTier: { 0: 25, 1: 50, 2: 100, 3: 200, 4: 350, 5: 600 }, lateFee: 0.1 },
    champion: {
      name: 'Dutch Dalton Kessler',
      title: 'NGA World Heavyweight Championship',
      tourEveryMonths: 6,
      tourFeePct: 0.10,         // percent of the net gate the champion's visit costs, on top of his guarantee
      guarantee: 1500,          // per night, 1981 dollars
      drawBonus: 0.25          // gate multiplier on a visit
    },
    benefits: ['territorial protection (no raiding by other members)', 'booking exchange of talent', 'champion touring', 'bail-out loans for members in trouble', 'shared legal counsel for commission hearings'],
    rules: [
      { id: 'scandal', text: 'Members lose membership if scandal >= 70 for three months', threshold: 70, months: 3 },
      { id: 'dues',    text: 'Unpaid dues for two quarters: suspended; third: expelled', quarters: 2 },
      { id: 'rep',     text: 'Promotion needs reputation >= 15 to be admitted', minRep: 15 },
      { id: 'tour',    text: 'Must book the champion at least twice a year for a visit', minVisits: 2 },
      { id: 'kayfabe', text: 'A member who admits "fix" on TV is fined $2,500 by the alliance', fine: 2500 }
    ],
    voteMonth: 8,
    notes: 'Protection erodes as the invader grows; at protection < 0.3 members may be raided without alliance support.'
  },

  glossary: [
    { term: 'kayfabe', def: 'The code of keeping the business secret: in public, wrestlers act as if everything is real. Breaking kayfabe is an offence.' },
    { term: 'work', def: 'Anything planned or staged. A worked match has a predetermined finish. "It\'s a work."' },
    { term: 'shoot', def: 'Anything real: a real fight, a real injury, a real feud. "That wasn\'t a work, that was a shoot."' },
    { term: 'mark', def: 'A fan who believes it is real. From carny: a sucker, the mark of the chalk.' },
    { term: 'smart', def: 'Someone who knows the business is a work. "He\'s smart to the biz."' },
    { term: 'heat', def: 'The crowd\'s angry reaction to a heel. Also real backstage animosity between two men.' },
    { term: 'pop', def: 'A loud, sudden cheer from the crowd, usually for a babyface\'s entrance or comeback.' },
    { term: 'babyface (face)', def: 'The hero. A good-guy character who gets the crowd\'s cheers.' },
    { term: 'heel', def: 'The villain. Cheats, insults the crowd, and is paid to be booed.' },
    { term: 'tweener', def: 'A character who is neither clearly face nor heel.' },
    { term: 'turn', def: 'A change of alignment, face to heel or heel to face.' },
    { term: 'jobber', def: 'A wrestler whose job is to lose to make others look good. Also called "enhancement talent".' },
    { term: 'job', def: 'To lose a match on purpose. "He had to job to the kid."' },
    { term: 'put over', def: 'To lose to a wrestler so the winner looks strong. "He put him over."' },
    { term: 'push', def: 'A promoter\'s decision to make a wrestler a star: better matches, more wins, more TV time.' },
    { term: 'bury', def: 'To destroy a wrestler\'s credibility through losses or poor booking, usually out of spite.' },
    { term: 'angle', def: 'A storyline or staged event that advances a feud.' },
    { term: 'program', def: 'A feud of several weeks between two wrestlers or teams that runs from town to town.' },
    { term: 'feud', def: 'A story rivalry between two wrestlers; usually a series of matches.' },
    { term: 'finish', def: 'How a match ends, decided in advance. "What\'s the finish?"' },
    { term: 'spot', def: 'A planned move or sequence in a match.' },
    { term: 'high spot', def: 'A dramatic, risky planned move, such as a flying elbow off the top rope.' },
    { term: 'sell', def: 'To act hurt when hit, so the crowd believes the move hurt.' },
    { term: 'no-sell', def: 'To refuse to react to a move. Disrespectful if it is not part of the plan.' },
    { term: 'stiff', def: 'Hitting harder than necessary, which hurts the opponent.' },
    { term: 'potato', def: 'A real, hard, accidental or deliberate hit that lands too stiffly.' },
    { term: 'blading', def: 'Secretly cutting your forehead with a razor blade hidden in the tape on the wrist, to bleed.' },
    { term: 'juice', def: 'Blood. "He was juicing." "Gone to the juice."' },
    { term: 'hardway', def: 'Real bleeding from a real cut, not a blade job.' },
    { term: 'gig', def: 'A hidden blade, or a minor mark left on the forehead from many cuts.' },
    { term: 'gimmick', def: 'A wrestler\'s character, costume and persona; also a prop, or a clever trick.' },
    { term: 'house', def: 'The paying crowd. "A full house." "Paper the house."' },
    { term: 'paper the house', def: 'To give away free tickets to fill the arena so it looks full on TV.' },
    { term: 'gate', def: 'Ticket receipts, the money at the door.' },
    { term: 'draw', def: 'A wrestler who sells tickets. A "money-draw".' },
    { term: 'payoff', def: 'The envelope of cash given to a wrestler after the show.' },
    { term: 'booker', def: 'The person who decides the finishes, angles and cards. Often the promoter or the top star.' },
    { term: 'promoter', def: 'The owner and operator of a wrestling territory.' },
    { term: 'territory', def: 'A region controlled by one promotion, with its own TV and loop of towns.' },
    { term: 'loop', def: 'The circuit of towns visited each week, sometimes 1000+ miles of highway.' },
    { term: 'house show', def: 'A non-televised live show in a town on the loop. The money show.' },
    { term: 'studio show', def: 'The weekly TV taping, a cheap ad to sell house shows.' },
    { term: 'swerve', def: 'A surprise twist that fools the audience, like a sudden turn.' },
    { term: 'run-in', def: 'An interference by someone not in the match, to break up a finish.' },
    { term: 'schmozz', def: 'A messy ending where everyone brawls in the ring.' },
    { term: 'screwjob', def: 'A finish that robs a wrestler of a win, kayfabe or real.' },
    { term: 'double-cross', def: 'To betray a plan in the ring by going off-script, real or worked.' },
    { term: 'rib', def: 'A practical joke in the dressing room. A "rib" can go too far.' },
    { term: 'cheap heat', def: 'Easy boos from insulting the town, its football team or flag.' },
    { term: 'receipt', def: 'To hit someone back in return for a real injury: "Giving him his receipt."' },
    { term: 'sandbag', def: 'To refuse to cooperate in a match, making the other man look bad.' },
    { term: 'carny', def: 'Carnival language and ways. Wrestling grew up in carnival "athletic shows".' },
    { term: 'ring rat', def: 'A fan who follows the wrestlers for romance or favours.' },
    { term: 'wrestling the crowd', def: 'Working the mood of the arena, slowing down or speeding up.' },
    { term: 'blow-off', def: 'The final match in a feud.' },
    { term: 'blow up', def: 'To run out of breath during a match.' },
    { term: 'dusty finish', def: 'A false win by a babyface that is later reversed; a confusing ending that angers the crowd.' },
    { term: 'enhancement', def: 'The job of a wrestler to make the star look good.' },
    { term: 'workers', def: 'Wrestlers, those who "work".' },
    { term: 'boys', def: 'The wrestlers as a collective. "The boys are restless."' },
    { term: 'dressing room', def: 'The backstage area, the secret society of the business.' },
    { term: 'cut a promo', def: 'To give an interview or speech to build a feud.' },
    { term: 'squash', def: 'A very short one-sided match.' },
    { term: 'tag team', def: 'A pair of wrestlers working together; also the match type.' },
    { term: 'manager', def: 'A mouthpiece who talks for a wrestler, and interferes on his behalf.' },
    { term: 'closed circuit', def: 'A live event beamed to theaters. The 1980s ancestor of pay-per-view.' }
  ]
};
