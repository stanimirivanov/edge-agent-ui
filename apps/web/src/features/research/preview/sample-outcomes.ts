import type { ResearchExample } from "../model/example";

export function makeResearchExamples() {
  const published = {
    id: "published",
    label: "Published artifact",
    request: {
      id: "RQ-SYN-018",
      symbol: "ARXQ",
      company: "Aurora Lattice",
      cutoff: "2026-11-30T15:10:00Z",
    },
    outcome: {
      kind: "artifact",
      lifecycle: { kind: "published" },
      artifact: {
        id: "RA-SYN-018",
        publishedAt: "2026-11-30T15:10:04Z",
        finding:
          "ARXQ ranked 2 of 6 fictional instruments over five trading sessions.",
      },
    },
    evidence: {
      name: "Synthetic daily bars",
      reference: "EV-SYN-018",
      availableAt: "2026-11-30T15:08:30Z",
      coverage: "30 eligible trading sessions",
    },
  } satisfies ResearchExample;

  const expired = {
    ...published,
    id: "expired",
    label: "Expired artifact",
    outcome: {
      ...published.outcome,
      lifecycle: { kind: "expired", at: "2026-11-30T15:40:00Z" },
    },
  } satisfies ResearchExample;

  const abstention = {
    id: "abstention",
    label: "Abstention",
    request: {
      id: "RQ-SYN-021",
      symbol: "LUMQ",
      company: "Lumen Foundry",
      cutoff: "2026-11-30T15:10:00Z",
    },
    outcome: {
      kind: "abstention",
      reason: "Insufficient history",
      detail: "The source provided 12 of 30 required trading sessions.",
    },
    evidence: {
      name: "Synthetic daily bars",
      reference: "EV-SYN-021",
      availableAt: "2026-11-30T15:06:00Z",
      coverage: "12 eligible trading sessions",
    },
  } satisfies ResearchExample;

  return [published, expired, abstention] as const;
}
