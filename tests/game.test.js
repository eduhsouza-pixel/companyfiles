import test from 'node:test';
import assert from 'node:assert/strict';

import { createGame, tickGame } from '../src/game.js';
import { DIRECTIONS } from '../src/entities.js';
import { MAZE_LAYOUT } from '../src/maze.js';

// Minimal maze for game-level tests. Only one ghost spawn so we can reason
// about ticks deterministically. The pacman path goes right to eat pellets.
const MINI = [
  '#########',
  '#.......#',
  '#.#####.#',
  '#.#G..#.#',
  '#.#####.#',
  '#.......#',
  '#####P###',
  '#########',
];

// Tiny maze where pacman can win in a single tick.
const ONE_PELLET = [
  '#####',
  '#G..#',
  '#####',
  '##P##',
  '#####',
];

// Maze used to set up a contrived swap-collision: pacman on (1,1), ghost on
// (2,1), open corridor between them. Pacman goes right while the ghost goes
// left so they exchange tiles.
const CORRIDOR = [
  '#####',
  '#PG.#',
  '#####',
];

test('createGame initializes a playable state', () => {
  const s = createGame();
  assert.equal(s.lives, 3);
  assert.equal(s.score, 0);
  assert.equal(s.status, 'playing');
  assert.ok(s.pelletsRemaining > 0);
  assert.equal(s.tick, 0);
  assert.equal(s.ghosts.length, 4);
  assert.ok(typeof s.pacman.x === 'number');
  assert.ok(typeof s.pacman.y === 'number');
});

test('tickGame moves pacman and increments score by 10 when eating a pellet', () => {
  const s = createGame(MINI);
  // pacman starts at (5,6); above is a wall (row 5 col 5 is '.')
  // Easiest: place pacman, move UP, the cell above is '.' (pellet)
  const start = s.pacman;
  const next = tickGame(s, DIRECTIONS.UP, () => 0);
  assert.equal(next.pacman.x, start.x);
  assert.equal(next.pacman.y, start.y - 1);
  assert.equal(next.score, 10);
  assert.equal(next.pelletsRemaining, s.pelletsRemaining - 1);
});

test('eating a power pellet adds 50 and frightens the ghosts', () => {
  // Build a tiny maze with a single ghost where pacman steps onto a power
  // pellet on the very first tick, and a generous corridor so the ghost
  // can't reach pacman this tick.
  const layout = [
    '#######',
    '#oP   #',
    '#  G  #',
    '#######',
  ];
  const s = createGame(layout);
  // pacman is at (2,1), power pellet is at (1,1) -> move LEFT
  const next = tickGame(s, DIRECTIONS.LEFT, () => 0);
  assert.equal(next.score, 50);
  assert.equal(next.powerTicksRemaining, 30);
  assert.ok(next.ghosts.every((g) => g.mode === 'frightened'));
});

test('eating a frightened ghost adds 200 and respawns that ghost', () => {
  // Pacman next to a ghost. Pacman eats power pellet on tick 1 (so the
  // ghost flips to frightened) and then collides with the ghost on tick 2.
  // Extra pellets are present so the game does not end via 'won' before
  // the ghost can be eaten.
  const layout = [
    '###########',
    '#oP G..####',
    '###########',
  ];
  const s = createGame(layout);
  // Tick 1: pacman moves LEFT and eats the power pellet.
  const t1 = tickGame(s, DIRECTIONS.LEFT, () => 0);
  assert.equal(t1.score, 50);
  assert.equal(t1.status, 'playing');
  assert.equal(t1.ghosts[0].mode, 'frightened');
  assert.ok(t1.powerTicksRemaining > 0);

  // Hand-craft a state where pacman is directly adjacent to the (now
  // frightened) ghost so the next tick is guaranteed to collide.
  const ghostSpawn = s.ghosts[0].spawn;
  const setup = {
    ...t1,
    pacman: { ...t1.pacman, x: ghostSpawn.x - 1, y: ghostSpawn.y, dir: DIRECTIONS.RIGHT },
    ghosts: [{
      ...t1.ghosts[0],
      x: ghostSpawn.x,
      y: ghostSpawn.y,
      dir: DIRECTIONS.LEFT,
      mode: 'frightened',
      forceReverse: false,
      eaten: false,
    }],
  };
  // Force the frightened RNG to pick the first non-wall non-reverse
  // candidate so the ghost moves predictably; pacman moves into ghost
  // tile so the swap-collision path activates.
  const t2 = tickGame(setup, DIRECTIONS.RIGHT, () => 0);
  assert.equal(t2.score, t1.score + 200);
  assert.equal(t2.ghosts[0].x, ghostSpawn.x);
  assert.equal(t2.ghosts[0].y, ghostSpawn.y);
  assert.equal(t2.ghosts[0].eaten, true);
  // The eaten flag clears next tick (so it stops being a "frightened ghost"
  // collision target on subsequent ticks).
  const t3 = tickGame(t2, DIRECTIONS.NONE, () => 0);
  assert.equal(t3.ghosts[0].eaten, false);
});

test('collision with a non-frightened ghost decrements lives and respawns pacman', () => {
  // Pacman at (1,1), ghost at (2,1) with no escape route in either
  // direction (above/below/right are walls; left is pacman). The ghost
  // ends up colliding with pacman on the same tile.
  const layout = [
    '####',
    '#PG#',
    '####',
  ];
  const s = createGame(layout);
  const livesBefore = s.lives;
  const pacSpawn = { x: s.pacman.x, y: s.pacman.y };
  // Pacman moves RIGHT into ghost tile -> swap collision; ghost is in
  // scatter mode so pacman dies.
  const next = tickGame(s, DIRECTIONS.RIGHT, () => 0);
  assert.equal(next.lives, livesBefore - 1);
  assert.equal(next.pacman.x, pacSpawn.x);
  assert.equal(next.pacman.y, pacSpawn.y);
  assert.equal(next.status, 'playing');
});

test('reaching 0 lives sets status to lost', () => {
  const layout = [
    '####',
    '#PG#',
    '####',
  ];
  let s = createGame(layout);
  s = { ...s, lives: 1 };
  const next = tickGame(s, DIRECTIONS.RIGHT, () => 0);
  assert.equal(next.lives, 0);
  assert.equal(next.status, 'lost');
});

test('eating the final pellet sets status to won', () => {
  // Build a state with one pellet remaining and have pacman eat it.
  const layout = [
    '#####',
    '#.P.#',
    '#G  #',
    '#####',
  ];
  const base = createGame(layout);
  // Move ghost far away from pacman so it cannot collide. Then manually
  // set pelletsRemaining to 1 and zero out everything but the pellet
  // pacman is about to eat.
  const grid = base.grid.map((row) => row.slice());
  // clear all pellets except the one at (3,1)
  for (let y = 0; y < grid.length; y++) {
    for (let x = 0; x < grid[0].length; x++) {
      if (grid[y][x] === '.' && !(x === 3 && y === 1)) {
        grid[y][x] = ' ';
      }
    }
  }
  const ghost = {
    ...base.ghosts[0],
    x: base.ghosts[0].spawn.x,
    y: base.ghosts[0].spawn.y,
  };
  const state = {
    ...base,
    grid,
    pelletsRemaining: 1,
    ghosts: [ghost],
  };
  const next = tickGame(state, DIRECTIONS.RIGHT, () => 0);
  assert.equal(next.score, 10);
  assert.equal(next.pelletsRemaining, 0);
  assert.equal(next.status, 'won');
});

test('tickGame returns a new object and does not mutate the input state', () => {
  const s = createGame(MINI);
  const snapshot = JSON.parse(JSON.stringify({
    score: s.score,
    lives: s.lives,
    pelletsRemaining: s.pelletsRemaining,
    pacman: { x: s.pacman.x, y: s.pacman.y },
    ghosts: s.ghosts.map((g) => ({ x: g.x, y: g.y, mode: g.mode })),
    tick: s.tick,
  }));
  const next = tickGame(s, DIRECTIONS.UP, () => 0);
  assert.notEqual(next, s);
  assert.deepEqual(snapshot, {
    score: s.score,
    lives: s.lives,
    pelletsRemaining: s.pelletsRemaining,
    pacman: { x: s.pacman.x, y: s.pacman.y },
    ghosts: s.ghosts.map((g) => ({ x: g.x, y: g.y, mode: g.mode })),
    tick: s.tick,
  });
});

test('a swap collision (pacman and ghost exchange tiles) is detected', () => {
  // Hand-craft a state where pacman is at (1,1) heading RIGHT and the
  // ghost is at (2,1) with dir RIGHT and scatterTarget at (1,1). In
  // scatter mode the ghost cannot reverse, but starting from rest with
  // dir NONE it can pick LEFT. We construct that situation directly.
  const s = createGame(CORRIDOR);
  const ghost = {
    ...s.ghosts[0],
    x: 2, y: 1,
    dir: DIRECTIONS.NONE,
    scatterTarget: { x: 1, y: 1 },
    mode: 'scatter',
    forceReverse: false,
  };
  const setup = { ...s, ghosts: [ghost] };
  const livesBefore = setup.lives;
  const pacSpawn = { x: setup.pacman.x, y: setup.pacman.y };
  const next = tickGame(setup, DIRECTIONS.RIGHT, () => 0);
  assert.equal(next.lives, livesBefore - 1);
  assert.equal(next.pacman.x, pacSpawn.x);
  assert.equal(next.pacman.y, pacSpawn.y);
});

test('powerTicksRemaining decrements each tick after a power pellet is eaten', () => {
  const layout = [
    '#########',
    '#oP.....#',
    '#########',
  ];
  const s = createGame(layout);
  const t1 = tickGame(s, DIRECTIONS.LEFT, () => 0);
  assert.equal(t1.powerTicksRemaining, 30);
  assert.equal(t1.status, 'playing');
  const t2 = tickGame(t1, DIRECTIONS.NONE, () => 0);
  assert.equal(t2.powerTicksRemaining, 29);
});

test('eaten ghost re-enters frightened mode and is not lethal while power is still active', () => {
  // Regression for v1 review issue 1: pre-fix, the eaten-flag-clear frame
  // short-circuited the ghost back into mode='scatter' regardless of the
  // active power window, so walking back into the spawn tile cost a life.
  // Post-fix, the ghost rejoins normal play in 'frightened' mode whenever
  // powerTicksRemaining > 0 and is harmless until the timer expires.
  const layout = [
    '#####',
    '#PG #',
    '#####',
  ];
  const base = createGame(layout);
  // Hand-craft the state right after Pac-Man eats the ghost: ghost is back
  // on its spawn with eaten=true and mode='scatter', the power window is
  // still wide open, and Pac-Man is one tile to the left.
  const ghostSpawn = base.ghosts[0].spawn;
  const setup = {
    ...base,
    powerTicksRemaining: 20,
    pacman: {
      ...base.pacman,
      x: ghostSpawn.x - 1,
      y: ghostSpawn.y,
      dir: DIRECTIONS.RIGHT,
    },
    ghosts: [{
      ...base.ghosts[0],
      x: ghostSpawn.x,
      y: ghostSpawn.y,
      dir: DIRECTIONS.NONE,
      mode: 'scatter',
      eaten: true,
      forceReverse: false,
    }],
  };
  const livesBefore = setup.lives;
  const next = tickGame(setup, DIRECTIONS.RIGHT, () => 0);
  assert.equal(next.lives, livesBefore, 'no life should be lost while power is active');
  // The ghost was treated as frightened and got eaten again (swap collision).
  assert.equal(next.score, setup.score + 200);
  assert.equal(next.ghosts[0].eaten, true);
  // Power window is still active after the tick.
  assert.ok(next.powerTicksRemaining > 0);
});

test('ghost frightened mode and powerTicksRemaining stay aligned across the entire power window', () => {
  // Regression for v1 review issue 2 (consolidation): after a ghost is
  // eaten and the eaten flag clears, the ghost must rejoin the play in
  // frightened mode for the remainder of the power window. Pre-fix the
  // eaten-flag-clear frame short-circuited to mode='scatter' regardless of
  // the active power window, so the ghost was lethal mid-fright. Post-fix
  // the invariant is: powerTicksRemaining > 0 implies every non-eaten
  // ghost is in frightened mode.
  const layout = [
    '###########',
    '#oP.......#',
    '#         #',
    '#    G    #',
    '#         #',
    '###########',
  ];
  let state = createGame(layout);
  state = tickGame(state, DIRECTIONS.LEFT, () => 0);
  assert.equal(state.powerTicksRemaining, 30);

  // Hand-craft the post-eat state: ghost just got eaten and is sitting on
  // its spawn with eaten=true, mode='scatter' (this is exactly what the
  // collision branch produces).
  const ghostSpawn = state.ghosts[0].spawn;
  state = {
    ...state,
    ghosts: [{
      ...state.ghosts[0],
      x: ghostSpawn.x,
      y: ghostSpawn.y,
      dir: DIRECTIONS.NONE,
      mode: 'scatter',
      eaten: true,
      forceReverse: false,
    }],
    pacman: { ...state.pacman, x: 1, y: 1 },
    powerTicksRemaining: 25,
  };

  // Walk the power window forward; the ghost must be frightened (or still
  // eaten) on every tick until powerTicksRemaining hits 0, then must NOT
  // be frightened any more.
  for (let i = 0; i < 30; i++) {
    state = tickGame(state, DIRECTIONS.NONE, () => 0);
    const g = state.ghosts[0];
    if (state.powerTicksRemaining > 0) {
      assert.ok(
        g.mode === 'frightened' || g.eaten,
        `tick ${state.tick}: power=${state.powerTicksRemaining} but mode=${g.mode} eaten=${g.eaten}`,
      );
    } else {
      assert.notEqual(g.mode, 'frightened', 'frightened should clear on the same tick as power');
    }
  }
  assert.equal(state.powerTicksRemaining, 0);
});

test('eaten ghost is frozen for one tick on the rejoin frame and is not lethal when power expires', () => {
  // Regression for v2 review issue 1: pre-fix the eaten-flag-clear frame
  // ran the ghost through updateGhostMode + chooseGhostDirection +
  // stepEntity unconditionally, so a ghost eaten very late in the power
  // window (powerTicksRemaining=1 entering the rejoin tick) would clear
  // its eaten flag, find powerTicksRemaining=0 after the up-front
  // decrement, fall back to scatter/chase, and step toward Pac-Man on
  // the very same tick. If Pac-Man was adjacent, that first scatter step
  // collided lethally. Post-fix the rejoin tick is a one-tick freeze:
  // the ghost stays on its spawn for one extra tick, mirroring the
  // arcade "regenerating in the house" buffer.
  const layout = [
    '#####',
    '# GP#',
    '#####',
  ];
  // In a 5x3 layout, blinky's scatter target is the top-right corner
  // {width-2, 1} = {3, 1}, which is exactly Pac-Man's spawn. Pre-fix the
  // ghost would step RIGHT into Pac-Man on the rejoin tick.
  const base = createGame(layout);
  const ghostSpawn = base.ghosts[0].spawn;
  const setup = {
    ...base,
    powerTicksRemaining: 1,
    pacman: {
      ...base.pacman,
      // Pac-Man holds at his spawn (3, 1).
      dir: DIRECTIONS.NONE,
    },
    ghosts: [{
      ...base.ghosts[0],
      x: ghostSpawn.x,
      y: ghostSpawn.y,
      dir: DIRECTIONS.NONE,
      mode: 'scatter',
      eaten: true,
      forceReverse: false,
    }],
  };
  const livesBefore = setup.lives;
  // Pac-Man holds position (DIRECTIONS.NONE); without the freeze the
  // ghost would step RIGHT toward its scatter target and collide.
  const next = tickGame(setup, DIRECTIONS.NONE, () => 0);
  assert.equal(next.lives, livesBefore, 'no life should be lost on the rejoin tick');
  assert.equal(next.ghosts[0].x, ghostSpawn.x, 'ghost stays on its spawn for one tick');
  assert.equal(next.ghosts[0].y, ghostSpawn.y);
  assert.equal(next.ghosts[0].eaten, false, 'the eaten flag clears on the rejoin tick');
  // Power has now expired; the ghost is back in normal play next tick.
  assert.equal(next.powerTicksRemaining, 0);
});

test('tunnel wrap on MAZE_LAYOUT carries Pac-Man from the left edge to the right edge', () => {
  // Regression for v2 review issue 2: end-to-end check that a real game
  // built from the exported MAZE_LAYOUT wraps horizontally on the tunnel
  // row. Previously this was only covered by entities.test.js against a
  // hand-crafted 7-wide fixture, leaving the production maze untested.
  const base = createGame(MAZE_LAYOUT);
  const tunnelY = 11;
  const setup = {
    ...base,
    pacman: { ...base.pacman, x: 0, y: tunnelY, dir: DIRECTIONS.LEFT },
    // Park every ghost on its spawn with eaten=true so the ghost loop
    // freezes them in place and they cannot collide with Pac-Man.
    ghosts: base.ghosts.map((g) => ({
      ...g,
      x: g.spawn.x,
      y: g.spawn.y,
      dir: DIRECTIONS.NONE,
      eaten: true,
    })),
    powerTicksRemaining: 0,
  };
  const next = tickGame(setup, DIRECTIONS.LEFT, () => 0);
  assert.equal(next.pacman.x, base.width - 1, 'left-edge step wraps to the right edge');
  assert.equal(next.pacman.y, tunnelY);
  assert.equal(next.lives, setup.lives, 'no life lost during the wrap');
});

test('tunnel wrap on MAZE_LAYOUT carries Pac-Man from the right edge to the left edge', () => {
  const base = createGame(MAZE_LAYOUT);
  const tunnelY = 11;
  const setup = {
    ...base,
    pacman: {
      ...base.pacman,
      x: base.width - 1,
      y: tunnelY,
      dir: DIRECTIONS.RIGHT,
    },
    ghosts: base.ghosts.map((g) => ({
      ...g,
      x: g.spawn.x,
      y: g.spawn.y,
      dir: DIRECTIONS.NONE,
      eaten: true,
    })),
    powerTicksRemaining: 0,
  };
  const next = tickGame(setup, DIRECTIONS.RIGHT, () => 0);
  assert.equal(next.pacman.x, 0, 'right-edge step wraps to the left edge');
  assert.equal(next.pacman.y, tunnelY);
  assert.equal(next.lives, setup.lives, 'no life lost during the wrap');
});
