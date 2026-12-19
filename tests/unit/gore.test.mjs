import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GORE, spray, fly, spread } from '../../src/gore.js';

// A repeatable random source: a fixed linear congruential sequence.
const seq = (seed = 1) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const flatGround = () => 0;
const at = { x: 0, y: 0, z: 0 };

test('a killing blow throws more blood than a wound, and globs only on a kill', () => {
  const kill = spray(seq(), at, 0, 'kill'),
    wound = spray(seq(), at, 0, 'wound');
  assert.equal(kill.length, GORE.kill.drops + GORE.kill.globs);
  assert.equal(wound.length, GORE.wound.drops);
  assert.ok(Math.max(...kill.map((d) => d.r)) >= GORE.globSize[0]);
  assert.ok(Math.max(...wound.map((d) => d.r)) <= GORE.wound.size[1]);
});

test('the spray goes the way the blow drove, not back at the attacker', () => {
  for (const away of [0, Math.PI / 2, Math.PI, -2]) {
    const drops = spray(seq(7), at, away, 'kill'),
      along = drops.filter((d) => d.vx * Math.sin(away) + d.vz * Math.cos(away) > 0).length;
    assert.ok(along / drops.length > 0.9, `heading ${away}: ${along}/${drops.length} forward`);
  }
});

test('drops leave from chest height and are mostly fine', () => {
  const drops = spray(seq(3), { x: 2, y: 5, z: -1 }, 0, 'kill');
  for (const d of drops) assert.ok(d.y >= 5 + GORE.height[0] && d.y <= 5 + GORE.height[1]);
  const fine = drops.filter((d) => d.r < (GORE.kill.size[0] + GORE.kill.size[1]) / 2).length;
  assert.ok(fine > drops.length / 2, `${fine} of ${drops.length} below the middle size`);
});

test('every drop comes down within its life, and only big drops leave spots on the floor they hit', () => {
  let drops = spray(seq(5), at, 0, 'kill'),
    spots = [];
  for (let i = 0; i < 200 && drops.length; i++) {
    const r = fly(drops, 0.02, flatGround);
    drops = r.drops;
    spots.push(...r.spots);
  }
  assert.equal(drops.length, 0, 'all landed');
  const big = spray(seq(5), at, 0, 'kill').filter((d) => d.r >= GORE.spotMin).length;
  assert.equal(spots.length, big);
  for (const [, , dia, floor] of spots) {
    assert.ok(dia >= GORE.spotMin * GORE.spotScale - 1e-9);
    assert.equal(floor, 0);
  }
});

test('drops land on the floor of the drop, so blood spilt upstairs stays upstairs', () => {
  let drops = spray(seq(9), { x: 0, y: 3.16, z: 0 }, 0, 'wound').map((d) => ({ ...d, lvl: 1 })),
    floors = [];
  const upstairs = (x, z, d) => (d.lvl ? 3.16 : 0);
  for (let i = 0; i < 200 && drops.length; i++) {
    const r = fly(drops, 0.02, upstairs);
    drops = r.drops;
    floors.push(...r.spots.map((s) => s[3]));
  }
  assert.ok(floors.length > 0);
  for (const f of floors) assert.equal(f, 3.16);
});

test('the air caps the number of drops in flight', () => {
  const many = Array.from({ length: GORE.maxDrops + 50 }, () => ({ x: 0, y: 10, z: 0, vx: 0, vy: 0, vz: 0, r: 0.01, life: 9 }));
  assert.equal(fly(many, 0.01, flatGround).drops.length, GORE.maxDrops);
});

test('pools and splatters spread fast at first and stop at full size', () => {
  assert.equal(spread(-1, 8), 0);
  assert.equal(spread(0, 8), 0);
  assert.ok(spread(2, 8) > 2 / 8, 'faster than linear early on');
  assert.equal(spread(8, 8), 1);
  assert.equal(spread(100, 8), 1);
});
