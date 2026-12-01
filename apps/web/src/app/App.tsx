import { A, Route, Router, useSearchParams } from "@solidjs/router";
import { type ParentProps, Show } from "solid-js";
import {
  makeResearchExamples,
  ResearchPage,
  ResearchPreview,
} from "../features/research";
import { createResearchReader } from "./research-reader";

const previewResearch = import.meta.env.MODE === "research-fixtures";

function FixtureResearchPage() {
  const examples = makeResearchExamples();
  const [params, setParams] = useSearchParams();
  const example = () =>
    examples.find((example) => example.id === params.sample) ?? examples[0];
  return (
    <ResearchPreview
      examples={examples}
      example={example()}
      onSelect={(id) => setParams({ sample: id }, { scroll: false })}
    />
  );
}

function Shell(props: ParentProps) {
  return (
    <div class="shell">
      <a class="skip-link sr-only focus:not-sr-only" href="#workspace">
        Skip to content
      </a>
      <header class="sidebar">
        <span class="wordmark">EdgeAgent</span>
        <nav aria-label="Workspaces">
          <A href="/" end>
            Overview
          </A>
          <A href="/research">Research</A>
        </nav>
      </header>
      <main id="workspace" tabIndex={-1}>
        <Show when={previewResearch}>
          <p class="connection connection-preview" role="status">
            Synthetic research preview
          </p>
        </Show>
        {props.children}
      </main>
    </div>
  );
}

function OverviewPage() {
  return (
    <>
      <h1>Overview</h1>
      <p>Open Research to see what’s available in this workspace.</p>
    </>
  );
}

function UnknownPage() {
  return (
    <>
      <h1>Page unavailable</h1>
      <A href="/">Return to Overview</A>
    </>
  );
}

function setupGatewayResearchPage() {
  const readOutcome = createResearchReader();
  return () => <ResearchPage readOutcome={readOutcome} />;
}

export function App() {
  const ResearchRoute = previewResearch
    ? FixtureResearchPage
    : setupGatewayResearchPage();

  return (
    <Router root={Shell} explicitLinks>
      <Route path="/" component={OverviewPage} />
      <Route path="/research" component={ResearchRoute} />
      <Route path="*unmatched" component={UnknownPage} />
    </Router>
  );
}
