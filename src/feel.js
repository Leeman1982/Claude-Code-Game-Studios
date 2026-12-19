// Weight in the hands (0.7): the held weapon trails behind your view when you
// turn and settles back on a spring, bobs in a figure-eight with your steps,
// and droops with heavier breathing as stamina runs out. Pure, so it runs under
// `node --test` (tests/unit/feel.test.mjs); src/main.js poses the model with it.

/** Tuning: offsets in metres (camera space) and radians, rates in 1/s. */
export const FEEL = {
  /** How far the weapon trails per radian of turn, and the most it trails. */
  lag: 0.09,
  maxLag: 0.06,
  /** The spring that pulls it back: stiffness and damping (critically damped near 2 * sqrt(stiffness)). */
  stiffness: 90,
  damping: 15,
  /** Heavier tools trail further and settle slower: scale per unit of weight. */
  weightLag: 0.6,
  weightSlow: 0.35,
  /** Walking bob: side-to-side once per two steps, dip once per step; running is bigger. */
  bobSide: 0.014,
  bobDip: 0.011,
  runBob: 1.5,
  /** Breathing: depth and rate at full stamina and when spent; droop when spent. */
  breath: [0.004, 0.014],
  breathRate: [2, 5.5],
  droop: 0.05,
};

/** A spring-damped offset in two axes. */
export function swayState() {
  return { x: 0, y: 0, vx: 0, vy: 0 };
}

/**
 * Advance the trailing offset one frame.
 * @param {{x: number, y: number, vx: number, vy: number}} s state, updated in place
 * @param {number} turn change in view heading this frame, radians (positive turns left)
 * @param {number} tilt change in view pitch this frame, radians (positive looks up)
 * @param {number} dt seconds
 * @param {number} weight 0 for the lightest tool, 1 for the heaviest
 * @param {typeof FEEL} [k]
 * @returns the same state
 */
export function sway(s, turn, tilt, dt, weight, k = FEEL) {
  if (dt <= 0) return s;
  const lag = k.lag * (1 + k.weightLag * weight),
    stiff = k.stiffness * (1 - k.weightSlow * weight);
  // The turn shoves the weapon the other way; the spring brings it back.
  s.x = clamp(s.x + turn * lag, -k.maxLag, k.maxLag);
  s.y = clamp(s.y - tilt * lag, -k.maxLag, k.maxLag);
  // Integrate in small steps so a long frame cannot make the spring explode.
  for (let left = Math.min(dt, 0.1); left > 1e-6; ) {
    const h = Math.min(left, 1 / 120);
    s.vx += (-stiff * s.x - k.damping * s.vx) * h;
    s.vy += (-stiff * s.y - k.damping * s.vy) * h;
    s.x += s.vx * h;
    s.y += s.vy * h;
    left -= h;
  }
  return s;
}

/**
 * The walking bob and breathing offset.
 * @param {number} step the stride phase (advances by pi per footfall)
 * @param {boolean} walking
 * @param {boolean} running
 * @param {number} time seconds, for breathing
 * @param {number} stamina 0 to 100
 * @param {typeof FEEL} [k]
 * @returns {{x: number, y: number}} metres, camera space
 */
export function bob(step, walking, running, time, stamina, k = FEEL) {
  const tired = 1 - clamp(stamina / 100, 0, 1),
    depth = k.breath[0] + (k.breath[1] - k.breath[0]) * tired,
    rate = k.breathRate[0] + (k.breathRate[1] - k.breathRate[0]) * tired,
    big = walking ? (running ? k.runBob : 1) : 0;
  return {
    x: big * k.bobSide * Math.sin(step),
    // Lowest as each foot lands (step = n * pi), highest between.
    y: -big * k.bobDip * Math.abs(Math.cos(step)) + depth * Math.sin(time * rate) - k.droop * tired * tired,
  };
}

function clamp(n, a, b) {
  return Math.min(b, Math.max(a, n));
}
