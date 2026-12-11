#!/usr/bin/env node
import { existsSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

function parseArgs(argv) {
  let url = "http://127.0.0.1:3001";
  let route = "/demo";
  let expectedCommit = "";
  let requireSnapshot = false;
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--url") {
      url = argv[i + 1] ?? "";
      i += 1;
    } else if (arg === "--route") {
      route = argv[i + 1] ?? "/demo";
      i += 1;
    } else if (arg === "--expected-commit") {
      expectedCommit = argv[i + 1] ?? "";
      i += 1;
    } else if (arg === "--require-snapshot") {
      requireSnapshot = true;
    } else {
      throw new Error(
        `Unknown argument "${arg}". Usage: node .agents/skills/verify-vibescroll/scripts/doctor.mjs [--url http://127.0.0.1:3001] [--route /demo] [--expected-commit <sha>] [--require-snapshot]`,
      );
    }
  }
  return {
    baseUrl: url.replace(/\/+$/, ""),
    route: route.startsWith("/") ? route : `/${route}`,
    expectedCommit,
    requireSnapshot,
  };
}

function checkCommand(cmd) {
  const probe = spawnSync(
    process.platform === "win32" ? "where.exe" : "which",
    [cmd],
    { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
  );
  return probe.status === 0 ? probe.stdout.trim().split(/\r?\n/)[0] : null;
}

export async function runDoctor(options) {
  const failures = [];
  const report = {
    url: options.baseUrl,
    route: options.route,
    health: null,
    routeStatus: null,
    snapshot: null,
    harnesses: {
      playwrightCli: checkCommand("playwright-cli"),
      browserHarness: checkCommand("browser-harness"),
    },
  };

  if (!report.harnesses.playwrightCli && !report.harnesses.browserHarness) {
    failures.push(
      "Neither playwright-cli nor browser-harness is on PATH. Install @playwright/cli or browser-harness before driving the UI.",
    );
  }

  if (options.requireSnapshot) {
    const localAppData = process.env.LOCALAPPDATA ?? "";
    const currentPointer = localAppData
      ? join(localAppData, "VibeScroll", "ui-snapshot", "current.txt")
      : "";
    if (!currentPointer || !existsSync(currentPointer)) {
      failures.push(
        "Private local snapshot is missing (%LOCALAPPDATA%/VibeScroll/ui-snapshot/current.txt). Capture one with scripts/capture-local-snapshot.py or verify against /demo.",
      );
    } else {
      const id = readFileSync(currentPointer, "utf8").trim();
      const dataFile = join(localAppData, "VibeScroll", "ui-snapshot", id, "data.json");
      if (!id || !existsSync(dataFile)) {
        failures.push(`Snapshot pointer "${id}" does not contain data.json.`);
      } else {
        report.snapshot = { id, ready: true };
      }
    }
  }

  let healthRes;
  try {
    healthRes = await fetch(`${options.baseUrl}/api/health`, {
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    failures.push(`Cannot reach ${options.baseUrl}/api/health (${detail}). Start the server first.`);
    return { ok: false, failures, report };
  }

  if (!healthRes.ok) {
    failures.push(`GET ${options.baseUrl}/api/health returned HTTP ${healthRes.status}.`);
  } else {
    const body = await healthRes.json().catch(() => null);
    report.health = body;
    if (!body || body.status !== "ok" || body.service !== "vibescroller") {
      failures.push(
        `Unexpected /api/health payload at ${options.baseUrl}: expected { status: "ok", service: "vibescroller" }.`,
      );
    }
    if (
      options.expectedCommit &&
      (!body?.commit || !String(body.commit).startsWith(options.expectedCommit))
    ) {
      failures.push(
        `Commit mismatch at ${options.baseUrl}: expected prefix "${options.expectedCommit}", observed "${body?.commit ?? "(unset)"}".`,
      );
    }
  }

  try {
    const pageRes = await fetch(`${options.baseUrl}${options.route}`, {
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(12000),
    });
    report.routeStatus = pageRes.status;
    if (pageRes.status >= 400) {
      failures.push(
        `GET ${options.baseUrl}${options.route} returned HTTP ${pageRes.status}.`,
      );
    } else if (pageRes.status >= 300 && pageRes.status < 400) {
      const location = pageRes.headers.get("location") ?? "";
      report.routeRedirect = location;
      if (location.includes("vercel.com") || location.includes("sign-in")) {
        failures.push(
          `Route ${options.route} redirected to auth/protection (${location}). Use an authenticated browser session for protected routes or target /demo for local verification.`,
        );
      }
    } else {
      const html = await pageRes.text();
      if (!html.includes("<html") || html.includes("__next_error__")) {
        failures.push(
          `Route ${options.route} did not render a usable Next.js document.`,
        );
      }
    }
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    failures.push(`Failed loading ${options.baseUrl}${options.route} (${detail}).`);
  }

  return { ok: failures.length === 0, failures, report };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const options = parseArgs(process.argv.slice(2));
    const result = await runDoctor(options);
    console.log(JSON.stringify(result, null, 2));
    if (!result.ok) process.exit(1);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}
