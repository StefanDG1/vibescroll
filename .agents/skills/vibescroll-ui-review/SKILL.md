---
name: vibescroll-ui-review
description: Review VibeScroll app and website UI for interaction, accessibility, responsive behavior, and visual consistency against the accepted direction. Use for a UI audit or to verify a design implementation in a browser.
---

# VibeScroll UI review

Read `DESIGN.md` and the affected [screen ledger](../../../docs/design/APP-SCREEN-AND-LOADING-LEDGER.md#verify-the-core-journeys) rows. Use the [pinned Web Interface Guidelines](references/web-interface-guidelines.md) as a checklist. The checklist is a reference for findings, and the repo's workflow defines scope and evidence.

- Exercise the actual task in the browser. Confirm first render, return navigation, responsive layout and relevant busy, empty, failed or unavailable states. Use desktop and phone widths and add keyboard, zoom, dark theme and reduced motion where the change affects them. Respect the source and account scope.
- Evaluate visual hierarchy, repeatability of shared controls, focus/contrast, and whether the action labels match their outcomes. Use the repo's approved design and current rendered components as the reference. Consult W3C patterns for a complex control.
- On changed motion, inspect whether the transition helps track state. Test interruption, focus and reduced motion. Prefer immediate frequent navigation. Use [Emil Kowalski's motion review](https://aiforui.dev/skills/review-animations) for interaction-specific heuristics.
- An available Impeccable detector can suggest issues. Verify each claim in the actual UI. Findings based on a dated token list remain advisory.
- Show a screenshot or observed interaction and source location for each significant finding. Explain what to remove or change and why. Use [VibeScroll design taste](../vibescroll-design-taste/SKILL.md) when the owner needs to choose a new direction.
