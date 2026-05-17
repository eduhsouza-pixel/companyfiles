import { DIRECTIONS, isReverseDir } from './entities.js';
import { isWall, wrapX } from './grid.js';

const NEIGHBOR_DIRS = [DIRECTIONS.UP, DIRECTIONS.LEFT, DIRECTIONS.DOWN, DIRECTIONS.RIGHT];

function candidateMoves(grid, ghost) {
  const out = [];
  const allowReverse = ghost.forceReverse === true;
  const hasDir = !(ghost.dir.dx === 0 && ghost.dir.dy === 0);
  for (const dir of NEIGHBOR_DIRS) {
    const nx = wrapX(grid, ghost.x + dir.dx);
    const ny = ghost.y + dir.dy;
    if (isWall(grid, nx, ny)) continue;
    if (!allowReverse && hasDir && isReverseDir(dir, ghost.dir)) continue;
    out.push({ dir, x: nx, y: ny });
  }
  if (out.length === 0 && hasDir) {
    const reverse = { dx: -ghost.dir.dx, dy: -ghost.dir.dy };
    const nx = wrapX(grid, ghost.x + reverse.dx);
    const ny = ghost.y + reverse.dy;
    if (!isWall(grid, nx, ny)) {
      out.push({ dir: reverse, x: nx, y: ny });
    }
  }
  return out;
}

function squaredDistance(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

export function chooseGhostDirection(grid, ghost, pacman, mode, rng = Math.random) {
  const moves = candidateMoves(grid, ghost);
  if (moves.length === 0) return DIRECTIONS.NONE;

  if (mode === 'frightened') {
    const idx = Math.floor(rng() * moves.length) % moves.length;
    return moves[idx].dir;
  }

  let target;
  if (mode === 'chase') {
    target = { x: pacman.x, y: pacman.y };
  } else {
    target = ghost.scatterTarget || { x: 0, y: 0 };
  }

  let bestIdx = 0;
  let bestDist = Infinity;
  for (let i = 0; i < moves.length; i++) {
    const m = moves[i];
    const d = squaredDistance(m.x, m.y, target.x, target.y);
    if (d < bestDist) {
      bestDist = d;
      bestIdx = i;
    }
  }
  return moves[bestIdx].dir;
}

const SCATTER_TICKS = 7;
const CHASE_TICKS = 20;
const CYCLE = SCATTER_TICKS + CHASE_TICKS;

export function updateGhostMode(ghost, globalModeTick) {
  if (ghost.frightenedTicks > 0) {
    return {
      ...ghost,
      mode: 'frightened',
      frightenedTicks: ghost.frightenedTicks - 1,
    };
  }
  const phase = ((globalModeTick % CYCLE) + CYCLE) % CYCLE;
  const mode = phase < SCATTER_TICKS ? 'scatter' : 'chase';
  return { ...ghost, mode };
}

export const GHOST_MODE_TICKS = {
  SCATTER: SCATTER_TICKS,
  CHASE: CHASE_TICKS,
};
