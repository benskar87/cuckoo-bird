// Pure "cuckoo" hint rules (D-07, 8-zone version).
//
// Eight 90° cone zones point from the avatar, centred every 45° (up, upRight,
// right, ...). Neighbouring zones overlap by half, so every bird lies in 2 zones
// (3 when it is in line with the avatar or on an exact diagonal: cone edges
// count as inside). The hint shows one of those zones at random, so the bird
// can be anywhere inside the shown cone.
//
// Cells are { x, y } with y growing downward.

export const CUCKOO_ZONES = Object.freeze([
  { name: 'up', dx: 0, dy: -1 },
  { name: 'upRight', dx: 1, dy: -1 },
  { name: 'right', dx: 1, dy: 0 },
  { name: 'downRight', dx: 1, dy: 1 },
  { name: 'down', dx: 0, dy: 1 },
  { name: 'downLeft', dx: -1, dy: 1 },
  { name: 'left', dx: -1, dy: 0 },
  { name: 'upLeft', dx: -1, dy: -1 },
]);

// True if offset (dx, dy) is within 45° of the zone's centre line, edges included.
// Exact integer tests, no angles:
//   axis zone (e.g. right):        along >= |across|
//   diagonal zone (e.g. upRight):  both components point the zone's way (or are 0)
export function zoneContains(zone, dx, dy) {
  if (zone.dx === 0) return dy * zone.dy >= Math.abs(dx);
  if (zone.dy === 0) return dx * zone.dx >= Math.abs(dy);
  return dx * zone.dx >= 0 && dy * zone.dy >= 0;
}

// Zones (in CUCKOO_ZONES order) that contain the bird as seen from the avatar.
export function zonesContaining(avatar, bird) {
  const dx = bird.x - avatar.x;
  const dy = bird.y - avatar.y;
  if (dx === 0 && dy === 0) throw new Error('Avatar and bird share a cell');
  return CUCKOO_ZONES.filter((z) => zoneContains(z, dx, dy));
}

// Picks one containing zone uniformly at random. rng() returns [0, 1).
export function pickCuckooZone(avatar, bird, rng = Math.random) {
  const zones = zonesContaining(avatar, bird);
  const i = Math.min(Math.floor(rng() * zones.length), zones.length - 1);
  return zones[i];
}

// Outline of the cone to draw: a sector from `origin` along `zone`, `halfAngleDeg`
// either side, clipped to `bounds` { minX, minY, maxX, maxY }. Same units as the
// inputs (grid units in the game). Returns a convex polygon as [{ x, y }, ...].
export function coneOutline(origin, zone, halfAngleDeg, bounds, arcPoints = 16) {
  const radius = Math.hypot(bounds.maxX - bounds.minX, bounds.maxY - bounds.minY) * 2;
  const centre = Math.atan2(zone.dy, zone.dx);
  const half = (halfAngleDeg * Math.PI) / 180;
  const poly = [{ x: origin.x, y: origin.y }];
  for (let i = 0; i <= arcPoints; i++) {
    const a = centre - half + (2 * half * i) / arcPoints;
    poly.push({ x: origin.x + radius * Math.cos(a), y: origin.y + radius * Math.sin(a) });
  }
  return clipToRect(poly, bounds);
}

// Sutherland–Hodgman clip of a polygon against an axis-aligned rectangle.
function clipToRect(poly, { minX, minY, maxX, maxY }) {
  const edges = [
    { inside: (p) => p.x >= minX, cut: (a, b) => lerpAt(a, b, 'x', minX) },
    { inside: (p) => p.x <= maxX, cut: (a, b) => lerpAt(a, b, 'x', maxX) },
    { inside: (p) => p.y >= minY, cut: (a, b) => lerpAt(a, b, 'y', minY) },
    { inside: (p) => p.y <= maxY, cut: (a, b) => lerpAt(a, b, 'y', maxY) },
  ];
  let out = poly;
  for (const edge of edges) {
    const input = out;
    out = [];
    for (let i = 0; i < input.length; i++) {
      const cur = input[i];
      const prev = input[(i + input.length - 1) % input.length];
      if (edge.inside(cur)) {
        if (!edge.inside(prev)) out.push(edge.cut(prev, cur));
        out.push(cur);
      } else if (edge.inside(prev)) {
        out.push(edge.cut(prev, cur));
      }
    }
  }
  return out;
}

function lerpAt(a, b, axis, value) {
  const t = (value - a[axis]) / (b[axis] - a[axis]);
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}
