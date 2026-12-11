import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  parseCliArgs,
  parseStrictJsonPayload,
  setConvexEnvJson,
} from "../scripts/set-convex-env-json.mjs";

const script = fileURLToPath(
  new URL("../scripts/set-convex-env-json.mjs", import.meta.url),
);

test("negative proof: rejects the exact quote-stripped payload PowerShell 5.1 wrote to Convex", () => {
  const powerShellMangled =
    "{version:proposal-service-v1,maximumTotalJobs:250,enabled:true}";
  assert.throws(
    () => parseStrictJsonPayload(powerShellMangled),
    /Invalid JSON payload/,
  );

  const cli = spawnSync(
    process.execPath,
    [script, "PROPOSAL_SERVICE_CONFIGURATION_JSON", "--dry-run"],
    { input: powerShellMangled, encoding: "utf8" },
  );
  assert.equal(cli.status, 1);
  assert.match(cli.stderr, /Invalid JSON payload/);
});

test("negative proof: refuses a positional JSON CLI argument to prevent shell quote stripping", () => {
  assert.throws(
    () =>
      parseCliArgs([
        "PROPOSAL_SERVICE_CONFIGURATION_JSON",
        '{"maximumTotalJobs":250}',
      ]),
    /Refusing positional JSON value argument/,
  );
});

test("writes canonical JSON over stdin and verifies identical JSON on read-back", () => {
  const calls = [];
  let stored = "";
  const runner = (args, input) => {
    calls.push({ args, input });
    if (args[0] === "env" && args[1] === "set") {
      stored = input;
      return "Successfully set variable\n";
    }
    if (args[0] === "env" && args[1] === "get") {
      return `${stored}\n`;
    }
    throw new Error(`Unexpected command: ${args.join(" ")}`);
  };

  const result = setConvexEnvJson({
    name: "PROPOSAL_SERVICE_CONFIGURATION_JSON",
    rawJson: '{\n  "version": "proposal-service-v1",\n  "maximumTotalJobs": 250\n}',
    prod: true,
    runner,
  });

  assert.equal(result.verified, true);
  assert.equal(calls.length, 2);
  assert.deepEqual(calls[0].args, [
    "env",
    "set",
    "--prod",
    "PROPOSAL_SERVICE_CONFIGURATION_JSON",
  ]);
  assert.equal(
    calls[0].input,
    '{"version":"proposal-service-v1","maximumTotalJobs":250}',
  );
  assert.deepEqual(calls[1].args, [
    "env",
    "get",
    "--prod",
    "PROPOSAL_SERVICE_CONFIGURATION_JSON",
  ]);
});

test("fails loudly when Convex read-back returns corrupted or mismatched JSON", () => {
  const corruptedRunner = (args) =>
    args[1] === "set" ? "ok" : "{version:proposal-service-v1}";
  assert.throws(
    () =>
      setConvexEnvJson({
        name: "PROPOSAL_SERVICE_CONFIGURATION_JSON",
        rawJson: '{"version":"proposal-service-v1"}',
        prod: true,
        runner: corruptedRunner,
      }),
    /not valid JSON/,
  );

  const mismatchedRunner = (args) =>
    args[1] === "set" ? "ok" : '{"version":"proposal-service-v1","maximumTotalJobs":11}';
  assert.throws(
    () =>
      setConvexEnvJson({
        name: "PROPOSAL_SERVICE_CONFIGURATION_JSON",
        rawJson: '{"version":"proposal-service-v1","maximumTotalJobs":250}',
        prod: true,
        runner: mismatchedRunner,
      }),
    /read-back mismatch/,
  );
});

test("CLI --dry-run validates stdin JSON without calling Convex", () => {
  const cli = spawnSync(
    process.execPath,
    [script, "PROPOSAL_SERVICE_CONFIGURATION_JSON", "--prod", "--dry-run"],
    { input: '{"version":"proposal-service-v1","maximumTotalJobs":250}', encoding: "utf8" },
  );
  assert.equal(cli.status, 0);
  const parsed = JSON.parse(cli.stdout);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.dryRun, true);
  assert.equal(parsed.verified, false);
});
