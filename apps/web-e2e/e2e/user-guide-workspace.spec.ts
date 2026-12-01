import { expect, test } from "../fixtures/browser";
import { mockSessionStatus } from "../fixtures/gateway";
import { ResearchPage } from "../pages/research.page";
import { ShellPage } from "../pages/shell.page";
import { captureGuideStep } from "../user-guide/capture";

test(
  "find Research and locate the outcome read",
  { tag: "@user-guide" },
  async ({ preview }, info) => {
    const shell = new ShellPage(preview);
    const research = new ResearchPage(preview);
    await mockSessionStatus(preview);

    await test.step("Find Research from Overview", async () => {
      await shell.open();
      await expect(shell.heading).toHaveText("Overview");
      await expect(shell.workspace("Research")).toBeVisible();
      await captureGuideStep(preview, info, {
        title: "Find Research from Overview",
        body: "Open Overview to find Research in the Workspaces navigation.",
      });
    });

    await test.step("Locate the Research workspace", async () => {
      await shell.workspace("Research").click();
      await expect(shell.heading).toHaveText("Research");
      await expect(shell.workspace("Research")).toHaveAttribute(
        "aria-current",
        "page",
      );
      await expect(research.requestId).toBeVisible();
      await expect(research.signIn).toBeVisible();
      await expect(research.readOutcome).toBeDisabled();
      await captureGuideStep(preview, info, {
        title: "Open Research",
        body: "Select Research in Workspaces, then select Sign in. When sign-in returns you to Research, enter a Research Request ID and select Read outcome. The Gateway determines what you can view.",
      });
    });
  },
);
