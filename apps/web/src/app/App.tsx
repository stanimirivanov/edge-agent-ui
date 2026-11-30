import { A, Route, Router } from "@solidjs/router";
import type { ParentProps } from "solid-js";
import { ResearchPage } from "../features/research";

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
        <p class="connection" role="status">
          Gateway unavailable
        </p>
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

export function App() {
  return (
    <Router root={Shell} explicitLinks>
      <Route path="/" component={OverviewPage} />
      <Route path="/research" component={ResearchPage} />
      <Route path="*unmatched" component={UnknownPage} />
    </Router>
  );
}
