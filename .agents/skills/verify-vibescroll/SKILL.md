---
name: verify-vibescroll
description: "Drive the real VibeScroll Next.js web application (local /demo, local private snapshot, or staged/production URL) like a user using isolated playwright-cli sessions, check health and build identity, and capture surviving proof artifacts. Use whenever verifying UI, layout, mobile scroll morph, navigation, or post/proposal/trends behavior."
---

# Verify VibeScroll

VibeScroll's primary user surface is the Next.js web application in `apps/starter` (desktop `1440x900` and phone `390x844` / `390x640`, light and dark themes). Secondary surfaces are the Convex backend (`convex/`) and MCP server (`packages/mcp/`).

Read [the feature map index](features/README.md) before driving the app, then follow the matching feature recipe. Never stop at "it compiles" or a static test when a user-facing interaction changed.

## Launch

Pick the isolated local target that matches what you need to prove:

1. **Zero-auth synthetic preview (`/demo`, works on any checkout with no accounts):**
   Build `apps/starter` once (`pnpm --filter @companynerve/starter build`) and start an isolated `next start` server on a dedicated loopback port (for example `3195`). Using `next start` instead of `next dev` avoids Turbopack/HMR reload loops when `playwright-cli` writes logs and screenshots inside the workspace, and verifies the real production bundle. Record the exact PID so cleanup stops only what this run started, and wrap Launch -> Doctor -> Drive -> Cleanup in one PowerShell `try { ... } finally { ... }` block so job-object teardown does not stop the server early.

   PowerShell 5.1:
   ```powershell
   if (!(Test-Path "apps/starter/.next/BUILD_ID")) {
     pnpm --filter @companynerve/starter build
   }
   $verifyPort = 3195
   $verifyOut = "$env:TEMP\vibescroll-verify-$verifyPort.out.log"
   $verifyErr = "$env:TEMP\vibescroll-verify-$verifyPort.err.log"
   $env:NEXT_TELEMETRY_DISABLED = "1"
   $proc = Start-Process -FilePath "pnpm.cmd" `
     -ArgumentList "--filter", "@companynerve/starter", "exec", "next", "start", "--hostname", "127.0.0.1", "--port", "$verifyPort" `
     -WorkingDirectory (Get-Location).Path `
     -RedirectStandardOutput $verifyOut `
     -RedirectStandardError $verifyErr `
     -PassThru
   $proc.Id | Set-Content "$env:TEMP\vibescroll-verify-$verifyPort.pid"
   ```

2. **Real-data local snapshot preview (`VIBESCROLL_LOCAL_SNAPSHOT=1`, port `3192`):**
   When `%LOCALAPPDATA%\VibeScroll\ui-snapshot\current.txt` exists on the workstation, launch via `./scripts/start-local-snapshot.ps1` (loopback `http://127.0.0.1:3192/app` with zero hosted credentials and real saved posts/thumbnails/proposals).

3. **Signed-in staged or production verification (`https://scroll.companynerve.com`):**
   Do not run a local dev server; verify against the deployed URL only after running `Doctor` with `--expected-commit <sha>`. Real signed-in Convex queries (`libraryContext`, `postTrends`, proposal budget policies) require an authenticated browser session — `/demo` never proves signed-in data or policy caps.

**Ready condition:** Do not consider the server ready when `next dev` prints `Ready` alone. Poll `Doctor` until it exits `0` (both `/api/health` and the target route return HTTP `200` with rendered HTML).

**Isolation:** Each verification run uses its own loopback port and its own named `playwright-cli` session (`"-s=verify-<runId>"`). Never reuse `default` or double-drive a user's active browser tab unless explicitly running a read-only signed-in production check.

## Doctor

Run the shipped read-only doctor before driving any browser steps and whenever anything looks off:

```powershell
node .agents/skills/verify-vibescroll/scripts/doctor.mjs --url http://127.0.0.1:3195 --route /demo
```

For a private snapshot run:
```powershell
node .agents/skills/verify-vibescroll/scripts/doctor.mjs --url http://127.0.0.1:3192 --route /app --require-snapshot
```

For staged or production verification:
```powershell
node .agents/skills/verify-vibescroll/scripts/doctor.mjs --url https://scroll.companynerve.com --route /demo --expected-commit <git-sha-prefix>
```

Doctor exits `0` only when:
- `GET /api/health` returns `200` with `{"status":"ok","service":"vibescroller"}` (and matching `commit` when `--expected-commit` is set),
- The target route returns a usable Next.js document (not a 4xx/5xx error or unexpected auth redirect),
- At least one browser harness (`playwright-cli` or `browser-harness`) is on `PATH`,
- Snapshot `data.json` exists when `--require-snapshot` is passed.

## Drive

Use isolated `playwright-cli` sessions with **quoted** `"-s=$session"` in PowerShell 5.1 (unquoted `-s=$session` is passed literally as `$session` in PowerShell):

```powershell
$session = "verify-home-1"
$evidence = "outputs/verify-home-1"
New-Item -ItemType Directory -Force -Path $evidence | Out-Null
playwright-cli "-s=$session" open "http://127.0.0.1:3195/demo"
playwright-cli "-s=$session" resize 1440 900
playwright-cli "-s=$session" snapshot --filename "$evidence/home-desktop.aria.yaml"
playwright-cli "-s=$session" screenshot --filename "$evidence/home-desktop.png"
```

Core stable handles in VibeScroll (prefer ARIA roles/names and explicit `data-*` attributes over hashed CSS class names or pixel coordinates):
- **Feed & slides:** `[data-feed-post]`, `[data-feed-layout=browse]`, `[data-post-carousel]`, `[data-gallery-track]`, `[data-gallery-slide]`, `button[aria-label="Next card"]`, `button[aria-label="Previous card"]`, `[data-post-summary]`
- **Mobile morph & workspace:** `[data-post-copy]`, `[data-projects-expanded=true]`, `[data-workspace-open=true]`, `[data-project-section]`
- **Navigation:** `.mobile-nav > button`, `.mobile-nav > .account-trigger`, `[aria-current=page]`, `.product-rail`
- **Posts & Trends:** `.source-list`, `.library-post-row`, `region[aria-label="Build activity on sampled posts"]`, `select[aria-label="Activity window"]` (`Last 7 days` / `Last 30 days`), `[data-slot=post-engagement]` (must be **absent** on Browse Home and full Post readers; present only on `/onboarding`)

For `playwright-cli "-s=$session" eval` in PowerShell 5.1, wrap the JS function in single quotes `'() => { ... }'` and use JS backticks `` `...` `` for strings inside JS so PowerShell never strips or mangles quotes. For real-phone vertical pressure, test at `390x640` as well as `390x844`.

## Evidence

Write all proof artifacts into the gitignored workspace directory `outputs/verify-<feature>-<timestamp>/` (`playwright-cli` restricts `--filename` to workspace roots, and `.gitignore` already excludes `outputs/` so proof artifacts stay out of commits unless explicitly promoted to `docs/operations/evidence/`).

Proof standards:
- **Real user path:** Drive real clicks, navigation, and scroll/wheel events — never call internal React setters or test-only shortcuts to claim a UI flow works.
- **Action + resulting state:** Capture before/after evaluations or ARIA snapshots + screenshots showing the page identity, the triggered action, and the observable state change.
- **Direct URL reload check:** For `/posts`, `/trends`, or `/posts/[id]` changes, verify a **direct hard load** of the route, not only SPA navigation from Home (guards against projection drift such as `libraryContext` vs `proposals`).
- **Honest scope:** Record exact viewport (`1440x900`, `390x844`, `390x640`), theme (`light`/`dark`), URL, and whether data came from `/demo`, private local snapshot, or signed-in production. Never spend paid AI credits during routine UI verification unless explicitly authorized.

## Cleanup

Tear down ONLY the `playwright-cli` session and server process tree started by this run. Never kill by generic process name (`node`, `chrome`) and **never delete `outputs/verify-...`**.

PowerShell 5.1:
```powershell
# 1. Close only our isolated browser session
playwright-cli "-s=$session" close

# 2. Stop only the dev server tree we spawned (by saved PID)
$pidFile = "$env:TEMP\vibescroll-verify-$verifyPort.pid"
if (Test-Path $pidFile) {
  $serverPid = [int](Get-Content $pidFile)
  & taskkill.exe /PID $serverPid /T /F | Out-Null
  Remove-Item $pidFile -Force -ErrorAction SilentlyContinue
}
Remove-Item "$env:TEMP\vibescroll-verify-$verifyPort.out.log", "$env:TEMP\vibescroll-verify-$verifyPort.err.log" -Force -ErrorAction SilentlyContinue

# 3. Verify proof artifacts survived cleanup
Get-ChildItem $evidence
```

## Helpers

- **Read-only Doctor (`.agents/skills/verify-vibescroll/scripts/doctor.mjs`):**
  ```powershell
  node .agents/skills/verify-vibescroll/scripts/doctor.mjs --url http://127.0.0.1:3195 --route /demo
  ```
- **Mobile CSS, overlay isolation, contrast, clipping, platform-icon parity & scroll-morph structural guard (`scripts/mobile-ui-invariants.mjs`):**
  ```powershell
  node scripts/mobile-ui-invariants.mjs
  ```
- **Rendered light/dark contrast, avatar-visibility, clamped-text border-radius clip, and overflow audit (`scripts/audit-rendered-ui.mjs`):**
  Run on every UI/CSS change against the preview or deployed URL (tests `1440x900` and `390x844` in both `dark` and `light` themes):
  ```powershell
  node scripts/audit-rendered-ui.mjs --url http://127.0.0.1:3195 --routes /demo,/demo?view=posts
  ```
- **Browser-harness geometry regressions (for attached Chrome CDP runs):**
  - Home feed (`/demo`): `python scripts/check-home-feed-layout.py --url http://127.0.0.1:3195/demo --output outputs/verify-home/home-feed-layout.json`
  - Library Tree/Folders (`/demo?view=library`): `python scripts/check-library-layout.py --url http://127.0.0.1:3195/demo?view=library --output outputs/verify-library/library-layout.json`
