#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Runtime rendered-UI audit for VibeScroll (desktop + mobile, dark + light).
 *
 * Catches three recurring visual regression classes before deployment:
 * 1. White-on-white / low-contrast controls & icons (e.g. PR #234 light-mode Advanced settings).
 * 2. Author avatars blending invisibly into card surfaces (e.g. PR #233).
 * 3. Inherited border-radius clipping glyphs on clamped/truncated text (e.g. PR #235).
 * 4. Horizontal viewport overflow.
 */
export const RENDERED_UI_AUDIT_EXPRESSION = `() => {
  const canvas = document.createElement('canvas');
  canvas.width = 1;
  canvas.height = 1;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  const parseColor = (cssColor) => {
    if (!cssColor || cssColor === 'transparent' || cssColor === 'rgba(0, 0, 0, 0)') {
      return [0, 0, 0, 0];
    }
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = '#000000';
    ctx.fillStyle = cssColor;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
    return [r, g, b, a / 255];
  };

  const compositeOver = (fg, bg) => {
    const a = fg[3] + bg[3] * (1 - fg[3]);
    if (a <= 0) return [0, 0, 0, 0];
    return [
      Math.round((fg[0] * fg[3] + bg[0] * bg[3] * (1 - fg[3])) / a),
      Math.round((fg[1] * fg[3] + bg[1] * bg[3] * (1 - fg[3])) / a),
      Math.round((fg[2] * fg[3] + bg[2] * bg[3] * (1 - fg[3])) / a),
      a,
    ];
  };

  const effectiveBg = (el) => {
    const layers = [];
    let cur = el;
    while (cur && cur.nodeType === 1) {
      const bg = parseColor(getComputedStyle(cur).backgroundColor);
      if (bg[3] > 0.01) layers.push(bg);
      if (bg[3] >= 0.99) break;
      cur = cur.parentElement;
    }
    let acc = document.documentElement.getAttribute('data-app-theme') === 'light'
      ? [250, 250, 250, 1]
      : [23, 24, 26, 1];
    for (let i = layers.length - 1; i >= 0; i -= 1) {
      acc = compositeOver(layers[i], acc);
    }
    return acc;
  };

  const luminance = ([r, g, b]) => {
    const toLin = (c) => {
      const s = c / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
  };

  const contrastRatio = (c1, c2) => {
    const l1 = luminance(c1);
    const l2 = luminance(c2);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  };

  const isVisible = (el) => {
    if (!el || el.closest('[inert], [hidden]')) return false;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.2) return false;
    const rect = el.getBoundingClientRect();
    return rect.width >= 8 && rect.height >= 8 && rect.bottom > 0 && rect.top < window.innerHeight;
  };

  const describe = (el) => {
    const tag = el.tagName.toLowerCase();
    const label = el.getAttribute('aria-label') || el.textContent?.trim().slice(0, 40) || '';
    const cls = typeof el.className === 'string' ? el.className.split(/\\s+/).slice(0, 2).join('.') : '';
    return tag + (cls ? '.' + cls : '') + (label ? ' "' + label + '"' : '');
  };

  const issues = [];

  if (document.documentElement.scrollWidth > window.innerWidth) {
    issues.push({
      kind: 'overflow',
      detail: 'scrollWidth ' + document.documentElement.scrollWidth + ' > innerWidth ' + window.innerWidth,
    });
  }

  // 1. Control & icon foreground contrast check
  const controls = document.querySelectorAll(
    '[data-feed-column=source] button, [data-feed-column=source] a, .library-post-row button, .library-post-row a, .mobile-nav button, .product-rail button'
  );
  for (const el of controls) {
    if (!isVisible(el)) continue;
    const cs = getComputedStyle(el);
    if (cs.clipPath && cs.clipPath.includes('50%')) continue;
    // Skip controls that only wrap images/thumbnails
    if (el.querySelector('img') && !el.textContent?.trim() && !el.querySelector('svg')) continue;
    const bg = effectiveBg(el);
    const fg = compositeOver(parseColor(cs.color), bg);
    const ratio = contrastRatio(fg, bg);
    if (ratio < 2.8) {
      issues.push({
        kind: 'low-contrast-control',
        element: describe(el),
        ratio: Number(ratio.toFixed(2)),
        color: cs.color,
        bg: 'rgb(' + bg[0] + ',' + bg[1] + ',' + bg[2] + ')',
      });
    }
  }

  // 2. Author avatar visibility check (must have visible border or distinct fill vs parent)
  const avatars = document.querySelectorAll('[data-feed-column=source] span[aria-hidden=true]');
  for (const el of avatars) {
    if (!isVisible(el)) continue;
    const cs = getComputedStyle(el);
    if (cs.borderRadius !== '50%') continue;
    const parentBg = effectiveBg(el.parentElement);
    const selfBg = compositeOver(parseColor(cs.backgroundColor), parentBg);
    const borderW = parseFloat(cs.borderTopWidth) || 0;
    const borderCol = compositeOver(parseColor(cs.borderTopColor), parentBg);
    const bgContrast = contrastRatio(selfBg, parentBg);
    const borderContrast = borderW >= 1 ? contrastRatio(borderCol, parentBg) : 1;
    if (bgContrast < 1.15 && borderContrast < 1.2) {
      issues.push({
        kind: 'invisible-avatar',
        element: describe(el),
        bgContrast: Number(bgContrast.toFixed(2)),
        borderContrast: Number(borderContrast.toFixed(2)),
      });
    }
  }

  // 3. Clamped or truncated text must never carry non-zero border-radius without padding
  const textEls = document.querySelectorAll('h1, h2, h3, p, a, button, span');
  for (const el of textEls) {
    if (!isVisible(el)) continue;
    const cs = getComputedStyle(el);
    const isClamped =
      cs.overflow === 'hidden' &&
      ((cs.webkitLineClamp && cs.webkitLineClamp !== 'none') || cs.textOverflow === 'ellipsis');
    if (!isClamped) continue;
    const pad = Math.min(
      parseFloat(cs.paddingLeft) || 0,
      parseFloat(cs.paddingTop) || 0,
      parseFloat(cs.paddingBottom) || 0
    );
    if (pad >= 4) continue;
    const maxRadius = Math.max(
      parseFloat(cs.borderTopLeftRadius) || 0,
      parseFloat(cs.borderTopRightRadius) || 0,
      parseFloat(cs.borderBottomLeftRadius) || 0,
      parseFloat(cs.borderBottomRightRadius) || 0
    );
    if (maxRadius > 0) {
      issues.push({
        kind: 'clamped-text-radius-clip',
        element: describe(el),
        borderRadius: cs.borderRadius,
      });
    }
  }

  return {
    theme: document.documentElement.getAttribute('data-app-theme') || 'auto',
    viewport: window.innerWidth + 'x' + window.innerHeight,
    path: location.pathname + location.search,
    issueCount: issues.length,
    issues,
  };
}`;

function parseArgs(argv) {
  let baseUrl = "https://scroll.companynerve.com";
  let routes = ["/demo", "/demo?view=posts"];
  let session = `audit-ui-${Date.now()}`;
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === "--url") {
      baseUrl = (argv[i + 1] ?? "").replace(/\/+$/, "");
      i += 1;
    } else if (argv[i] === "--routes") {
      routes = (argv[i + 1] ?? "")
        .split(",")
        .map((r) => r.trim())
        .filter(Boolean);
      i += 1;
    } else if (argv[i] === "--session") {
      session = argv[i + 1] ?? session;
      i += 1;
    }
  }
  return { baseUrl, routes, session };
}

let cachedPlaywrightRunner = null;

function resolvePlaywrightRunner() {
  if (cachedPlaywrightRunner) return cachedPlaywrightRunner;
  if (process.platform === "win32") {
    const probe = spawnSync("where.exe", ["playwright-cli.cmd"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
    const cmdPath = probe.status === 0 ? probe.stdout.trim().split(/\r?\n/)[0] : "";
    if (cmdPath) {
      const jsEntry = join(
        dirname(cmdPath),
        "node_modules",
        "@playwright",
        "cli",
        "playwright-cli.js",
      );
      if (existsSync(jsEntry)) {
        cachedPlaywrightRunner = { bin: process.execPath, prefix: [jsEntry] };
        return cachedPlaywrightRunner;
      }
    }
  }
  cachedPlaywrightRunner = { bin: "playwright-cli", prefix: [] };
  return cachedPlaywrightRunner;
}

function runPlaywright(session, args) {
  const { bin, prefix } = resolvePlaywrightRunner();
  const res = spawnSync(bin, [...prefix, `-s=${session}`, ...args], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  if (res.status !== 0) {
    throw new Error(`playwright-cli ${args[0]} failed: ${res.stderr || res.stdout}`);
  }
  return res.stdout;
}

function extractEvalJson(output) {
  const marker = "### Result\n";
  const start = output.indexOf(marker);
  if (start === -1) return null;
  const rest = output.slice(start + marker.length);
  const end = rest.indexOf("\n### ");
  const raw = (end === -1 ? rest : rest.slice(0, end)).trim();
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { baseUrl, routes, session } = parseArgs(process.argv.slice(2));
  const viewports = [
    [1440, 900],
    [390, 844],
  ];
  const themes = ["dark", "light"];
  const results = [];
  let opened = false;
  try {
    for (const route of routes) {
      const target = `${baseUrl}${route.startsWith("/") ? route : `/${route}`}`;
      if (!opened) {
        runPlaywright(session, ["open", target]);
        opened = true;
      } else {
        runPlaywright(session, ["goto", target]);
      }
      for (const [w, h] of viewports) {
        runPlaywright(session, ["resize", String(w), String(h)]);
        for (const theme of themes) {
          runPlaywright(session, [
            "eval",
            `() => { document.documentElement.setAttribute('data-app-theme', '${theme}'); return '${theme}'; }`,
          ]);
          const out = runPlaywright(session, ["eval", RENDERED_UI_AUDIT_EXPRESSION]);
          const parsed = extractEvalJson(out);
          if (!parsed) {
            throw new Error(`Failed to parse audit output for ${route} ${w}x${h} ${theme}`);
          }
          results.push(parsed);
        }
      }
    }
  } finally {
    if (opened) {
      try {
        runPlaywright(session, ["close"]);
      } catch {
        // Ignore close errors if browser already exited.
      }
    }
  }

  const failures = results.filter((r) => r.issueCount > 0);
  console.log(JSON.stringify({ ok: failures.length === 0, checks: results.length, results }, null, 2));
  if (failures.length > 0) process.exit(1);
}
