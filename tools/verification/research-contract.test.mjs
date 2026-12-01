import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, dirname, join } from "node:path";
import { test } from "node:test";

const root = new URL("../../", import.meta.url);
const cli = "apps/web/tools/research-contract.mjs";
const contract = "contracts/research-outcome";

for (const [command, status] of [
  ["lint", 0],
  ["build-docs", 42],
]) {
  test(`Redocly ${command} reads the verified bytes and releases its input`, (t) => {
    const workspace = mkdtempSync(join(tmpdir(), "research-contract-test-"));
    t.after(() => rmSync(workspace, { recursive: true, force: true }));
    cpSync(new URL("apps/web/tools/", root), join(workspace, dirname(cli)), {
      recursive: true,
    });
    cpSync(new URL(contract, root), join(workspace, contract), {
      recursive: true,
    });
    const { version } = JSON.parse(
      readFileSync(join(workspace, contract, "pin.json"), "utf8"),
    );
    const published = join(workspace, contract, version, "openapi.json");
    const scratch = join(workspace, "tmp");
    mkdirSync(scratch);

    writeFileSync(
      join(workspace, "pnpm"),
      `#!/usr/bin/env node
const assert = require("node:assert/strict");
const { readFileSync, writeFileSync } = require("node:fs");
const [, , exec, tool, command, input] = process.argv;
assert.deepEqual([exec, tool, command], ["exec", "redocly", ${JSON.stringify(command)}]);
const published = ${JSON.stringify(published)};
const verified = readFileSync(published);
writeFileSync(published, "{}");
assert.ok(readFileSync(input).equals(verified), "Redocly must read the exact bytes that passed pin verification.");
process.exitCode = ${status};
`,
      { mode: 0o700 },
    );

    const run = spawnSync(process.execPath, [cli, command], {
      cwd: workspace,
      encoding: "utf8",
      env: {
        ...process.env,
        PATH: `${workspace}${delimiter}${process.env.PATH}`,
        TMPDIR: scratch,
      },
    });
    assert.equal(run.status, status, run.error?.message ?? run.stderr);
    assert.equal(readFileSync(published, "utf8"), "{}");
    assert.deepEqual(readdirSync(scratch), []);
  });
}
