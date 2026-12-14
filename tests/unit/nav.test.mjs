// Unit tests for src/nav.js: the dead's flow-field pathing.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FlowField, staticGrid } from '../../src/nav.js';

/** A wall along x = 5 from z = -6 to z = 6 (cells 5, -6..6). */
const wallAt = (ix, iz) => ix === 5 && iz >= -6 && iz <= 6;

test('open ground: steer returns null so the body heads straight for the target', () => {
  const f = new FlowField({ blocked: () => false, radius: 20, cell: 1 });
  f.build(0.5, 0.5);
  assert.equal(f.steer(12.5, 7.5), null);
  assert.equal(f.distanceAt(0.5, 0.5), 0);
});

test('a wall between body and target: steer leads round the nearer end', () => {
  const f = new FlowField({ blocked: wallAt, radius: 20, cell: 1 });
  f.build(0.5, 2.5);
  const p = f.steer(10.5, 4.5);
  assert.ok(p, 'expects a waypoint');
  assert.ok(p.z > 4.5, 'heads toward the north end of the wall (z = 6), not the south');
  // The path must be longer than the straight line, but finite.
  const d = f.distanceAt(10.5, 4.5);
  assert.ok(Number.isFinite(d) && d > 10);
});

test('following steer points reaches the target', () => {
  const f = new FlowField({ blocked: wallAt, radius: 20, cell: 1 });
  f.build(0.5, 0.5);
  let x = 10.5,
    z = 0.5;
  for (let i = 0; i < 200; i++) {
    const p = f.steer(x, z) || { x: 0.5, z: 0.5 };
    const dx = p.x - x,
      dz = p.z - z,
      l = Math.hypot(dx, dz);
    if (l < 0.01) break;
    x += (dx / l) * Math.min(0.5, l);
    z += (dz / l) * Math.min(0.5, l);
    assert.ok(!wallAt(Math.floor(x), Math.floor(z)), 'never enters the wall at step ' + i);
    if (Math.hypot(x - 0.5, z - 0.5) < 0.6) return;
  }
  assert.fail('did not reach target, stopped at ' + x.toFixed(1) + ',' + z.toFixed(1));
});

test('diagonal steps do not cut a blocked corner', () => {
  // Two blocks touching at a corner leave no gap a body could pass.
  const corner = (ix, iz) => (ix === 1 && iz === 0) || (ix === 0 && iz === 1);
  const f = new FlowField({ blocked: corner, radius: 5, cell: 1 });
  f.build(0.5, 0.5);
  // (1,1) is diagonal to the target, but both orthogonal cells are walls: path goes round.
  assert.ok(f.distanceAt(1.5, 1.5) > Math.SQRT2 + 0.01);
});

test('enclosed cells are unreachable and steer returns null', () => {
  const box = (ix, iz) => Math.max(Math.abs(ix - 10), Math.abs(iz)) === 2;
  const f = new FlowField({ blocked: box, radius: 20, cell: 1 });
  f.build(0.5, 0.5);
  assert.equal(f.distanceAt(10.5, 0.5), Infinity);
  assert.equal(f.steer(10.5, 0.5), null);
});

test('dynamic blockers are honoured', () => {
  const f = new FlowField({ blocked: () => false, radius: 10, cell: 1 });
  f.build(0.5, 0.5, wallAt);
  assert.ok(f.steer(8.5, 0.5), 'wall supplied as extra blocker forces a detour');
});

test('staticGrid memoises per chunk and answers by cell', () => {
  let calls = 0;
  const g = staticGrid((x, z) => (calls++, x > 3 && x < 4), 1, 8);
  assert.equal(g(3, 0), true);
  assert.equal(g(2, 0), false);
  assert.equal(g(-1, -1), false);
  assert.equal(calls, 128, 'two chunks of 8 x 8 cells tested once each');
  g(3, 5);
  assert.equal(calls, 128);
});

test('rectGrid matches a per-cell rectangle test exactly', async () => {
  const { rectGrid } = await import('../../src/nav.js');
  let seed = 9;
  const r = () => ((seed = (seed * 1664525 + 1013904223) >>> 0), seed / 4294967296);
  const rects = Array.from({ length: 60 }, () => ({ x: r() * 60 - 30, z: r() * 60 - 30, w: 0.1 + r() * 3, d: 0.1 + r() * 3 }));
  const c = 0.25;
  const slow = staticGrid((x, z) => rects.some((b) => Math.abs(x - b.x) < b.w + c && Math.abs(z - b.z) < b.d + c), 0.5, 16);
  const fast = rectGrid(() => rects, () => false, c, 0.5, 16);
  for (let iz = -70; iz < 70; iz++)
    for (let ix = -70; ix < 70; ix++) assert.equal(fast(ix, iz), slow(ix, iz), `cell ${ix},${iz}`);
});

test('a 0.31 m wall between cell centres is still seen at clearance = half a cell', async () => {
  const { rectGrid } = await import('../../src/nav.js');
  // Wall centred exactly on a cell boundary (x = 2.0) with half-width 0.155.
  const g = rectGrid(() => [{ x: 2, z: 0, w: 0.155, d: 5 }], () => false, 0.25, 0.5, 16);
  const blockedRow = [3, 4].filter((ix) => g(ix, 0)); // cell centres 1.75 and 2.25
  assert.ok(blockedRow.length > 0);
});
