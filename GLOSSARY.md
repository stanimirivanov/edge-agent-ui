# EdgeAgent UI glossary

Vocabulary for the browser application. The backend owns shared research and
dry-run terms.

## Language

**Browser API contract**

The backend-published, versioned Gateway contract approved for browser use.

**Pinned schema**

The exact published schema selected by digest from a **Browser API contract**.

**Generated client**

The browser's typed client derived from a **Pinned schema**. Its contract
identity is part of the evidence for a **UI release**.

**UI release**

An independently releasable browser artifact with a known **Pinned schema**.

**Display state**

The browser's presentation of Gateway results and local interaction state.
Projected history, current explanation access, and command eligibility have
different meanings.

## Sources

- [Pinned Gateway schema](docs/adr/0001-pin-the-browser-api-schema.md)
- [Shared product glossary](https://github.com/stanimirivanov/edge-agent/blob/main/GLOSSARY.md)
