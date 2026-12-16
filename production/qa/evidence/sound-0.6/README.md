# Deadshire 0.6: recorded sound evidence

## What was run

- `npm test`: 42/42 pass (unit + integration, headless Chromium with SwiftShader).
  - `tests/unit/sounds.test.mjs`: bed levels by state (title, day, night,
    indoors, town, rain, fire distance, crowd size).
  - `tests/integration/sound.test.mjs`: all 23 clips decode in the browser,
    all 6 looping beds start, every clip plays through `sfx()`, and gameplay
    events fire the right clip: eat → slurp, shoot → gun, walk in a front
    door → door, at least 15 of 40 moans recorded, harm to 0 → death.
- `tools/prep-sfx.py`: decoded lengths match `manifest.json`; the loop
  seams were checked by sample jumps on the first ten clips only.
- `01-release-walk.png`: the minified `release/Deadshire.html` booted with real
  key presses through the title and the car phone into play. No console or
  page errors.

## Not verified

- **Nobody has listened to it.** Levels were set by measured loudness (RMS of
  the active part, -1 dBFS peak cap), not by ear. The mix balance against the
  synth score is a guess and can be adjusted on the Sound levels sliders.
- The loop seams of drizzle, rain, horde and dread were not checked by ear.
- Opus decoding on Safari and iOS was not tested. If decoding fails, the
  game falls back to the synthesised sounds.
- Clip licences are not verified (see `assets/audio/sfx/CREDITS.md`).
