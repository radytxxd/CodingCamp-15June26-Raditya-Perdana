# Implementation Plan: To-Do List Life Dashboard

## Overview

Build a zero-dependency single-page web application using vanilla HTML, CSS, and JavaScript. The implementation is broken into incremental steps: project scaffold → core utilities → individual widget modules → styling → testing. Each step wires into the previous so no code is left orphaned.

---

## Tasks

- [x] 1. Scaffold project structure and entry-point files
  - Create directory layout: `index.html`, `css/style.css`, `js/main.js`
  - Write the full `index.html` shell: `<!DOCTYPE html>`, `<head>` with charset / viewport meta, link to `css/style.css`, the theme-restore inline `<script>` in `<head>`, semantic `<body>` sections (`<header>`, `<main>`, `<section>` per widget), and `<script src="js/main.js" defer>`
  - Add the theme-restore inline script exactly as specified in the design (reads `localStorage.theme`, sets `data-theme` on `<html>` before body parses)
  - Leave `css/style.css` and `js/main.js` as empty stubs
  - _Requirements: 9.1, 9.2, 7.4_

- [x] 2. Implement `StorageService` and `UIHelpers` utilities
  - [x] 2.1 Implement `StorageService` in `js/main.js`
    - Define `StorageService.KEYS` constants object (`TASKS`, `QUICK_LINKS`, `POMO_DURATION`, `SORT_ORDER`, `THEME`)
    - Implement `StorageService.get(key, defaultValue)` — `JSON.parse` with `SyntaxError` catch returning `defaultValue`; return `defaultValue` when `getItem` returns `null`
    - Implement `StorageService.set(key, value)` — `JSON.stringify` + `setItem`, catching `QuotaExceededError` and any other exception by calling `UIHelpers.showNotification`
    - _Requirements: 8.1, 8.2, 8.3, 8.5_

  - [x] 2.2 Write property test for `StorageService.get` safety (Property 18)
    - **Property 18: StorageService get always returns a value**
    - **Validates: Requirements 8.2, 3.5, 5.6, 6.7, 7.5**
    - Use `fc.string()` as key and `fc.anything()` as default; inject corrupt JSON into a mock storage; assert `get` never throws and always returns `defaultValue`

  - [x] 2.3 Write property test for Pomodoro duration persistence round-trip (Property 5)
    - **Property 5: Pomodoro duration persistence round-trip**
    - **Validates: Requirements 3.4, 3.5, 8.1, 8.2**
    - Use `fc.integer({ min: 1, max: 120 })`; call `StorageService.set(KEYS.POMO_DURATION, d)` then `StorageService.get(KEYS.POMO_DURATION, 25)`; assert returned value equals `d`

  - [x] 2.4 Implement `UIHelpers` in `js/main.js`
    - Implement `UIHelpers.showError(element, message)` — inserts or updates an inline `<span class="error-msg">` adjacent to `element`
    - Implement `UIHelpers.clearError(element)` — removes the adjacent error span if present
    - Implement `UIHelpers.showNotification(message)` — creates a non-blocking toast/banner element, appends to `<body>`, auto-removes after 4 s
    - _Requirements: 8.5, 3.3, 4.2, 6.2_

- [ ] 3. Implement `GreetingWidget`
  - [x] 3.1 Implement `GreetingWidget._getGreeting(hour)` pure function
    - Return `"Good Morning"` for hour 5–11, `"Good Afternoon"` for 12–17, `"Good Evening"` for 18–20, `"Good Night"` for 21–23 and 0–4
    - _Requirements: 1.3, 1.4, 1.5, 1.6_

  - [ ] 3.2 Write property test for greeting totality and determinism (Property 1)
    - **Property 1: Greeting is total and deterministic**
    - **Validates: Requirements 1.3, 1.4, 1.5, 1.6**
    - Use `fc.integer({ min: 0, max: 23 })`; assert return value is one of the four greeting strings, and same hour always returns same result

  - [ ] 3.3 Implement `GreetingWidget._tick()` and `GreetingWidget.init()`
    - `_tick()`: call `new Date()`, format time as `HH:MM:SS` with zero-padding, format date as `<DayOfWeek>, <MonthName> <Day>, <Year>`, call `_getGreeting(hour)`, and write all three into their respective DOM elements
    - `init()`: call `_tick()` immediately, then set a 1 000 ms `setInterval` calling `_tick()`
    - Wire to the `<section id="greeting">` elements in `index.html`
    - _Requirements: 1.1, 1.2, 1.7_

  - [ ] 3.4 Write property test for time format correctness (Property 2)
    - **Property 2: Time format correctness**
    - **Validates: Requirements 1.1**
    - Use `fc.date()`; pass each date to the formatting function extracted from `_tick()`; assert output matches `/^\d{2}:\d{2}:\d{2}$/` with HH ∈ [00,23], MM ∈ [00,59], SS ∈ [00,59]

- [ ] 4. Implement `TimerModule`
  - [x] 4.1 Implement timer state machine core (`_state`, `_remainingSeconds`, `_intervalId`)
    - Define state constants: `READY`, `RUNNING`, `PAUSED`, `FINISHED`
    - Implement `start()`: guard if already `RUNNING`; clear any existing interval; set state to `RUNNING`; start 1 s interval calling `_tick()`; call `_render()`
    - Implement `pause()`: guard if not `RUNNING`; clear interval; set state to `PAUSED`; call `_render()`
    - Implement `reset()`: clear interval; set state to `READY`; restore `_remainingSeconds` to configured duration; call `_render()`
    - Implement `_tick()`: decrement `_remainingSeconds`; if reaches 0 clear interval and set state to `FINISHED`; call `_render()`
    - _Requirements: 2.2, 2.3, 2.4, 2.5_

  - [ ] 4.2 Write property test for timer state machine validity (Property 3)
    - **Property 3: Timer state machine transitions are valid**
    - **Validates: Requirements 2.2, 2.3, 2.4, 2.6, 2.7**
    - Use `fc.array(fc.constantFrom('start', 'pause', 'reset'), { minLength: 1, maxLength: 20 })`; apply each action to a fresh `TimerModule` instance; assert state is always one of the four valid states after every step

  - [ ] 4.3 Implement `TimerModule._render()` and `TimerModule.init()`
    - `_render()`: format `_remainingSeconds` as `MM:SS`; update display element; update state indicator text; enable/disable Start, Stop, Reset buttons per the state→button table in the design
    - `isRunning()`: return `_state === RUNNING`
    - `_applyDuration(minutes)`: set `_remainingSeconds = minutes * 60`; call `_render()`
    - `init()`: read `pomoDuration` from `StorageService`; call `_applyDuration`; wire button click listeners; call `_render()`
    - _Requirements: 2.1, 2.6, 2.7_

  - [ ] 4.4 Write property test for timer display monotonicity (Property 4)
    - **Property 4: Timer display monotonicity**
    - **Validates: Requirements 2.1, 2.5**
    - Use `fc.integer({ min: 1, max: 7200 })` for initial seconds; simulate `n` ticks; assert remaining seconds equals `initialSeconds - n` and display reflects that value exactly

- [ ] 5. Implement configurable Pomodoro duration
  - [ ] 5.1 Implement duration input wiring in `TimerModule` / inline in `init()`
    - Read the numeric duration `<input>` and submit/change event; validate: must be a positive integer between 1 and 120 inclusive; reject `NaN`, floats, values outside range
    - If `TimerModule.isRunning()`: call `UIHelpers.showNotification` with the "will apply after current session" message; persist the new value to `StorageService` without changing the running timer display
    - If not running: clear any error, call `_applyDuration(newValue)`, persist to `StorageService`
    - On invalid input: call `UIHelpers.showError` with a descriptive message; retain previous duration
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.6_

  - [ ] 5.2 Add duration default and restoration on page load
    - In `TimerModule.init()`, after reading `StorageService.get(KEYS.POMO_DURATION, 25)`, validate the stored value is an integer in [1, 120]; fall back to 25 if not
    - Set the duration `<input>` value to reflect the loaded duration
    - _Requirements: 3.5_

- [ ] 6. Implement `TaskModule`
  - [x] 6.1 Implement `TaskModule._validate(description)` and ID generation helper
    - `_validate`: return `{ valid: false, error: '...' }` for empty string, whitespace-only string, or string with `trim().length > 200`; return `{ valid: true }` otherwise
    - ID generator: use `crypto.randomUUID()` with fallback to `Date.now().toString(36) + Math.random().toString(36).slice(2)`
    - _Requirements: 4.1, 4.2, 4.10_

  - [ ] 6.2 Write property test for task text validation — whitespace rejection (Property 6)
    - **Property 6: Task text validation rejects whitespace-only input**
    - **Validates: Requirements 4.2**
    - Use `fc.string().filter(s => s.trim().length === 0)`; assert `_validate` returns `{ valid: false }`

  - [ ] 6.3 Write property test for task length limit enforcement (Property 11)
    - **Property 11: Task length limit is enforced**
    - **Validates: Requirements 4.10**
    - Use `fc.string({ minLength: 201 })`; assert `_validate` returns `{ valid: false }`

  - [ ] 6.4 Implement `TaskModule.addTask`, `editTask`, `toggleTask`, `deleteTask`
    - `addTask(description)`: call `_validate`; on failure show inline error on input; on success push `{ id, text: description.trim(), done: false }` to array, clear error, call `_render()` and `_save()`
    - `editTask(id, newDescription)`: call `_validate`; on failure show inline error, retain original text; on success update matching task text, call `_render()` and `_save()`
    - `toggleTask(id)`: flip `done` on matching task; remove/add strikethrough + opacity styles; call `_save()`
    - `deleteTask(id)`: filter task out of array; call `_render()` and `_save()`
    - `_save()`: call `StorageService.set(KEYS.TASKS, this._tasks)`
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8_

  - [ ] 6.5 Write property test for task addition preserving data (Property 7)
    - **Property 7: Task addition grows the list and preserves data**
    - **Validates: Requirements 4.1**
    - Use `fc.array(taskArb)` + valid `fc.string` description; assert list length +1, `text === desc.trim()`, `done === false`

  - [ ] 6.6 Write property test for task toggle involution (Property 8)
    - **Property 8: Task toggle is an involution**
    - **Validates: Requirements 4.5, 4.6**
    - Use `fc.boolean()` as initial `done`; toggle twice; assert `done` equals original value

  - [ ] 6.7 Write property test for task deletion precision (Property 9)
    - **Property 9: Task deletion removes exactly the target**
    - **Validates: Requirements 4.7**
    - Use `fc.array(taskArb, { minLength: 1 })`; pick a random task; `deleteTask`; assert target is absent and all other tasks unchanged

  - [ ] 6.8 Write property test for task persistence round-trip (Property 10)
    - **Property 10: Task persistence round-trip**
    - **Validates: Requirements 4.8, 4.9, 8.1, 8.2**
    - Use `fc.array(taskArb)`; serialize then deserialize via `StorageService`; assert all `id`, `text`, `done` fields equal originals

- [ ] 7. Checkpoint — Core modules passing
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 8. Implement `TaskModule` sorting
  - [ ] 8.1 Implement `TaskModule._sortedTasks()` and `setSortOrder(order)`
    - `_sortedTasks()`: return a copy of `_tasks` sorted per `_sortOrder` — "default" returns as-is, "alphabetical" uses `localeCompare(b.text, undefined, { sensitivity: 'base' })`, "status" places `done === false` tasks first preserving relative order within each group
    - `setSortOrder(order)`: update `_sortOrder`, persist to `StorageService.set(KEYS.SORT_ORDER, order)`, call `_render()`
    - `_render()` uses `_sortedTasks()` for display order but writes `_tasks` (unsorted) to `localStorage` via `_save()`
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5_

  - [ ] 8.2 Write property test for alphabetical sort correctness (Property 12)
    - **Property 12: Alphabetical sort is case-insensitive and stable within groups**
    - **Validates: Requirements 5.3**
    - Use `fc.array(taskArb)`; apply "alphabetical" sort; check every adjacent pair satisfies `a.text.localeCompare(b.text, undefined, { sensitivity: 'base' }) <= 0`

  - [ ] 8.3 Write property test for status sort ordering (Property 13)
    - **Property 13: Status sort places all incomplete tasks before complete tasks**
    - **Validates: Requirements 5.4**
    - Use `fc.array(taskArb)`; apply "status" sort; assert every `done === false` task appears before every `done === true` task

  - [ ] 8.4 Write property test for sort immutability of stored data (Property 14)
    - **Property 14: Sort order does not mutate stored insertion order**
    - **Validates: Requirements 5.2**
    - Use `fc.array(taskArb)`; record insertion order IDs; call `setSortOrder("alphabetical")` then `setSortOrder("status")`; read `StorageService.get(KEYS.TASKS, [])`; assert IDs are in original insertion order

  - [ ] 8.5 Wire sort `<select>` element and restore on page load
    - In `TaskModule.init()`: read `StorageService.get(KEYS.SORT_ORDER, 'default')`; set select value; add `change` listener calling `setSortOrder`
    - _Requirements: 5.5, 5.6_

- [ ] 9. Implement `QuickLinksModule`
  - [x] 9.1 Implement `QuickLinksModule._validateLink(label, url)`
    - Return `{ valid: false, error: 'Label is required' }` for empty/whitespace label
    - Return `{ valid: false, error: 'URL must start with http:// or https://' }` for URL not starting with `http://` or `https://`
    - Return `{ valid: true }` when both pass
    - _Requirements: 6.1, 6.2_

  - [ ] 9.2 Write property test for URL validation (Property 15)
    - **Property 15: URL validation accepts only http/https**
    - **Validates: Requirements 6.1, 6.2**
    - Use `fc.string()` as URL with a non-empty label; assert `_validateLink` returns `valid: true` iff URL starts with `http://` or `https://`

  - [ ] 9.3 Implement `QuickLinksModule.addLink`, `deleteLink`, `_render()`, and `init()`
    - `addLink(label, url)`: call `_validateLink`; on failure show inline error; on success push `{ id, label, url }`, call `_render()` and `_save()`
    - `deleteLink(id)`: filter link out; call `_render()` and `_save()`
    - `_render()`: clear links container; for each link create a `<button>` opening the URL with `target="_blank" rel="noopener noreferrer"` plus a delete control with `aria-label`
    - `_save()`: call `StorageService.set(KEYS.QUICK_LINKS, this._links)`
    - `init()`: read links from `StorageService.get(KEYS.QUICK_LINKS, [])`; call `_render()`; wire add-link form submit listener
    - _Requirements: 6.1, 6.3, 6.4, 6.5, 6.6, 6.7_

  - [ ] 9.4 Write property test for quick link persistence round-trip (Property 16)
    - **Property 16: Quick link persistence round-trip**
    - **Validates: Requirements 6.5, 6.6, 8.1**
    - Use `fc.array(linkArb)`; serialize then deserialize via `StorageService`; assert all `id`, `label`, `url` fields equal originals

- [ ] 10. Implement `ThemeModule`
  - [x] 10.1 Implement `ThemeModule._apply(theme)`, `toggle()`, and `init()`
    - `_apply(theme)`: set `document.documentElement.setAttribute('data-theme', theme)`
    - `_current()`: return `document.documentElement.getAttribute('data-theme')` or `'light'`
    - `toggle()`: compute opposite theme; call `_apply`; call `StorageService.set(KEYS.THEME, newTheme)` (silently ignore write errors per requirement 7.3)
    - `init()`: read `StorageService.get(KEYS.THEME, 'light')`; validate it is `'light'` or `'dark'`, fall back to `'light'`; call `_apply`; wire the toggle control `click` listener
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5_

  - [ ] 10.2 Write property test for theme toggle involution (Property 17)
    - **Property 17: Theme toggle is an involution**
    - **Validates: Requirements 7.2**
    - Use `fc.constantFrom('light', 'dark')` as initial theme; toggle twice; assert theme equals initial; toggle once from each; assert opposite

- [ ] 11. Wire `App.init()` and `DOMContentLoaded` bootstrap
  - Create `App.init()` that calls `GreetingWidget.init()`, `TimerModule.init()`, `TaskModule.init()`, `QuickLinksModule.init()`, `ThemeModule.init()` in order
  - Attach `App.init` to `document.addEventListener('DOMContentLoaded', App.init)`
  - Verify `StorageService` reads happen exactly once per key during `init` (structure the code so no re-reads occur during user interactions)
  - _Requirements: 8.4, 9.1_

- [ ] 12. Style the dashboard with `css/style.css`
  - [ ] 12.1 Define CSS custom properties for theming
    - Define all color tokens (background, surface, text, accent, border, error) under `[data-theme="light"]` and `[data-theme="dark"]` selectors on `:root` / `html`
    - Apply tokens throughout all component styles so toggling `data-theme` switches the full palette
    - _Requirements: 7.1, 7.2_

  - [ ] 12.2 Implement responsive grid layout
    - Use CSS Grid or Flexbox to lay out the four widget sections inside `<main>`
    - Ensure at viewport widths 320px–2560px: no horizontal overflow on `<body>`, no content clipped outside its container, no truncated text without affordance
    - Use `box-sizing: border-box` globally; `max-width` + padding on containers
    - _Requirements: 9.3_

  - [ ] 12.3 Style individual widget components
    - Style `<header>` greeting section: large time display, date line, greeting text
    - Style timer section: MM:SS display, state badge, control buttons, duration input + error span
    - Style task section: add-task input row, sort dropdown, task list items (strikethrough + opacity for done items), edit/delete controls
    - Style quick-links section: add-link form, link button grid with delete controls
    - Style theme toggle button in header; ensure focus ring visible
    - Style toast notification (fixed position, auto-dismiss)
    - _Requirements: 4.5, 7.1, 9.4_

  - [ ] 12.4 Ensure semantic HTML and accessibility attributes in `index.html`
    - Verify every interactive control has an associated `<label>` or `aria-label`
    - Verify all controls are reachable by Tab and activatable by Enter/Space (native `<button>` and `<input>` already handle this; icon-only buttons need explicit `aria-label`)
    - Use semantic elements: `<header>`, `<main>`, `<section>`, `<button>`, `<input>`, `<label>`
    - _Requirements: 9.4_

- [ ] 13. Checkpoint — Full integration
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 14. Set up test infrastructure and write unit tests
  - [ ] 14.1 Set up Vitest and fast-check
    - Create `package.json` with `vitest` and `fast-check` as dev dependencies (exact pinned versions)
    - Add `"test": "vitest --run"` script
    - Create `tests/` directory with `setup.js` configuring jsdom environment
    - Create `vitest.config.js` pointing to setup file and specifying jsdom environment
    - _Requirements: 9.1_

  - [ ] 14.2 Write unit tests for `GreetingWidget`
    - Test `_getGreeting` for exact output at hours 0, 4, 5, 11, 12, 17, 18, 20, 21, 23
    - Test `_tick()` time format: 0 s → "00:00:00", 65 s represented → "00:01:05"
    - _Requirements: 1.1, 1.3, 1.4, 1.5, 1.6_

  - [ ] 14.3 Write unit tests for `TimerModule`
    - Test MM:SS formatting: 0 s → "00:00", 65 s → "01:05"
    - Test Finished state: countdown from 1 s → after one tick state is `FINISHED`, no further decrement
    - Test button enable/disable for all four states
    - Test duration change while Running: informational message shown, countdown unaffected
    - Test invalid duration values: 0, -1, 121, `"abc"`, 1.5 each produce error message
    - _Requirements: 2.1, 2.5, 2.6, 3.1, 3.3, 3.6_

  - [ ] 14.4 Write unit tests for `TaskModule` CRUD and validation
    - Test add with valid description: task appended, `done === false`
    - Test add with empty / whitespace input: no task created, error shown
    - Test edit with valid text: task text updated
    - Test edit with empty input: original text retained, error shown
    - Test delete: task removed, others unchanged
    - Test `done` toggle styles applied/removed
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7_

  - [ ] 14.5 Write unit tests for `QuickLinksModule` validation
    - Valid `http://` and `https://` URLs pass
    - `ftp://`, `mailto:`, relative paths, empty string fail
    - Empty label produces error
    - _Requirements: 6.1, 6.2_

  - [ ] 14.6 Write unit tests for `StorageService` and error paths
    - `QuotaExceededError` on set: toast shown; in-memory state unaffected
    - Corrupt JSON in `get`: returns default value, no exception thrown
    - Missing key in `get`: returns default value
    - Theme persistence: `set` then `get` returns correct value; missing/corrupt key → `'light'`
    - _Requirements: 8.2, 8.5, 7.5_

- [ ] 15. Final checkpoint — All tests green
  - Ensure all tests pass, ask the user if questions arise.

---

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- All code lives in exactly two files: `css/style.css` and `js/main.js` (plus the permitted inline `<script>` in `<head>`)
- Each task references specific requirements for traceability
- Checkpoints at steps 7 and 13 provide incremental validation gates
- Property tests validate universal correctness across random inputs; unit tests cover specific examples and edge cases
- `StorageService` should be tested in isolation by injecting a mock `localStorage` object
- Pure functions (`_getGreeting`, `_validate`, `_validateLink`, `_sortedTasks`) should be exported or structured to be independently testable

---

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["2.1", "2.4"] },
    { "id": 1, "tasks": ["2.2", "2.3", "3.1", "4.1", "6.1", "9.1", "10.1"] },
    { "id": 2, "tasks": ["3.2", "3.3", "4.2", "4.3", "6.2", "6.3", "9.2", "10.2"] },
    { "id": 3, "tasks": ["3.4", "4.4", "5.1", "6.4", "8.1", "9.3"] },
    { "id": 4, "tasks": ["5.2", "6.5", "6.6", "6.7", "6.8", "8.2", "8.3", "8.4", "8.5", "9.4"] },
    { "id": 5, "tasks": ["12.1", "12.2"] },
    { "id": 6, "tasks": ["11", "12.3", "12.4"] },
    { "id": 7, "tasks": ["14.1"] },
    { "id": 8, "tasks": ["14.2", "14.3", "14.4", "14.5", "14.6"] }
  ]
}
```
