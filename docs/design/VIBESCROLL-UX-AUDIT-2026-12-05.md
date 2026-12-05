# VibeScroll app and website UX audit

December 5, 2026. The baseline uses production release `0e0679aeb147`. See the [implementation plan](VIBESCROLL-UX-IMPLEMENTATION-PLAN-2026-12-05.md) for the desired behavior and release checks.

## Summary

The first production fix should stop desktop alerts from replaying existing inbox entries. I reproduced **30 calls to the desktop notification API** from one Shared posts → Home navigation. A test constructor recorded the calls in one tab and emitted zero real notifications.

The light-mode Posts status control fell from **15.14:1** contrast at rest to **1.02:1** on hover. The account menu and shared control recipes contained related state styles. Posts used different geometries for loading and finished rows. **Shared posts lists workspace grants.** The owner's workspace is named Personal workspace, and its received-grant list is empty. The account's independently entitled Catalog had 13 readable posts on the first page in the signed-in check.

The owner rates the app's look and feel **3/10**. My scored baseline averages **4.13/10 across the main app journeys**, **3.73/10 across six highlighted problem areas** and **4.66/10 across the full scored sample**, including public pages and synthetic fixtures. These are expert review scores, with measured evidence attached where available.

## Reproduced defects and observed behavior

| Severity | Finding and evidence | What it costs the user |
| --- | --- | --- |
| Critical | **Desktop notification replay.** Shared starts without an inbox slice. On navigation, the refreshed Home response provides up to 30 workspace entries. The browser initializes its seen IDs from initial props, treats later items as new regardless of read or creation time, and calls the notification API once for each ID. My suppressed test reproduced 30 calls with 30 tags and the stock title. The set belongs to a mounted component, so other tabs and later mounts can repeat the pattern. [Console alert handler](../../apps/starter/components/console.tsx#L771) · [Home query](../../convex/dashboard.ts#L155) | Normal navigation can fill the desktop inbox. It also makes an actual new notification hard to find. |
| Critical | **Unreadable light hover and open states.** The Posts status control uses text `#24262b` over `#27272a` on pointer hover. Dark text and background are almost the same. The same choice recipe sets the open-state background. Light rest was `#ffffff`, at 15.14:1. Dark hover measured 13.18:1. One desktop filter label overflowed its text container at 1440 px. [Shared choice recipe](../../packages/design-recipes/styles.css#L785) · [Posts widths](../../apps/starter/app/carbon-app.css#L16) · [WCAG contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) | The user cannot reliably read, confirm or change the current filter. Open states and other consumers need the same token-level fix. |
| High | **Posts skeleton and loaded grid diverge.** The old skeleton gives each row a small card and square placeholder. The loaded Posts layout uses full-width divided rows, a larger media column, metadata and a separate insights lane, below a five-part toolbar. The initial route fallback is generic, and a route can visibly switch from the generic placeholder to a second one. [Route fallback](../../apps/starter/app/app/loading.tsx) · [Skeleton markup](../../apps/starter/components/library-skeleton.tsx) · [Loaded row styles](../../apps/starter/app/carbon-app.css#L125) | The contents jump and the loading screen misrepresents the page. A size change can look like the wrong device's layout was served. |
| High | **The Home review button interrupts the feed.** The live button inserts a high-contrast large outline over the first finished post. Activity already has a destination from Posts. [Home control](../../apps/starter/components/home-feed.tsx#L586) | An operational reminder dominates the reading screen. |
| High | **Evidence viewer obscures the post.** The dialog is 100vw by 100dvh and adds a near-opaque surface over an already dark backdrop. The full-width content wrapper covers much of the apparent outside region. The close handler only accepts clicks with the dialog itself as the target. No open/close motion is defined in the viewer recipe. [Viewer behavior](../../apps/starter/components/evidence-viewer.tsx) · [Backdrop and viewer size](../../packages/design-recipes/styles.css#L909) | The screenshot looks like a replacement screen. Clicking around the image can leave the viewer open. |
| High | **Shared posts and Catalog are easy to confuse.** The signed-in route displayed an empty list in the workspace named Personal workspace. The list reads grants received by the active workspace. Grant creation requires a different, non-private recipient. Catalog access is an account entitlement with a separate browse setting, and the workspace display name does not determine it. The prior release recorded storage-limit errors when attempting to publish the two new Reel analyses to the Catalog. Both analyses are Ready privately. [Shared loader](../../apps/starter/lib/workspace-data.ts#L136) · [Recipient guard and shared query](../../convex/knowledgeGrants.ts#L258) · [Catalog evidence](../operations/evidence/launch-20261205-reel-and-saved-posts-production.json) | A user with Catalog access can land on an empty workspace grant list with no route to the material they expected. |
| High | **Save has competing actions.** The supplied dark popup shows an engine change control, long setup copy, Save and analyze, Save only, and Import saved links. The source also exposes cloud-analysis toggles in certain paths. The current one-link form has no inline clipboard action. No actual clipboard contents were read for this audit. [Save actions](../../apps/starter/components/console.tsx#L3522) | The user pauses to make product decisions before capture, and can accidentally opt out of analysis. |
| High | **Proposal flow sends users away from the work.** The supplied in-post draft offers a credit estimate action, a collapsed note and an Open in Work link. The existing backend already has draft versions, discussion, quoting and a distinct issue flow. The UI still presents them as separate chores. [Proposal controls](../../apps/starter/components/assistant-elements/proposal-artifact-core.tsx#L546) · [Discussion and quote contract](../../packages/contracts/proposal-loop.ts) | Too many transitions between the source, the current plan and the next instruction. |
| High | **Public footer consumes disproportionate space.** At 1440 px, the footer was 634 px tall. At 390 px it was 1,234 px and at 320 px 1,286 px. The sampled footer had 21 navigation links. The Light and Dark buttons were 29 px and 27 px wide, with zero corner radius. Their labels and active block read as unrelated text links. Measurements match in both themes. [Footer layout](../../apps/starter/app/public-experience.css#L163) · [Theme control](../../apps/starter/components/app-theme.tsx) | The lower half of the website feels loose. The small, separate theme targets are easy to miss or tap incorrectly. |
| Medium | **Account identity, sizing and elevation.** The open desktop menu was 235 px wide with a 69 px identity block. The workspace and identity compete on one line. The menu casts a 0 12px 32px black shadow at 40% opacity. The open trigger and highlighted item inherit dark-only styles in parts of the cascade. [Account menu](../../apps/starter/components/account-menu.tsx) · [Open and highlighted states](../../apps/starter/app/product.css#L1762) | The workspace context reads as a separate card without a clear hierarchy, and selection can look like an error or hover. |
| Medium | **Responsive inconsistency within otherwise correct shells.** Home, Posts, Knowledge and Shared samples showed the expected desktop rail at 1440 and bottom nav at 390. The user-supplied desktop skeleton had narrow card proportions while the served toolbar and rows used the wide grid. Desktop and mobile still need matching loading variants plus checks for duplicate dialogs, focus traps and pending state when resizing. [Shell and loading rules](../../apps/starter/app/app-navigation.css#L430) | The wrong placeholder can make the viewport feel broken even when navigation itself is in the correct location. |

## Other details to improve

- **Post and media hierarchy.** Some generated titles occupy the same role as a summary and then repeat in snippets. Audit title limits, creator links, which evidence count is meaningful, and the reading order. Preserve a clear fallback when the publisher, thumbnail or upload date is missing. Prefer a useful compact label to truncation of “Any upload date.”
- **Focus and selection.** The desktop Library item can look selected with only blue text in some states. Normalize visible boundaries and active indicators across navigation, filters, account, theme, insight cards and proposal panels. Test tab, Shift+Tab, Escape, touch and pointer independently. Distinguish hover and selection so touch styling cannot look stuck.
- **Loading and recovery.** Keep prior valid rows during pagination, filtering, focus refresh and detail reads. Show a short local error and retry from the affected section. Account for keyboard overlays, landscape evidence and safe areas. Reserve dimensions for text and media. Capture loading and ready together under controlled latency before reporting layout shift numbers.
- **Status and cost copy.** Route-based copy should follow the actual processing receipt and current quote. The recent live native Assistant canary used one preparation credit per Reel. The screenshot's zero-credit statement may refer to a different route, so the common capture surface needs runtime-specific truth and a clear failure status. [Recent live receipt](../operations/evidence/launch-20261205-reel-and-saved-posts-production.json)
- **Public surfaces.** Audit landings, buttons, forms, search, collection/creator details and theme behavior beyond the footer. Preserve legal navigation and consent. Use a smaller transition from the final call-to-action to footer links, and tighten grouped link spacing before changing public copy or claims.

## Scores by screen and category

Integer scores use the same scale across screens. **1** means broken or unusable, **3** means major friction, **5** means functional but inconsistent, **7** means solid, **9** means excellent, and **10** requires all applicable states to meet the agreed bar. Scores balance how the screen looks and what it lets a person do. The arithmetic mean gives every category equal weight. Evidence labels show where a score relies on a screenshot or code. Public sample scores cover the observed page state.

| Screen or interaction | Evidence | Hierarchy | Light | Dark | Desktop | Phone | Interaction | Loading | Motion | Recovery | Task flow | Average | Main reason |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Home | Live | 5 | 5 | 7 | 6 | 6 | 5 | 4 | 4 | 4 | 5 | 5.10 | Useful post order. The unfinished-saves button takes attention away from the first post. |
| Posts | Live | 5 | 2 | 7 | 6 | 6 | 3 | 2 | 3 | 5 | 6 | 4.50 | Unreadable light hover, clipped desktop filter label and mismatched skeleton. |
| Knowledge | Live shell and code | 4 | 5 | 6 | 5 | 5 | 5 | 3 | 3 | 4 | 5 | 4.50 | The first read can linger on a thin loading view. Score the loaded tree and narrow detail separately on the next pass. |
| Shared posts | Live | 4 | 6 | 6 | 5 | 5 | 5 | 4 | 4 | 2 | 2 | 4.30 | Personal exposes a permanent empty destination. Copy mixes the navigation expectation with a team-only grant model. |
| Post reader | Live and supplied | 5 | 5 | 6 | 6 | 5 | 4 | 4 | 3 | 5 | 5 | 4.80 | The media, insights and evidence work. Long titles, caption density and fragmented follow-up lower the reading score. |
| Evidence viewer | Supplied and code | 3 | 4 | 4 | 4 | 4 | 2 | 3 | 1 | 4 | 3 | 3.20 | An almost opaque full-screen surface obscures the post. Click-outside hit area is unreliable. |
| Save popup | Supplied and code | 4 | 5 | 6 | 5 | 4 | 3 | 4 | 2 | 4 | 2 | 3.90 | Two submit actions, analysis controls and import compete. No clipboard shortcut or confirmation animation. |
| Account popover | Live and supplied | 3 | 3 | 5 | 4 | 5 | 4 | 5 | 4 | 4 | 5 | 4.20 | A crowded identity row and excessive elevation. The open-state colors inherit legacy styles. |
| In-post proposal popup | Supplied and code | 3 | 5 | 6 | 4 | 3 | 4 | 4 | 3 | 4 | 2 | 3.80 | The user must quote, expand notes or leave the post to reach parts of the conversation and handoff. |
| Public landing | Live | 6 | 6 | 6 | 6 | 5 | 5 | 5 | 4 | 5 | 6 | 5.40 | The content is legible. The final call-to-action and footer leave an oversized closing area. |
| Public footer | Live | 3 | 5 | 5 | 4 | 2 | 3 | 5 | 4 | 5 | 4 | 4.00 | Long mobile link stack and three ungrouped theme hit areas with a square state highlight. |
| Pricing | Live sample | 5 | 6 | 6 | 6 | 5 | 5 | 5 | 4 | 5 | 5 | 5.20 | Readable first render. Recheck action hierarchy, plan details and responsive comparison without checkout. |
| Discover | Live sample | 5 | 6 | 6 | 6 | 5 | 5 | 4 | 4 | 4 | 5 | 5.00 | Browsable at inspected widths. Deep collection and creator loading remain to be tested. |
| Example | Live sample | 5 | 5 | 6 | 6 | 5 | 5 | 4 | 4 | 4 | 5 | 4.90 | A working Home example. It inherits the shared app interaction and layout risks. |
| Onboarding entry | Live sample | 5 | 6 | 6 | 5 | 6 | 5 | 4 | 4 | 4 | 5 | 5.00 | Legible first screen. The full resume, error and setup flow still needs a fixture pass. |
| Help index | Live sample | 5 | 6 | 6 | 6 | 5 | 5 | 5 | 4 | 5 | 6 | 5.30 | Clear headings. Check the articles' mobile links and navigation with the new footer. |
| Privacy template | Live sample | 5 | 6 | 6 | 6 | 6 | 5 | 5 | 4 | 4 | 6 | 5.30 | Readable and free of page overflow in this sample. Verify the legal siblings and footer controls. |
| Desktop inbox delivery | Live, suppressed delivery | 3 | 5 | 5 | 2 | 5 | 2 | 1 | 2 | 3 | 2 | 3.00 | One normal navigation produced 30 desktop-notification calls. |
| Work project index | Synthetic browser fixture | 5 | 6 | 6 | 6 | 5 | 5 | 4 | 4 | 4 | 5 | 5.00 | The project list fits both widths. Give project status, its next action and empty states more hierarchy. |
| Proposals index | Synthetic browser fixture | 5 | 6 | 6 | 6 | 5 | 5 | 4 | 3 | 4 | 4 | 4.80 | Proposal statuses fit, with room for a simpler distinction between work in progress and ready handoffs. |
| Activity inbox | Synthetic browser fixture | 4 | 6 | 6 | 5 | 5 | 4 | 4 | 3 | 4 | 4 | 4.50 | Activity reads as a list, with weak separation of actionable and informational updates. |
| Account page | Synthetic browser fixture | 5 | 6 | 6 | 6 | 5 | 5 | 4 | 4 | 4 | 5 | 5.00 | The page stays in bounds. Reduce spacing inconsistencies and put workspace context near the account heading. |
| Connections | Synthetic browser fixture | 5 | 6 | 6 | 6 | 5 | 5 | 4 | 4 | 4 | 5 | 5.00 | The list renders across widths. Verify real connected, stale, unauthorized and reconnect states. |
| Tasks | Synthetic browser fixture | 4 | 6 | 6 | 5 | 5 | 5 | 4 | 3 | 4 | 5 | 4.70 | A readable fixture with sparse hierarchy, especially for task status and recovery. |
| Save activity | Synthetic browser fixture | 4 | 5 | 6 | 5 | 5 | 4 | 4 | 3 | 4 | 4 | 4.40 | A useful destination for the removed Home button. Improve grouping, timestamps and stage explanations. |
| Shared post detail | Synthetic browser fixture | 5 | 6 | 6 | 6 | 5 | 5 | 4 | 4 | 4 | 5 | 5.00 | A received post can be rendered with attribution. Actual access and expiry need an independent grant test. |
| Collections index | Live sample | 5 | 6 | 6 | 6 | 5 | 5 | 5 | 4 | 4 | 5 | 5.10 | The index fits both widths. The entry points and empty collections need stronger hierarchy. |
| Documentation index | Live sample | 6 | 6 | 6 | 6 | 5 | 6 | 5 | 4 | 5 | 6 | 5.50 | The initial documentation renders without page overflow. Review long and narrow article states. |
| **Average by category** | **28 scored surfaces** | **4.50** | **5.36** | **5.89** | **5.32** | **4.89** | **4.43** | **4.04** | **3.46** | **4.14** | **4.54** | **4.66** | |

## Coverage and open evidence

- **Browser measurements.** Signed-in Chrome inspected Home, Posts, Knowledge shell, Personal Shared posts, source reader and desktop Account menu. Used 1440 px and 390 px browser widths, inspected both themes, and separately checked the footer down to 320 px. Public landing, Pricing, Discover, Example, onboarding first step, Help, Privacy, Collections and documentation indexes were also inspected. Eight live-hosted synthetic demo views cover additional app pages. The width checks represent browser emulation.
- **Reproduction and limitations.** Notification attempts were intercepted in one browser tab. The alert payload, count, navigation and scope are verified. No actual alerts were sent. The source reader loaded in a focused pass. Additional authenticated route samples stopped on the loading shell in one audit pass, so the audit records those observations without claiming a persistent production outage or guessing the cause. The baseline includes no objective CLS metric.
- **Screen inventory to finish on the implementation branch.** Work project details, standalone proposal version history, Settings/Workspace switch, Usage/Billing, Computers, entitled Catalog, real Trend samples, Team, account privacy and revoke states still need a signed-in score. The synthetic review of related app pages does not validate real data, membership permissions, costs or mutated states.
- **Public templates to extend from the sampled pages.** Collection index/detail, editions, public post/creator details, full Example navigation, pricing review and return, help articles, docs, setup, connect, onboarding resume and legal siblings. Sign-in, billing and permission-granted states require controlled fixtures or explicit authorized live checks.
- **Attachment map.** User evidence covers the unreadable Posts control, Account popup and desktop rail, Home review button, focused evidence frame, dark Posts skeleton, Personal Shared empty page, proposal popup, dual-action Save dialog and dark public footer/theme bar. The requested clipboard behavior is specified in the plan. The saved HyperFrames post was also retrieved from the authorized VibeScroll library for animation reference.
- **Before/after proof.** Repeat the exact 30-history navigation in two tabs, capture both themes and desktop/phone evidence, compare loading and loaded geometry, manually exercise outside dismissal and focus return, and review the proposal handoff with the owner before promoting any change.

## Priority order

1. Stop the replay in production after alignment and verify grouped delivery with safe test events.
2. Fix readability and the common Save flow. Remove the Home button. Resolve Account and footer styling.
3. Match placeholders to the loaded layouts and replace the evidence viewer treatment.
4. Redesign the in-post proposal conversation and make the Personal/Team sharing destinations clear. Treat catalog storage as its own capacity investigation.

[Complete implementation plan](VIBESCROLL-UX-IMPLEMENTATION-PLAN-2026-12-05.md)

## What changed in each pass

| Pass | Observation | Change and check |
| --- | --- | --- |
| Desktop alerts | 30 notification calls on Shared posts → Home | The same signed-in production navigation made zero calls, including after a full batching window. Injecting the same two-post burst in two signed-in tabs produced one “2 posts analyzed” summary. Browser delivery was intercepted. Unit cases cover same-post retries and new analysis versions, distinct posts, actionable notices and old entries. |
| Readable controls | Light hover fell to 1.02:1 | The production candidate passed pointer hover and keyboard-open contrast in both themes. The light panel measured at least 13.28:1 and the dark panel at least 12.55:1 across the checked local and protected states. |
| Posts and Save | Wrong-shaped placeholder rows and two capture actions | The loading rows and toolbar match the loaded width in signed-in production at 390 and 1440 px. The first row moved 7 px on phone and 6 px on desktop. Skeleton shimmer starts after 180 ms and follows reduced motion. A signed-in check found one Save action and a Paste control. A synthetic clipboard and intercepted write triggered one analysis request and a confirmation. The real Posts route kept Fully analyzed, Recently added and 30 displayed results. |
| Account and footer | Crowded identity label, heavy shadow and separate theme labels | The desktop Account menu stacks the name and workspace and uses a 19% shadow. The footer groups three labelled theme buttons. The live footer reduced from 1,286 to 939 px at a 320 px viewport and from 634 to 533 px at 1440 px. System, Light and Dark each applied their expected state. Seven public routes fit at both widths. |
| Evidence motion | Almost opaque viewer and an unreliable outside target | The demo uses the same native dialog as saved evidence. Browser checks loaded a real example image, dismissed the viewer from outside on desktop and phone, returned focus, and confirmed Escape with a 0 ms reduced-motion transition. The signed-in canonical Reel reader loaded a protected 540 × 960 frame, dismissed from outside, and returned focus. |
| Sharing | Empty workspace list while the account could read the Catalog | The separate signed-in Catalog route returned 13 entries on its first page. The follow-up adds a Catalog link on the empty Shared posts view, with the same access check at the Catalog destination. A workspace's received posts remain in the workspace list. |
| Proposal | Credit estimate, collapsed note and external navigation were competing steps | Discussion and Copy coding brief are in the post dialog. The composer has editable starters and keeps its existing quote rules. Signed-in checks reopened the exact draft shown in the owner screenshot and verified one fitted dialog at 1440 and 390 px. A completed plan copied the project, source link and acceptance checks to a test clipboard. A funded live revision and coding-agent handoff still need acceptance. |
| Synthetic-data banner | The website demo inserted a full-width notice above the app. It changed the page layout on mobile and desktop. | Remove the banner from the shared app shell. A renderer regression checks its absence and keeps the separate access notice for actual viewer roles. |

Reference screenshots and browser measurements are stored privately in the checkout under `private/ux-review-20261205`. Synthetic captures are labelled in the filenames and screen. The 28-surface baseline above is retained for comparison. Numerical visual changes are limited to the states examined in the subsequent pass.

### Motion timings

| Interaction | Timing | What the motion does |
| --- | --- | --- |
| Evidence popup | 200 ms open · 140 ms close · 175 ms backdrop fade | The image lifts slightly into place while the underlying post stays visible. Outside dismissal releases focus to the initiating control. |
| Save feedback | 185 ms after the save receipt | The checkmark appears once the server confirms the save. While waiting, the button immediately displays **Saving…**. |
| Loading | 180 ms before shimmer · 1.6 seconds per cycle | The matched layout appears immediately. Short waits use a still placeholder. |
| Proposal discussion | 145 ms entry on the outgoing message | A new message settles into place while the current plan remains visible. Confirmed and failed requests retain their explicit state. |

These transitions follow reduced motion. The evidence viewer was also checked at 0 ms with Escape and focus return. The production Save check intercepted the write and verified confirmation after the simulated server reply. The funded AI revision still needs its own timing run.

## Visual score after the targeted passes

The table uses the same five visual columns from the baseline. Each surface and category carries equal weight. The revised ratings reflect inspected desktop and phone examples, including private live captures and local fixtures for controlled states. A 7 means the surface looks coherent at the examined sizes, with a readable hierarchy and clear selection. Scores of 8 require a strong improvement with remaining edge cases. Complete reliability, accessibility, and model quality still use the full audit.

| Surface | Before | Hierarchy | Light | Dark | Desktop | Phone | After | Remaining visual issue |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Home | 5.8 | 7 | 7 | 7 | 7 | 7 | 7.0 | Sparse posts can leave unused space beside or below the media. |
| Posts | 5.2 | 7 | 8 | 8 | 7 | 7 | 7.4 | Long generated titles and missing-thumbnail rows still vary in density. |
| Evidence popup | 3.8 | 8 | 8 | 8 | 7 | 7 | 7.6 | The sample is portrait. Verify very wide images, edge gestures and zoom separately. |
| Save popup | 4.8 | 8 | 7 | 8 | 7 | 7 | 7.4 | Provider-specific authorization and delayed states add copy to the common path. |
| Account menu | 4.0 | 7 | 7 | 7 | 7 | 6 | 6.8 | The full phone workspace switch still needs its own sizing review. |
| Shared posts | 5.2 | 6 | 7 | 7 | 6 | 6 | 6.4 | A real received share and its expired state need side-by-side browser review. |
| Public footer | 3.8 | 7 | 7 | 7 | 7 | 7 | 7.0 | The legal group remains the tallest on narrow phones. |
| In-post proposal | 4.2 | 7 | 7 | 7 | 7 | 6 | 6.8 | The quote, two starters and composer take much of a phone screen. |
| **Targeted visual mean** | **4.60** | **7.13** | **7.25** | **7.38** | **6.88** | **6.63** | **7.05** | Full-coverage 7/10 remains unverified. |

This is an eight-surface score. The full baseline visual mean is 5.19 across 28 surfaces. Detailed team roles, account subpages, public route variants, and real-device interactions require their own before-and-after checks before reporting a revised full-product average.

## December 5 follow-up on Home and Save

These before scores come from the supplied desktop and phone screenshots. After scores come from reviewing the new browser images with saved workspace content, including narrow and short viewports. They use the same five visual categories at equal weight. Latency and gesture pass results are recorded separately from taste.

| Observed surface | Before | Hierarchy | Light | Dark | Desktop | Phone | After | Evidence and remaining issue |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Home post and description | 4.2 | 8 | 7 | 7 | 8 | 7 | 7.4 | One post fills the available viewport. The full description fits or scrolls, with no line clamp. At 320 px a long title can occupy several lines. |
| Insight cards | 4.0 | 7 | 7 | 8 | 7 | 7 | 7.2 | The first saved example showed five cards, an original followed by four insights. A 14 px preview, controls and position mark continuation. A short text-only insight card leaves open space around the claim. |
| Navigation and mobile selection | 4.4 | 7 | 7 | 8 | 8 | 7 | 7.4 | Home→filtered Posts kept the same four desktop button bounds and 20 × 20 px icons. The phone uses a small icon highlight. Narrow labels still limit type sizing. |
| Like and Apply | 4.0 | 8 | 8 | 7 | 7 | 7 | 7.4 | Apply is a filled 44 px control. The local Like test highlighted Apply and opened the same in-post picker. Two unavailable counts no longer occupy space. |
| Save copy and feedback | 2.0 | 8 | 8 | 8 | 7 | 7 | 7.6 | The old copy repeated the field instruction and exposed a fixture name as the action. The verified form has one Save and a Paste control. A permission failure still needs an explanatory message and retry. |
| **Mean for this targeted pass** | **3.72** | **7.60** | **7.40** | **7.60** | **7.40** | **7.00** | **7.40** | Earlier scores remain in the preceding table. |

The private snapshot with live-shaped data showed a single Home card at 1440 × 900, 1024 × 768, 390 × 844 and 320 × 600. Desktop wheel and emulated phone gestures advanced and returned. Horizontal swipes exposed one insight without changing posts. The matched viewport heights were 888, 756, 795 and 551 px. The desktop entering effect is 200 ms. The heart runs for 260 ms, sidebar motion for 200 ms and Save entry for 130 ms. App and device motion preferences suppress these custom transitions.

In the slow-response simulation the Save popup accepted text in 121 ms on desktop and 164 ms on phone while the analysis settings request stayed suspended for 1,500 ms. Failure and retry preserved the typed link. That interaction used the private preview and a controlled response. It measured the opening UI independently of the link-processing time.

## Reader and Library follow-up

The six owner screenshots document the baseline for this pass. They show an Apply hover state that nearly matches its background, a dedicated reader with a separate Back link, a caption that repeats the source, a frame viewer with its own heading, and Posts with both a total and a second activity destination. The source thumbnails and the post description give the strongest orientation. The extra labels and repeated controls make them harder to scan.

| Area | Before | Private preview | What changed in the visual review |
| --- | ---: | ---: | --- |
| Inline Apply and project choice | 5.0 | 7.5 | The filled control remains easy to find, and Like reveals the choices inside the current post. On phone the project list fits beneath the controls with visible scroll room. |
| Posts list | 5.4 | 7.6 | The title and source thumbnails anchor each row. The filter bar keeps its space and the author still reads as a distinct link. |
| Knowledge destination | 4.5 | 7.5 | The active tab opens a topic hierarchy and related insights, with a clear separation between the topic tree and the reading column. |
| Frame viewer | 6.0 | 7.5 | A single close control sits inside the image. Navigation appears only when there are more frames. The close target measures 48 × 48 CSS pixels. |

These are visual review scores for the inspected states at 320, 390 and 1440 CSS pixels in light and dark themes. The four areas average **7.5/10** after this pass. The wider audit includes other journeys and their own baselines.

Apply measured at least **7.26:1** in light mode and **9.18:1** in dark mode across resting, hover, and keyboard focus states. Its target measured at least **85 × 44 CSS pixels** in the sampled viewports. The keyboard Like test opened the inline chooser. The scan exposed mismatches between visible text and accessible names in project tiles, reaction and filter controls. The revised controls use the visible project name, keep the reaction name stable, expose the count as a description, and include the selected filter in the button name. [WCAG contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) · [WCAG label in name](https://www.w3.org/WAI/WCAG22/Understanding/label-in-name.html)

The live engagement read returned values for the posts in the screenshots. The feed's live query allowed three engagement sources, and the app had included older posts already in memory. The feed now asks for the visible post and its immediate neighbors. The full reader shows the same heart and people count using its own source read. The people count represents distinct VibeScroll saves.

The first live pass exposed a second list of the same projects above the open composer. On the full reader the expanded chooser now takes the place of the shortlist. Closing it restores the shortlist and focus. In a separate controlled overflow check, a 108-pixel wheel event moved the insight by 108 pixels and kept the same post active. A wheel event at the edge advanced the feed, and a vertical swipe advanced it at 390 pixels.

The final private preview returned **zero findings across 18 automated scans** of the reader, inline chooser, frame viewer, Posts and Knowledge. Keyboard checks covered the stable Like label and pressed state, the Apply action, and focus returning after closing the chooser or frame. Chrome's accessibility tree exposed the Like count as the button's description. The 720 × 450 CSS-pixel preview at 2× device scale kept Apply visible and had no horizontal overflow. Narrow filters can shorten their visible value at 320 pixels and retain its full accessible name.

The references and resulting captures are stored in the private December 5 review directory with the browser measurements. Keep private workspace media out of shared design artifacts. [Design preferences](DESIGN-TASTE.md) · [Implementation plan](VIBESCROLL-UX-IMPLEMENTATION-PLAN-2026-12-05.md#post-reader-and-library)

The canonical build measured 29–51 ms across desktop and phone in both themes while the same settings request was held. All four signed-in views opened an insight and then opened Posts with the selected category and matching results. Two simulated clipboard URLs each sent one intercepted capture request and showed confirmation. The text-first card was checked with an actual saved text-only X post on desktop and phone. [Production release receipt](../operations/evidence/launch-20261205-ux-notifications-production.json#L73)

