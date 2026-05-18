import test from 'node:test';
import assert from 'node:assert/strict';

import { createInput } from '../src/input.js';
import { DIRECTIONS } from '../src/entities.js';

// Minimal stand-in for `window`. createInput only needs addEventListener so
// it can register its keydown handler; tests dispatch keys by calling
// target.dispatch, which invokes the listener that was registered through
// addEventListener.
function fakeTarget() {
  const listeners = {};
  return {
    addEventListener(name, fn) {
      listeners[name] = fn;
    },
    dispatch(name, event) {
      if (listeners[name]) listeners[name](event);
    },
  };
}

test('arrow keys map to the matching direction', () => {
  const target = fakeTarget();
  const input = createInput(target);
  target.dispatch('keydown', { key: 'ArrowRight', preventDefault() {} });
  assert.deepEqual(input.getDesiredDirection(), DIRECTIONS.RIGHT);
  target.dispatch('keydown', { key: 'w', preventDefault() {} });
  assert.deepEqual(input.getDesiredDirection(), DIRECTIONS.UP);
});

test('P toggles paused; R sets a one-shot restart flag', () => {
  const target = fakeTarget();
  const input = createInput(target);
  assert.equal(input.isPaused(), false);
  target.dispatch('keydown', { key: 'P', preventDefault() {} });
  assert.equal(input.isPaused(), true);
  target.dispatch('keydown', { key: 'p', preventDefault() {} });
  assert.equal(input.isPaused(), false);

  assert.equal(input.consumeRestart(), false);
  target.dispatch('keydown', { key: 'R', preventDefault() {} });
  assert.equal(input.consumeRestart(), true);
  // One-shot: the flag is cleared after being consumed.
  assert.equal(input.consumeRestart(), false);
});

test('consumeRestart also clears the paused flag (regression for v1 review issue 4)', () => {
  // Pre-fix: pressing P during the lost/won overlay flipped paused=true,
  // and then pressing R reset the game state but left input.isPaused()
  // stuck at true, so the freshly-restarted game opened behind the
  // PAUSADO overlay and ignored ticks until the user pressed P again.
  const target = fakeTarget();
  const input = createInput(target);
  target.dispatch('keydown', { key: 'p', preventDefault() {} });
  assert.equal(input.isPaused(), true);
  target.dispatch('keydown', { key: 'r', preventDefault() {} });
  assert.equal(input.consumeRestart(), true);
  assert.equal(input.isPaused(), false, 'restart must clear pause');
});

test('consumeRestart with no pending restart leaves pause untouched', () => {
  const target = fakeTarget();
  const input = createInput(target);
  target.dispatch('keydown', { key: 'p', preventDefault() {} });
  assert.equal(input.isPaused(), true);
  // No R press: consumeRestart returns false and pause must remain set.
  assert.equal(input.consumeRestart(), false);
  assert.equal(input.isPaused(), true);
});

test('arrow keys preventDefault to avoid page scroll; non-arrow keys do not', () => {
  const target = fakeTarget();
  createInput(target);
  let prevented = false;
  target.dispatch('keydown', {
    key: 'ArrowDown',
    preventDefault() { prevented = true; },
  });
  assert.equal(prevented, true);

  prevented = false;
  target.dispatch('keydown', {
    key: 'w',
    preventDefault() { prevented = true; },
  });
  assert.equal(prevented, false);
});
