// 0.6 recorded sound: every clip decodes from the single-file build, and the
// game's events play the right ones. A spy on sfx() records what was played.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { launch, newGame, step } from './harness.mjs';

async function withSound(seed) {
  const g = await launch({ seed });
  await newGame(g.ev);
  await g.ev(`(() => { initSound(); globalThis.played = []; const real = sfx;
    sfx = (n, o) => (played.push(n), real(n, o)); return 1; })()`);
  await g.page.waitForFunction(() => globalThis.__DS.ev('Object.keys(clips).length') >= 37, null, { timeout: 20000 });
  return g;
}

test('all 37 recorded clips decode and the seven beds start', async () => {
  const g = await withSound(61);
  try {
    const r = await g.ev(`({ clips: Object.keys(clips).sort(), beds: Object.keys(beds).sort(),
      each: Object.keys(CLIP_BYTES).filter((n) => !sfx(n, { vol: 0 })) })`);
    assert.equal(r.clips.length, 37);
    assert.deepEqual(r.beds, ['crickets', 'dread', 'drizzle', 'fire', 'horde', 'horror', 'rain']);
    assert.deepEqual(r.each, [], 'every clip plays');
    assert.deepEqual(g.errors, []);
  } finally {
    await g.close();
  }
});

test('game events play their clips', async () => {
  const g = await withSound(62);
  try {
    const played = async (src) => g.ev(`(() => { played = []; ${src}; return played; })()`);
    assert.deepEqual(await played(`P.food = 2; P.energy = 10; eat()`), ['slurp']);
    assert.deepEqual(await played(`P.gun = true; P.useGun = true; P.ammo = 3; swing = 0; shoot()`), ['gun']);
    // Walk in through a front door.
    await g.ev(`(() => { globalThis.D = buildings.find((b) => !b.site && !b.shop && town(b.x, b.z) && abs(b.x) < 90 && abs(b.z) < 90);
      let p = toWorld(D, 0, D.d / 2 + 2); P.x = p.x; P.z = p.z; P.lvl = 0; zombies = []; populate = () => {}; return 1; })()`);
    await step(g.ev, 0.2);
    const door = await g.ev(`(() => { played = []; let t = toWorld(D, 0, 0);
      for (let i = 0; i < 400 && roomAt() !== D; i++) { P.a = viewYaw = angle(P, t); keys.KeyW = 1; update(0.02); audio(0.02); }
      keys = {}; return { inside: roomAt() === D, played }; })()`);
    assert.equal(door.inside, true);
    assert.ok(door.played.includes('door'), 'door creak: ' + door.played);
    // The dead's voices use the recordings most of the time.
    const voices = await g.ev(`(() => { played = []; zombies = [newDead(P.x + 3, P.z)];
      for (let i = 0; i < 40; i++) { groan = -1; audio(0.02); } return played.filter((n) => n == 'groan' || n == 'moan').length; })()`);
    assert.ok(voices >= 15, 'recorded moans in 40 tries: ' + voices);
    // Melee: a blow that wounds plays the weapon's impact and its layers, no gore.
    const wound = await played(`zombies = [newDead(P.x, P.z + 1.5)]; zombies[0].hp = 9; P.tool = 0; P.useGun = false;
      P.a = viewYaw = 0; P.stam = 100; swing = 0; combat = null; impactFreeze = 0; strike(); for (let i = 0; i < 40 && !combat?.landed; i++) update(0.01)`);
    assert.ok(wound.some((n) => n.startsWith('deep')) && wound.includes('flesh'), 'bat blow: ' + wound);
    assert.ok(!wound.includes('gore') && !wound.includes('fall'), 'no gore on a wound: ' + wound);
    // A kill that takes the head: gore, then the body falls.
    const kill = await played(`let q = newDead(P.x, P.z + 1.5); zombies = [q]; goreAt = fallAt = 0; hit(q, 3)`);
    assert.deepEqual(kill, ['gore', 'fall']);
    // Your footsteps are recorded, by ground; the dead's stay synthesised.
    assert.deepEqual(await played(`foot(AC.currentTime, 'boards', false, 0)`), ['stepwood']);
    assert.deepEqual(await played(`foot(AC.currentTime, 'grass', false, 0)`), ['stepsoft']);
    assert.deepEqual(await played(`foot(AC.currentTime, 'road', true, 0)`), ['steprun']);
    assert.deepEqual(await played(`foot(AC.currentTime, 'road', false, 0, 0.5, true)`), []);
    const walk = await played(`zombies = []; keys.KeyW = 1; for (let i = 0; i < 150; i++) update(0.02); keys = {}`);
    assert.ok(walk.filter((n) => n.startsWith('step')).length >= 3, 'steps while walking: ' + walk);
    assert.deepEqual(await played(`hurt = 0; P.hp = 5; harm(20)`), ['death']);
    assert.deepEqual(g.errors, []);
  } finally {
    await g.close();
  }
});
