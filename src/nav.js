// Grid pathfinding for the dead: a flow field toward the player, rebuilt a few
// times a second over a square window. Pure logic, no DOM or Three.js, so it
// runs under `node --test` (tests/unit/nav.test.mjs).

/** Tuning for the dead's pathing. Values are metres and seconds. */
export const NAV = {
  /** Size of one grid cell. Walls are 0.31 m thick, so cells must be small enough to see them. */
  cell: 0.5,
  /** Half-width of the field window, in cells. 80 x 0.5 m → an 80 x 80 m window. */
  radius: 80,
  /**
   * Clearance kept from walls when a cell centre is tested. At least half a
   * cell, or a thin wall can fall between two cell centres and vanish; 0.25 is
   * also about one body radius (0.245).
   */
  clearance: 0.25,
  /** Rebuild no more often than this. */
  minInterval: 0.25,
  /** Rebuild at least this often, even if the player stands still (cars move). */
  maxInterval: 1.2,
  /** Rebuild early once the player has moved this far from the last target. */
  moveThreshold: 0.9,
  /** Cells followed down the field to pick a steering point (smooths 8-way steps). */
  lookahead: 8,
  /** Seconds a guided body sidesteps after bumping into something the grid missed. */
  guidedDetour: 0.45,
};

/**
 * Memoises a static blocked test on whole cells, one chunk at a time.
 * @param {(x: number, z: number) => boolean} test world-space blocked test at a cell centre
 * @param {number} cell cell size in metres
 * @param {number} chunk cells per chunk side
 * @returns {(ix: number, iz: number) => boolean} blocked test on integer cell coordinates
 */
export function staticGrid(test, cell = NAV.cell, chunk = 32) {
  return chunked((cx, cz, c) => {
    for (let v = 0; v < chunk; v++)
      for (let u = 0; u < chunk; u++)
        c[u + v * chunk] = test((cx * chunk + u + 0.5) * cell, (cz * chunk + v + 0.5) * cell) ? 1 : 0;
  }, chunk);
}

/**
 * Same result as staticGrid with a rectangle test, but rasterises the
 * rectangles into each chunk instead of testing every cell against them.
 * A cell is blocked when its centre lies within `clearance` of a rectangle.
 * @param {(x0: number, z0: number, x1: number, z1: number) => Iterable<{x: number, z: number, w: number, d: number}>} rects
 *   axis-aligned rectangles (centre, half-width, half-depth) that may touch the given world box
 * @param {(x: number, z: number) => boolean} [outside] extra test for whole-cell bounds, such as the map edge
 */
export function rectGrid(rects, outside = () => false, clearance = NAV.clearance, cell = NAV.cell, chunk = 32) {
  return chunked((cx, cz, c) => {
    const x0 = cx * chunk * cell,
      z0 = cz * chunk * cell,
      x1 = x0 + chunk * cell,
      z1 = z0 + chunk * cell;
    for (const r of rects(x0, z0, x1, z1)) {
      // Cells whose centre (x0 + (u + 0.5) * cell) is strictly within w + clearance of r.x.
      const w = r.w + clearance,
        d = r.d + clearance,
        u0 = Math.max(0, Math.floor((r.x - w - x0) / cell - 0.5) + 1),
        u1 = Math.min(chunk - 1, Math.ceil((r.x + w - x0) / cell - 0.5) - 1),
        v0 = Math.max(0, Math.floor((r.z - d - z0) / cell - 0.5) + 1),
        v1 = Math.min(chunk - 1, Math.ceil((r.z + d - z0) / cell - 0.5) - 1);
      if (u0 > u1) continue; // also keeps fill() from reading a negative end as from-the-end
      for (let v = v0; v <= v1; v++) c.fill(1, u0 + v * chunk, u1 + v * chunk + 1);
    }
    for (let v = 0; v < chunk; v++)
      for (let u = 0; u < chunk; u++)
        if (outside((cx * chunk + u + 0.5) * cell, (cz * chunk + v + 0.5) * cell)) c[u + v * chunk] = 1;
  }, chunk);
}

/** Lazily filled chunk cache with a one-entry fast path for runs of nearby cells. */
function chunked(fill, chunk) {
  const chunks = new Map();
  let lastKey = NaN,
    last = null;
  return (ix, iz) => {
    const cx = Math.floor(ix / chunk),
      cz = Math.floor(iz / chunk),
      key = cx * 65536 + cz;
    if (key !== lastKey) {
      last = chunks.get(key);
      if (!last) {
        last = new Uint8Array(chunk * chunk);
        fill(cx, cz, last);
        chunks.set(key, last);
      }
      lastKey = key;
    }
    return last[ix - cx * chunk + (iz - cz * chunk) * chunk] === 1;
  };
}

// Step costs in fifths of a cell: 5 straight, 7 diagonal (7/5 = 1.4 ≈ √2).
// Integer costs let build() use a bucket queue instead of a heap.
const STRAIGHT = 5,
  DIAGONAL = 7,
  RING = 8,
  INF = 0x3fffffff;

/**
 * Distance field over a (2r+1)² window centred on a target, on an 8-connected
 * grid (Dijkstra with a bucket queue). Diagonal steps may not cut a blocked
 * corner. The window carries a one-cell wall border, so the inner loops need
 * no bounds checks.
 */
export class FlowField {
  /**
   * @param {object} o
   * @param {(ix: number, iz: number) => boolean} o.blocked static blocked test on cell coords
   * @param {number} [o.radius] half-width in cells
   * @param {number} [o.cell] cell size in metres
   */
  constructor({ blocked, radius = NAV.radius, cell = NAV.cell }) {
    this.blocked = blocked;
    this.r = radius;
    this.cell = cell;
    // m = padded side; window cell (u, v) lives at (u + 1) + (v + 1) * m.
    const m = (this.m = 2 * radius + 3);
    const size = m * m;
    this.dist = new Int32Array(size).fill(INF);
    this.wall = new Uint8Array(size);
    this.ring = Array.from({ length: RING }, () => new Int32Array(size));
    this.count = new Int32Array(RING);
    // Neighbour offsets, then the two orthogonal cells a diagonal must not cut.
    this.off = new Int32Array([1, -1, m, -m, 1 + m, 1 - m, -1 + m, -1 - m]);
    this.cost = new Int32Array([STRAIGHT, STRAIGHT, STRAIGHT, STRAIGHT, DIAGONAL, DIAGONAL, DIAGONAL, DIAGONAL]);
    this.sideA = new Int32Array([0, 0, 0, 0, 1, 1, -1, -1]);
    this.sideB = new Int32Array([0, 0, 0, 0, m, -m, m, -m]);
    this.ox = 0;
    this.oz = 0;
    this.tx = NaN;
    this.tz = NaN;
    this.start = 0;
    this.ready = false;
  }

  /**
   * Rebuild toward a world-space target.
   * @param {number} tx target x
   * @param {number} tz target z
   * @param {(ix: number, iz: number) => boolean} [extra] dynamic blockers, such as parked cars
   */
  build(tx, tz, extra = null) {
    const { m, r, cell, dist, wall, ring, count, off, cost, sideA, sideB } = this;
    const cx = Math.floor(tx / cell),
      cz = Math.floor(tz / cell);
    // World cell of padded index 0.
    this.ox = cx - r - 1;
    this.oz = cz - r - 1;
    this.tx = tx;
    this.tz = tz;
    for (let v = 0; v < m; v++)
      for (let u = 0; u < m; u++) {
        const edge = u === 0 || v === 0 || u === m - 1 || v === m - 1;
        const ix = this.ox + u,
          iz = this.oz + v;
        wall[u + v * m] = edge || this.blocked(ix, iz) || (extra !== null && extra(ix, iz)) ? 1 : 0;
      }
    dist.fill(INF);
    count.fill(0);
    const start = (this.start = r + 1 + (r + 1) * m);
    // The player may stand inside a cell's clearance margin: seed it anyway.
    wall[start] = 0;
    dist[start] = 0;
    ring[0][count[0]++] = start;
    let pending = 1;
    for (let d = 0; pending > 0; d++) {
      const b = d % RING,
        q = ring[b];
      while (count[b] > 0) {
        const i = q[--count[b]];
        pending--;
        if (dist[i] !== d) continue;
        for (let k = 0; k < 8; k++) {
          const j = i + off[k];
          if (wall[j]) continue;
          if (k > 3 && (wall[i + sideA[k]] || wall[i + sideB[k]])) continue;
          const nd = d + cost[k];
          if (nd < dist[j]) {
            dist[j] = nd;
            const nb = nd % RING;
            ring[nb][count[nb]++] = j;
            pending++;
          }
        }
      }
    }
    this.ready = true;
  }

  /** Padded index of a world point, or -1 outside the window. */
  index(x, z) {
    const u = Math.floor(x / this.cell) - this.ox,
      v = Math.floor(z / this.cell) - this.oz;
    if (u < 1 || v < 1 || u >= this.m - 1 || v >= this.m - 1) return -1;
    return u + v * this.m;
  }

  /** Path length in metres from a world point to the target, Infinity if unreachable. */
  distanceAt(x, z) {
    const i = this.index(x, z);
    if (i < 0 || this.dist[i] === INF) return Infinity;
    return (this.dist[i] * this.cell) / STRAIGHT;
  }

  /** World-space centre of a padded index. */
  centre(i) {
    const u = i % this.m,
      v = (i - u) / this.m;
    return { x: (this.ox + u + 0.5) * this.cell, z: (this.oz + v + 0.5) * this.cell };
  }

  /** Neighbour of i with the lowest distance below `than`, or -1. Respects corners. */
  downhill(i, than) {
    const { dist, wall, off, sideA, sideB } = this;
    let best = -1,
      low = than;
    for (let k = 0; k < 8; k++) {
      const j = i + off[k];
      if (wall[j] || dist[j] >= low) continue;
      if (k > 3 && (wall[i + sideA[k]] || wall[i + sideB[k]])) continue;
      best = j;
      low = dist[j];
    }
    return best;
  }

  /**
   * Where a body at (x, z) should head next. Returns null when the straight
   * line to the target crosses no wall (head for the player directly), or when the
   * point is outside the field or cut off from the target.
   * @returns {{x: number, z: number} | null}
   */
  steer(x, z, look = NAV.lookahead) {
    if (!this.ready) return null;
    let i = this.index(x, z);
    if (i < 0) return null;
    if (this.dist[i] === INF) {
      // Standing in a wall margin: step to the best open neighbour.
      let best = -1;
      for (let k = 0; k < 8; k++) {
        const j = i + this.off[k];
        if (this.dist[j] < INF && (best < 0 || this.dist[j] < this.dist[best])) best = j;
      }
      if (best < 0) return null;
      i = best;
    }
    // A clear straight line to the target beats any grid path.
    if (this.clear(x, z, this.start)) return null;
    let cur = i,
      aim = -1;
    for (let s = 0; s < look; s++) {
      const next = this.downhill(cur, this.dist[cur]);
      if (next < 0) break;
      cur = next;
      // Advance the steering point only while the straight line to it is open.
      if (aim < 0 || this.clear(x, z, cur)) aim = cur;
      else break;
    }
    return aim < 0 ? null : this.centre(aim);
  }

  /**
   * True when a body-wide corridor from a world point to a cell centre crosses
   * no wall cell. Three parallel lines, so a path cannot graze a wall corner.
   */
  clear(x, z, j) {
    const { cell, wall } = this;
    const e = this.centre(j),
      len = Math.hypot(e.x - x, e.z - z),
      steps = Math.ceil((len / cell) * 4);
    if (len < 1e-6) return true;
    const px = (-(e.z - z) / len) * 0.35 * cell,
      pz = ((e.x - x) / len) * 0.35 * cell;
    for (let k = 1; k < steps; k++) {
      const t = k / steps,
        sx = x + (e.x - x) * t,
        sz = z + (e.z - z) * t;
      for (let o = -1; o <= 1; o++) {
        const i = this.index(sx + px * o, sz + pz * o);
        if (i < 0 || wall[i]) return false;
      }
    }
    return true;
  }
}
