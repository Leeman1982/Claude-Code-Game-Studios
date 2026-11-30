# Kayfabe Kings — module contract

Plain browser scripts (no ES modules, no build step: it must run from file://). Each file
assigns ONE global. Load order in index.html: config.js, data/*.js, sprites.js, audio.js, game code.
All randomness in data/art may use Math.random ONLY for purely cosmetic animation; gameplay
uses the game's seeded rng.

## Globals and owners

| File | Global | Owner |
|---|---|---|
| data/history.js | `HISTORY` | research agent A |
| data/moves.js | `MOVES` | research agent B |
| data/gimmicks.js | `GIMMICKS`, `ROSTER` | research agent B |
| data/events.js | `EVENTS` | research agent A |
| sprites.js | `SPRITES` | art agent |
| audio.js | `SFX` | sound agent |
| index.html + game/*.js | the sim and UI | lead |

## Wrestler LOOK object (shared by ROSTER and SPRITES)

```js
look = {
  body: 'lean'|'muscle'|'heavy'|'giant'|'stocky'|'fat',
  skin: '#e0a878',            // any hex
  hair: 'bald'|'short'|'mullet'|'long'|'mohawk'|'afro'|'flattop'|'ponytail'|'curly'|'pompadour',
  hairColor: '#3a2410',
  beard: 'none'|'stubble'|'moustache'|'goatee'|'full'|'handlebar',
  mask: null | { color:'#c00010', color2:'#ffd000', style:'full'|'half'|'eyes' },
  facepaint: null | 'warpaint'|'skull'|'stripes'|'star',
  gear: 'trunks'|'singlet'|'tights'|'longjohns'|'overalls'|'kilt',
  gearColor: '#1040c0', gearColor2: '#ffffff',
  boots: '#202020',
  acc: 'none'|'sunglasses'|'headband'|'bandana'|'cowboyhat'|'crown'|'tophat'|'kneepads'|'armband'|'chain'|'feathers'|'helmet'
}
```

## SPRITES API (sprites.js)

All drawing on a CanvasRenderingContext2D in logical pixels. Chunky 16-bit arcade style:
thick dark outlines (2-3 px), flat shading with 1 highlight + 1 shadow tone, big heads,
exaggerated muscles. NO emoji, no text glyphs as art, no plain circles/rects as figures.

- `SPRITES.wrestler(ctx, look, pose, x, y, scale, facing, t)` — x,y = feet centre. facing 1 = right, -1 = left. t = seconds (for idle bob). Poses:
  `'stand','walk','punch','chop','kick','grapple','lift','slam','down','pin','pinned','fly','taunt','hurt','climb','hold','held','dropkick','elbowdrop','stomp','sell'` (any unknown pose falls back to 'stand'). Base height at scale 1 ≈ 96 px.
- `SPRITES.portrait(ctx, look, x, y, size, mood)` — head-and-shoulders bust in a square (x,y top-left). mood: 'neutral'|'angry'|'smug'|'hurt'|'happy'.
- `SPRITES.ring(ctx, x, y, w, h, opts)` — angled 3/4 arcade ring: apron, blue mat, 3 ropes (red/white/blue), 4 turnbuckle pads, steel posts. Returns `{ toScreen(u,v) }` mapping mat coords u,v in [0,1] to screen x,y. opts: `{ matColor, apronText }`.
- `SPRITES.crowd(ctx, x, y, w, h, density, excitement, t)` — rows of drawn heads (varied hair/skin/hats), excitement 0..1 raises arms and adds camera flashbulb pops.
- `SPRITES.referee(ctx, pose, x, y, scale, facing, t)` — striped shirt; poses 'stand','count','dq','raise'.
- `SPRITES.manager(ctx, kind, x, y, scale, facing, t)` — kinds 'suit','cane','fur','military','wizard'.
- `SPRITES.venue(ctx, tier, w, h, t)` — background behind the ring: tier 0 backyard (night sky, fence, string lights), 1 barn (wood beams, hay), 2 VFW/legion hall (wood panel, flags), 3 armory (brick, high windows), 4 civic center (bleachers, banners), 5 arena (dark tiers, spotlights, jumbotron-ish scoreboard).
- `SPRITES.office(ctx, w, h, tier, t)` — the promoter's office background: tier 0 kitchen table/trailer, 1 small office wood panel, 2 nicer, 3 corner office with skyline window. Draw a desk, a rotary phone, a cigar ashtray, a wall calendar, a TV with a CRT glow.
- `SPRITES.poster(ctx, x, y, w, h, card)` — fight poster: card = `{ promo, venue, town, date, matches:[{a:{name,look},b:{name,look},title?}] }`. Hand-lettered "TONIGHT!" look, newsprint palette, main event portraits big.
- `SPRITES.map(ctx, x, y, w, h, regions, highlight)` — stylised US map; regions = HISTORY.regions with `.x,.y` (0..1 normalized) and `.ownerColor`; draws region blobs/labels markers. (Lead may draw the map itself if absent.)
- `SPRITES.icon(ctx, name, x, y, size)` — small UI icons: 'cash','belt','mic','heat','injury','star','calendar','tv','bus','contract','skull','handcuffs','pill','bottle','phone','trophy','arrowUp','arrowDown'.
- `SPRITES.belt(ctx, x, y, w, color)` — championship belt.
- `SPRITES.impact(ctx, x, y, size, t)` — comic impact star burst (drawn polygon), for hits.

## SFX API (audio.js)

Web Audio only, synthesized (no files). `SFX.init(audioContext, destinationNode)` once.
- `SFX.play(name, opts)` names: `'bell'` (ring bell, 3 dings with `opts.times`), `'punch','chop','kick','slam','bodyslam_big','thud','rope','count'` (ref hand slap), `'kickout'`, `'pop'` (crowd pop), `'boo'`, `'cheer'`, `'gasp'`, `'cash'` (register ka-ching), `'click'`, `'page'`, `'phone'` (rotary ring), `'typewriter'`, `'news'` (news sting), `'bad'` (sad trombone-ish), `'good'` (fanfare), `'flash'`.
- `SFX.crowd(level)` — continuous crowd murmur bed, level 0..1 (0 stops it).
- `SFX.music(track)` — chiptune loop, tracks `'title'` (bombastic 80s arena rock riff), `'office'` (laid back synth funk), `'show'` (entrance hype), `'win'`, `'lose'`; `SFX.music(null)` stops. 
- `SFX.setVolume(v)`, `SFX.mute(b)`.

## MOVES (data/moves.js)

```js
MOVES = [ { id:'bodyslam', name:'Body Slam', cat:'power', tier:1,
  req:{ str:40 }, dmg:8, stam:6, pop:4, risk:0.02, pose:'slam',
  sig:false, finisher:false, era:1975, desc:'...' }, ... ]
```
cat: 'strike'|'chop'|'kick'|'grapple'|'power'|'hold'|'submission'|'aerial'|'brawl'|'cheat'|'highspot'.
req keys among: str, agi, tech, brawl, toughness (0-100). tier 1-5 (5 = finisher-grade).
pose: one of SPRITES poses. pop 1-10 crowd value. risk 0-0.3 botch/injury chance.
`finisher:true` = can be a finishing move. `era` = year the move was common in US rings
(lets the game make e.g. moonsaults rare/novel in 1981).

## GIMMICKS / ROSTER (data/gimmicks.js)

```js
GIMMICKS = [ { id:'hillbilly', name:'Backwoods Hillbilly', align:'face'|'heel'|'either',
  stats:{ str:[50,80], agi:[20,45], tech:[10,40], brawl:[55,85], charisma:[40,75] },
  looks:{ body:['heavy','fat'], hair:['long','short'], beard:['full'], gear:['overalls'], acc:['none'] },
  favMoves:['headbutt','bodyslam', ...move ids],
  catchphrases:['...'], entrance:'...', drawRegions:['midsouth','georgia'], heatStyle:'comedy'|'menace'|'hero'|'snob'|'mystery'|'patriot'|'foreign'|'rebel' }, ... ]  // 30+

ROSTER = [ { id:'w_xxx', name:'"Hacksaw" Hank Hollis', gimmick:'hillbilly', region:'midsouth',
  align:'face'|'heel', age:31, look:{...LOOK}, stats:{ str, agi, tech, brawl, stamina, toughness,
  charisma, psychology, selling, looks }, hidden:{ ego, loyalty, pro, drink, drugs, party, gamble, temper },
  moves:['...'], finisher:'moveid', salary: 150 /* per show $ */, pop: 0-100, catch:'catchphrase' }, ... ] // 80+
```

## EVENTS (data/events.js)

```js
EVENTS = [ { id:'dui', title:'Busted on the Interstate', weight:3,
  when:{ minDay:0, tier:[0,5], need:['vice:drink'] },  // need: 'wrestler','two','heel','face','champ','vice:drink|drugs|party|gamble|temper','ego','rival','tv'
  text:'State troopers pulled over {w} doing 95 with ... ',
  choices:[ { label:'Bail him out ($800)', fx:[{cash:-800},{morale:'w',amt:5},{loyalty:'w',amt:10}] },
            { label:'Let him rot', fx:[{miss:'w',days:7},{morale:'w',amt:-15},{scandal:5}] },
            { label:'Spin it as an angle', fx:[{chance:0.5, then:[{heat:'w',amt:15}], else:[{scandal:10},{rep:-5}]}] } ] }, ... ] // 60+
```
Effect keys: `cash:n`, `rep:n` (promotion reputation), `scandal:n` (commission / press heat 0-100, 100 = licence lost), `heat:'w'|'w2', amt` (crowd reaction to that wrestler), `pop:'w',amt` (popularity), `morale:'w',amt`, `loyalty:'w',amt`, `stat:'w', key:'str', amt`, `injure:'w', days:n`, `miss:'w', days:n`, `fire:'w'`, `quit:'w'`, `turn:'w'` (face/heel swap), `fans:n` (regional fan base), `locker:n` (locker room morale all), `chance:p, then:[...], else:[...]`, `flag:'name'`, `log:'text'`.
Text placeholders: {w} {w2} {promo} {region} {town} {rival} {owner} {year}.

## HISTORY (data/history.js)

```js
HISTORY = {
  startYear: 1981, endYear: 1989,
  regions: [ { id:'midsouth', name:'Mid-South', states:'LA · OK · MS · AR', x:0.55, y:0.62,
    towns:[{name:'Shreveport', pop:205000, venue:3}], market: 1-10, tvMarket: 1-10,
    taste:{ brawl:1.3, tech:0.8, aerial:0.9, power:1.1, mic:1.2, blood:1.4 }, culture:'...',
    rival:{ id:'r_x', name:'Delta Championship Wrestling', owner:'Big Earl Boudreaux', strength:60,
      aggression:0.5, color:'#c03020' } }, ... ],   // 8-10 regions
  venues: [ { tier:0, name:'Backyard', cap:80, rent:0, ticket:[2,4], ... }, ...6 tiers ],
  economy: { /* 1981 dollars: prelim payoff ranges, main event %, booker pay, TV time cost,
     ring rental, travel per mile, programs/photos merch, gate splits etc. with notes */ },
  timeline: [ { date:'1983-12-27', title:'...', text:'...', fx:{ ... } }, ... ], // real-era beats re-told with fictional names
  invader: { name:'(fictional national promotion)', owner:'...', startDate:'1984-01-...', ... },
  alliance: { name:'(fictional NWA-like alliance)', ... },
  glossary: [ { term:'kayfabe', def:'...' }, ... ],   // 40+ carny terms
}
```
