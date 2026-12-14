// One local save slot: position, stock, car and story survive a page reload.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { launch, newGame, step } from './harness.mjs';

test('save, reload the page and resume', async () => {
  const g = await launch({ seed: 21 });
  try {
    await newGame(g.ev);
    await g.ev('keys.KeyW = 1; 0');
    await step(g.ev, 8);
    await g.ev('keys = {}; P.timber = 7; P.food = 4; P.done = [3]; save(); 0');
    const before = await g.ev('({ x: P.x, z: P.z, timber: P.timber, food: P.food, done: P.done, track })');
    await g.page.reload();
    await g.page.waitForFunction(() => globalThis.__DS);
    await g.page.evaluate(() => (window.requestAnimationFrame = () => 0));
    assert.ok(await g.ev('!!resumeData'), 'save slot found after reload');
    await g.ev("begin(true); mode = 'play'; 0");
    const after = await g.ev('({ x: P.x, z: P.z, timber: P.timber, food: P.food, done: P.done, track })');
    assert.deepEqual(after, before);
    assert.deepEqual(g.errors, []);
  } finally {
    await g.close();
  }
});
