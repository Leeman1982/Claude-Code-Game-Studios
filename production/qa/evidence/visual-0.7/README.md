# Deadshire 0.7: picture, deaths, blood, weapon weight

## What was run

- `npm test`: 66/66 pass, 19 of them new unit tests.
  - `gore.test.mjs` (7): a kill throws more blood than a wound, with globs
    only on a kill; the spray goes the way the blow drove; drops leave from
    chest height and are mostly fine; every drop lands within its life and only
    big ones leave spots; blood spilt upstairs stays upstairs; the drop cap
    holds; pools spread fast at first and stop at full size.
  - `collapse.test.mjs` (5): the knees give before the body topples; the
    topple speeds up like a fall; the body lands flat, bounces a little and
    lies still; the tip never passes flat or upright; struck from the front a
    body falls back, from behind forward.
  - `feel.test.mjs` (7): turning right swings the weapon left and looking up
    swings it down; it springs back once you stop; the trail is bounded; a
    heavy tool trails further and returns slower; a long frame doesn't blow
    the spring up; standing still there is only breathing, and spent, the
    weapon droops; the bob dips on each footfall and harder when running.
- Pixel measurements in headless Chromium (SwiftShader):
  - Occlusion indoors: mean darkening about 2.5 levels of 255, with about 10%
    of pixels more than 8 levels darker. The distant house shows no change.
  - Glow: the daylit road matches PS1 mode's brightness. Only lamps, windows
    and lights glow.
  - Vignette: about 8 levels darker at the corners.
- `09-release-boot.png`: the release booted with real key presses. No console
  or page errors.

## Evidence

| File | Shows |
|---|---|
| `01-street-day-before-after.png` | Street by day: 0.6.2 at 240p, then 0.7 Enhanced |
| `02-closeup-before-after.png` | A zombie close up, same before/after |
| `03-night-torch-before-after.png` | Night by torchlight, same before/after |
| `04-kill-before-after.png` | A kill: cube blood in 0.6.2, droplet spray in 0.7 |
| `05-death-back-and-forward.png` | Side-on frames from 0 to 1.3 s of a fall backward and a fall forward |
| `06-occlusion-on-off.png` | The same room with occlusion on and off |
| `07-lamp-glow-enhanced-vs-ps1.png` | A street lamp at night, Enhanced vs PS1 240p |
| `08-weapon-rest-vs-turning.png` | The weapon at rest and mid-turn |
| `09-release-boot.png` | The built release after boot |

## Not verified

- Speed on a real GPU. SwiftShader timings were too noisy to use. Enhanced
  draws at 360p with an extra full-screen pass, so it costs more than PS1 240p.
  If it stutters, Picture > PS1 240p is the 0.6.2 path.
- Nobody has watched it in motion at a real frame rate. The death, sway and
  blood were checked frame by frame, not played.
- The occlusion, glow and vignette strengths were tuned by eye from stills
  and the measurements above.
