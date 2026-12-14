# Evidence: the dead route round obstacles (0.4.0)

Change: `src/nav.js` (flow field), `src/main.js` (`navUpdate`, `route`, `think`).

| Check | 0.3.0 | 0.4.0 | Source |
|---|---|---|---|
| Chases reaching the player in 45 s, straight line blocked, pace fixed at 1 m/s (60 trials) | 30 / 60 | 57 / 60 (other 3 still en route) | `tests/integration/nav.test.mjs` |
| Mean `update()` cost, 60 s sprint south from Blackthorn | 0.14 ms | 0.33 ms | headless Chromium, SwiftShader container CPU |
| Field rebuild, median / cold first | n/a | 1.9 ms / ~20-26 ms (cold build moved behind the answerphone card) | same |
| Siege: dead reach boards; clearing all waves reaches chapter 3 | pass | pass | `tests/integration/siege.test.mjs` |

Images (top-down, same start points and seed, trails every 0.2 s):

- `01-route-round-building.png`, `02-route-round-building.png`: red = 0.3, green = 0.4.
- `03-release-build-play.png`: the minified release build after 3 s of walking, no page errors.

Not verified: feel and difficulty on real hardware. Headless Chromium runs the
renderer at 1-3 fps, so frame pacing and how the change plays were not observed.
