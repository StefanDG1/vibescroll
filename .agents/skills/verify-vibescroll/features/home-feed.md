# Home feed

Home feed displays one saved, analyzed post per viewport in Browse mode with a separated title and topic header above equal-height media/insight slides, inline proposals and recommended projects, smooth mobile scroll-linked collapsing into a compact strip, and vertical scroll snapping to the next post.

## Sub-features

- `home-header-separate` keeps the post title and category pills visible above the carousel across slides (not buried inside Slide 1).
- `home-equal-slides` paginates across media and text-only insight slides with `0px` vertical shift in the `< 1 / N >` controls and no `Insight X of Y` badge or duplicate standalone resource-only slides.
- `home-no-likes-bar` omits the retired heart/shares engagement bar on Browse Home (while preserving `/onboarding` preview CTA).
- `home-mobile-morph` smoothly collapses the carousel into the docked mini-post strip (without `< >` stepper arrows) when scrolling down into Proposals/Projects on mobile, and restores it cleanly when scrolling back up or tapping the strip.
- `home-next-post-scroll` allows advancing to the next post via downward scroll even after expanding the minimized-insights Projects/Proposals view.

## How to get to it (user POV)

- Open `/demo` for the zero-auth synthetic Home feed.
- Open `/app` on a local snapshot preview (`http://127.0.0.1:3192/app`) or signed-in `/app/<org>` in production.
- Choose the `Home` destination in the desktop rail or mobile bottom navigation bar.

## Driving it with playwright-cli

Preconditions:

- An isolated `apps/starter` server is healthy at `http://127.0.0.1:3195` (`doctor.mjs --url http://127.0.0.1:3195 --route /demo` exits `0`).
- A dedicated session `$session` (for example `verify-home-1`) and workspace evidence folder `$evidence = "outputs/verify-home-1"` are prepared.

- **Desktop Browse load.** Open Home at desktop width. Run `playwright-cli "-s=$session" open "http://127.0.0.1:3195/demo"` and `playwright-cli "-s=$session" resize 1440 900`. A `[data-feed-post][data-feed-layout=browse]` card renders with its title and topic links above `[data-post-carousel]`, inline Projects/Proposals in the right column, and zero `[data-slot=post-engagement]` elements.
- **Equal-height slide pagination.** Measure `Next card` Y position before and after clicking `Next card`. Run `playwright-cli "-s=$session" eval '() => { const post = document.querySelector(`[data-feed-post]`); const next = [...(post?.querySelectorAll(`button`) ?? [])].find((b) => b.getAttribute(`aria-label`) === `Next card`); const y0 = next ? Math.round(next.getBoundingClientRect().top) : null; if (next) next.click(); const y1 = next ? Math.round(next.getBoundingClientRect().top) : null; return { layout: post?.getAttribute(`data-feed-layout`), likesBar: !!post?.querySelector(`[data-slot=post-engagement]`), y0, y1, deltaY: y0 !== null && y1 !== null ? Math.abs(y1 - y0) : null, counter: post?.querySelector(`output`)?.textContent?.trim() }; }'`. Observe `layout: "browse"`, `likesBar: false`, `deltaY <= 1`, and counter advancing from `1 / N` to `2 / N`.
- **Mobile viewport and zero overflow.** Resize to phone dimensions (`390x844` and `390x640`). Run `playwright-cli "-s=$session" resize 390 844` and `playwright-cli "-s=$session" eval '() => ({ scrollW: document.documentElement.scrollWidth, innerW: window.innerWidth, likesBar: !!document.querySelector(`[data-slot=post-engagement]`), hasInsightCounter: document.body.innerText.includes(`Insight 1 of`) })'`. Observe `scrollW <= innerW`, `likesBar: false`, and `hasInsightCounter: false`.
- **Mobile collapse morph and settle ownership.** Dispatch downward wheel input over `[data-post-copy]` on the first post, wait 400ms for settle, then inspect collapse ownership and overscroll. Run `playwright-cli "-s=$session" eval '() => { const el = document.querySelector(`[data-feed-post] [data-post-copy]`); el?.dispatchEvent(new WheelEvent(`wheel`, { deltaY: 220, bubbles: true, cancelable: true })); return Boolean(el); }'` followed after 400ms by `playwright-cli "-s=$session" eval '() => { const src = document.querySelector(`[data-feed-post] [data-feed-column=source]`); const copy = document.querySelector(`[data-feed-post] [data-post-copy]`); return { expanded: src?.getAttribute(`data-projects-expanded`), inlineCollapse: src?.style.getPropertyValue(`--collapse`), overscrollY: copy ? getComputedStyle(copy).overscrollBehaviorY : null }; }'`. Observe `expanded: "true"`, `inlineCollapse: ""`, and `overscrollY !== "contain"`.
- **Proof.** Capture desktop and mobile ARIA snapshots and screenshots into `$evidence`. Run `playwright-cli "-s=$session" snapshot --filename "$evidence/home-mobile.aria.yaml"` and `playwright-cli "-s=$session" screenshot --filename "$evidence/home-mobile.png"`. Both artifacts show the separated header, collapsed strip without `< >` buttons, and Projects/Proposals list cleanly.

## Gotchas

- Always quote `"-s=$session"` in PowerShell 5.1; unquoted `-s=$session` passes the literal text `$session`.
- `playwright-cli` only writes `--filename` inside workspace roots (use `outputs/verify-.../`, never `%TEMP%` or user profile dirs).
- `/demo` uses a small synthetic fixture (2 posts, few slides). It cannot expose multi-resource slide bloat (e.g., 16-slide posts) or real long titles; use the local private snapshot (`port 3192`) or signed-in production when auditing content density.
- Do not assert `[data-slot=post-engagement]` on Home — the likes/shares bar was removed from Home and full Post readers while remaining on `/onboarding` previews.
