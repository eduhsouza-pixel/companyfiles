import test from 'node:test';
import assert from 'node:assert/strict';

import { TILE, parseMaze } from '../src/maze.js';
import {
  countPellets,
  eatPellet,
  inBounds,
  isPellet,
  isPowerPellet,
  isWall,
  wrapX,
} from '../src/grid.js';

const FIXTURE = [
  '#####',
  '#.o.#',
  '#.P.#',
  '#.G.#',
  '#####',
];

test('parseMaze rejects ragged layouts', () => {
  const ragged = ['####', '###', '####'];
  assert.throws(() => parseMaze(ragged), /ragged/);
});

test('parseMaze counts pellets and power pellets correctly', () => {
  const parsed = parseMaze(FIXTURE);
  assert.equal(parsed.width, 5);
  assert.equal(parsed.height, 5);
  // 6 dots (.) and 1 power (o) = 7 total pellets
  assert.equal(parsed.totalPellets, 7);
  assert.deepEqual(parsed.pacmanSpawn, { x: 2, y: 2 });
  assert.deepEqual(parsed.ghostSpawns, [{ x: 2, y: 3 }]);
});

test('parseMaze replaces spawn markers with empty tiles', () => {
  const parsed = parseMaze(FIXTURE);
  assert.equal(parsed.grid[2][2], TILE.EMPTY);
  assert.equal(parsed.grid[3][2], TILE.EMPTY);
});

test('isWall, isPellet, isPowerPellet identify each tile type', () => {
  const { grid } = parseMaze(FIXTURE);
  assert.equal(isWall(grid, 0, 0), true);
  assert.equal(isWall(grid, 1, 1), false);
  assert.equal(isPellet(grid, 1, 1), true);
  assert.equal(isPellet(grid, 2, 1), false); // power pellet, not regular
  assert.equal(isPowerPellet(grid, 2, 1), true);
  assert.equal(isPowerPellet(grid, 1, 1), false);
});

test('eatPellet returns a new grid with the tile cleared and reports the kind', () => {
  const { grid } = parseMaze(FIXTURE);
  const before = grid[1][1];
  const r1 = eatPellet(grid, 1, 1);
  assert.equal(r1.eaten, 'pellet');
  assert.equal(r1.grid[1][1], TILE.EMPTY);
  // original grid unchanged
  assert.equal(grid[1][1], before);
  assert.notEqual(r1.grid, grid);

  const r2 = eatPellet(grid, 2, 1);
  assert.equal(r2.eaten, 'power');
  assert.equal(r2.grid[1][2], TILE.EMPTY);
  assert.equal(grid[1][2], TILE.POWER);
});

test('eatPellet on an empty tile reports null and changes nothing', () => {
  const { grid } = parseMaze(FIXTURE);
  const r = eatPellet(grid, 2, 2); // pacman spawn was replaced with EMPTY
  assert.equal(r.eaten, null);
  assert.equal(r.grid, grid);
});

test('eatPellet on a wall reports null', () => {
  const { grid } = parseMaze(FIXTURE);
  const r = eatPellet(grid, 0, 0);
  assert.equal(r.eaten, null);
});

test('countPellets counts both regular and power pellets', () => {
  const { grid } = parseMaze(FIXTURE);
  assert.equal(countPellets(grid), 7);
  const r = eatPellet(grid, 1, 1);
  assert.equal(countPellets(r.grid), 6);
  assert.equal(countPellets(grid), 7);
});

test('wrapX wraps left and right edges and is a no-op in the middle', () => {
  const { grid } = parseMaze(FIXTURE);
  assert.equal(wrapX(grid, -1), 4);
  assert.equal(wrapX(grid, 5), 0);
  assert.equal(wrapX(grid, 2), 2);
});

test('inBounds rejects negative and overflowing coords; vertical does not wrap', () => {
  const { grid } = parseMaze(FIXTURE);
  assert.equal(inBounds(grid, 0, 0), true);
  assert.equal(inBounds(grid, -1, 0), false);
  assert.equal(inBounds(grid, 5, 0), false);
  assert.equal(inBounds(grid, 0, -1), false);
  assert.equal(inBounds(grid, 0, 5), false);
});
