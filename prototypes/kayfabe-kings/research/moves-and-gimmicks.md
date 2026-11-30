<!-- PROTOTYPE - NOT FOR PRODUCTION -->
# Kayfabe Kings: moves, psychology and gimmick research notes

Research for `data/moves.js`, `data/gimmicks.js`. Web sources were fan/entertainment sites rather than archives,
so dates are "good enough for a game" (the `era` field is the year a move was *common*, not first invented).
Items marked (unverified) came from a single weak source or from general wrestling knowledge.

## Sources used
- DDT: https://en.wikipedia.org/wiki/DDT_(professional_wrestling) , https://www.wrestlinginc.com/1111206/the-origins-of-the-ddt-can-be-traced-back-to-before-jake-the-snake-roberts-pioneered-it
  (name popularised by a Texas/Mid-South worker around 1979-80; move itself older and disputed. Game: era 1982, "novel" in 1981.)
- Piledriver / moonsault: https://www.giantbomb.com/piledriver/3015-3993/ , https://whatculture.com/wwe/10-surprising-origins-of-your-favourite-wrestling-moves
  (piledriver was an old finisher, the 1980s Memphis angle used it as a "banned/dangerous" move; moonsault credited to a Mexican worker in the 1970s, reached US rings late 70s/80s.)
- High flying: https://www.si.com/wrestling/2019/09/17/lucha-libre-mexico-united-states , https://en.wikipedia.org/wiki/Lucha_libre
  (lucha aerial style spread via Japan and a few US-touring Mexicans; big US crossover is later, so in 1981-85 aerials are *rare and exotic*, common by 1988.)
- Psychology: https://whatculture.com/wwe/wrestling-psychology-101-everything-you-were-too-afraid-to-ask , https://ringsidereport.net/ring-psychology-storytelling-in-pro-wrestling/ , https://missouriwrestlingrevival.com/2009/12/23/chapter-15-match-structure-by-matt-murphy
- Archetypes: https://www.tvtropes.org/pmwiki/pmwiki.php/Main/EvilForeigner , https://en.wikipedia.org/wiki/Gimmick_(professional_wrestling)
- Territories: https://prowrestlingstories.com/wrestling-territories , https://en.wikipedia.org/wiki/1980s_professional_wrestling_boom

## Move vocabulary by era (how `era` was chosen)
| Era | What was bread-and-butter | Notes for the data |
|---|---|---|
| Pre-1975 (era 1950-70) | headlock, armbar, chinlock, hammerlock, bodyslam, elbow drop, boston crab, figure-four, sleeper, bear hug, dropkick, atomic drop, snapmare, knee lift, boot to the face, forearm, claw hold, Indian deathlock, abdominal stretch, piledriver | Rest holds are the engine of the long matches. Piledriver = old-school killer finisher. |
| 1975-80 | flying elbow/crossbody off the top, camel clutch, cobra-style holds starting, powerslam, backbreaker, torture-rack, clothesline (the "lariat" as a finisher late 70s), big boot, airplane spin as crowd pleaser, rope-a-dope and corner ten punches as comeback spots | Brawl-heavy Southern style (Mid-South, Georgia, Memphis) vs. technical Midwest/Northeast. |
| 1981-83 | DDT (novel), tombstone, powerbomb variants (sit-out), spinning heel kick, superplex, scorpion/sharpshooter-style leglocks, cobra clutch (foreign-heel hold), delayed suplexes, flying clothesline | Aerial moves are exotic. Piledriver "bans/danger angles" - treat as high risk. |
| 1984-86 | enzuigiri, hurricanrana, plancha/tope (lucha import), moonsault, German suplex, full-nelson slam, chicken wing, ankle lock | Japanese Junior-style and lucha influences arrive. TV tapings reward flashy spots. |
| 1987-89 | chokeslam, frog splash, shooting star press, springboard-less high-risk flying, tag-team double-team finishes, more powerbomb variants | Crowd expects bigger. Botch risk climbs with tier. |

## Match psychology (design hooks for the sim)
- **Shine**: babyface opens strong (armdrags, dropkick, armbar reversals), earns crowd. Low risk, high pop.
- **Heat**: heel cuts the face off with a cheap shot (eye rake, low blow, ropes, manager distraction), then grinds with rest holds (chinlock, headlock, bear hug, nerve hold) - crowd hatred builds. Heat is *currency*: the longer the heel works over the face, the bigger the comeback pop.
- **Hope spots**: face makes brief comebacks (rope-a-dope, ten punches, atomic drop) which the heel cuts off. Each one raises the tension, needs `selling` stat to land.
- **Comeback / fire-up**: face no-sells, hot-tag in tag matches, big moves, finisher attempt. False finishes (kickouts) add drama.
- **Finish**: clean (finisher), dirty (foreign object, tights pull, ref bump, manager interference), DQ, count-out, time-limit draw (the territory staple "go to the 60-minute draw" to keep the rematch).
- **Selling**: good sellers make weak moves look lethal; poor sellers waste high-tier moves. Stat `selling`.
- **Heel cheating toolbox (era-correct)**: foreign object (brass knucks, loaded glove, belt), eye rake and thumb to the eye, low blow behind the ref's back, tights pull on a rollup, hold the ropes on a pin, loaded boot, salt/powder to the eyes, chain/cane shot by manager, ref distraction, choke on the ropes with the 4-count, outside interference. Referees in the sim can be "bumped".
- **Territory flavour**: Southern regions (Mid-South, Georgia, Tennessee, Texas) like brawls, blood and mic work; Midwest/AWA and Northeast like athleticism and technique; Florida and Mid-Atlantic like a blend with big characters; Pacific Northwest likes weirdness and high flyers; Central States likes tough-guy realism.

## Gimmick archetypes of the era
Patriot, evil foreigner / Soviet menace, Germanic snob, hillbilly, rock'n'roller, bodybuilder, cowboy, surfer, biker, masked man (lucha/mystery), voodoo/mystic, TV preacher, rich snob, drill-sergeant military, Hollywood pretty boy, wildman, jungle savage, monster, tag team brothers, managers with canes (not wrestlers: out of scope here), Mountie, boxer, Olympian, gladiator, pirate, hippie, trucker, blue-collar union man, lawman, mad scientist, ghoul/graveyard, ladies' division glamour girl and amazon.

### Original eccentric twists invented for the game (all fictional, parody-flavoured)
Wrestling dentist (drills, "root canal" submission), disco roller-skater, honest-used-car salesman ("no reasonable offer refused"), lumberjack, caveman, accountant who claims to be "IRS-free", mayor with a corrupt platform, circus-clown heel, bartender brawler, paperboy/pizza-delivery greenhorns, electrician, weatherman, librarian-nobody, gravedigger, mountie, pirate, Dungeon-master sorcerer, space-age "astronaut" (1969 moon-landing nostalgia), barber, bounty-hunter, tv-repairman, etc.

### Rules followed for names
Everything fictional; no real wrestler or near-copy ring names. Where an archetype is historically tied to a famous performer (e.g. patriot, drill sergeant, Hollywood blond), names, looks, catchphrases and moves are deliberately different and parodic.
