import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cellsAlongSegment, pointToCell } from '../src/logic/gridTraversal.js';

const c = (x, y) => ({ x, y });
const pt = (x, y) => ({ x, y });
const TOL = 0.1;

test('pointToCell floors grid-unit points', () => {
  assert.deepEqual(pointToCell(pt(3.99, 0.01)), c(3, 0));
  assert.deepEqual(pointToCell(pt(-0.2, 7.1)), c(-1, 7));
});

test('movement inside one square crosses nothing', () => {
  assert.deepEqual(cellsAlongSegment(pt(3.1, 3.1), pt(3.9, 3.8), TOL), []);
});

test('fast horizontal skip lists every square passed', () => {
  assert.deepEqual(cellsAlongSegment(pt(3.5, 3.5), pt(6.5, 3.5), TOL), [c(4, 3), c(5, 3), c(6, 3)]);
});

test('fast vertical skip upward lists every square passed', () => {
  assert.deepEqual(cellsAlongSegment(pt(3.5, 3.5), pt(3.5, 0.5), TOL), [c(3, 2), c(3, 1), c(3, 0)]);
});

test('slightly angled fast jump becomes orthogonal steps, not a diagonal', () => {
  // Mostly right, drifting up one row: (3,3) -> (5,2) between two pointer events.
  const cells = cellsAlongSegment(pt(3.5, 3.5), pt(5.5, 2.7), TOL);
  assert.deepEqual(cells, [c(4, 3), c(4, 2), c(5, 2)]);
});

test('angled jump drifting down while moving left', () => {
  const cells = cellsAlongSegment(pt(3.5, 3.2), pt(0.5, 4.4), TOL);
  assert.deepEqual(cells, [c(2, 3), c(1, 3), c(1, 4), c(0, 4)]);
});

test('every returned step is orthogonal unless it is a corner crossing', () => {
  const cells = [c(3, 3), ...cellsAlongSegment(pt(3.5, 3.5), pt(6.4, 1.6), TOL)];
  for (let i = 1; i < cells.length; i++) {
    const d = Math.abs(cells[i].x - cells[i - 1].x) + Math.abs(cells[i].y - cells[i - 1].y);
    assert.equal(d, 1, `step ${i}`);
  }
});

test('passing exactly through a corner is a diagonal step', () => {
  assert.deepEqual(cellsAlongSegment(pt(3.5, 3.5), pt(4.5, 4.5), TOL), [c(4, 4)]);
});

test('passing within the corner tolerance is a diagonal step', () => {
  // Crosses x=4 at y≈3.97 and y=4 at x≈4.03: ~0.04 squares apart.
  assert.deepEqual(cellsAlongSegment(pt(3.5, 3.45), pt(4.5, 4.48), TOL), [c(4, 4)]);
});

test('just outside the corner tolerance is two orthogonal steps', () => {
  // Crosses x=4 at y=3.8, then y=4 about 0.4 squares of travel later.
  assert.deepEqual(cellsAlongSegment(pt(3.5, 3.5), pt(4.5, 4.1), TOL), [c(4, 3), c(4, 4)]);
});

test('zero tolerance never produces a diagonal except at an exact corner', () => {
  assert.deepEqual(cellsAlongSegment(pt(3.5, 3.45), pt(4.5, 4.48), 0), [c(4, 3), c(4, 4)]);
  assert.deepEqual(cellsAlongSegment(pt(3.5, 3.5), pt(4.5, 4.5), 0), [c(4, 4)]);
});

test('segment leaving the board returns off-grid squares too', () => {
  assert.deepEqual(cellsAlongSegment(pt(5.5, 3.5), pt(7.6, 3.5), TOL), [c(6, 3), c(7, 3)]);
});

test('starting exactly on a grid line moving away from it', () => {
  assert.deepEqual(cellsAlongSegment(pt(4, 3.5), pt(2.5, 3.5), TOL), [c(3, 3), c(2, 3)]);
});
