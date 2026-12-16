// 0.5 upstairs: houses tall enough have a staircase to a hollow first floor.
// The player climbs it, the dead follow, and landing loot is reachable only from above.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { launch, newGame, step } from './harness.mjs';

// A town house with stairs near the crossroads; clears the dead and stops spawns.
const SETUP = `(() => { P.arrived = true; zombies = []; populate = () => {};
  globalThis.B = buildings.find((b) => b.stair && !b.site && !b.shop && town(b.x, b.z) && abs(b.x) < 80 && abs(b.z) < 80);
  let p = toWorld(B, 0, 3.3); P.x = p.x; P.z = p.z; P.lvl = 0; P.ub = undefined; nearbyRooms(); return B.id; })()`;

// Walk the player to a point in B's local frame; returns level, elevation and distance left.
const walk = (ev, lx, lz) =>
  ev(`(() => { let t = toWorld(B, ${lx}, ${lz});
    for (let i = 0; i < 600 && dist(P, t) > 0.15; i++) { P.a = viewYaw = angle(P, t); keys.KeyW = 1; if (mode !== 'play') mode = 'play'; update(0.02); }
    keys = {}; return { lvl: P.lvl || 0, e: +elev(P).toFixed(2), d: +dist(P, t).toFixed(2) }; })()`);

const climb = async (ev) => {
  await walk(ev, 'B.stair.cx', 'B.stair.zb - 0.2');
  await walk(ev, 'B.stair.cx', '(B.stair.zb + B.stair.zt) / 2');
  return walk(ev, 'B.stair.cx', 'B.stair.zt - 0.8');
};

test('the player climbs to the first floor and cannot walk out of the front from up there', async () => {
  const g = await launch({ seed: 51 });
  try {
    await newGame(g.ev);
    await g.ev(SETUP);
    const top = await climb(g.ev);
    assert.equal(top.lvl, 1, 'on the first floor');
    assert.ok(Math.abs(top.e - 3.16) < 0.05, 'at storey height, got ' + top.e);
    const door = await walk(g.ev, 0, 6);
    assert.equal(door.lvl, 1, 'still upstairs');
    assert.ok(door.d > 1, 'the upper front wall stops you, got ' + door.d);
    assert.equal(await g.ev('P.ub === B.id'), true);
    assert.deepEqual(g.errors, []);
  } finally {
    await g.close();
  }
});

test('the dead follow you up the stairs', async () => {
  const g = await launch({ seed: 52 });
  try {
    await newGame(g.ev);
    await g.ev(SETUP);
    await climb(g.ev);
    await walk(g.ev, 0, -1.5);
    // One of the dead inside the house on the ground floor, by the front door.
    await g.ev(`(() => { let p = toWorld(B, -B.stair.side * 1.2, B.d / 2 - 1); let q = newDead(p.x, p.z); q.lvl = 0; q.ub = undefined; zombies = [q]; P.hp = 1e6; return 1; })()`);
    let r,
      prev = 0,
      slip = 0;
    for (let i = 0; i < 60; i++) {
      await g.ev('P.hp = 1e6; 0');
      await step(g.ev, 0.5);
      r = await g.ev('({ lvl: zombies[0].lvl || 0, e: elev(zombies[0]), d: dist(zombies[0], P) })');
      // Regression: at the half-way level flip it used to turn for the player and slide back down.
      slip = Math.max(slip, prev - r.e);
      prev = r.e;
      if (r.lvl === 1 && r.d < 2) break;
    }
    assert.ok(slip < 0.1, 'climbs without sliding back, worst drop ' + slip.toFixed(2));
    assert.equal(r.lvl, 1, 'reached the first floor: ' + JSON.stringify(r));
    assert.ok(r.d < 2, 'and closed on the player: ' + JSON.stringify(r));
    assert.deepEqual(g.errors, []);
  } finally {
    await g.close();
  }
});

test('landing loot is offered upstairs and not through the ceiling', async () => {
  const g = await launch({ seed: 53 });
  try {
    await newGame(g.ev);
    await g.ev(SETUP);
    // Put a tonic on B's landing, as world generation does for some houses.
    const id = await g.ev(`(() => { let p = toWorld(B, B.stair.side * (B.w / 2 - 0.95), -B.d / 2 + 0.85);
      globalThis.L = Object.assign(addLoot(p.x, p.z, 'Tonic'), { lvl: 1, ub: B.id }); return L.id; })()`);
    // Directly beneath it on the ground floor: not offered.
    await walk(g.ev, `B.stair.side * (B.w / 2 - 1.6)`, `-B.d / 2 + 0.9`);
    await step(g.ev, 0.1);
    assert.equal(await g.ev('P.lvl || 0'), 0);
    assert.ok(await g.ev('dist(P, L)') < 1.95, 'close enough that only the floor stands between');
    assert.notEqual(await g.ev(`interaction?.label`), 'Tonic', 'not offered from below');
    // Back to the front room, then up.
    await walk(g.ev, 0, 3.3);
    const top = await climb(g.ev);
    assert.equal(top.lvl, 1);
    await walk(g.ev, `B.stair.side * (B.w / 2 - 1.6)`, `-B.d / 2 + 0.9`);
    await step(g.ev, 0.1);
    assert.equal(await g.ev(`interaction?.label`), 'Tonic', 'offered on the landing');
    await g.ev('interaction.f(); 0');
    assert.equal(await g.ev(`P.taken.includes(${id})`), true);
    assert.deepEqual(g.errors, []);
  } finally {
    await g.close();
  }
});
