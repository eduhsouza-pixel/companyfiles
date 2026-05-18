import test from 'node:test';
import assert from 'node:assert/strict';

import { parseMaze } from '../src/maze.js';
import { DIRECTIONS, createGhost, createPacman } from '../src/entities.js';
import {
  GHOST_MODE_TICKS,
  chooseGhostDirection,
  updateGhostMode,
} from '../src/ghost-ai.js';

// Open square: ghost can move in any of the four directions. The 'P'
// marker satisfies parseMaze; the actual pacman position used in tests
// is set explicitly per test.
const OPEN = [
  '#####',
  '#P..#',
  '#...#',
  '#...#',
  '#####',
];

function seededRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

test('chase mode picks the neighbor that minimizes distance to pacman', () => {
  const { grid } = parseMaze(OPEN);
  const ghost = {
    ...createGhost({ x: 2, y: 2, name: 'blinky', color: '#f00', scatterTarget: { x: 1, y: 1 } }),
  };
  const pacman = { ...createPacman({ x: 3, y: 2 }) };
  const dir = chooseGhostDirection(grid, ghost, pacman, 'chase');
  assert.deepEqual(dir, DIRECTIONS.RIGHT);
});

test('scatter mode picks the neighbor that minimizes distance to scatterTarget', () => {
  const { grid } = parseMaze(OPEN);
  const ghost = {
    ...createGhost({ x: 2, y: 2, name: 'pinky', color: '#fbf', scatterTarget: { x: 1, y: 1 } }),
  };
  const pacman = { ...createPacman({ x: 3, y: 3 }) };
  const dir = chooseGhostDirection(grid, ghost, pacman, 'scatter');
  // Closest neighbor to (1,1) is either (2,1) or (1,2). Both have squared
  // distance 1; ties resolve to the first encountered in NEIGHBOR_DIRS order
  // (UP, LEFT, DOWN, RIGHT). UP wins.
  assert.deepEqual(dir, DIRECTIONS.UP);
});

test('frightened mode never picks a wall and is deterministic with a seeded RNG', () => {
  const { grid } = parseMaze(OPEN);
  const ghost = {
    ...createGhost({ x: 2, y: 2, name: 'inky', color: '#0ff', scatterTarget: { x: 1, y: 1 } }),
    forceReverse: true,
  };
  const pacman = { ...createPacman({ x: 3, y: 3 }) };
  const rng = seededRng(42);
  const seq = [];
  for (let i = 0; i < 5; i++) {
    seq.push(chooseGhostDirection(grid, ghost, pacman, 'frightened', rng));
  }
  for (const d of seq) {
    // None of the chosen directions should land on a wall
    const nx = ghost.x + d.dx;
    const ny = ghost.y + d.dy;
    assert.notEqual(grid[ny][nx], '#');
  }
  // Determinism: a fresh seeded run produces the same sequence
  const rng2 = seededRng(42);
  const seq2 = [];
  for (let i = 0; i < 5; i++) {
    seq2.push(chooseGhostDirection(grid, ghost, pacman, 'frightened', rng2));
  }
  assert.deepEqual(seq, seq2);
});

test('updateGhostMode alternates scatter and chase at the documented tick boundaries', () => {
  const ghost = createGhost({
    x: 1, y: 1, name: 'blinky', color: '#f00', scatterTarget: { x: 0, y: 0 },
  });
  const cycle = GHOST_MODE_TICKS.SCATTER + GHOST_MODE_TICKS.CHASE;
  for (let t = 0; t < GHOST_MODE_TICKS.SCATTER; t++) {
    assert.equal(updateGhostMode(ghost, t).mode, 'scatter', `tick ${t} should be scatter`);
  }
  for (let t = GHOST_MODE_TICKS.SCATTER; t < cycle; t++) {
    assert.equal(updateGhostMode(ghost, t).mode, 'chase', `tick ${t} should be chase`);
  }
  // Wraps around
  assert.equal(updateGhostMode(ghost, cycle).mode, 'scatter');
  assert.equal(updateGhostMode(ghost, cycle + GHOST_MODE_TICKS.SCATTER).mode, 'chase');
});

test('updateGhostMode reports frightened iff powerTicksRemaining > 0 and ghost is not eaten', () => {
  const ghost = createGhost({
    x: 1, y: 1, name: 'pinky', color: '#fbf', scatterTarget: { x: 0, y: 0 },
  });
  // Power window open: frightened regardless of the global timer.
  assert.equal(updateGhostMode(ghost, 100, 5).mode, 'frightened');
  assert.equal(updateGhostMode(ghost, 0, 1).mode, 'frightened');
  // Power window closed: fall back to the global scatter/chase cycle.
  assert.equal(updateGhostMode(ghost, 0, 0).mode, 'scatter');
  assert.equal(updateGhostMode(ghost, GHOST_MODE_TICKS.SCATTER, 0).mode, 'chase');
  // Ghosts in their post-eat respawn frame ignore the power window so they
  // are not vulnerable while regenerating in the house.
  const eaten = { ...ghost, eaten: true };
  assert.equal(updateGhostMode(eaten, 0, 30).mode, 'scatter');
});

test('chooseGhostDirection avoids reversing unless forceReverse is set', () => {
  const { grid } = parseMaze(OPEN);
  const ghost = {
    ...createGhost({ x: 2, y: 2, name: 'blinky', color: '#f00', scatterTarget: { x: 1, y: 1 } }),
    dir: DIRECTIONS.RIGHT,
  };
  // With pacman to the left, the ghost would prefer LEFT, but that reverses
  // a RIGHT direction so it must pick a non-reverse choice.
  const pacman = { ...createPacman({ x: 1, y: 2 }) };
  const dir = chooseGhostDirection(grid, ghost, pacman, 'chase');
  assert.notDeepEqual(dir, DIRECTIONS.LEFT);
});
