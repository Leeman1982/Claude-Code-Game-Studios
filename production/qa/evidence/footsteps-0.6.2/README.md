# Deadshire 0.6.2: recorded footsteps

## What was run

- `npm test`: 47/47 pass.
  - Unit: each ground maps to its clip, running on hard ground uses the
    running clip, a footfall never repeats the previous one, and every
    footfall can be picked. (The first draft could never pick the top
    footfall of a clip on the first step; the test caught it and it was fixed.)
  - Integration: all 37 clips decode; `foot()` on boards, grass and running on
    road plays stepwood, stepsoft and steprun; the dead's steps play no clip;
    walking forward for 3 s plays recorded steps.
- Cut check: each packed footfall peaks 0-190 ms into its slot (heel strike
  at the start; on wood and grass the toe can be louder, up to 190 ms later).
- `01-release-walk.png`: the release booted with real key presses, walking
  and swinging. No console or page errors.

## Not verified

- Nobody has listened to it. Levels are set by measured loudness.
- The hallway recording carries room noise under each step; with the fades it
  may still be audible as a faint hiss on boards.
