<!-- PROTOTYPE - NOT FOR PRODUCTION -->
# The sprite workshop

Draws every sprite sheet in `assets/sprites/`. All characters, poses and moves are original; no frames come from any game.

| File | Job |
|---|---|
| `body.py` | builds each body from the CC0 MakeHuman base mesh and pushes it to arcade proportions |
| `rig.py` | skeleton and joint reach |
| `poses.py` | about 180 poses and the looping animations (stance, walk, run, selling...) |
| `clips.py` | 111 two-man moves: who is in which drawing, where, and when it lands. The last 22 (`LATE`) reuse drawings already on the sheets, so adding one needs only `build.py index` |
| `muscle.py` | the drawn muscles: an oval per muscle, with the lines between them |
| `paint.py`, `raster.py`, `forge.py` | gear, hair, hand-made pixel faces, six-tone palettes, outlines, pixel cleanup |
| `build.py` | renders and packs the sheets, portraits and `index.js` |
| `single_file.py` | packs the whole game into one offline HTML file |
| `templates.json` | the 12 recolourable rookies (create-a-wrestler and walk-ons) |

## Rebuild

```bash
pip install numpy pillow numba scipy
```

```bash
pip download anny==0.6.2 --no-deps && unzip anny-0.6.2*.whl -d anny
```

```bash
cd art && MPFB=$PWD/../anny/anny/data/mpfb2 KK_PARTS=/tmp/kkparts python build.py all
```

`all` renders all 76 sheets. After that, one wrestler is `build.py <id>` followed by `build.py index`,
with the same two variables set: the index step reads the pieces kept in `KK_PARTS`.

## Change a wrestler

- By hand: open `assets/sprites/<id>.png` in Aseprite or any pixel editor and paint. Keep each frame
  inside its box (`index.js` holds the boxes). Rebuilding that wrestler overwrites hand edits.
- By recipe: change the `look` in `data/gimmicks.js` (or `DRESS` in `data/cast.js`) and rebuild.
- Bring back one of the 175 who are parked: add the id to `CAST` in `data/cast.js`, build it, then `index`.
