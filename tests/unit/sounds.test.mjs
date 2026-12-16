import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bedLevels, BEDS, SFX, BED_NAMES, BLOWS, blowClips, STEPS, stepPick } from '../../src/sounds.js';

// A dry afternoon on an empty road in the country, unless a test says otherwise.
const scene = (o = {}) => ({ night: false, indoor: false, town: false, wet: 0, dead: [], fire: Infinity, hp: 100, ...o });

test('every bed and clip has a bus the Sound levels menu controls', () => {
  for (const [name, c] of Object.entries(SFX)) assert.ok(['Music', 'Weather', 'Footsteps', 'Dead', 'Effects'].includes(c.bus), name);
  for (const n of BED_NAMES) assert.ok(SFX[n], n);
});

test('the horde bed follows the dead near you and is muffled indoors', () => {
  assert.equal(bedLevels(scene()).horde, 0);
  assert.equal(bedLevels(scene({ dead: [0, 0, 0, 0, 0] })).horde, 1);
  const few = bedLevels(scene({ dead: [5, 9] })).horde;
  assert.ok(few > 0 && few < 0.5, 'two of the dead nearby is a murmur, got ' + few);
  assert.equal(bedLevels(scene({ dead: [BEDS.hordeReach + 1] })).horde, 0, 'beyond reach counts nothing');
  assert.equal(bedLevels(scene({ dead: [0, 0, 0, 0, 0], indoor: true })).horde, BEDS.hordeIndoor);
});

test('crickets sing on dry country nights only', () => {
  assert.equal(bedLevels(scene({ night: true })).crickets, 1);
  assert.equal(bedLevels(scene()).crickets, 0, 'not by day');
  assert.equal(bedLevels(scene({ night: true, town: true })).crickets, 0, 'not in Blackthorn');
  assert.equal(bedLevels(scene({ night: true, indoor: true })).crickets, 0, 'not indoors');
  assert.equal(bedLevels(scene({ night: true, wet: 1 })).crickets, 0, 'not in heavy rain');
});

test('rain: drizzle with crickets as country rain starts, the full rain bed as it sets in', () => {
  const at = (wet, o) => bedLevels(scene({ night: true, wet, ...o }));
  assert.equal(at(0).drizzle + at(0).rain, 0, 'dry is silent');
  assert.equal(at(BEDS.drizzlePeak).drizzle, 1);
  assert.equal(at(BEDS.drizzlePeak).rain, 0);
  assert.equal(at(1).drizzle, 0);
  assert.equal(at(1).rain, 1);
  assert.equal(bedLevels(scene({ wet: 0.5 })).rain, 0.5, 'by day the rain bed follows the rain directly');
  assert.equal(bedLevels(scene({ wet: 1, indoor: true })).rain, BEDS.rainIndoor, 'through a roof');
});

test('the hearth crackles up close and fades with distance', () => {
  assert.equal(bedLevels(scene({ fire: 0 })).fire, 1);
  assert.equal(bedLevels(scene({ fire: BEDS.fireHalf })).fire, 0.5);
  assert.equal(bedLevels(scene({ fire: BEDS.fireReach })).fire, 0);
});

test('the music bed is louder at night, indoors and when hurt, never above 1, and alone on the title screen', () => {
  const music = (o) => {
    const l = bedLevels(scene(o));
    return l.dread + l.horror;
  };
  const day = music(),
    night = music({ night: true });
  assert.ok(night > day);
  assert.ok(music({ night: true, indoor: true, hp: 10 }) <= 1);
  assert.ok(music({ hp: 10 }) > day, 'hurt');
  assert.deepEqual(bedLevels(scene({ title: true, night: true, dead: [0], wet: 1 })), {
    horde: 0, crickets: 0, drizzle: 0, rain: 0, fire: 0, dread: BEDS.dreadTitle, horror: 0,
  });
});

test('the horror recording plays outdoors and the dread recording indoors, never both', () => {
  const out = bedLevels(scene({ night: true })),
    inside = bedLevels(scene({ night: true, indoor: true }));
  assert.ok(out.horror > 0);
  assert.equal(out.dread, 0);
  assert.ok(inside.dread > 0);
  assert.equal(inside.horror, 0);
});

test('every melee weapon has a recorded impact, its layers exist, and pitch stays within the spread', () => {
  assert.equal(BLOWS.kit.length, 5);
  for (let id = 0; id < 5; id++)
    for (const r of [0, 0.5, 0.999]) {
      const b = blowClips(id, r);
      assert.ok(SFX[b.clip], `${id} ${b.clip}`);
      for (const [n] of b.under) assert.ok(SFX[n], n);
      const base = BLOWS.kit[id].rate;
      assert.ok(b.rate >= base * (1 - BLOWS.spread) - 1e-9 && b.rate <= base * (1 + BLOWS.spread) + 1e-9);
    }
});

test('blades cut and blunt tools thud: the machete never plays a punch, the bat never a stab', () => {
  for (const r of [0, 0.3, 0.6, 0.99]) {
    assert.ok(['stab', 'slash'].includes(blowClips(2, r).clip));
    assert.ok(blowClips(0, r).clip.startsWith('deep'));
  }
  assert.notEqual(blowClips(2, 0.1).clip, blowClips(2, 0.9).clip, 'blade alternates');
});

test('each ground plays its own footstep clip, and running on hard ground the running clip', () => {
  assert.equal(stepPick('boards', false, 8, -1, 0.5).clip, 'stepwood');
  assert.equal(stepPick('road', false, 8, -1, 0.5).clip, 'stephard');
  assert.equal(stepPick('grass', false, 10, -1, 0.5).clip, 'stepsoft');
  assert.equal(stepPick('road', true, 6, -1, 0.5).clip, 'steprun');
  assert.equal(stepPick('leaves', true, 10, -1, 0.5).clip, 'stepsoft', 'no running clip on soft ground');
  for (const g of Object.keys(STEPS.walk)) assert.ok(SFX[STEPS.walk[g].clip].bus == 'Footsteps', g);
});

test('a footfall never repeats the one before it, and every footfall can be picked', () => {
  for (let last = 0; last < 8; last++)
    for (let i = 0; i < 100; i++) {
      const s = stepPick('road', false, 8, last, i / 100).slot;
      assert.notEqual(s, last);
      assert.ok(s >= 0 && s < 8);
    }
  const seen = new Set();
  for (let i = 0; i < 100; i++) seen.add(stepPick('road', false, 8, -1, i / 100).slot);
  assert.equal(seen.size, 8, 'with no last step, any of the 8');
  const after = new Set();
  for (let i = 0; i < 100; i++) after.add(stepPick('road', false, 8, 0, i / 100).slot);
  assert.deepEqual([...after].sort(), [1, 2, 3, 4, 5, 6, 7], 'after slot 0, every other slot');
});
