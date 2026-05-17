import { DIRECTIONS } from './entities.js';

const KEY_TO_DIR = {
  ArrowUp: DIRECTIONS.UP,
  ArrowDown: DIRECTIONS.DOWN,
  ArrowLeft: DIRECTIONS.LEFT,
  ArrowRight: DIRECTIONS.RIGHT,
  w: DIRECTIONS.UP,
  W: DIRECTIONS.UP,
  s: DIRECTIONS.DOWN,
  S: DIRECTIONS.DOWN,
  a: DIRECTIONS.LEFT,
  A: DIRECTIONS.LEFT,
  d: DIRECTIONS.RIGHT,
  D: DIRECTIONS.RIGHT,
};

const ARROW_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

export function createInput(target) {
  const win = target || (typeof window !== 'undefined' ? window : null);

  let desiredDir = DIRECTIONS.NONE;
  let paused = false;
  let restartFlag = false;

  function handleKeyDown(event) {
    const key = event.key;

    if (ARROW_KEYS.has(key) && typeof event.preventDefault === 'function') {
      event.preventDefault();
    }

    if (Object.prototype.hasOwnProperty.call(KEY_TO_DIR, key)) {
      desiredDir = KEY_TO_DIR[key];
      return;
    }

    if (key === 'p' || key === 'P') {
      paused = !paused;
      return;
    }

    if (key === 'r' || key === 'R') {
      restartFlag = true;
    }
  }

  if (win && typeof win.addEventListener === 'function') {
    win.addEventListener('keydown', handleKeyDown);
  }

  return {
    getDesiredDirection() {
      return desiredDir;
    },
    isPaused() {
      return paused;
    },
    consumeRestart() {
      const value = restartFlag;
      restartFlag = false;
      return value;
    },
    resetDirection() {
      desiredDir = DIRECTIONS.NONE;
    },
    _handleKeyDown: handleKeyDown,
  };
}
