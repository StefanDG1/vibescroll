# Project favicons across the website

December 6, 2026. Project marks on Home and other website screens now use the same repository favicon as Work. The previous release supplied the lookup to Work and repository detail. Home recommendations and proposal cards had separate icon rendering. The picker uses the same lookup for the repository choices the current workspace owner or administrator can access. [Decision](../../adr/260-connected-project-favicons.md)

## Production

The website serves `71d8e84e01b1d0fb9384404824d937cad3f37393`. Its exact Linux CI passed. Convex acknowledged the compatible bundle at 23:57:44 Paris time on December 5. The backend artifacts for `591e519f1ae` and the website commit use the same backend sources. Production read-back matched all 474 bundled modules. The schema check found zero populated-table scans and zero index backfills. [CI run](https://github.com/StefanDG1/vibescroll/actions/runs/47579854447)

Vercel built `dpl_3PrdEszYSgHfHZRDEUDjTSQwrfXS` on fixed Basic in 51.798 seconds. Health and the Work and Proposals demos passed on the protected deployment at 1440 and 390 pixels. The same build became canonical at 00:03 Paris time. The release includes the Save and Library changes already serving on the previous build. [Canonical health](https://scroll.companynerve.com/api/health)

## Signed-in verification

At 1440 and 390 pixels, actual favicons decoded on Home, a saved post, the Work proposals list, a standalone proposal, Work projects, repository settings and Add project. The browser check sampled visual icon loads and verified that every observed mark had either a loaded image or a visible fallback. It also checked the installation and repository IDs in Add project requests. A fresh onboarding session was outside this browser check. The same picker authorization was covered by the focused backend tests.

The Home UI and authorization regressions passed locally. The MCP workspace and saved-proposal reads returned results after the backend release.
