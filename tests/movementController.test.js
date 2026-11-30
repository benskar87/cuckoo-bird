import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LEVEL_1_LAYOUT } from '../src/config.js';
import { parseLayout } from '../src/logic/grid.js';
import { createMovementController } from '../src/logic/movementController.js';
import { PlayerState } from '../src/logic/playerState.js';

const c = (x, y) => ({ x, y });
// Pointer position at the centre of a square, in grid units.
const at = (cell) => ({ x: cell.x + 0.5, y: cell.y + 0.5 });
const make = () => createMovementController(parseLayout(LEVEL_1_LAYOUT));

// Simulate the renderer finishing every queued step instantly.
function walkAll(ctl) {
  const visited = [];
  for (let t = ctl.nextStep(); t; t = ctl.nextStep()) {
    visited.push(t);
    ctl.arriveStep();
  }
  return visited;
}

function dragAlong(ctl, cells) {
  ctl.pointerDown(at(ctl.avatarCell));
  for (const cell of cells) ctl.pointerMove(at(cell));
  return ctl.pointerUp(at(cells.at(-1) ?? ctl.avatarCell));
}

test('drag from the avatar walks the previewed path only on release', () => {
  const ctl = make();
  ctl.pointerDown(at(c(3, 3)));
  ctl.pointerMove(at(c(4, 3)));
  ctl.pointerMove(at(c(5, 3)));
  assert.equal(ctl.state, PlayerState.Idle);
  assert.deepEqual(ctl.preview.steps, [c(4, 3), c(5, 3)]);
  assert.equal(ctl.pointerUp(at(c(5, 3))), true);
  assert.equal(ctl.state, PlayerState.Moving);
  assert.equal(ctl.preview, null);
  assert.deepEqual(walkAll(ctl), [c(4, 3), c(5, 3)]);
  assert.equal(ctl.state, PlayerState.Idle);
  assert.deepEqual(ctl.avatarCell, c(5, 3));
});

test('drag starting off the avatar square does nothing', () => {
  const ctl = make();
  ctl.pointerDown(at(c(1, 1)));
  ctl.pointerMove(at(c(1, 2)));
  assert.equal(ctl.preview, null);
  assert.equal(ctl.pointerUp(at(c(1, 2))), false);
  assert.equal(ctl.state, PlayerState.Idle);
});

test('pressing and releasing on the avatar without moving does nothing', () => {
  const ctl = make();
  ctl.pointerDown(at(c(3, 3)));
  assert.equal(ctl.pointerUp(at(c(3, 3))), false);
  assert.equal(ctl.state, PlayerState.Idle);
});

test('leaving the canvas mid-drag starts walking the valid path', () => {
  const ctl = make();
  ctl.pointerDown(at(c(3, 3)));
  ctl.pointerMove(at(c(3, 2)));
  assert.equal(ctl.pointerLeave(), true);
  assert.deepEqual(walkAll(ctl), [c(3, 2)]);
});

test('stopped drag walks up to the stop point on release', () => {
  const ctl = make();
  ctl.pointerDown(at(c(3, 3)));
  ctl.pointerMove(at(c(4, 3)));
  ctl.pointerMove(at(c(5, 3)));
  ctl.pointerMove(at(c(6, 3)));
  ctl.pointerMove(at(c(6, 4))); // bush -> stop
  ctl.pointerMove(at(c(5, 4))); // not on the path -> ignored
  assert.equal(ctl.preview.stopped, true);
  ctl.pointerUp(at(c(5, 4)));
  assert.deepEqual(walkAll(ctl), [c(4, 3), c(5, 3), c(6, 3)]);
});

test('diagonal drag from the avatar forms a staircase path and walks it (regression)', () => {
  // Real browser repro: drag from the centre of (3,3) diagonally down-left used to stop at once.
  const ctl = make();
  ctl.pointerDown(at(c(3, 3)));
  ctl.pointerMove({ x: 2.49, y: 4.02 });
  ctl.pointerMove({ x: 1.5, y: 5.53 });
  assert.equal(ctl.preview.stopped, false);
  assert.ok(ctl.preview.steps.length >= 3, JSON.stringify(ctl.preview.steps));
  assert.deepEqual(ctl.preview.steps.at(-1), c(1, 5));
  assert.equal(ctl.pointerUp({ x: 1.5, y: 5.53 }), true);
  const walked = walkAll(ctl);
  // Every step is orthogonal.
  [c(3, 3), ...walked].forEach((cell, i, all) => {
    if (i) assert.equal(Math.abs(cell.x - all[i - 1].x) + Math.abs(cell.y - all[i - 1].y), 1);
  });
  assert.deepEqual(ctl.avatarCell, c(1, 5));
});

test('fast 45-degree drag through exact corners staircases to the target', () => {
  const ctl = fastDrag([{ x: 5.5, y: 1.5 }]);
  assert.deepEqual(ctl.preview.steps, [c(4, 3), c(4, 2), c(4, 1), c(5, 1)]);
  assert.equal(ctl.preview.stopped, false);
});

// Bush collision: the valid path up to the open square next to the bush is kept
// and walked on release.
for (const [label, moves, expected] of [
  ['dragging square by square into a bush', [c(3, 2), c(4, 2), c(5, 2), c(6, 2)], [c(3, 2), c(4, 2), c(5, 2)]],
  ['fast jump landing on a bush', [c(3, 2), c(6, 2)], [c(3, 2), c(4, 2), c(5, 2)]],
  ['fast jump across a bush and off the grid', [c(3, 2), c(9, 2)], [c(3, 2), c(4, 2), c(5, 2)]],
  ['fast jump across a bush to an open square', [c(3, 0), c(1, 0)], [c(3, 2), c(3, 1), c(3, 0)]],
  ['moving around beyond a bush', [c(3, 2), c(6, 2), c(6, 1)], [c(3, 2), c(4, 2), c(5, 2)]],
]) {
  test(`${label} keeps and walks the path up to the bush`, () => {
    const ctl = make();
    ctl.pointerDown(at(c(3, 3)));
    for (const cell of moves) ctl.pointerMove(at(cell));
    assert.equal(ctl.preview.stopped, true);
    assert.deepEqual(ctl.preview.steps, expected);
    assert.equal(ctl.pointerUp(at(moves.at(-1))), true); // released over the bush / beyond it
    assert.deepEqual(walkAll(ctl), expected);
    assert.deepEqual(ctl.avatarCell, expected.at(-1));
    assert.equal(ctl.state, PlayerState.Idle);
  });
}

test('leaving the canvas after touching a bush still walks the kept path', () => {
  const ctl = make();
  ctl.pointerDown(at(c(3, 3)));
  ctl.pointerMove(at(c(3, 2)));
  ctl.pointerMove(at(c(6, 2)));
  assert.equal(ctl.pointerLeave(), true);
  assert.deepEqual(walkAll(ctl), [c(3, 2), c(4, 2), c(5, 2)]);
});

test('dragging straight from the avatar into an adjacent bush walks nowhere', () => {
  const ctl = make();
  dragAlong(ctl, [c(3, 0)]);
  walkAll(ctl); // avatar now at (3,0), between bushes (2,0) and (4,0)
  ctl.pointerDown(at(c(3, 0)));
  ctl.pointerMove(at(c(4, 0)));
  assert.deepEqual(ctl.preview, { steps: [], stopped: true, stopReason: "bush" });
  assert.equal(ctl.pointerUp(at(c(4, 0))), false);
  assert.equal(ctl.state, PlayerState.Idle);
  assert.deepEqual(ctl.avatarCell, c(3, 0));
});

// ---- Fast drags: pointer samples far apart (raw grid-unit points) ----

function fastDrag(points) {
  const ctl = make();
  ctl.pointerDown(at(c(3, 3)));
  for (const p of points) ctl.pointerMove(p);
  return ctl;
}

test('fast straight drag across the whole row in one event builds the full path', () => {
  const ctl = fastDrag([{ x: 6.5, y: 3.5 }]);
  assert.deepEqual(ctl.preview.steps, [c(4, 3), c(5, 3), c(6, 3)]);
  assert.equal(ctl.preview.stopped, false);
});

test('slightly angled fast jump keeps growing (regression: used to stop as diagonal)', () => {
  // One event from the centre of (3,3) to (5,2): pointer drifted up while moving right.
  const ctl = fastDrag([{ x: 5.5, y: 2.7 }]);
  assert.deepEqual(ctl.preview.steps, [c(4, 3), c(4, 2), c(5, 2)]);
  assert.equal(ctl.preview.stopped, false);
  assert.equal(ctl.pointerUp({ x: 5.5, y: 2.7 }), true);
  assert.deepEqual(walkAll(ctl), [c(4, 3), c(4, 2), c(5, 2)]);
});

test('fast L-shaped drag sampled at only two points follows the pointer line', () => {
  const ctl = fastDrag([{ x: 5.6, y: 3.4 }, { x: 5.4, y: 1.5 }]);
  assert.deepEqual(ctl.preview.steps, [c(4, 3), c(5, 3), c(5, 2), c(5, 1)]);
  assert.equal(ctl.preview.stopped, false);
});

test('fast wobbly drag along a row with tiny vertical jitter stays on the row', () => {
  const ctl = fastDrag([
    { x: 4.4, y: 3.3 },
    { x: 5.2, y: 3.7 },
    { x: 6.6, y: 3.2 },
  ]);
  assert.deepEqual(ctl.preview.steps, [c(4, 3), c(5, 3), c(6, 3)]);
  assert.equal(ctl.preview.stopped, false);
});

test('fast drag through a corner staircases, then stops at a bush beyond it', () => {
  const ctl = fastDrag([{ x: 4.5, y: 3.5 }, { x: 5.5, y: 4.5 }, { x: 6.5, y: 4.5 }]);
  assert.deepEqual(ctl.preview.steps, [c(4, 3), c(5, 3), c(5, 4)]);
  assert.equal(ctl.preview.stopReason, 'bush');
});

test('fast drag that cuts the corner near a bush routes around it through the open side', () => {
  // At (5,2) after moving right, the pointer cuts the corner to (6,1). The preferred side
  // square (6,2) is a bush, so the path goes up through (5,1) instead.
  const ctl = fastDrag([{ x: 4.5, y: 2.5 }, { x: 5.5, y: 2.5 }, { x: 6.5, y: 1.5 }]);
  assert.deepEqual(ctl.preview.steps, [c(4, 3), c(4, 2), c(5, 2), c(5, 1), c(6, 1)]);
  assert.equal(ctl.preview.stopped, false);
});

test('fast angled jump that clips a bush stops before the bush', () => {
  // From (3,2) toward (6,1): the line enters bush column 6 (at y≈2.1) before rising into row 1.
  const ctl = fastDrag([{ x: 3.5, y: 2.5 }, { x: 6.8, y: 1.9 }]);
  assert.deepEqual(ctl.preview.steps, [c(3, 2), c(4, 2), c(5, 2)]);
  assert.equal(ctl.preview.stopReason, 'bush');
});

test('fast jump past the grid edge stops at the last square on the board', () => {
  const ctl = fastDrag([{ x: 8.2, y: 3.6 }]);
  assert.deepEqual(ctl.preview.steps, [c(4, 3), c(5, 3), c(6, 3)]);
  assert.equal(ctl.preview.stopReason, 'edge');
});

test('fast jump into the board margin above the grid stops at the top edge', () => {
  const ctl = fastDrag([{ x: 3.5, y: -0.4 }]);
  assert.deepEqual(ctl.preview.steps, [c(3, 2), c(3, 1), c(3, 0)]);
  assert.equal(ctl.preview.stopReason, 'edge');
});

test('fast loop back over the start square truncates to it, then keeps growing', () => {
  // 4,3 -> 4,2 -> 3,2, then one move straight down through the start (3,3) into (3,4).
  const ctl = fastDrag([{ x: 4.5, y: 3.5 }, { x: 4.5, y: 2.5 }, { x: 3.5, y: 2.5 }, { x: 3.5, y: 4.5 }]);
  assert.deepEqual(ctl.preview.steps, [c(3, 4)]);
  assert.equal(ctl.preview.stopped, false);
});

test('after a bush stop, one fast move back across the path truncates and resumes', () => {
  // Stop at bush (6,2), then one move from the bush up-left: crosses (5,2) (in path), (5,1), (4,1).
  const ctl = fastDrag([{ x: 3.5, y: 2.5 }, { x: 6.5, y: 2.5 }, { x: 4.5, y: 1.5 }]);
  assert.deepEqual(ctl.preview.steps, [c(3, 2), c(4, 2), c(5, 2), c(5, 1), c(4, 1)]);
  assert.equal(ctl.preview.stopped, false);
});

test('after a bush stop, moving back and on walks the new path on release', () => {
  const ctl = make();
  ctl.pointerDown(at(c(3, 3)));
  for (const cell of [c(3, 2), c(4, 2), c(5, 2), c(6, 2), c(5, 2), c(5, 1)]) ctl.pointerMove(at(cell));
  assert.equal(ctl.pointerUp(at(c(5, 1))), true);
  assert.deepEqual(walkAll(ctl), [c(3, 2), c(4, 2), c(5, 2), c(5, 1)]);
});

test('dragging back onto the start square empties the preview; release does nothing', () => {
  const ctl = make();
  ctl.pointerDown(at(c(3, 3)));
  ctl.pointerMove(at(c(4, 3)));
  ctl.pointerMove(at(c(5, 3)));
  ctl.pointerMove(at(c(3, 3)));
  assert.deepEqual(ctl.preview, { steps: [], stopped: false, stopReason: null });
  assert.equal(ctl.pointerUp(at(c(3, 3))), false);
  assert.equal(ctl.state, PlayerState.Idle);
});

test('after emptying the preview on the start square, the path can be redrawn', () => {
  const ctl = make();
  ctl.pointerDown(at(c(3, 3)));
  for (const cell of [c(4, 3), c(3, 3), c(3, 4), c(3, 5)]) ctl.pointerMove(at(cell));
  assert.equal(ctl.pointerUp(at(c(3, 5))), true);
  assert.deepEqual(walkAll(ctl), [c(3, 4), c(3, 5)]);
});

test('fast angled jump that passes above a bush keeps going on the open row', () => {
  // Same direction but rises into row 1 before reaching column 6, so it never touches bush (6,2).
  const ctl = fastDrag([{ x: 3.5, y: 2.5 }, { x: 6.5, y: 1.8 }]);
  assert.deepEqual(ctl.preview.steps, [c(3, 2), c(4, 2), c(5, 2), c(5, 1), c(6, 1)]);
  assert.equal(ctl.preview.stopped, false);
});

test('same fast gesture always gives the same path (deterministic)', () => {
  const pts = [{ x: 5.9, y: 3.1 }, { x: 5.3, y: 0.6 }];
  const a = fastDrag(pts).preview;
  const b = fastDrag(pts).preview;
  assert.deepEqual(a, b);
});

test('click on an adjacent open square takes one step', () => {
  const ctl = make();
  ctl.pointerDown(at(c(3, 4)));
  assert.equal(ctl.pointerUp(at(c(3, 4))), true);
  assert.deepEqual(walkAll(ctl), [c(3, 4)]);
});

test('click requires press and release on the same square', () => {
  const ctl = make();
  ctl.pointerDown(at(c(3, 4)));
  assert.equal(ctl.pointerUp(at(c(4, 4))), false);
  assert.equal(ctl.state, PlayerState.Idle);
});

test('non-adjacent, bush, and own-square clicks do nothing', () => {
  const ctl = make();
  for (const cell of [c(3, 5), c(4, 4), c(3, 3)]) {
    ctl.pointerDown(at(cell));
    assert.equal(ctl.pointerUp(at(cell)), false, `click ${cell.x},${cell.y}`);
  }
  // Walk next to a bush and click it.
  dragAlong(ctl, [c(4, 3), c(5, 3)]);
  walkAll(ctl);
  ctl.pointerDown(at(c(6, 3))); // open
  ctl.pointerUp(at(c(6, 3)));
  walkAll(ctl);
  ctl.pointerDown(at(c(6, 2))); // bush, adjacent
  assert.equal(ctl.pointerUp(at(c(6, 2))), false);
  assert.deepEqual(ctl.avatarCell, c(6, 3));
});

test('right-click while idle does nothing', () => {
  const ctl = make();
  ctl.pointerDown(at(c(3, 4)), 2);
  assert.equal(ctl.pointerUp(at(c(3, 4))), false);
});

test('click while moving stops at the next square and starts nothing new', () => {
  const ctl = make();
  dragAlong(ctl, [c(3, 2), c(3, 1), c(3, 0)]);
  const first = ctl.nextStep(); // step to (3,2) in flight
  assert.deepEqual(first, c(3, 2));
  assert.equal(ctl.pointerDown(at(c(3, 3))), 'stop'); // press on the avatar's old square
  ctl.pointerMove(at(c(3, 4))); // must not build a drag
  assert.equal(ctl.preview, null);
  assert.equal(ctl.pointerUp(at(c(3, 4))), false);
  ctl.arriveStep();
  assert.equal(ctl.nextStep(), null);
  assert.equal(ctl.state, PlayerState.Idle);
  assert.deepEqual(ctl.avatarCell, c(3, 2));
});

test('right-click while moving also stops', () => {
  const ctl = make();
  dragAlong(ctl, [c(4, 3), c(5, 3)]);
  ctl.nextStep();
  assert.equal(ctl.pointerDown(at(c(0, 6)), 2), 'stop');
  ctl.pointerUp(at(c(0, 6)));
  ctl.arriveStep();
  assert.equal(ctl.nextStep(), null);
  assert.deepEqual(ctl.avatarCell, c(4, 3));
});

test('player can cross the map left-to-right and top-to-bottom, and back', () => {
  const ctl = make();
  const walk = (cells) => {
    assert.equal(dragAlong(ctl, cells), true);
    walkAll(ctl);
    assert.deepEqual(ctl.avatarCell, cells.at(-1));
  };
  walk([c(0, 3)]); // fast skip to west edge
  walk([c(6, 3)]); // all the way east
  walk([c(5, 3), c(5, 0)]); // up column 5 to the top edge (between bushes)
  walk([c(5, 6)]); // straight down to the bottom edge
  walk([c(5, 3), c(3, 3)]); // back to centre
});
