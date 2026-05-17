import { isWall, wrapX } from './grid.js';

export const DIRECTIONS = {
  UP: { dx: 0, dy: -1 },
  DOWN: { dx: 0, dy: 1 },
  LEFT: { dx: -1, dy: 0 },
  RIGHT: { dx: 1, dy: 0 },
  NONE: { dx: 0, dy: 0 },
};

export function isSameDir(a, b) {
  if (!a || !b) return false;
  return a.dx === b.dx && a.dy === b.dy;
}

export function isReverseDir(a, b) {
  if (!a || !b) return false;
  if (a.dx === 0 && a.dy === 0) return false;
  if (b.dx === 0 && b.dy === 0) return false;
  return a.dx === -b.dx && a.dy === -b.dy;
}

export function createPacman({ x, y }) {
  return {
    kind: 'pacman',
    x,
    y,
    dir: DIRECTIONS.NONE,
    nextDir: DIRECTIONS.NONE,
    alive: true,
  };
}

export function createGhost({ x, y, name, color, scatterTarget }) {
  return {
    kind: 'ghost',
    x,
    y,
    dir: DIRECTIONS.NONE,
    name,
    color,
    scatterTarget,
    mode: 'scatter',
    frightenedTicks: 0,
    eaten: false,
    forceReverse: false,
  };
}

function tileOpen(grid, entity, dir) {
  if (dir.dx === 0 && dir.dy === 0) return false;
  let nx = entity.x + dir.dx;
  const ny = entity.y + dir.dy;
  nx = wrapX(grid, nx);
  return !isWall(grid, nx, ny);
}

export function stepEntity(grid, entity, desiredDir) {
  let dir = entity.dir;
  let forceReverse = entity.forceReverse === true;

  if (desiredDir && !(desiredDir.dx === 0 && desiredDir.dy === 0)) {
    const isGhost = entity.kind === 'ghost';
    const wantsReverse = isGhost && isReverseDir(desiredDir, entity.dir);
    const allowReverse = !isGhost || forceReverse;
    if ((!wantsReverse || allowReverse) && tileOpen(grid, entity, desiredDir)) {
      dir = desiredDir;
    }
  }

  let x = entity.x;
  let y = entity.y;
  if (dir.dx !== 0 || dir.dy !== 0) {
    if (tileOpen(grid, entity, dir)) {
      x = wrapX(grid, entity.x + dir.dx);
      y = entity.y + dir.dy;
    }
  }

  const next = { ...entity, x, y, dir };
  if (entity.kind === 'ghost') {
    next.forceReverse = false;
  }
  return next;
}
