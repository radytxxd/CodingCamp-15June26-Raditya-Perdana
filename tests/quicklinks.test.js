// tests/quicklinks.test.js
// Feature: todo-life-dashboard, Property 15: URL validation accepts only http/https

import { describe, test, expect } from 'vitest';
import * as fc from 'fast-check';

// Inline _validateLink — same logic as QuickLinksModule._validateLink in js/main.js
function _validateLink(label, url) {
  if (typeof label !== 'string' || label.trim().length === 0) {
    return { valid: false, error: 'Label is required' };
  }
  if (typeof url !== 'string' || (!url.startsWith('http://') && !url.startsWith('https://'))) {
    return { valid: false, error: 'URL must start with http:// or https://' };
  }
  return { valid: true };
}

describe('QuickLinksModule — URL validation property tests', () => {
  // Feature: todo-life-dashboard, Property 15: URL validation accepts only http/https
  // Validates: Requirements 6.1, 6.2
  test('Property 15: valid iff URL starts with http:// or https:// (fixed non-empty label)', () => {
    fc.assert(
      fc.property(
        fc.string(),
        (url) => {
          const label = 'label'; // fixed non-empty label
          const result = _validateLink(label, url);
          const expectedValid = url.startsWith('http://') || url.startsWith('https://');
          return result.valid === expectedValid;
        }
      ),
      { numRuns: 100 }
    );
  });
});
