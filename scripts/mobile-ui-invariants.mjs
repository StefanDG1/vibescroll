import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(import.meta.dirname, "..");

/**
 * Pure structural invariant checkers for recurring mobile CSS, theme contrast,
 * text clipping, platform-icon parity, and scroll-morph regressions
 * (PRs #221, #224, #225, #226, #227, #233, #234, #235). Each error names the
 * exact file, pattern, and fix to apply instead.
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

export function checkFeedOverlayIsolation(homeFeedCss) {
  const issues = [];
  const ruleBlocks = homeFeedCss.matchAll(/([^{}]+)\{([^{}]*)\}/g);
  for (const [, rawSelectors, declarations] of ruleBlocks) {
    const setsHardcodedWhite =
      /(?:^|;)\s*color\s*:\s*(?:white|#fff|#ffffff|#f5f5f5)\b/i.test(declarations);
    const hasOwnBackground = /(?:^|;)\s*background(?:-color)?\s*:/i.test(declarations);
    if (setsHardcodedWhite && !hasOwnBackground) {
      const selectors = rawSelectors
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      for (const sel of selectors) {
        const isScopedOverlay =
          sel.includes(":not([data-feed-layout])") ||
          sel.includes('[data-feed-layout="snap"]');
        if (!isScopedOverlay) {
          issues.push(
            `apps/starter/components/home-feed.module.css: selector "${sel}" sets hardcoded white text without an explicit dark background or :not([data-feed-layout]) / [data-feed-layout="snap"] scoping; it leaks white-on-white controls into Carbon light mode.`,
          );
        }
      }
    }
  }
  if (!/\.avatar\s*\{[^}]*border:\s*1px\s+solid/.test(homeFeedCss)) {
    issues.push(
      "apps/starter/components/home-feed.module.css: .avatar must declare a visible 1px solid border so creator initials stay distinct from the card surface in both themes.",
    );
  }
  if (/@media\s*\(max-width:\s*1099px\)[\s\S]*?\.avatar\s*\{[^}]*background:\s*var\(--panel\)/.test(homeFeedCss)) {
    issues.push(
      "apps/starter/components/home-feed.module.css: never override .avatar background to var(--panel) on mobile; it blends invisibly into the card background.",
    );
  }
  if (
    !/\.post\[data-feed-layout\]\s+\.creator\s+button\s*\{[^}]*color:\s*var\(--ink\)/.test(
      homeFeedCss,
    ) ||
    !/\.feed\s+\.creator\s+:global\(\.post-advanced-trigger\)\s*\{[^}]*color:\s*var\(--ink\)/.test(
      homeFeedCss,
    )
  ) {
    issues.push(
      "apps/starter/components/home-feed.module.css: keep .post[data-feed-layout] .creator button and .feed .creator :global(.post-advanced-trigger) explicitly set to color: var(--ink) so controls remain legible in light mode.",
    );
  }
  return issues;
}

export function checkClampedTextNoRadiusClip(carbonAppCss, productCss) {
  const issues = [];
  const legacyHitareaHasRadius = /\.source-hitarea\s*\{[^}]*border-radius\s*:\s*(?!0\b)/s.test(
    productCss,
  );
  if (legacyHitareaHasRadius) {
    if (
      !/\.library-post-copy\s+h2\s+\.source-hitarea\s*\{[^}]*border-radius\s*:\s*0\b/.test(
        carbonAppCss,
      )
    ) {
      issues.push(
        "apps/starter/app/carbon-app.css: .library-post-copy h2 .source-hitarea must reset border-radius: 0 because legacy product.css sets border-radius: 10px on .source-hitarea, which clips corner glyphs under mobile -webkit-line-clamp + overflow: hidden.",
      );
    }
  }
  if (
    !/\.library-post-creator\s+:is\(a,\s*button\)\s*\{[^}]*border-radius\s*:\s*0\b/.test(
      carbonAppCss,
    )
  ) {
    issues.push(
      "apps/starter/app/carbon-app.css: .library-post-creator :is(a, button) must keep border-radius: 0 so overflow: hidden truncation never clips creator text corners.",
    );
  }
  const ruleBlocks = carbonAppCss.matchAll(/([^{}]+)\{([^{}]*)\}/g);
  for (const [, rawSelectors, declarations] of ruleBlocks) {
    if (
      /-webkit-line-clamp\s*:/.test(declarations) &&
      /(?:^|;)\s*border-radius\s*:\s*(?!0\b)/.test(declarations) &&
      !/(?:^|;)\s*padding\b/.test(declarations)
    ) {
      issues.push(
        `apps/starter/app/carbon-app.css: clamped text rule "${rawSelectors.trim()}" sets a non-zero border-radius without padding, which clips glyphs at box corners.`,
      );
    }
  }
  return issues;
}

export function checkSingleSourcePlatformIcons(sources) {
  const issues = [];
  for (const [relPath, content] of Object.entries(sources)) {
    if (!content.includes("PlatformIcon")) {
      issues.push(
        `${relPath}: render social platform icons via the shared PlatformIcon component (apps/starter/components/platform-icon.tsx) for consistent brand marks.`,
      );
    }
    if (/\b(?:Camera|Music2|SquarePlay)\b/.test(content)) {
      issues.push(
        `${relPath}: do not use generic Lucide icons (Camera, Music2, SquarePlay) for social platforms; use shared PlatformIcon instead.`,
      );
    }
    if (content.includes("library-post-platform-glyph") || content.includes("𝕏")) {
      issues.push(
        `${relPath}: do not use raw Unicode 𝕏 / library-post-platform-glyph; use shared PlatformIcon instead.`,
      );
    }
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
    ...checkFeedOverlayIsolation(
      read("apps/starter/components/home-feed.module.css"),
    ),
    ...checkClampedTextNoRadiusClip(
      read("apps/starter/app/carbon-app.css"),
      read("apps/starter/app/product.css"),
    ),
    ...checkSingleSourcePlatformIcons({
      "apps/starter/components/post-source-media.tsx": read(
        "apps/starter/components/post-source-media.tsx",
      ),
      "apps/starter/components/library-post-row.tsx": read(
        "apps/starter/components/library-post-row.tsx",
      ),
      "apps/starter/app/app/[org]/creators/[creator]/page.tsx": read(
        "apps/starter/app/app/[org]/creators/[creator]/page.tsx",
      ),
    }),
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
