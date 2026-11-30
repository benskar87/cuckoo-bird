// Pure step-by-step walker. The renderer animates one step at a time:
//   const target = walker.nextStep(); ...animate... walker.arrive();
// stop() clears the queue so the walk ends at the square currently being entered
// (or immediately, if no step is in flight).

import { sameCell } from './grid.js';

export function createWalker(position) {
  let pos = { ...position };
  let target = null;
  let queue = [];

  return {
    get position() {
      return { ...pos };
    },
    get target() {
      return target ? { ...target } : null;
    },
    get isWalking() {
      return target !== null || queue.length > 0;
    },
    begin(steps) {
      queue = steps.map((s) => ({ ...s }));
    },
    nextStep() {
      if (target) throw new Error('nextStep() called while a step is in flight');
      target = queue.shift() ?? null;
      return target ? { ...target } : null;
    },
    arrive() {
      if (!target) throw new Error('arrive() called with no step in flight');
      pos = target;
      target = null;
    },
    stop() {
      queue = [];
    },
    isAt: (cell) => sameCell(pos, cell),
  };
}
