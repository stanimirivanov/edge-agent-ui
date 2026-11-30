import { For, type ParentProps, Show } from "solid-js";
import type { ResearchExample } from "../model/example";

type PreviewProps = {
  examples: readonly ResearchExample[];
  example: ResearchExample;
  onSelect: (id: ResearchExample["id"]) => void;
};

const timeFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  timeZoneName: "short",
  hourCycle: "h23",
});

function Timestamp(props: { value: string }) {
  return (
    <time dateTime={props.value}>
      {timeFormat.format(new Date(props.value))}
    </time>
  );
}

function Fact(props: ParentProps<{ label: string }>) {
  return (
    <div>
      <dt>{props.label}</dt>
      <dd>{props.children}</dd>
    </div>
  );
}

function ResearchOutcome(props: { example: ResearchExample }) {
  const example = props.example;
  const outcome = example.outcome;
  const artifact = outcome.kind === "artifact" ? outcome.artifact : undefined;
  const expires =
    outcome.kind === "artifact" && outcome.lifecycle.kind === "expired"
      ? outcome.lifecycle.at
      : undefined;
  return (
    <article
      id="research-result"
      class="research-outcome"
      classList={{
        "research-expired": expires !== undefined,
        "research-abstention": outcome.kind === "abstention",
      }}
      aria-label="Research outcome"
    >
      <header class="research-outcome-header">
        <div>
          <p class="research-request">Request {example.request.id}</p>
          <h2>{example.label}</h2>
        </div>
        <div class="research-instrument">
          <strong>{example.request.symbol}</strong>
          <span>{example.request.company}</span>
        </div>
      </header>
      <p class="research-finding">
        {outcome.kind === "artifact"
          ? outcome.artifact.finding
          : outcome.detail}
      </p>
      <dl class="research-facts">
        {artifact && <Fact label="Research artifact">{artifact.id}</Fact>}
        {outcome.kind === "abstention" && (
          <Fact label="Reason">{outcome.reason}</Fact>
        )}
        <Fact label="Decision cutoff">
          <Timestamp value={example.request.cutoff} />
        </Fact>
        {artifact && (
          <Fact label="Published at">
            <Timestamp value={artifact.publishedAt} />
          </Fact>
        )}
        {expires && (
          <Fact label="Expired at">
            <Timestamp value={expires} />
          </Fact>
        )}
      </dl>
      <details class="research-evidence">
        <summary>Evidence source</summary>
        <dl class="research-facts">
          <Fact label="Dataset">{example.evidence.name}</Fact>
          <Fact label="Evidence reference">{example.evidence.reference}</Fact>
          <Fact label="Available at">
            <Timestamp value={example.evidence.availableAt} />
          </Fact>
          <Fact label="Coverage">{example.evidence.coverage}</Fact>
        </dl>
      </details>
    </article>
  );
}

export function ResearchPreview(props: PreviewProps) {
  return (
    <>
      <h1>Research</h1>
      <div class="research-layout">
        <section
          class="research-samples"
          aria-labelledby="research-samples-heading"
        >
          <h2 id="research-samples-heading">Sample outcomes</h2>
          <ul>
            <For each={props.examples}>
              {(example) => (
                <li>
                  <button
                    type="button"
                    aria-controls="research-result"
                    aria-pressed={props.example.id === example.id}
                    onClick={() => props.onSelect(example.id)}
                  >
                    <span>{example.label}</span>
                    <span>
                      {example.request.symbol} · {example.request.company}
                    </span>
                  </button>
                </li>
              )}
            </For>
          </ul>
        </section>
        <Show when={props.example} keyed>
          {(example) => <ResearchOutcome example={example} />}
        </Show>
      </div>
    </>
  );
}
