import { expect, test } from "../fixtures/browser";
import { mockSessionStatus } from "../fixtures/gateway";
import { ResearchPage } from "../pages/research.page";
import { ShellPage } from "../pages/shell.page";

test("open Research directly and return to Overview", async ({ preview }) => {
  const shell = new ShellPage(preview);
  const research = new ResearchPage(preview);
  await mockSessionStatus(preview);
  await shell.open("/research");
  await expect(shell.heading).toHaveText("Research");
  await expect(research.requestId).toBeVisible();
  await expect(shell.workspace("Research")).toHaveAttribute(
    "aria-current",
    "page",
  );
  await shell.workspace("Overview").click();
  await expect(preview).toHaveURL(/\/$/);
  await expect(shell.heading).toHaveText("Overview");
});

test("the standard app does not activate fixtures from a sample URL", async ({
  preview,
}) => {
  const shell = new ShellPage(preview);
  const research = new ResearchPage(preview);
  const scripts: Promise<string>[] = [];
  await mockSessionStatus(preview);
  preview.on("response", (response) => {
    if (response.request().resourceType() === "script") {
      scripts.push(response.text());
    }
  });
  await preview.goto("/research?sample=expired");
  await expect(shell.heading).toHaveText("Research");
  await expect(research.requestId).toBeVisible();
  await expect(research.sample("Expired artifact")).toHaveCount(0);
  expect(scripts.length).toBeGreaterThan(0);
  for (const script of await Promise.all(scripts)) {
    expect(script.includes("RA-SYN-018")).toBe(false);
  }
});
