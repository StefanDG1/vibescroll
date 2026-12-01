---
name: VibeScroll
description: VibeScroll's Carbon design system for the app and public site.
colors:
  canvas: "#fafafa"
  panel: "#ffffff"
  ink: "#24262b"
  subtle: "#555b66"
  line: "#d3d5d9"
  primary: "#2f51ac"
  primary-foreground: "#ffffff"
  accent: "#e4ebff"
  focus: "#274caa"
  dark-canvas: "#17181a"
  dark-panel: "#202124"
  dark-ink: "#f0f1f3"
  dark-subtle: "#b7bac2"
  dark-line: "#383b41"
  dark-primary: "#b5c6ff"
  dark-primary-foreground: "#18243e"
  dark-accent: "#28354e"
  dark-focus: "#a7bcff"
---

# VibeScroll design guidelines

## Carbon

Use Carbon with the VibeScroll UI kit for app and public work. The [shared theme](packages/ui/carbon.css) defines the implemented light and dark roles. The [owner preferences](docs/design/DESIGN-TASTE.md) and [design workflow](docs/design/DESIGN-WORKFLOW.md) guide later comparisons. Use the [upgrade plan](docs/design/CARBON-UPGRADE-PLAN.md) for journey requirements and the [operating record](docs/operations/CURRENT-STATE.md#start-here) for the serving build.

Neutral surfaces let captions and creator media carry the color. Use blue for actionable links and selection, green for confirmed success, amber for pending or blocked work, and red for errors or destructive actions. Keep a system sans stack. Use compact reading and control sizes in the app, and a larger display scale on the public homepage. Use 44 px controls, 6 px control corners and 10 px panel corners for the primary Carbon patterns. Check individual routes because earlier styles still layer beneath the shared theme.

Use the existing controls for ordinary actions. Base UI supplies the grouped searchable category picker. React Aria supplies the keyboard model for the vertical Knowledge tree. VibeScroll owns the styling for both.

Use the shared spacing scale in 4 px steps. Use 12 px for fine metadata, 14 px for compact controls, 15 px for body text and 18 px for row titles at the browser's default text size. Prefer relative sizes and content-driven wrapping.

Keep the desktop rail mark and predictable app navigation. Browse is the sole Home composition. Use its creator, source media and expandable insights as the starting point for the full reader and compact posts. Keep the post and evidence reading order recognizable on a phone. The public website uses its own recipe and can express the same identity with a larger display scale. Use the existing brand artwork when it serves the page.

## Component and interaction guidelines

- Begin with the user's task and the information needed at a glance. Use headings, spacing and type weight to establish reading order. Give the primary action a clear label and one consistent treatment.
- Share components for creator attribution, media, insights, status, menus and actions where the behavior is shared. Document compact and expanded variants when their information needs differ.
- Use semantic color tokens in both themes. Make selection, focus, error and unavailable states legible using text or shape as well as color. Keep focus visible and retain the existing target-size standard for primary controls.
- Preserve the reader's place, exact evidence, and scoped access. Keep usable content during transient updates. Put progress, errors and recovery next to the affected item. Confirm the result before presenting it as complete.
- Give frequently used actions a direct response. Use motion to explain changes or preserve spatial context. Respect reduced motion and the app's motion preference. Test interruption and focus restoration for overlays.
- Keep shared navigation and content hierarchy between desktop and phone. Let content wrap or stack naturally. Retain the same capabilities when layouts change.

The [screen ledger](docs/design/APP-SCREEN-AND-LOADING-LEDGER.md#verify-the-core-journeys) defines interaction acceptance. [Current state](docs/operations/CURRENT-STATE.md#start-here) identifies the serving baseline and separates accepted behavior from open work.
