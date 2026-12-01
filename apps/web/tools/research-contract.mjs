import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { readPinnedContract } from "./browser-contract-pin.mjs";

const root = new URL("../../../", import.meta.url);
const command = process.argv[2];
if (process.argv.length !== 3 || !["lint", "build-docs"].includes(command)) {
  throw new Error("Specify lint or build-docs.");
}

const { schemaUrl } = readPinnedContract(
  "research-outcome",
  "research-outcome",
);
const docsOptions =
  command === "build-docs"
    ? ["--inlineBundle", "--output=dist/browser-api/research-outcome.html"]
    : [];
const run = spawnSync(
  "pnpm",
  [
    "exec",
    "redocly",
    command,
    fileURLToPath(schemaUrl),
    "--config=redocly.yaml",
    "--lint-config=error",
    ...docsOptions,
  ],
  { cwd: root, stdio: "inherit" },
);
if (run.error) throw run.error;
process.exitCode = run.status ?? 1;
