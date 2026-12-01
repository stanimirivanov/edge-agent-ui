import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { SchemaRepresentation } from "effect";

const root = new URL("../../../", import.meta.url);
const gatewayDir = "apps/web/src/features/research/gateway";
const mediaType = "application/json";
const mode = process.argv[2];
if (!["--write", "--check"].includes(mode) || process.argv.length !== 3) {
  throw new Error("Specify --write or --check.");
}

generateResearchClient();
generateSessionClient();

function readPinnedContract(vendor, name) {
  const contractDir = new URL(`contracts/${vendor}/`, root);
  const pin = JSON.parse(
    readFileSync(new URL("pin.json", contractDir), "utf8"),
  );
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
    pin.directory !== `crates/contracts/browser/${name}/${pin.version}` ||
    pin.contract !== `edgeagent.gateway.browser.${name}` ||
    manifest.contract !== pin.contract ||
    manifest.version !== pin.version ||
    manifest.schema !== "openapi.json" ||
    manifest.sha256 !== pin.sha256 ||
    digest !== pin.sha256 ||
    schema.info.version !== pin.version
  ) {
    throw new Error(`The vendored ${vendor} contract does not match its pin.`);
  }
  if (schema.servers.length !== 1 || schema.servers[0].url !== "/") {
    throw new Error(`Expected the ${vendor} contract to be same-origin.`);
  }
  return {
    pin,
    schema,
    noStore: schema.components.headers.NoStore.schema.const,
  };
}

function generateResearchClient() {
  const { pin, schema, noStore } = readPinnedContract(
    "research-outcome",
    "research-outcome",
  );
  const [[path, methods]] = Object.entries(schema.paths);
  const [[method, operation]] = Object.entries(methods);
  const [parameter] = operation.parameters;
  if (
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

  const responses = Object.entries(operation.responses);
  const {
    codes: [requestId, ...responseBodies],
    references,
  } = compileSchemas(
    [
      parameter.schema,
      ...responses.map(([, response]) => response.content[mediaType].schema),
    ],
    schema.components.schemas,
    translateStringExclusions,
  );
  const [prefix, suffix] = path.split("{request_id}");
  const source = `${provenance("Gateway Research outcome", pin)}
import { Schema } from "effect";
import { gatewayRequest, hasGatewayJson } from "./browser-transport";

${references}

const responses = {
${responses.map(([status], index) => `  ${status}: ${responseBodies[index].runtime},`).join("\n")}
};
type ResponseSchemas = typeof responses;
export type GatewayOutcome = ResponseSchemas[keyof ResponseSchemas]["Type"];

const isRequestId = Schema.is(${requestId.runtime});
const noStore = ${JSON.stringify(noStore)};

export async function readResearchOutcome(
  requestId: string,
  signal: AbortSignal,
): Promise<GatewayOutcome> {
  if (!isRequestId(requestId)) return { status: "invalid_request" };

  const url = ${JSON.stringify(prefix)} + encodeURIComponent(requestId) + ${JSON.stringify(suffix)};
  const response = await gatewayRequest(url, ${JSON.stringify(method.toUpperCase())}, signal);
  const status = response.status;
  if (!Object.hasOwn(responses, status) || !hasGatewayJson(response, noStore)) {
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
  syncClient("research-outcome", source);
}

function generateSessionClient() {
  const { pin, schema, noStore } = readPinnedContract(
    "browser-session",
    "session",
  );
  const { path, operation } = findSessionOperation(
    schema,
    "get",
    "readBrowserSession",
  );
  const { path: signInPath } = findSessionOperation(
    schema,
    "get",
    "startBrowserSignIn",
  );
  const { path: signOutPath, operation: signOut } = findSessionOperation(
    schema,
    "post",
    "endBrowserSession",
  );
  if (
    signOut.responses[204]?.content !== undefined ||
    signOut.responses[204]?.headers["Cache-Control"].$ref !==
      "#/components/headers/NoStore"
  ) {
    throw new Error("Expected an empty, no-store 204 to confirm sign-out.");
  }
  const responses = Object.entries(operation.responses);
  const { codes, references } = compileSchemas(
    responses.map(([, response]) => response.content[mediaType].schema),
    schema.components.schemas,
  );
  const source = `${provenance("Gateway Browser Session", pin)}
import { Schema } from "effect";
import { gatewayRequest, hasGatewayJson, hasNoStore } from "./browser-transport";

${references}

export const browserSignInPath = ${JSON.stringify(signInPath)};

const responses = {
${responses.map(([status], index) => `  ${status}: ${codes[index].runtime},`).join("\n")}
};
type ResponseSchemas = typeof responses;
export type BrowserSession = ResponseSchemas[keyof ResponseSchemas]["Type"];
const noStore = ${JSON.stringify(noStore)};

export async function readBrowserSession(signal: AbortSignal): Promise<BrowserSession> {
  const response = await gatewayRequest(${JSON.stringify(path)}, "GET", signal);
  const status = response.status;
  if (!Object.hasOwn(responses, status) || !hasGatewayJson(response, noStore)) {
    return { status: "unavailable" };
  }

  return Schema.decodeUnknownSync(responses[status as keyof ResponseSchemas], {
    onExcessProperty: "error",
  })(await response.json());
}

export async function endBrowserSession(signal: AbortSignal): Promise<boolean> {
  // The browser supplies its Origin on this same-origin POST.
  const response = await gatewayRequest(${JSON.stringify(signOutPath)}, "POST", signal);
  return response.status === 204 && hasNoStore(response, noStore) && (await response.text()) === "";
}
`;
  syncClient("browser-session", source);
}

function findSessionOperation(schema, method, operationId) {
  const matches = Object.entries(schema.paths).filter(
    ([, methods]) => methods[method]?.operationId === operationId,
  );
  const [[path, methods] = []] = matches;
  if (
    matches.length !== 1 ||
    !/^\/browser\/v[0-9]+\/session(?:\/[a-z-]+)?$/.test(path)
  ) {
    throw new Error(`Expected a same-origin ${operationId} operation.`);
  }
  return { path, operation: methods[method] };
}

function compileSchemas(schemas, definitions, onEnter) {
  const document = { dialect: "draft-2020-12", schemas, definitions };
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
        { patterns: "apply", onEnter },
      ).map((codec) => codec.ast),
    ),
  );
  if (
    code.artifacts.length > 0 ||
    Object.keys(code.references.recursives).length > 0
  ) {
    throw new Error("Expected inline, non-recursive browser response schemas.");
  }

  return {
    codes: code.codes,
    references: code.references.nonRecursives
      .map(({ $ref, code: ref }) => `const ${$ref} = ${ref.runtime};`)
      .join("\n\n"),
  };
}

function provenance(name, pin) {
  return `// Generated from ${name} v${pin.version} by pnpm generate:browser-client.
// Source: ${pin.repository}/blob/${pin.commit}/${pin.directory}/openapi.json
// SHA-256: ${pin.sha256}`;
}

function syncClient(name, source) {
  const targetPath = `${gatewayDir}/${name}.generated.ts`;
  const target = new URL(targetPath, root);
  const formatted = spawnSync(
    "pnpm",
    ["exec", "biome", "check", "--write", `--stdin-file-path=${targetPath}`],
    { cwd: root, input: source, encoding: "utf8" },
  );
  if (formatted.status !== 0) {
    throw new Error(`Could not format the generated ${name} client.`, {
      cause: formatted.error ?? formatted.stderr,
    });
  }

  if (mode === "--write") {
    writeFileSync(target, formatted.stdout);
  } else if (readFileSync(target, "utf8") !== formatted.stdout) {
    throw new Error(
      `Generated ${name} client changed. Run pnpm generate:browser-client.`,
    );
  }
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
