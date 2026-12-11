# Proposal workspace

Proposal workspace lets a user move directly from a saved post and project shortlist into a focused proposal draft, conversational refinement chat, and direct `Draft > Plan > PR` handoff without leaving Home or needing an intermediate GitHub Issue step.

## Sub-features

- `proposal-shortlist-inline` displays saved proposals, recommended projects, and inline `Other projects` directly inside the post card (no floating popover menu).
- `proposal-workspace-open` opens an inline proposal workspace on desktop (narrowing the left carousel column) and full-focus expanded workspace on mobile.
- `proposal-mobile-header-hide` hides `.postHeader` (title + categories) on mobile while `[data-workspace-open="true"]` is active to maximize reading and chat space, keeping only the creator bar and compact post strip above the workspace.
- `proposal-direct-pr-stepper` shows the 3-step `Draft > Plan > PR` path (omitting a mandatory GitHub Issue gate).
- `proposal-chat-composer` keeps the chat composer pinned at the bottom of the workspace with quick refinement chips and an accessible send action.

## How to get to it (user POV)

- Select an existing proposal row (`Continue`) or recommended/other project row (`Start plan` / `+`) inside a Home feed post card.
- Open `/demo?proposal=<id>` or a direct signed-in proposal URL `/app/<org>/proposals/<proposalId>`.
- Open a proposal from the `Work` (`Proposals`) destination.

## Driving it with playwright-cli

Preconditions:

- An isolated `apps/starter` server is healthy (`doctor.mjs` exits `0`), using either `/demo` (read-only synthetic preview) or a local snapshot / signed-in session for live plan generation.
- Viewport is tested at both `1440x900` and `390x640`.

- **Inspect shortlist and inline Other projects.** On Home, verify `[data-project-section]` renders saved proposals/recommended projects and that any `Other projects` rows render inline rather than in a floating popover. Run `playwright-cli "-s=$session" snapshot --filename "$evidence/proposal-shortlist.aria.yaml"`.
- **Open inline workspace.** Click the primary proposal or project action button inside `[data-project-section]` (for example `Open` / `Continue` / `Start plan` or the project tile button). Observe `[data-workspace-open=true]` becomes set on the post container and the `Projects` back button appears inside the workspace header.
- **Verify mobile header collapse inside workspace.** At `390x640`, run `playwright-cli "-s=$session" eval '() => { const s = document.querySelector(`[data-workspace-open=true]`); const h = s?.querySelector(`[class*=postHeader]`); return { open: !!s, headerDisplay: h ? getComputedStyle(h).display : null, scrollW: document.documentElement.scrollWidth, innerW: window.innerWidth }; }'`. Observe `open: true`, `headerDisplay: "none"`, and `scrollW <= innerW`.
- **Verify direct stepper and chat dock.** Run `playwright-cli "-s=$session" snapshot --filename "$evidence/proposal-workspace.aria.yaml"` and confirm the stepper copy shows `Draft` / `Plan` / `PR` (not a mandatory `Issue` step) and the composer input is visible without overlapping the mobile bottom dock.
- **Return to shortlist.** Click the `Projects` back button (`button` named `Projects`). Observe `[data-workspace-open="true"]` clears and the mobile `.postHeader` becomes visible again.
- **Proof.** Capture `proposal-workspace.png` at `390x640` and `1440x900` alongside `proposal-workspace.aria.yaml`.

## Gotchas

- Never click live AI plan generation or send live chat messages in production without explicit owner budget permission; `/demo` is read-only and spends zero credits.
- If a signed-in production workspace shows `"Processing budget unavailable"` (`HTTP 400 / BUDGET_EXCEEDED`), inspect Convex `PROPOSAL_SERVICE_CONFIGURATION_JSON` (`maximumTotalJobs`) and `proposalServiceCounters` separately from the user's monthly credit pool — app credits and policy job counters are distinct boundaries.
- Do not scroll the outer Home feed while `[data-workspace-open="true"]` is active; workspace scroll containment is intentional there (`overscroll-behavior-y: contain` is scoped to `[data-workspace-open="true"] .sourceCopy`).
