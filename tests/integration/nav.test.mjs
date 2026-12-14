// The dead route round buildings: with the straight line blocked, most chasing
// bodies reach a stationary player within 45 s. Before the flow field (0.3.0)
// this was 30 of 60 at a fixed pace; with it, 57 of 60, the rest still en route.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { measureNav } from './nav.measure.mjs';

test('chasing dead find a way round obstacles', async () => {
  const r = await measureNav({ seed: 3, trials: 60, seconds: 45 });
  assert.equal(r.total, 60);
  assert.ok(r.reached >= 54, `only ${r.reached}/60 reached the player: ${JSON.stringify(r.stuck)}`);
});
