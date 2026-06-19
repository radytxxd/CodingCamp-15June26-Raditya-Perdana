// js/main.js
// To-Do List Life Dashboard — all application logic

// ---------------------------------------------------------------------------
// StorageService
// Central guard for all localStorage interactions.
// Prevents a single corrupt key from crashing the app.
// Requirements: 8.1, 8.2, 8.3, 8.5
// ---------------------------------------------------------------------------
const StorageService = {
  KEYS: {
    TASKS:         'tasks',
    QUICK_LINKS:   'quickLinks',
    POMO_DURATION: 'pomoDuration',
    SORT_ORDER:    'sortOrder',
    THEME:         'theme',
  },

  /**
   * Read and JSON-parse a localStorage value.
   * Returns defaultValue when the key is absent or the stored value is
   * invalid JSON (SyntaxError or any other parse failure).
   *
   * @param {string} key
   * @param {*} defaultValue
   * @returns {*}
   */
  get(key, defaultValue) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return defaultValue;
      return JSON.parse(raw) ?? defaultValue;
    } catch {
      return defaultValue;
    }
  },

  /**
   * JSON-stringify a value and write it to localStorage.
   * On QuotaExceededError or any other exception, shows a non-blocking
   * notification via UIHelpers without reverting in-memory state.
   *
   * @param {string} key
   * @param {*} value
   */
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      UIHelpers.showNotification('Could not save changes (storage full or unavailable).');
    }
  },
};

// ---------------------------------------------------------------------------
// UIHelpers
// Shared DOM utilities for inline validation messages and toast notifications.
// Requirements: 8.5, 3.3, 4.2, 6.2
// ---------------------------------------------------------------------------
const UIHelpers = {
  /**
   * Insert or update an inline error message adjacent to the given element.
   * If a `.error-msg` span already exists immediately after `element`, its
   * text is updated in place; otherwise a new span is created and inserted.
   *
   * @param {Element} element  - The form control that has the validation error
   * @param {string}  message  - Human-readable error text to display
   */
  showError(element, message) {
    let errorSpan = element.nextElementSibling;
    if (!errorSpan || !errorSpan.classList.contains('error-msg')) {
      errorSpan = document.createElement('span');
      errorSpan.className = 'error-msg';
      element.insertAdjacentElement('afterend', errorSpan);
    }
    errorSpan.textContent = message;
  },

  /**
   * Remove the `.error-msg` span that immediately follows `element`, if any.
   *
   * @param {Element} element - The form control whose error should be cleared
   */
  clearError(element) {
    const next = element.nextElementSibling;
    if (next && next.classList.contains('error-msg')) {
      next.remove();
    }
  },

  /**
   * Show a non-blocking toast notification appended to <body>.
   * The element is auto-removed after 4 seconds.
   *
   * @param {string} message - The message to display in the notification
   */
  showNotification(message) {
    const toast = document.createElement('div');
    toast.className = 'notification';
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(() => {
      toast.remove();
    }, 4000);
  },
};

// ---------------------------------------------------------------------------
// GreetingWidget
// Live clock, date display, and contextual greeting.
// Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7
// ---------------------------------------------------------------------------
const GreetingWidget = {
  _intervalId: null,

  init() {
    this._tick();
    this._intervalId = setInterval(() => this._tick(), 1000);
  },

  /**
   * Format a Date object as a zero-padded HH:MM:SS string.
   * Extracted as a pure helper for independent testability (Property 2).
   * @param {Date} date
   * @returns {string} e.g. "09:05:03"
   */
  _formatTime(date) {
    const hh = String(date.getHours()).padStart(2, '0');
    const mm = String(date.getMinutes()).padStart(2, '0');
    const ss = String(date.getSeconds()).padStart(2, '0');
    return `${hh}:${mm}:${ss}`;
  },

  _tick() {
    const now = new Date();
    // Element IDs match index.html: #time, #date, #greeting-text
    const timeEl  = document.getElementById('time');
    const dateEl  = document.getElementById('date');
    const greetEl = document.getElementById('greeting-text');

    if (timeEl) {
      timeEl.textContent = this._formatTime(now);
    }

    if (dateEl) {
      dateEl.textContent = now.toLocaleDateString(undefined, {
        weekday: 'long', month: 'long', day: 'numeric', year: 'numeric',
      });
    }

    if (greetEl) {
      greetEl.textContent = this._getGreeting(now.getHours());
    }
  },

  /**
   * Return a contextual greeting string for the given hour (0–23).
   * @param {number} hour - integer in [0, 23]
   * @returns {string}
   */
  _getGreeting(hour) {
    if (hour >= 5 && hour <= 11) return 'Good Morning';
    if (hour >= 12 && hour <= 17) return 'Good Afternoon';
    if (hour >= 18 && hour <= 20) return 'Good Evening';
    return 'Good Night';
  },
};

// ---------------------------------------------------------------------------
// TimerModule
// Pomodoro countdown state machine.
// Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7
// ---------------------------------------------------------------------------
const TimerModule = (function () {
  // State constants
  const READY    = 'ready';
  const RUNNING  = 'running';
  const PAUSED   = 'paused';
  const FINISHED = 'finished';

  // Default configured duration: 25 minutes in seconds
  let _configuredDuration = 25 * 60;

  // Internal state
  let _state            = READY;
  let _remainingSeconds = _configuredDuration;
  let _intervalId       = null;

  /**
   * Update all timer-related DOM elements to reflect current state.
   * - #timer-display: MM:SS formatted remaining time
   * - #timer-state:   Human-readable state label
   * - #timer-start:   enabled/disabled per state
   * - #timer-stop:    enabled/disabled per state
   * - #timer-reset:   enabled/disabled per state
   * @private
   */
  function _render() {
    const mins = Math.floor(_remainingSeconds / 60);
    const secs = _remainingSeconds % 60;
    const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

    const displayEl = document.getElementById('timer-display');
    if (displayEl) displayEl.textContent = formatted;

    const stateLabels = {
      [READY]:    'Ready',
      [RUNNING]:  'Running',
      [PAUSED]:   'Paused',
      [FINISHED]: 'Finished',
    };
    const stateEl = document.getElementById('timer-state');
    if (stateEl) stateEl.textContent = stateLabels[_state] || '';

    // Button enable/disable table:
    // State    | Start | Stop  | Reset
    // READY    |   ✅  |  ❌   |  ✅
    // RUNNING  |   ❌  |  ✅   |  ✅
    // PAUSED   |   ✅  |  ❌   |  ✅
    // FINISHED |   ✅  |  ❌   |  ✅
    const startBtn = document.getElementById('timer-start');
    const stopBtn  = document.getElementById('timer-stop');
    const resetBtn = document.getElementById('timer-reset');

    if (startBtn) startBtn.disabled = (_state === RUNNING);
    if (stopBtn)  stopBtn.disabled  = (_state !== RUNNING);
    if (resetBtn) resetBtn.disabled = false; // always enabled
  }

  /**
   * Decrement remaining seconds by 1.
   * When it reaches 0, clear the interval and transition to FINISHED.
   * @private
   */
  function _tick() {
    _remainingSeconds -= 1;
    if (_remainingSeconds <= 0) {
      _remainingSeconds = 0;
      clearInterval(_intervalId);
      _intervalId = null;
      _state = FINISHED;
    }
    _render();
  }

  return {
    /**
     * Start or resume the timer.
     * Guard: does nothing if already RUNNING.
     * Clears any existing interval before creating a new one.
     */
    start() {
      if (_state === RUNNING) return;
      clearInterval(_intervalId);
      _state = RUNNING;
      _intervalId = setInterval(_tick, 1000);
      _render();
    },

    /**
     * Pause the running timer.
     * Guard: does nothing if not currently RUNNING.
     */
    pause() {
      if (_state !== RUNNING) return;
      clearInterval(_intervalId);
      _intervalId = null;
      _state = PAUSED;
      _render();
    },

    /**
     * Reset the timer to READY with the configured duration restored.
     * Safe to call from any state.
     */
    reset() {
      clearInterval(_intervalId);
      _intervalId = null;
      _state = READY;
      _remainingSeconds = _configuredDuration;
      _render();
    },

    /**
     * Returns true when the timer is actively counting down.
     * @returns {boolean}
     */
    isRunning() {
      return _state === RUNNING;
    },

    /**
     * Set a new duration and reset the timer to READY with the new duration.
     * Called when the user updates the Pomodoro duration setting.
     * @param {number} minutes - Duration in minutes (integer 1–120)
     */
    _applyDuration(minutes) {
      _configuredDuration = minutes * 60;
      _remainingSeconds = _configuredDuration;
      _render();
    },

    /**
     * Initialise the timer module:
     *  1. Read persisted Pomodoro duration from StorageService (default: 25).
     *  2. Validate integer in [1, 120]; fall back to 25 if invalid.
     *  3. Apply the duration.
     *  4. Wire button click listeners.
     *  5. Render initial state.
     */
    init() {
      const stored = StorageService.get(StorageService.KEYS.POMO_DURATION, 25);
      const parsed = parseInt(stored, 10);
      const duration = (Number.isInteger(parsed) && parsed >= 1 && parsed <= 120) ? parsed : 25;
      this._applyDuration(duration);

      const startBtn = document.getElementById('timer-start');
      const stopBtn  = document.getElementById('timer-stop');
      const resetBtn = document.getElementById('timer-reset');

      if (startBtn) startBtn.addEventListener('click', () => this.start());
      if (stopBtn)  stopBtn.addEventListener('click',  () => this.pause());
      if (resetBtn) resetBtn.addEventListener('click', () => this.reset());

      _render();
    },

    // Expose internals needed for testing and task 4.3 wiring
    _getState()            { return _state; },
    _getRemainingSeconds() { return _remainingSeconds; },
    _tick,
    _render,

    // Expose state constants for external consumers / tests
    STATES: { READY, RUNNING, PAUSED, FINISHED },
  };
})();

// ---------------------------------------------------------------------------
// TaskModule
// Manages an array of Task objects in memory, renders them to the DOM,
// and delegates persistence to StorageService.
// Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 4.9, 4.10,
//               5.1, 5.2, 5.3, 5.4, 5.5, 5.6
// ---------------------------------------------------------------------------

/**
 * Generate a unique ID for a Task or Link.
 * Uses crypto.randomUUID() where available; falls back to a timestamp-based
 * approach for broader compatibility.
 *
 * @returns {string}
 */
function _generateId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

const TaskModule = {
  /**
   * Validate a task description before creating or updating a Task.
   *
   * Rules:
   *   - Empty string or whitespace-only → invalid
   *   - trim().length > 200             → invalid
   *   - Everything else                 → valid
   *
   * @param {string} description
   * @returns {{ valid: boolean, error?: string }}
   */
  _validate(description) {
    if (typeof description !== 'string' || description.trim().length === 0) {
      return { valid: false, error: 'Task description cannot be empty.' };
    }
    if (description.trim().length > 200) {
      return { valid: false, error: 'Task description cannot exceed 200 characters.' };
    }
    return { valid: true };
  },

  /**
   * Generate a unique ID (delegates to the module-level helper so it can be
   * used for both tasks and quick links).
   *
   * @returns {string}
   */
  _generateId,
};

// ---------------------------------------------------------------------------
// QuickLinksModule
// Manages an array of Link objects with URL validation.
// Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7
// ---------------------------------------------------------------------------
const QuickLinksModule = {
  /**
   * Validate a link label and URL before creating a Link.
   *
   * Rules:
   *   - Empty string or whitespace-only label → invalid ("Label is required")
   *   - URL not starting with "http://" or "https://" → invalid
   *   - Both pass → valid
   *
   * @param {string} label
   * @param {string} url
   * @returns {{ valid: boolean, error?: string }}
   */
  _validateLink(label, url) {
    if (typeof label !== 'string' || label.trim().length === 0) {
      return { valid: false, error: 'Label is required' };
    }
    if (typeof url !== 'string' || (!url.startsWith('http://') && !url.startsWith('https://'))) {
      return { valid: false, error: 'URL must start with http:// or https://' };
    }
    return { valid: true };
  },
};

// ---------------------------------------------------------------------------
// ThemeModule
// Toggle, persist, and apply light/dark theme.
// Requirements: 7.1, 7.2, 7.3, 7.4, 7.5
// ---------------------------------------------------------------------------
const ThemeModule = {
  /**
   * Apply the given theme by setting the data-theme attribute on <html>.
   * @param {'light'|'dark'} theme
   */
  _apply(theme) {
    document.documentElement.setAttribute('data-theme', theme);
  },

  /**
   * Return the currently active theme from the <html> element.
   * Falls back to 'light' when no attribute is set.
   * @returns {'light'|'dark'}
   */
  _current() {
    return document.documentElement.getAttribute('data-theme') || 'light';
  },

  /**
   * Toggle between light and dark themes.
   * Applies the new theme immediately and persists it via StorageService.
   * Write errors are silently ignored per requirement 7.3.
   */
  toggle() {
    const current = this._current();
    const newTheme = current === 'dark' ? 'light' : 'dark';
    this._apply(newTheme);
    try {
      StorageService.set(StorageService.KEYS.THEME, newTheme);
    } catch {
      // silently ignore write errors (req 7.3)
    }
  },

  /**
   * Initialise the theme module:
   *  1. Read persisted theme from StorageService (default: 'light').
   *  2. Validate it is 'light' or 'dark'; fall back to 'light' if not.
   *  3. Apply the theme.
   *  4. Wire the #theme-toggle button click listener.
   */
  init() {
    const stored = StorageService.get(StorageService.KEYS.THEME, 'light');
    const theme = (stored === 'light' || stored === 'dark') ? stored : 'light';
    this._apply(theme);

    const btn = document.getElementById('theme-toggle');
    if (btn) {
      btn.addEventListener('click', this.toggle.bind(this));
    }
  },
};

// Expose modules for unit / property-based tests running in Node / jsdom.
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { GreetingWidget, TaskModule, _generateId, QuickLinksModule, ThemeModule };
}
