# Design Document: To-Do List Life Dashboard

## Overview

The To-Do List Life Dashboard is a zero-dependency, single-page web application (SPA) delivered as a static file bundle. It aggregates four productivity widgets — a live greeting/clock, a Pomodoro focus timer, a to-do task list, and a quick-links launcher — into a single browser tab experience. All application state is held in JavaScript memory during the session and persisted client-side via the `localStorage` API. There is no server, no build pipeline, and no third-party libraries.

**Key design goals:**
- Simplicity: pure HTML + CSS + JS, no frameworks or bundlers.
- Correctness: well-defined state machines for the timer; validated inputs everywhere.
- Resilience: every `localStorage` read/write is guarded; corrupt or missing data always falls back to safe defaults.
- Performance: fully interactive within 2 seconds on a 25 Mbps connection; theme applied before first paint to prevent flash of unstyled content (FOUC).

---

## Architecture

The application uses a single-file-per-concern structure:

```
index.html          ← Shell, semantic markup, minimal inline <script> for theme restore
css/style.css       ← All visual styles, CSS custom properties for theming, responsive layout
js/main.js          ← All application logic, event listeners, DOM updates
```

```mermaid
graph TD
    A[index.html] -->|loads| B[css/style.css]
    A -->|loads| C[js/main.js]
    A -->|inline script in head| D[Theme Restore]
    D -->|reads localStorage.theme| E[Sets data-theme on html element]
    C -->|DOMContentLoaded| F[App.init]
    F --> G[GreetingWidget.init]
    F --> H[TimerModule.init]
    F --> I[TaskModule.init]
    F --> J[QuickLinksModule.init]
    F --> K[ThemeModule.init]
    G -->|setInterval 1s| L[Clock tick]
    H -->|setInterval 1s| M[Timer tick]
    I & J & H & K -->|read/write| N[(localStorage)]
```

### Module Boundaries

`js/main.js` is organized into self-contained IIFE modules or ES6-style object literals, each responsible for one widget. There is no global state pollution — each module exposes only its `init()` function and any state needed by cross-cutting concerns (e.g., `TimerModule.isRunning()` used by `DurationsModule`).

| Module | Responsibility |
|---|---|
| `GreetingWidget` | Live clock, date, contextual greeting |
| `TimerModule` | Pomodoro countdown state machine |
| `TaskModule` | CRUD, sorting, validation for tasks |
| `QuickLinksModule` | CRUD, validation for quick links |
| `ThemeModule` | Toggle, persist, apply theme |
| `StorageService` | Thin wrapper around `localStorage` with try/catch |
| `UIHelpers` | Shared DOM utilities (render error messages, etc.) |

---

## Components and Interfaces

### StorageService

Central guard for all `localStorage` interactions. Prevents a single corrupt key from crashing the app.

```js
StorageService = {
  get(key, defaultValue),   // JSON.parse with SyntaxError fallback
  set(key, value),          // JSON.stringify + setItem, catches QuotaExceededError
  KEYS: {
    TASKS:        'tasks',
    QUICK_LINKS:  'quickLinks',
    POMO_DURATION:'pomoDuration',
    SORT_ORDER:   'sortOrder',
    THEME:        'theme',
  }
}
```

### GreetingWidget

Reads the system clock via `new Date()` and updates the DOM every 1 000 ms.

**Interface:**
```js
GreetingWidget = {
  init(),          // starts setInterval, renders immediately
  _tick(),         // private: format + inject time/date/greeting
  _getGreeting(hour) → string
}
```

**Greeting rules (pure function):**

| Hour range | Greeting |
|---|---|
| 5–11 | Good Morning |
| 12–17 | Good Afternoon |
| 18–20 | Good Evening |
| 21–23, 0–4 | Good Night |

### TimerModule

Implements a three-state machine: `Ready → Running → Paused → Running → … → Finished → Ready`.

```mermaid
stateDiagram-v2
    [*] --> Ready
    Ready --> Running : start()
    Running --> Paused : pause()
    Running --> Finished : countdown reaches 0
    Running --> Ready : reset()
    Paused --> Running : start()
    Paused --> Ready : reset()
    Finished --> Ready : reset()
```

**Interface:**
```js
TimerModule = {
  init(),
  start(),
  pause(),
  reset(),
  isRunning() → boolean,
  _tick(),           // decrements remainingSeconds
  _render(),         // updates MM:SS display + button states
  _applyDuration(minutes)
}
```

**State → button enabled/disabled table:**

| State | Start | Stop | Reset |
|---|---|---|---|
| Ready | ✅ | ❌ | ✅ |
| Running | ❌ | ✅ | ✅ |
| Paused | ✅ | ❌ | ✅ |
| Finished | ✅ | ❌ | ✅ |

### TaskModule

Manages an array of `Task` objects in memory, renders them to the DOM, and delegates persistence to `StorageService`.

**Interface:**
```js
TaskModule = {
  init(),
  addTask(description),
  editTask(id, newDescription),
  toggleTask(id),
  deleteTask(id),
  setSortOrder(order),
  _render(),
  _sortedTasks() → Task[],
  _validate(description) → { valid: boolean, error: string }
}
```

### QuickLinksModule

Manages an array of `Link` objects with URL validation.

**Interface:**
```js
QuickLinksModule = {
  init(),
  addLink(label, url),
  deleteLink(id),
  _render(),
  _validateLink(label, url) → { valid: boolean, error: string }
}
```

### ThemeModule

**Interface:**
```js
ThemeModule = {
  init(),
  toggle(),
  _apply(theme),   // sets data-theme attribute on <html>
  _current() → 'light' | 'dark'
}
```

---

## Data Models

All data is serialized to JSON and stored under well-defined `localStorage` keys.

### Task

```js
{
  id:   string,   // crypto.randomUUID() or Date.now().toString() fallback
  text: string,   // trimmed, 1–200 characters
  done: boolean   // false on creation
}
```

**localStorage key:** `tasks` | **Default:** `[]`

### Link

```js
{
  id:    string,  // unique identifier
  label: string,  // non-empty display name
  url:   string   // must start with http:// or https://
}
```

**localStorage key:** `quickLinks` | **Default:** `[]`

### Scalar Settings

| Setting | Key | Type | Default | Valid range |
|---|---|---|---|---|
| Pomodoro duration | `pomoDuration` | number | `25` | 1–120 |
| Sort order | `sortOrder` | string | `"default"` | `"default"`, `"alphabetical"`, `"status"` |
| Theme | `theme` | string | `"light"` | `"light"`, `"dark"` |

### localStorage Layout

```
localStorage
├── tasks         → JSON array of Task objects
├── quickLinks    → JSON array of Link objects
├── pomoDuration  → JSON number (integer, 1–120)
├── sortOrder     → JSON string
└── theme         → JSON string
```

### ID Generation

Task and Link IDs are generated with `crypto.randomUUID()` where available, falling back to `Date.now().toString(36) + Math.random().toString(36).slice(2)` for broader compatibility.

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Greeting is total and deterministic

*For any* integer hour value in [0, 23], the `_getGreeting(hour)` function SHALL return exactly one of the four greeting strings, and the same hour SHALL always produce the same greeting.

**Validates: Requirements 1.3, 1.4, 1.5, 1.6**

---

### Property 2: Time format correctness

*For any* valid `Date` object, the formatted time string SHALL match the pattern `HH:MM:SS` where HH ∈ [00, 23], MM ∈ [00, 59], SS ∈ [00, 59].

**Validates: Requirements 1.1**

---

### Property 3: Timer state machine transitions are valid

*For any* timer state in {Ready, Running, Paused, Finished} and any user action in {start, pause, reset}, the resulting state SHALL be one of the defined valid states and SHALL never be undefined or outside the state space.

**Validates: Requirements 2.2, 2.3, 2.4, 2.6, 2.7**

---

### Property 4: Timer display monotonicity

*For any* running timer with remaining seconds `n > 0`, after each tick the remaining seconds SHALL be `n - 1`, and the display SHALL reflect exactly the new remaining value in MM:SS format.

**Validates: Requirements 2.1, 2.5**

---

### Property 5: Pomodoro duration persistence round-trip

*For any* valid Pomodoro duration `d` in [1, 120], writing `d` to `localStorage` via `StorageService.set` and then reading it back via `StorageService.get` SHALL return an integer equal to `d`.

**Validates: Requirements 3.4, 3.5, 8.1, 8.2**

---

### Property 6: Task text validation rejects whitespace-only input

*For any* string composed entirely of Unicode whitespace characters (including empty string), `TaskModule._validate(description)` SHALL return `{ valid: false }` and no Task SHALL be created.

**Validates: Requirements 4.2**

---

### Property 7: Task addition grows the list and preserves data

*For any* existing task list and a valid (non-empty, non-whitespace, ≤ 200 chars) task description `t`, after `addTask(t)` the task list length SHALL increase by exactly 1, the new Task's `text` SHALL equal `t.trim()`, and its `done` SHALL be `false`.

**Validates: Requirements 4.1**

---

### Property 8: Task toggle is an involution

*For any* Task with `done` state `d`, toggling it twice SHALL result in `done === d` (the original state), i.e., toggle is its own inverse.

**Validates: Requirements 4.5, 4.6**

---

### Property 9: Task deletion removes exactly the target

*For any* task list and any valid Task `t` in that list, after `deleteTask(t.id)` the list SHALL not contain any Task with `id === t.id`, and all other Tasks SHALL remain unchanged.

**Validates: Requirements 4.7**

---

### Property 10: Task persistence round-trip

*For any* array of Tasks, serializing to JSON via `StorageService.set('tasks', tasks)` and deserializing via `StorageService.get('tasks', [])` SHALL yield an array of Tasks with equal `id`, `text`, and `done` fields.

**Validates: Requirements 4.8, 4.9, 8.1, 8.2**

---

### Property 11: Task length limit is enforced

*For any* string of length > 200 characters, `TaskModule._validate(description)` SHALL return `{ valid: false }`.

**Validates: Requirements 4.10**

---

### Property 12: Alphabetical sort is case-insensitive and stable within groups

*For any* task list, when `sortOrder === "alphabetical"`, the rendered order SHALL satisfy: for every pair of adjacent rendered Tasks `(a, b)`, `a.text.localeCompare(b.text, undefined, { sensitivity: 'base' }) <= 0`.

**Validates: Requirements 5.3**

---

### Property 13: Status sort places all incomplete tasks before complete tasks

*For any* task list, when `sortOrder === "status"`, every Task rendered at position `i` with `done === false` SHALL appear before every Task at position `j` with `done === true` (i.e., i < j for all such pairs).

**Validates: Requirements 5.4**

---

### Property 14: Sort order does not mutate stored insertion order

*For any* task list and any sort order, after applying a sort the underlying `tasks` array stored in `localStorage` SHALL retain its original insertion order (sort only affects the rendered view, not the persisted array).

**Validates: Requirements 5.2**

---

### Property 15: URL validation accepts only http/https

*For any* string `url`, `QuickLinksModule._validateLink(label, url)` SHALL return `valid: true` if and only if `url` starts with `http://` or `https://` (and label is non-empty); all other strings SHALL produce `valid: false`.

**Validates: Requirements 6.1, 6.2**

---

### Property 16: Quick link persistence round-trip

*For any* array of Links, serializing via `StorageService.set('quickLinks', links)` and deserializing via `StorageService.get('quickLinks', [])` SHALL yield an array with equal `id`, `label`, and `url` fields.

**Validates: Requirements 6.5, 6.6, 8.1**

---

### Property 17: Theme toggle is an involution

*For any* active theme `t` ∈ {`light`, `dark`}, toggling twice SHALL result in the same theme `t`, and toggling once SHALL produce the opposite theme.

**Validates: Requirements 7.2**

---

### Property 18: StorageService get always returns a value

*For any* `localStorage` key and any default value `d`, `StorageService.get(key, d)` SHALL never throw and SHALL return `d` when the key is absent or contains invalid JSON.

**Validates: Requirements 8.2, 3.5, 5.6, 6.7, 7.5**

---

## Error Handling

### localStorage Failures

All reads are wrapped in `try/catch`. On `SyntaxError` (corrupt JSON), the module uses the defined default. On any write exception (e.g., `QuotaExceededError`), a non-blocking toast/banner notification is shown to the user without reverting in-memory state.

```js
// StorageService.get — illustrative
get(key, defaultValue) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return defaultValue;
    return JSON.parse(raw) ?? defaultValue;
  } catch {
    return defaultValue;
  }
}

// StorageService.set — illustrative
set(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    UIHelpers.showNotification('Could not save changes (storage full or unavailable).');
  }
}
```

### Input Validation

Every user-facing input is validated before any state mutation. Validation errors are shown as inline messages adjacent to the offending control and cleared on the next input event. No alert/confirm dialogs are used.

| Scenario | Behavior |
|---|---|
| Empty/whitespace task | Inline error; no Task created |
| Task > 200 chars | Inline error; no Task created |
| Empty task edit | Inline error; original text retained |
| Pomodoro duration out of range | Inline error; previous duration retained |
| Pomodoro duration during Running | Informational message; change deferred |
| Invalid link URL | Inline error; no Link created |
| Empty link label | Inline error; no Link created |

### Timer Edge Cases

- Rapid clicking (double-click on Start): the interval is always cleared before creating a new one; `isRunning` flag prevents re-entry.
- Duration change while Running: new duration is stored, shown as "will apply after current session" message, not applied until next Reset.
- Browser tab hidden/backgrounded: `setInterval` throttling in hidden tabs is tolerated; timer may drift slightly but correctness is maintained on resume via elapsed-time recalculation if desired (v1: simple interval, noted as known limitation).

### Theme Restoration

A tiny inline `<script>` in `<head>` reads `localStorage.theme` synchronously before the `<body>` is parsed, applying `data-theme` to `<html>`. This prevents FOUC. The script is the sole permitted inline script (Requirement 9.2 exception).

```html
<script>
  (function() {
    try {
      var t = JSON.parse(localStorage.getItem('theme'));
      document.documentElement.setAttribute('data-theme', t === 'dark' ? 'dark' : 'light');
    } catch(e) {
      document.documentElement.setAttribute('data-theme', 'light');
    }
  })();
</script>
```

---

## Testing Strategy

### Dual Testing Approach

This project uses both **unit/example-based tests** and **property-based tests (PBT)**.

- **Unit tests** cover specific scenarios, integration points, and error conditions.
- **Property tests** verify universal properties across randomly generated inputs.

### Property-Based Testing Library

**[fast-check](https://github.com/dubzzz/fast-check)** (JavaScript) is the chosen PBT library. It integrates with any test runner (Jest, Vitest) and supports arbitrary generators for strings, numbers, arrays, and objects.

Each property test runs a minimum of **100 iterations** (fast-check default is 100; set via `numRuns`).

### Property Test Tags

Every property-based test MUST include a comment referencing the design property it validates:

```js
// Feature: todo-life-dashboard, Property 7: Task addition grows the list and preserves data
test('addTask grows list and preserves text', () => {
  fc.assert(fc.property(
    fc.array(taskArb), fc.string({ minLength: 1 }).filter(s => s.trim().length > 0 && s.trim().length <= 200),
    (tasks, desc) => {
      const module = makeTaskModule(tasks);
      module.addTask(desc);
      const list = module.getTasks();
      return list.length === tasks.length + 1
        && list[list.length - 1].text === desc.trim()
        && list[list.length - 1].done === false;
    }
  ), { numRuns: 100 });
});
```

### Property Tests (one per correctness property)

| Property | Test description |
|---|---|
| P1: Greeting totality | `fc.integer({ min: 0, max: 23 })` → greeting is one of 4 strings |
| P2: Time format | `fc.date()` → formatted string matches HH:MM:SS pattern |
| P3: Timer state machine | Sequence of random actions never leaves valid state set |
| P4: Timer monotonicity | Each tick reduces remaining by exactly 1 |
| P5: Pomo duration round-trip | `fc.integer({ min: 1, max: 120 })` → StorageService round-trip |
| P6: Whitespace rejection | `fc.string().filter(isWhitespaceOnly)` → validation returns invalid |
| P7: Task addition | Random task list + valid desc → length +1, text preserved, done=false |
| P8: Toggle involution | Random task → toggle twice restores original done state |
| P9: Delete precision | Random list + valid id → target gone, others unchanged |
| P10: Task JSON round-trip | Random Task array → serialize/deserialize equals original |
| P11: Length limit | `fc.string({ minLength: 201 })` → validation returns invalid |
| P12: Alphabetical sort | Random task list → adjacent pairs satisfy localeCompare ≤ 0 |
| P13: Status sort | Random task list → all done=false appear before done=true |
| P14: Sort immutability | Sort then read localStorage → original insertion order unchanged |
| P15: URL validation | Random strings → valid iff starts with http:// or https:// |
| P16: Link JSON round-trip | Random Link array → serialize/deserialize equals original |
| P17: Theme toggle involution | Toggle twice → same theme; toggle once → opposite |
| P18: StorageService get safety | Any key + corrupt data → never throws, returns default |

### Unit / Example-Based Tests

| Area | Test cases |
|---|---|
| Greeting | Exact output for hours 0, 5, 11, 12, 17, 18, 20, 21, 23 |
| Timer MM:SS format | 0s → "00:00", 65s → "01:05", 3600s → "60:00" |
| Timer state: finish | Reaches 0 → state is Finished, no further decrement |
| Task CRUD | Add, edit, delete with specific examples |
| Task edit empty | Original text retained on whitespace submission |
| Duration change during Running | Informational message shown; countdown unaffected |
| Duration invalid | Values 0, -1, 121, "abc", 1.5 each produce error |
| Link validation | Valid http/https pass; ftp/mailto/relative fail |
| QuotaExceededError | Toast shown; in-memory state unaffected |
| Theme persistence | localStorage written on toggle; read on load |
| Theme default | Missing/corrupt key → light theme applied |
| Sort dropdown | Selecting each option re-renders in correct order |
| Responsive layout | Viewport 320px: no overflow (visual smoke test) |

### Test Setup

- **Test runner**: [Vitest](https://vitest.dev/) (fast, no config needed for vanilla JS)
- **DOM environment**: jsdom (provided by Vitest)
- **PBT library**: fast-check
- Modules are extracted as pure functions where possible to maximize testability without a full DOM.
- `StorageService` is injected/mocked in unit tests to isolate localStorage.

### Accessibility Checks

- Manual keyboard navigation test: Tab through all controls, activate each via Enter/Space.
- ARIA labels verified for all icon-only buttons (delete, edit controls).
- Color contrast verified against WCAG 2.1 AA for both light and dark themes.
