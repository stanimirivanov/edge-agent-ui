import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const root = new URL("../../../", import.meta.url);

export function readPinnedContract(vendor, name) {
  const contractDir = new URL(`contracts/${vendor}/`, root);
  const pin = JSON.parse(
    readFileSync(new URL("pin.json", contractDir), "utf8"),
  );
  const release = new URL(`${pin.version}/`, contractDir);
  const manifest = JSON.parse(
    readFileSync(new URL("manifest.json", release), "utf8"),
  );
  const schemaUrl = new URL("openapi.json", release);
  const published = readFileSync(schemaUrl);
  const digest = createHash("sha256").update(published).digest("hex");
  const mismatch = `The vendored ${vendor} contract does not match its pin.`;
  if (
    !/^[0-9a-f]{40}$/.test(pin.commit) ||
    pin.repository !== "https://github.com/stanimirivanov/edge-agent" ||
    pin.directory !== `crates/contracts/browser/${name}/${pin.version}` ||
    pin.contract !== `edgeagent.gateway.browser.${name}` ||
    manifest.contract !== pin.contract ||
    manifest.version !== pin.version ||
    manifest.schema !== "openapi.json" ||
    manifest.sha256 !== pin.sha256 ||
    digest !== pin.sha256
  ) {
    throw new Error(mismatch);
  }

  const schema = JSON.parse(published.toString("utf8"));
  if (schema.info.version !== pin.version) {
    throw new Error(mismatch);
  }
  if (schema.servers.length !== 1 || schema.servers[0].url !== "/") {
    throw new Error(`Expected the ${vendor} contract to be same-origin.`);
  }
  return { pin, schema, schemaUrl };
}
