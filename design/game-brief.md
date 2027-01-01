# Game Brief: Kayfabe Kings

## In your words
ok i want to make a 1980s usa pro wrestling managmaent game, you can play as a wrestler, a manager, or a promotor. each having its own play style and objectives.. this must be extreamly indepth and super nerdy with stats etc. earning new moves for you, or your new wrestler etc, promotor has to bring his company from small backyard and barn events, up into a force in the teritorys. spawn cheper agents to work on the graphic, sound etc. use this game engine to do it. graphics should look like early 90s arcade, esspecally wrestlefest arcade. fun cartoony 16bit art style. ecentric wrestlers. do lots of research into early -mid 80s pro wrestling.. spend alot of time with the research and making the game super indepth.

1. Seat first: promoter
2. Matches: simulated
3. Turn: a turn per day (but you can skip it if no news)
4. Stakes: bankruptcy, fired, scandal etc.
5. History: yes (real 80s regions, fictional promotions and wrestlers, a national "invasion" promotion around 1984)
6. Goal: yes (become the dominant territory by 1989)
7. Tone: more risky, adult game
8. just start making it please.
After play: Please do a complete graphical overhaul. I want the exact 16bit arcade style graphics of wrestlefest. Arcade game. Also expand all layers.. make the game deeper and lean more into the seedy underworld . Expand all game modes. increase stats and depth. Accurate ISH moves. And lots of them. Blood in matches. Cage matches etc. Real 80s territories, moving up to WWE levels if you are successful.
After play: Those graphics look nothing like the wrestlefest ones. Not good!
After play: i was so disapointed with this. it looks a mess. the graphics are nothing like the arcade wrestelfest sprites. please! improve this. . sprites and animation is absolutley terrible. please research the wwf wrestlefest arcade sprites, and make custom 2d sprite sheets for each character. maybe reduce the amount of wrestlers at first until the art is correct. maybe 50 to start.
After play: Keep version 3
After play: Balance the early game
After play: Continue to improve them, closer to wrestle fest (v5: redrawn sprites; ropes react when he reaches them; match logic with condition, spirit, reversals, whips and earned near falls)
After play: Yes, expand the move lists, then add body part damage and the ropes and ring posts are to squashed and short (v6: taller ring in proportion to the men; about 22 moves per man with 22 new animations; damage to head, back, arms and knees)

**Pitch:** Start in 1981 as a nobody running backyard and barn shows, then book, hustle, work the gate and scheme your way to owning the hottest wrestling territory in America before the national invasion swallows everyone.

**Genre:** management sim (promoter career) with simulated, animated matches

**Controls:** mouse-driven menus (click), keyboard shortcuts: Space/Enter = advance day, 1-6 = screens, Esc = close/pause, F = fast-forward match

**Question:** Is booking a card, watching it play out in an arcade ring, and reading the gate/heat/payroll fallout deep enough to keep a stat nerd going for a full season?

**Hooks:** Every wrestler is a sheet of nerdy stats and an eccentric gimmick; the card you book plays out beat by beat (shine, heat, comeback, finish) in a 16-bit arcade ring, and the crowd's heat, the gate and the locker room react to every choice; climbing venue tiers from backyard to arena across real 80s territories.

**Intent:** staged failure *(no)* · payoff builds *(inferred (strong))*

## Look and references
- Sprites: each of the 50 wrestlers and 12 managers has their own 2D sheet (394 drawings a wrestler, 89 two-man moves), rendered by `art/` and saved as editable PNGs in `assets/sprites/`; walk-ons and the created wrestler recolour 12 templates.
- Look: early-90s arcade 16-bit pixel art in the arcade technique (v3): a 427×240 native screen upscaled ×3; ~96-px wrestlers with realistic heroic anatomy, volumetric 7–9-tone shading, selective outlines and readable faces; the arcade camera — big packed crowd across the top ~40%, far ropes horizontal across the screen, near ropes crossing in front at the bottom; light-blue mat with an original logo; blood and steel cages drawn in the ring. Original characters, logos and HUD only. Menus look like a 1984 promoter's office: wood-panel desk, newsprint posters, VHS-label typography, CRT scanline TV for the TV taping. Signature detail: hand-lettered "TONIGHT!" fight-poster for every card you book.
- References: early-90s arcade wrestling (WrestleFest-era): the 3/4 ring, chunky outlined sprites, big impact frames — style only, never its characters, names or screens.
- View: 2D · Camera: static 3/4 ring view for matches; static screens for the office.
- Every figure drawn: no emoji, no plain circles.

## First minute
Title → choose Promoter → name your promotion and pick a starting region. The office opens on Day 1, 1981: $2,500 in the cigar box, a roster of 6 local hopefuls, a backyard booked for Saturday. A note on the desk walks you through booking 3 matches for Saturday's show. You advance days (quiet ones auto-skip), Saturday arrives, the poster shows, and the opener plays out in the arcade ring: shine, heat, a near-fall, the finish. The gate ticks in, payroll ticks out, and your first wrestler's heat jumps because you booked him right.

## Challenge
Weeks 1-4: money is tight, every show must clear payroll and the venue. By month 2 a rival promoter in the region raids a wrestler and runs opposite your dates. A bad card (stale matchups, mismatched styles, no-shows, a heel who won't do the job) burns heat and gate. Scandals (arrests, shoot fights, a blown kayfabe, drug busts) and the commission hit randomly. Cash < -$2,000 for 4 weeks = bankruptcy. Around 1984 the national invasion starts buying TV slots and raiding your top guys.

## Core loop
- Scout/sign talent, set gimmicks, push or bury, assign managers, train moves.
- Book the weekly card(s): matches, angles, finishes, venue, ticket price, promotion spend.
- Show day: matches simulated and shown in the ring; rating, crowd heat, gate, merch.
- Fallout: payroll, morale, injuries, scandals, rival moves; upgrade venue tier, buy TV time, expand into territories.
- *Leads:* management leads money, roster and time; the match sim leads in-ring outcomes.

## Goal & fail state
- Win: the dominant territory (highest regional market share in 3+ regions, or national) by end of 1989.
- Fail: bankruptcy, losing your NWA-style alliance licence after scandals, or your promotion collapsing (no roster).

## Features
- [x] Promoter career: days/weeks/months from 1981, auto-skip quiet days
- [x] Deep wrestler stats (in-ring, charisma, psychology, stamina, toughness, reputation, heat, morale, loyalty, vices) and personalities
- [x] Booking a card: match types, finishes (clean, DQ, count-out, screwjob), angles, ticket price, promo budget
- [x] Simulated match engine (shine, heat, comeback, finish) shown in a 3/4 arcade ring with drawn sprites
- [x] Move learning: moves catalogue, training, finishers earned
- [x] Venue tiers: backyard → barn → VFW hall → armory → civic center → arena
- [x] Territories map with rival promotions, TV deals, talent raids, national invasion from 1984
- [x] Money: gate, merch, TV, payroll, payoffs, travel; weekly ledger
- [x] Events: scandals, injuries, no-shows, locker room politics, commission
- [x] Wrestler career: create-a-wrestler, booking sheets (work it, refuse the job, blade), push and booker favour, pills/steroids, offers, Japan, world titles
- [x] Manager career: a stable of four, ringside plans (distract, trip, object, powder, interfere), promos, lobbying, jumping offices
- [x] The underworld: loan sharks and the vig, envelopes, the ring doctor, skimming, hustles, back-room jobs, four heat meters (press, commission, feds, IRS), the Outfit
- [x] The national tier: going national, syndication, a cable superstation, closed-circuit and pay-per-view supercards, stadiums, merchandise, celebrities
- [x] Blood (blade jobs and hardway), cages and gimmick matches (dog collar, bunkhouse, Texas death, first blood, barbed wire)
- [x] 423 moves with era years, 50 wrestlers (175 more parked until their art is made) with 16 stats and 15 backstage traits, tag teams from the active cast, 12 managers, 14 referees, 250 events
- [x] Save/load

## Your systems
- promoter career · in the slice
- wrestler stats and move learning · in the slice
- simulated matches · in the slice
- territories and national invasion · in the slice
- scandals and bankruptcy · in the slice
- wrestler seat · in the slice
- manager seat · in the slice
- the underworld · in the slice
- the national tier · in the slice

## Keep
-

## Avoid
- real wrestlers' names, real promotions' names, any game's characters, names or screens
- playing matches by hand
- reproducing WrestleFest's sprites, characters, crowd art, HUD or logos (its technique only)

## Out of scope
- Online play: needs a server

## Build order
1. Promoter season 1981-1989: book, simulate, ledger, events, territories, win by dominance, lose by bankruptcy/scandal.
2. Deepen wrestler and manager seats on the same world sim.

---
**Kill condition:** if booking a card and watching it play out is a chore by the fourth week.

**Who it's for / what they feel:** wrestling nerds who love stat sheets; the feeling of a carny hustling a territory into a kingdom.

**Games you love / don't:** Love early-90s arcade wrestling (the look).
