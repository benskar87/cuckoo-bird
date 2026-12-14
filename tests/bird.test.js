import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LEVEL_1_LAYOUT } from '../src/config.js';
import { parseLayout } from '../src/logic/grid.js';
import { pickBirdBush } from '../src/logic/bird.js';

const grid = parseLayout(LEVEL_1_LAYOUT);

test('the bird is always hidden in one of the bushes', () => {
  for (let i = 0; i < 200; i++) {
    const bush = pickBirdBush(grid.bushes);
    assert.ok(grid.isBush(bush), JSON.stringify(bush));
  }
});

test('every bush can be picked, including at the rng extremes', () => {
  const n = grid.bushes.length;
  for (let i = 0; i < n; i++) {
    assert.deepEqual(pickBirdBush(grid.bushes, () => (i + 0.5) / n), grid.bushes[i]);
  }
  assert.deepEqual(pickBirdBush(grid.bushes, () => 0), grid.bushes[0]);
  assert.deepEqual(pickBirdBush(grid.bushes, () => 0.9999999), grid.bushes[n - 1]);
});

test('same rng value gives the same bush', () => {
  assert.deepEqual(pickBirdBush(grid.bushes, () => 0.42), pickBirdBush(grid.bushes, () => 0.42));
});
