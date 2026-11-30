// Pure grid traversal for pointer movement.
//
// Browsers report pointer positions at intervals, so a fast drag can jump
// several squares (and change both row and column) between two events.
// Rather than treating that jump as a diagonal step, we trace the straight
// segment between the two samples and return every square it passes over.
//
// Points are in grid units (1 = one square); the square of a point is
// (floor(x), floor(y)).

export const pointToCell = (p) => ({ x: Math.floor(p.x), y: Math.floor(p.y) });

// Squares entered by the segment a -> b, in order, excluding a's own square.
// Consecutive squares are orthogonal neighbours, except when the segment
// crosses a column line and a row line within `cornerTolerance` (grid units
// of travel) of each other: that is passing through a corner, and it is
// returned as a single diagonal step.
export function cellsAlongSegment(a, b, cornerTolerance = 0) {
  const cells = [];
  let cx = Math.floor(a.x);
  let cy = Math.floor(a.y);
  const ex = Math.floor(b.x);
  const ey = Math.floor(b.y);
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = Math.hypot(dx, dy);
  if (length === 0) return cells;

  const stepX = Math.sign(dx);
  const stepY = Math.sign(dy);
  // Fraction of the segment (t in [0,1]) at which the next column/row line is crossed.
  let tMaxX = stepX > 0 ? (cx + 1 - a.x) / dx : stepX < 0 ? (cx - a.x) / dx : Infinity;
  let tMaxY = stepY > 0 ? (cy + 1 - a.y) / dy : stepY < 0 ? (cy - a.y) / dy : Infinity;
  const tDeltaX = stepX ? 1 / Math.abs(dx) : Infinity;
  const tDeltaY = stepY ? 1 / Math.abs(dy) : Infinity;
  const tolT = cornerTolerance / length;

  while (cx !== ex || cy !== ey) {
    if (Math.min(tMaxX, tMaxY) > 1) break; // float safety: segment already ended
    if (tMaxX <= 1 && tMaxY <= 1 && Math.abs(tMaxX - tMaxY) <= tolT) {
      cx += stepX;
      cy += stepY;
      tMaxX += tDeltaX;
      tMaxY += tDeltaY;
    } else if (tMaxX < tMaxY) {
      cx += stepX;
      tMaxX += tDeltaX;
    } else {
      cy += stepY;
      tMaxY += tDeltaY;
    }
    cells.push({ x: cx, y: cy });
  }
  return cells;
}
