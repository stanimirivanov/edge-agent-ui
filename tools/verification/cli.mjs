import { spawnSync } from "node:child_process";
import { rmSync } from "node:fs";

const root = new URL("../../", import.meta.url);
const browser = ["--filter", "@edge-agent/web-e2e", "test"];
const buildPreviews = [["build"], ["build:research-preview"]];
const browserProjects = [
  ...browser,
  "--project",
  "browser",
  "--project",
  "research-preview",
];
const groups = new Map([
  [
    "acceptance",
    [
      ["check:browser-client"],
      ["lint:browser-api"],
      ["style:check"],
      ["typecheck"],
      ["architecture"],
      ["test"],
      ["build"],
    ],
  ],
  ["browser", [...buildPreviews, browserProjects]],
  [
    "browser-quality",
    [...buildPreviews, [...browser, "--project", "browser-quality"]],
  ],
  [
    "user-guide",
    [
      ...buildPreviews,
      [
        ...browserProjects,
        "--grep",
        "@user-guide",
        "--reporter=line,../../tools/user-guide/reporter.mjs",
      ],
    ],
  ],
]);

const [, , flag, group, ...extra] = process.argv;
if (flag !== "--group" || !groups.has(group) || extra.length > 0) {
  console.error(`Usage: pnpm verify --group <${[...groups.keys()].join("|")}>`);
  process.exit(2);
}

if (group === "user-guide") {
  rmSync(new URL("guide-output.html", root), { force: true });
}
const env = {
  ...process.env,
  EDGEAGENT_E2E_MODE: group === "user-guide" ? "user-guide" : "test-only",
};

for (const args of groups.get(group)) {
  console.log(`[verify:${group}] pnpm ${args.join(" ")}`);
  const run = spawnSync("pnpm", args, { cwd: root, stdio: "inherit", env });
  if (run.status !== 0) {
    if (run.error) console.error(run.error.message);
    process.exit(run.status ?? 1);
  }
}
