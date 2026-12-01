// Generated from Gateway Browser Session v1.0.0 by pnpm generate:browser-client.
// Source: https://github.com/stanimirivanov/edge-agent/blob/be32ca84320c6b5365dd8bbcc0696768b6481aed/crates/contracts/browser/session/1.0.0/openapi.json
// SHA-256: bc6ffe4232dbfeda02151dafd5e07aa58cd6313d92142c94a07b1d901bfb2458
import { Schema } from "effect";
import {
  gatewayRequest,
  hasGatewayJson,
  hasNoStore,
} from "./browser-transport";

const Authenticated = Schema.Struct({
  status: Schema.Literal("authenticated"),
}).annotate({ identifier: "Authenticated" });

const InvalidRequest = Schema.Struct({
  status: Schema.Literal("invalid_request"),
}).annotate({ identifier: "InvalidRequest" });

const SignInRequired = Schema.Struct({
  status: Schema.Literal("sign_in_required"),
}).annotate({ identifier: "SignInRequired" });

const AccessDenied = Schema.Struct({
  status: Schema.Literal("access_denied"),
}).annotate({ identifier: "AccessDenied" });

const Unavailable = Schema.Struct({
  status: Schema.Literal("unavailable"),
}).annotate({ identifier: "Unavailable" });

export const browserSignInPath = "/browser/v1/session/sign-in";

const responses = {
  200: Authenticated,
  400: InvalidRequest,
  401: SignInRequired,
  403: AccessDenied,
  503: Unavailable,
};
type ResponseSchemas = typeof responses;
export type BrowserSession = ResponseSchemas[keyof ResponseSchemas]["Type"];
const noStore = "no-store";

export async function readBrowserSession(
  signal: AbortSignal,
): Promise<BrowserSession> {
  const response = await gatewayRequest("/browser/v1/session", "GET", signal);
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
  const response = await gatewayRequest(
    "/browser/v1/session/sign-out",
    "POST",
    signal,
  );
  return (
    response.status === 204 &&
    hasNoStore(response, noStore) &&
    (await response.text()) === ""
  );
}
