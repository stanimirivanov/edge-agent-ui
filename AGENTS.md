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
- App composition owns routes and providers. Keep features independent and use
  public feature entries. Keep feature models pure and keep Effect execution
  out of presentation components. Follow the
  [stack decision](docs/adr/0002-build-a-static-solid-workspace.md).
- Run `pnpm check` for changes and the applicable browser groups in the
  [verification guide](README.md#verify-the-workspace).
