# Save confirmation, creator names and Home refresh

December 6, 2026. Posts now styles creator profile links and author search buttons alike. Save shows a 44 px check inside a 76 px green badge. The badge settles as the check draws and a small burst fades. The Open post button is available throughout. The receipt still reports the actual analysis outcome. [Design decision](../../adr/255-home-post-cards-and-instant-save.md#december-6-save-confirmation-and-creator-names)

A downward touch that begins on the first Home post reveals the refresh indicator. Releasing after the threshold makes one fresh first-page request. The current feed stays in view during the request and a failed request offers a retry. Later posts retain native scrolling, even when the gesture reaches the first post. Nested panels with room to scroll and horizontal gestures keep their normal behavior. [Design decision](../../adr/255-home-post-cards-and-instant-save.md#december-6-refresh-at-the-top-of-home)

## Production

Vercel built `21cc7e1fc63486c4768cce4e776fdec4e8f2d3b2` on fixed Basic in 40.674 seconds as `dpl_BfZ6Q8hJjcHLenp8kUSfXpcw1nur`. The protected build confirmed the same SHA, the phone Home carousel, the compiled Save and refresh motion, native Save closure and desktop Posts. At 08:48 Paris time the canonical website returned the same SHA, and the production target and domain alias matched the staged deployment. Automatic domain assignment remained enabled. The publication changed the website only. [Exact CI](https://github.com/StefanDG1/vibescroll/actions/runs/47623816049) · [Canonical health](https://scroll.companynerve.com/api/health)

Chrome’s native pull gesture reloads the document. Home contains its scrolling within the feed. Its first-post gesture requests the new feed page in place so the app controls freshness, failure recovery and preservation of later-post scrolling. [Chrome’s scroll behavior](https://developer.chrome.com/blog/overscroll-behavior/)

Signed-in production confirmed one real first-page refresh on release and ordinary scrolling with no refresh on a later post. Short pulls, canceled gestures and sideways swipes sent no refresh request. Signed-in Posts rendered both creator controls with identical styles in each theme. The Save confirmation used simulated responses at 390 and 1440 px, including both reduced-motion paths. The read-only audit also repeated all four filters, row opening, preview alignment, the text-only link, advanced evidence, the Like control and count, default proposal sections, Knowledge and the Work project-picker link.

## Browser and implementation checks

The local snapshot exercised the actual components at 390 and 1440 px. Creator links and search buttons had equal color, weight, font size and at least 24 px of height. The Save confirmation used a simulated capture response. The check, badge and burst played once under normal motion, and the OS setting and app preference each produced the static check. The Open post button was enabled in every case.

Chrome touch input tested short pulls, cancellation, horizontal swipes, movement on a later post, a long inner scroll area, release at the first-post threshold, and placement of a new ready post. With a simulated temporary error, the current card stayed in place and the keyboard retry succeeded. Reduced motion stopped the refresh spinner. The feed refresh used the existing paginated read, and the tests made no model requests.

The first hosted CI run caught six Home tests whose synthetic viewport had no event listener methods. The listener guard now matches the existing wheel handler. The focused Home and Save suites passed after the guard. The complete Linux check covers build, lint, types, unit and integration checks and the dependency audit. [Final CI](https://github.com/StefanDG1/vibescroll/actions/runs/47623816049)

## Thread recheck

| Request | Verified behavior |
| --- | --- |
| Home and full post | Both share the media-first carousel with an insight per later card. Text-only posts use readable text and clickable destination cards, and images fit without cropping. The full view has no Back control. Source evidence, transcript and maintenance are in Advanced settings. The frame viewer has one close control inside the image. [Reader and settings acceptance](launch-20261205-shared-post-reader-production.json) · [Advanced settings inventory](../../adr/258-shared-home-post-reader.md#advanced-settings-audit) |
| Reactions and Apply | Eligible retained posts expose Like and the number of people who requested the post in VibeScroll. Like brings Apply into view and plays the heart animation. Dark-mode Apply hover measured 9.99:1 and frame close hover 9.97:1 at both view widths in the local recheck. [Reader and settings acceptance](launch-20261205-shared-post-reader-production.json) |
| Proposals and project recommendations | Existing proposals and recommendations appear inline before Apply. Project matching uses the current analysis. Choosing a project opens the discussion, which offers Implement proposal when a draft is ready. The tracked handoff previews the GitHub issue, then opens Codex with the copied prompt. The earlier workflow verification simulated provider writes. [Handoff decision](../../adr/259-visible-post-proposals-and-coding-handoff.md) |
| Posts, Knowledge and Work | The four Posts filters kept results in place. Preview slots held their width with missing media, list rows open the post, and creator names remain separate actions. Knowledge has its own topic view. Posts and Work share tabs, and Add project uses the GitHub repository picker. [Posts and Work evidence](https://github.com/StefanDG1/vibescroll/blob/1ba92ca/docs/operations/evidence/launch-20261205-post-proposals-navigation-and-work-production.md) |
| Save and navigation | The Save form opens before settings are ready and offers export import. The phone dock uses icon-only controls with accessible names and animated tap and hold. Save matches the desktop plus. System Back releases the Save overlay and Library keeps the same book strokes across states. [Mobile navigation and Save evidence](https://github.com/StefanDG1/vibescroll/blob/1ba92ca/docs/operations/evidence/launch-20261205-post-proposals-navigation-and-work-production.md#mobile-save-and-icon-hold) |

## Billing and usage observations

The December 6 Vercel preflight showed USD 3.34 in billed team usage through December 5 at 08:00 UTC. Settlement for this release build is pending in that observation. The December 5 Convex investigation at 22:28 Paris time measured about 0.040 GB per hour, about 17 times the earlier baseline. The dated Catalog capacity review attributes part of the observed I/O to live preparation, recommendation and post detail reads. The exact allocation and billing settlement remain open. [Convex usage investigation](../convex-usage.md)
