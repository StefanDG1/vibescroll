# Start the implementation

For the public MCP contract, start with [developer documentation](developers/index.md) and [the authentication/subscription explanation](developers/subscription.md). [R135's documentation plan](strategy/MCP-DOCUMENTATION-AND-EFFICIENCY.md) records the audit and the five subsequent priorities that wait for owner alignment.

Mode: how-to. Version: 1.0.0.

## Continue existing work

Begin with the [current state summary](operations/CURRENT-STATE.md#start-here) and [repository instructions](../AGENTS.md) for the active checkout, current decisions, and subsystem references. Use the [continuation procedure](operations/CONTINUE-VIBESCROLL.md) when reviewing or releasing changes. The repository-establishment steps below describe the original setup.

Read [Saved posts, catalog access and individual Pro teams](strategy/POST-SUBSCRIPTIONS-CATALOG-AND-TEAMS.md) for the latest requested-post cache reuse, separate full-library add-on, individual member subscriptions/credits and precise settlement requirements.

For pricing and entitlements, read the [single Pro and credit-group plan](strategy/PRO-PRICING-AND-CREDITS.md) alongside the [current production and funding record](operations/CURRENT-STATE.md#standing-authority-and-sensitive-state).

Read [Shared intelligence and the VibeScroll moat](strategy/SHARED-INTELLIGENCE-MOAT.md) and [Versioned link to insights](launch-plan/2026-10-23/VERSIONED-LINK-TO-INSIGHTS.md) until their acceptance ledgers are complete. They contain the owner's latest backend-first priorities and supersede older routine permission/privacy ceremony where explicitly stated. Keep planned, locally tested and live claims separate.

Also read [Simple setup, persistent results and proposal feedback](strategy/SIMPLE-SETUP-AND-CLOSED-LOOP-PROPOSALS.md) until accepted. It preserves the later owner screenshots and the required issue/PR completion loop.

## Original repository setup

1. Read [Decisions](decisions.md).
2. Read [PRD](PRD.md).
3. Inspect CompanyNerve's current README, status record, and export command.
4. Export the foundation into a new empty repository named `vibe-scroller`.
5. Add this package without overwriting upstream licence notices.
6. Record the source commit and lockfile in `docs/implementation-status.md`.

Do not alter the upstream CompanyNerve production application. Keep VibeScroller provider projects and secrets separate.

## Follow the reading order

Read [Architecture](architecture.md), [Data model](DATA-MODEL.md), [API contracts](API-CONTRACTS.md), and [State machines](STATE-MACHINES.md) before implementing backend behavior.

Before changing a screen, use the [design workflow](design/DESIGN-WORKFLOW.md) and [screen ledger](design/APP-SCREEN-AND-LOADING-LEDGER.md). The original [dashboard proposal](DASHBOARD-AND-MOBILE-UX.md) and [website copy proposal](WEBSITE-AND-COPY.md) are historical.

For app text and marketing, also read all four [foundational documents](foundational/README.md). Use [the idea review process](foundational/COPY-AND-IDEAS.md) to record new ideas, conflicts and evidence, and keep the brief current.

Read the capture, repository, provider, runner, security, retention, and billing documents when beginning their work packages. Use [Implementation plan](IMPLEMENTATION-PLAN.md) to choose the next package. Use [Acceptance tests](ACCEPTANCE-TESTS.md) to decide whether it is complete.

Read [Provider setup](PROVIDER-SETUP.md) and [Launch checklist](LAUNCH-CHECKLIST.md) before changing any external account.

## Use the models and contracts

Run `python finance/calculate.py` from the package root to regenerate the planning scenarios. Run `python scripts/validate_package.py` to check document links, JSON, required files, and finance invariants. These commands validate the handoff, not the future application.

Treat `contracts/*.schema.json` as proposed serialized contracts. Generate runtime validators in the application and test that they reject unknown or invalid fields. Use `fixtures/` only in tests or explicitly labeled demo mode.

Keep the editable finance workbook beside `finance/assumptions.json`. Changing a workbook assumption does not update application billing. Change production price configuration through a reviewed migration and preserve existing customers' terms.

## Track external gates without blocking local development

Implement simulated responses for unavailable external accounts only in tests. Keep the real feature disabled and explain its state in the setup dashboard. Do not report a simulated integration as working.

The unresolved gates are provider registration and scopes, production credentials, actual tax evidence, legal publication review, source-access rights, and production security checks. They are listed individually in [Launch checklist](LAUNCH-CHECKLIST.md).
