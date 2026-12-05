# VibeScroll redesign and production fix plan

**December 5, 2026.** The first production checkpoint is live. Use the table below to review what changes in each area. The [scored audit](VIBESCROLL-UX-AUDIT-2026-12-05.md) contains the baseline, browser observations, and scores from each pass.

## The short version

| Area | What you will see |
| --- | --- |
| **Save** | Open Save with a valid link on your clipboard. When the browser and the current processing route allow it, VibeScroll saves the link and requests analysis. This is on by default. Change it in **Account → Preferences**. |
| **Inbox** | Several routine post updates appear as one summary, such as **4 posts analyzed**. An individual post's status lives in **Save activity**. Desktop receives at most one alert for that batch. |
| **Home and Posts** | Home advances one finished post at a time. Swipe across the post media to read individual insights. Follow a category into Posts and use date added or original upload date. Loading follows the final layout. |
| **Evidence** | Photos and frames open over the post. Close sits inside the image at the top right. |
| **Proposals** | Like opens Apply in the post. Review the description, ask for changes, and continue toward GitHub with one primary action. |
| **Account, sharing, and the website** | A cleaner workspace menu, clearer Personal and Team sharing destinations, readable interaction states, a compact footer with one theme control, and demo screens without the synthetic-data banner. |

**Release order.** Stop the replay first. Ship Save, shared colors and spacing, and the Posts loading layout. Refine the evidence and proposal interactions in small passes. Use the same visual rubric before and after each pass and target a **7/10 average for visual quality**.

## 1. Stop the notification flood

### What you see

- **Save activity** holds progress and results for each individual post. One routine save or completion stays there.
- When several distinct posts finish analysis close together, **Inbox** shows one summary per batch. Open it to see the related items in Save activity. A post that needs your intervention can appear separately with a clear next action.
- When desktop notifications are allowed, they show one summary for the batch. Returning to the app, refreshing it, or opening another tab quietly restores your existing Inbox.

### What we verify

- Reproduce the observed 30-alert case with desktop delivery suppressed. After the fix, the same history produces **zero** alerts.
- Create a burst across two tabs. Verify one Inbox summary and at most one desktop alert. Repeated progress for the same post counts once. Test a new device, expired browser state, permission changes, and workspace switching.
- Keep group membership and read state scoped to your account and workspace. Keep delivery preferences on the relevant device. Keep the existing native events that start analysis working.

## 2. Make Save a one-step action

### The usual flow

1. **Open Save.** If the browser allows clipboard access and it contains one supported link, VibeScroll checks the link and attempts to save it immediately with the current workspace and authorized processing route.
2. **See the response.** Save reacts immediately. **Saving** appears while the request runs. Once the server confirms the save, the button changes into a check and shows the actual outcome, such as **Saved · Analysis queued**. You can open the saved post from there.
3. **Find the result.** Save activity shows progress and recovery. The post appears on Home when analysis is complete.

### The controls

- The panel has one main **Save** button and a clipboard icon inside the link field. It keeps normal keyboard paste and mobile long-press paste. If the browser blocks clipboard access or the clipboard lacks one supported link, the input stays usable for manual entry. The clipboard icon provides a deliberate paste gesture where browsers require one. [Clipboard access and browser permissions](https://developer.mozilla.org/en-US/docs/Web/API/Clipboard_API)
- In **Account → Preferences**, **Save clipboard links automatically** starts on. Turn it off to fill the field for review and submit with **Save**. Both settings request analysis for supported media. Browser clipboard permission still applies.
- Keep a small **Import from an export** link in Save that opens the existing file import. Put engine and connection preferences under Account. If a link needs a funding confirmation, show the cost and wait for confirmation. If the post was saved but analysis is blocked, show the reason and recovery action in Save activity. Metadata-only links follow their existing rules.

### What we verify

- Test on desktop Chrome and Edge, mobile WebKit, keyboard paste, and the existing share and capture shortcuts. Cover allowed and denied clipboard access, manual paste, unsupported links, multiple links, and the setting in both positions.
- Bind the request to the exact link and selected workspace. Show an existing post on duplicates. Reuse the same request key if the response goes missing, and preserve the input if saving fails. Show the real price ceiling before any required credit confirmation.
- Keep the confirmation animation brief. Use an immediate checkmark in reduced motion. Show a completed analysis state only when the server confirms it.

## 3. Clean up the app and public site

### Home and Posts

- Remove **Review saved posts without analysis** and its blank space. Keep unfinished items in **Save activity**, reachable from Posts.
- Keep Home ready-only with unseen posts first. Sort each group by date added. Keep **Fully analyzed** and **Recently added** as the Posts defaults. Keep the original upload-date filter for posts with a verified date.
- Use the real Posts layout for loading. Reserve the tabs, filters, preview slot, text, and insight count at their final sizes. Fit full images into the same slot used by the text-only tile. Keep current results on screen during refresh. Apply the same rule to the reader, Knowledge, Work, and account pages.

### Colors, selection, and shadows

- Fix shared hover and open states so text stays readable in light and dark. Give selected items a check or indicator. Give keyboard focus a distinct ring.
- Use a light shadow for menus, a clearer one for dialogs, and a visible edge in dark mode. Keep ordinary cards quiet.
- The desktop rail appears on desktop. The bottom navigation appears on phones. Resizing keeps one active dialog or composer. Drafts, keyboard focus, and the reader's place survive resizing. Clipboard, scroll behavior, and delivery stay device-specific.

### Account and website footer

- Put the avatar and name together in the desktop account menu. Put the active workspace on its own line. Make switching workspace easy to find and give sign-out its own space. The phone Account page follows the same order.
- Shorten the gap before the public footer. Use tighter link groups and one **System / Light / Dark** control with a visible selection. Keep the legal links and **Cookie preferences** easy to reach at 320 px.

### What we verify

- Normal text reaches at least **4.5:1** contrast in rendered interactive states. Check large text and meaningful controls against their applicable **3:1** thresholds. Test pointer, keyboard, touch, and forced colors. [WCAG contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)
- Compare slow loading to loaded screens at 320 px, 390 px, the tablet breakpoint, 1440 px, and wide desktop. Target a synthetic full navigation layout-shift score of **0.10 or less**. Check filters, long names, line wrapping, zoom, safe areas, and reduced motion.
- Check every remaining signed-in and public template. This includes Knowledge, Work, Inbox, Usage, billing review, settings, connections, import, Discover, creators, public posts, collections, Pricing, Example, onboarding, Help, and legal pages. Use realistic data and controlled empty, slow, and failed states. Reuse the audit rubric for before and after scores.

## 4. Open evidence without leaving the post

The full reader uses the Home post card. Advanced settings holds raw evidence, analysis history, library controls, and recovery. Project matches for the current analysis appear on the post. [Shared reader decision and settings audit](../adr/258-shared-home-post-reader.md)

- Click a frame to open it against a translucent background. Put Close inside the upper-right corner of the image. Keep timestamps in Source evidence and show navigation in the viewer only when there is more than one frame.
- Click or tap outside the image to dismiss it. Zoom, swipe, and frame controls keep it open. Escape closes it and returns focus to the frame you opened. The post stays at the same scroll position.
- Use the native dialog for focus and Escape. The current popup opens in **200 ms**, closes in **140 ms**, and uses a **48%** backdrop. Reduced motion removes the transition. Assess PhotoSwipe if larger images need pinch zoom, swipe, or thumbnail-origin transitions. Yet Another React Lightbox is another option with configurable gestures and preload. [Motion exit animation](https://motion.dev/docs/react-animate-presence) · [PhotoSwipe transitions](https://photoswipe.com/opening-or-closing-transition/) · [React Lightbox options](https://yet-another-react-lightbox.com/documentation) · [Accessible dialog pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/)
- Verify portrait and landscape media, rapid open and close, image failure, keyboard controls, pointer dismissal, and access to the exact saved evidence version. Keep optional viewer code out of the initial page load. [Saved animation reference](https://scroll.companynerve.com/app/nn7d15ckc9p6xsx0z7sd09w7298fey3s/posts/px767qpf9qhcw6pg21qjm5tsch8k5z4v)

## 5. Build and discuss a proposal inside the post

### What you do

1. **Like the post, click Apply, or open an existing proposal.** A new Like immediately opens the same project chooser as Apply. Selecting a project prepares a free draft with the relevant insight. The inline proposal shows a description under the title and keeps the source in the post.
2. **Generate proposal.** The main button sits in the chat composer. The app reads the current credit limit for the action. Starting generation requires pressing that button.
3. **Update proposal.** Typing changes the same button to **Update proposal**. Submitting uses the current credit limit and adds your message to the thread. The existing proposal stays readable while a revision runs.
4. **Continue to GitHub.** When the plan is ready, the same button offers **Prepare GitHub issue**, then **Create GitHub issue** beside the repository and visibility. After publication it offers the coding brief and the issue link. An observed pull request gets **Open pull request**. A separate coding agent can use the brief to implement the change.

**Desktop** keeps the post readable beside Plan and Chat. **Phone** expands the same controls below the relevant insight with room for the keyboard. In the full reader, the chooser takes the place of the suggested projects while open. Closing the panel restores those projects and returns focus to the initiating control.

### Chat and model

- Use the **Assistant UI Composer input** with the Carbon theme. Reuse the current discussion transport, draft recovery, and quote checks. Keep the amount off the default composer and make it available on the paid action. The outgoing message transition respects reduced motion. [Assistant UI Composer](https://www.assistant-ui.com/elements/composer)
- Start with the existing **GLM-5.3 Flash** route. The checked-in quote limits one operation to **3 VibeScroll credits** and **USD 0.02 in provider cost**. The app shows the current quote and actual settlement. Send the relevant evidence and project context, keep revisions short, and generate the full brief when requested. [Current proposal tariff](../../packages/contracts/proposal-loop.ts#L17)
- Compare Muse Ember on a fixed set of proposal cases if it can match or improve accuracy, latency, and cost. Treat contributor data terms as a separate user decision, especially for private repository context. [Muse Ember](https://vercel.com/ai-gateway/models/meta/muse-ember) · [Meta pricing and Contributor terms](https://dev.meta.ai/docs/pricing-rate-limits)

### What we verify

- Use the same composer from Home, Posts, and the full post. Test reopening, manual edits, revision conflicts between devices, failed replies, and unknown outcomes. A retry preserves the exact draft version and operation key.
- Review sample plans for vague requests, conflicting evidence, stale repository state, a narrow scope change, and ideas with no fit. Measure useful response time, settled cost, and whether a coding agent could act on the brief. Use fixtures to review permission and funding failures.

## 6. Make the sharing destinations clear

- **Personal** gets **Catalog** for browseable analyses when you have access. **Teams** get **Shared with this workspace** for posts sent via a workspace grant. Show who shared an item and when it expires where relevant.
- Keep existing links useful. Give real empty lists, missing access, expired grants, and temporary failures different messages. Verify that private results stay in their authorized workspace.
- Audit catalog storage, retention, and available capacity before deciding whether to retry earlier publication failures. [Audit finding on Shared posts](VIBESCROLL-UX-AUDIT-2026-12-05.md#reproduced-defects-and-observed-behavior)

## 7. Fit one post to the screen and open Save immediately

### Home, Posts, and navigation

- Start every finished post on its source. Use retained media when available. Use a readable source excerpt when no image is available or its request fails. Show the complete description with contained scrolling when the screen needs it.
- Put one insight on each card following the original. Use a visible edge of the next card, previous and next buttons, position dots and the current position. Keep a cited frame or transcript attached to its own insight. Clicking a frame opens the evidence popup.
- Scroll the deepest vertical panel under the pointer first while it has room in that direction. At its edge, hand off to the next scrollable ancestor and then to the feed. A wheel or a vertical swipe over the post surface changes the whole post. A horizontal gesture changes the insight.
- Use the same engagement row and filled Apply control on Home and the full reader. A Like animates the heart and opens the project chooser immediately. Use the live reaction service for the current post and its immediate neighbors. Show existing engagement counts when known and keep the meaning of the people count tied to VibeScroll saves.
- Category links open filtered Posts with **Fully analyzed** and **Recently added** as defaults. Preserve explicit filters even when there are zero matches or the facet count arrives later. Use the matched skeleton while the first result is unknown.
- Use one icon family and one rail size on desktop. Use an icon tint and a small highlight on phone. Motion runs once on interaction and follows reduced-motion and app preferences. [Lucide Animated](https://lucide-animated.com/)

### Post reader and Library

- Keep the title, summary and category links in the reader, and leave leaving the page to the navigation shell. Put caption citations in Source evidence for readers who open them.
- List individual saved posts under Posts. Open the topic tree in Knowledge, even after viewing filtered Posts. Keep intentional filters in Posts URLs and restore the context with browser history.
- Give each row one post link that covers the media, title, summary and remaining row area. Give the author an independent link. Use row hover and keyboard focus to communicate interactivity. Keep save status available from Work and leave the Posts toolbar for filters.
- Measure Apply and overlay contrast in their interaction states. Check keyboard focus, touch size, reduced motion, narrow reflow and nested scrolling. Scan the reader, chooser, frame viewer, Posts and Knowledge against WCAG 2.2 AA and record the manual coverage separately. [WCAG 2.2](https://www.w3.org/TR/WCAG22/)
- Give text-first posts the same card on the first Home slide and the full reader. Link valid HTTP and HTTPS destinations in the render. Use one compact preview for a standalone source link. Compare the scrollbar and the exact coordinates of the Posts toolbar and first row before, during and after opening each filter.

### Save

- Open and focus the link immediately. Resolve the current route and permission in the open form. The input and Paste control work during that check. Draft edits take precedence over a delayed clipboard read.
- Keep one Save action. Once the authorized route is ready, an eligible clipboard link can submit automatically under the account preference. A denied, failed, or stale response preserves the link and offers action where needed.
- Show confirmation when the save receipt arrives. Refresh the workspace in the background. Use the compact form during public demos too. Remove duplicate link instructions and internal fixture language from the common flow. [Copy review rule](DESIGN-WORKFLOW.md#check-every-visible-label)
- Put **Import from an export** below Save as a small text action. Open the existing file picker and preview in the same dialog. Return to the single-link field with its draft intact.

### Acceptance

- Compare real posts with media, unavailable media, long descriptions and a single insight at 320, 390, 1024 and 1440 px. Take screenshots after animations have settled in both themes. Verify two-direction wheel and touch gestures, accessible slide controls, filter results, exact sidebar geometry, and reduced motion.
- Delay the Save options response by 1.5 seconds, verify the form opens and accepts text independently, and simulate error, retry, clipboard denial and interrupted capture. Verify one confirmed write per accepted link with the production-equivalent route. Keep the saved link separate from the result of its analysis.

## What counts as live and verified

| Release | Proof required before calling it done |
| --- | --- |
| **Notifications and Inbox** | The 30 historical entries produce zero desktop alerts. New routine bursts produce one summary in Inbox and at most one desktop alert across tabs. |
| **Save and shared appearance** | Clipboard and manual capture work in both settings. One real save reaches its honest processing state under existing authorization. Light and dark controls, Account, Home, and the public footer pass the interaction checks. |
| **Loading and evidence** | Compare paired loading and ready screenshots across sizes. Open and dismiss evidence with mouse, touch, and keyboard. Verify focus, scrolling, and reduced motion. |
| **Proposals and sharing** | Review the in-post preview and a complete coding brief. Confirm proposal versions, quotes, and credit settlement. Test Personal Catalog and Team grants with independent access cases. |

Each checkpoint runs exact CI and dependency checks, uses the protected fixed Basic build for verification, and promotes that same build. Confirm the canonical version after promotion. Record which checks used a live account, a fixture, or a real device. Rescore hierarchy, light mode, dark mode, desktop and phone against the baseline. Use the broader audit to track reliability, motion, recovery and unfinished journeys alongside the **7/10** visual target.

## Engineering notes

- **Inbox and desktop delivery.** Use a durable event ID and a per-account, per-workspace marker for the last known event. Establish that marker quietly on the first authorized read. Batch eligible new events over a short window by distinct post. Use one stable summary ID and coordinate a single desktop delivery across tabs. Use the same ID as the browser notification tag. If browser storage is unavailable or delivery is uncertain, fall back to the Inbox summary.
- **Clipboard and save.** Read the clipboard during an explicit capture action. Validate one supported link before sending it. Normalize it and strip tracking when safe. Keep optimistic rows in Save activity and reconcile them with the server receipt. The Home feed uses the confirmed analysis state.
- **Proposal changes.** Bind the quoted cost to the selected project, evidence and exact proposal version. Preserve manual drafts on a failed or changed quote, and show observed progress during AI requests. Approval to run code remains tied to the exact version, repository, executor, and maximum spend. Keep a fixed evaluation set so changes in quality, latency, and cost are comparable.
