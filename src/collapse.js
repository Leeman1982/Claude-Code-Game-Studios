// How the dead fall (0.7). A killed body does not tip over stiff: the knees
// give, the body sags, then it topples the way the blow drove it, lands, and
// settles with a small bounce. Pure, so it runs under `node --test`
// (tests/unit/collapse.test.mjs); src/main.js feeds the result into the figure.

/** Timing in seconds, distances in metres, angles in radians. */
export const COLLAPSE = {
  /** The knees give for this long before the body starts to topple. */
  buckle: 0.3,
  /** How far the hips sink as the knees give, and how much of that remains once down. */
  sink: 0.34,
  sinkRest: 0.12,
  /** The body hits the ground this long after the killing blow. */
  land: 0.86,
  /** It rebounds this far and is still by this time. */
  bounce: 0.09,
  rest: 1.15,
  /** Lying flat, as an angle from upright. */
  flat: Math.PI / 2,
  /** A body turns up to this far about its spine on the way down. */
  twist: 0.45,
};

/**
 * The pose of a falling body `t` seconds after the killing blow.
 * @param {number} t seconds since death (0 or more)
 * @param {typeof COLLAPSE} [k]
 * @returns {{tip: number, sink: number, limp: number}} tip: angle from upright;
 *   sink: how far the hips have dropped; limp: 0 to 1, how slack the limbs are
 */
export function collapse(t, k = COLLAPSE) {
  t = Math.max(0, t);
  const limp = Math.min(1, t / k.buckle);
  // Hips: sink fast as the knees go, ease back to a slight bend while toppling.
  let sink;
  if (t < k.buckle) sink = k.sink * Math.sin(((t / k.buckle) * Math.PI) / 2);
  else {
    const u = Math.min(1, (t - k.buckle) / (k.land - k.buckle));
    sink = k.sink + (k.sinkRest - k.sink) * u * u;
  }
  // Topple: starts slowly and accelerates, as under gravity.
  let tip;
  if (t < k.buckle * 0.6) tip = 0;
  else if (t < k.land) {
    const u = (t - k.buckle * 0.6) / (k.land - k.buckle * 0.6);
    tip = k.flat * u * u;
  } else if (t < k.rest) {
    const u = (t - k.land) / (k.rest - k.land);
    tip = k.flat - k.bounce * Math.sin(u * Math.PI) * (1 - u);
  } else tip = k.flat;
  return { tip, sink, limp };
}

/**
 * Which way a body falls: +1 backward (the blow came from in front, the usual
 * case), -1 forward (struck from behind).
 * @param {number} facing the body's heading, radians
 * @param {number} away heading from the attacker through the body, radians
 */
export function fallSide(facing, away) {
  return Math.cos(away - facing) > 0 ? -1 : 1;
}
