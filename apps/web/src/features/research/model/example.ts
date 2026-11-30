export type ResearchExample = {
  id: "published" | "expired" | "abstention";
  label: string;
  request: {
    id: string;
    symbol: string;
    company: string;
    cutoff: string;
  };
  outcome:
    | {
        kind: "artifact";
        lifecycle: { kind: "published" } | { kind: "expired"; at: string };
        artifact: {
          id: string;
          publishedAt: string;
          finding: string;
        };
      }
    | { kind: "abstention"; reason: string; detail: string };
  evidence: {
    name: string;
    reference: string;
    availableAt: string;
    coverage: string;
  };
};
