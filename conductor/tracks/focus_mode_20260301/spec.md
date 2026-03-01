# Specification: Focus Mode Implementation

## Overview
Implement a functional "Focus Mode" for Sanctuary. This feature allows users to initiate a timed, high-intensity focus session that overrides standard schedules and provides a calm, intentional environment for deep work.

## Functional Requirements
- **Timed Sessions**: Users can choose from preset durations: 15, 30, or 60 minutes via interactive pills in the popup.
- **Nuclear Blocking**: During a focus session, Sanctuary will block all sites categorized as "distractions" (Social, Entertainment, News, Adult Content as defined in `PRESET_CATEGORIES`) in addition to the user's custom boundaries. This ensures a "nuclear" level of focus that is more restrictive than the standard schedule-based blocking.
- **Visual Feedback**:
    - **Ambient Shift**: The popup background will shift to a deep moss or terra tone to signal an active focus state.
    - **Minimalist Timer**: A non-aggressive, subtle countdown timer will be displayed to help users remain intentional without creating "timer anxiety."
- **Intentional Cancellation**: To prevent impulsive exits, stopping a session requires a "Breathe to Exit" interaction (a 3-second long-press on the stop button).
- **Session Persistence**: Focus sessions must persist even if the popup is closed. The background service worker will manage the timer and rule synchronization.

## Non-Functional Requirements
- **Zero Latency**: Blocking rules must be updated immediately upon starting or stopping a session via `declarativeNetRequest`.
- **Battery Efficiency**: Timer state is managed in `chrome.storage.local` and handled by the background service worker.

## Acceptance Criteria
- [ ] Users can start a Focus Mode session from the popup using duration presets.
- [ ] All "Nuclear" categories are immediately blocked upon session start.
- [ ] The popup UI reflects the active focus state with an ambient color shift and a subtle timer.
- [ ] Long-pressing the "Stop" button for 3 seconds successfully terminates the session and reverts rules.
- [ ] The session continues and rules remain active if the browser is restarted or the popup is closed.

## Out of Scope
- Custom duration input (sticking to 15/30/60 presets for initial implementation).
- Analytics tracking for focus session completion rates (Phase 2).
