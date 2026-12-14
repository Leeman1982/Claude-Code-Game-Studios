// Smoke: the build loads, a new game starts, a minute of play runs without errors.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { launch, newGame, step } from './harness.mjs';

test('game boots, starts and simulates 60 s without page errors', async () => {
  const g = await launch({ seed: 7 });
  try {
    assert.equal(await g.ev('mode'), 'title');
    await newGame(g.ev);
    assert.equal(await g.ev('mode'), 'play');
    assert.equal(await g.ev('track'), -2, 'family story is tracked from the start');
    await g.ev('keys.KeyW = 1');
    await step(g.ev, 60);
    await g.ev('keys = {}');
    assert.ok((await g.ev('zombies.length')) > 0, 'the dead are populated');
    assert.deepEqual(g.errors, []);
  } finally {
    await g.close();
  }
});
