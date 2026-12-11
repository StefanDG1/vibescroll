# Trends activity

Trends activity (`Save activity` -> `Build activity`) summarizes how saved posts convert into concrete build progress (`Proposals`, `PRs open`, `PRs shipped`) alongside distinct-person `Requests in window`, with a `Last 7 days` / `Last 30 days` window selector and top posts, creators, and categories.

## Sub-features

- `trends-build-kpis` renders the `Build activity` region (`region "Build activity on sampled posts"`) showing `Proposals`, `PRs open`, `PRs shipped`, and `Requests in window` (zero likes KPIs) on populated workspaces, or the explicit empty state `"There are no readable posts in this sample yet."` on `/demo?view=trends`.
- `trends-window-toggle` switches between `Last 7 days` and `Last 30 days` using `combobox "Activity window"`.
- `trends-rankings` lists posts, creators, and categories ranked by build activity (`prsMerged`, `prsOpen`, `proposals`) without leaking raw engagement jargon or broken mobile wraps.

## How to get to it (user POV)

- Open `/demo?view=trends` for the synthetic empty-state Trends preview.
- Navigate directly to `/app/<org>/trends` in a local snapshot or signed-in workspace.
- Choose `Save activity` from the `Saved posts` (`Library`) navigation tabs.

## Driving it with playwright-cli

Preconditions:

- An isolated `apps/starter` server is healthy (`doctor.mjs --url http://127.0.0.1:3195 --route "/demo?view=trends"` exits `0`).
- A dedicated session `$session` is open.

- **Direct load at desktop width.** Run `playwright-cli "-s=$session" open "http://127.0.0.1:3195/demo?view=trends"` and `playwright-cli "-s=$session" resize 1440 900`. Observe `heading "Save activity"`, `region "Build activity on sampled posts"`, `heading "Build activity"`, and zero `"Likes in window"` labels.
- **Toggle timeframe window.** Change `combobox "Activity window"` from `Last 7 days` to `Last 30 days` and snapshot ARIA state via `playwright-cli "-s=$session" snapshot --filename "$evidence/trends-30d.aria.yaml"`. Confirm `Last 30 days` is selected.
- **Check populated KPI grid (signed-in or local snapshot).** On a workspace with sampled posts (`/app/<org>/trends`), verify all four build-activity KPI cards (`Proposals`, `PRs open`, `PRs shipped`, `Requests in window`) render at both `1440x900` and `390x844` with `document.documentElement.scrollWidth <= window.innerWidth`.
- **Proof.** Save `trends-desktop.png`, `trends-mobile.png`, and `trends-30d.aria.yaml`.

## Gotchas

- `/demo?view=trends` intentionally renders `"There are no readable posts in this sample yet."` (zero sampled posts). Report the populated KPI grid as unverified on `/demo` unless also checked against a signed-in workspace or `tests/post-trends.test.ts` + `apps/starter/project-fit-live-ui.test.ts`.
- Keep `windowLikes` intact in backend Convex return payloads for backward compatibility even though the Trends UI highlights build activity and requests.
