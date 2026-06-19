# Requirements Document

## Introduction

The **To-Do List Life Dashboard** is a single-page web application built with vanilla HTML, CSS, and JavaScript. It serves as a personal productivity hub in the browser, combining a live clock/greeting, a configurable Pomodoro focus timer, a task management list with sorting, and a quick-links launcher. All data is persisted client-side via the browser's Local Storage API. The app supports light and dark visual themes and requires no backend, build tools, or external dependencies.

---

## Glossary

- **Dashboard**: The single HTML page (`index.html`) that hosts all widgets.
- **Greeting_Widget**: The UI component displaying the current time, date, and time-of-day greeting.
- **Timer**: The Pomodoro-style focus countdown timer component.
- **Task_List**: The UI component that manages the user's to-do items.
- **Task**: A single to-do item consisting of a text description and a completion status.
- **Quick_Links**: The UI component that stores and displays user-defined website shortcuts.
- **Link**: A single quick-link entry consisting of a label and a URL.
- **Local_Storage**: The browser's `localStorage` API used for client-side data persistence.
- **Theme**: The active color scheme of the Dashboard — either `light` or `dark`.
- **Pomodoro_Duration**: The user-configured countdown duration for the Timer, defaulting to 25 minutes.
- **Sort_Order**: The current ordering applied to the Task_List — one of `default` (insertion order), `alphabetical`, or `status` (incomplete first).

---

## Requirements

### Requirement 1: Live Greeting and Date/Time Display

**User Story:** As a user, I want to see the current time, date, and a contextual greeting when I open the Dashboard, so that I have an instant sense of the current moment without checking a separate clock.

#### Acceptance Criteria

1. THE Greeting_Widget SHALL display the current time in HH:MM:SS 24-hour format, updated every second using `setInterval` with a 1000 ms interval.
2. THE Greeting_Widget SHALL display the current full date formatted as `<DayOfWeek>, <MonthName> <Day>, <Year>` (e.g., "Saturday, June 20, 2026").
3. WHEN the current local hour is between 05 and 11 (inclusive), THE Greeting_Widget SHALL display the greeting "Good Morning".
4. WHEN the current local hour is between 12 and 17 (inclusive), THE Greeting_Widget SHALL display the greeting "Good Afternoon".
5. WHEN the current local hour is between 18 and 20 (inclusive), THE Greeting_Widget SHALL display the greeting "Good Evening".
6. WHEN the current local hour is between 21 and 23 (inclusive) or between 0 and 4 (inclusive), THE Greeting_Widget SHALL display the greeting "Good Night".
7. THE Greeting_Widget SHALL update the greeting text immediately if the hour boundary is crossed while the Dashboard is open (no page reload required).

---

### Requirement 2: Pomodoro Focus Timer

**User Story:** As a user, I want a countdown focus timer so that I can work in structured time blocks and stay productive.

#### Acceptance Criteria

1. THE Timer SHALL display the remaining time in MM:SS format and SHALL display a visible state indicator showing one of three states: "Ready", "Running", or "Finished".
2. WHEN the user activates the Start control and the Timer state is "Ready" or "Paused", THE Timer SHALL transition to the "Running" state and begin counting down from the current displayed time at one-second intervals.
3. WHEN the user activates the Stop (Pause) control and the Timer state is "Running", THE Timer SHALL transition to the "Paused" state, halt the countdown, and retain the remaining time in the display.
4. WHEN the user activates the Reset control, THE Timer SHALL stop any active countdown, transition to the "Ready" state, and restore the display to the full configured Pomodoro_Duration in MM:SS format.
5. WHEN the countdown reaches 00:00, THE Timer SHALL transition to the "Finished" state and stop decrementing automatically without any user action.
6. WHILE the Timer state is "Running", THE Timer SHALL disable the Start control and keep the Stop and Reset controls enabled.
7. WHEN the Timer state is "Paused" or "Finished", THE Timer SHALL re-enable the Start control.

---

### Requirement 3: Configurable Pomodoro Duration

**User Story:** As a user, I want to set a custom focus timer duration, so that I can adapt the timer to my preferred work intervals.

#### Acceptance Criteria

1. THE Dashboard SHALL provide a numeric input control that allows the user to enter and submit a Pomodoro_Duration as a positive integer number of minutes between 1 and 120 (inclusive).
2. WHEN the user submits a new Pomodoro_Duration and the Timer is not in the "Running" state, THE Timer SHALL immediately update the displayed time to `<submitted value>:00` in MM:SS format.
3. WHEN the user submits a value that is not a positive integer, is less than 1, or is greater than 120, THE Dashboard SHALL display an inline validation error message adjacent to the input control and SHALL retain the previously active Pomodoro_Duration without modifying the timer display.
4. WHEN the user submits a valid new Pomodoro_Duration, THE Dashboard SHALL persist the value to Local_Storage under the key `pomoDuration` as a JSON number.
5. WHEN the Dashboard loads and Local_Storage contains no value for `pomoDuration` or the stored value is not a valid integer in range, THE Timer SHALL use a default duration of 25 minutes.
6. WHEN the user submits a new Pomodoro_Duration while the Timer is in the "Running" state, THE Dashboard SHALL display an informational message stating the new duration will apply after the current session, and SHALL not interrupt the active countdown.

---

### Requirement 4: Task Management

**User Story:** As a user, I want to add, edit, complete, sort, and delete tasks in a list, so that I can track and manage my daily to-dos from a single place.

#### Acceptance Criteria

1. WHEN the user submits a non-empty, non-whitespace-only task description via the add-task input, THE Task_List SHALL append a new Task with a unique ID, the trimmed text description, and completion status set to `false`.
2. WHEN the user submits an empty or whitespace-only task description, THE Task_List SHALL not create a Task and SHALL display an inline validation message; the validation message SHALL clear when the user next modifies the input field.
3. WHEN the user activates the edit control on a Task and submits a non-empty, non-whitespace-only updated description, THE Task_List SHALL replace the Task's text with the trimmed updated value and save the change to Local_Storage.
4. WHEN the user activates the edit control on a Task and submits an empty or whitespace-only value, THE Task_List SHALL reject the change, retain the original text, and display an inline validation error.
5. WHEN the user activates the complete control on an incomplete Task (`done: false`), THE Task_List SHALL set the Task's `done` property to `true` and apply a `text-decoration: line-through` style and `opacity: 0.5` to the Task's text element.
6. WHEN the user activates the complete control on a complete Task (`done: true`), THE Task_List SHALL set the Task's `done` property to `false` and remove the strikethrough and reduced-opacity styles.
7. WHEN the user activates the delete control on a Task, THE Task_List SHALL permanently remove that Task from both the in-memory list and Local_Storage.
8. THE Task_List SHALL persist the full Tasks array to Local_Storage under the key `tasks` as serialized JSON after every add, edit, complete-toggle, or delete operation.
9. WHEN the Dashboard loads, THE Task_List SHALL read the `tasks` key from Local_Storage and render all stored Tasks, preserving their text, `done` status, and insertion order.
10. THE Task_List SHALL limit task description length to a maximum of 200 characters; any submission exceeding this limit SHALL be rejected with an inline validation message.

---

### Requirement 5: Task Sorting

**User Story:** As a user, I want to sort my task list in different ways, so that I can quickly find or prioritize items.

#### Acceptance Criteria

1. THE Task_List SHALL provide a sort control (e.g., a `<select>` dropdown) with exactly three options: "Default" (insertion order), "Alphabetical" (A → Z), and "Status" (incomplete tasks first).
2. WHEN the user selects a Sort_Order from the sort control, THE Task_List SHALL reorder the displayed tasks according to that Sort_Order within 100 milliseconds, without reloading the page or modifying the underlying stored insertion order.
3. WHEN Sort_Order is "Alphabetical", THE Task_List SHALL order tasks by their text description using case-insensitive locale-aware string comparison in ascending order.
4. WHEN Sort_Order is "Status", THE Task_List SHALL display all incomplete tasks (`done: false`) before all complete tasks (`done: true`), preserving each group's relative insertion order.
5. WHEN the user selects a Sort_Order, THE Task_List SHALL persist the selected value to Local_Storage under the key `sortOrder` and restore it on the next page load; WHEN no stored Sort_Order exists, the control SHALL default to "Default".
6. IF Local_Storage is unavailable when reading the Sort_Order, THE Task_List SHALL silently fall back to "Default" sort order without displaying an error to the user.

---

### Requirement 6: Quick Links

**User Story:** As a user, I want to save and launch favorite website shortcuts from the Dashboard, so that I can reach frequently visited pages with a single click.

#### Acceptance Criteria

1. WHEN the user submits a non-empty label and a URL that begins with `http://` or `https://` via the add-link form, THE Quick_Links SHALL create a new Link with a unique ID and display it as a labeled clickable button.
2. WHEN the user submits an empty label, an empty URL, or a URL that does not begin with `http://` or `https://`, THE Quick_Links SHALL display an inline validation error describing the specific violation and SHALL not create a Link.
3. WHEN the user activates a Link button, THE Dashboard SHALL open that Link's URL in a new browser tab using `target="_blank"` with `rel="noopener noreferrer"`.
4. WHEN the user activates the delete control on a Link, THE Quick_Links SHALL permanently remove that Link from the display and from Local_Storage.
5. THE Quick_Links SHALL persist all Links to Local_Storage under the key `quickLinks` as serialized JSON after every add or delete operation.
6. WHEN the Dashboard loads, THE Quick_Links SHALL read the `quickLinks` key from Local_Storage and render all stored Links as clickable buttons.
7. WHEN Local_Storage contains no value for `quickLinks` or the stored value is not a valid JSON array, THE Quick_Links SHALL render an empty list without throwing an error.

---

### Requirement 7: Light / Dark Theme

**User Story:** As a user, I want to toggle between a light and dark color theme, so that the Dashboard is comfortable to use in different lighting conditions.

#### Acceptance Criteria

1. THE Dashboard SHALL provide an interactable toggle control (e.g., a button or checkbox) that is reachable via keyboard Tab navigation and activatable via Enter or Space, for switching between the `light` and `dark` Theme.
2. WHEN the user activates the theme toggle, THE Dashboard SHALL switch the active Theme to the opposite value and apply the corresponding color styles to all rendered UI components within the current viewport within one animation frame (≤16 ms).
3. WHEN the user activates the theme toggle, THE Dashboard SHALL immediately persist the new Theme value to Local_Storage under the key `theme` as a JSON string; IF the Local_Storage write fails, THE Dashboard SHALL retain the visual theme change for the current session without displaying an error.
4. WHEN the Dashboard loads, THE Dashboard SHALL read the `theme` key from Local_Storage and apply the stored Theme by setting a `data-theme` attribute on the `<html>` or `<body>` element synchronously in a `<script>` tag in the `<head>` section, before any CSS or body content is parsed, to prevent a flash of unstyled content.
5. WHEN Local_Storage contains no value for `theme`, contains an unrecognized value, or contains corrupt data for that key, THE Dashboard SHALL apply the `light` Theme as the default.

---

### Requirement 8: Data Persistence and Integrity

**User Story:** As a user, I want my data to survive page refreshes, so that I never lose tasks, links, or settings accidentally.

#### Acceptance Criteria

1. THE Dashboard SHALL store all persistent data in Local_Storage using these defined keys and defaults: `tasks` → `[]`, `quickLinks` → `[]`, `pomoDuration` → `25`, `sortOrder` → `"default"`, `theme` → `"light"`; all values SHALL be stored as serialized JSON strings.
2. WHEN Local_Storage data for any key is missing or a `JSON.parse` call on the stored value throws a `SyntaxError`, THE Dashboard SHALL silently catch the error and use the defined default value for that key, without propagating an unhandled exception.
3. WHEN a data-modifying user action occurs (add/edit/delete task, add/delete link, change theme, change sort order, change Pomodoro duration), THE Dashboard SHALL write only the affected key to Local_Storage immediately after the action completes.
4. THE Dashboard SHALL read each Local_Storage key only once during the initial page load `DOMContentLoaded` event and SHALL not re-read from Local_Storage during subsequent user interactions.
5. IF a Local_Storage write operation throws a `QuotaExceededError` or any other exception, THE Dashboard SHALL catch the error and display a non-blocking notification informing the user that the change could not be saved, without reverting the in-memory state.

---

### Requirement 9: Responsive and Accessible UI

**User Story:** As a user, I want the Dashboard to be readable and usable across different screen sizes and in modern browsers, so that I can use it on any device.

#### Acceptance Criteria

1. THE Dashboard SHALL render without broken layout (no overlapping elements, no content clipped outside its container) and without uncaught JavaScript errors in the browser console in the latest stable release of Chrome, Firefox, Edge, and Safari.
2. THE Dashboard SHALL use exactly one CSS file (`css/style.css`) and exactly one JavaScript file (`js/main.js`); all styles and all scripting logic SHALL reside in these files respectively with no inline `style` attributes or inline `<script>` blocks (excluding the theme-restoration `<script>` in `<head>` per Requirement 7).
3. THE Dashboard SHALL apply a responsive layout using CSS so that at any viewport width between 320px and 2560px, no widget content overflows its container horizontally, no text is truncated without an affordance, and no horizontal scrollbar appears on the `<body>`.
4. THE Dashboard SHALL use semantic HTML5 elements (`<header>`, `<main>`, `<section>`, `<button>`, `<input>`, `<label>`, etc.) and SHALL ensure every interactive control has an associated `<label>` or `aria-label` attribute, is reachable via Tab key, and is activatable via Enter or Space key.
5. THE Dashboard SHALL complete the `window load` event within 2 seconds when loaded over a connection with a minimum throughput of 25 Mbps, measured from navigation start to the `load` event firing.
