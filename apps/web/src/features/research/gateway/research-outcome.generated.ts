// Generated from Gateway Research outcome v1.0.0 by pnpm generate:browser-client.
// Source: https://github.com/stanimirivanov/edge-agent/blob/a6af2656385047896399eb0188e16edd9d2be400/crates/contracts/browser/research-outcome/1.0.0/openapi.json
// SHA-256: 834a3eb812d0f631b9a8503a27d34f7268d06e83fd2f6b070adcbd1f61c514f0
import { Schema } from "effect";

const RequestId = Schema.String.check(
  Schema.isPattern(/^(?!(?:\.|\.\.)(?![\s\S]))/u).annotate({
    expected: "a string matching the RegExp ^(?!(?:\\.|\\.\\.)(?![\\s\\S]))",
  }),
)
  .check(
    Schema.isMinLength(1).annotate({
      expected: "a value with a length of at least 1",
    }),
  )
  .check(
    Schema.isMaxCodePoints(64).annotate({
      expected: "a string with at most 64 code points",
    }),
  )
  .check(
    Schema.isPattern(/^(?![\s\S]*[^A-Za-z0-9._-])/u).annotate({
      expected: "a string matching the RegExp ^(?![\\s\\S]*[^A-Za-z0-9._-])",
      identifier: "RequestId",
    }),
  );

const Digest = Schema.String.check(
  Schema.isMinCodePoints(64).annotate({
    expected: "a string with at least 64 code points",
  }),
)
  .check(
    Schema.isMaxCodePoints(64).annotate({
      expected: "a string with at most 64 code points",
    }),
  )
  .check(
    Schema.isPattern(/^[0-9a-f]{64}$/u).annotate({
      expected: "a string matching the RegExp ^[0-9a-f]{64}$",
      identifier: "Digest",
    }),
  );

const UnixMilliseconds = Schema.Int.check(
  Schema.isGreaterThanOrEqualTo(0).annotate({
    expected: "a value greater than or equal to 0",
  }),
).check(
  Schema.isLessThanOrEqualTo(9007199254740991).annotate({
    expected: "a value less than or equal to 9007199254740991",
    identifier: "UnixMilliseconds",
  }),
);

const Token = Schema.String.check(
  Schema.isMinLength(1).annotate({
    expected: "a value with a length of at least 1",
  }),
)
  .check(
    Schema.isMaxCodePoints(64).annotate({
      expected: "a string with at most 64 code points",
    }),
  )
  .check(
    Schema.isPattern(/^(?![\s\S]*[^A-Za-z0-9._-])/u).annotate({
      expected: "a string matching the RegExp ^(?![\\s\\S]*[^A-Za-z0-9._-])",
      identifier: "Token",
    }),
  );

const AbstentionOutcome = Schema.Struct({
  status: Schema.Literal("abstained"),
  request_id: RequestId,
  decision_at_ms: UnixMilliseconds,
  reason: Schema.Literals([
    "insufficient_history",
    "future_evidence",
    "stale_evidence",
    "invalid_evidence",
    "unsupported_universe",
    "missing_entitlement",
    "no_eligible_candidate",
  ]),
}).annotate({ identifier: "AbstentionOutcome" });

const ClosedOutcome = Schema.Struct({
  status: Schema.Literals(["expired", "invalidated", "withdrawn", "corrected"]),
  request_id: RequestId,
  effective_at_ms: UnixMilliseconds,
}).annotate({ identifier: "ClosedOutcome" });

const RankedCandidate = Schema.Struct({
  instrument: Token,
  score_ppm: Schema.Int.check(
    Schema.isGreaterThanOrEqualTo(-9007199254740991).annotate({
      expected: "a value greater than or equal to -9007199254740991",
    }),
  ).check(
    Schema.isLessThanOrEqualTo(9007199254740991).annotate({
      expected: "a value less than or equal to 9007199254740991",
    }),
  ),
}).annotate({ identifier: "RankedCandidate" });

const EvidenceReference = Schema.Struct({
  instrument: Token,
  digest: Digest,
  available_at_ms: UnixMilliseconds,
}).annotate({ identifier: "EvidenceReference" });

const ArtifactOutcome = Schema.Struct({
  status: Schema.Literal("artifact"),
  request_id: RequestId,
  artifact_digest: Digest,
  decision_at_ms: UnixMilliseconds,
  expires_at_ms: UnixMilliseconds,
  ranking: Schema.Array(RankedCandidate)
    .check(
      Schema.isMinLength(1).annotate({
        expected: "a value with a length of at least 1",
      }),
    )
    .check(
      Schema.isMaxLength(64).annotate({
        expected: "a value with a length of at most 64",
      }),
    ),
  evidence: Schema.Array(EvidenceReference)
    .check(
      Schema.isMinLength(1).annotate({
        expected: "a value with a length of at least 1",
      }),
    )
    .check(
      Schema.isMaxLength(64).annotate({
        expected: "a value with a length of at most 64",
      }),
    ),
}).annotate({ identifier: "ArtifactOutcome" });

const responses = {
  200: Schema.Union([ArtifactOutcome, AbstentionOutcome], { mode: "oneOf" }),
  202: Schema.Struct({ status: Schema.Literal("pending") }),
  400: Schema.Struct({ status: Schema.Literal("invalid_request") }),
  401: Schema.Struct({ status: Schema.Literal("unauthenticated") }),
  403: Schema.Struct({ status: Schema.Literal("forbidden") }),
  404: Schema.Struct({ status: Schema.Literal("not_observed") }),
  409: Schema.Struct({ status: Schema.Literal("gap") }),
  410: ClosedOutcome,
  503: Schema.Struct({ status: Schema.Literal("unavailable") }),
};
type ResponseSchemas = typeof responses;
export type GatewayOutcome = ResponseSchemas[keyof ResponseSchemas]["Type"];

const isRequestId = Schema.is(RequestId);
const mediaType = "application/json";
const noStore = "no-store";

export async function readResearchOutcome(
  requestId: string,
  signal: AbortSignal,
): Promise<GatewayOutcome> {
  if (!isRequestId(requestId)) return { status: "invalid_request" };

  const url =
    "/browser/v1/research-requests/" +
    encodeURIComponent(requestId) +
    "/outcome";
  const response = await fetch(url, {
    method: "GET",
    mode: "same-origin",
    credentials: "same-origin",
    redirect: "error",
    cache: "no-store",
    headers: { Accept: mediaType },
    signal,
  });
  const status = response.status;
  const contentType = response.headers
    .get("Content-Type")
    ?.split(";", 1)[0]
    ?.trim()
    .toLowerCase();
  const cacheControl = response.headers
    .get("Cache-Control")
    ?.trim()
    .toLowerCase();
  if (
    !Object.hasOwn(responses, status) ||
    contentType !== mediaType ||
    cacheControl !== noStore
  ) {
    return { status: "unavailable" };
  }

  const outcome = Schema.decodeUnknownSync(
    responses[status as keyof ResponseSchemas],
    {
      onExcessProperty: "error",
    },
  )(await response.json());
  if ("request_id" in outcome && outcome.request_id !== requestId) {
    return { status: "unavailable" };
  }

  return outcome;
}
