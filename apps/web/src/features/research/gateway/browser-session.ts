import { Effect } from "effect";
import {
  type BrowserSession,
  endBrowserSession,
  readBrowserSession,
} from "./browser-session.generated";

const unavailable = { status: "unavailable" } satisfies BrowserSession;
const sessionRequestTimeout = "10 seconds";

export function readBrowserSessionEffect() {
  return Effect.tryPromise(readBrowserSession).pipe(
    Effect.timeout(sessionRequestTimeout),
    Effect.catch(() => Effect.succeed(unavailable)),
  );
}

export function endBrowserSessionEffect() {
  return Effect.tryPromise(endBrowserSession).pipe(
    Effect.timeout(sessionRequestTimeout),
    Effect.catch(() => Effect.succeed(false)),
  );
}
