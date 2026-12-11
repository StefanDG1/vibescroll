# Posts library

Posts library lists saved workspace posts with search, state/category/sort filters, equal preview thumbnail slots, and build-activity badges (`Proposals`, `Ready`, `PRs open`, `PRs shipped`) that load accurately on both direct URL visits and in-app navigation.

## Sub-features

- `posts-direct-load` renders complete proposal and PR build-activity badges on a direct cold load of `/posts` (backed by `libraryContext.proposals`, matching full `proposals` queries).
- `posts-no-likes-noise` omits the retired likes/shares bar from post rows and full post readers while retaining creator links and topics.
- `posts-equal-thumbs` keeps thumbnail preview frames aligned across posts with media and posts without media on desktop and phone widths.
- `posts-filters-stable` lets users filter by status, category, or search text without horizontal overflow or layout shifts.

## How to get to it (user POV)

- Open `/demo?view=posts` for the synthetic Posts library.
- Navigate directly to `/app/<org>/posts` (cold reload) in a local snapshot or signed-in workspace.
- Choose the `Posts` destination in the desktop rail or mobile bottom navigation bar, or click a topic pill from a Home post card.

## Driving it with playwright-cli

Preconditions:

- An isolated `apps/starter` server is healthy (`doctor.mjs --url http://127.0.0.1:3195 --route "/demo?view=posts"` exits `0`).
- A dedicated session `$session` is open.

- **Direct cold load.** Open the Posts route directly without visiting Home first. Run `playwright-cli "-s=$session" open "http://127.0.0.1:3195/demo?view=posts"` and `playwright-cli "-s=$session" resize 1440 900`. Observe `.source-list` renders saved post rows cleanly with zero horizontal overflow and zero `[data-slot=post-engagement]` bars.
- **Check build-activity badges.** Inspect rendered post row metadata via `playwright-cli "-s=$session" snapshot --filename "$evidence/posts-desktop.aria.yaml"`. Posts with proposals display build-activity badges (`proposal` / `PR open` / `PR shipped`) rather than likes/shares counters.
- **Check mobile layout and equal preview framing.** Resize to `390x844`. Run `playwright-cli "-s=$session" resize 390 844` and `playwright-cli "-s=$session" eval '() => ({ scrollW: document.documentElement.scrollWidth, innerW: window.innerWidth, rows: document.querySelectorAll(`.source-list article, .library-post-row`).length })'`. Observe `scrollW <= innerW` and `rows > 0`.
- **Proof.** Save `posts-desktop.png`, `posts-mobile.png`, and `posts-desktop.aria.yaml`. When verifying signed-in production, compare badge counts after a hard browser reload of `/app/<org>/posts` against SPA navigation from Home — both must match.

## Gotchas

- Never rely solely on clicking `Home -> Posts` to verify `/posts` data; SPA navigation reuses cached workspace state and hides missing fields in `convex/product.ts` `libraryContext`! Always verify a direct URL cold load.
- Backend `shares` tracking still exists for analytics (`Requests in window` on Trends) even though `/posts` rows do not render a likes/shares widget.
