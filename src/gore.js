// Blood (0.7): sprays of small droplets thrown away from the blow, the spots
// they leave where they land, and pools that spread under the dead. Pure, so it
// runs under `node --test` (tests/unit/gore.test.mjs); drawing is in src/main.js.

/** Tuning, in metres, seconds and radians. */
export const GORE = {
  /** A blow that wounds. */
  wound: { drops: 34, speed: [1.2, 3.4], size: [0.006, 0.02], cone: 0.85, up: [0.5, 2.4], globs: 0 },
  /** A killing blow: more, faster, and a few heavier globs. */
  kill: { drops: 90, speed: [1.6, 5.0], size: [0.007, 0.03], cone: 1.05, up: [0.7, 3.2], globs: 6 },
  /** Globs are this size. */
  globSize: [0.03, 0.05],
  /** Height above the ground the spray leaves from (chest to neck). */
  height: [1.12, 1.55],
  gravity: 9.8,
  /** Air drag: the share of speed kept after one second. */
  drag: 0.55,
  /** The streak drawn behind a drop is the distance it travels in this long. */
  streak: 0.03,
  /** A drop that has not landed by now is dropped. */
  life: 2,
  /** A drop at least this big leaves a spot where it lands, this many times its size across. */
  spotMin: 0.016,
  spotScale: 7,
  /** A splatter spreads to full size in this long. */
  stainGrow: 0.35,
  /** The pool under a body spreads to full size over this long, to this size. */
  pool: { grow: 8, w: 1.2, d: 1.8 },
  /** At most this many drops in the air, and this many stains on the ground. */
  maxDrops: 420,
  maxStains: 220,
  /** Ground stains are tinted from fresh to dried over this long. */
  dry: { time: 90, fresh: 0x9c7c78, old: 0x5c4a44 },
  /** Blood colours, dark to bright. */
  colors: [0x5a0203, 0x6e0304, 0x830605, 0x9a0a07, 0x4a0102],
};

const span = ([a, b], r) => a + (b - a) * r;

/**
 * Throw a spray of drops away from a blow.
 * @param {() => number} rand random numbers in [0, 1)
 * @param {{x: number, y: number, z: number}} at the ground under the victim
 * @param {number} away heading the blow drives toward, radians (sin, cos convention)
 * @param {'wound' | 'kill'} kind
 * @param {typeof GORE} [k]
 * @returns {{x: number, y: number, z: number, vx: number, vy: number, vz: number, r: number, life: number, c: number}[]}
 */
export function spray(rand, at, away, kind, k = GORE) {
  const s = k[kind],
    out = [];
  for (let i = 0; i < s.drops + s.globs; i++) {
    const glob = i >= s.drops,
      // Most drops fly near the blow's line; a few go wide.
      a = away + (rand() - 0.5) * 2 * s.cone * (rand() < 0.8 ? 0.6 : 1),
      v = span(s.speed, rand()) * (glob ? 0.6 : 1);
    out.push({
      x: at.x,
      y: at.y + span(k.height, rand()),
      z: at.z,
      vx: Math.sin(a) * v,
      vy: span(s.up, rand()),
      vz: Math.cos(a) * v,
      // Many fine drops, few large: the cube keeps the size spread skewed small.
      r: glob ? span(k.globSize, rand()) : span(s.size, rand() ** 2),
      life: k.life,
      c: k.colors[i % k.colors.length],
    });
  }
  return out;
}

/**
 * Move drops one step. Drops that reach the ground are removed and, if big
 * enough, leave a spot.
 * @param {ReturnType<typeof spray>} drops updated in place
 * @param {number} dt seconds
 * @param {(x: number, z: number, drop: object) => number} ground height of the floor under a drop
 * @param {typeof GORE} [k]
 * @returns {{drops: ReturnType<typeof spray>, spots: [number, number, number, number][]}} spots are [x, z, diameter, floor height]
 */
export function fly(drops, dt, ground, k = GORE) {
  const keep = k.drag ** dt,
    spots = [],
    alive = [];
  for (const d of drops) {
    d.vx *= keep;
    d.vz *= keep;
    d.vy -= k.gravity * dt;
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    d.z += d.vz * dt;
    d.life -= dt;
    const floor = ground(d.x, d.z, d);
    if (d.y <= floor + 0.02) {
      if (d.r >= k.spotMin) spots.push([d.x, d.z, d.r * k.spotScale, floor]);
    } else if (d.life > 0) alive.push(d);
  }
  return { drops: alive.slice(-k.maxDrops), spots };
}

/** Eased growth from 0 to 1 over `time` seconds: fast at first, settling. */
export function spread(age, time) {
  const t = Math.min(1, Math.max(0, age / time));
  return 1 - (1 - t) * (1 - t);
}
