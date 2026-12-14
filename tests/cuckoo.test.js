import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LEVEL_1_LAYOUT } from '../src/config.js';
import { parseLayout, reachableCells } from '../src/logic/grid.js';
import { CUCKOO_ZONES, coneOutline, pickCuckooZone, zoneContains, zonesContaining } from '../src/logic/cuckoo.js';

const c = (x, y) => ({ x, y });
const names = (zones) => zones.map((z) => z.name);
const zone = (name) => CUCKOO_ZONES.find((z) => z.name === name);
const grid = parseLayout(LEVEL_1_LAYOUT);

// Angle in degrees between offset (dx, dy) and the zone's centre line.
function angleFromCentre(z, dx, dy) {
  const a = Math.atan2(dy, dx) - Math.atan2(z.dy, z.dx);
  const wrapped = Math.abs(((a + 3 * Math.PI) % (2 * Math.PI)) - Math.PI);
  return (wrapped * 180) / Math.PI;
}

test('zones are 8 directions, 45° apart, clockwise from up', () => {
  assert.deepEqual(names(CUCKOO_ZONES), [
    'up', 'upRight', 'right', 'downRight', 'down', 'downLeft', 'left', 'upLeft',
  ]);
  CUCKOO_ZONES.forEach((z, i) => {
    const next = CUCKOO_ZONES[(i + 1) % 8];
    assert.ok(Math.abs(angleFromCentre(z, next.dx, next.dy) - 45) < 1e-9);
  });
});

test('integer zone test matches "within 45° of the centre, edges included"', () => {
  for (let dx = -6; dx <= 6; dx++) {
    for (let dy = -6; dy <= 6; dy++) {
      if (!dx && !dy) continue;
      for (const z of CUCKOO_ZONES) {
        assert.equal(zoneContains(z, dx, dy), angleFromCentre(z, dx, dy) <= 45 + 1e-9, `${z.name} ${dx},${dy}`);
      }
    }
  }
});

test('in line with the avatar: 3 zones, the centred one plus both neighbours', () => {
  const a = c(3, 3);
  assert.deepEqual(names(zonesContaining(a, c(3, 0))), ['up', 'upRight', 'upLeft']);
  assert.deepEqual(names(zonesContaining(a, c(6, 3))), ['upRight', 'right', 'downRight']);
  assert.deepEqual(names(zonesContaining(a, c(3, 5))), ['downRight', 'down', 'downLeft']);
  assert.deepEqual(names(zonesContaining(a, c(0, 3))), ['downLeft', 'left', 'upLeft']);
});

test('exact diagonal: 3 zones, the diagonal plus both axis zones', () => {
  const a = c(3, 3);
  assert.deepEqual(names(zonesContaining(a, c(6, 0))), ['up', 'upRight', 'right']);
  assert.deepEqual(names(zonesContaining(a, c(1, 5))), ['down', 'downLeft', 'left']);
});

test('off-angle: exactly 2 neighbouring zones', () => {
  const a = c(3, 3);
  assert.deepEqual(names(zonesContaining(a, c(4, 0))), ['up', 'upRight']); // steep
  assert.deepEqual(names(zonesContaining(a, c(6, 2))), ['upRight', 'right']); // shallow
  assert.deepEqual(names(zonesContaining(a, c(0, 4))), ['downLeft', 'left']);
  assert.deepEqual(names(zonesContaining(a, c(2, 6))), ['down', 'downLeft']);
});

test('accurate from every side: every reachable square, every Level 1 bush', () => {
  const squares = [...reachableCells(grid, grid.start)].map((k) => {
    const [x, y] = k.split(',').map(Number);
    return c(x, y);
  });
  for (const avatar of squares) {
    for (const bird of grid.bushes) {
      const zones = zonesContaining(avatar, bird);
      const dx = bird.x - avatar.x;
      const dy = bird.y - avatar.y;
      const inLine = dx === 0 || dy === 0 || Math.abs(dx) === Math.abs(dy);
      assert.equal(zones.length, inLine ? 3 : 2, `${avatar.x},${avatar.y} -> ${bird.x},${bird.y}`);
      for (const z of zones) assert.ok(angleFromCentre(z, dx, dy) <= 45 + 1e-9);
      // Zones that are left out really do not contain the bird.
      for (const z of CUCKOO_ZONES.filter((z) => !zones.includes(z))) {
        assert.ok(angleFromCentre(z, dx, dy) > 45);
      }
    }
  }
});

test('the rng picks each candidate zone', () => {
  const a = c(3, 3);
  const b = c(3, 0); // up, upRight, upLeft
  assert.equal(pickCuckooZone(a, b, () => 0).name, 'up');
  assert.equal(pickCuckooZone(a, b, () => 0.5).name, 'upRight');
  assert.equal(pickCuckooZone(a, b, () => 0.99).name, 'upLeft');
});

test('avatar on the bird square is an error', () => {
  assert.throws(() => zonesContaining(c(1, 1), c(1, 1)));
});

test('cone outline stays inside the board and opens toward the zone', () => {
  const bounds = { minX: 0, minY: 0, maxX: 7, maxY: 7 };
  for (const origin of [c(3.5, 3.5), c(0.5, 1.5), c(6.5, 5.5)]) {
    for (const z of CUCKOO_ZONES) {
      const poly = coneOutline(origin, z, 50, bounds);
      assert.ok(poly.length >= 3, z.name);
      for (const p of poly) {
        assert.ok(p.x >= -1e-9 && p.x <= 7 + 1e-9 && p.y >= -1e-9 && p.y <= 7 + 1e-9, `${z.name} out of bounds`);
        const dx = p.x - origin.x;
        const dy = p.y - origin.y;
        if (Math.hypot(dx, dy) > 1e-9) assert.ok(angleFromCentre(z, dx, dy) <= 50 + 1e-6, `${z.name} too wide`);
      }
    }
  }
});

test('cone outline from the centre covers the whole far edge', () => {
  const poly = coneOutline(c(3.5, 3.5), zone('up'), 50, { minX: 0, minY: 0, maxX: 7, maxY: 7 });
  const has = (x, y) => poly.some((p) => Math.abs(p.x - x) < 1e-9 && Math.abs(p.y - y) < 1e-9);
  assert.ok(has(0, 0) && has(7, 0));
  assert.ok(has(3.5, 3.5)); // apex at the avatar
});
