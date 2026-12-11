# Mobile navigation

Mobile navigation renders a 5-destination bottom dock (`Home`, `Library`, `Save`, `Work`, `Account`) where every active tab uses one consistent rounded pill highlight (`::before`) and tapping or hovering any tab — including `Account` — never leaves a rectangular outer highlight box.

## Sub-features

- `nav-five-destinations` renders exactly 5 destinations (`Home`, `Library`, `Save`, `Work`, `Account`) at `<= 720px` with icon-only tabs and clear accessible names.
- `nav-account-highlight-parity` renders the selected `Account` tab with the exact same rounded pill background as `Home`, `Posts`, and `Work`, with `backgroundColor: rgba(0, 0, 0, 0)` on the outer button element.
- `nav-no-sticky-hover` keeps outer mobile dock buttons transparent even when `:hover` is active (touch devices stick `:hover` after tapping).

## How to get to it (user POV)

- Open any VibeScroll workspace route (`/demo`, `/demo?view=account`, or `/app/<org>`) at phone width (`<= 720px`).
- Tap any of the 5 bottom-dock destinations (`Home`, `Posts`, `Save`, `Work`, `Account`).

## Driving it with playwright-cli

Preconditions:

- An isolated `apps/starter` server is healthy (`doctor.mjs --url http://127.0.0.1:3195 --route /demo` exits `0`).
- Viewport is set to `390x844`.

- **Verify 5 destinations on Home.** Run `playwright-cli "-s=$session" open "http://127.0.0.1:3195/demo"` and `playwright-cli "-s=$session" resize 390 844`. Run `playwright-cli "-s=$session" eval '() => ({ count: document.querySelectorAll(`.mobile-nav > button`).length, labels: [...document.querySelectorAll(`.mobile-nav > button`)].map((b) => b.getAttribute(`aria-label`) || b.innerText.trim()) })'`. Observe `count === 5`.
- **Switch to Account and inspect outer button vs pill styles.** Navigate to Account (`playwright-cli "-s=$session" goto "http://127.0.0.1:3195/demo?view=account"` or click the Account dock button). Run `playwright-cli "-s=$session" eval '() => { const btn = document.querySelector(`.mobile-nav > .account-trigger`) || document.querySelector(`.mobile-nav > button[aria-current=page]`); const s = btn ? getComputedStyle(btn) : null; const b = btn ? getComputedStyle(btn, `::before`) : null; return { current: btn?.getAttribute(`aria-current`), outerBg: s?.backgroundColor, boxShadow: s?.boxShadow, pillRadius: b?.borderRadius, pillOpacity: b?.opacity, pillBg: b?.backgroundColor }; }'`. Observe `current === "page"`, `outerBg === "rgba(0, 0, 0, 0)"`, `boxShadow === "none"`, and `pillOpacity === "1"` with rounded `999px` pill geometry.
- **Hover stress test on Account tab.** Hover the Account button (simulating mobile sticky `:hover` after tap) and re-run the same `getComputedStyle` check. Confirm outer `bg` remains `"rgba(0, 0, 0, 0)"` (no grey rectangular box from legacy `atlas.css` `:root[data-app-theme] .account-trigger:hover`).
- **Proof.** Capture `mobile-nav-account.png` and `mobile-nav-account.aria.yaml` showing the bottom dock with `Account` active and matching the pill style of `Home`.

## Gotchas

- Desktop mouse hover and mobile touch sticky `:hover` behave differently: testing only a click without checking hovered styles on `.mobile-nav > .account-trigger` can miss a CSS specificity leak from `atlas.css`.
- Always check both `light` and `dark` themes (`document.documentElement.dataset.appTheme`) when touching `atlas.css` or `carbon-app.css` navigation rules.
