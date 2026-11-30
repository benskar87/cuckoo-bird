// Pure grid logic: layout parsing, bounds, collisions, adjacency, reachability.
// Cells are plain { x, y } objects; x = column, y = row, (0,0) = top-left.

export const cellKey = (cell) => `${cell.x},${cell.y}`;
export const sameCell = (a, b) => a.x === b.x && a.y === b.y;
export const isAdjacent = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1;

const NEIGHBOR_OFFSETS = [
  { x: 0, y: -1 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
  { x: 1, y: 0 },
];

export function parseLayout(rows) {
  const height = rows.length;
  const width = rows[0].length;
  const bushes = [];
  let start = null;

  rows.forEach((row, y) => {
    if (row.length !== width) throw new Error(`Layout row ${y} has wrong width`);
    [...row].forEach((ch, x) => {
      if (ch === 'B') bushes.push({ x, y });
      else if (ch === 'A') start = { x, y };
      else if (ch !== '.') throw new Error(`Unknown layout char "${ch}" at ${x},${y}`);
    });
  });
  if (!start) throw new Error('Layout has no avatar start (A)');

  return createGrid(width, height, bushes, start);
}

export function createGrid(width, height, bushes, start) {
  const bushKeys = new Set(bushes.map(cellKey));
  const grid = {
    width,
    height,
    bushes,
    start,
    inBounds: (c) => c.x >= 0 && c.y >= 0 && c.x < width && c.y < height,
    isBush: (c) => bushKeys.has(cellKey(c)),
    isWalkable: (c) => grid.inBounds(c) && !grid.isBush(c),
    neighbors: (c) => NEIGHBOR_OFFSETS.map((d) => ({ x: c.x + d.x, y: c.y + d.y })).filter(grid.inBounds),
  };
  return grid;
}

// All walkable cells reachable from `from` using 4-way steps.
export function reachableCells(grid, from) {
  const seen = new Set([cellKey(from)]);
  const queue = [from];
  while (queue.length) {
    const cur = queue.shift();
    for (const n of grid.neighbors(cur)) {
      const k = cellKey(n);
      if (!seen.has(k) && grid.isWalkable(n)) {
        seen.add(k);
        queue.push(n);
      }
    }
  }
  return seen;
}

// Bushes with no reachable open neighbour (should be empty for a valid level).
export function findUnreachableBushes(grid) {
  const reachable = reachableCells(grid, grid.start);
  return grid.bushes.filter((b) => !grid.neighbors(b).some((n) => reachable.has(cellKey(n))));
}

// Bushes that touch another bush orthogonally or diagonally.
export function findTouchingBushes(grid) {
  return grid.bushes.filter((a) =>
    grid.bushes.some((b) => !sameCell(a, b) && Math.abs(a.x - b.x) <= 1 && Math.abs(a.y - b.y) <= 1),
  );
}
