# Track Implementation Plan: Dark Mode Support

## Phase 1: Theme State Management [checkpoint: e9825c5]

- [x] Task: Update storage utilities to support theme persistence (8b29100)
    - [x] Write lightweight tests for storage theme logic in `tests/storage.test.js`
    - [x] Implement `getTheme` and `setTheme` in `utils/storage.js`
- [x] Task: Conductor - User Manual Verification 'Phase 1: Theme State Management' (e9825c5)

## Phase 2: CSS Refactoring [checkpoint: 97c9245]

- [x] Task: Define dark theme color tokens (5c4f94c)
    - [x] Update `:root` in `popup/popup.css`, `options/options.css`, and `blocked/blocked.css` to use CSS variables for all colors
    - [x] Implement media query `@media (prefers-color-scheme: dark)` and `[data-theme='dark']` overrides
- [x] Task: Conductor - User Manual Verification 'Phase 2: CSS Refactoring' (97c9245)

## Phase 3: UI and Logic Implementation [checkpoint: 117c482]

- [x] Task: Implement theme toggle in Options page (1b1686f)
    - [x] Write tests for theme toggle interaction in `tests/options.test.js`
    - [x] Add toggle element to `options/options.html`
    - [x] Implement toggle event listener in `options/options.js`
- [x] Task: Apply theme logic to Popup and Blocked pages (a8e208f)
    - [x] Write tests for theme application in `tests/theme_apply.test.js`
    - [x] Implement theme detection and application in `popup/popup.js` and `blocked/blocked.js`
- [x] Task: Conductor - User Manual Verification 'Phase 3: UI and Logic Implementation' (117c482)

## Phase 4: Final Polish & Validation [checkpoint: afe8a39]

- [x] Task: Final aesthetic review (afe8a39)
    - [x] Ensure transitions are subtle and consistent
    - [x] Verify accessibility (WCAG AA) in dark mode
- [x] Task: Conductor - User Manual Verification 'Phase 4: Final Polish & Validation' (afe8a39)
