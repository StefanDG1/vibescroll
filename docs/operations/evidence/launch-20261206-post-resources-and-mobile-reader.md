# Post resources and mobile reader polish

December 6, 2026. A post's carousel ends with the active card aligned to the right and a small preview of the previous card on the left. Each mentioned website or repository has a preview card. Resources are grouped under the insights they support, with links available when the destination is known. A resource can support more than one insight. Resource previews use retained post information and local icons. The reader keeps creator names and source icons free of text shadows on its solid surface. [Design preferences](../../design/DESIGN-TASTE.md)

The analysis contract supports a 78-character title and one resource entry per destination. Entries can retain a verbatim mention, its evidence ID, and a short note for each supported insight. A repository mentioned by name can be retained without a destination. Earlier posts use links already present in retained content and the analysis. The Assistant's `post_context_v1` response includes resource items with insight and evidence references. Authorized workspace exports include the same projection on eligible retained analysis versions or legacy source records.

## Production

Revision `dac05418192642c1bbc477c5101da49a4d221fe4` passed the full Linux check. Two isolated Convex bundles matched byte for byte. The deployed schema, auth, cron and component topology matched the serving baseline. The official schema check covered 14 components, 174 tables and 392 indexes with zero populated-table walks and zero backfills. Production read-back matched all 474 bundled modules. [Exact CI](https://github.com/StefanDG1/vibescroll/actions/runs/47629488035)

Vercel built `dpl_9Wab79527Mcd9FNnfBMmNCKhTjv1` on fixed Basic in 52.081 seconds. The protected build passed the carousel, thumbnail and shadow checks. The canonical domain served the same revision at 09:52 Paris time. [Canonical health](https://scroll.companynerve.com/api/health)

## Signed-in verification

- The saved design-toolkit post from the owner reference returned 12 clickable resources associated with its five insights. Its displayed title was 74 characters. A separate retained post confirmed that its link appeared under the insight and on its own carousel card. The same saved resource was returned through the live Assistant with one insight reference and two evidence mentions.
- At 320 and 390 px, all 30 thumbnail frames centered within half a pixel of their row centers, including the empty slot. The images fit in full and content stayed inside the viewport. The creator name and source icon had no text shadow or filter in either theme. The last slide aligned to the right and retained a visible preview on the left.
- A full signed-in Home reload fetched a private response with `no-store` and rendered 20 ready entries. Touch emulation scrolls up from a later post. Physical Android browser gesture coverage remains open. [Earlier native reload verification](launch-20261206-native-reload-and-mobile-previews.md)
- The provider contract test returned a repository tied to a source frame and an insight, and the retained-context tests passed. Verification used retained production posts and simulated inference output.

## Billing and usage observations

The December 6 Vercel preflight showed USD 3.98 billed through 08:00 UTC. Settlement for this build remained outside that report. The December 5 Convex check at 22:28 Paris time measured about 0.040 GB per hour, about 17 times the earlier baseline. Exact allocation and invoice settlement remain open. [Convex usage investigation](../convex-usage.md)
