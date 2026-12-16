# Evidence: five first-floor layouts, upper floors without flicker (0.5.1)

Change: `src/floors.js` (`UPPER_ROOMS`, `upperRoom`), `src/main.js`
(`furnishUpper`, `floorCells`, the shell's upper slab in `shell`).

| Check | Result | Source |
|---|---|---|
| Full suite | 34 / 34 pass | `npm test` |
| Each building keeps one layout; all five appear on both stair sides | pass | `tests/unit/floors.test.mjs` |
| Layout shares follow `UPPER_ROOMS` (bedroom listed twice) within 35 % over 600 ids | pass | same |
| Climbing, the dead following, landing loot (0.5 tests, unchanged) | pass | `tests/integration/stairs.test.mjs` |
| Release build boots and walks: page errors | none | `08-release-walk.png` |

Layouts, picked by a hash of the building id: bedroom (double bed, wardrobe;
blood on some beds), nursery (two small beds, toy chest, blocks on a rug),
bathroom (bath, basin, mirror, toilet, tiled floor; blood in some baths),
box room (tea chests, boxes, suitcase, rolled carpet, dust sheets, lamp),
study (bookcase, desk with typewriter and lamp, chair, papers, armchair).
Furniture stands on the side away from the stairs and clear of the landing
where loot can lie.

Fixed on the way: the shell's upper slab (3.00-3.16 m) sat 4 mm under the
floorboards and 14 mm over the ground-floor ceiling. With PS1 vertex snapping
those surfaces flickered through each other at shallow angles
(`07-before-floor-flicker.png`: the pale patch is the ceiling below showing
through). The slab now stops about 5 cm short of both. Upper floors and
ceilings are cut into 1.33 m cells with position-based texture coordinates,
so boards run on across the stairwell pieces and the affine warp stays small.

Images: `01`-`05` one per layout, `06` the stairwell from the landing,
`07` the flicker before the fix, `08` the minified release build.

Not verified: how the rooms read at the game's real frame rate, and whether
five layouts are enough variety over a long play.
