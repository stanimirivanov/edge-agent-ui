import { expect, type Page, test } from "../fixtures/browser";
import { mockSessionStatus, noStore, sessionPath } from "../fixtures/gateway";
import {
  authorizationPath,
  callbackPath,
  cookieAttributes,
  cookieValue,
  sessionCookie,
  signInTest,
} from "../fixtures/sign-in";
import { ResearchPage } from "../pages/research.page";
import { ShellPage } from "../pages/shell.page";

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
    (route) => route.fulfill({ status, headers: noStore, json }),
    { times: 1 },
  );
}

async function openSignedInResearch(preview: Page) {
  const research = new ResearchPage(preview);
  await mockSessionStatus(preview, 200, "authenticated");
  await research.open();
  await expect(research.readOutcome).toBeEnabled();
  return research;
}

signInTest(
  "sign in through a Gateway navigation and manually read using the session cookie",
  async ({ preview, baseURL }) => {
    const shell = new ShellPage(preview);
    const research = new ResearchPage(preview);
    const callback = new URL(callbackPath, baseURL).href;
    const gatewaySignIn = new URL(`${sessionPath}/sign-in`, baseURL).href;
    await preview.route(sessionPath, async (route) => {
      const cookie = await route.request().headerValue("cookie");
      const authenticated = cookie?.includes(cookieValue);
      await route.fulfill({
        status: authenticated ? 200 : 401,
        headers: noStore,
        json: { status: authenticated ? "authenticated" : "sign_in_required" },
      });
    });
    let outcomeRequests = 0;
    await preview.route(path, async (route) => {
      outcomeRequests += 1;
      expect(await route.request().headerValue("cookie")).toContain(
        cookieValue,
      );
      expect(await route.request().headerValue("authorization")).toBeNull();
      await route.fulfill({ status: 200, headers: noStore, json: published });
    });

    await shell.open();
    await expect(shell.heading).toHaveText("Overview");
    await shell.workspace("Research").click();
    await expect(research.sessionStatus).toHaveText("Sign-in required.");
    await expect(research.readOutcome).toBeDisabled();
    const [navigation, issuerRequest, callbackRequest] = await Promise.all([
      preview.waitForRequest(gatewaySignIn),
      preview.waitForRequest(
        (request) => new URL(request.url()).pathname === authorizationPath,
      ),
      preview.waitForRequest(callback),
      research.signIn.click(),
    ]);
    for (const request of [navigation, issuerRequest, callbackRequest]) {
      expect(request.isNavigationRequest()).toBe(true);
      expect(request.frame()).toBe(preview.mainFrame());
    }
    expect(new URL(issuerRequest.url()).origin).not.toBe(baseURL);
    await expect(preview).toHaveURL(new URL("/research", baseURL).href);
    await expect(research.readOutcome).toBeEnabled();
    expect(outcomeRequests).toBe(0);
    expect(
      (await preview.context().cookies()).find(
        ({ name }) => name === sessionCookie,
      )?.httpOnly,
    ).toBe(true);

    await research.read(requestId);
    await expect(research.outcomeHeading("Published artifact")).toBeVisible();
    expect(outcomeRequests).toBe(1);
  },
);

test("session expiry clears a displayed outcome without another lookup", async ({
  preview,
}) => {
  const research = new ResearchPage(preview);
  await preview.clock.install();
  await mockSessionStatus(preview, 200, "authenticated");
  await research.open();
  await mockOutcome(preview, 200, published);
  await research.read(requestId);
  await expect(research.evidenceDigest(evidenceDigest)).toBeVisible();

  await mockSessionStatus(preview);
  await preview.clock.fastForward(30_000);

  await expect(research.sessionStatus).toHaveText("Sign-in required.");
  await expect(research.signIn).toBeVisible();
  await expect(research.readOutcome).toBeDisabled();
  await expect(research.outcome).toHaveCount(0);
  await expect(research.digestOnPage(evidenceDigest)).toHaveCount(0);
});

test("returning to Research after a session is replaced requires a fresh lookup", async ({
  preview,
  baseURL,
}) => {
  if (!baseURL) throw new Error("The scenario requires a preview origin");
  const research = new ResearchPage(preview);
  const callback = new URL(callbackPath, baseURL).href;
  const originalCookie = `${sessionCookie}=original-session`;
  const replacementCookie = `${sessionCookie}=replacement-session`;
  const statusCookies: string[] = [];
  const delayedStatus = pause();

  async function completeSignIn(page: Page, cookie: string) {
    await page.route(callback, (route) =>
      route.fulfill({
        status: 200,
        headers: { ...noStore, "Set-Cookie": `${cookie}; ${cookieAttributes}` },
        body: "Signed in",
      }),
    );
    await page.goto(callback);
  }

  await completeSignIn(preview, originalCookie);
  await preview.route(sessionPath, async (route) => {
    const cookie = (await route.request().headerValue("cookie")) ?? "";
    statusCookies.push(cookie);
    if (cookie.includes(replacementCookie)) await delayedStatus.waiting;
    await route.fulfill({
      status: 200,
      headers: noStore,
      json: { status: "authenticated" },
    });
  });

  try {
    await research.open();
    await expect(research.readOutcome).toBeEnabled();
    await mockOutcome(preview, 200, published);
    await research.read(requestId);
    await expect(research.evidenceDigest(evidenceDigest)).toBeVisible();

    await preview.evaluate(() => {
      Object.defineProperty(document, "visibilityState", {
        configurable: true,
        value: "hidden",
      });
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await expect(research.digestOnPage(evidenceDigest)).toHaveCount(0);

    const otherTab = await preview.context().newPage();
    await completeSignIn(otherTab, replacementCookie);
    await otherTab.close();
    await Promise.all([
      preview.waitForRequest(
        (request) => new URL(request.url()).pathname === sessionPath,
      ),
      preview.evaluate(() => {
        Object.defineProperty(document, "visibilityState", {
          value: "visible",
        });
        document.dispatchEvent(new Event("visibilitychange"));
      }),
    ]);
    await expect(research.readOutcome).toBeDisabled();
    delayedStatus.resume();
    await expect(research.readOutcome).toBeEnabled();
    await expect(research.outcome).toHaveCount(0);
    expect(statusCookies).toContain(originalCookie);
    expect(statusCookies).toContain(replacementCookie);
  } finally {
    delayedStatus.resume();
  }
});

test("read a scoped published ranking and its evidence references", async ({
  preview,
  baseURL,
}) => {
  const research = await openSignedInResearch(preview);
  const url = new URL(path, baseURL).href;
  await mockOutcome(preview, 200, published);

  const [request] = await Promise.all([
    preview.waitForRequest(url),
    research.read(requestId),
  ]);

  expect(request.method()).toBe("GET");
  expect(request.postData()).toBeNull();
  expect(request.headers().authorization).toBeUndefined();
  await expect(research.outcomeHeading("Published artifact")).toBeVisible();
  await expect(research.rankingRow(1)).toHaveText(/1\s*ARXQ\s*125/);
  await expect(research.rankingRow(2)).toHaveText(/2\s*LUMQ\s*-75/);
  await expect(research.outcome).toContainText(artifactDigest);
  await expect(research.evidenceDigest(evidenceDigest)).toBeVisible();
  await expect(research.outcomeLinks).toHaveCount(0);
});

test("an expired Research artifact exposes only its observed lifecycle", async ({
  preview,
}) => {
  const research = await openSignedInResearch(preview);
  await mockOutcome(preview, 200, published);
  await research.read(requestId);
  await expect(research.evidenceDigest(evidenceDigest)).toBeVisible();

  await mockOutcome(preview, 410, {
    status: "expired",
    request_id: requestId,
    effective_at_ms: 0,
  });
  await research.read(requestId);
  await expect(research.outcomeHeading("Expired artifact")).toBeVisible();
  await expect(research.outcome).toContainText(requestId);
  await expect(research.outcome).toContainText("Effective at");
  await expect(research.outcome).toContainText("1970-01-01 00:00:00.000 UTC");
  await expect(research.ranking).toHaveCount(0);
  await expect(research.digestOnPage(evidenceDigest)).toHaveCount(0);
  await expect(research.digestOnPage(artifactDigest)).toHaveCount(0);
});

test("a terminal Abstention gives its reason and decision cutoff", async ({
  preview,
}) => {
  const research = await openSignedInResearch(preview);
  await mockOutcome(preview, 200, {
    status: "abstained",
    request_id: requestId,
    reason: "insufficient_history",
    decision_at_ms: 9007199254740991,
  });

  await research.read(requestId);
  await expect(research.outcomeHeading("Abstention")).toBeVisible();
  await expect(research.outcome).toContainText(requestId);
  await expect(research.outcome).toContainText("Insufficient history");
  await expect(research.outcome).toContainText("Decision cutoff");
  await expect(research.outcome).toContainText(
    "9007199254740991 ms since Unix epoch",
  );
  await expect(research.ranking).toHaveCount(0);
  await expect(research.evidenceReferences).toHaveCount(0);
});

test("access denied removes the previous published outcome", async ({
  preview,
}) => {
  const research = await openSignedInResearch(preview);
  await mockOutcome(preview, 200, published);
  await research.read(requestId);
  await expect(research.evidenceDigest(evidenceDigest)).toBeVisible();

  await mockOutcome(preview, 403, { status: "forbidden" });
  await research.read(requestId);

  await expect(research.status).toHaveText("Access denied.");
  await expect(research.signOut).toBeEnabled();
  await expect(research.readOutcome).toBeEnabled();
  await expect(research.outcome).toHaveCount(0);
  await expect(research.digestOnPage(evidenceDigest)).toHaveCount(0);
});

test("Gateway observation states stay distinct", async ({ preview }) => {
  const research = await openSignedInResearch(preview);
  const states = [
    { code: 202, status: "pending", text: "Outcome pending." },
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

test("an unauthenticated outcome clears the result and requires sign-in", async ({
  preview,
}) => {
  const research = await openSignedInResearch(preview);
  await mockOutcome(preview, 200, published);
  await research.read(requestId);
  await expect(research.evidenceDigest(evidenceDigest)).toBeVisible();

  await mockOutcome(preview, 401, { status: "unauthenticated" });
  await research.read(requestId);
  await expect(research.sessionStatus).toHaveText("Sign-in required.");
  await expect(research.signIn).toBeVisible();
  await expect(research.outcome).toHaveCount(0);
});

test("a reply outside the pinned contract clears the previous result", async ({
  preview,
}) => {
  const research = await openSignedInResearch(preview);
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
      await expect(research.evidenceDigest(evidenceDigest)).toBeVisible();

      await mockOutcome(preview, code, body);
      await research.read(requestId);
      await expect(research.status).toHaveText("Research outcome unavailable.");
      await expect(research.outcome).toHaveCount(0);
      await expect(research.digestOnPage(evidenceDigest)).toHaveCount(0);
    });
  }
});

test("a malformed Request ID cannot become a Gateway path", async ({
  preview,
}) => {
  const research = await openSignedInResearch(preview);
  await research.read("..");
  await expect(research.status).toHaveText(
    "Copy the Request ID exactly as provided and try again.",
  );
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

test("sign-out clears a displayed outcome and can retry an unconfirmed reply", async ({
  preview,
}) => {
  const research = await openSignedInResearch(preview);
  const signOutPath = `${sessionPath}/sign-out`;
  const delayedReply = pause();
  await mockOutcome(preview, 200, published);
  await research.read(requestId);
  await expect(research.evidenceDigest(evidenceDigest)).toBeVisible();
  await preview.route(
    signOutPath,
    async (route) => {
      await delayedReply.waiting;
      await route.fulfill({ status: 204 });
    },
    { times: 1 },
  );

  try {
    await research.signOut.click();
    await expect(research.sessionStatus).toHaveText("Signing out…");
    await expect(research.outcome).toHaveCount(0);
    await expect(research.digestOnPage(evidenceDigest)).toHaveCount(0);

    delayedReply.resume();
    await expect(research.sessionStatus).toHaveText(
      "Could not sign out. Try again.",
    );
    await expect(research.signIn).toHaveCount(0);
    await expect(research.readOutcome).toBeDisabled();
    await expect(research.signOut).toBeEnabled();

    await preview.route(
      signOutPath,
      (route) => route.fulfill({ status: 204, headers: noStore }),
      { times: 1 },
    );
    await research.signOut.click();
    await expect(research.sessionStatus).toHaveText("Sign-in required.");
    await expect(research.signIn).toBeVisible();
  } finally {
    delayedReply.resume();
  }
});

test("an unavailable session check keeps sign-out available for a known session", async ({
  preview,
}) => {
  const research = await openSignedInResearch(preview);
  await mockOutcome(preview, 200, published);
  await research.read(requestId);
  await expect(research.evidenceDigest(evidenceDigest)).toBeVisible();

  await mockSessionStatus(preview, 503, "unavailable");
  await preview.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(research.sessionStatus).toHaveText(
    "Browser session unavailable.",
  );
  await expect(research.readOutcome).toBeDisabled();
  await expect(research.outcome).toHaveCount(0);
  await expect(research.signOut).toBeEnabled();

  const signOutPath = `${sessionPath}/sign-out`;
  await preview.route(signOutPath, (route) =>
    route.fulfill({ status: 204, headers: noStore }),
  );
  const [request] = await Promise.all([
    preview.waitForRequest(
      (request) => new URL(request.url()).pathname === signOutPath,
    ),
    research.signOut.click(),
  ]);
  expect(request.method()).toBe("POST");
  await expect(research.signIn).toBeVisible();
  await expect(research.signOut).toHaveCount(0);
});

test("an unconfirmed sign-out stays retryable after navigating away from Research", async ({
  preview,
}) => {
  const research = await openSignedInResearch(preview);
  const shell = new ShellPage(preview);
  const signOutPath = `${sessionPath}/sign-out`;
  const delayedSignOut = pause();
  await preview.route(
    signOutPath,
    async (route) => {
      await delayedSignOut.waiting;
      await route.fulfill({ status: 503, headers: noStore });
    },
    { times: 1 },
  );

  try {
    await Promise.all([
      preview.waitForRequest(
        (request) => new URL(request.url()).pathname === signOutPath,
      ),
      research.signOut.click(),
    ]);
    await shell.workspace("Overview").click();
    await expect(shell.heading).toHaveText("Overview");
    await shell.workspace("Research").click();
    await expect(research.readOutcome).toBeDisabled();

    delayedSignOut.resume();
    await expect(research.sessionStatus).toHaveText(
      "Could not sign out. Try again.",
    );
    await expect(research.readOutcome).toBeDisabled();
    await shell.workspace("Overview").click();
    await shell.workspace("Research").click();
    await expect(research.sessionStatus).toHaveText(
      "Could not sign out. Try again.",
    );
    await expect(research.readOutcome).toBeDisabled();
    await expect(research.signOut).toBeEnabled();

    await preview.route(signOutPath, (route) =>
      route.fulfill({ status: 204, headers: noStore }),
    );
    await research.signOut.click();
    await expect(research.signIn).toBeVisible();
  } finally {
    delayedSignOut.resume();
  }
});

test("local sign-out cancels outstanding reads before Gateway confirms the session ended", async ({
  preview,
  baseURL,
}) => {
  if (!baseURL) throw new Error("The scenario requires a preview origin");
  const research = new ResearchPage(preview);
  const signOutPath = `${sessionPath}/sign-out`;
  const outcomeUrl = new URL(path, baseURL).href;
  const sessionUrl = new URL(sessionPath, baseURL).href;
  const signOutUrl = new URL(signOutPath, baseURL).href;
  const delayedOutcome = pause();
  const delayedStatus = pause();
  const delayedSignOut = pause();
  await mockSessionStatus(preview, 200, "authenticated");
  await preview.route(
    sessionUrl,
    (route) =>
      route.fulfill({
        status: 200,
        headers: {
          ...noStore,
          "Set-Cookie": `${cookieValue}; ${cookieAttributes}`,
        },
        json: { status: "authenticated" },
      }),
    { times: 1 },
  );
  await research.open();
  await expect(research.readOutcome).toBeEnabled();
  await expect(research.signOut).toBeVisible();
  await preview.route(outcomeUrl, () => delayedOutcome.waiting, { times: 1 });
  await preview.route(sessionUrl, () => delayedStatus.waiting, { times: 1 });
  await preview.route(
    signOutUrl,
    async (route) => {
      await delayedSignOut.waiting;
      await route.fulfill({
        status: 204,
        headers: {
          ...noStore,
          "Set-Cookie": `${sessionCookie}=; Max-Age=0; ${cookieAttributes}`,
        },
      });
    },
    { times: 1 },
  );

  try {
    const [outcomeRequest] = await Promise.all([
      preview.waitForRequest(outcomeUrl),
      research.read(requestId),
    ]);
    const [sessionRequest] = await Promise.all([
      preview.waitForRequest(sessionUrl),
      preview.evaluate(() => window.dispatchEvent(new Event("focus"))),
    ]);
    const [abortedRead, abortedStatus, signOutRequest] = await Promise.all([
      preview.waitForEvent(
        "requestfailed",
        (request) => request === outcomeRequest,
      ),
      preview.waitForEvent(
        "requestfailed",
        (request) => request === sessionRequest,
      ),
      preview.waitForRequest(signOutUrl),
      research.signOut.click(),
    ]);
    expect(abortedRead.failure()?.errorText).toBe("net::ERR_ABORTED");
    expect(abortedStatus.failure()?.errorText).toBe("net::ERR_ABORTED");
    expect(signOutRequest.method()).toBe("POST");
    expect(await signOutRequest.headerValue("origin")).toBe(baseURL);
    expect(await signOutRequest.headerValue("cookie")).toContain(cookieValue);
    expect(await signOutRequest.headerValue("authorization")).toBeNull();
    await expect(research.sessionStatus).toHaveText("Signing out…");
    await expect(research.signIn).toHaveCount(0);
    await expect(research.outcome).toHaveCount(0);
    await expect(research.readOutcome).toBeDisabled();

    delayedSignOut.resume();
    await expect(research.sessionStatus).toHaveText("Sign-in required.");
    await expect(research.signIn).toBeVisible();
    expect(
      (await preview.context().cookies()).some(
        ({ name }) => name === sessionCookie,
      ),
    ).toBe(false);
  } finally {
    delayedOutcome.resume();
    delayedStatus.resume();
    delayedSignOut.resume();
  }
});

test("a superseded read is canceled and preserves the newer denial", async ({
  preview,
}) => {
  const research = await openSignedInResearch(preview);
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
