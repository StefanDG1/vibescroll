# VibeScroll design preferences

These entries describe choices the owner made. Keep task-specific feedback scoped to the screen or component where it was given. When the reason is unknown, record the choice and leave the reason open.

| Scope             | Confirmed preference                                                                                                                                                    | Source                                                                                    |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| App Home          | Give each post one viewport. Open with the media or a source excerpt and show one insight per horizontal card. Scroll the nearest panel with room to move before changing posts. Give Apply a filled button. When the user likes the post, bring the inline projects into view. | [Visible proposals and coding handoff](../adr/259-visible-post-proposals-and-coding-handoff.md) |
| App navigation | Use slightly larger icons without visible labels in the mobile bar. Retain accessible names and use a soft highlight behind the icon. Fill selected destination icons on mobile and desktop. Animate selection and supported hover briefly, with an immediate state change when motion is reduced. | December 5 owner navigation feedback |
| Section navigation | Use the Posts tab treatment on Work as well. Keep the desktop rail selection free of side stripes and give the Posts filters a small gap before results. | December 5 owner Posts and Work feedback |
| Saved-post reader | Reuse the current Home post card. Put source evidence and maintenance behind Advanced settings. Keep the author link and use the app navigation for leaving the reader. | [Shared post reader decision](../adr/258-shared-home-post-reader.md) |
| Evidence image | Put a high-contrast close control inside the image at the top right. Show arrows when there are multiple frames. Leave timestamps and position counters off the viewer. | [December 5 post decision](../adr/256-quiet-post-reader-and-library.md) |
| Knowledge         | Make the tree or folders the point of the tab. Bring the hierarchy up, give desktop branches a more vertical composition and share recognizable insight rows with Home. | November 26 owner UI audit request                                                        |
| Posts | Open a post from anywhere on its row. Give the author a separate link. Use a quiet row highlight and a visible keyboard focus ring. Fit the whole image inside a fixed preview slot and reserve that slot with a quiet tile when media is missing. Keep titles free of hover underlines, static result counts, and Save activity. | [December 5 post decision](../adr/256-quiet-post-reader-and-library.md) |
| Proposal from a post | Show existing proposals and recommended projects before Apply. Keep the lists visible while a conversation is open. Use one stable primary action, quiet pointer states, a distinct keyboard focus ring, and short progress feedback. | [December 5 post decision](../adr/256-quiet-post-reader-and-library.md) |
| Save              | Open the form immediately. Use an inline Paste control and one Save action. Show helper text when it clarifies a constraint or tells the person how to recover. | [December 5 Save decision](../adr/255-home-post-cards-and-instant-save.md) |

## Carbon direction

Keep text-only posts in the same place as media. Use the original text as the focal point, without a document icon. Give a standalone URL a small destination card and preserve ordinary links within a sentence. Make Apply hover change the button fill while keeping its label readable. Keep small secondary actions, such as export import, visibly quieter than their primary action. Opening an ordinary filter should leave the page in place. [December 5 controls and text-post decision](../adr/257-text-posts-and-quiet-proposal-controls.md)

Give visible copy a job. Keep labels and controls that help the person orient, act, or recover. Remove duplicate captions, decorative counts, and navigation already served by the shell. Check text contrast and clear focus in default, hover, pressed, and keyboard states in both themes. Make overflow discoverable and leave room for the original content.

On December 1 the owner selected the existing VibeScroll UI kit in Carbon after the working component comparison and named Linear as a visual reference. The owner wants color where it serves a purpose. Apply that direction across the planned web upgrade, with the signed-in app and website sharing the same design language. Record final token values, type and spacing decisions against the actual screens. The owner did not identify a viewport or a reason for preferring Carbon. [Design decision](../adr/251-carbon-ui-direction.md) · [Upgrade plan](CARBON-UPGRADE-PLAN.md)

## Open visual decisions

Use Carbon as the direction when comparing accent prominence, visual density and final type scales. Record a selected direction with the date, exact preview and viewport, what to keep or discard, the owner's reason if given, and where the choice applies. A marketing display preference applies to app body type only when the owner extends it.

Extract a durable rule when an explicit preference applies to repeated decisions. A one-screen correction can stay in its own review. Leave inferred reasons and unselected options in that review. When a later decision supersedes an entry, link the earlier choice from the new one and keep it out of the active preferences.
