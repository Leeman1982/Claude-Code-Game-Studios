// Upstairs: one straight staircase per building, up the inside of a side wall
// from the front of the room toward the back. Pure logic on plain building
// objects ({ x, z, s, w, d, h, id, home, site }), so it runs under `node --test`
// (tests/unit/floors.test.mjs).
//
// Coordinates: "local" is the building's own frame, as dressRoom draws it.
// x across the front, z from the back wall (-d/2) to the front wall (+d/2).
// world = building + s * local, for both axes.

/** Staircase and upper-floor tuning, in metres. */
export const FLOORS = {
  /** Height of the upper floor above the ground floor. */
  rise: 3.16,
  /** Half the width of the staircase. */
  halfWidth: 0.47,
  /** Distance from the outer side wall to the centre line of the staircase. */
  inset: 0.72,
  /** Local z of the top step, measured from the room centre (back is negative). */
  topZ: 0.9,
  /** Gap between the bottom step and the front wall. */
  frontGap: 0.45,
  /** From the ground floor you may step onto the stairs only below this fraction of the climb. */
  enterBelow: 0.35,
  /** From the upper floor you may step onto, or off, the stairs only above this fraction. */
  exitAbove: 0.88,
  /** Upper walls: how far inside the outer wall line a body's centre must stay. */
  wallGap: 0.15,
  /** Buildings lower than this have no usable upper floor. */
  minHeight: 5.5,
};

/**
 * The staircase of a building, or null if it has no usable upper floor:
 * Woodbine Cottage (the siege is balanced for one floor), mills and churches
 * (open roofs) and anything too low.
 * @returns {{side: number, cx: number, x0: number, x1: number, zb: number, zt: number} | null}
 */
export function stairOf(b) {
  if (b.home || b.h < FLOORS.minHeight) return null;
  const kind = b.site && b.site.kind;
  if (kind === 'mill' || kind === 'church') return null;
  // Houses keep their sofa on side (id % 2 ? 1 : -1): the stairs take the other
  // wall. Named sites keep their kit on the right, so their stairs go left.
  const side = b.site ? -1 : b.id % 2 ? -1 : 1;
  const cx = side * (b.w / 2 - FLOORS.inset);
  return {
    side,
    cx,
    x0: cx - FLOORS.halfWidth,
    x1: cx + FLOORS.halfWidth,
    zb: b.d / 2 - FLOORS.frontGap,
    zt: FLOORS.topZ,
  };
}

/** World → local coordinates for building b. */
export function toLocal(b, x, z) {
  return [b.s * (x - b.x), b.s * (z - b.z)];
}

/** Local → world coordinates for building b. */
export function toWorld(b, lx, lz) {
  return { x: b.x + b.s * lx, z: b.z + b.s * lz };
}

/** Progress up the staircase (0 bottom, 1 top) from local z alone, clamped. */
export function runT(st, lz) {
  return Math.min(1, Math.max(0, (st.zb - lz) / (st.zb - st.zt)));
}

/** Progress up the staircase at a local point, or -1 off the staircase. */
export function stairT(st, lx, lz) {
  if (lx < st.x0 || lx > st.x1 || lz < st.zt || lz > st.zb) return -1;
  return runT(st, lz);
}

/**
 * Height above the ground floor of a body at local (lx, lz) on level lvl.
 * On the staircase it follows the steps; elsewhere it is the floor of its level.
 */
export function elevation(st, lvl, lx, lz) {
  const t = st ? stairT(st, lx, lz) : -1;
  if (t >= 0) return t * FLOORS.rise;
  return lvl ? FLOORS.rise : 0;
}

/**
 * Whether a move from local (ax, az) to local (bx, bz) is blocked by the
 * staircase or the upper floor. The ground floor's own walls and furniture are
 * not checked here: the caller tests those for level 0.
 * @param {object} st the building's staircase
 * @param {{w: number, d: number}} b the building (for upper wall bounds)
 * @param {number} lvl the mover's level: 0 ground, 1 upper
 * @param {number} r the mover's radius
 * @returns {boolean} true if blocked
 */
export function stairBlocked(st, b, lvl, ax, az, bx, bz, r) {
  const from = stairT(st, ax, az),
    to = stairT(st, bx, bz);
  if (lvl === 0) {
    // Step on only near the bottom; step off only near the bottom.
    if (to >= 0 && from < 0) return to > FLOORS.enterBelow;
    if (from >= 0 && to < 0) return runT(st, bz) > FLOORS.enterBelow;
    return false;
  }
  // Upper floor: the outer walls, then the stairwell.
  const ex = b.w / 2 - FLOORS.wallGap - r,
    ez = b.d / 2 - FLOORS.wallGap - r;
  if (to < 0 && (Math.abs(bx) > ex || Math.abs(bz) > ez)) return true;
  if (to >= 0 && from < 0) return to < FLOORS.exitAbove;
  if (from >= 0 && to < 0) return runT(st, bz) < FLOORS.exitAbove || Math.abs(bx) > ex || Math.abs(bz) > ez;
  return false;
}

/**
 * Level after standing at local (lx, lz): on the staircase it is decided by
 * which half of the climb you are on; off it, the level does not change.
 */
export function settleLevel(st, lvl, lx, lz) {
  const t = st ? stairT(st, lx, lz) : -1;
  if (t < 0) return lvl;
  return t >= 0.5 ? 1 : 0;
}

/**
 * First-floor layouts. Each building draws one by id, so the same house always
 * has the same room; a name listed twice is twice as likely.
 */
export const UPPER_ROOMS = ['bedroom', 'bedroom', 'nursery', 'bathroom', 'boxroom', 'study'];

/**
 * The layout of a building's first floor. A hash of the id, not its parity,
 * because the stair side already follows the id's parity.
 * @param {{id: number}} b building
 * @param {string[]} rooms the layouts to draw from
 * @returns {string}
 */
export function upperRoom(b, rooms = UPPER_ROOMS) {
  return rooms[(Math.imul(b.id + 1, 2654435761) >>> 16) % rooms.length];
}
