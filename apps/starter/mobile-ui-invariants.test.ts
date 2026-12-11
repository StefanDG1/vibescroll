import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  checkAllMobileUiInvariants,
  checkMobileAccountHoverGuard,
  checkMobileMorphSettleOwnership,
  checkMobileScrollChainingAndHeaderBudget,
  checkNoDeadPostCardPatterns,
} from "../../scripts/mobile-ui-invariants.mjs";

const starterRoot = resolve(import.meta.dirname);
const readStarter = (relPath: string) => readFileSync(resolve(starterRoot, relPath), "utf8");

describe("mobile UI & scroll-morph structural invariants", () => {
  it("passes all live repository mobile CSS, scroll-morph, and dead-code invariants", () => {
    expect(checkAllMobileUiInvariants()).toEqual([]);
  });

  describe("negative regression proofs (each check fails on the real past mistake)", () => {
    it("catches the pre-PR-#227 unguarded :root[data-app-theme] .account-trigger:hover rule", () => {
      const buggyAtlas = `:root[data-app-theme] .account-trigger:hover { background: var(--soft); }`;
      expect(
        checkMobileAccountHoverGuard(buggyAtlas, readStarter("app/carbon-app.css")).length,
      ).toBeGreaterThan(0);
    });

    it("catches the pre-PR-#224 requestAnimationFrame inline --collapse race", () => {
      const buggyCore = `
        const applyMorphVar = (p: number) => {
          morphRaf.current = requestAnimationFrame(() => {
            el.style.setProperty("--collapse", p.toFixed(4));
          });
        };
      `;
      expect(checkMobileMorphSettleOwnership(buggyCore).length).toBeGreaterThan(0);
    });

    it("catches the pre-PR-#225 comma-separated .sourceCopy overscroll-behavior-y: contain trap and pre-PR-#221 height shrink", () => {
      const buggyCss = `
        .feed > .post[data-feed-layout="browse"] .source[data-projects-expanded="true"] .sourceCopy,
        .feed > .post[data-feed-layout="browse"] .source[data-workspace-open="true"] .sourceCopy {
          overscroll-behavior-y: contain;
        }
        .source[data-active-slide-media="false"] > [data-post-carousel] { height: 220px; }
      `;
      expect(checkMobileScrollChainingAndHeaderBudget(buggyCss).length).toBeGreaterThanOrEqual(3);
    });

    it("catches resurrected .otherPopover CSS or PostSlidesControl", () => {
      expect(
        checkNoDeadPostCardPatterns(
          ".otherPopover { position: absolute; }",
          "export type PostSlidesControl = { show: (i: number) => void };",
        ).length,
      ).toBe(2);
    });
  });
});
