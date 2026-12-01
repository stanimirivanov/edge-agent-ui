import { readFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import { readPinnedContract } from "../../apps/web/tools/browser-contract-pin.mjs";

const component = "edge-agent-ui";
const repository = `https://github.com/stanimirivanov/${component}`;
const imageRepository = `ghcr.io/stanimirivanov/${component}`;
const version = /^v(?:0|[1-9][0-9]*)\.(?:0|[1-9][0-9]*)\.(?:0|[1-9][0-9]*)$/;

function pinnedContracts() {
  return [
    readPinnedContract("research-outcome", "research-outcome").pin,
    readPinnedContract("browser-session", "session").pin,
  ].map(({ contract, version, sha256 }) => ({ contract, version, sha256 }));
}

function handoff(ref, tag, revision, inspectionPath, contractsPath) {
  const [name, digest, ...extra] = ref.split("@");
  if (
    name !== imageRepository ||
    !/^sha256:[0-9a-f]{64}$/.test(digest) ||
    extra.length > 0
  ) {
    throw new Error(
      "Expected an immutable image reference from the UI registry.",
    );
  }
  if (!version.test(tag) || !/^[0-9a-f]{40}$/.test(revision)) {
    throw new Error("Expected a release tag and source commit.");
  }
  const image = JSON.parse(readFileSync(inspectionPath, "utf8"));
  if (!image.RepoDigests?.includes(ref)) {
    throw new Error("The inspected image digest does not match the release.");
  }
  if (image.Os !== "linux" || image.Architecture !== "amd64") {
    throw new Error("Expected the linux/amd64 release image.");
  }
  const labels = image.Config.Labels;
  if (
    labels?.["org.opencontainers.image.source"] !== repository ||
    labels["org.opencontainers.image.revision"] !== revision ||
    labels["org.opencontainers.image.version"] !== tag
  ) {
    throw new Error(
      "The image release source labels do not match the tag and commit.",
    );
  }
  const browserApiContracts = JSON.parse(readFileSync(contractsPath, "utf8"));
  if (!isDeepStrictEqual(browserApiContracts, pinnedContracts())) {
    throw new Error(
      "The packaged Browser API contracts do not match the source pins.",
    );
  }
  return {
    schemaVersion: 1,
    component,
    source: { repository, revision, tag },
    image: { repository: imageRepository, digest, platform: "linux/amd64" },
    browserApiContracts,
    runtime: {
      httpPort: 8080,
      healthPath: "/healthz",
      runAsUser: 10001,
      runAsGroup: 10001,
      readOnlyRootFilesystem: true,
      writableTmpPath: "/tmp",
      gatewayPathPrefix: "/browser/",
    },
  };
}

try {
  const [command, ...args] = process.argv.slice(2);
  if (command === "tag" && args.length === 1 && version.test(args[0])) {
    process.exitCode = 0;
  } else if (command === "contracts" && args.length === 0) {
    console.log(JSON.stringify(pinnedContracts(), null, 2));
  } else if (command === "handoff" && args.length === 5) {
    console.log(JSON.stringify(handoff(...args), null, 2));
  } else {
    throw new Error(
      "Usage: handoff.mjs tag vX.Y.Z | contracts | handoff <image@digest> <tag> <revision> <image-inspection.json> <packaged-contracts.json>",
    );
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
