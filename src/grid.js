import { TILE } from './maze.js';

export function inBounds(grid, x, y) {
  if (!Array.isArray(grid) || grid.length === 0) return false;
  const height = grid.length;
  const width = grid[0].length;
  return x >= 0 && x < width && y >= 0 && y < height;
}

export function isWall(grid, x, y) {
  if (!inBounds(grid, x, y)) return true;
  return grid[y][x] === TILE.WALL;
}

export function isPellet(grid, x, y) {
  if (!inBounds(grid, x, y)) return false;
  return grid[y][x] === TILE.PELLET;
}

export function isPowerPellet(grid, x, y) {
  if (!inBounds(grid, x, y)) return false;
  return grid[y][x] === TILE.POWER;
}

export function eatPellet(grid, x, y) {
  if (!inBounds(grid, x, y)) {
    return { eaten: null, grid };
  }
  const cell = grid[y][x];
  let eaten = null;
  if (cell === TILE.PELLET) eaten = 'pellet';
  else if (cell === TILE.POWER) eaten = 'power';

  if (!eaten) {
    return { eaten: null, grid };
  }

  const nextGrid = grid.map((row, ry) => {
    if (ry !== y) return row;
    const nextRow = row.slice();
    nextRow[x] = TILE.EMPTY;
    return nextRow;
  });
  return { eaten, grid: nextGrid };
}

export function countPellets(grid) {
  let count = 0;
  for (const row of grid) {
    for (const c of row) {
      if (c === TILE.PELLET || c === TILE.POWER) count++;
    }
  }
  return count;
}

export function wrapX(grid, x) {
  if (!Array.isArray(grid) || grid.length === 0) return x;
  const width = grid[0].length;
  if (x < 0) return width - 1;
  if (x >= width) return 0;
  return x;
}
