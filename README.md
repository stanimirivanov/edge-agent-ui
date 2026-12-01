# EdgeAgent UI

Browser workspace for EdgeAgent research and dry-run workflows. The standard app
provides Overview and Research. From Research, select **Sign in** to start a
Gateway session through Keycloak. When Gateway returns you to Research, enter a
Request ID and select **Read outcome**. Gateway verifies the same-origin session
and determines the caller's scope and disclosure rights. **Sign out of EdgeAgent**
clears the displayed result and ends the Gateway session for this browser.

The standard app needs the Gateway browser session and Research routes on the
same origin. The synthetic Research preview runs independently.

## Run locally

Use Node 24 and the pnpm version pinned in `package.json`.

```sh
corepack enable
pnpm install --frozen-lockfile
pnpm dev
```

Run `pnpm dev:research` and open Research to inspect the synthetic published,
expired, and abstention examples with their evidence. `pnpm build:research-preview`
builds this explicit preview into `apps/web/dist-research-preview`. The standard
`pnpm build` produces `apps/web/dist` for the application.

The app composition is under `apps/web/src/app`. Each feature exposes its
public entry from `apps/web/src/features`. Playwright scenarios, fixtures,
page objects and guide capture helpers are under `apps/web-e2e`.

## Verify the workspace

```sh
pnpm --filter @edge-agent/web-e2e browser:install
pnpm check
pnpm e2e
pnpm verify --group browser-quality
pnpm guide:generate
```

`pnpm check` runs formatting and lint checks, both type checks, import
boundary checks, component and harness tests, and the production build.
It also verifies the independent [Research outcome](contracts/research-outcome/pin.json)
and [Browser Session](contracts/browser-session/pin.json) pins and checks that
both committed clients can be reproduced. Redocly then checks the pinned
Research outcome schema against its OpenAPI specification ruleset. Run
`pnpm generate:browser-client` to regenerate both clients from the vendored
publications.

Run `pnpm docs:browser-api` from the workspace root to verify the Research outcome
pin and build the local API reference. Open `dist/browser-api/research-outcome.html`
in a browser. The workspace ignores the generated HTML, and Redocly telemetry
is disabled for the CLI and the generated reference.

Browser commands build the standard app and synthetic Research preview. They
run on consecutive loopback ports, 4173 and 4174 by default. Set
`EDGEAGENT_E2E_PORT` to choose the first port.

`pnpm guide:generate` runs the tagged walkthroughs and writes `guide-output.html`.
Open it in a browser for the Research workspace walkthrough and the three synthetic
Research outcomes. The browser captures each screenshot after its step passes. A failed run
leaves no generated guide. Ordinary browser runs execute the same assertions.

See the [stack decision](docs/adr/0002-build-a-static-solid-workspace.md)
and [pinned browser contract](docs/adr/0001-pin-the-browser-api-schema.md).

## Release the UI image

See the [release and deployment handoff guide](docs/releasing.md) for the
container smoke test, tag workflow, and GitOps verification inputs.
