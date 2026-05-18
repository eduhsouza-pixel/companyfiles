import { DIRECTIONS } from './entities.js';
import { TILE } from './maze.js';

const WALL_COLOR = '#1f3df5';
const PELLET_COLOR = '#ffffff';
const PACMAN_COLOR = '#ffe600';
const FRIGHTENED_COLOR = '#2121ff';
const FLASH_COLOR = '#ffffff';
const EYE_WHITE = '#ffffff';
const EYE_PUPIL = '#000000';

function dirAngle(dir) {
  if (!dir) return 0;
  if (dir.dx === 1 && dir.dy === 0) return 0;
  if (dir.dx === -1 && dir.dy === 0) return Math.PI;
  if (dir.dx === 0 && dir.dy === -1) return -Math.PI / 2;
  if (dir.dx === 0 && dir.dy === 1) return Math.PI / 2;
  return 0;
}

function dirVector(dir) {
  if (!dir) return { dx: 0, dy: 0 };
  return { dx: dir.dx, dy: dir.dy };
}

function drawWall(ctx, x, y, tileSize) {
  const px = x * tileSize;
  const py = y * tileSize;
  const r = Math.max(2, Math.floor(tileSize * 0.18));
  ctx.fillStyle = WALL_COLOR;
  if (typeof ctx.roundRect === 'function') {
    ctx.beginPath();
    ctx.roundRect(px + 1, py + 1, tileSize - 2, tileSize - 2, r);
    ctx.fill();
  } else {
    ctx.fillRect(px + 1, py + 1, tileSize - 2, tileSize - 2);
  }
}

function drawPellet(ctx, x, y, tileSize) {
  const cx = x * tileSize + tileSize / 2;
  const cy = y * tileSize + tileSize / 2;
  ctx.fillStyle = PELLET_COLOR;
  ctx.beginPath();
  ctx.arc(cx, cy, tileSize * 0.1, 0, Math.PI * 2);
  ctx.fill();
}

function drawPowerPellet(ctx, x, y, tileSize, tick) {
  const cx = x * tileSize + tileSize / 2;
  const cy = y * tileSize + tileSize / 2;
  const base = tileSize * 0.28;
  const pulse = base + Math.sin(tick * 0.5) * tileSize * 0.05;
  ctx.fillStyle = PELLET_COLOR;
  ctx.beginPath();
  ctx.arc(cx, cy, Math.max(2, pulse), 0, Math.PI * 2);
  ctx.fill();
}

function drawMaze(ctx, state, tileSize) {
  const { grid, width, height, tick } = state;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const cell = grid[y][x];
      if (cell === TILE.WALL) {
        drawWall(ctx, x, y, tileSize);
      } else if (cell === TILE.PELLET) {
        drawPellet(ctx, x, y, tileSize);
      } else if (cell === TILE.POWER) {
        drawPowerPellet(ctx, x, y, tileSize, tick);
      }
    }
  }
}

function drawPacman(ctx, pacman, tileSize, tick) {
  const cx = pacman.x * tileSize + tileSize / 2;
  const cy = pacman.y * tileSize + tileSize / 2;
  const r = tileSize * 0.45;
  const angle = dirAngle(pacman.dir);
  const open = (tick % 2 === 0) ? 0.28 : 0.05;
  const mouth = Math.PI * open;

  ctx.fillStyle = PACMAN_COLOR;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.arc(cx, cy, r, angle + mouth, angle - mouth + Math.PI * 2);
  ctx.closePath();
  ctx.fill();
}

function ghostBodyColor(ghost, state) {
  if (state.powerTicksRemaining > 0 && ghost.mode === 'frightened') {
    if (state.powerTicksRemaining <= 6 && (state.tick % 2 === 1)) {
      return FLASH_COLOR;
    }
    return FRIGHTENED_COLOR;
  }
  return ghost.color;
}

function drawGhost(ctx, ghost, state, tileSize) {
  const cx = ghost.x * tileSize + tileSize / 2;
  const cy = ghost.y * tileSize + tileSize / 2;
  const r = tileSize * 0.42;
  const top = cy - r * 0.6;
  const bottom = cy + r * 0.7;

  ctx.fillStyle = ghostBodyColor(ghost, state);
  ctx.beginPath();
  ctx.arc(cx, top + r * 0.4, r, Math.PI, 0, false);
  ctx.lineTo(cx + r, bottom);
  const wave = r * 0.25;
  ctx.lineTo(cx + r * 0.66, bottom - wave);
  ctx.lineTo(cx + r * 0.33, bottom);
  ctx.lineTo(cx, bottom - wave);
  ctx.lineTo(cx - r * 0.33, bottom);
  ctx.lineTo(cx - r * 0.66, bottom - wave);
  ctx.lineTo(cx - r, bottom);
  ctx.closePath();
  ctx.fill();

  const isFrightened = state.powerTicksRemaining > 0 && ghost.mode === 'frightened';
  const eyeOffsetX = r * 0.35;
  const eyeOffsetY = -r * 0.05;
  const eyeR = r * 0.22;
  const pupilR = r * 0.11;
  const dir = dirVector(ghost.dir);

  if (isFrightened) {
    ctx.fillStyle = EYE_WHITE;
    ctx.beginPath();
    ctx.arc(cx - eyeOffsetX, top + r * 0.3, pupilR, 0, Math.PI * 2);
    ctx.arc(cx + eyeOffsetX, top + r * 0.3, pupilR, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  ctx.fillStyle = EYE_WHITE;
  ctx.beginPath();
  ctx.arc(cx - eyeOffsetX, top + r * 0.3 + eyeOffsetY, eyeR, 0, Math.PI * 2);
  ctx.arc(cx + eyeOffsetX, top + r * 0.3 + eyeOffsetY, eyeR, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = EYE_PUPIL;
  const px = dir.dx * eyeR * 0.5;
  const py = dir.dy * eyeR * 0.5;
  ctx.beginPath();
  ctx.arc(cx - eyeOffsetX + px, top + r * 0.3 + eyeOffsetY + py, pupilR, 0, Math.PI * 2);
  ctx.arc(cx + eyeOffsetX + px, top + r * 0.3 + eyeOffsetY + py, pupilR, 0, Math.PI * 2);
  ctx.fill();
}

function statusLabel(status) {
  switch (status) {
    case 'won': return 'venceu';
    case 'lost': return 'derrota';
    case 'playing':
    default:
      return 'jogando';
  }
}

export function createRenderer(canvas, width, height, tileSize, hud) {
  const ctx = canvas.getContext('2d');
  canvas.width = width * tileSize;
  canvas.height = height * tileSize;

  const hudEls = hud || {};

  function draw(state) {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    drawMaze(ctx, state, tileSize);

    for (const ghost of state.ghosts) {
      drawGhost(ctx, ghost, state, tileSize);
    }

    drawPacman(ctx, state.pacman, tileSize, state.tick);

    if (hudEls.score) hudEls.score.textContent = String(state.score);
    if (hudEls.lives) hudEls.lives.textContent = String(state.lives);
    if (hudEls.status) hudEls.status.textContent = statusLabel(state.status);
  }

  function drawOverlay(text) {
    if (hudEls.overlay) {
      hudEls.overlay.textContent = text;
      hudEls.overlay.classList.remove('hidden');
    }
  }

  function clearOverlay() {
    if (hudEls.overlay) {
      hudEls.overlay.textContent = '';
      hudEls.overlay.classList.add('hidden');
    }
  }

  return { draw, drawOverlay, clearOverlay };
}
