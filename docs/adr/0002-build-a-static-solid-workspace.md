# Build a static Solid workspace

- Status: Accepted
- Date: 2026-11-30
- Milestone: M11 - Trusted user experience

Use strict TypeScript, SolidJS, Solid Router, Vite, Tailwind and pnpm. Follow
FleetIQ’s separation of app composition, independent features and browser
scenarios so contributors can use the same navigation and verification
conventions. Build a client-rendered application with static assets and route
fallback. EdgeAgent relies on Gateway for authorization and product facts, so a
server-rendering tier would add runtime ownership to a presentation-only app.

Use Solid for interaction state. Place Effect v4 execution in app composition
and feature adapters, using one app-owned runtime when the first connected
feature lands. Introduce the Solid Atom binding when an actual shared reactive
state requirement appears. Pin direct dependencies and verify frozen installs.

The scaffold's standalone preview reports Gateway unavailable. Browser
authentication integration will use the browser-approved contract in
[ADR 0001](0001-pin-the-browser-api-schema.md). Package the static assets in an
independently versioned image when delivery is implemented. Promotion uses the
exact image digest and machine-readable handoff required by
[GitOps](https://github.com/stanimirivanov/edge-agent-gitops/blob/main/docs/architecture/ownership-and-promotion.md).
