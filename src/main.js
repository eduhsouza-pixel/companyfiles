import { createGame, tickGame } from './game.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { MAZE_LAYOUT, parseMaze } from './maze.js';

const TILE_SIZE = 24;
const TICK_MS = 150;
const MAX_ACCUMULATOR_MS = 600;

function start() {
  const canvas = document.getElementById('game');
  if (!canvas) {
    throw new Error('main: canvas#game not found');
  }

  const hud = {
    score: document.getElementById('score'),
    lives: document.getElementById('lives'),
    status: document.getElementById('status'),
    overlay: document.getElementById('overlay'),
  };

  const meta = parseMaze(MAZE_LAYOUT);
  const renderer = createRenderer(canvas, meta.width, meta.height, TILE_SIZE, hud);
  const input = createInput(window);

  let state = createGame(MAZE_LAYOUT);
  let last = performance.now();
  let accumulator = 0;

  function showStatusOverlay() {
    if (state.status === 'won') {
      renderer.drawOverlay('VOC\u00ca VENCEU! Pressione R para reiniciar');
      return true;
    }
    if (state.status === 'lost') {
      renderer.drawOverlay('GAME OVER. Pressione R para reiniciar');
      return true;
    }
    if (input.isPaused()) {
      renderer.drawOverlay('PAUSADO');
      return true;
    }
    return false;
  }

  function frame(now) {
    const delta = Math.min(MAX_ACCUMULATOR_MS, now - last);
    last = now;

    if (input.consumeRestart()) {
      state = createGame(MAZE_LAYOUT);
      accumulator = 0;
      input.resetDirection();
    }

    const playable = state.status === 'playing' && !input.isPaused();
    if (playable) {
      accumulator = Math.min(MAX_ACCUMULATOR_MS, accumulator + delta);
      while (accumulator >= TICK_MS) {
        state = tickGame(state, input.getDesiredDirection());
        accumulator -= TICK_MS;
        if (state.status !== 'playing') break;
      }
    } else {
      accumulator = 0;
    }

    renderer.draw(state);
    if (!showStatusOverlay()) {
      renderer.clearOverlay();
    }

    requestAnimationFrame(frame);
  }

  // Overlay strings use \u escapes so this source file remains plain ASCII while
  // the rendered text shows proper Portuguese accents.

  requestAnimationFrame((t) => {
    last = t;
    frame(t);
  });
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
}
