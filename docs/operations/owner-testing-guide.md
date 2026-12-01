# Your VibeScroller guide

Historical owner test record, checked October 3, 2026. Use the [current state](CURRENT-STATE.md#start-here) and [link-first Save decision](../adr/249-link-first-save-dialog.md) for today's app.

Use [VibeScroller](https://scroll.companynerve.com/app) on your phone or laptop. The supported browser workflow and live Managed Payments are enabled. Reload an old tab to load the current interface. No additional login or MFA setup is pending.

## Start with a saved video

1. Sign in with your existing Google account. You should reach your default workspace directly. Account lets you switch workspaces.
2. Open **Library**, then **Add source**. Paste a permitted public video URL, or choose **Instagram export or link import** and select your ZIP, `saved_posts.json` or Saved HTML file. JSON is preferred. Review the links and content permission before **Import reviewed links**. The archive stays on the selecting device; messages and contacts are not uploaded.
3. Choose automatic analysis and its displayed funding limit. **Cloud processing · app credits** works without a laptop. For your existing personal connection, choose **My ChatGPT plan · paired laptop** and keep the paired computer and runner awake. A saved preference does not authorize switching funding. Imported sources update in the background as each stage finishes.
4. Open a source row to read its summary and all **Main points**. Expand **Full summary and analysis notes**, transcript or evidence when useful. Evidence opens inside the app with Close, Escape and previous/next controls. The original thumbnail opens the original social post.
5. Filter **All posts**, **Analyzed**, **Not analyzed** or **Processing**, then choose a broad **Collection** or specific **Topic**. Sort by **Added to app**, **Saved on platform** or **Post published**, or use search. Missing original publication dates remain unavailable rather than guessed. Inside a source, Categories lets you edit names; manual choices survive reprocessing. Shared category suggestions contain no source content and require operator review.
6. Connect the [VibeScroller GitHub App](https://github.com/apps/vibescroller/installations/new). GitHub offers **All repositories** or **Only select repositories**. Link your account to the workspace, select a project and confirm its profile. Review repository matching and a useful plan. Whole-post points are selected by default; **Advanced** can exclude points. An honest no-fit result needs no coding task.
7. Review the plan, exact repository/base commit, executor, funding route and quoted maximum before approving coding. Save a new plan version after edits. Then review checks and the resulting patch before separately approving its draft PR. **Runs & PRs** links to the actual GitHub PR and tracks merge or closure. V1 does not merge automatically.

Bookmark a source's private Library address to return to its insights after reload. The address still requires workspace access; deletion or lost access prevents reopening it.

## Use your ChatGPT plan

Your existing personal consent and automatic audio/visual analysis passed. The verified account catalogue offers GPT-5.6 Sol with medium reasoning through this route; GPT-6.1 Sol is not currently advertised there. Local Whisper transcribes English audio, and your plan reasons over text and sampled images. Isolated preparation separately reserves the displayed app compute credits. No transcript is needed from you.

See [personal runner setup](personal-analysis-runner.md), [local ChatGPT setup](chatgpt-local.md) and [the video guide](../PERSONAL-VIDEO-GUIDE.md) if the paired computer is offline. General hosted commercial ChatGPT-plan access remains disabled pending the official provider prerequisite. Cloud processing uses the configured managed models and app credits, not your ChatGPT allowance. It never silently replaces your personal route. Optional Windows local coding remains disabled after its isolation failure; use the verified Vercel cloud executor for coding.

## If a link cannot be processed

Private, deleted, platform-blocked or unsupported posts can fail retrieval even if you can watch them in your own Instagram session. VibeScroller has no live Instagram Saved synchronization and does not request session cookies. Your supplied August ZIP imported all four distinct saved links in production without retaining the ZIP; that does not prove every linked video is publicly retrievable.

Ordinary Save now takes a supported link. Check the post for the observed failure and available recovery. The [link-only decision](../adr/244-link-only-posts-and-creator-intake.md) covers the retired upload path and retained results.

## Billing and account controls

Open **Billing** from your workspace or Account to choose Starter or Pro and a renewal interval. Read and accept the displayed terms before **Continue to checkout**. Stripe Managed Payments confirms the currency, total and applicable tax in supported markets. After a paid subscription is reconciled, Billing provides the customer portal, cancellation, top-ups, plan changes and refund review. A redirect alone never grants allowance.

Sandbox lifecycle tests passed. The actual live Starter weekly form reached EUR 5.99 Checkout and was expired unpaid, as requested. No real purchase or refund was tested. The direct billing route is separately gated.

Account and Privacy provide profile/workspace export, deletion, cookies and notification preferences. **Export workspace content** includes retained sources/insights, plans, repository profiles and coding/PR history; it excludes credentials, private storage URLs and deleted sources. It is a paginated export, not an atomic database snapshot. Losing owner access interrupts it. Private evidence is stored under the documented retention policy; deleting a source fences delayed results and queues its objects for removal.

## What remains limited

Sampled frames can miss short scenes and automatic transcripts can contain errors. Forty owned synthetic clips and one licensed human excerpt completed analysis and matching, but the numerical human quality benchmark remains incomplete. Your five real-post reviews and original 23 qualitative approvals are recorded; no repeat review is needed for those.

The EUR 10 Google inference pilot ceiling and service budgets remain unchanged. Exhaustion pauses work; do not repeatedly retry or silently change funding. Physical Android testing is deferred to V1.1. Wider repository coverage, provider-invoice reconciliation and complete disaster cutover remain validation work. Gemini and Telegram are deferred.

For a failure, record the page, time, device, action and visible error, including whether the source was saved. Keep passwords, tokens and full archives out of GitHub issues. See [the release record](paid-release-2026-10-03.md) for exact evidence and limits, [implementation status](../implementation-status.md) for tests, and [deployment instructions](vibescroller-deployment.md) for operation. Current policies have owner approval; no independent legal review is claimed.
