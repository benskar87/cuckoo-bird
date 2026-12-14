// Pure Milestone 1 movement rules: turns pointer events into drag paths,
// single steps, and stop requests, gated by the player state.
//
// Pointer positions are points in grid units (1 = one square, (0,0) = top-left
// corner of the board); the scene converts pixels to these. The controller
// traces the segment between consecutive pointer samples so fast drags follow
// every square the pointer actually passed over.

import { DRAG_CORNER_TOLERANCE } from '../config.js';
import { isAdjacent, sameCell } from './grid.js';
import { cellsAlongSegment, pointToCell } from './gridTraversal.js';
import { createPath, extendPath, pathSteps } from './pathBuilder.js';
import { createPlayerState, PlayerState } from './playerState.js';
import { createWalker } from './walker.js';

const Gesture = Object.freeze({
  None: 'None',
  Drag: 'Drag', // pressed on the avatar's square
  Click: 'Click', // pressed on an adjacent open square
  Ignored: 'Ignored', // press that must do nothing until release (stop-click, invalid press)
});

// `player` lets a parent controller share one central player state (D-04).
export function createMovementController(
  grid,
  { cornerTolerance = DRAG_CORNER_TOLERANCE, player = createPlayerState() } = {},
) {
  const walker = createWalker(grid.start);
  let gesture = Gesture.None;
  let path = null;
  let pressCell = null;
  let lastPoint = null;

  function beginWalk(steps) {
    if (steps.length === 0) return false;
    if (!player.transition(PlayerState.Moving)) return false;
    walker.begin(steps);
    return true;
  }

  function reset() {
    gesture = Gesture.None;
    path = null;
    pressCell = null;
    lastPoint = null;
  }

  function finishDrag() {
    const steps = path ? pathSteps(path) : [];
    reset();
    return beginWalk(steps);
  }

  return {
    get state() {
      return player.current;
    },
    get avatarCell() {
      return walker.position;
    },
    // Active drag preview (steps exclude the avatar square), or null.
    get preview() {
      return path ? { steps: pathSteps(path), stopped: path.stopped, stopReason: path.stopReason } : null;
    },

    // Returns 'stop' if this press requested the avatar to stop, otherwise null.
    pointerDown(point, button = 0) {
      reset();
      if (player.is(PlayerState.Moving)) {
        walker.stop();
        gesture = Gesture.Ignored;
        return 'stop';
      }
      if (!player.is(PlayerState.Idle) || button !== 0) {
        gesture = Gesture.Ignored;
        return null;
      }
      const cell = pointToCell(point);
      const avatar = walker.position;
      if (sameCell(cell, avatar)) {
        gesture = Gesture.Drag;
        path = createPath(avatar);
        lastPoint = { ...point };
      } else if (isAdjacent(cell, avatar) && grid.isWalkable(cell)) {
        gesture = Gesture.Click;
        pressCell = cell;
      } else {
        gesture = Gesture.Ignored;
      }
      return null;
    },

    // Returns the squares the pointer passed over in this move (for debug logging).
    pointerMove(point) {
      if (gesture !== Gesture.Drag) return [];
      const crossed = cellsAlongSegment(lastPoint, point, cornerTolerance);
      lastPoint = { ...point };
      // Feed every square, even after a stop: crossing back onto a path square
      // later in the same move truncates the path and lets it grow again.
      for (const cell of crossed) path = extendPath(path, cell, grid);
      return crossed;
    },

    // Returns true if a walk started.
    pointerUp(point) {
      if (gesture === Gesture.Drag) return finishDrag();
      if (gesture === Gesture.Click) {
        const step = pressCell;
        reset();
        return point && sameCell(pointToCell(point), step) ? beginWalk([step]) : false;
      }
      reset();
      return false;
    },

    // Pointer left the canvas: a drag ends as if released; a click is cancelled.
    pointerLeave() {
      if (gesture === Gesture.Drag) return finishDrag();
      reset();
      return false;
    },

    // Next square to animate toward, or null when the walk is over (back to Idle).
    nextStep() {
      const target = walker.nextStep();
      if (!target && player.is(PlayerState.Moving)) player.transition(PlayerState.Idle);
      return target;
    },

    arriveStep() {
      walker.arrive();
    },

    // Drop any drag preview or pending click (e.g. typing started mid-press).
    cancelGesture() {
      reset();
      gesture = Gesture.Ignored;
    },
  };
}
