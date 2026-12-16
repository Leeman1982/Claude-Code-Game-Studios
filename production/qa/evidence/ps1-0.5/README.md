# Evidence: PS1 look, crash opening, wider map, upstairs (0.5.0)

Change: `src/main.js` (shaders, world generation, opening, density, stairs AI,
county map), `src/floors.js` (new: stair geometry and level rules),
`src/labels.js` (new: county map label placement).

| Check | Result | Source |
|---|---|---|
| Full suite | 32 / 32 pass | `npm test` |
| New game starts beside the wreck, 966 m north of town, hp 78, 3 dead wanted | pass | `tests/integration/intro.test.mjs` |
| Dead per cell: 3 at the crash, ≤5 at 900 m out, ≥14 near the edge, normal after arrival | pass | same |
| Wreck and the one county car within 400 m of it cannot be driven before town; that car drives after | pass | same |
| 0.4 save loads in town at (-14, -4) with `arrived` set, same home id and cars | pass | same |
| Player climbs to the first floor (3.16 m); upper front wall blocks the door | pass | `tests/integration/stairs.test.mjs` |
| A ground-floor zombie follows up and closes to < 2 m, never slipping back > 0.1 m | pass; fails (0.16 m slip) with the stair-run fix removed | same |
| Landing loot is offered upstairs, not from the room below | pass | same |
| Stair geometry, elevation, level flip, stairwell and side blocking | 6 pass | `tests/unit/floors.test.mjs` |
| County map labels do not overlap | 4 pass, plus `05-county-map.png` | `tests/unit/labels.test.mjs` |
| Visible triangles at three town spots, same seed | 0.4: 83k-87k, 0.5: 50k-59k | headless Chromium scene count |
| Release build boots, car-phone card, Enter, walk: page errors | none | `10`-`12` below |

World after the change: map 4.74 km per side (was 3.46), 494 buildings (was
455), 30 named sites including 4 hamlets, 487 buildings with stairs, 154 with
landing loot.

Images (debug build unless named release; 1280×720):

- `01-ps1-road-north.png`: 240p, vertex snap, dither and fog on the B-road at the start.
- `02-ps1-town-night.png`: Blackthorn at 22:00.
- `03-ps1-wall-texture.png`: affine texture warp and nearest filtering on shopfronts.
- `04-crash-wreck.png`: the wreck in the verge and the body in the road.
- `05-county-map.png`: wider county, four hamlets, labels placed clear of each other, route from the crash.
- `06-hamlet.png`: inside a Hollin End house.
- `07-stairs-climb.png`, `08-upstairs-bedroom.png`, `09-upstairs-stairwell.png`: climbing, the first-floor room, the banister from above.
- `10-release-title.png`, `11-release-car-phone.png`, `12-release-walk.png`: minified release build driven by real key presses.

Not verified: frame rate and feel on real hardware. Headless Chromium renders
with SwiftShader at 1-3 fps, so vertex wobble in motion, how the fog plays, and
whether the walk in is too long or too quiet were not observed. One run showed
the climb timing varying between runs of the same seed ([Likely] a time-based
input in the simulation), which is why the stairs test bounds outcomes, not
exact timings.
