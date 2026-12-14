// Pure game rules: one central player state shared by movement, bush
// selection, chat typing, and the search and cuckoo actions.
//
// The scene forwards pointer and key events here and animates what it is told.
// Action timing is driven by the scene: an action starts on Enter, and the scene
// calls completeSearch() / completeCuckoo() once its animation ends.

import { CUCKOO_WORD, SEARCH_WORD } from '../config.js';
import { pickBirdBush } from './bird.js';
import { createChatInput } from './chatInput.js';
import { pickCuckooZone } from './cuckoo.js';
import { isAdjacent, sameCell } from './grid.js';
import { pointToCell } from './gridTraversal.js';
import { createMovementController } from './movementController.js';
import { createPlayerState, PlayerState } from './playerState.js';

const Owner = Object.freeze({
  None: 'None',
  Movement: 'Movement', // press handled by the movement controller
  Bush: 'Bush', // press on an adjacent bush (selection on release)
  Ignored: 'Ignored',
});

export function createGameController(grid, { rng = Math.random, cornerTolerance } = {}) {
  const player = createPlayerState();
  const movement = createMovementController(grid, { cornerTolerance, player });
  const chat = createChatInput();
  const bird = pickBirdBush(grid.bushes, rng);

  let owner = Owner.None;
  let bushPress = null;
  let selected = null;
  let search = null; // { bush, found } while ActionBusy
  let cuckoo = null; // { zone } while ActionBusy
  let won = false;

  const canSelect = () => player.is(PlayerState.Idle) || player.is(PlayerState.Typing);
  const isAdjacentBush = (cell) => grid.isBush(cell) && isAdjacent(cell, movement.avatarCell);

  function walkStarted(started) {
    if (started) selected = null; // moving away cancels the bush selection
    return started;
  }

  return {
    get state() {
      return player.current;
    },
    get avatarCell() {
      return movement.avatarCell;
    },
    get preview() {
      return movement.preview;
    },
    get selectedBush() {
      return selected ? { ...selected } : null;
    },
    get chatText() {
      return chat.text;
    },
    get birdBush() {
      return { ...bird };
    },
    // Bush being searched, or null.
    get searchingBush() {
      return search ? { ...search.bush } : null;
    },
    // Zone the running cuckoo will show, or null.
    get cuckooing() {
      return cuckoo ? { ...cuckoo.zone } : null;
    },
    get won() {
      return won;
    },

    // Returns 'stop' if this press stopped the walking avatar, otherwise null.
    pointerDown(point, button = 0) {
      bushPress = null;
      if (won || player.is(PlayerState.ActionBusy)) {
        owner = Owner.Ignored;
        return null;
      }
      const cell = pointToCell(point);
      if (button === 0 && canSelect() && isAdjacentBush(cell)) {
        owner = Owner.Bush;
        bushPress = cell;
        return null;
      }
      if (player.is(PlayerState.Typing)) {
        owner = Owner.Ignored; // no moving while typing
        return null;
      }
      owner = Owner.Movement;
      return movement.pointerDown(point, button);
    },

    pointerMove(point) {
      return owner === Owner.Movement ? movement.pointerMove(point) : [];
    },

    // Returns true if a walk started.
    pointerUp(point) {
      const was = owner;
      owner = Owner.None;
      if (was === Owner.Movement) return walkStarted(movement.pointerUp(point));
      if (was === Owner.Bush && point && sameCell(pointToCell(point), bushPress) && canSelect()) {
        selected = bushPress;
      }
      bushPress = null;
      return false;
    },

    pointerLeave() {
      const was = owner;
      owner = Owner.None;
      bushPress = null;
      return was === Owner.Movement ? walkStarted(movement.pointerLeave()) : false;
    },

    nextStep() {
      return movement.nextStep();
    },

    arriveStep() {
      movement.arriveStep();
    },

    // Returns what the scene should show:
    //   { type: 'none' } | { type: 'text' } | { type: 'typo' } | { type: 'search', bush }
    //   | { type: 'cuckoo', zone }
    key(key) {
      if (won || !canSelect()) return { type: 'none' }; // dropped while Moving / ActionBusy
      const result = chat.handleKey(key);

      if (result.type === 'changed') {
        if (player.is(PlayerState.Idle)) {
          player.transition(PlayerState.Typing);
          if (owner === Owner.Movement) {
            movement.cancelGesture(); // typing wins over a half-made drag or click
            owner = Owner.Ignored;
          }
        }
        return { type: 'text' };
      }
      if (result.type === 'emptied') {
        player.transition(PlayerState.Idle);
        return { type: 'text' };
      }
      if (result.type === 'submit') {
        if (result.word === SEARCH_WORD && selected && isAdjacentBush(selected)) {
          player.transition(PlayerState.ActionBusy);
          search = { bush: selected, found: sameCell(selected, bird) };
          selected = null;
          return { type: 'search', bush: { ...search.bush } };
        }
        if (result.word === CUCKOO_WORD) {
          // No bush needed; any selection is kept since the avatar stays put.
          player.transition(PlayerState.ActionBusy);
          cuckoo = { zone: pickCuckooZone(movement.avatarCell, bird, rng) };
          return { type: 'cuckoo', zone: { ...cuckoo.zone } };
        }
        player.transition(PlayerState.Idle);
        return { type: 'typo' };
      }
      return { type: 'none' };
    },

    // Ends the search. Returns { found } or null if no search was running.
    completeSearch() {
      if (!search) return null;
      const { found } = search;
      search = null;
      player.transition(PlayerState.Idle);
      if (found) won = true;
      return { found };
    },

    // Ends the cuckoo. Returns { zone } or null if no cuckoo was running.
    completeCuckoo() {
      if (!cuckoo) return null;
      const { zone } = cuckoo;
      cuckoo = null;
      player.transition(PlayerState.Idle);
      return { zone: { ...zone } };
    },
  };
}
