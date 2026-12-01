import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readPinnedContract } from "./browser-contract-pin.mjs";

const root = new URL("../../../", import.meta.url);
const command = process.argv[2];
if (process.argv.length !== 3 || !["lint", "build-docs"].includes(command)) {
  throw new Error("Specify lint or build-docs.");
}

const { published } = readPinnedContract(
  "research-outcome",
  "research-outcome",
);
const docsOptions =
  command === "build-docs"
    ? ["--inlineBundle", "--output=dist/browser-api/research-outcome.html"]
    : [];

const scratch = mkdtempSync(join(tmpdir(), "edge-agent-research-contract-"));
try {
  // Give Redocly the exact verified bytes even if the vendored file changes.
  const input = join(scratch, "openapi.json");
  writeFileSync(input, published);
  const run = spawnSync(
    "pnpm",
    [
      "exec",
      "redocly",
      command,
      input,
      "--config=redocly.yaml",
      "--lint-config=error",
      ...docsOptions,
    ],
    { cwd: root, stdio: "inherit" },
  );
  if (run.error) throw run.error;
  process.exitCode = run.status ?? 1;
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
