# GitHub project favicons in production

December 5, 2026. Convex and the canonical website serve the favicon change from `748baf8965f1deb5e6c7e87c625df12f2876945d`. The implementation is in `a4ed9f3`. The release also includes the separately requested mobile Save icon styling. Exact Linux CI passed on the release commit. [CI run](https://github.com/StefanDG1/vibescroll/actions/runs/47576192056) · [Decision](../../adr/260-connected-project-favicons.md)

## Verification

- Local lint, TypeScript, dependency audit and 14 focused tests passed. Tests exercised default-branch files, monorepo paths, malformed images, website declarations, manifests, conventional paths and revoked GitHub connections. A live provider smoke test read an ICO through the GitHub Blobs API and through a public website.
- Two offline Convex bundles matched. Only the GitHub links and integrations modules changed against the serving backend. The first publication guard stopped before dispatch because the release checkout's linked dependencies changed bundle paths. The subsequent attempt bound the exact reviewed artifact. The schema evaluation found zero component additions, populated table scans or index backfills. Convex acknowledged the finish at 23:29:50 Paris time.
- Vercel deployment `dpl_Fzkfpg8KJv7FrjngZbZqs1U2yD6V` built once in 49.484 seconds on fixed Basic. Its protected health reported the exact revision and its Work demo rendered at 1440 and 390 pixels. The canonical alias remained on the previous build until promotion. At 23:30 Paris time the same build became canonical. Domain auto-assignment was enabled on read-back. [Canonical health](https://scroll.companynerve.com/api/health)
- Signed-in Work showed four decoded favicons and two initials fallbacks among six connected projects at both widths. An authenticated repository detail also decoded its favicon at 390 pixels. The sampled icon response was private and sandboxed. An anonymous request could not read it. Both fallback repositories had no favicon files in their reported default-branch trees, no homepage and no GitHub Pages site.

The preflight Vercel usage API reported USD 3.34 billed and USD 3.77 effective for the team through December 5 at 09:00 Paris time. The reporting window precedes the deployment. This release made no model requests, repository writes or project changes.
