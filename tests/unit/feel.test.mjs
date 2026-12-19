import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FEEL, swayState, sway, bob } from '../../src/feel.js';

const settle = (s, seconds, weight = 0) => {
  for (let t = 0; t < seconds; t += 1 / 60) sway(s, 0, 0, 1 / 60, weight);
  return s;
};

test('turning right swings the weapon left, looking up swings it down', () => {
  const s = sway(swayState(), -0.1, 0, 1 / 60, 0);
  assert.ok(s.x < 0, 'trails left: ' + s.x);
  const u = sway(swayState(), 0, 0.1, 1 / 60, 0);
  assert.ok(u.y < 0, 'trails down: ' + u.y);
});

test('the weapon springs back to rest once you stop turning', () => {
  const s = sway(swayState(), 0.3, -0.2, 1 / 60, 0);
  settle(s, 2);
  assert.ok(Math.abs(s.x) < 1e-3 && Math.abs(s.y) < 1e-3, `rest at ${s.x}, ${s.y}`);
});

test('however fast you turn, the trail is bounded', () => {
  const s = swayState();
  for (let i = 0; i < 30; i++) sway(s, 2, 2, 1 / 60, 1);
  assert.ok(Math.abs(s.x) <= FEEL.maxLag + 0.02 && Math.abs(s.y) <= FEEL.maxLag + 0.02, `${s.x}, ${s.y}`);
});

test('a heavy tool trails further and comes back slower than a light one', () => {
  const light = sway(swayState(), -0.2, 0, 1 / 60, 0),
    heavy = sway(swayState(), -0.2, 0, 1 / 60, 1);
  assert.ok(Math.abs(heavy.x) > Math.abs(light.x));
  settle(light, 0.12, 0);
  settle(heavy, 0.12, 1);
  assert.ok(Math.abs(heavy.x) > Math.abs(light.x), 'heavy still further out after 0.12 s');
});

test('a long frame does not blow the spring up', () => {
  const s = sway(swayState(), 0.3, 0.3, 5, 1);
  assert.ok(Number.isFinite(s.x) && Math.abs(s.x) <= FEEL.maxLag);
});

test('standing still there is no step bob, only breathing; spent, the weapon droops', () => {
  const still = bob(1.3, false, false, 0, 100);
  assert.equal(still.x, 0);
  assert.equal(still.y, 0, 'breath is at zero at time 0');
  const spent = bob(0, false, false, 0, 0);
  assert.ok(spent.y <= -FEEL.droop + 1e-9, 'droops when out of stamina');
});

test('the bob dips as each foot lands and running bobs harder', () => {
  const landing = bob(Math.PI, true, false, 0, 100),
    between = bob(Math.PI * 1.5, true, false, 0, 100);
  assert.ok(landing.y < between.y, 'lowest on the footfall');
  const run = bob(Math.PI * 0.5, true, true, 0, 100),
    walk = bob(Math.PI * 0.5, true, false, 0, 100);
  assert.ok(Math.abs(run.x) > Math.abs(walk.x));
});
