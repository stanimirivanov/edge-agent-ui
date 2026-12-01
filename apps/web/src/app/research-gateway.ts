import { Layer, ManagedRuntime } from "effect";
import { onCleanup } from "solid-js";
import {
  endBrowserSessionEffect,
  readBrowserSessionEffect,
  readResearchOutcomeEffect,
} from "../features/research";

export function createResearchGateway() {
  const runtime = ManagedRuntime.make(Layer.empty);
  onCleanup(() => void runtime.dispose());
  let pendingSignOut: Promise<boolean> | undefined;

  return {
    readOutcome: (requestId: string, signal: AbortSignal) =>
      runtime.runPromise(readResearchOutcomeEffect(requestId), { signal }),
    readSession: async (signal: AbortSignal) => {
      if (pendingSignOut) await pendingSignOut;
      return runtime.runPromise(readBrowserSessionEffect(), { signal });
    },
    endSession: () => {
      pendingSignOut ??= runtime
        .runPromise(endBrowserSessionEffect())
        .finally(() => {
          pendingSignOut = undefined;
        });
      return pendingSignOut;
    },
  };
}
