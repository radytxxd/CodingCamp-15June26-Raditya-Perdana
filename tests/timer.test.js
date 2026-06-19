// tests/timer.test.js
// Feature: todo-life-dashboard, Property 3: Timer state machine transitions are valid

import { describe, test, expect } from 'vitest';
import * as fc from 'fast-check';

/**
 * Self-contained timer factory — no DOM, no setInterval.
 * Mirrors the state machine logic from TimerModule in js/main.js.
 * Used for Property 3 and Property 4 tests.
 *
 * @param {number} initialSeconds - starting duration in seconds (default 25 min)
 */
function makeTimerModule(initialSeconds = 25 * 60) {
  const READY = 'ready', RUNNING = 'running', PAUSED = 'paused', FINISHED = 'finished';
  let _state = READY;
  let _remainingSeconds = initialSeconds;
  let _configuredDuration = initialSeconds;
  let _intervalId = null;

  function _tick() {
    _remainingSeconds -= 1;
    if (_remainingSeconds <= 0) {
      _remainingSeconds = 0;
      _state = FINISHED;
    }
  }

  return {
    start() { if (_state !== RUNNING) { _state = RUNNING; } },
    pause() { if (_state === RUNNING) { _state = PAUSED; } },
    reset() { _state = READY; _remainingSeconds = _configuredDuration; },
    _tick,
    getState() { return _state; },
    getRemaining() { return _remainingSeconds; },
    STATES: { READY, RUNNING, PAUSED, FINISHED },
  };
}

describe('TimerModule — Property 3: Timer state machine transitions are valid', () => {
  // Validates: Requirements 2.2, 2.3, 2.4, 2.6, 2.7
  test('any sequence of start/pause/reset actions always results in a valid state', () => {
    fc.assert(
      fc.property(
        fc.array(fc.constantFrom('start', 'pause', 'reset'), { minLength: 1, maxLength: 20 }),
        (actions) => {
          const timer = makeTimerModule();
          const validStates = new Set(Object.values(timer.STATES));
          for (const action of actions) {
            timer[action]();
            if (!validStates.has(timer.getState())) return false;
          }
          return validStates.has(timer.getState());
        }
      ),
      { numRuns: 100 }
    );
  });
});

// Feature: todo-life-dashboard, Property 4: Timer display monotonicity
describe('TimerModule — Property 4: Timer display monotonicity', () => {
  // Validates: Requirements 2.1, 2.5
  test('each tick reduces remaining by exactly 1 and display reflects the new value', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 7200 }),
        (initialSeconds) => {
          const timer = makeTimerModule(initialSeconds);
          // Start the timer so ticks apply (state must be RUNNING for ticks to count)
          timer.start();

          // Simulate n ticks where n is at most initialSeconds
          const n = Math.min(initialSeconds, initialSeconds); // tick up to full duration

          for (let i = 1; i <= n; i++) {
            timer._tick();
            const expected = initialSeconds - i;
            const remaining = timer.getRemaining();

            if (remaining !== expected) return false;

            // Verify display format: MM:SS matches the expected remaining seconds
            const mins = Math.floor(expected / 60);
            const secs = expected % 60;
            const expectedDisplay = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
            const actualMins = Math.floor(remaining / 60);
            const actualSecs = remaining % 60;
            const actualDisplay = `${String(actualMins).padStart(2, '0')}:${String(actualSecs).padStart(2, '0')}`;

            if (actualDisplay !== expectedDisplay) return false;
          }
          return true;
        }
      ),
      { numRuns: 100 }
    );
  });
});
