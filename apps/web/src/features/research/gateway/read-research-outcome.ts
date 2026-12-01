import { Effect } from "effect";
import {
  type GatewayOutcome,
  readResearchOutcome,
} from "./research-outcome.generated";

const unavailable = { status: "unavailable" } satisfies GatewayOutcome;

export function readResearchOutcomeEffect(requestId: string) {
  return Effect.tryPromise((signal) =>
    readResearchOutcome(requestId, signal),
  ).pipe(Effect.catch(() => Effect.succeed(unavailable)));
}
