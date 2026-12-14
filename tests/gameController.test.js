import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LEVEL_1_LAYOUT } from '../src/config.js';
import { parseLayout } from '../src/logic/grid.js';
import { createGameController } from '../src/logic/gameController.js';
import { PlayerState } from '../src/logic/playerState.js';

const c = (x, y) => ({ x, y });
const at = (cell) => ({ x: cell.x + 0.5, y: cell.y + 0.5 });
const grid = parseLayout(LEVEL_1_LAYOUT);

// rng that hides the bird in the given bush.
const birdIn = (bush) => {
  const i = grid.bushes.findIndex((b) => b.x === bush.x && b.y === bush.y);
  return () => (i + 0.5) / grid.bushes.length;
};

function make(bird = c(6, 2)) {
  return createGameController(grid, { rng: birdIn(bird) });
}

function walkAll(game) {
  for (let t = game.nextStep(); t; t = game.nextStep()) game.arriveStep();
}

function click(game, cell, button = 0) {
  const r = game.pointerDown(at(cell), button);
  game.pointerUp(at(cell));
  return r;
}

// Walk from the centre (3,3) to (5,2), next to bush (6,2).
function walkTo52(game) {
  game.pointerDown(at(c(3, 3)));
  for (const cell of [c(4, 3), c(5, 3), c(5, 2)]) game.pointerMove(at(cell));
  assert.equal(game.pointerUp(at(c(5, 2))), true);
  walkAll(game);
  assert.deepEqual(game.avatarCell, c(5, 2));
}

const type = (game, text) => [...text].map((k) => game.key(k));

test('the bird is placed in the bush picked by rng', () => {
  assert.deepEqual(make(c(0, 0)).birdBush, c(0, 0));
});

// ---- selection ----

test('clicking an orthogonally adjacent bush selects it', () => {
  const game = make();
  walkTo52(game);
  click(game, c(6, 2));
  assert.deepEqual(game.selectedBush, c(6, 2));
  assert.equal(game.state, PlayerState.Idle);
});

test('distant and diagonal bushes cannot be selected', () => {
  const game = make();
  walkTo52(game);
  click(game, c(6, 0)); // diagonal
  click(game, c(0, 0)); // far away
  click(game, c(6, 4)); // two rows down
  assert.equal(game.selectedBush, null);
});

test('bush selection needs press and release on the same bush', () => {
  const game = make();
  walkTo52(game);
  game.pointerDown(at(c(6, 2)));
  game.pointerUp(at(c(5, 1)));
  assert.equal(game.selectedBush, null);
});

test('clicking another adjacent bush switches the selection; re-clicking keeps it', () => {
  const game = make();
  // (3,0) sits between bushes (2,0) and (4,0).
  game.pointerDown(at(c(3, 3)));
  game.pointerMove(at(c(3, 0)));
  game.pointerUp(at(c(3, 0)));
  walkAll(game);
  click(game, c(2, 0));
  click(game, c(4, 0));
  assert.deepEqual(game.selectedBush, c(4, 0));
  click(game, c(4, 0));
  assert.deepEqual(game.selectedBush, c(4, 0));
});

test('starting a walk clears the selection, even to another square by the same bush', () => {
  const game = make();
  walkTo52(game);
  click(game, c(6, 2));
  // Walk to (6,3), which is still next to bush (6,2).
  game.pointerDown(at(c(5, 2)));
  for (const cell of [c(5, 3), c(6, 3)]) game.pointerMove(at(cell));
  assert.equal(game.pointerUp(at(c(6, 3))), true);
  assert.equal(game.selectedBush, null);
  walkAll(game);
  assert.deepEqual(game.avatarCell, c(6, 3));
  assert.equal(game.selectedBush, null);
});

test('clicking a bush while moving only stops the avatar', () => {
  const game = make();
  game.pointerDown(at(c(3, 3)));
  for (const cell of [c(4, 3), c(5, 3)]) game.pointerMove(at(cell));
  game.pointerUp(at(c(5, 3)));
  game.nextStep(); // heading to (4,3)
  assert.equal(click(game, c(6, 4)), 'stop');
  game.arriveStep();
  assert.equal(game.nextStep(), null);
  assert.equal(game.selectedBush, null);
});

// ---- typing ----

test('typing starts on the first letter and blocks movement', () => {
  const game = make();
  assert.deepEqual(game.key('s'), { type: 'text' });
  assert.equal(game.state, PlayerState.Typing);
  click(game, c(3, 4)); // adjacent open square
  game.pointerDown(at(c(3, 3))); // drag attempt
  game.pointerMove(at(c(3, 5)));
  assert.equal(game.pointerUp(at(c(3, 5))), false);
  assert.equal(game.nextStep(), null);
  assert.deepEqual(game.avatarCell, c(3, 3));
  assert.equal(game.chatText, 's');
});

test('deleting all letters ends typing so the player can walk again', () => {
  const game = make();
  type(game, 'se');
  game.key('Backspace');
  game.key('Backspace');
  assert.equal(game.state, PlayerState.Idle);
  click(game, c(3, 4));
  walkAll(game);
  assert.deepEqual(game.avatarCell, c(3, 4));
});

test('keys are dropped while moving', () => {
  const game = make();
  click(game, c(3, 4));
  assert.equal(game.state, PlayerState.Moving);
  assert.deepEqual(game.key('s'), { type: 'none' });
  assert.equal(game.chatText, '');
  walkAll(game);
  assert.equal(game.state, PlayerState.Idle);
});

test('typing mid-drag cancels the drag preview', () => {
  const game = make();
  game.pointerDown(at(c(3, 3)));
  game.pointerMove(at(c(4, 3)));
  game.key('s');
  assert.equal(game.preview, null);
  assert.equal(game.pointerUp(at(c(4, 3))), false);
  assert.equal(game.state, PlayerState.Typing);
});

test('a bush can be selected while typing; the text is kept', () => {
  const game = make();
  walkTo52(game);
  type(game, 'search');
  click(game, c(6, 2));
  assert.deepEqual(game.selectedBush, c(6, 2));
  assert.equal(game.state, PlayerState.Typing);
  assert.equal(game.chatText, 'search');
});

test('while typing, a distant bush or open square click does nothing', () => {
  const game = make();
  walkTo52(game);
  type(game, 'search');
  click(game, c(6, 0));
  click(game, c(5, 1));
  assert.equal(game.selectedBush, null);
  assert.deepEqual(game.avatarCell, c(5, 2));
  assert.equal(game.chatText, 'search');
});

test('a typo wobbles and clears, returns to Idle, and keeps the selection', () => {
  const game = make();
  walkTo52(game);
  click(game, c(6, 2));
  type(game, 'serch');
  assert.deepEqual(game.key('Enter'), { type: 'typo' });
  assert.equal(game.state, PlayerState.Idle);
  assert.equal(game.chatText, '');
  assert.deepEqual(game.selectedBush, c(6, 2));
});

test('"search" + Enter with no bush selected is a typo', () => {
  const game = make();
  walkTo52(game);
  type(game, 'search');
  assert.deepEqual(game.key('Enter'), { type: 'typo' });
  assert.equal(game.state, PlayerState.Idle);
});

// ---- cuckoo ----

// rng that hides the bird in `bush`, then returns `zoneRolls` in turn for cuckoo picks.
function makeCuckoo(bush, zoneRolls) {
  const first = birdIn(bush);
  let calls = 0;
  const rng = () => (calls++ === 0 ? first() : zoneRolls[(calls - 2) % zoneRolls.length]);
  return createGameController(grid, { rng });
}

const doCuckoo = (game) => {
  type(game, 'cuckoo');
  return game.key('Enter');
};

test('"cuckoo" + Enter starts the hint with no bush selected and locks input', () => {
  const game = makeCuckoo(c(6, 2), [0]);
  const result = doCuckoo(game);
  assert.equal(result.type, 'cuckoo');
  assert.equal(game.state, PlayerState.ActionBusy);
  assert.deepEqual(game.cuckooing, result.zone);
  assert.equal(game.chatText, '');
});

test('"CUCKOO" is case-insensitive and other words are still typos', () => {
  const game = makeCuckoo(c(6, 2), [0]);
  type(game, 'cuckooo');
  assert.deepEqual(game.key('Enter'), { type: 'typo' });
  type(game, 'CUCKOO');
  assert.equal(game.key('Enter').type, 'cuckoo');
});

test('the cuckoo zone always contains the bird, and the rng picks between zones', () => {
  // From the centre (3,3), bird (6,2) is in "right" and "upRight".
  const picked = [0, 0.99].map((roll) => doCuckoo(makeCuckoo(c(6, 2), [roll])).zone.name);
  assert.deepEqual(picked.sort(), ['right', 'upRight']);
});

test('all clicks and keys are ignored during a cuckoo, then completeCuckoo unlocks', () => {
  const game = makeCuckoo(c(6, 2), [0]);
  doCuckoo(game);
  assert.equal(click(game, c(3, 2)), null);
  game.pointerDown(at(c(3, 3)));
  game.pointerMove(at(c(3, 4)));
  game.pointerUp(at(c(3, 4)));
  assert.deepEqual(game.key('s'), { type: 'none' });
  assert.equal(game.nextStep(), null);
  assert.deepEqual(game.avatarCell, c(3, 3));

  const done = game.completeCuckoo();
  assert.equal(done.zone.name, 'upRight');
  assert.equal(game.state, PlayerState.Idle);
  assert.equal(game.cuckooing, null);
  click(game, c(3, 2)); // can move again
  walkAll(game);
  assert.deepEqual(game.avatarCell, c(3, 2));
});

test('a cuckoo keeps the selected bush', () => {
  const game = makeCuckoo(c(0, 0), [0]);
  walkTo52(game);
  click(game, c(6, 2));
  doCuckoo(game);
  assert.deepEqual(game.selectedBush, c(6, 2));
  game.completeCuckoo();
  assert.deepEqual(game.selectedBush, c(6, 2));
  type(game, 'search');
  assert.equal(game.key('Enter').type, 'search');
});

test('completeCuckoo with no cuckoo running does nothing', () => {
  assert.equal(make().completeCuckoo(), null);
});

// ---- search ----

test('"SEARCH" + Enter on a selected adjacent bush starts a search (case-insensitive)', () => {
  const game = make();
  walkTo52(game);
  click(game, c(6, 2));
  type(game, 'SEARCH');
  assert.deepEqual(game.key('Enter'), { type: 'search', bush: c(6, 2) });
  assert.equal(game.state, PlayerState.ActionBusy);
  assert.deepEqual(game.searchingBush, c(6, 2));
  assert.equal(game.selectedBush, null);
});

test('typing then selecting then Enter also searches', () => {
  const game = make();
  walkTo52(game);
  type(game, 'search');
  click(game, c(6, 2));
  assert.equal(game.key('Enter').type, 'search');
});

test('all clicks and keys are ignored during a search', () => {
  const game = make();
  walkTo52(game);
  click(game, c(6, 2));
  type(game, 'search');
  game.key('Enter');
  assert.equal(click(game, c(5, 1)), null); // no stop, no step
  click(game, c(6, 2), 2);
  game.pointerDown(at(c(5, 2)));
  game.pointerMove(at(c(5, 3)));
  game.pointerUp(at(c(5, 3)));
  assert.deepEqual(game.key('s'), { type: 'none' });
  assert.equal(game.nextStep(), null);
  assert.equal(game.state, PlayerState.ActionBusy);
  assert.deepEqual(game.avatarCell, c(5, 2));
  assert.equal(game.chatText, '');
});

test('searching the wrong bush returns to Idle with no win', () => {
  const game = make(c(0, 0));
  walkTo52(game);
  click(game, c(6, 2));
  type(game, 'search');
  game.key('Enter');
  assert.deepEqual(game.completeSearch(), { found: false });
  assert.equal(game.won, false);
  assert.equal(game.state, PlayerState.Idle);
  assert.equal(game.searchingBush, null);
  assert.equal(game.selectedBush, null);
  click(game, c(5, 3)); // can move again
  walkAll(game);
  assert.deepEqual(game.avatarCell, c(5, 3));
});

test('searching the bird bush wins, then all input is frozen', () => {
  const game = make(c(6, 2));
  walkTo52(game);
  click(game, c(6, 2));
  type(game, 'search');
  game.key('Enter');
  assert.deepEqual(game.completeSearch(), { found: true });
  assert.equal(game.won, true);
  assert.deepEqual(game.key('s'), { type: 'none' });
  click(game, c(5, 3));
  assert.equal(game.nextStep(), null);
  click(game, c(6, 2));
  assert.equal(game.selectedBush, null);
});

test('completeSearch with no search running does nothing', () => {
  assert.equal(make().completeSearch(), null);
});
