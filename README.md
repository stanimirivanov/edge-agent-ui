# EdgeAgent UI

Browser workspace for EdgeAgent research and dry-run workflows. This scaffold
provides Overview and Research pages and displays the unavailable Gateway
state.

## Run locally

Use Node 24 and the pnpm version pinned in `package.json`.

```sh
corepack enable
pnpm install --frozen-lockfile
pnpm dev
```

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
Browser commands build the app and launch a dedicated loopback preview.
Set `EDGEAGENT_E2E_PORT` if port 4173 is in use.

`pnpm guide:generate` runs the tagged walkthrough and produces
`guide-output.html` after it passes. Open the file in a browser to read the
walkthrough and see its two screenshots. Screenshots come from the built
standalone preview and are captured after each step passes its assertions. A failed run
leaves no generated guide. Ordinary browser runs execute the same assertions.

See the [stack decision](docs/adr/0002-build-a-static-solid-workspace.md)
and [pinned browser contract](docs/adr/0001-pin-the-browser-api-schema.md).
