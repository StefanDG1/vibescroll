import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(import.meta.dirname, "..");
const convexBin = resolve(root, "node_modules/convex/bin/main.js");
const ENV_NAME_PATTERN = /^[A-Z][A-Z0-9_]{1,127}$/;

/**
 * Validates a JSON payload before writing it to Convex env so PowerShell 5.1
 * quote-stripping or malformed JSON can never reach production.
 */
export function parseStrictJsonPayload(raw) {
  if (typeof raw !== "string" || !raw.trim()) {
    throw new Error(
      "Empty JSON payload. Pipe JSON on stdin or pass --file <path> instead of a shell argument.",
    );
  }
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    throw new Error(
      `Invalid JSON payload (${detail}). Never pass raw JSON as a PowerShell CLI argument; pipe valid JSON via stdin or pass --file <path>.`,
    );
  }
  if (parsed === null || typeof parsed !== "object") {
    throw new Error(
      "Expected a JSON object or array payload for Convex JSON env configuration.",
    );
  }
  return {
    parsed,
    canonical: JSON.stringify(parsed),
  };
}

export function defaultConvexRunner(args, input) {
  return execFileSync(process.execPath, [convexBin, ...args], {
    cwd: root,
    input,
    encoding: "utf8",
    stdio: ["pipe", "pipe", "pipe"],
  });
}

export function setConvexEnvJson({
  name,
  rawJson,
  prod = false,
  dryRun = false,
  runner = defaultConvexRunner,
}) {
  if (!ENV_NAME_PATTERN.test(name)) {
    throw new Error(
      `Invalid Convex env variable name "${name}". Expected uppercase letters, digits, and underscores.`,
    );
  }
  const { parsed, canonical } = parseStrictJsonPayload(rawJson);
  if (dryRun) {
    return { name, prod, dryRun: true, canonical, verified: false };
  }
  const scopeArgs = prod ? ["--prod"] : [];
  runner(["env", "set", ...scopeArgs, name], canonical);
  const readBackRaw = runner(["env", "get", ...scopeArgs, name]);
  let readBackParsed;
  try {
    readBackParsed = JSON.parse(readBackRaw.trim());
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    throw new Error(
      `Convex read-back for ${name} is not valid JSON (${detail}). Re-apply using stdin piping via scripts/set-convex-env-json.mjs.`,
    );
  }
  if (!isDeepStrictEqual(readBackParsed, parsed)) {
    throw new Error(
      `Convex read-back mismatch for ${name}: stored JSON differs from the validated payload.`,
    );
  }
  return { name, prod, dryRun: false, canonical, verified: true };
}

export function parseCliArgs(argv) {
  let name = "";
  let filePath = "";
  let prod = false;
  let dryRun = false;
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--prod") prod = true;
    else if (arg === "--dry-run") dryRun = true;
    else if (arg === "--file") {
      filePath = argv[i + 1] ?? "";
      i += 1;
    } else if (arg.startsWith("-")) {
      throw new Error(`Unknown flag "${arg}". Supported flags: --prod, --file <path>, --dry-run.`);
    } else if (!name) {
      name = arg;
    } else {
      throw new Error(
        `Refusing positional JSON value argument ("${arg.slice(0, 32)}..."). PowerShell strips quotes from native CLI args; pipe JSON over stdin or pass --file <path>.`,
      );
    }
  }
  if (!name) {
    throw new Error(
      "Usage: node scripts/set-convex-env-json.mjs <ENV_NAME> [--prod] [--file <path>] [--dry-run]",
    );
  }
  return { name, filePath, prod, dryRun };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const { name, filePath, prod, dryRun } = parseCliArgs(process.argv.slice(2));
    const rawJson = filePath ? readFileSync(filePath, "utf8") : readFileSync(0, "utf8");
    const result = setConvexEnvJson({ name, rawJson, prod, dryRun });
    console.log(
      JSON.stringify({
        ok: true,
        name: result.name,
        prod: result.prod,
        dryRun: result.dryRun,
        verified: result.verified,
        bytes: Buffer.byteLength(result.canonical, "utf8"),
      }),
    );
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}
