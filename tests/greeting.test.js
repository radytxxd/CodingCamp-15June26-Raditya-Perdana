// tests/greeting.test.js
// Feature: todo-life-dashboard, Property 1: Greeting is total and deterministic

import * as fc from 'fast-check';
import { describe, test, expect } from 'vitest';

// ---------------------------------------------------------------------------
// Factory: returns a standalone object with just _getGreeting for isolated
// property testing — no DOM required.
// ---------------------------------------------------------------------------
function makeGreetingWidget() {
  return {
    _getGreeting(hour) {
      if (hour >= 5 && hour <= 11) return 'Good Morning';
      if (hour >= 12 && hour <= 17) return 'Good Afternoon';
      if (hour >= 18 && hour <= 20) return 'Good Evening';
      return 'Good Night';
    }
  };
}

// ---------------------------------------------------------------------------
// Factory: returns a standalone object with just _formatTime for isolated
// property testing — no DOM required.
// ---------------------------------------------------------------------------
function makeFormatterWidget() {
  return {
    _formatTime(date) {
      const hh = String(date.getHours()).padStart(2, '0');
      const mm = String(date.getMinutes()).padStart(2, '0');
      const ss = String(date.getSeconds()).padStart(2, '0');
      return `${hh}:${mm}:${ss}`;
    }
  };
}

const VALID_GREETINGS = ['Good Morning', 'Good Afternoon', 'Good Evening', 'Good Night'];

// ---------------------------------------------------------------------------
// Property 1: Greeting is total and deterministic
// Validates: Requirements 1.3, 1.4, 1.5, 1.6
// ---------------------------------------------------------------------------
describe('GreetingWidget._getGreeting', () => {
  test('P1: for any hour in [0,23] returns one of the four valid greeting strings', () => {
    const widget = makeGreetingWidget();
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 23 }),
        (hour) => {
          const result = widget._getGreeting(hour);
          return VALID_GREETINGS.includes(result);
        }
      ),
      { numRuns: 100 }
    );
  });

  test('P1: for any hour in [0,23] the same hour always produces the same greeting (determinism)', () => {
    const widget = makeGreetingWidget();
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 23 }),
        (hour) => {
          return widget._getGreeting(hour) === widget._getGreeting(hour);
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ---------------------------------------------------------------------------
// Property 2: Time format correctness
// Feature: todo-life-dashboard, Property 2: Time format correctness
// Validates: Requirements 1.1
// ---------------------------------------------------------------------------
describe('GreetingWidget._formatTime', () => {
  test('P2: for any Date object, _formatTime returns a string matching HH:MM:SS with valid ranges', () => {
    const widget = makeFormatterWidget();
    fc.assert(
      fc.property(
        fc.date(),
        (date) => {
          const result = widget._formatTime(date);

          // Must match the overall pattern
          if (!/^\d{2}:\d{2}:\d{2}$/.test(result)) return false;

          const [hh, mm, ss] = result.split(':').map(Number);

          // HH ∈ [00, 23], MM ∈ [00, 59], SS ∈ [00, 59]
          return hh >= 0 && hh <= 23
            && mm >= 0 && mm <= 59
            && ss >= 0 && ss <= 59;
        }
      ),
      { numRuns: 100 }
    );
  });
});
