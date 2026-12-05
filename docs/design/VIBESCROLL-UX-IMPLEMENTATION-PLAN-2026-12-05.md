# VibeScroll redesign and production fix plan

**December 5, 2026.** The first production checkpoint is live. Use the table below to review what changes in each area. The [scored audit](VIBESCROLL-UX-AUDIT-2026-12-05.md) contains the baseline, browser observations, and scores from each pass.

## The short version

| Area | What you will see |
| --- | --- |
| **Save** | Open Save with a valid link on your clipboard. When the browser and the current processing route allow it, VibeScroll saves the link and requests analysis. This is on by default. Change it in **Account → Preferences**. |
| **Inbox** | Several routine post updates appear as one summary, such as **4 posts analyzed**. An individual post's status lives in **Save activity**. Desktop receives at most one alert for that batch. |
| **Home and Posts** | Remove the large review button. Home stays a feed of finished posts. Posts keeps its filters and gets loading placeholders that match the actual list at each screen size. |
| **Evidence** | Photos and frames open in a centered popup. The post remains visible behind it. Click or tap outside the image to close it. |
| **Proposals** | Open a plan, chat about it, apply changes, and copy a coding brief directly from the post. |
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
- Move bulk import to Save activity. Put engine and connection preferences under Account. If a link needs a funding confirmation, show the cost and wait for confirmation. If the post was saved but analysis is blocked, show the reason and recovery action in Save activity. Metadata-only links follow their existing rules.

### What we verify

- Test on desktop Chrome and Edge, mobile WebKit, keyboard paste, and the existing share and capture shortcuts. Cover allowed and denied clipboard access, manual paste, unsupported links, multiple links, and the setting in both positions.
- Bind the request to the exact link and selected workspace. Show an existing post on duplicates. Reuse the same request key if the response goes missing, and preserve the input if saving fails. Show the real price ceiling before any required credit confirmation.
- Keep the confirmation animation brief. Use an immediate checkmark in reduced motion. Show a completed analysis state only when the server confirms it.

## 3. Clean up the app and public site

### Home and Posts

- Remove **Review saved posts without analysis** and its blank space. Keep unfinished items in **Save activity**, reachable from Posts.
- Keep Home ready-only with unseen posts first. Sort each group by date added. Keep **Fully analyzed** and **Recently added** as the Posts defaults. Keep the original upload-date filter for posts with a verified date.
- Use the real Posts layout for loading. Reserve the tabs, filters, media, text, and insight count at the sizes they will occupy. Keep current results on screen during refresh. Apply the same rule to the reader, Knowledge, Work, and account pages.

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

- Click a frame to open it in a centered popup with a translucent background. Keep the counter, timestamp, and Close button near the image. Show navigation when there is more than one frame.
- Click or tap outside the image to dismiss it. Zoom, swipe, and frame controls keep it open. Escape closes it and returns focus to the frame you opened. The post stays at the same scroll position.
- Use the native dialog for focus and Escape. The current popup opens in **200 ms**, closes in **140 ms**, and uses a **48%** backdrop. Reduced motion removes the transition. Assess PhotoSwipe if larger images need pinch zoom, swipe, or thumbnail-origin transitions. Yet Another React Lightbox is another option with configurable gestures and preload. [Motion exit animation](https://motion.dev/docs/react-animate-presence) · [PhotoSwipe transitions](https://photoswipe.com/opening-or-closing-transition/) · [React Lightbox options](https://yet-another-react-lightbox.com/documentation) · [Accessible dialog pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/)
- Verify portrait and landscape media, rapid open and close, image failure, keyboard controls, pointer dismissal, and access to the exact saved evidence version. Keep optional viewer code out of the initial page load. [Saved animation reference](https://scroll.companynerve.com/app/nn7d15ckc9p6xsx0z7sd09w7298fey3s/posts/px767qpf9qhcw6pg21qjm5tsch8k5z4v)

## 5. Build and discuss a proposal inside the post

### What you do

1. **Click Apply or Plan.** The relevant insight and project appear beside the post. If you have one connected project, it is preselected and changeable. Each project keeps its own draft.
2. **Start from what you have.** An existing draft opens immediately. You can write it yourself, type a direction in Chat, or choose **Draft from this insight**. When AI use requires confirmation, the cost appears beside the action in the same panel.
3. **Refine the plan.** Say what should change. The assistant shows the affected sections and you can **Apply changes**, edit manually, or keep discussing. Your accepted draft stays visible during generation. Version history lets you compare and undo.
4. **Copy the coding brief.** The brief includes the goal, source evidence, project, base revision when available, scope, assumptions, steps, and acceptance tests. Work remains the place to find proposal history. Publishing an issue or running code uses its own explicit approval.

**Desktop** keeps the post readable beside Plan and Chat. **Phone** expands the same controls below the relevant insight with enough room for the keyboard and a sticky composer. Closing the panel preserves the draft and the post's position.

### Chat and model

- Start with **assistant-ui** on VibeScroll's existing discussion backend. Style the thread and composer with Carbon in both themes. Use Motion for discrete transitions and keep scrolling stable during a reply. Compare AI Elements if the thread and input fit better. [assistant-ui external store](https://www.assistant-ui.com/docs/runtimes/custom/external-store) · [assistant-ui license and hosting options](https://www.assistant-ui.com/pricing) · [AI Elements](https://ui.shadcn.com/docs/ai-elements)
- Start with the existing **GLM-5.3 Flash** route. The checked-in quote limits one operation to **3 VibeScroll credits** and **USD 0.02 in provider cost**. The app shows the current quote and actual settlement. Send the relevant evidence and project context, keep revisions short, and generate the full brief when requested. [Current proposal tariff](../../packages/contracts/proposal-loop.ts#L17)
- Compare Muse Ember on a fixed set of proposal cases if it can match or improve accuracy, latency, and cost. Treat contributor data terms as a separate user decision, especially for private repository context. [Muse Ember](https://vercel.com/ai-gateway/models/meta/muse-ember) · [Meta pricing and Contributor terms](https://dev.meta.ai/docs/pricing-rate-limits)

### What we verify

- Use the same composer from Home, Posts, and the full post. Test reopening, manual edits, revision conflicts between devices, failed replies, and unknown outcomes. A retry preserves the exact draft version and operation key.
- Review sample plans for vague requests, conflicting evidence, stale repository state, a narrow scope change, and ideas with no fit. Measure useful response time, settled cost, and whether a coding agent could act on the brief. Use fixtures to review permission and funding failures.

## 6. Make the sharing destinations clear

- **Personal** gets **Catalog** for browseable analyses when you have access. **Teams** get **Shared with this workspace** for posts sent via a workspace grant. Show who shared an item and when it expires where relevant.
- Keep existing links useful. Give real empty lists, missing access, expired grants, and temporary failures different messages. Verify that private results stay in their authorized workspace.
- Audit catalog storage, retention, and available capacity before deciding whether to retry earlier publication failures. [Audit finding on Shared posts](VIBESCROLL-UX-AUDIT-2026-12-05.md#reproduced-defects-and-observed-behavior)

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
