import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LEVEL_1_LAYOUT, GRID_SIZE } from '../src/config.js';
import {
  parseLayout,
  isAdjacent,
  findUnreachableBushes,
  findTouchingBushes,
  reachableCells,
  cellKey,
} from '../src/logic/grid.js';

const grid = parseLayout(LEVEL_1_LAYOUT);

test('Level 1 is a 7x7 grid with the avatar starting at (3,3)', () => {
  assert.equal(grid.width, GRID_SIZE);
  assert.equal(grid.height, GRID_SIZE);
  assert.deepEqual(grid.start, { x: 3, y: 3 });
});

test('Level 1 has 12 bushes: 4 corners and 2 per side', () => {
  assert.equal(grid.bushes.length, 12);
  for (const corner of [{ x: 0, y: 0 }, { x: 6, y: 0 }, { x: 0, y: 6 }, { x: 6, y: 6 }]) {
    assert.ok(grid.isBush(corner), `corner ${cellKey(corner)}`);
  }
  const onSide = (b) => b.x === 0 || b.y === 0 || b.x === 6 || b.y === 6;
  assert.ok(grid.bushes.every(onSide));
});

test('Level 1 bushes do not touch each other', () => {
  assert.deepEqual(findTouchingBushes(grid), []);
});

test('every Level 1 bush is reachable from the start', () => {
  assert.deepEqual(findUnreachableBushes(grid), []);
});

test('a walled-off bush is reported as unreachable', () => {
  // (1,0) is open but boxed in by bushes, so bush (0,0) has no reachable side.
  const enclosed = parseLayout(['B.B..', 'BB...', '..A..']);
  assert.deepEqual(findUnreachableBushes(enclosed), [{ x: 0, y: 0 }]);
});

test('every open square in Level 1 is reachable (map can be crossed both ways)', () => {
  const reachable = reachableCells(grid, grid.start);
  const openCount = GRID_SIZE * GRID_SIZE - grid.bushes.length;
  assert.equal(reachable.size, openCount);
});

test('bounds, bushes and adjacency', () => {
  assert.equal(grid.inBounds({ x: -1, y: 0 }), false);
  assert.equal(grid.inBounds({ x: 7, y: 0 }), false);
  assert.equal(grid.isWalkable({ x: 0, y: 0 }), false);
  assert.equal(grid.isWalkable({ x: 1, y: 0 }), true);
  assert.equal(isAdjacent({ x: 3, y: 3 }, { x: 3, y: 4 }), true);
  assert.equal(isAdjacent({ x: 3, y: 3 }, { x: 4, y: 4 }), false);
  assert.equal(isAdjacent({ x: 3, y: 3 }, { x: 3, y: 3 }), false);
});

test('layout parser rejects malformed input', () => {
  assert.throws(() => parseLayout(['...', '...']), /no avatar start/);
  assert.throws(() => parseLayout(['A..', '..']), /wrong width/);
  assert.throws(() => parseLayout(['A.X']), /Unknown layout char/);
});
