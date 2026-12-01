import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

const image = "ghcr.io/stanimirivanov/edge-agent-ui";
const repository = "https://github.com/stanimirivanov/edge-agent-ui";
const digest = `sha256:${"f".repeat(64)}`;
const revision = "d".repeat(40);
const tag = "v0.1.0";
const contracts = [
  {
    contract: "edgeagent.gateway.browser.research-outcome",
    version: "1.0.0",
    sha256: "834a3eb812d0f631b9a8503a27d34f7268d06e83fd2f6b070adcbd1f61c514f0",
  },
  {
    contract: "edgeagent.gateway.browser.session",
    version: "1.0.0",
    sha256: "bc6ffe4232dbfeda02151dafd5e07aa58cd6313d92142c94a07b1d901bfb2458",
  },
];

function run(...args) {
  return spawnSync(process.execPath, ["tools/release/handoff.mjs", ...args], {
    cwd: new URL("../../", import.meta.url),
    encoding: "utf8",
  });
}

function generate(t, options = {}) {
  const temp = mkdtempSync(join(tmpdir(), "edgeagent-handoff-test-"));
  t.after(() => rmSync(temp, { recursive: true, force: true }));
  const inspection = {
    RepoDigests: options.repoDigests ?? [`${image}@${digest}`],
    Os: "linux",
    Architecture: "amd64",
    Config: {
      Labels: {
        "org.opencontainers.image.source": repository,
        "org.opencontainers.image.revision": options.imageRevision ?? revision,
        "org.opencontainers.image.version": tag,
      },
    },
  };
  const manifestPath = join(temp, "contracts.json");
  const inspectPath = join(temp, "image.json");
  writeFileSync(manifestPath, JSON.stringify(options.contracts ?? contracts));
  writeFileSync(inspectPath, JSON.stringify(inspection));
  return run(
    "handoff",
    options.ref ?? `${image}@${digest}`,
    tag,
    revision,
    inspectPath,
    manifestPath,
  );
}

test("package metadata comes from both verified Browser API pins", () => {
  const result = run("contracts");
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), contracts);
});

test("publish the image digest and its two packaged Browser API pins", (t) => {
  const result = generate(t);
  assert.equal(result.status, 0, result.stderr);
  const handoff = JSON.parse(result.stdout);
  assert.equal(handoff.schemaVersion, 1);
  assert.equal(handoff.component, "edge-agent-ui");
  assert.deepEqual(handoff.image, {
    repository: image,
    digest,
    platform: "linux/amd64",
  });
  assert.deepEqual(handoff.source, { repository, revision, tag });
  assert.deepEqual(handoff.browserApiContracts, contracts);
});

test("refuse a mutable tag or digest from a different image", (t) => {
  for (const options of [{ ref: `${image}:${tag}` }, { repoDigests: [] }]) {
    const result = generate(t, options);
    assert.equal(result.status, 1);
    assert.match(
      result.stderr,
      /immutable image reference|inspected image digest/,
    );
    assert.equal(result.stdout, "");
  }
});

test("refuse missing or mismatched packaged contracts", (t) => {
  for (const packaged of [
    contracts.slice(0, 1),
    [contracts[0], { ...contracts[1], sha256: contracts[0].sha256 }],
  ]) {
    const result = generate(t, { contracts: packaged });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /packaged Browser API contracts/);
    assert.equal(result.stdout, "");
  }
});

test("refuse image labels from different release source", (t) => {
  const result = generate(t, { imageRevision: "e".repeat(40) });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /release source labels/);
  assert.equal(result.stdout, "");
});

test("accept only a three-part stable release tag", () => {
  assert.equal(run("tag", "v0.1.0").status, 0);
  for (const tag of ["latest", "v01.1.0", "v0.1.0-rc.1", "v0.1.0+build"]) {
    assert.equal(run("tag", tag).status, 1, tag);
  }
});
