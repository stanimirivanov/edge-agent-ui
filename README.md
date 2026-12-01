# EdgeAgent UI

Browser workspace for EdgeAgent research and dry-run workflows. The standard app
provides Overview and a Research outcome read by Request ID through the relative,
same-origin Gateway route. Gateway determines the caller's scope and disclosure
rights. A local preview needs a Gateway route and verified identity to read
outcomes.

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
It also verifies the [Gateway contract pin](contracts/research-outcome/pin.json)
and checks that the committed client can be reproduced. Run
`pnpm generate:browser-client` to regenerate the client from the vendored
publication.
Browser commands build the standard app and synthetic Research preview. They
run on consecutive loopback ports, 4173 and 4174 by default. Set
`EDGEAGENT_E2E_PORT` to choose the first port.

`pnpm guide:generate` runs the tagged walkthroughs and writes `guide-output.html`.
Open it in a browser for the Research workspace walkthrough and the three synthetic
Research outcomes. The browser captures each screenshot after its step passes. A failed run
leaves no generated guide. Ordinary browser runs execute the same assertions.

See the [stack decision](docs/adr/0002-build-a-static-solid-workspace.md)
and [pinned browser contract](docs/adr/0001-pin-the-browser-api-schema.md).
