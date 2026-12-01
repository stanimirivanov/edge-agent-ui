import { For, type ParentProps } from "solid-js";
import type { GatewayOutcome } from "../gateway/research-outcome.generated";

function OutcomeTime(props: { milliseconds: number }) {
  const time = new Date(props.milliseconds);
  if (!Number.isFinite(time.getTime())) {
    return <span>{props.milliseconds} ms since Unix epoch</span>;
  }
  const timestamp = time.toISOString();
  return (
    <time dateTime={timestamp}>
      {timestamp.replace("T", " ").replace("Z", " UTC")}
    </time>
  );
}

export function PublishedOutcome(props: {
  outcome: Extract<GatewayOutcome, { status: "artifact" }>;
}) {
  const outcome = props.outcome;
  return (
    <OutcomeCard title="Published artifact" requestId={outcome.request_id}>
      <dl class="research-facts">
        <div>
          <dt>Artifact digest</dt>
          <dd>
            <code>{outcome.artifact_digest}</code>
          </dd>
        </div>
        <div>
          <dt>Decision cutoff</dt>
          <dd>
            <OutcomeTime milliseconds={outcome.decision_at_ms} />
          </dd>
        </div>
        <div>
          <dt>Expiry bound</dt>
          <dd>
            <OutcomeTime milliseconds={outcome.expires_at_ms} />
          </dd>
        </div>
      </dl>
      <section class="research-references">
        <h3 id="ranking">Ranking</h3>
        <table aria-labelledby="ranking">
          <thead>
            <tr>
              <th scope="col">Rank</th>
              <th scope="col">Instrument</th>
              <th scope="col">Score (ppm)</th>
            </tr>
          </thead>
          <tbody>
            <For each={outcome.ranking}>
              {(candidate, index) => (
                <tr>
                  <td>{index() + 1}</td>
                  <td>{candidate.instrument}</td>
                  <td>{candidate.score_ppm}</td>
                </tr>
              )}
            </For>
          </tbody>
        </table>
      </section>
      <section class="research-references">
        <h3>Evidence references</h3>
        <ul>
          <For each={outcome.evidence}>
            {(reference) => (
              <li>
                <dl>
                  <div>
                    <dt>Instrument</dt>
                    <dd>{reference.instrument}</dd>
                  </div>
                  <div>
                    <dt>Evidence digest</dt>
                    <dd>
                      <code>{reference.digest}</code>
                    </dd>
                  </div>
                  <div>
                    <dt>Available at</dt>
                    <dd>
                      <OutcomeTime milliseconds={reference.available_at_ms} />
                    </dd>
                  </div>
                </dl>
              </li>
            )}
          </For>
        </ul>
      </section>
    </OutcomeCard>
  );
}

function OutcomeCard(
  props: ParentProps<{
    title: string;
    requestId: string;
    tone?: "closed" | "abstained";
  }>,
) {
  return (
    <article
      class="research-outcome research-gateway-outcome"
      classList={{
        "research-expired": props.tone === "closed",
        "research-abstention": props.tone === "abstained",
      }}
      aria-label="Research outcome"
    >
      <header class="research-outcome-header">
        <div>
          <p class="research-request">Request {props.requestId}</p>
          <h2>{props.title}</h2>
        </div>
      </header>
      {props.children}
    </article>
  );
}

type Closed = Extract<GatewayOutcome, { effective_at_ms: number }>;

const lifecycleLabels = {
  expired: "Expired artifact",
  invalidated: "Invalidated artifact",
  withdrawn: "Withdrawn artifact",
  corrected: "Corrected artifact",
} satisfies Record<Closed["status"], string>;

export function ClosedOutcome(props: { outcome: Closed }) {
  return (
    <OutcomeCard
      title={lifecycleLabels[props.outcome.status]}
      requestId={props.outcome.request_id}
      tone="closed"
    >
      <dl class="research-facts">
        <div>
          <dt>Effective at</dt>
          <dd>
            <OutcomeTime milliseconds={props.outcome.effective_at_ms} />
          </dd>
        </div>
      </dl>
    </OutcomeCard>
  );
}

type Abstention = Extract<GatewayOutcome, { status: "abstained" }>;

const reasonLabels = {
  insufficient_history: "Insufficient history",
  future_evidence: "Future evidence",
  stale_evidence: "Stale evidence",
  invalid_evidence: "Invalid evidence",
  unsupported_universe: "Unsupported universe",
  missing_entitlement: "Missing entitlement",
  no_eligible_candidate: "No eligible candidate",
} satisfies Record<Abstention["reason"], string>;

export function AbstentionOutcome(props: { outcome: Abstention }) {
  return (
    <OutcomeCard
      title="Abstention"
      requestId={props.outcome.request_id}
      tone="abstained"
    >
      <dl class="research-facts">
        <div>
          <dt>Reason</dt>
          <dd>{reasonLabels[props.outcome.reason]}</dd>
        </div>
        <div>
          <dt>Decision cutoff</dt>
          <dd>
            <OutcomeTime milliseconds={props.outcome.decision_at_ms} />
          </dd>
        </div>
      </dl>
    </OutcomeCard>
  );
}
