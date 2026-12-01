import { Show } from "solid-js";
import type { GatewayOutcome } from "../gateway/research-outcome.generated";
import {
  AbstentionOutcome,
  ClosedOutcome,
  PublishedOutcome,
} from "./GatewayOutcomeDetails";

type OutcomeStatus = Exclude<GatewayOutcome, { request_id: string }>["status"];

const sessionMessages = {
  checking: "Checking browser session…",
  authenticated: "",
  sign_in_required: "Sign-in required.",
  access_denied: "Access denied.",
  unavailable: "Browser session unavailable.",
  signing_out: "Signing out…",
  sign_out_failed: "Could not sign out. Try again.",
};
export type ResearchSessionStatus = keyof typeof sessionMessages;

const messages = {
  pending: "Outcome pending.",
  invalid_request: "Copy the Request ID exactly as provided and try again.",
  unauthenticated: "Sign-in required.",
  forbidden: "Access denied.",
  not_observed: "Request not observed.",
  gap: "Research request history has a gap.",
  unavailable: "Research outcome unavailable.",
} satisfies Record<OutcomeStatus, string>;

export function ResearchPage(props: {
  outcome: GatewayOutcome | "reading" | undefined;
  readOutcome: (requestId: string) => void;
  session: ResearchSessionStatus;
  signInPath: string;
  signOut: () => void;
}) {
  const details = () => {
    const result = props.outcome;
    if (result && result !== "reading" && "request_id" in result) return result;
  };

  const status = () => {
    const result = props.outcome;
    if (result === "reading") return "Reading Research outcome…";
    if (result && !("request_id" in result)) return messages[result.status];
  };

  const invalidRequest = () => {
    const result = props.outcome;
    return (
      result && result !== "reading" && result.status === "invalid_request"
    );
  };

  function submit(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
    event.preventDefault();
    const requestId = new FormData(event.currentTarget).get("request-id");
    if (typeof requestId === "string") props.readOutcome(requestId);
  }

  return (
    <>
      <h1>Research</h1>
      <div class="research-session">
        <p role="status" aria-label="Browser session" aria-atomic="true">
          {sessionMessages[props.session]}
        </p>
        <Show when={props.session === "sign_in_required"}>
          <a href={props.signInPath}>Sign in</a>
        </Show>
        <Show
          when={
            props.session === "authenticated" ||
            props.session === "access_denied" ||
            props.session === "signing_out" ||
            props.session === "sign_out_failed"
          }
        >
          <button
            type="button"
            onClick={props.signOut}
            disabled={props.session === "signing_out"}
          >
            Sign out of EdgeAgent
          </button>
        </Show>
      </div>
      <form class="research-lookup" onSubmit={submit}>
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
          <button type="submit" disabled={props.session !== "authenticated"}>
            Read outcome
          </button>
        </div>
      </form>
      <div
        id="research-status"
        class="research-lookup-status"
        role="status"
        aria-label="Research lookup"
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
