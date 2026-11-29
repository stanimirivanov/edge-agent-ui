# EdgeAgent UI contributor instructions

## Agent skills

Use the installed `mattpocock/skills` as the workflow for planning, issue
preparation, test-driven development, and review.

### Issue tracker

Use GitHub Issues. Read the [tracker conventions](docs/agents/issue-tracker.md)
before creating or updating issues or linking pull requests.

### Triage labels

Use the [five triage labels](docs/agents/triage-labels.md) when triaging issues.

### Domain docs

Read the [domain documentation map](docs/agents/domain.md) before work that
changes terminology, domain behavior, or an architecture decision.

## Technical constraints

- Own browser source, generated-client consumption, and the browser release
  artifact. Consume published backend contracts and leave domain and policy
  decisions with the backend. Read the [ownership and promotion contract](https://github.com/stanimirivanov/edge-agent-gitops/blob/main/docs/architecture/ownership-and-promotion.md)
  for release and deployment work.
- This repository has no executable verification entry point yet. Document its
  build and verification commands when introducing the first implementation.
