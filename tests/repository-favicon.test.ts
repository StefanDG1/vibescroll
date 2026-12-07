import { afterEach, describe, expect, it, vi } from "vitest";
import { githubFavicon } from "../packages/providers/github-favicon";
import { repositoryFaviconPaths } from "../packages/repositories/favicon";
import { detectWebsiteFavicon } from "../apps/starter/lib/project-website-favicon";

const svg =
  '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><circle cx="16" cy="16" r="16"/></svg>';

afterEach(() => vi.unstubAllGlobals());

describe("repository favicons", () => {
  it("finds common web and Next.js paths and skips fixture and generic icons", () => {
    expect(
      repositoryFaviconPaths(
        [
          "some-package/icon.svg",
          "tests/fixtures/public/favicon.ico",
          "assets/icon.svg",
          "apps/admin/public/favicon.svg",
          "apps/product/public/icons/Favicon.png",
          "frontend/src/app/icon.svg",
          "public/favicon.ico",
        ],
        "product",
      ),
    ).toEqual([
      "public/favicon.ico",
      "apps/product/public/icons/Favicon.png",
      "apps/admin/public/favicon.svg",
      "frontend/src/app/icon.svg",
    ]);
  });

  it("reads actual default-branch blobs, rejects symlinks and tries the next icon", async () => {
    const invalid = "a".repeat(40);
    const correct = "b".repeat(40);
    const symlink = "c".repeat(40);
    const fetch = vi.fn(async (url: string, options: RequestInit) => {
      expect(options.redirect).toBe("error");
      if (url.endsWith("/owner/product"))
        return Response.json({
          id: 8,
          default_branch: "releases/current",
          homepage: "https://product.example.com",
        });
      if (url.endsWith("/git/trees/releases%2Fcurrent?recursive=1")) {
        return Response.json({
          tree: [
            {
              path: "favicon.svg",
              mode: "120000",
              type: "blob",
              sha: symlink,
              size: 15,
            },
            {
              path: "public/favicon.ico",
              mode: "100644",
              type: "blob",
              sha: invalid,
              size: 15,
            },
            {
              path: "src/app/icon.svg",
              mode: "100644",
              type: "blob",
              sha: correct,
              size: svg.length,
            },
          ],
        });
      }
      if (url.endsWith(correct)) return new Response(svg);
      if (url.endsWith(invalid)) return new Response("<html>Error</html>");
      throw new Error("Unexpected request");
    });
    vi.stubGlobal("fetch", fetch);
    const result = await githubFavicon(
      { providerId: 8, fullName: "owner/product" },
      "test",
    );
    expect(result?.icon?.type).toBe("image/svg+xml");
    expect(Buffer.from(result!.icon!.bytes, "base64").toString()).toBe(svg);
    expect(fetch.mock.calls.map(([url]) => url).join(" ")).not.toContain(
      symlink,
    );
  });

  it("tries conventional files for large trees and falls back to GitHub Pages", async () => {
    const fetch = vi.fn(async (url: string) => {
      if (url.endsWith("/owner/product"))
        return Response.json({
          id: 8,
          default_branch: "main",
          has_pages: true,
        });
      if (url.includes("/git/trees/"))
        return Response.json({ truncated: true, tree: [] });
      return new Response(null, { status: 404 });
    });
    vi.stubGlobal("fetch", fetch);
    expect(
      await githubFavicon({ providerId: 8, fullName: "owner/product" }, "test"),
    ).toEqual({
      icon: null,
      homepage: "https://owner.github.io/product/",
    });
    expect(
      fetch.mock.calls.some(([url]) =>
        url.endsWith("/contents/public/favicon.ico?ref=main"),
      ),
    ).toBe(true);
    expect(
      await githubFavicon({ providerId: 9, fullName: "owner/product" }, "test"),
    ).toBeNull();
  });
});

describe("website favicons", () => {
  it("resolves links using the final page URL and base, skipping unsafe and broken images", async () => {
    const read = vi.fn(async (url: URL) => {
      if (url.pathname === "/") {
        return {
          body: Buffer.from(`<head><base href="/site/"><link rel="icon" href="logo.svg">
            <link rel="shortcut icon" href="bad.svg"><link rel="icon" href="https://127.0.0.1/icon.svg"></head>`),
          type: "text/html",
          url: new URL("https://www.example.com/landing/"),
        };
      }
      return {
        body: Buffer.from(
          url.pathname.endsWith("/logo.svg") ? svg : "<html>missing</html>",
        ),
        type: "image/svg+xml",
        url,
      };
    });
    expect(
      (await detectWebsiteFavicon("https://example.com/", read))?.type,
    ).toBe("image/svg+xml");
    expect(read.mock.calls.map(([url]) => url.href)).toEqual([
      "https://example.com/",
      "https://www.example.com/site/bad.svg",
      "https://www.example.com/site/logo.svg",
    ]);
  });

  it("uses manifest-relative icons and preserves project paths for GitHub Pages", async () => {
    const read = vi.fn(async (url: URL) => {
      if (url.pathname === "/project/")
        return {
          body: Buffer.from(
            '<link rel="manifest" href="assets/site.webmanifest">',
          ),
          type: "text/html",
          url,
        };
      if (url.pathname.endsWith("site.webmanifest"))
        return {
          body: Buffer.from('{"icons":[{"src":"../icon.svg"}]}'),
          type: "application/manifest+json",
          url,
        };
      if (url.pathname === "/project/icon.svg")
        return { body: Buffer.from(svg), type: "image/svg+xml", url };
      return null;
    });
    expect(
      (await detectWebsiteFavicon("https://example.github.io/project/", read))
        ?.type,
    ).toBe("image/svg+xml");
    expect(read.mock.calls.map(([url]) => url.pathname)).toEqual([
      "/project/",
      "/project/assets/site.webmanifest",
      "/project/icon.svg",
    ]);
  });

  it("finds conventional paths when the site omits icon metadata", async () => {
    const read = vi.fn(async (url: URL) =>
      url.pathname === "/favicon.svg"
        ? { body: Buffer.from(svg), type: "application/octet-stream", url }
        : null,
    );
    expect(
      (await detectWebsiteFavicon("https://example.com/", read))?.type,
    ).toBe("image/svg+xml");
    expect(
      await detectWebsiteFavicon("https://github.com/owner/project", read),
    ).toBeNull();
  });
});
