import { createSignal, onCleanup, Show } from "solid-js";
import type { GatewayOutcome } from "../gateway/research-outcome.generated";
import {
  AbstentionOutcome,
  ClosedOutcome,
  PublishedOutcome,
} from "./GatewayOutcomeDetails";

type ReadOutcome = (
  requestId: string,
  signal: AbortSignal,
) => Promise<GatewayOutcome>;

type OutcomeStatus = Exclude<GatewayOutcome, { request_id: string }>["status"];

const messages = {
  pending: "Outcome pending.",
  invalid_request:
    "Enter a valid Request ID using up to 64 letters, digits, periods, underscores, or hyphens.",
  unauthenticated: "Sign-in required.",
  forbidden: "Access denied.",
  not_observed: "Request not observed.",
  gap: "Research request history has a gap.",
  unavailable: "Research outcome unavailable.",
} satisfies Record<OutcomeStatus, string>;

export function ResearchPage(props: { readOutcome: ReadOutcome }) {
  const [outcome, setOutcome] = createSignal<GatewayOutcome | "reading">();
  let currentRead: AbortController | undefined;
  onCleanup(() => currentRead?.abort());

  const details = () => {
    const result = outcome();
    if (result && result !== "reading" && "request_id" in result) return result;
  };

  const status = () => {
    const result = outcome();
    if (result === "reading") return "Reading Research outcome…";
    if (result && !("request_id" in result)) return messages[result.status];
  };

  const invalidRequest = () => {
    const result = outcome();
    return (
      result && result !== "reading" && result.status === "invalid_request"
    );
  };

  async function submit(
    event: SubmitEvent & { currentTarget: HTMLFormElement },
  ) {
    event.preventDefault();
    const requestId = new FormData(event.currentTarget).get("request-id");
    if (typeof requestId !== "string") return;

    currentRead?.abort();
    const read = new AbortController();
    currentRead = read;
    setOutcome("reading");

    try {
      const result = await props.readOutcome(requestId, read.signal);
      if (!read.signal.aborted) setOutcome(result);
    } catch {
      if (!read.signal.aborted) setOutcome({ status: "unavailable" });
    } finally {
      if (currentRead === read) currentRead = undefined;
    }
  }

  return (
    <>
      <h1>Research</h1>
      <form class="research-lookup" onSubmit={(event) => void submit(event)}>
        <label for="research-request-id">Request ID</label>
        <div>
          <input
            id="research-request-id"
            name="request-id"
            autocomplete="off"
            autocapitalize="off"
            spellcheck={false}
            aria-invalid={invalidRequest() || undefined}
            aria-describedby={invalidRequest() ? "research-status" : undefined}
          />
          <button type="submit">Read outcome</button>
        </div>
      </form>
      <div
        id="research-status"
        class="research-lookup-status"
        role="status"
        aria-atomic="true"
      >
        {status()}
        <Show when={details()}>
          <span class="sr-only">Research outcome loaded.</span>
        </Show>
      </div>
      <Show when={details()} keyed>
        {(result) => {
          if (result.status === "artifact")
            return <PublishedOutcome outcome={result} />;
          if (result.status === "abstained")
            return <AbstentionOutcome outcome={result} />;
          return <ClosedOutcome outcome={result} />;
        }}
      </Show>
    </>
  );
}
