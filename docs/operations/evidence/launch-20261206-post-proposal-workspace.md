# Post proposal workspace and Save receipts

Observed December 6, 2026.

The phone recording shows the compact suggestion becoming a scrolling stack around 0:02. Selecting a card keeps its context in view as the keyboard opens around 0:11. VibeScroll adapts those interactions with its own project rows and a dedicated proposal workspace. The phone view fills the available viewport. On desktop it opens as a centered panel. The existing proposal and project lists stay on the post.

- Website and Convex serve commit `b1eeb6f9d5f570c90dceb1eaeb472c05483e02cf`. [Exact CI](https://github.com/StefanDG1/vibescroll/actions/runs/47636700164)
- The protected Vercel deployment `dpl_J86QCs7995nfFLLZVQA5GnTPiRuo` and canonical domain passed first-slide geometry checks at 320, 390 and 1440 pixels. The signed-in full post showed the decoded preview, original video link and one summary under the media. The canonical domain reports the same commit.
- The signed-in browser opened an existing proposal from Home. The composer fit within 390 × 844, 390 × 490 and 1440 × 844 viewports. Escape restored focus to the selected proposal row. The shorter viewport check emulated the space available with a keyboard open.
- The signed-in Save dialog showed both receipt labels with controlled automatic-route responses. Both retained the Open post action and omitted routine analysis copy. The Convex regression also verified the duplicate capture on a new request key and the return of the original result on retry.
- The guarded Convex publication changed one module. All 474 bundled modules matched after readback. The schema, component definitions, auth, indexes and cron bindings matched the baseline.
