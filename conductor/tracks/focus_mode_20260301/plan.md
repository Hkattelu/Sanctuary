# Implementation Plan: Focus Mode

## Phase 1: Foundation & Storage Logic [checkpoint: b546970]
- [x] Task: Extend Storage Utility for Focus Mode (7343305)
    - [x] Write tests for `getFocusMode`, `setFocusMode`, and `clearFocusMode` in `utils/storage.js`
    - [x] Implement `getFocusMode`, `setFocusMode`, and `clearFocusMode` using `chrome.storage.local`
- [x] Task: Background Logic for Timer and Rules (714d0d5)
    - [x] Write tests for focus session initiation and rule synchronization in `background/service-worker.js`
    - [x] Implement `startFocusSession(duration)` that sets an alarm and updates `declarativeNetRequest` rules with "Nuclear" categories (Social, Entertainment, News, Adult)
    - [x] Implement `stopFocusSession()` that clears alarms and reverts rules
    - [x] Update `chrome.alarms.onAlarm` to handle focus session expiration
- [x] Task: Conductor - User Manual Verification 'Phase 1: Foundation & Storage Logic' (Protocol in workflow.md) (b546970)

## Phase 2: Popup UI & Interaction
- [x] Task: Duration Presets and Start Action (c4079d1)
    - [x] Write tests for duration preset selection and starting focus mode in `popup/popup.js`
    - [x] Implement duration preset pills (15, 30, 60) in `popup/popup.html`
    - [x] Implement `startFocusMode` trigger in `popup/popup.js` that communicates with background script
- [x] Task: Focus State UI (Ambient & Timer) (c4079d1)
    - [x] Write tests for UI state updates when focus mode is active in `popup/popup.js`
    - [x] Implement ambient color shift (CSS variables/classes) in `popup/popup.css`
    - [x] Implement subtle countdown timer display in `popup/popup.html` and update logic in `popup/popup.js`
- [x] Task: "Breathe to Exit" (Long-press) (c4079d1)
    - [x] Write tests for long-press cancellation logic in `popup/popup.js`
    - [x] Implement 3-second long-press interaction on the Stop button in `popup/popup.js`
    - [x] Add visual progress indicator for the long-press (e.g., button filling up)
- [ ] Task: Conductor - User Manual Verification 'Phase 2: Popup UI & Interaction' (Protocol in workflow.md)

## Phase 3: Polish & Edge Cases
- [x] Task: Persistence & Re-hydration (286c6b9)
    - [x] Write tests for UI state re-hydration when popup is reopened during an active session
    - [x] Implement logic to check for active focus session on popup load and restore UI state (timer, background)
- [x] Task: Final Polish & Refinement (286c6b9)
    - [x] Review and refine "Nuclear" block list categories in `utils/storage.js`
    - [x] Audit "non-aggressive" timer aesthetics and ambient transitions
- [ ] Task: Conductor - User Manual Verification 'Phase 3: Polish & Edge Cases' (Protocol in workflow.md)
