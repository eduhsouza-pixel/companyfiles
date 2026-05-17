import test from 'node:test';
import assert from 'node:assert/strict';

import { parseMaze } from '../src/maze.js';
import {
  DIRECTIONS,
  createGhost,
  createPacman,
  stepEntity,
} from '../src/entities.js';

// 7-wide so wrapping at the tunnel row is testable
const FIXTURE = [
  '#######',
  '#.....#',
  '#.###.#',
  '   P   ',
  '#.###.#',
  '#.....#',
  '#######',
];

test('stepEntity with NONE direction does not move', () => {
  const { grid, pacmanSpawn } = parseMaze(FIXTURE);
  const pac = createPacman(pacmanSpawn);
  const next = stepEntity(grid, pac, DIRECTIONS.NONE);
  assert.equal(next.x, pacmanSpawn.x);
  assert.equal(next.y, pacmanSpawn.y);
});

test('stepEntity into a wall does not move and keeps current dir', () => {
  const { grid } = parseMaze(FIXTURE);
  // place pacman at (1,1) - to its left is wall (0,1)
  const pac = { ...createPacman({ x: 1, y: 1 }), dir: DIRECTIONS.LEFT };
  const next = stepEntity(grid, pac, DIRECTIONS.NONE);
  assert.equal(next.x, 1);
  assert.equal(next.y, 1);
  assert.deepEqual(next.dir, DIRECTIONS.LEFT);
});

test('stepEntity adopts desiredDir when the path is open', () => {
  const { grid, pacmanSpawn } = parseMaze(FIXTURE);
  const pac = createPacman(pacmanSpawn);
  const next = stepEntity(grid, pac, DIRECTIONS.LEFT);
  assert.equal(next.x, pacmanSpawn.x - 1);
  assert.equal(next.y, pacmanSpawn.y);
  assert.deepEqual(next.dir, DIRECTIONS.LEFT);
});

test('stepEntity preserves dir when desiredDir leads into a wall', () => {
  const { grid } = parseMaze(FIXTURE);
  const pac = { ...createPacman({ x: 1, y: 1 }), dir: DIRECTIONS.RIGHT };
  // (1,1) has a wall above at (1,0) but the tile below (1,2) is also a wall;
  // moving right is open
  const next = stepEntity(grid, pac, DIRECTIONS.UP);
  assert.equal(next.x, 2);
  assert.equal(next.y, 1);
  assert.deepEqual(next.dir, DIRECTIONS.RIGHT);
});

test('horizontal step at the tunnel edge wraps via wrapX', () => {
  const { grid } = parseMaze(FIXTURE);
  // tunnel row is y=3, the row '   P   ' (indices 0..6 are all open)
  const pac = { ...createPacman({ x: 0, y: 3 }), dir: DIRECTIONS.LEFT };
  const next = stepEntity(grid, pac, DIRECTIONS.NONE);
  assert.equal(next.x, 6);
  assert.equal(next.y, 3);

  const pac2 = { ...createPacman({ x: 6, y: 3 }), dir: DIRECTIONS.RIGHT };
  const next2 = stepEntity(grid, pac2, DIRECTIONS.NONE);
  assert.equal(next2.x, 0);
  assert.equal(next2.y, 3);
});

test('ghost stepEntity refuses to reverse direction unless forceReverse is set', () => {
  const { grid } = parseMaze(FIXTURE);
  const ghost = {
    ...createGhost({ x: 2, y: 1, name: 'blinky', color: '#f00', scatterTarget: { x: 0, y: 0 } }),
    dir: DIRECTIONS.RIGHT,
  };
  // try to reverse without forceReverse -> ghost keeps moving right
  const a = stepEntity(grid, ghost, DIRECTIONS.LEFT);
  assert.equal(a.x, 3);
  assert.equal(a.y, 1);
  assert.deepEqual(a.dir, DIRECTIONS.RIGHT);

  // with forceReverse -> ghost adopts LEFT and the flag is consumed
  const ghost2 = { ...ghost, forceReverse: true };
  const b = stepEntity(grid, ghost2, DIRECTIONS.LEFT);
  assert.equal(b.x, 1);
  assert.equal(b.y, 1);
  assert.deepEqual(b.dir, DIRECTIONS.LEFT);
  assert.equal(b.forceReverse, false);
});

test('stepEntity does not mutate the input entity', () => {
  const { grid, pacmanSpawn } = parseMaze(FIXTURE);
  const pac = createPacman(pacmanSpawn);
  const before = { ...pac };
  stepEntity(grid, pac, DIRECTIONS.LEFT);
  assert.deepEqual(pac, before);
});
