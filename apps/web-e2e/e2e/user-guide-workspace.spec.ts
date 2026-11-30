import { expect, test } from "../fixtures/browser";
import { ShellPage } from "../pages/shell.page";
import { captureGuideStep } from "../user-guide/capture";

test(
  "find Research and check whether it is available",
  { tag: "@user-guide" },
  async ({ preview }, info) => {
    const shell = new ShellPage(preview);

    await test.step("Read the Gateway connection status", async () => {
      await shell.open();
      await expect(shell.heading).toHaveText("Overview");
      await expect(shell.status).toHaveText("Gateway unavailable");
      await captureGuideStep(preview, info, {
        title: "Check the Gateway connection",
        body: "Open Overview and read the status above the heading. Gateway unavailable means the workspace cannot load research artifacts.",
      });
    });

    await test.step("Locate the Research workspace", async () => {
      await shell.workspace("Research").click();
      await expect(shell.heading).toHaveText("Research");
      await expect(shell.workspace("Research")).toHaveAttribute(
        "aria-current",
        "page",
      );
      await expect(shell.status).toHaveText("Gateway unavailable");
      await captureGuideStep(preview, info, {
        title: "Open Research",
        body: "Select Research in Workspaces. Check the status above the Research heading before looking for artifacts.",
      });
    });
  },
);
