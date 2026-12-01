import { expect, type Page, test } from "../fixtures/browser";
import { ResearchPage } from "../pages/research.page";

const requestId = "RQ-BROWSER-018";
const path = `/browser/v1/research-requests/${requestId}/outcome`;
const evidenceDigest = "ab".repeat(32);
const artifactDigest = "cd".repeat(32);
const published = {
  status: "artifact",
  request_id: requestId,
  artifact_digest: artifactDigest,
  decision_at_ms: 1796051400000,
  expires_at_ms: 1796053200000,
  ranking: [
    { instrument: "ARXQ", score_ppm: 125 },
    { instrument: "LUMQ", score_ppm: -75 },
  ],
  evidence: [
    {
      instrument: "ARXQ",
      digest: evidenceDigest,
      available_at_ms: 1796051310000,
    },
  ],
};

function mockOutcome(page: Page, status: number, json: unknown) {
  return page.route(
    new URL(path, page.url()).href,
    (route) =>
      route.fulfill({ status, headers: { "Cache-Control": "no-store" }, json }),
    { times: 1 },
  );
}

test("read a scoped published ranking and its evidence references", async ({
  preview,
  baseURL,
}) => {
  const research = new ResearchPage(preview);
  await research.open();
  const url = new URL(path, baseURL).href;
  await mockOutcome(preview, 200, published);

  const [request] = await Promise.all([
    preview.waitForRequest(url),
    research.read(requestId),
  ]);

  expect(request.method()).toBe("GET");
  expect(request.postData()).toBeNull();
  expect(request.headers().authorization).toBeUndefined();
  await expect(
    research.outcome.getByRole("heading", { name: "Published artifact" }),
  ).toBeVisible();
  const rows = research.outcome
    .getByRole("table", { name: "Ranking" })
    .getByRole("row");
  await expect(rows.nth(1)).toHaveText(/1\s*ARXQ\s*125/);
  await expect(rows.nth(2)).toHaveText(/2\s*LUMQ\s*-75/);
  await expect(research.outcome).toContainText(artifactDigest);
  await expect(research.outcome.getByText(evidenceDigest)).toBeVisible();
  await expect(research.outcome.getByRole("link")).toHaveCount(0);
});

test("an expired Research artifact exposes only its observed lifecycle", async ({
  preview,
}) => {
  const research = new ResearchPage(preview);
  await research.open();
  await mockOutcome(preview, 200, published);
  await research.read(requestId);
  await expect(research.outcome.getByText(evidenceDigest)).toBeVisible();

  await mockOutcome(preview, 410, {
    status: "expired",
    request_id: requestId,
    effective_at_ms: 0,
  });
  await research.read(requestId);
  await expect(
    research.outcome.getByRole("heading", { name: "Expired artifact" }),
  ).toBeVisible();
  await expect(research.outcome).toContainText(requestId);
  await expect(research.outcome).toContainText("Effective at");
  await expect(research.outcome).toContainText("1970-01-01 00:00:00.000 UTC");
  await expect(
    research.outcome.getByRole("table", { name: "Ranking" }),
  ).toHaveCount(0);
  await expect(preview.getByText(evidenceDigest)).toHaveCount(0);
  await expect(preview.getByText(artifactDigest)).toHaveCount(0);
});

test("a terminal Abstention gives its reason and decision cutoff", async ({
  preview,
}) => {
  const research = new ResearchPage(preview);
  await research.open();
  await mockOutcome(preview, 200, {
    status: "abstained",
    request_id: requestId,
    reason: "insufficient_history",
    decision_at_ms: 9007199254740991,
  });

  await research.read(requestId);
  await expect(
    research.outcome.getByRole("heading", { name: "Abstention" }),
  ).toBeVisible();
  await expect(research.outcome).toContainText(requestId);
  await expect(research.outcome).toContainText("Insufficient history");
  await expect(research.outcome).toContainText("Decision cutoff");
  await expect(research.outcome).toContainText(
    "9007199254740991 ms since Unix epoch",
  );
  await expect(
    research.outcome.getByRole("table", { name: "Ranking" }),
  ).toHaveCount(0);
  await expect(research.outcome.getByText("Evidence references")).toHaveCount(
    0,
  );
});

test("access denied removes the previous published outcome", async ({
  preview,
}) => {
  const research = new ResearchPage(preview);
  await research.open();
  await mockOutcome(preview, 200, published);
  await research.read(requestId);
  await expect(research.outcome.getByText(evidenceDigest)).toBeVisible();

  await mockOutcome(preview, 403, { status: "forbidden" });
  await research.read(requestId);

  await expect(research.status).toHaveText("Access denied.");
  await expect(research.outcome).toHaveCount(0);
  await expect(preview.getByText(evidenceDigest)).toHaveCount(0);
});

test("Gateway observation states and identity requirements stay distinct", async ({
  preview,
}) => {
  const research = new ResearchPage(preview);
  await research.open();
  const states = [
    { code: 202, status: "pending", text: "Outcome pending." },
    { code: 401, status: "unauthenticated", text: "Sign-in required." },
    { code: 404, status: "not_observed", text: "Request not observed." },
    { code: 409, status: "gap", text: "Research request history has a gap." },
    { code: 503, status: "unavailable", text: "Research outcome unavailable." },
  ];
  for (const { code, status, text } of states) {
    await test.step(text, async () => {
      await mockOutcome(preview, code, { status });
      await research.read(requestId);
      await expect(research.status).toHaveText(text);
      await expect(research.outcome).toHaveCount(0);
    });
  }
});

test("a reply outside the pinned contract clears the previous result", async ({
  preview,
}) => {
  const research = new ResearchPage(preview);
  await research.open();
  const invalidReplies = [
    { name: "artifact at the wrong HTTP status", code: 202, body: published },
    {
      name: "artifact for a different Request ID",
      code: 200,
      body: { ...published, request_id: "RQ-OTHER" },
    },
    {
      name: "extra field on an evidence reference",
      code: 200,
      body: {
        ...published,
        evidence: [{ ...published.evidence[0], internal: "Unexpected field" }],
      },
    },
  ];
  for (const { name, code, body } of invalidReplies) {
    await test.step(name, async () => {
      await mockOutcome(preview, 200, published);
      await research.read(requestId);
      await expect(research.outcome.getByText(evidenceDigest)).toBeVisible();

      await mockOutcome(preview, code, body);
      await research.read(requestId);
      await expect(research.status).toHaveText("Research outcome unavailable.");
      await expect(research.outcome).toHaveCount(0);
      await expect(preview.getByText(evidenceDigest)).toHaveCount(0);
    });
  }
});

test("a malformed Request ID cannot become a Gateway path", async ({
  preview,
}) => {
  const research = new ResearchPage(preview);
  await research.open();
  await research.read("..");
  await expect(research.status).toContainText("Enter a valid Request ID");
  await expect(research.requestId).toHaveAttribute("aria-invalid", "true");
  await expect(research.outcome).toHaveCount(0);
});

function pause() {
  let resume!: () => void;
  const waiting = new Promise<void>((resolve) => {
    resume = resolve;
  });
  return { resume, waiting };
}

test("a superseded read is canceled and preserves the newer denial", async ({
  preview,
}) => {
  const research = new ResearchPage(preview);
  await research.open();
  const url = new URL(path, preview.url()).href;
  const delayedReply = pause();
  await preview.route(url, () => delayedReply.waiting, { times: 1 });
  try {
    const [firstRead] = await Promise.all([
      preview.waitForRequest(url),
      research.read(requestId),
    ]);
    await expect(research.status).toHaveText("Reading Research outcome…");
    await mockOutcome(preview, 403, { status: "forbidden" });
    const [failedRead] = await Promise.all([
      preview.waitForEvent("requestfailed", (request) => request === firstRead),
      research.read(requestId),
    ]);

    expect(failedRead.failure()?.errorText).toBe("net::ERR_ABORTED");
    await expect(research.status).toHaveText("Access denied.");
    await expect(research.outcome).toHaveCount(0);
  } finally {
    delayedReply.resume();
  }
});
