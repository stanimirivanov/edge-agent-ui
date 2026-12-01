import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { SchemaRepresentation } from "effect";

const root = new URL("../../../", import.meta.url);
const contractDir = new URL("contracts/research-outcome/", root);
const targetPath =
  "apps/web/src/features/research/gateway/research-outcome.generated.ts";
const target = new URL(targetPath, root);
const mode = process.argv[2];
if (!["--write", "--check"].includes(mode) || process.argv.length !== 3) {
  throw new Error("Specify --write or --check.");
}

const pin = JSON.parse(readFileSync(new URL("pin.json", contractDir), "utf8"));
const release = new URL(`${pin.version}/`, contractDir);
const manifest = JSON.parse(
  readFileSync(new URL("manifest.json", release), "utf8"),
);
const published = readFileSync(new URL("openapi.json", release));
const digest = createHash("sha256").update(published).digest("hex");
const schema = JSON.parse(published.toString("utf8"));
if (
  !/^[0-9a-f]{40}$/.test(pin.commit) ||
  pin.repository !== "https://github.com/stanimirivanov/edge-agent" ||
  pin.directory !==
    `crates/contracts/browser/research-outcome/${pin.version}` ||
  pin.contract !== "edgeagent.gateway.browser.research-outcome" ||
  manifest.contract !== pin.contract ||
  manifest.version !== pin.version ||
  manifest.schema !== "openapi.json" ||
  manifest.sha256 !== pin.sha256 ||
  digest !== pin.sha256 ||
  schema.info.version !== pin.version
) {
  throw new Error("The vendored Research contract does not match its pin.");
}

const [[path, methods]] = Object.entries(schema.paths);
const [[method, operation]] = Object.entries(methods);
const [parameter] = operation.parameters;
if (
  schema.servers.length !== 1 ||
  schema.servers[0].url !== "/" ||
  Object.keys(schema.paths).length !== 1 ||
  Object.keys(methods).length !== 1 ||
  !/^\/browser\/v[0-9]+\/research-requests\/\{request_id\}\/outcome$/.test(
    path,
  ) ||
  method !== "get" ||
  operation.operationId !== "readResearchOutcome" ||
  operation.parameters.length !== 1 ||
  parameter.name !== "request_id" ||
  parameter.in !== "path" ||
  parameter.required !== true
) {
  throw new Error("Expected one same-origin Research outcome GET.");
}

const mediaType = "application/json";
const responses = Object.entries(operation.responses);
const document = {
  dialect: "draft-2020-12",
  schemas: [
    parameter.schema,
    ...responses.map(([, response]) => response.content[mediaType].schema),
  ],
  definitions: schema.components.schemas,
};
const code = SchemaRepresentation.toCodeDocument(
  SchemaRepresentation.toRepresentations(
    SchemaRepresentation.fromJsonSchemaMultiDocument(
      JSON.parse(
        JSON.stringify(document, (key, value) =>
          key === "$ref"
            ? value.replace("#/components/schemas/", "#/$defs/")
            : key === "description"
              ? undefined
              : value,
        ),
      ),
      { patterns: "apply", onEnter: translateStringExclusions },
    ).map((codec) => codec.ast),
  ),
);
if (
  code.artifacts.length > 0 ||
  Object.keys(code.references.recursives).length > 0
) {
  throw new Error("Expected inline, non-recursive Research response schemas.");
}

const references = code.references.nonRecursives.map(
  ({ $ref, code: ref }) => `const ${$ref} = ${ref.runtime};`,
);
const [requestId, ...responseBodies] = code.codes;
const noStore = schema.components.headers.NoStore.schema.const;
const [prefix, suffix] = path.split("{request_id}");
const source = `// Generated from Gateway Research outcome v${pin.version} by pnpm generate:browser-client.
// Source: ${pin.repository}/blob/${pin.commit}/${pin.directory}/openapi.json
// SHA-256: ${digest}
import { Schema } from "effect";

${references.join("\n\n")}

const responses = {
${responses.map(([status], index) => `  ${status}: ${responseBodies[index].runtime},`).join("\n")}
};
type ResponseSchemas = typeof responses;
export type GatewayOutcome = ResponseSchemas[keyof ResponseSchemas]["Type"];

const isRequestId = Schema.is(${requestId.runtime});
const mediaType = ${JSON.stringify(mediaType)};
const noStore = ${JSON.stringify(noStore)};

export async function readResearchOutcome(
  requestId: string,
  signal: AbortSignal,
): Promise<GatewayOutcome> {
  if (!isRequestId(requestId)) return { status: "invalid_request" };

  const url = ${JSON.stringify(prefix)} + encodeURIComponent(requestId) + ${JSON.stringify(suffix)};
  const response = await fetch(url, {
    method: ${JSON.stringify(method.toUpperCase())},
    mode: "same-origin",
    credentials: "same-origin",
    redirect: "error",
    cache: "no-store",
    headers: { Accept: mediaType },
    signal,
  });
  const status = response.status;
  const contentType = response.headers.get("Content-Type")?.split(";", 1)[0]?.trim().toLowerCase();
  const cacheControl = response.headers.get("Cache-Control")?.trim().toLowerCase();
  if (!Object.hasOwn(responses, status) || contentType !== mediaType || cacheControl !== noStore) {
    return { status: "unavailable" };
  }

  const outcome = Schema.decodeUnknownSync(responses[status as keyof ResponseSchemas], {
    onExcessProperty: "error",
  })(await response.json());
  if ("request_id" in outcome && outcome.request_id !== requestId) {
    return { status: "unavailable" };
  }

  return outcome;
}
`;

const formatted = spawnSync(
  "pnpm",
  ["exec", "biome", "check", "--write", `--stdin-file-path=${targetPath}`],
  { cwd: root, input: source, encoding: "utf8" },
);
if (formatted.status !== 0) {
  throw new Error("Could not format the generated Research client.", {
    cause: formatted.error ?? formatted.stderr,
  });
}

if (mode === "--write") {
  writeFileSync(target, formatted.stdout);
} else if (readFileSync(target, "utf8") !== formatted.stdout) {
  throw new Error(
    "Generated Research client changed. Run pnpm generate:browser-client.",
  );
}

// The pinned Effect importer does not support JSON Schema's `not` keyword.
// Preserve the two string exclusions in this contract as equivalent patterns.
function translateStringExclusions(schema) {
  if (!schema.not) return schema;
  const { not, ...rest } = schema;
  if (Object.keys(not).length !== 1 || rest.pattern !== undefined) {
    throw new Error("Unsupported negated Research schema constraint.");
  }

  if (typeof not.pattern === "string" && rest.type === "string") {
    return { ...rest, pattern: `^(?![\\s\\S]*${not.pattern})` };
  }

  if (
    rest.allOf?.length === 1 &&
    rest.allOf[0].$ref === "#/$defs/Token" &&
    Array.isArray(not.enum) &&
    not.enum.every((value) => typeof value === "string")
  ) {
    const excluded = not.enum.map(RegExp.escape).join("|");
    return {
      ...rest,
      type: "string",
      pattern: `^(?!(?:${excluded})(?![\\s\\S]))`,
    };
  }

  throw new Error("Unsupported negated Research schema constraint.");
}
