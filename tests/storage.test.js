// Feature: todo-life-dashboard, Property 18: StorageService get always returns a value
// Feature: todo-life-dashboard, Property 5: Pomodoro duration persistence round-trip

import * as fc from 'fast-check';
import { describe, test, expect } from 'vitest';

// ---------------------------------------------------------------------------
// Factory: creates a StorageService-like object backed by a mock storage.
// Mirrors the design of the real StorageService in js/main.js without
// coupling the tests to the DOM or the real localStorage global.
// ---------------------------------------------------------------------------
function makeStorageService(storage) {
  return {
    KEYS: {
      TASKS: 'tasks',
      QUICK_LINKS: 'quickLinks',
      POMO_DURATION: 'pomoDuration',
      SORT_ORDER: 'sortOrder',
      THEME: 'theme',
    },
    get(key, defaultValue) {
      try {
        const raw = storage.getItem(key);
        if (raw === null) return defaultValue;
        return JSON.parse(raw) ?? defaultValue;
      } catch {
        return defaultValue;
      }
    },
    set(key, value) {
      try {
        storage.setItem(key, JSON.stringify(value));
      } catch (e) {
        /* noop in tests */
      }
    },
  };
}

function makeMockStorage() {
  const store = {};
  return {
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => {
      store[k] = v;
    },
    clear: () => {
      Object.keys(store).forEach((k) => delete store[k]);
    },
  };
}

// ---------------------------------------------------------------------------
// Property 18: StorageService get always returns a value
// Validates: Requirements 8.2, 3.5, 5.6, 6.7, 7.5
// ---------------------------------------------------------------------------
describe('Property 18: StorageService get always returns a value', () => {
  test('get never throws and returns defaultValue when key is absent', () => {
    // Validates: Requirements 8.2, 3.5, 5.6, 6.7, 7.5
    fc.assert(
      fc.property(fc.string(), fc.anything(), (key, defaultValue) => {
        const mockStorage = makeMockStorage();
        const service = makeStorageService(mockStorage);

        // Key is absent — getItem returns null
        const result = service.get(key, defaultValue);

        expect(result).toStrictEqual(defaultValue);
      }),
      { numRuns: 100 }
    );
  });

  test('get never throws and returns defaultValue when storage contains corrupt JSON', () => {
    // Validates: Requirements 8.2, 3.5, 5.6, 6.7, 7.5
    fc.assert(
      fc.property(fc.string(), fc.anything(), (key, defaultValue) => {
        const mockStorage = makeMockStorage();
        // Inject corrupt / unparseable JSON for the given key
        mockStorage.setItem(key, '{invalid json{{');
        const service = makeStorageService(mockStorage);

        const result = service.get(key, defaultValue);

        expect(result).toStrictEqual(defaultValue);
      }),
      { numRuns: 100 }
    );
  });

  test('get never throws and returns defaultValue for various corrupt JSON payloads', () => {
    // Validates: Requirements 8.2, 3.5, 5.6, 6.7, 7.5
    // Use fc.string() as the corrupt payload — most arbitrary strings are invalid JSON
    fc.assert(
      fc.property(
        fc.string(),
        fc.anything(),
        fc.string().filter((s) => {
          try {
            JSON.parse(s);
            return false; // skip valid JSON strings
          } catch {
            return true; // only keep strings that fail JSON.parse
          }
        }),
        (key, defaultValue, corruptPayload) => {
          const mockStorage = makeMockStorage();
          mockStorage.setItem(key, corruptPayload);
          const service = makeStorageService(mockStorage);

          let result;
          let threw = false;
          try {
            result = service.get(key, defaultValue);
          } catch {
            threw = true;
          }

          // Must never throw
          expect(threw).toBe(false);
          // Must return the defaultValue when JSON is invalid
          expect(result).toStrictEqual(defaultValue);
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ---------------------------------------------------------------------------
// Property 5: Pomodoro duration persistence round-trip
// Validates: Requirements 3.4, 3.5, 8.1, 8.2
// ---------------------------------------------------------------------------
describe('Property 5: Pomodoro duration persistence round-trip', () => {
  test('set then get returns the same integer duration', () => {
    // Validates: Requirements 3.4, 3.5, 8.1, 8.2
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 120 }), (duration) => {
        const mockStorage = makeMockStorage();
        const service = makeStorageService(mockStorage);

        service.set(service.KEYS.POMO_DURATION, duration);
        const result = service.get(service.KEYS.POMO_DURATION, 25);

        expect(result).toBe(duration);
      }),
      { numRuns: 100 }
    );
  });
});
