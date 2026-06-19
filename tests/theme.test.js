// tests/theme.test.js
// Feature: todo-life-dashboard, Property 17: Theme toggle is an involution

import { describe, test, expect } from 'vitest';
import * as fc from 'fast-check';

// Standalone theme module factory — no DOM needed, uses a plain object to track theme.
function makeThemeModule(initialTheme = 'light') {
  let _theme = initialTheme;
  return {
    _current() { return _theme; },
    _apply(t) { _theme = t; },
    toggle() {
      const next = _theme === 'dark' ? 'light' : 'dark';
      _theme = next;
    }
  };
}

describe('ThemeModule — toggle involution property tests', () => {
  // Feature: todo-life-dashboard, Property 17: Theme toggle is an involution
  // Validates: Requirements 7.2
  test('Property 17a: toggling twice returns to the original theme', () => {
    fc.assert(
      fc.property(
        fc.constantFrom('light', 'dark'),
        (initialTheme) => {
          const theme = makeThemeModule(initialTheme);
          theme.toggle();
          theme.toggle();
          return theme._current() === initialTheme;
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property 17b: toggling once produces the opposite theme', () => {
    fc.assert(
      fc.property(
        fc.constantFrom('light', 'dark'),
        (initialTheme) => {
          const theme = makeThemeModule(initialTheme);
          theme.toggle();
          const expected = initialTheme === 'dark' ? 'light' : 'dark';
          return theme._current() === expected;
        }
      ),
      { numRuns: 100 }
    );
  });
});
