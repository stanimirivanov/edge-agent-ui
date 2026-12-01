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

  return {
    readOutcome: (requestId: string, signal: AbortSignal) =>
      runtime.runPromise(readResearchOutcomeEffect(requestId), { signal }),
    readSession: (signal: AbortSignal) =>
      runtime.runPromise(readBrowserSessionEffect(), { signal }),
    endSession: () => runtime.runPromise(endBrowserSessionEffect()),
  };
}
