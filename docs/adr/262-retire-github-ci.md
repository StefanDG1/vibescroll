# Retire GitHub CI and CI-gated GitHub prereleases

The owner decided on December 10, 2026 to remove GitHub CI because solo work with local coding agents, local repository checks and Vercel builds already covers routine releases without spending extra time waiting for GitHub Actions runs.

This removes `.github/workflows/ci.yml` (`Verify template`) and `.github/workflows/release.yml` (`Publish verified alpha`), which only ran after `Verify template`. Automatic GitHub prerelease publishing is retired with them.

Three existing workflows remain in place:

- `.github/workflows/encrypted-backup.yml` continues daily scheduled encrypted backups of production Convex data and retained evidence.
- `.github/workflows/version.yml` continues creating deterministic immutable alpha Git tags (`v0.1.0-alpha...`) for `main` pushes.
- `.github/workflows/vercel-build.yml` and `.github/workflows/cloudflare-build.yml` remain manual (`workflow_dispatch`) packaging helpers and do not run automatically.

Release verification now relies on local checks (`node scripts/run-offline.mjs pnpm check` and `node scripts/audit-dependencies.mjs`), compatible backend impact guards, Vercel builds, staged production verification and explicit domain promotion. Linux-only media decoder syscall tests (`tests/decoder_network_denial_test.py`) still skip kernel enforcement assertions on Windows and require a Linux x86_64 run when modifying the decoder sandbox.
