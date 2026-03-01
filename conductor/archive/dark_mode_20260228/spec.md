# Track Specification: Dark Mode Support

## Context
Implement a cohesive dark mode across all extension surfaces (Popup, Options, and Blocked pages) while maintaining the "Zen" aesthetic.

## Goals
- Support system-level dark mode detection.
- Provide a manual toggle in the Options page.
- Ensure 50% test coverage for theme logic.
- Maintain brand identity with subtle, low-movement dark theme transitions.

## Key Requirements
1. **System Preference:** Default to the user's OS theme.
2. **Manual Override:** Store user preference in `chrome.storage.sync`.
3. **Cohesive Aesthetic:** Use the existing OKLCH-based color tokens with dark-themed variations.
4. **Subtle Transitions:** Maintain smooth, airy transitions when switching themes.

## Technical Tasks
- Update `storage.js` to handle theme state.
- Refactor CSS to use `prefers-color-scheme` and a `data-theme` attribute.
- Add toggle UI to `options.html`.
- Add theme application logic to `popup.js`, `options.js`, and `blocked.js`.
