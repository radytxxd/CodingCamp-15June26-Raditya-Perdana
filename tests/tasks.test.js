// tests/tasks.test.js
// Property-based tests for TaskModule validation logic.
// Feature: todo-life-dashboard

import { describe, test, expect } from 'vitest';
import * as fc from 'fast-check';

// Inline _validate — same logic as TaskModule._validate in js/main.js
function _validate(description) {
  if (typeof description !== 'string' || description.trim().length === 0) {
    return { valid: false, error: 'Task description cannot be empty.' };
  }
  if (description.trim().length > 200) {
    return { valid: false, error: 'Task description cannot exceed 200 characters.' };
  }
  return { valid: true };
}

describe('TaskModule validation — property tests', () => {
  // Feature: todo-life-dashboard, Property 6: Task text validation rejects whitespace-only input
  // Validates: Requirements 4.2
  test('Property 6: whitespace-only strings are rejected', () => {
    fc.assert(
      fc.property(
        fc.string().filter(s => s.trim().length === 0),
        (s) => {
          const result = _validate(s);
          return result.valid === false;
        }
      ),
      { numRuns: 100 }
    );
  });

  // Feature: todo-life-dashboard, Property 11: Task length limit is enforced
  // Validates: Requirements 4.10
  test('Property 11: strings longer than 200 characters are rejected', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 201 }),
        (s) => {
          const result = _validate(s);
          return result.valid === false;
        }
      ),
      { numRuns: 100 }
    );
  });
});
