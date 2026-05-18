import { MAZE_LAYOUT, parseMaze } from './maze.js';
import {
  DIRECTIONS,
  createGhost,
  createPacman,
  stepEntity,
} from './entities.js';
import { eatPellet, isPellet, isPowerPellet } from './grid.js';
import { chooseGhostDirection, updateGhostMode } from './ghost-ai.js';

const POWER_TICKS = 30;
const PELLET_SCORE = 10;
const POWER_SCORE = 50;
const GHOST_SCORE = 200;

const GHOST_BLUEPRINTS = [
  { name: 'blinky', color: '#ff0000', cornerKey: 'top-right' },
  { name: 'pinky', color: '#ffb8ff', cornerKey: 'top-left' },
  { name: 'inky', color: '#00ffff', cornerKey: 'bottom-right' },
  { name: 'clyde', color: '#ffb852', cornerKey: 'bottom-left' },
];

function corner(width, height, key) {
  switch (key) {
    case 'top-left': return { x: 1, y: 1 };
    case 'top-right': return { x: width - 2, y: 1 };
    case 'bottom-left': return { x: 1, y: height - 2 };
    case 'bottom-right': return { x: width - 2, y: height - 2 };
    default: return { x: 0, y: 0 };
  }
}

export function createGame(layout = MAZE_LAYOUT) {
  const parsed = parseMaze(layout);
  const { grid, width, height, pacmanSpawn, ghostSpawns, totalPellets } = parsed;

  const pacman = createPacman({ x: pacmanSpawn.x, y: pacmanSpawn.y });

  const ghosts = ghostSpawns.slice(0, GHOST_BLUEPRINTS.length).map((spawn, i) => {
    const blueprint = GHOST_BLUEPRINTS[i % GHOST_BLUEPRINTS.length];
    const ghost = createGhost({
      x: spawn.x,
      y: spawn.y,
      name: blueprint.name,
      color: blueprint.color,
      scatterTarget: corner(width, height, blueprint.cornerKey),
    });
    ghost.spawn = { x: spawn.x, y: spawn.y };
    return ghost;
  });

  return {
    grid,
    width,
    height,
    pacman,
    pacmanSpawn: { x: pacmanSpawn.x, y: pacmanSpawn.y },
    ghosts,
    score: 0,
    lives: 3,
    pelletsRemaining: totalPellets,
    powerTicksRemaining: 0,
    status: 'playing',
    tick: 0,
  };
}

export function resetPositions(state) {
  const pacman = {
    ...state.pacman,
    x: state.pacmanSpawn.x,
    y: state.pacmanSpawn.y,
    dir: DIRECTIONS.NONE,
    nextDir: DIRECTIONS.NONE,
    alive: true,
  };
  const ghosts = state.ghosts.map((g) => ({
    ...g,
    x: g.spawn.x,
    y: g.spawn.y,
    dir: DIRECTIONS.NONE,
    mode: 'scatter',
    eaten: false,
    forceReverse: false,
  }));
  return { ...state, pacman, ghosts };
}

function collides(ghostPre, ghostPost, pacmanPre, pacmanPost) {
  if (ghostPost.x === pacmanPost.x && ghostPost.y === pacmanPost.y) return true;
  if (
    ghostPost.x === pacmanPre.x && ghostPost.y === pacmanPre.y &&
    pacmanPost.x === ghostPre.x && pacmanPost.y === ghostPre.y
  ) return true;
  return false;
}

export function tickGame(state, desiredDir, rng = Math.random) {
  if (state.status !== 'playing') {
    return { ...state };
  }

  let grid = state.grid;
  let score = state.score;
  let pelletsRemaining = state.pelletsRemaining;
  let powerTicksRemaining = state.powerTicksRemaining;
  let lives = state.lives;
  let status = state.status;
  let atePower = false;

  const pacmanPre = { x: state.pacman.x, y: state.pacman.y };
  const pacman = stepEntity(grid, state.pacman, desiredDir || DIRECTIONS.NONE);

  if (isPellet(grid, pacman.x, pacman.y)) {
    const result = eatPellet(grid, pacman.x, pacman.y);
    grid = result.grid;
    score += PELLET_SCORE;
    pelletsRemaining = Math.max(0, pelletsRemaining - 1);
  } else if (isPowerPellet(grid, pacman.x, pacman.y)) {
    const result = eatPellet(grid, pacman.x, pacman.y);
    grid = result.grid;
    score += POWER_SCORE;
    pelletsRemaining = Math.max(0, pelletsRemaining - 1);
    powerTicksRemaining = POWER_TICKS;
    atePower = true;
  }

  // Decrement the power timer up-front on non-eat ticks so that the value
  // used to drive ghost mode for this tick is the same value the renderer
  // sees at end-of-tick. powerTicksRemaining is the single source of truth
  // for whether ghosts are frightened.
  if (!atePower && powerTicksRemaining > 0) {
    powerTicksRemaining = Math.max(0, powerTicksRemaining - 1);
  }

  const ghostsBeforeMove = atePower
    ? state.ghosts.map((g) => (g.eaten ? g : { ...g, forceReverse: true }))
    : state.ghosts;

  const ghostPres = ghostsBeforeMove.map((g) => ({ x: g.x, y: g.y }));
  const ghosts = ghostsBeforeMove.map((g) => {
    if (g.eaten) {
      // One-tick freeze on the rejoin frame: clear the eaten flag and
      // resolve the mode so the collision check sees the right value, but
      // skip movement so the ghost stays on its spawn for one extra tick.
      // This mirrors the arcade "regenerating in the house" buffer; without
      // it, a ghost eaten very late in the power window can rejoin play in
      // scatter/chase mode and collide-kill Pac-Man on its very first step.
      return updateGhostMode({ ...g, eaten: false }, state.tick, powerTicksRemaining);
    }
    const moded = updateGhostMode(g, state.tick, powerTicksRemaining);
    const dir = chooseGhostDirection(grid, moded, pacman, moded.mode, rng);
    return stepEntity(grid, moded, dir);
  });

  let died = false;
  for (let i = 0; i < ghosts.length; i++) {
    const g = ghosts[i];
    const pre = ghostPres[i];
    if (collides(pre, g, pacmanPre, pacman)) {
      if (g.mode === 'frightened' && !g.eaten) {
        score += GHOST_SCORE;
        ghosts[i] = {
          ...g,
          x: g.spawn.x,
          y: g.spawn.y,
          dir: DIRECTIONS.NONE,
          mode: 'scatter',
          eaten: true,
          forceReverse: false,
        };
      } else {
        died = true;
        break;
      }
    }
  }

  if (died) {
    lives -= 1;
    if (lives <= 0) {
      status = 'lost';
      lives = 0;
    }
    const reset = resetPositions({ ...state, grid, score, pelletsRemaining });
    return {
      ...reset,
      powerTicksRemaining: 0,
      lives,
      status,
      tick: state.tick + 1,
    };
  }

  if (pelletsRemaining === 0) {
    status = 'won';
  }

  return {
    ...state,
    grid,
    pacman,
    ghosts,
    score,
    lives,
    pelletsRemaining,
    powerTicksRemaining,
    status,
    tick: state.tick + 1,
  };
}
