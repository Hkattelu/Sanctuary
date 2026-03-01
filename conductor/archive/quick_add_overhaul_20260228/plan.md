# Implementation Plan: Quick Add Improvements & Cairn Visual Overhaul

This plan outlines the steps for improving the Quick Add feature, adding category presets, refining the UI layout, and overhauling the Cairn visuals.

## Phase 1: Logic & Data (Quick Add & Presets) [checkpoint: b8ab03d]

- [x] Task: Implement dynamic filtering for Quick Add chips
    - [x] Create utility to check if a URL is already in the block list
    - [x] Modify `popup.js` and `options.js` to filter out already-blocked chips on load
- [x] Task: Implement Category Presets logic
    - [x] Define the URL sets for each category (Porn, Social, Entertainment, News)
    - [x] Create a function to bulk-add a category's URLs to storage
    - [x] Add event listeners to the new preset buttons
- [x] Task: Conductor - User Manual Verification 'Phase 1: Logic & Data' (Protocol in workflow.md)

## Phase 2: UI Structure & Refinement [checkpoint: 9cce081]

- [x] Task: Reorder layout and update Popup header
    - [x] Reorder sections in `popup.html` and `options.html` (Schedule above Quick Add)
    - [x] Move Gear icon to top-left in `popup.html`
    - [x] Adjust vertical spacing in `popup.css` and `options.css`
- [x] Task: Add Presets UI to Popup and Options
    - [x] Create the Presets button group in `popup.html` and `options.html`
    - [x] Style the preset buttons in `popup.css` and `options.css`
    - [x] Refine contrast and section compactness based on feedback
- [x] Task: Conductor - User Manual Verification 'Phase 2: UI Structure & Refinement' (Protocol in workflow.md)

## Phase 3: Visual Overhaul (Cairns) [checkpoint: 3a3522b]

- [x] Task: Redesign Cairn visual assets/CSS
    - [x] Create the "Soft 3D / Layered" organic stone styles in CSS
    - [x] Implement layered shadows and organic border-radius
    - [x] Update the Cairn rendering logic in `options.js` (if needed) or the blocked page
- [x] Task: Conductor - User Manual Verification 'Phase 3: Visual Overhaul' (Protocol in workflow.md)

## Phase 4: Final Polish & Verification [checkpoint: 75a8d81]

- [x] Task: Final cross-surface testing
    - [x] Verify Quick Add behavior on both popup and options
    - [x] Verify Presets add all expected URLs
    - [x] Verify visual consistency across themes (if applicable)
- [x] Task: Conductor - User Manual Verification 'Phase 4: Final Polish & Verification' (Protocol in workflow.md)
