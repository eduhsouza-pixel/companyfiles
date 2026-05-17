export const TILE = {
  WALL: '#',
  PELLET: '.',
  POWER: 'o',
  EMPTY: ' ',
  PACMAN_SPAWN: 'P',
  GHOST_SPAWN: 'G',
};

export const MAZE_LAYOUT = [
  '#####################',
  '#o.................o#',
  '#.##.####.#.####.##.#',
  '#...................#',
  '#.##.##.#####.##.##.#',
  '#....#...#.#...#....#',
  '####.#####.#####.####',
  '####.....#.#.....####',
  '####.####. .####.####',
  '####.###GG GG###.####',
  '####.###     ###.####',
  '   .             .   ',
  '####.###     ###.####',
  '####.###########.####',
  '####.............####',
  '####.#####.#####.####',
  '#....#...#.#...#....#',
  '#.##.##.#####.##.##.#',
  '#.........P.........#',
  '#.##.####.#.####.##.#',
  '#...................#',
  '#o.................o#',
  '#####################',
];

export function parseMaze(layout) {
  if (!Array.isArray(layout) || layout.length === 0) {
    throw new Error('parseMaze: layout must be a non-empty array of strings');
  }
  const height = layout.length;
  const width = layout[0].length;
  for (let y = 0; y < height; y++) {
    if (typeof layout[y] !== 'string') {
      throw new Error(`parseMaze: row ${y} is not a string`);
    }
    if (layout[y].length !== width) {
      throw new Error(
        `parseMaze: ragged layout - row ${y} has length ${layout[y].length}, expected ${width}`,
      );
    }
  }

  const grid = [];
  let pacmanSpawn = null;
  const ghostSpawns = [];
  let totalPellets = 0;

  for (let y = 0; y < height; y++) {
    const row = [];
    for (let x = 0; x < width; x++) {
      const c = layout[y][x];
      if (c === TILE.PACMAN_SPAWN) {
        pacmanSpawn = { x, y };
        row.push(TILE.EMPTY);
      } else if (c === TILE.GHOST_SPAWN) {
        ghostSpawns.push({ x, y });
        row.push(TILE.EMPTY);
      } else if (c === TILE.PELLET || c === TILE.POWER) {
        totalPellets++;
        row.push(c);
      } else if (c === TILE.WALL || c === TILE.EMPTY) {
        row.push(c);
      } else {
        throw new Error(`parseMaze: unknown tile '${c}' at (${x}, ${y})`);
      }
    }
    grid.push(row);
  }

  if (!pacmanSpawn) {
    throw new Error('parseMaze: layout must contain exactly one Pac-Man spawn (P)');
  }

  return { grid, width, height, pacmanSpawn, ghostSpawns, totalPellets };
}
