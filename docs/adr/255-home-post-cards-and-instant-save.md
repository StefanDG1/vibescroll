# One post per viewport and immediate Save

December 5, 2026

The owner asked for one post in view, a horizontal card for each insight, complete descriptions and useful presentation when a post has no image. A vertical gesture changes the entire post. The first card shows the source media or a readable excerpt. The next cards carry the evidence and insight text. Desktop keeps the description beside the cards. Phone puts it below the carousel and action row, with scrolling inside the text panel when space runs out. A category links to Posts with the matching filter.

Apply is a filled button beside the Home reaction controls and in the full reader. Selection in the mobile dock uses color and a small highlight behind the icon. Desktop navigation uses the same dimensions across routes. The later decision defines how Like opens the project chooser. [Inline proposal decision](256-quiet-post-reader-and-library.md) · [Lucide Animated](https://lucide-animated.com/) · [MIT source](https://github.com/pqoqubbw/icons)

The Save popup opens and focuses the link field before the app checks the analysis route. A permitted clipboard result can fill the field. Edits take precedence over a delayed clipboard read. The selected route and permissions must resolve before submission. A failed check offers a retry and preserves the draft. The save receipt can appear while the rest of the workspace refreshes.

See the [implementation plan](../design/VIBESCROLL-UX-IMPLEMENTATION-PLAN-2026-12-05.md#7-fit-one-post-to-the-screen-and-open-save-immediately) and [scored audit](../design/VIBESCROLL-UX-AUDIT-2026-12-05.md).

## December 6 Save confirmation and creator names

Give creator names in Posts the same weight and color. A creator profile link opens the profile. A name without a current profile link searches the saved posts. Both controls keep the same hover and keyboard affordances.

Show a larger centered check when the post is saved. Draw the check and play a brief burst once, then settle on a static badge. Reduced motion and the app’s motion preference show the completed check immediately. Keep Open post available while the confirmation animates. The receipt continues to describe the actual state of analysis.

## December 6 refresh at the top of Home

Use the browser’s native pull down to reload the page at the top of the mobile feed. A full reload reads the current ready posts and applies the usual unread-first ordering. Mobile Home allows vertical overscroll to reach the browser viewport. The owner superseded the earlier feed-only gesture and its custom loading indicator on December 6. [Earlier release](../operations/evidence/launch-20261206-save-and-home-refresh-production.md)

## December 6 mobile previews

Give Posts a slightly wider 3:4 preview frame on mobile. Show the complete image and reserve the same space for rows without a thumbnail. The preview column stays aligned through the loading state and the list.
