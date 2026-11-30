import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LEVEL_1_LAYOUT } from '../src/config.js';
import { parseLayout } from '../src/logic/grid.js';
import { createPath, extendPath, pathSteps } from '../src/logic/pathBuilder.js';

const grid = parseLayout(LEVEL_1_LAYOUT);
const start = { x: 3, y: 3 };

// Feed a sequence of pointer cells into a fresh path.
const drag = (...cells) => cells.reduce((p, c) => extendPath(p, c, grid), createPath(start));
const c = (x, y) => ({ x, y });

test('square-by-square drag builds the path', () => {
  const p = drag(c(4, 3), c(5, 3), c(5, 2));
  assert.deepEqual(pathSteps(p), [c(4, 3), c(5, 3), c(5, 2)]);
  assert.equal(p.stopped, false);
});

test('staying on the same square changes nothing', () => {
  const p = drag(c(3, 3), c(4, 3), c(4, 3));
  assert.deepEqual(pathSteps(p), [c(4, 3)]);
});

test('fast straight skip fills in skipped squares', () => {
  const p = drag(c(3, 0));
  assert.deepEqual(pathSteps(p), [c(3, 2), c(3, 1), c(3, 0)]);
  assert.equal(p.stopped, false);
});

test('cutting a corner staircases, keeping the direction of the last step', () => {
  // Last step was horizontal (3,3)->(4,3), so the corner to (5,4) goes via (5,3).
  const p = drag(c(4, 3), c(5, 4));
  assert.deepEqual(pathSteps(p), [c(4, 3), c(5, 3), c(5, 4)]);
  assert.equal(p.stopped, false);
});

test('cutting a corner after a vertical step goes via the vertical side square', () => {
  // Last step was vertical (3,3)->(3,2), so the corner to (4,1) goes via (3,1).
  const p = drag(c(3, 2), c(4, 1));
  assert.deepEqual(pathSteps(p), [c(3, 2), c(3, 1), c(4, 1)]);
});

test('cutting a corner straight from the avatar goes horizontal first', () => {
  const p = drag(c(4, 4));
  assert.deepEqual(pathSteps(p), [c(4, 3), c(4, 4)]);
  assert.equal(p.stopped, false);
});

test('a full diagonal drag builds a staircase', () => {
  const p = drag(c(4, 2), c(5, 1));
  assert.deepEqual(pathSteps(p), [c(4, 3), c(4, 2), c(4, 1), c(5, 1)]);
  assert.equal(p.stopped, false);
});

test('if the preferred side square is a bush, the corner goes via the other side', () => {
  const g = parseLayout(['...', 'A.B', '...']);
  // From (0,1): right to (1,1) (horizontal), corner to (2,0): preferred (2,1) is a bush -> via (1,0).
  const p = [c(1, 1), c(2, 0)].reduce((acc, cell) => extendPath(acc, cell, g), createPath(c(0, 1)));
  assert.deepEqual(pathSteps(p), [c(1, 1), c(1, 0), c(2, 0)]);
  assert.equal(p.stopped, false);
});

test('a corner with both side squares blocked stops the path', () => {
  const g = parseLayout(['AB.', 'B..', '...']);
  const p = extendPath(createPath(c(0, 0)), c(1, 1), g);
  assert.deepEqual(pathSteps(p), []);
  assert.equal(p.stopped, true);
  assert.equal(p.stopReason, 'diagonal');
});

test('cutting a corner into a bush adds the side square, then stops at the bush', () => {
  // From (5,3) after a horizontal step, corner toward bush (6,4): via (6,3), then bush.
  const p = drag(c(4, 3), c(5, 3), c(6, 4));
  assert.deepEqual(pathSteps(p), [c(4, 3), c(5, 3), c(6, 3)]);
  assert.equal(p.stopReason, 'bush');
});

test('an angled jump of more than one square in each direction still stops', () => {
  const p = drag(c(5, 1));
  assert.deepEqual(pathSteps(p), []);
  assert.equal(p.stopReason, 'diagonal');
});

test('running into a bush stops the path before the bush', () => {
  // Row 2: bushes at (0,2) and (6,2).
  const p = drag(c(3, 2), c(4, 2), c(5, 2), c(6, 2));
  assert.deepEqual(pathSteps(p), [c(3, 2), c(4, 2), c(5, 2)]);
  assert.equal(p.stopped, true);
  assert.equal(p.stopReason, 'bush');
});

test('fast skip across a bush fills up to the bush and stops', () => {
  // From (3,2) jump left past bush (0,2) toward off-grid: fill (2,2),(1,2) then stop.
  const p = drag(c(3, 2), c(-2, 2));
  assert.deepEqual(pathSteps(p), [c(3, 2), c(2, 2), c(1, 2)]);
  assert.equal(p.stopped, true);
});

test('fast skip that would pass through a bush in the middle stops at the bush', () => {
  // Jump from (0,0) to (0,2) with a bush at (0,1) in between.
  const g = parseLayout(['A..', 'B..', '...']);
  const p = [c(0, 2)].reduce((acc, cell) => extendPath(acc, cell, g), createPath(c(0, 0)));
  assert.deepEqual(pathSteps(p), []);
  assert.equal(p.stopped, true);
});

test('fast jump landing exactly on a bush keeps squares up to the bush', () => {
  const p = drag(c(3, 2), c(6, 2));
  assert.deepEqual(pathSteps(p), [c(3, 2), c(4, 2), c(5, 2)]);
  assert.equal(p.stopped, true);
});

test('fast jump across a bush to an open square beyond keeps the path before the bush', () => {
  // Row 0: bush at (2,0) sits between (3,0) and open square (1,0).
  const p = drag(c(3, 0), c(1, 0));
  assert.deepEqual(pathSteps(p), [c(3, 2), c(3, 1), c(3, 0)]);
  assert.equal(p.stopped, true);
});

test('after a bush stop, squares outside the path are ignored', () => {
  const p = drag(c(3, 2), c(4, 2), c(5, 2), c(6, 2), c(6, 1), c(5, 1));
  assert.deepEqual(pathSteps(p), [c(3, 2), c(4, 2), c(5, 2)]);
  assert.equal(p.stopped, true);
});

test('moving back onto the tail after a bush stop clears the stop and allows growth', () => {
  const p = drag(c(3, 2), c(4, 2), c(5, 2), c(6, 2), c(5, 2), c(5, 1));
  assert.deepEqual(pathSteps(p), [c(3, 2), c(4, 2), c(5, 2), c(5, 1)]);
  assert.equal(p.stopped, false);
  assert.equal(p.stopReason, null);
});

test('moving back onto an earlier square after a bush stop truncates and resumes', () => {
  const p = drag(c(3, 2), c(4, 2), c(5, 2), c(6, 2), c(6, 1), c(4, 2), c(4, 1));
  assert.deepEqual(pathSteps(p), [c(3, 2), c(4, 2), c(4, 1)]);
  assert.equal(p.stopped, false);
});

test('hitting the grid edge stops the path', () => {
  const p = drag(c(4, 3), c(5, 3), c(6, 3), c(7, 3));
  assert.deepEqual(pathSteps(p), [c(4, 3), c(5, 3), c(6, 3)]);
  assert.equal(p.stopped, true);
  assert.equal(p.stopReason, 'edge');
});

test('coming back from off the edge onto the path clears the stop', () => {
  const p = drag(c(4, 3), c(5, 3), c(6, 3), c(7, 3), c(5, 3), c(5, 4));
  assert.deepEqual(pathSteps(p), [c(4, 3), c(5, 3), c(5, 4)]);
  assert.equal(p.stopped, false);
});

test('moving back onto the tail after a blocked-corner stop clears the stop', () => {
  const g = parseLayout(['.AB.', '.B..', '....']);
  const p = [c(2, 1), c(1, 0), c(0, 0), c(0, 1)].reduce((acc, cell) => extendPath(acc, cell, g), createPath(c(1, 0)));
  // (2,1) is a corner with both sides (2,0) and (1,1) bushes -> stop; back on (1,0) clears it.
  assert.deepEqual(pathSteps(p), [c(0, 0), c(0, 1)]);
  assert.equal(p.stopped, false);
});

test('moving onto the starting square after a stop empties the path and clears the stop', () => {
  const p = drag(c(4, 3), c(5, 3), c(6, 3), c(7, 3), c(3, 3));
  assert.deepEqual(pathSteps(p), []);
  assert.equal(p.stopped, false);
});

test('dragging back onto the previous square removes the last step', () => {
  const p = drag(c(4, 3), c(5, 3), c(4, 3));
  assert.deepEqual(pathSteps(p), [c(4, 3)]);
  assert.equal(p.stopped, false);
});

test('backtracking all the way to the avatar empties the path', () => {
  const p = drag(c(4, 3), c(3, 3));
  assert.deepEqual(pathSteps(p), []);
  assert.equal(p.stopped, false);
});

test('fast backwards skip backtracks several steps', () => {
  const p = drag(c(4, 3), c(5, 3), c(6, 3), c(4, 3));
  assert.deepEqual(pathSteps(p), [c(4, 3)]);
});

test('fast skip back past the origin backtracks, then extends the other way', () => {
  // Path 3,3 -> 4,3 -> 5,3 ; jump to 1,3: backtrack to 3,3, then 2,3 and 1,3 are new.
  const p = drag(c(4, 3), c(5, 3), c(1, 3));
  assert.deepEqual(pathSteps(p), [c(2, 3), c(1, 3)]);
  assert.equal(p.stopped, false);
});

test('closing a loop onto the starting square truncates to it', () => {
  // 3,3 -> 4,3 -> 4,2 -> 3,2 -> back to 3,3 (origin).
  const p = drag(c(4, 3), c(4, 2), c(3, 2), c(3, 3));
  assert.deepEqual(pathSteps(p), []);
  assert.equal(p.stopped, false);
});

test('re-entering an earlier middle square truncates to it and can grow again', () => {
  // 4,3 -> 5,3 -> 5,2 -> 4,2 -> back onto 4,3 (not the previous square), then down.
  const p = drag(c(4, 3), c(5, 3), c(5, 2), c(4, 2), c(4, 3), c(4, 4));
  assert.deepEqual(pathSteps(p), [c(4, 3), c(4, 4)]);
  assert.equal(p.stopped, false);
});

test('fast straight skip that crosses the path truncates at the path square it meets', () => {
  // Path 3,2 -> 2,2 -> 2,3 ; jump right along row 3 crosses the origin (3,3) first.
  const p = drag(c(3, 2), c(2, 2), c(2, 3), c(4, 3));
  assert.deepEqual(pathSteps(p), [c(4, 3)]);
  assert.equal(p.stopped, false);
});

test('extendPath does not mutate its input', () => {
  const p0 = createPath(start);
  const p1 = extendPath(p0, c(4, 3), grid);
  assert.deepEqual(pathSteps(p0), []);
  assert.deepEqual(pathSteps(p1), [c(4, 3)]);
});
