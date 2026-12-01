import { Layer, ManagedRuntime } from "effect";
import { onCleanup } from "solid-js";
import { readResearchOutcomeEffect } from "../features/research";

export function createResearchReader() {
  const runtime = ManagedRuntime.make(Layer.empty);
  onCleanup(() => void runtime.dispose());

  return (requestId: string, signal: AbortSignal) =>
    runtime.runPromise(readResearchOutcomeEffect(requestId), { signal });
}
