import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COLLAPSE, collapse, fallSide } from '../../src/collapse.js';

const at = (t) => collapse(t);

test('the knees give before the body starts to topple', () => {
  assert.deepEqual(at(0), { tip: 0, sink: 0, limp: 0 });
  const early = at(COLLAPSE.buckle * 0.5);
  assert.equal(early.tip, 0, 'still upright');
  assert.ok(early.sink > COLLAPSE.sink * 0.5, 'hips already dropping');
  assert.equal(at(COLLAPSE.buckle).sink, COLLAPSE.sink, 'deepest at the end of the buckle');
});

test('the topple speeds up as it goes, like a fall under gravity', () => {
  const start = COLLAPSE.buckle * 0.6,
    mid = (start + COLLAPSE.land) / 2,
    first = at(mid).tip - at(start).tip,
    second = at(COLLAPSE.land - 1e-6).tip - at(mid).tip;
  assert.ok(second > first * 2, `second half ${second} vs first ${first}`);
});

test('the body lands flat, bounces a little, and lies still', () => {
  assert.ok(Math.abs(at(COLLAPSE.land).tip - COLLAPSE.flat) < 1e-9, 'flat on landing');
  let low = Infinity;
  for (let t = COLLAPSE.land; t <= COLLAPSE.rest; t += 0.01) low = Math.min(low, at(t).tip);
  assert.ok(COLLAPSE.flat - low > COLLAPSE.bounce * 0.3, 'rebounds');
  assert.ok(COLLAPSE.flat - low <= COLLAPSE.bounce, 'by no more than the bounce');
  for (const t of [COLLAPSE.rest, 5, 40]) {
    assert.equal(at(t).tip, COLLAPSE.flat);
    assert.equal(at(t).sink, COLLAPSE.sinkRest);
    assert.equal(at(t).limp, 1);
  }
});

test('the tip never goes past flat or below upright', () => {
  for (let t = 0; t < 3; t += 0.005) {
    const { tip, sink, limp } = at(t);
    assert.ok(tip >= 0 && tip <= COLLAPSE.flat + 1e-9, `t=${t} tip=${tip}`);
    assert.ok(sink >= 0 && sink <= COLLAPSE.sink + 1e-9, `t=${t} sink=${sink}`);
    assert.ok(limp >= 0 && limp <= 1);
  }
});

test('struck from the front a body falls back; struck from behind, forward', () => {
  // Facing north (heading 0). A blow from the north drives south (heading pi).
  assert.equal(fallSide(0, Math.PI), 1);
  // A blow from the south drives north, the way it faces.
  assert.equal(fallSide(0, 0), -1);
  assert.equal(fallSide(Math.PI / 2, Math.PI / 2 + 0.3), -1);
  assert.equal(fallSide(Math.PI / 2, -Math.PI / 2), 1);
});
