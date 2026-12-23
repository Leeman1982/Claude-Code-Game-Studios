<!-- PROTOTYPE - NOT FOR PRODUCTION -->
# Kayfabe Kings v2 — module contract (binding for every agent)

Plain browser scripts, no modules, no build step, must run from `file://` and offline.
Each file assigns ONE global (or the few named below). Gameplay randomness uses the game's
seeded `rng()`; art and data files may use `Math.random` only for purely cosmetic animation,
and must not call it at load time for anything persistent.

## The look (v2): original 16-bit arcade pixel art

Early-90s arcade wrestling **technique**, entirely **original content**:

- Every scene is drawn into a **320×180** low-res buffer and upscaled ×4 (nearest neighbour) to
  1280×720. Every sprite pixel is a real pixel: no smooth vector edges, no anti-aliasing left in.
- Wrestlers are ~60–72 px tall at native res, **semi-realistic heroic proportions** (big
  chest and shoulders, thick arms and thighs, a head about 1/7 of the height) — NOT chibi.
  1 px dark outline (not black: a dark tone of the neighbour colour, or #1a1020), 3–4 tone
  shading per colour ramp lit from top-left, muscle definition drawn as 1-px shade lines (pecs,
  abs, deltoids, biceps, quads), selective ordered dithering on big gradients.
- Camera: high, looking across the ring, the far ropes near the top of the screen with the
  crowd behind them, the mat filling most of the screen as a wide trapezoid, the near ropes
  crossing in FRONT of the wrestlers near the bottom. Sprites do NOT scale with depth.
- Colours: saturated, warm, arcade. Light-blue/cyan mat by default.
- Reference screenshots of a 1991 arcade wrestling game sit at
  `/root/.claude/uploads/58daa0a5-d396-5e83-aca7-1dcd0033213e/72af58a9-image.jpg` and
  `/root/.claude/uploads/58daa0a5-d396-5e83-aca7-1dcd0033213e/7062c881-image.png`.
  Use them ONLY to calibrate technique: sprite size relative to the screen, proportions, shading
  depth, outline weight, dithering, camera angle. **Do not reproduce anything in them**: no
  character resembling any wrestler shown (no blond-moustache yellow-trunks hero, no face-painted
  spike-shoulder team, no drill-sergeant), no logos or lettering, no HUD layout, no crowd sprites,
  no mat logo. All figures, colours, screen layouts, logos and lettering are our own designs.

## Globals and owners

| File | Global(s) | Owner |
|---|---|---|
| `pixel/sprites.js` | `PIX` (sprite part: rig, poses, anims, portraits, props) | sprite agent |
| `pixel/stage.js` | adds to `PIX` (stage part: ring, cage, crowd, venues, font, HUD, fx, office, poster, map, belts, icons) | stage agent |
| `data/moves.js` | `MOVES` | moves agent |
| `data/gimmicks.js` | `GIMMICKS`, `ROSTER`, `TAGTEAMS`, `MANAGERS`, `REFEREES` | roster agent |
| `data/history.js` | `HISTORY` (exists; territory agent may extend) | territory agent |
| `data/territory.js` | `CIRCUITS`, `NATIONAL` | territory agent |
| `data/underworld.js` | `UNDERWORLD` | territory agent |
| `data/events.js` | `EVENTS` (keep all existing, append new) | territory agent |
| `audio.js` | `SFX` | (exists) |
| `game/*.js`, `index.html` | the sim and UI | lead |

`pixel/sprites.js` loads first and must create `window.PIX = window.PIX || {}`;
`pixel/stage.js` must also start with `window.PIX = window.PIX || {}` and only ADD keys.
Neither may overwrite the other's keys.

## LOOK v2 (shared by ROSTER, MANAGERS, REFEREES and PIX)

All v1 fields stay valid. New fields are optional with sane defaults.
```js
look = {
  body: 'lean'|'muscle'|'heavy'|'giant'|'stocky'|'fat'|'wiry'|'roided'|'female',
  height: 1.0,                 // 0.88..1.15 multiplier (giant ~1.12, stocky ~0.92)
  skin: '#e0a878',
  hair: 'bald'|'short'|'mullet'|'long'|'mohawk'|'afro'|'flattop'|'ponytail'|'curly'|'pompadour'|'balding'|'buzz'|'jheri'|'braids',
  hairColor: '#3a2410',
  beard: 'none'|'stubble'|'moustache'|'goatee'|'full'|'handlebar'|'chops',
  mask: null | { color, color2, style:'full'|'half'|'eyes' },
  facepaint: null | 'warpaint'|'skull'|'stripes'|'star'|'demon'|'clown',
  gear: 'trunks'|'briefs'|'singlet'|'tights'|'longjohns'|'overalls'|'kilt'|'jeans'|'leotard'
        |'suit'|'tux'|'furcoat'|'military'|'robe'|'striped',   // last six: managers/referee
  gearColor: '#1040c0', gearColor2: '#ffffff',
  pattern: null | 'stars'|'stripes'|'flames'|'lightning'|'checker'|'leopard',
  boots: '#202020', kneepads: null | '#color', wristtape: null | '#color',
  acc: 'none'|'sunglasses'|'headband'|'bandana'|'cowboyhat'|'crown'|'tophat'|'chain'|'feathers'
       |'helmet'|'armband'|'fedora'|'eyepatch'|'dogcollar'|'glove',
  tattoo: null | 'arms'|'chest'|'back'|'full',
  scars: false,                 // forehead blade scars (veteran bleeders)
  chesthair: false
}
PIX.REF_LOOK                     // a ready referee look (gear 'striped')
```

## PIX — sprite part (`pixel/sprites.js`)

A **skeletal rig** rasterised into a small offscreen canvas at native res, then pixel
post-processed: alpha threshold, palette quantise (with optional 2×2/4×4 ordered dither between
the two nearest ramp tones), 1-px outline pass. Rotation (`rot`) is applied to the rig BEFORE
rasterising, so rotated bodies stay crisp. Results are cached (key = look id/hash, pose, frame,
rot quantised to 15°, blood, prop, facing) — the match viewer will call this every frame.

```js
PIX.sprite(look, pose, opts) -> { canvas, ax, ay }   // ax, ay: anchor = point between the feet
                                                     // (for rot != 0: the body's centre, see below)
// opts: { facing: 1|-1, frame: 0.., rot: radians, blood: 0..3, prop: null|'chair'|'object'|'belt'|'cane'|'bottle',
//         flash: false (white hit flash), lookId: 'w_xxx' (cache key hint) }
PIX.drawSprite(g, look, pose, x, y, opts)            // draws with the anchor at integer x, y
PIX.portrait(look, mood, size) -> canvas              // pixel bust, size 24|32|48 px; mood 'neutral'|'angry'|'smug'|'hurt'|'happy'|'bloody'
PIX.POSES                                            // array of the pose names implemented
```
**Required poses** (frames in brackets): `stand`[0-1 idle], `walk`[0-3], `run`[0-3], `punch`[0 wind,1 hit],
`chop`[0,1], `kick`[0,1], `bigboot`, `knee`, `headbutt`, `clothesline`, `grapple` (collar-and-elbow),
`lift` (arms overhead), `carry` (holding a body at chest/shoulder), `slamdown`, `squat` (arms
round a waist), `bridge` (back bridge), `fall`, `down` (on back), `downfront` (face down), `sit`,
`kneel`, `hurt` (doubled over), `stagger`, `pinned`, `cover` (lateral press across a body),
`elbowdrop`, `legdrop`, `kneedrop`, `splash` (prone in the air), `dive` (horizontal flying),
`dropkick` (airborne, both feet), `climb` (on the turnbuckle), `perch` (standing on the top
rope), `taunt` (double biceps), `point`, `cheer` (arms up), `hold` (applying a hold), `held`
(trapped, struggling), `choke`, `eyerake`, `swing` (prop overhead), `stomp`, `tag` (arm out),
`climbcage`, `bladed` (hand to bleeding forehead),
`ref_count` (referee down on one knee slapping), `ref_signal`, `ref_raise`, `ref_down`.
Unknown poses fall back to `stand`. **Blood**: 0 none · 1 trickle from the forehead · 2 streaks
down face and chest · 3 crimson mask. **Bodies**: every `body` value has a clearly different
silhouette; `female` is athletic with a leotard (tasteful, no sexualised detail).

### Two-person animation families
```js
PIX.anim(family, t) -> {          // t in [0,1] across the whole move
  a: { pose, frame, x, y, rot, flip },   // attacker; x,y screen px offset from the attacker's
  d: { pose, frame, x, y, rot, flip },   // base anchor, +x = the attacker's facing direction, -y = up
  hit: bool,                             // true on the frames of the impact
  sfx: null|'punch'|'chop'|'kick'|'slam'|'bodyslam_big'|'thud'|'rope'|'count'|'chair',
  shake: 0..1
}
PIX.ANIMS = { family: { dur: seconds at speed 1 (0.6–2.5), hitAt: 0..1, end: { a:'stand'|..., d:'down'|'stand'|'held'|'hurt'|'downfront'|'sit' } } }
```
The defender's base anchor = attacker anchor + (`PIX.REACH` px) in the facing direction at
t=0 (default 22 px). `flip:true` turns a body to face the other way. Families (every one must exist;
any not hand-made yet maps to the nearest listed fallback in brackets, and `PIX.anim` handles that):

strikes: `punch` `chop` `forearm`[punch] `headbutt` `kick` `bigboot`[kick] `superkick`[kick]
`knee`[kick] `clothesline` `lariat`[clothesline] `shoulderblock`[clothesline] `eyerake`[punch]
`choke` `stomp` `lowblow`[kick]
slams/power: `bodyslam` `powerslam`[bodyslam] `backbreaker` `atomicdrop`[backbreaker]
`gorillapress` `samoandrop`[bodyslam] `chokeslam`[bodyslam] `spinebuster`[powerslam] `bearhug`
suplexes: `suplex` `bellytobelly`[suplex] `german` `brainbuster`[suplex] `northernlights`[suplex]
`piledriver` `tombstone`[piledriver]
neck: `ddt` `neckbreaker`[ddt] `bulldog`[ddt] `legsweep`[neckbreaker]
throws: `hiptoss` `armdrag`[hiptoss] `irishwhip` `cornerwhip`[irishwhip] `airplanespin` `giantswing`[airplanespin]
ground: `elbowdrop` `legdrop` `kneedrop`[elbowdrop] `splash`
aerial: `dropkick` `topelbow` `topsplash`[topelbow] `crossbody` `missiledropkick`[crossbody]
`divingheadbutt`[topsplash] `moonsault`[topsplash] `flyingknee`[crossbody]
holds: `headlock` `armbar`[headlock] `sleeper` `figurefour` `bostoncrab` `camelclutch`[bostoncrab]
`abstretch` `claw` `chinlock`[sleeper] `surfboard`[bostoncrab] `scorpion`[bostoncrab] `cobraclutch`[sleeper]
pins: `cover` `rollup` `sunsetflip`[rollup] `schoolboy`[rollup]
cheating & weapons: `foreignobject` `chairshot` `beltshot`[chairshot] `caneshot`[chairshot]
`powder` `bottleshot`[chairshot]
corner: `tenpunch` `cornersplash`
misc: `taunt` `tag` `bladejob` `refbump` `lockup`
outside & cage: `postslam` `railthrow`[irishwhip] `cageram` `cageclimb` `cageescape`[cageclimb]

## PIX — stage part (`pixel/stage.js`)

All coordinates are native 320×180 pixels; draw on the context you are given.
```js
PIX.stage(g, opts) -> { toScreen(u, v) -> {x, y}, front(g), floorY }
//  opts: { tier: 0..6, t: seconds, excite: 0..1, cage: bool, logo: { text, color, color2 },
//          apron: 'TEXT', blood: [{u, v, n}], ringColor: '#hex' (mat), night: bool }
//  Draws venue backdrop, crowd, far ropes and posts, mat (with an original logo built from
//  logo.text initials), blood splats, and the cage's BACK wall if cage. Returns toScreen for mat
//  coords u (0 left .. 1 right), v (0 far .. 1 near), and front(g) that draws the near ropes,
//  near posts/turnbuckles and the cage FRONT mesh (if cage) OVER the sprites.
//  Tiers: 0 backyard (night, grass, chain-link, string lights) · 1 barn (beams, hay) ·
//  2 VFW/legion hall (wood panel, flags, folding chairs) · 3 armory/high-school gym (brick,
//  bleachers, high windows) · 4 civic center (tiers of seats, banners) · 5 arena (dark tiers,
//  spotlights, scoreboard) · 6 stadium/dome supercard (vast crowd, light towers, entrance ramp).
//  Crowd density/size grows with tier; excite raises arms, signs and camera flashes.
PIX.font: 5×7 (and a 2× variant) bitmap font, upper+lower case, digits, punctuation ★ $ % & ! ? : . , ' " - + / ( ) #
PIX.text(g, str, x, y, { color, shadow:'#000'|null, align:'left'|'center'|'right', scale:1|2, outline:bool }) -> width
PIX.textWidth(str, scale)
PIX.hud(g, { a:{name, look, hp, bleed}, b:{name, look, hp, bleed}, crowd:0..1, label:'MAIN EVENT', timer:'08:12' })
//  Our own arcade HUD design: name plates with PIX.portrait boxes, segmented life bars, a crowd heat meter.
PIX.panel(g, x, y, w, h, style)   // pixel window frame for in-canvas boxes (commentary, results)
PIX.impact(g, x, y, t, size)      // pixel starburst / spark, t 0..0.4 s
PIX.dust(g, x, y, t)              // mat dust puff on slams
PIX.office(g, tier, t)            // 320×180 promoter office: 0 trailer kitchen table · 1 storefront
                                  //   · 2 downtown suite · 3 corner office · 4 national HQ penthouse
PIX.backroom(g, t)                // a smoky back room: card table, cash, a fedora on a hook, one bulb
PIX.poster(g, w, h, card)         // pixel fight poster, card = { promo, venue, town, date, matches:[{a:{name,look}, b:{name,look}, title}] }
PIX.belt(g, x, y, style, color)   // style 0..4 championship belts (~40×14 px)
PIX.map(g, x, y, w, h, regions, highlight)   // pixel US map, regions = HISTORY.regions + {ownerColor}
PIX.icon(g, name, x, y)           // 10×10 icons: cash belt mic heat injury star calendar tv bus contract
                                  //   skull handcuffs pill syringe bottle phone trophy fedora dice
                                  //   knife fire gavel camera newspaper arrowUp arrowDown
PIX.css()                         // returns { panel, button, buttonHot } data-URL images for 9-slice pixel UI frames
```

## MOVES v2 (`data/moves.js`)

Keep every existing id (other files reference them). Add new moves; add new fields to all:
```js
{ id, name, cat, anim, tier, req, dmg, stam, pop, risk, sig, finisher, era, desc,
  style: 'brawler'|'technician'|'powerhouse'|'highflyer'|'showman'|'giant'|'hardcore'|'shooter'|'any',
  setup: 'standing'|'running'|'grounded'|'corner'|'top'|'behind',
  result: 'down'|'stand'|'hurt'|'held'|'downfront'|'sit',
  blood: 0..0.3,        // chance the defender is busted open hardway
  cheat: bool }
// cat: strike chop kick brawl grapple throw power suplex hold submission aerial highspot corner pin cheat weapon
// anim: one family name from the list above. pose (v1) is kept for old code.
```

## ROSTER v2 (`data/gimmicks.js`)

```js
ROSTER entry = { id, name, nick, gimmick, region, align, age, gender:'m'|'f',
  height:'6\'4"', weight: 275, billed: 'Parts Unknown', style,
  look: LOOK v2,
  stats: { str, agi, spd, tech, brawl, air, stamina, toughness, recovery, selling, psychology,
           timing, charisma, looks, aura, acting },          // 0-100
  hidden: { ego, loyalty, pro, politics, ambition, temper, greed,
            drink, pills, coke, roids, gamble, party,          // vices 0-100
            durability, potential },                           // potential = peak ceiling 0-100
  moves: [ids], finisher: id, salary, pop, catch, tagTeam: id|null, manager: id|null }
TAGTEAMS = [{ id, name, members:[id, id], align, desc }]
MANAGERS = [{ id, name, look, align, charisma, cheat, mic, cut, pay, region, specialty, desc }]
//   specialty: 'cane'|'powder'|'loadedpurse'|'mouth'|'contacts'|'muscle'|'voodoo'|'money'
REFEREES = [{ id, name, look, crooked: 0-100, fastCount: 0-100, region }]
```

## EVENTS v2 (`data/events.js`, appended) — effect keys the sim implements

Existing keys: `cash rep scandal heat pop morale loyalty stat injure miss fire quit turn fans locker flag log chance/then/else`.
New keys:
- `legal: { press:n, commission:n, feds:n, irs:n }` — the four heat meters (0-100)
- `mob: n` — the Outfit's opinion of you (-100 enemy .. +100 friend)
- `vice: 'w'|'w2', key: 'drink'|'pills'|'coke'|'roids'|'gamble'|'party'|'temper', amt`
- `loan: { lender: id, amt }` — puts a loan on your books
- `die: 'w'` (a death; use sparingly, only after extreme vices) · `retire: 'w'` · `jail: 'w', days`
- `chain: 'eventid', days: n` — queue a follow-up event n days later (needs that id in EVENTS)
- `npc: 'id', amt` — change an underworld NPC's favour
- `money: 'w', amt` — change a wrestler's bank (wrestler mode) · `push: 'w', amt` (booker favour)
`when` additions: `years:[a,b]`, `reqFlag`, `need` adds `'loan' 'doctor' 'skim' 'mobfriend' 'mobenemy'
'national' 'cage' 'blood' 'vice:coke' 'vice:roids' 'vice:pills' 'seat:promoter' 'seat:wrestler' 'seat:manager'`.
Placeholders: `{w} {w2} {promo} {region} {town} {rival} {owner} {year} {invader} {alliance} {npc:<id>}`.

## UNDERWORLD (`data/underworld.js`)
```js
UNDERWORLD = {
  npcs: [{ id, name, role, region|null, desc, greed:0-100, danger:0-100 }],
  //  roles: loanshark mobboss pilldoctor commissioner sheriff stationmgr reporter bookie lawyer accountant fed promoterfixer
  lenders: [{ id, npc, name, rate /*weekly*/, max, legit, desc }],
  bribes:  [{ id, role, name, cost /*monthly 1981 $*/, desc, fx: { taxMult, bloodOK, scandalDecay, riotGuard, tvKeep, pressMute, raidWarn }, fedsRisk /*per month*/ }],
  drugs:   [{ id, name, npc, cost /*weekly*/, desc, fx: { fatigueRecover, injuryHeal, looksGain, staminaBoost }, risk: { addiction, overdose, feds } }],
  scams:   [{ id, name, desc, cashMult, risk: { irs, press, feds } }]
}
```

## CIRCUITS / NATIONAL (`data/territory.js`)
```js
CIRCUITS = { regionId: { tv: { name, station, town, day, format }, loop: [{ dow: 0..6 /*0=Mon*/, town }],
                         flagship: town, notes, quirks: [string] } }    // towns must exist in HISTORY.regions[].towns
NATIONAL = { cable: { name, station, unlock, costWeek, reach }, syndication: {...}, closedCircuit: {...}, ppv: {...},
             venues: [{ tier:6, name, cap, rent, ticket, rep, setup, notes }],
             merch: [{ id, name, cost, perHead, unlock, desc }],
             celebrities: [{ id, name /*fictional*/, type, cost, fx, desc }],
             japan: { promos: [{ id, name /*fictional*/, fee, weeks, desc }] } }
```

## v3 REVISION (supersedes the numbers above) — closer to the early-90s arcade technique

The person compared v2 with the reference screenshots and said it looks nothing like them. What
was wrong, in technique: sprites too small, too cartoony (thick dark outlines everywhere, 3–4
tones per colour, simple faces), the camera too far back (the whole ring visible with empty
mat), the crowd a thin strip of tiny heads. v3 fixes the technique. Everything stays ORIGINAL:
no character, costume, crowd art, logo, lettering or HUD layout from the references.

- **Native resolution 427×240** (upscaled ×3 to 1281×720, nearest neighbour). Same 240 lines as
  the arcade hardware, so figures get arcade-level pixel counts.
- **Camera / framing**: crowd fills the top ~40% of the screen (y 0–96) with large, densely
  packed, shaded fans; the far top rope runs horizontally across the whole screen at y≈96–100
  with the far corner posts at the screen edges (x≈6 and x≈420); the mat fills y≈100–240; the
  three near ropes run horizontally across the bottom (y≈200, 216, 232) IN FRONT of the
  wrestlers; the side ropes are steep diagonals from the far posts to near posts off-screen.
- **Sprites**: standing height ≈96 px (86–108 by body/height). Realistic heroic anatomy, head ≈1/7.5
  of the height. Per-pixel lit volumes (limb capsules, head and muscle ellipsoids: pecs, delts,
  biceps, triceps, forearms, lats, abs blocks, obliques, quads, calves, glutes) shaded with a
  top-left key light, ambient, rim light and an oiled-skin specular highlight, quantised to 7–9
  tone ramps per material with ordered dither only in mid transitions. **Selective outline**:
  silhouette only, in the darkest tone of the neighbouring material (never pure black), lighter
  or absent on lit edges; no interior black lines — definition comes from shadow tones.
  Realistic faces (brow shadow, eye whites, pupils, nose highlight, mouth, jaw), hair with
  strand highlights, shaped hands, spandex sheen on gear.
- **PIX.REACH ≈ 32** and every PIX.anim offset scaled to the new size (×1.5).
- HUD occupies y 0–30 over the crowd; a one-line commentary ticker at the bottom
  (`PIX.ticker(g, text, t)`, y 228–240).
- All other stage art (offices, back room, poster, map, belts, icons) is redrawn at 427×240.
