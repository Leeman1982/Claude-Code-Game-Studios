// The Woodbine siege: the dead reach the boarded openings and pound them, and
// clearing each wave carries the night through to the morning (chapter 3).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { launch, newGame } from './harness.mjs';

/** Board the cottage fully, start the siege and return the page handle. */
async function siegeReady(seed) {
  const g = await launch({ seed });
  await newGame(g.ev);
  await g.ev(`(() => {
    P.x = home.x; P.z = home.z; P.chapter = 1;
    for (const j of [-1, 0, 1]) P.planks[plankKey(home, j)] = 3;
    startSiege(); mode = 'play';
    P.hp = 1e9; harm = () => {};
    return 1; })()`);
  return g;
}

test('siege dead reach the openings and break boards', async () => {
  const g = await siegeReady(11);
  try {
    const r = await g.ev(`(() => {
      for (let t = 0; t < 90; t += 0.02) {
        if (mode !== 'play') mode = 'play';
        update(0.02);
        let boards = [-1, 0, 1].reduce((n, j) => n + strength(home, j), 0);
        if (boards < 9) return { firstDamage: t, wave: assault.wave };
      }
      return { firstDamage: null, siegeDead: zombies.filter((q) => q.siege).map((q) => [q.x, q.z]) };
    })()`);
    assert.ok(r.firstDamage !== null, 'no board damaged in 90 s: ' + JSON.stringify(r));
    assert.ok(r.firstDamage < 45, 'first board damage took ' + r.firstDamage + ' s');
    assert.deepEqual(g.errors, []);
  } finally {
    await g.close();
  }
});

test('clearing every wave ends the night', async () => {
  const g = await siegeReady(12);
  try {
    const r = await g.ev(`(() => {
      for (let t = 0; t < 400; t += 0.02) {
        if (mode !== 'play') { if (mode === 'tale') break; mode = 'play'; }
        update(0.02);
        // A perfect defender: each siege body dies once it reaches the front.
        for (const q of zombies) if (q.siege && q.hp > 0 && q.approach) hit(q, 5);
        if (P.chapter === 3) return { chapter: 3, t };
      }
      return { chapter: P.chapter, wave: assault?.wave, mode };
    })()`);
    assert.equal(r.chapter, 3, JSON.stringify(r));
    assert.deepEqual(g.errors, []);
  } finally {
    await g.close();
  }
});
