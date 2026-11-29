# Pin the browser API schema

- Status: Accepted
- Date: 2026-11-29
- Milestone: M11 - Trusted user experience

The browser uses the Gateway contract explicitly approved and versioned for
browser use by the backend. Pin the exact published schema digest for client
generation and record it with the UI release. This allows independent releases
and lets GitOps check which client and backend combinations can coexist. Pinning
an image tag or maintaining a handwritten copy would lose the binding between
the generated client and the reviewed schema.

The initial UI is a consumer of backend facts and authorization. The existing
local-operator routes do not qualify as the browser contract merely because
they are reachable. Client generation and browser contract tests are future
implementation work.
