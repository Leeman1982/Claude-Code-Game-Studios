// Unit tests for src/floors.js: stairs and the upper floor.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FLOORS, stairOf, toLocal, toWorld, stairT, elevation, stairBlocked, settleLevel } from '../../src/floors.js';

const house = { x: 100, z: 50, s: -1, w: 10, d: 10, h: 6, id: 7 };

/** Walk a body in small steps through stairBlocked and settleLevel, like the game does. */
function walk(st, b, start, path, r = 0.29) {
  let { x, z, lvl } = start;
  for (const [tx, tz] of path)
    for (let k = 0; k < 400; k++) {
      const dx = tx - x,
        dz = tz - z,
        l = Math.hypot(dx, dz);
      if (l < 0.01) break;
      const nx = x + (dx / l) * Math.min(0.05, l),
        nz = z + (dz / l) * Math.min(0.05, l);
      if (stairBlocked(st, b, lvl, x, z, nx, nz, r)) return { x, z, lvl, blocked: true };
      x = nx;
      z = nz;
      lvl = settleLevel(st, lvl, x, z);
    }
  return { x, z, lvl, blocked: false };
}

test('which buildings get stairs', () => {
  assert.ok(stairOf(house));
  assert.equal(stairOf({ ...house, home: true }), null, 'Woodbine stays one floor for the siege');
  assert.equal(stairOf({ ...house, h: 5 }), null, 'too low');
  assert.equal(stairOf({ ...house, site: { kind: 'mill' } }), null);
  assert.equal(stairOf({ ...house, site: { kind: 'pub' } }).side, -1, 'named sites keep their kit on the right');
  assert.equal(stairOf({ ...house, id: 8 }).side, 1, 'houses use the wall opposite the sofa');
});

test('local and world coordinates round-trip for both facings', () => {
  for (const s of [1, -1]) {
    const b = { ...house, s };
    const w = toWorld(b, 3.2, -1.5);
    const [lx, lz] = toLocal(b, w.x, w.z);
    assert.ok(Math.abs(lx - 3.2) < 1e-9 && Math.abs(lz + 1.5) < 1e-9, [lx, lz].join());
  }
});

test('elevation follows the steps and the floors', () => {
  const st = stairOf(house);
  assert.equal(elevation(st, 0, st.cx, st.zb), 0);
  assert.equal(elevation(st, 1, st.cx, st.zt), FLOORS.rise);
  assert.ok(Math.abs(elevation(st, 0, st.cx, (st.zb + st.zt) / 2) - FLOORS.rise / 2) < 1e-9);
  assert.equal(elevation(st, 1, 0, -3), FLOORS.rise, 'upper floor away from the stairs');
  assert.equal(stairT(st, 0, 0), -1);
});

test('climb from the ground floor to the upper floor and back down', () => {
  const st = stairOf(house);
  const up = walk(st, house, { x: 0, z: 3.8, lvl: 0 }, [
    [st.cx, st.zb - 0.1],
    [st.cx, st.zt - 0.6],
    [0, -3],
  ]);
  assert.deepEqual([up.blocked, up.lvl], [false, 1]);
  const down = walk(st, house, up, [
    [st.cx, st.zt - 0.3],
    [st.cx, st.zb - 0.1],
    [0, 3.8],
  ]);
  assert.deepEqual([down.blocked, down.lvl], [false, 0]);
});

test('no climbing in from the side of the stairs, or falling down the stairwell', () => {
  const st = stairOf(house);
  // Ground floor, beside the high end of the stairs: walking into it is a wall.
  const side = walk(st, house, { x: 0, z: 1.4, lvl: 0 }, [[st.cx, 1.4]]);
  assert.equal(side.blocked, true);
  assert.equal(side.lvl, 0);
  // Upper floor, beside the low end of the stairwell: the hole is a wall.
  const hole = walk(st, house, { x: 0, z: 3.5, lvl: 1 }, [[st.cx, 3.5]]);
  assert.equal(hole.blocked, true);
  assert.equal(hole.lvl, 1);
});

test('the upper floor has walls where the ground floor has a door', () => {
  const st = stairOf(house);
  const out = walk(st, house, { x: 0, z: 0, lvl: 1 }, [[0, 7]]);
  assert.equal(out.blocked, true);
  assert.ok(out.z <= house.d / 2 - FLOORS.wallGap - 0.29 + 1e-6);
});

test('each building keeps one first-floor layout, and every layout is used on both stair sides', async () => {
  const { upperRoom, UPPER_ROOMS } = await import('../../src/floors.js');
  const seen = new Map();
  for (let id = 0; id < 500; id++) {
    const room = upperRoom({ id });
    assert.equal(upperRoom({ id }), room, 'stable for id ' + id);
    assert.ok(UPPER_ROOMS.includes(room));
    const sides = seen.get(room) || new Set();
    sides.add(id % 2);
    seen.set(room, sides);
  }
  for (const room of new Set(UPPER_ROOMS)) assert.deepEqual([...(seen.get(room) || [])].sort(), [0, 1], room + ' on both sides');
});

test('layout shares follow the list: a name listed twice comes up about twice as often', async () => {
  const { upperRoom, UPPER_ROOMS } = await import('../../src/floors.js');
  const count = {};
  for (let id = 0; id < 600; id++) count[upperRoom({ id })] = (count[upperRoom({ id })] || 0) + 1;
  for (const room of new Set(UPPER_ROOMS)) {
    const expect = (600 * UPPER_ROOMS.filter((r) => r === room).length) / UPPER_ROOMS.length;
    assert.ok(Math.abs(count[room] - expect) < expect * 0.35, `${room}: ${count[room]} against ~${expect}`);
  }
});
