# Deadshire 0.6.1: melee and death sounds

## What was run

- `npm test`: 45/45 pass.
  - Unit (`tests/unit/sounds.test.mjs`): every weapon's impact and layer clips
    exist; blades play only stab/slash and the bat only the deep thuds; pitch
    stays inside the spread; horror plays outdoors and dread indoors, never both.
  - Integration (`tests/integration/sound.test.mjs`): all 33 clips decode and
    the 7 beds start. A bat blow that wounds plays a deep thud plus flesh with
    no gore; a head-taking kill plays gore then fall.
- `01-release-swing.png`: the minified release booted with real key presses,
  walked forward and swung the bat three times. No console or page errors.

## Not verified

- Nobody has listened to it. The levels are set by measured loudness.
- Body-fall timing (0.45 s after the kill) has not been matched to the ragdoll by eye.
- Pixabay licence terms are taken from the licence's usual wording, not checked today.
