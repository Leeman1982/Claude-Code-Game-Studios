import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bedLevels, BEDS, SFX, BED_NAMES } from '../../src/sounds.js';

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

test('dread is louder at night, indoors and when hurt, never above 1, and alone on the title screen', () => {
  const day = bedLevels(scene()).dread,
    night = bedLevels(scene({ night: true })).dread;
  assert.ok(night > day);
  assert.ok(bedLevels(scene({ night: true, indoor: true, hp: 10 })).dread <= 1);
  assert.ok(bedLevels(scene({ hp: 10 })).dread > day, 'hurt');
  assert.deepEqual(bedLevels(scene({ title: true, night: true, dead: [0], wet: 1 })), {
    horde: 0, crickets: 0, drizzle: 0, rain: 0, fire: 0, dread: BEDS.dreadTitle,
  });
});
