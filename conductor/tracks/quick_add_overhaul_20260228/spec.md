# Track Specification: Quick Add Improvements & Cairn Visual Overhaul

## Overview
This track focuses on enhancing the usability and aesthetics of the Sanctuary extension, specifically the "Quick Add" feature and the visual representation of "Cairns" (focus wins). It addresses UI clutter, adds category-based presets, and improves the overall Zen aesthetic.

## Functional Requirements
- **Dynamic Quick Add Chips:**
    - Automatically hide Quick Add chips for sites that are already present in the user's block list.
    - If a site is removed from the block list, its corresponding chip should reappear upon the next reload of the extension popup or options page.
- **Category Presets:**
    - Introduce "Presets" for one-time bulk additions to the block list.
    - Initial presets include:
        - **Porn:** Blocking adult content.
        - **Social Media:** Facebook, Twitter, Instagram, TikTok, etc.
        - **Entertainment/Video:** YouTube, Netflix, Twitch, etc.
        - **News/Distractions:** CNN, BBC, Reddit, etc.
    - Interaction: Clicking a preset button adds its pre-defined URL set to the current block list.
- **UI Reordering & Refinement:**
    - Move the **Default Schedule** section above the **Quick Add** section on both the extension popup and the full options page.
    - **Popup Spacing:** Increase vertical spacing between components for a less cluttered feel.
    - **Settings Navigation:** Move the Settings (Gear) icon to the top-left of the popup for a cleaner, more intuitive layout.
- **Cairn Visual Overhaul:**
    - Redesign Cairns with a "Soft 3D / Layered" look.
    - Use organic, stone-like shapes to mimic stacked "Zen" stones.
    - Implement realistic, soft shadows and layered effects to provide depth.

## Non-Functional Requirements
- **Aesthetic Consistency:** Maintain the "Zen/Mindful" theme with modern CSS (OKLCH, CSS Variables).
- **Responsive Layout:** Ensure the new popup layout feels balanced and accessible.
- **Performance:** Ensure that category presets are added efficiently without causing UI lag.

## Acceptance Criteria
- [ ] Quick Add chips are hidden when their site is already blocked.
- [ ] Clicking a Preset button adds the correct category of URLs to the block list.
- [ ] The Default Schedule is positioned above Quick Add in both Popup and Options Page.
- [ ] The Popup has improved vertical spacing and a Gear icon in the top-left.
- [ ] Cairns feature a multi-layered, organic stone appearance with depth-simulating shadows.

## Out of Scope
- Real-time reactivity for chip reappearance (refresh-based is acceptable for now).
- Custom preset creation for users (fixed presets only for this track).
