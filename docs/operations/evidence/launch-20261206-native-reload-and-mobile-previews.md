# Native Home reload and larger mobile Posts previews

December 6, 2026. A downward pull at the top of mobile Home reaches the browser's own page reload. A full reload reads the current ready posts through the authenticated Home route and presents them with the existing unread-first ordering. The browser handles the gesture and its visual feedback. Later posts retain ordinary upward scrolling. [Design decision](../../adr/255-home-post-cards-and-instant-save.md#december-6-refresh-at-the-top-of-home) · [Chrome overscroll behavior](https://developer.chrome.com/blog/overscroll-behavior/)

The mobile Posts list gives each preview a taller 3:4 frame and a wider column. Images fit in full and missing images occupy the same space. The desktop preview retains its 1.6 aspect ratio. [Design preferences](../../design/DESIGN-TASTE.md)

## Production

Vercel built `e3c92efbf6da6e24814dba77676120a8c9af8fb2` on fixed Basic in 37.861 seconds. Protected browser verification observed normal scroll from the second post, a full document reload, and the 3:4 Posts slots. The serving domain and Vercel target matched the promoted build at 09:24 Paris time. The signed-in canonical browser also reloaded with 20 ready entries and an authenticated document response marked `private` and `no-store`. It confirmed the Posts sizing with 29 real previews and one missing image, and a real image decoded. [Canonical health](https://scroll.companynerve.com/api/health)

## Browser checks

The local snapshot passed a full Chrome document reload with 20 ready entries and a `no-store` response. The rendered feed overlapped the ready-post endpoint results. Chrome touch emulation moved back up the feed from the second post, and the computed vertical overscroll behavior was `auto` at the mobile feed and document. The emulator was occupied, so the browser chrome's native pull gesture was not tested on Android hardware or an Android emulator.

The Posts check measured 28 image previews and two missing-image slots. At 320 px the slots measured 90 × 119 px. At 390 px they measured 109 × 146 px. At 1440 px the slots measured 164 × 103 px. The text column aligned across rows, images fit without cropping, and the page fit all three widths.

The seven focused Home loading tests, lint, document validation and dependency audit passed locally. [Exact CI](https://github.com/StefanDG1/vibescroll/actions/runs/47627123017)

The December 6 Vercel preflight recorded USD 3.98 billed and USD 8.42 effective team usage through 08:00 UTC. Settlement for this build was outside that report. The December 5 Convex investigation at 22:28 Paris time measured about 0.040 GB per hour, about 17 times the earlier baseline. Exact allocation and invoice settlement remain open. [Convex usage investigation](../convex-usage.md)
