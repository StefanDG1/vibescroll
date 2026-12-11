import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(import.meta.dirname, "..");

/**
 * Pure structural invariant checkers for recurring mobile CSS & scroll-morph
 * regressions (PRs #221, #224, #225, #226, #227). Each error names the exact
 * file, pattern, and fix to apply instead.
 */
export function checkMobileAccountHoverGuard(atlasCss, carbonAppCss) {
  const issues = [];
  const legacyTriggerHover = atlasCss.match(
    /:root\[data-app-theme\]\s+\.account-trigger:hover[^\n{]*/g,
  );
  if (legacyTriggerHover) {
    for (const selector of legacyTriggerHover) {
      if (
        !selector.includes(":not(.mobile-account-trigger)") ||
        !selector.includes(':not([aria-current="page"])')
      ) {
        issues.push(
          `apps/starter/app/atlas.css: legacy selector "${selector.trim()}" paints a sticky touch hover box over the mobile Account tab. Scope it with :not(.mobile-account-trigger):not([aria-current="page"]) or wrap it in @media (hover: hover).`,
        );
      }
    }
  }
  if (
    !carbonAppCss.includes(".redesigned-shell .mobile-nav > .account-trigger:hover") ||
    !carbonAppCss.includes('.redesigned-shell .mobile-nav > .account-trigger[aria-current="page"]')
  ) {
    issues.push(
      'apps/starter/app/carbon-app.css: keep .redesigned-shell .mobile-nav > .account-trigger:hover and [aria-current="page"] explicitly set to background: transparent so mobile nav uses only the centered ::before pill.',
    );
  }
  return issues;
}

export function checkMobileMorphSettleOwnership(homeFeedCoreTsx) {
  const issues = [];
  if (
    /requestAnimationFrame\s*\([\s\S]{0,240}setProperty\s*\(\s*["']--collapse["']/.test(
      homeFeedCoreTsx,
    )
  ) {
    issues.push(
      'apps/starter/components/home-feed-post-core.tsx: never schedule inline --collapse writes inside requestAnimationFrame. Write --collapse synchronously during drag and call el.style.removeProperty("--collapse") in settleMorph so CSS [data-projects-expanded="true"] owns settled state.',
    );
  }
  if (!homeFeedCoreTsx.includes('el.style.removeProperty("--collapse")')) {
    issues.push(
      'apps/starter/components/home-feed-post-core.tsx: settleMorph must clear inline --collapse via el.style.removeProperty("--collapse") so stale scrub values cannot override [data-projects-expanded="true"] { --collapse: 1 }.',
    );
  }
  return issues;
}

export function checkMobileScrollChainingAndHeaderBudget(homeFeedCss) {
  const issues = [];
  const ruleBlocks = homeFeedCss.matchAll(/([^{}]+)\{([^{}]*)\}/g);
  for (const [, rawSelectors, declarations] of ruleBlocks) {
    if (!/overscroll-behavior(?:-y|-block)?\s*:\s*contain\b/.test(declarations)) continue;
    const selectors = rawSelectors
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    for (const sel of selectors) {
      if (sel.includes(".sourceCopy") && !sel.includes('[data-workspace-open="true"]')) {
        issues.push(
          `apps/starter/components/home-feed.module.css: selector "${sel}" sets overscroll-behavior: contain on .sourceCopy outside [data-workspace-open="true"]; it traps users from scrolling to the next post in minimized-insights browse view.`,
        );
      }
    }
  }
  if (homeFeedCss.includes('data-active-slide-media="false"')) {
    issues.push(
      'apps/starter/components/home-feed.module.css: do not shrink carousel height via data-active-slide-media="false"; all slides must share one fixed height so pagination controls never jump vertically.',
    );
  }
  if (
    !/\[data-workspace-open="true"\]\s+\.postHeader\s*\{[^}]*display\s*:\s*none/.test(
      homeFeedCss,
    )
  ) {
    issues.push(
      'apps/starter/components/home-feed.module.css: hide .postHeader inside mobile [data-workspace-open="true"] so expanded proposal chat maximizes reading height.',
    );
  }
  return issues;
}

export function checkNoDeadPostCardPatterns(compactProjectsCss, homePostSlidesTsx) {
  const issues = [];
  if (/\.otherPopover\b|\.otherChevron\b/.test(compactProjectsCss)) {
    issues.push(
      "apps/starter/components/compact-projects.module.css: remove dead .otherPopover / .otherChevron rules; Other projects renders inline in the shortlist.",
    );
  }
  if (/\bPostSlidesControl\b|\bcontrolRef\b/.test(homePostSlidesTsx)) {
    issues.push(
      "apps/starter/components/home-post-slides.tsx: remove dead PostSlidesControl / controlRef API; the collapsed mobile banner no longer renders slide stepper arrows.",
    );
  }
  return issues;
}

export function checkAllMobileUiInvariants(repoRoot = root) {
  const read = (rel) => readFileSync(resolve(repoRoot, rel), "utf8");
  return [
    ...checkMobileAccountHoverGuard(
      read("apps/starter/app/atlas.css"),
      read("apps/starter/app/carbon-app.css"),
    ),
    ...checkMobileMorphSettleOwnership(
      read("apps/starter/components/home-feed-post-core.tsx"),
    ),
    ...checkMobileScrollChainingAndHeaderBudget(
      read("apps/starter/components/home-feed.module.css"),
    ),
    ...checkNoDeadPostCardPatterns(
      read("apps/starter/components/compact-projects.module.css"),
      read("apps/starter/components/home-post-slides.tsx"),
    ),
  ];
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const issues = checkAllMobileUiInvariants();
  if (issues.length) {
    console.error(issues.join("\n"));
    process.exit(1);
  }
  console.log("Mobile UI structural invariants passed.");
}
