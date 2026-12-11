# VibeScroll verification map

This directory is the maintained source for verifying the user-facing behavior of VibeScroll (`apps/starter`). Read this index before driving the app, then use the matching feature file as the recipe.

## Baseline preconditions

- Launch an isolated `apps/starter` preview on a dedicated loopback port (for example `http://127.0.0.1:3195` for `/demo`, or `http://127.0.0.1:3192` via `./scripts/start-local-snapshot.ps1` for real saved posts).
- Run `node .agents/skills/verify-vibescroll/scripts/doctor.mjs --url <baseUrl> --route <route>` and require exit code `0` (`status: "ok"`, `service: "vibescroller"`).
- Use an isolated `playwright-cli` session (`-s=verify-<runId>`) so concurrent runs never share browser state or disturb the user's Chrome profile.
- Never drive a server or browser session that was not started by this verification run (except read-only signed-in production checks explicitly targeting an authorized session).

## Driving conventions

- Start every recipe from its baseline URL and viewport (`1440x900` desktop, `390x844` phone, and `390x640` compact phone when vertical density is affected).
- Prefer ARIA roles/accessible names and explicit `data-*` attributes over hashed CSS module classes or hardcoded pixel coordinates.
- Treat every command as literal. In Windows PowerShell 5.1, quote `"-s=$session"` and avoid nested double-quoted JSON strings in CLI arguments.
- On a fresh isolated browser profile, dismiss the `Optional analytics` cookie banner (`Reject analytics`) before taking bottom-dock screenshots so the dialog does not obscure the mobile navigation bar.
- Test direct URL loads (`open <route>`) separately from SPA tab transitions when verifying `/posts`, `/trends`, or `/posts/[id]`.
- Close only your named `playwright-cli` session and spawned server PID on cleanup; never remove the evidence directory during cleanup.

## Proof and skip reporting

- Capture both the user action and the resulting state, not only the final screen.
- UI proof includes an ARIA snapshot (`*.aria.yaml`) and a screenshot (`*.png`) showing VibeScroll's rendered state, plus geometry measurements (`*.json`) when layout stability or scroll-chaining is under test.
- Direct-route proof confirms the rendered state after a hard page load, not merely after client-side navigation from Home.
- Record the feature ID, entry point, viewport, theme, and data source (`/demo`, private snapshot, or signed-in production) alongside every artifact.
- Report an unreachable path (for example signed-in Convex policy checks when only `/demo` is available) with the attempted command and the unmet precondition. Never report a skipped signed-in path as verified via `/demo`.

## Feature entry contract

Each feature file starts with an H1 title and one paragraph describing the user-visible behavior. It then uses exactly four H2 sections in this order.

1. `Sub-features` lists short IDs with one line for each behavior.
2. `How to get to it (user POV)` lists every user entry point.
3. `Driving it with playwright-cli` starts with `Preconditions:` and uses labeled bullets pairing each user action with an exact command and observable result.
4. `Gotchas` lists traps that can waste or invalidate a verification run.

Keep implementation internals out of the map. Name only user paths, stable handles, required state, commands, and observable proof.

## Features

- [Home feed](./home-feed.md) covers Browse post reading, separated title/category header, equal-height slide pagination, mobile scroll-linked morph, next-post scroll chaining, and absence of the removed likes/shares bar.
- [Proposal workspace](./proposal-workspace.md) covers inline project shortlist, inline `Other projects`, opening the proposal workspace, direct `Draft > Plan > PR` progression, and hiding mobile post headers inside chat.
- [Posts library](./posts-library.md) covers direct-URL `/posts` loading, proposal/PR build-activity badges, equal thumbnail slots, and filter controls without likes/shares noise.
- [Trends activity](./trends-activity.md) covers direct-URL `/trends` loading, build-activity KPIs (`Proposals`, `PRs open`, `PRs shipped`, `Requests in window`), and 7-day / 30-day window switching.
- [Mobile navigation](./mobile-navigation.md) covers the 5-tab bottom dock, active pill consistency across Home, Posts, Save, Work, and Account, and zero sticky-hover highlight boxes on touch.
