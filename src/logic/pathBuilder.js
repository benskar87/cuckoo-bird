// Pure drag-path builder. A path is { cells: [origin, ...steps], stopped, stopReason }.
// All functions return a new path object; inputs are never mutated.

import { sameCell } from './grid.js';

export const StopReason = Object.freeze({
  Diagonal: 'diagonal', // cut a corner where both side squares are blocked
  Bush: 'bush',
  Edge: 'edge',
});

export function createPath(origin) {
  return { cells: [{ ...origin }], stopped: false, stopReason: null };
}

export const pathSteps = (path) => path.cells.slice(1);

const stop = (cells, stopReason) => ({ cells, stopped: true, stopReason });
const open = (cells) => ({ cells, stopped: false, stopReason: null });
const indexIn = (cells, cell) => cells.findIndex((c) => sameCell(c, cell));

// The two orthogonal squares that connect `tail` to its diagonal neighbour
// `target`, in preference order: first the one that keeps the direction of
// the last step (horizontal first when there is no last step yet).
function cornerBridges(cells, target) {
  const tail = cells[cells.length - 1];
  const prev = cells.length >= 2 ? cells[cells.length - 2] : null;
  const horizontal = { x: target.x, y: tail.y };
  const vertical = { x: tail.x, y: target.y };
  const lastStepVertical = prev !== null && prev.x === tail.x;
  return lastStepVertical ? [vertical, horizontal] : [horizontal, vertical];
}

// Update the path for a square under the pointer.
// - Square already in the path (any of them, including the origin):
//     truncate the path to that square and clear any stop, so it can grow again.
// - Otherwise, if the path is stopped: ignored.
// - Same row/column as the tail (including fast skips): walk one square at a time:
//     square already in path -> truncate to it
//     off-grid / bush        -> path stops growing (squares so far are kept)
//     otherwise              -> append
// - Diagonal neighbour of the tail (pointer cut a corner): staircase around the
//   corner through an open side square (see cornerBridges); if both side squares
//   are bushes or off-grid, the path stops growing.
// - Any other angled jump: path stops growing. (Pointer input never produces
//   these: the controller feeds one square at a time via cellsAlongSegment.)
export function extendPath(path, target, grid) {
  const hit = indexIn(path.cells, target);
  if (hit !== -1) {
    if (hit === path.cells.length - 1 && !path.stopped) return path;
    return open(path.cells.slice(0, hit + 1));
  }
  if (path.stopped) return path;

  const cells = path.cells.slice();
  const tail = cells[cells.length - 1];
  if (tail.x !== target.x && tail.y !== target.y) {
    const isCorner = Math.abs(target.x - tail.x) === 1 && Math.abs(target.y - tail.y) === 1;
    const bridge = isCorner && cornerBridges(cells, target).find((b) => grid.isWalkable(b));
    if (!bridge) return stop(cells, StopReason.Diagonal);
    return extendPath(extendPath(path, bridge, grid), target, grid);
  }

  const dx = Math.sign(target.x - tail.x);
  const dy = Math.sign(target.y - tail.y);
  let cur = tail;

  while (!sameCell(cur, target)) {
    const next = { x: cur.x + dx, y: cur.y + dy };
    const idx = indexIn(cells, next);

    if (idx !== -1) {
      cells.length = idx + 1;
    } else if (!grid.inBounds(next)) {
      return stop(cells, StopReason.Edge);
    } else if (grid.isBush(next)) {
      return stop(cells, StopReason.Bush);
    } else {
      cells.push(next);
    }
    cur = next;
  }
  return open(cells);
}
