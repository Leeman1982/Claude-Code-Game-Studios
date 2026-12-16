// 0.5 opening: you start at the wreck 1 km north of Blackthorn on a quiet road;
// the dead thicken toward town and reach full numbers once you arrive.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { launch, newGame, step } from './harness.mjs';

test('new game starts at the wreck, hurt, on the quiet road', async () => {
  const g = await launch({ seed: 31 });
  try {
    await newGame(g.ev);
    const r = await g.ev(`({ d: dist(P, wreck), z: P.z, hp: P.hp, edge: max(abs(P.x), abs(P.z)) - 274,
      arrived: P.arrived, wanted: wantedDead(P.x, P.z), alive: zombies.filter((q) => q.hp > 0).length, wreck: !!wreck.wreck })`);
    assert.ok(r.d < 9, 'starts beside the wreck, got ' + r.d);
    assert.ok(r.edge > 900 && r.edge < 1100, 'about 1 km outside town, got ' + r.edge);
    assert.equal(r.hp, 78);
    assert.equal(r.arrived, false);
    assert.equal(r.wanted, 3);
    assert.ok(r.alive <= 4, 'few dead at the start, got ' + r.alive);
    assert.deepEqual(g.errors, []);
  } finally {
    await g.close();
  }
});

test('numbers rise toward town and are full once Blackthorn is reached', async () => {
  const g = await launch({ seed: 32 });
  try {
    await newGame(g.ev);
    const ramp = await g.ev('[1240, 900, 600, 400, 300].map((z) => wantedDead(0, -z))');
    // Forest cells have a higher base (24 against 17), so compare ends, not every step.
    assert.equal(ramp[0], 3, 'at the wreck: ' + ramp);
    assert.ok(ramp[1] <= 5, '900 m out it is still quiet: ' + ramp);
    assert.ok(ramp.at(-1) >= 14, 'near the edge it is close to normal: ' + ramp);
    await g.ev('P.x = 0; P.z = -200; 0');
    await step(g.ev, 0.5);
    assert.equal(await g.ev('P.arrived'), true);
    assert.equal(await g.ev('wantedDead(0, -900) === (forest(0, -900) ? 24 : 17)'), true, 'after arriving the county is back to normal');
  } finally {
    await g.close();
  }
});

test('the wreck cannot be driven', async () => {
  const g = await launch({ seed: 33 });
  try {
    await newGame(g.ev);
    await g.ev('P.x = wreck.x - 2; P.z = wreck.z; 0');
    await step(g.ev, 0.1);
    assert.equal(await g.ev('interaction?.label'), 'Wreck');
    await g.ev('interaction.f(); 0');
    assert.equal(await g.ev('ride'), null);
  } finally {
    await g.close();
  }
});

test('no working car near the crash until you have reached town', async () => {
  const g = await launch({ seed: 35 });
  try {
    await newGame(g.ev);
    const near = await g.ev('cars.filter((c) => c !== wreck && dist(c, crash) < INTRO.flatRadius).length');
    assert.ok(near >= 1, 'the road north of town has a car to rule out');
    await g.ev('globalThis.flatCar = cars.find((c) => c !== wreck && dist(c, crash) < INTRO.flatRadius); P.x = flatCar.x - 2.2; P.z = flatCar.z; 0');
    await step(g.ev, 0.1);
    assert.equal(await g.ev('interaction?.label'), 'Dead car');
    await g.ev('interaction.f(); 0');
    assert.equal(await g.ev('ride'), null, 'it does not start before town');
    await g.ev('P.arrived = true; 0');
    await step(g.ev, 0.1);
    assert.equal(await g.ev('interaction?.label'), 'Drive', 'once Blackthorn is reached the county is as it was');
  } finally {
    await g.close();
  }
});

test('a 0.4 save still loads in town with the county as it was', async () => {
  const g = await launch({ seed: 34 });
  try {
    await newGame(g.ev);
    // A version-3 save standing outside the Black Hart, with the 39 cars of 0.4.
    await g.ev(`(() => { let d = { P: { ...P, version: 3, x: -14, z: -4, chapter: 0 }, track: -2, weather: 0, weatherTime: 100,
      cars: cars.slice(0, 39).map(({ x, z, a }) => ({ x, z, a })), ride: -1 };
      delete d.P.arrived; localStorage.setItem(slot, JSON.stringify(d)); resumeData = d; begin(true); mode = 'play'; return 1; })()`);
    const r = await g.ev('({ x: P.x, z: P.z, arrived: P.arrived, track, homeId: home.id, wreck: cars.at(-1) === wreck })');
    assert.deepEqual(r, { x: -14, z: -4, arrived: true, track: -2, homeId: 454, wreck: true });
  } finally {
    await g.close();
  }
});
