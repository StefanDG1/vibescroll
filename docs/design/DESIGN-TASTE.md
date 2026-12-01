# VibeScroll design preferences

These entries describe choices the owner made. Keep task-specific feedback scoped to the screen or component where it was given. When the reason is unknown, record the choice and leave the reason open.

| Scope             | Confirmed preference                                                                                                                                                    | Source                                                                                    |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| App Home          | Browse with a content-first feed. Keep the desktop brand icon. Use a vertical desktop insight list and one continuous reading flow on phones.                           | [November 16 review](APP-UI-REVIEW-2026-11-16.md)                                         |
| Saved-post reader | Build on Home's post and insight presentation. Use larger, more useful media and tighter grouping on compact posts. Make creator attribution actionable.                | November 26 owner UI audit request                                                        |
| Knowledge         | Make the tree or folders the point of the tab. Bring the hierarchy up, give desktop branches a more vertical composition and share recognizable insight rows with Home. | November 26 owner UI audit request                                                        |
| Proposal from a post | Keep a project section below the insights and put a quick Apply control beside the post counts. A compact popup is an option if it makes the flow easier. Tighten the saved draft's spacing. | [December 1 feedback and prototype](../adr/253-quick-apply-and-proposal-popup.md) |
| Save              | Keep the ordinary link entry compact. The optional title and extra processing controls were removed from the routine flow.                                              | [November 26 Save decision](../adr/249-link-first-save-dialog.md)                         |

## Carbon direction

On December 1 the owner selected the existing VibeScroll UI kit in Carbon after the working component comparison and named Linear as a visual reference. The owner wants color where it serves a purpose. Apply that direction across the planned web upgrade, with the signed-in app and website sharing the same design language. Record final token values, type and spacing decisions against the actual screens. The owner did not identify a viewport or a reason for preferring Carbon. [Design decision](../adr/251-carbon-ui-direction.md) · [Upgrade plan](CARBON-UPGRADE-PLAN.md)

## Open visual decisions

Use Carbon as the direction when comparing accent prominence, visual density and final type scales. Record a selected direction with the date, exact preview and viewport, what to keep or discard, the owner's reason if given, and where the choice applies. A marketing display preference applies to app body type only when the owner extends it.

Extract a durable rule when an explicit preference applies to repeated decisions. A one-screen correction can stay in its own review. Leave inferred reasons and unselected options in that review. When a later decision supersedes an entry, link the earlier choice from the new one and keep it out of the active preferences.
