// Recorded sound (0.6): which Sound levels slider each clip plays under, how
// loud it is, and how the looping beds follow the scene. Pure, so it runs
// under `node --test` (tests/unit/sounds.test.mjs). The clips themselves are
// prepared by tools/prep-sfx.py and bundled by src/sfx-data.js; playback is in
// src/main.js. Where a clip cannot be decoded, the synthesised sounds remain.

/** Per clip: the mixer bus (a Sound levels slider) and its gain with that slider at 100 %. */
export const SFX = {
  click: { bus: 'Effects', gain: 0.5 },
  press: { bus: 'Effects', gain: 0.4 },
  crack: { bus: 'Effects', gain: 0.85 },
  smash: { bus: 'Effects', gain: 0.8 },
  door: { bus: 'Effects', gain: 0.5 },
  death: { bus: 'Effects', gain: 0.9 },
  punch: { bus: 'Effects', gain: 0.8 },
  flesh: { bus: 'Effects', gain: 0.6 },
  stab: { bus: 'Effects', gain: 0.8 },
  slash: { bus: 'Effects', gain: 0.8 },
  thud: { bus: 'Effects', gain: 0.8 },
  deep1: { bus: 'Effects', gain: 0.85 },
  deep2: { bus: 'Effects', gain: 0.85 },
  deep3: { bus: 'Effects', gain: 0.85 },
  fall: { bus: 'Effects', gain: 0.6 },
  gore: { bus: 'Effects', gain: 0.7 },
  stepwood: { bus: 'Footsteps', gain: 0.55 },
  stephard: { bus: 'Footsteps', gain: 0.5 },
  stepsoft: { bus: 'Footsteps', gain: 0.55 },
  steprun: { bus: 'Footsteps', gain: 0.5 },
  bite: { bus: 'Effects', gain: 0.85 },
  gun: { bus: 'Effects', gain: 0.95 },
  keys: { bus: 'Effects', gain: 0.6 },
  slurp: { bus: 'Effects', gain: 0.55 },
  scream: { bus: 'Effects', gain: 0.7 },
  groan: { bus: 'Dead', gain: 0.8 },
  moan: { bus: 'Dead', gain: 0.8 },
  alarm: { bus: 'Weather', gain: 0.4 },
  thunder: { bus: 'Weather', gain: 0.9 },
  driveby: { bus: 'Weather', gain: 0.45 },
  fire: { bus: 'Effects', gain: 0.55 },
  crickets: { bus: 'Weather', gain: 0.3 },
  drizzle: { bus: 'Weather', gain: 0.45 },
  rain: { bus: 'Weather', gain: 0.6 },
  horde: { bus: 'Dead', gain: 0.5 },
  dread: { bus: 'Music', gain: 0.35 },
  horror: { bus: 'Music', gain: 0.35 },
};

/** The clips that loop as beds under the scene. */
export const BED_NAMES = ['horde', 'crickets', 'drizzle', 'rain', 'fire', 'dread', 'horror'];

/** How the beds and occasional sounds respond to the scene, in metres and seconds. */
export const BEDS = {
  /** Live dead within this range feed the horde bed. */
  hordeReach: 32,
  /** One of the dead at this distance counts half. */
  hordeHalf: 7,
  /** This many dead at arm's length is the full bed. */
  hordeFull: 5,
  /** The horde through walls, as a share of outdoors. */
  hordeIndoor: 0.6,
  /** The hearth crackle is at half level this far away. */
  fireHalf: 2.5,
  /** And silent beyond this. */
  fireReach: 12,
  /** A hearth in another room, or below you, counts as this many times further away. */
  fireWall: 2.5,
  /** Crickets fall silent as rain sets in: level = 1 - wet * this. */
  cricketRain: 1.6,
  /** On country nights light rain plays the drizzle-and-crickets bed, peaking at this wetness. */
  drizzlePeak: 0.4,
  /** The rain bed through a roof or a car body. */
  rainIndoor: 0.35,
  /** Recorded moans: the share of the dead's voices that use a clip rather than the synth. */
  moanClips: 0.7,
  /** The family's scream at most this often. */
  screamGap: 4,
  /** The dread bed: base level by day and by night, and what is added indoors and when hurt. */
  dreadDay: 0.3,
  dreadNight: 0.6,
  dreadIndoor: 0.15,
  dreadHurt: 0.25,
  /** Health below which you count as hurt (matches the heartbeat). */
  hurtBelow: 36,
  /** On the title screen. */
  dreadTitle: 0.7,
  /** A distant car passes on average this often, outdoors and outside town. */
  drivebyEvery: 240,
  /** And not before this long into a session. */
  drivebyFirst: 75,
  /** The door creak at most this often. */
  doorGap: 5,
};

/**
 * The melee blow. Each weapon has an impact (one of its clips at random, so
 * repeated blows differ) with quieter layers under it: a wet flesh slap for
 * every tool, and a low thud for the heavy ones. Indexed like `kit` in src/main.js.
 */
export const BLOWS = {
  kit: [
    { name: 'Cricket bat', clips: ['deep1', 'deep2', 'deep3'], rate: 1.0, under: [['flesh', 0.5]] },
    { name: 'Crowbar', clips: ['punch'], rate: 1.1, under: [['flesh', 0.45]] },
    { name: 'Machete', clips: ['stab', 'slash'], rate: 1.0, under: [['flesh', 0.5]] },
    { name: 'Fire axe', clips: ['stab', 'slash'], rate: 0.85, under: [['thud', 0.6], ['flesh', 0.5]] },
    { name: 'Sledgehammer', clips: ['thud'], rate: 0.85, under: [['deep1', 0.7], ['flesh', 0.6]] },
  ],
  /** Random pitch spread either side, so repeated blows differ. */
  spread: 0.08,
  /** A kill that takes the head plays the gore clip, at most this often (s). */
  goreGap: 0.35,
  /** The body hits the ground this long after the killing blow (s). */
  fallDelay: 0.45,
  /** At most one body fall this often (s), so a double kill is not doubled. */
  fallGap: 0.3,
};

/**
 * Your footsteps (0.6.2). Each clip packs several single footfalls; one is
 * picked at random per step, never the same twice running. The dead's
 * shuffling stays synthesised so you can tell them from yourself.
 */
export const STEPS = {
  /** Ground (from surface() in src/main.js) to the walking clip, its rate and volume. */
  walk: {
    boards: { clip: 'stepwood', rate: 1.0, vol: 1 },
    tile: { clip: 'stephard', rate: 1.12, vol: 0.9 },
    road: { clip: 'stephard', rate: 0.95, vol: 1 },
    grass: { clip: 'stepsoft', rate: 1.0, vol: 0.85 },
    leaves: { clip: 'stepsoft', rate: 0.9, vol: 1 },
  },
  /** Running on hard ground uses the running clip; on soft ground the walking one (foot() already plays running steps louder). */
  run: { hard: ['road', 'tile', 'boards'], clip: 'steprun', rate: 1.0, vol: 1 },
  /** Random pitch either side per step. */
  spread: 0.05,
};

/**
 * Which recorded footfall to play.
 * @param {string} ground 'boards' | 'tile' | 'road' | 'grass' | 'leaves'
 * @param {boolean} running
 * @param {number} count footfalls in the clip
 * @param {number} last the footfall played last time (-1 for none)
 * @param {number} r a random number in [0, 1)
 * @param {typeof STEPS} [k]
 * @returns {{clip: string, slot: number, rate: number, vol: number}}
 */
export function stepPick(ground, running, count, last, r, k = STEPS) {
  const w = k.walk[ground] ?? k.walk.grass;
  const hard = running && k.run.hard.includes(ground);
  const clip = hard ? k.run.clip : w.clip;
  // Never repeat the last footfall: pick among the other count - 1.
  let slot;
  if (count < 2) slot = 0;
  else if (last < 0) slot = Math.floor(r * count);
  else {
    slot = Math.floor(r * (count - 1));
    if (slot >= last) slot += 1;
  }
  const rate = (hard ? k.run.rate : w.rate) * (1 - k.spread + 2 * k.spread * r);
  const vol = hard ? k.run.vol : w.vol;
  return { clip, slot, rate, vol };
}

/**
 * The clips for one melee blow.
 * @param {number} id weapon index (0-4)
 * @param {number} r a random number in [0, 1)
 * @param {typeof BLOWS} [k]
 * @returns {{clip: string, rate: number, under: [string, number][]}}
 */
export function blowClips(id, r, k = BLOWS) {
  const w = k.kit[id] ?? k.kit[0];
  const clip = w.clips[Math.min(w.clips.length - 1, Math.floor(r * w.clips.length))];
  return { clip, rate: w.rate * (1 - k.spread + 2 * k.spread * r), under: w.under };
}

/**
 * Target levels, 0 to 1, for the looping beds. The uneasy music bed is two
 * recordings: `horror` outdoors and `dread` indoors and on the title screen.
 * @param {object} s the scene
 * @param {boolean} s.night
 * @param {boolean} s.indoor inside a building or a car
 * @param {boolean} s.town inside Blackthorn
 * @param {number} s.wet rain, 0 to 1
 * @param {number[]} s.dead distances to the live dead
 * @param {number} s.fire effective distance to the nearest lit hearth (Infinity if none)
 * @param {boolean} [s.title] on the title screen
 * @param {number} [s.hp] player health
 * @param {typeof BEDS} [k] tuning
 * @returns {{horde: number, crickets: number, drizzle: number, rain: number, fire: number, dread: number, horror: number}}
 */
export function bedLevels(s, k = BEDS) {
  if (s.title) return { horde: 0, crickets: 0, drizzle: 0, rain: 0, fire: 0, dread: k.dreadTitle, horror: 0 };
  let crowd = 0;
  for (const d of s.dead) if (d < k.hordeReach) crowd += 1 / (1 + (d / k.hordeHalf) ** 2);
  const horde = Math.min(1, crowd / k.hordeFull) * (s.indoor ? k.hordeIndoor : 1);
  const country = s.night && !s.indoor && !s.town;
  const crickets = country ? Math.max(0, 1 - s.wet * k.cricketRain) : 0;
  // Drizzle rises with the first rain and gives way to the full rain bed.
  const drizzle = country ? Math.max(0, 1 - Math.abs(s.wet - k.drizzlePeak) / k.drizzlePeak) : 0;
  const heavy = country ? Math.max(0, (s.wet - k.drizzlePeak) / (1 - k.drizzlePeak)) : s.wet;
  const rain = Math.min(1, heavy) * (s.indoor ? k.rainIndoor : 1);
  const fire = s.fire < k.fireReach ? 1 / (1 + (s.fire / k.fireHalf) ** 2) : 0;
  const music = Math.min(
    1,
    (s.night ? k.dreadNight : k.dreadDay) + (s.indoor ? k.dreadIndoor : 0) + ((s.hp ?? 100) < k.hurtBelow ? k.dreadHurt : 0),
  );
  return { horde, crickets, drizzle, rain, fire, dread: s.indoor ? music : 0, horror: s.indoor ? 0 : music };
}
