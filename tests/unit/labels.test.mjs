import { test } from 'node:test';
import assert from 'node:assert/strict';
import { placeLabel, overlaps } from '../../src/labels.js';

const MAP = [0, 0, 400, 400];

test('a lone label goes on the preferred side', () => {
  const taken = [];
  const r = placeLabel(taken, 100, 100, 60, 11, 7, MAP, 'right');
  assert.equal(r.side, 'right');
  assert.equal(r.align, 'left');
  assert.deepEqual(taken, [[107, 94.5, 60, 11]]);
});

test('a label that would hit a neighbour moves to a clear side', () => {
  // Two dots 50 px apart on a row, both preferring right: the second would sit on nothing,
  // but the first one's label covers where the second wants to go when it prefers left.
  const taken = [];
  placeLabel(taken, 100, 100, 60, 11, 7, MAP, 'right');
  const r = placeLabel(taken, 150, 100, 60, 11, 7, MAP, 'left');
  assert.notEqual(r.side, 'left');
  assert.equal(overlaps(taken[0], taken[1]), false);
});

test('labels stay inside the map', () => {
  const r = placeLabel([], 390, 200, 60, 11, 7, MAP, 'right');
  assert.equal(r.side, 'left');
});

test('when every side is blocked the preferred side is still used', () => {
  const taken = [[0, 0, 400, 400]];
  const r = placeLabel(taken, 200, 200, 60, 11, 7, MAP, 'right');
  assert.equal(r.side, 'right');
});
