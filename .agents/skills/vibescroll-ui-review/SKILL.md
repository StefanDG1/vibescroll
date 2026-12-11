---
name: vibescroll-ui-review
description: Review VibeScroll app and website UI for interaction, accessibility, responsive behavior, and visual consistency against the accepted direction. Use for a UI audit or to verify a design implementation in a browser.
---

# VibeScroll UI review

Read `DESIGN.md` and the affected [screen ledger](../../../docs/design/APP-SCREEN-AND-LOADING-LEDGER.md#verify-the-core-journeys) rows. Use the [pinned Web Interface Guidelines](references/web-interface-guidelines.md) as a checklist. For scripted browser launch, health checks, and feature recipes, use [Verify VibeScroll](../verify-vibescroll/SKILL.md).

- Exercise the actual task in the browser on both desktop (`1440x900`) and phone viewports (`390x844` and `390x640` for real-phone height pressure). Verify direct URL hard loads separately from in-app tab navigation so stripped route projections cannot hide behind SPA caches.
- Check mobile geometry and interaction invariants explicitly: equal-height carousel slides (`0px` vertical shift of pagination controls across image and text-only cards), scroll-chaining out of minimized browse lists into the next post, transparent outer mobile dock buttons with hover fills gated behind `@media (hover: hover)`, and real signed-in or local-snapshot content density (synthetic `/demo` hides multi-slide bloat and live policy caps).
- Evaluate visual hierarchy, repeatability of shared controls, focus/contrast, and whether action labels match their outcomes. Keep the Carbon shell cohesive instead of stacking generic cards or redundant controls. Consult W3C patterns for complex controls.
- On scroll-linked or gesture-driven motion, keep one clear owner of settled state (write inline CSS custom properties synchronously during active drag and clear them on settle so CSS attribute selectors own rest states). Test interruption, focus, and reduced motion. Use [Emil Kowalski's motion review](https://aiforui.dev/skills/review-animations) for interaction-specific heuristics.
- An available Impeccable detector can suggest issues. Verify each claim in the actual UI. Findings based on a dated token list remain advisory.
- Show a screenshot or observed interaction and source location for each significant finding. Explain what to remove or change and why. Use [VibeScroll design taste](../vibescroll-design-taste/SKILL.md) when the owner needs to choose a new direction.
