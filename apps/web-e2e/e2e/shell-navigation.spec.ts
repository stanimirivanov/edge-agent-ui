import { expect, test } from "../fixtures/browser";
import { ShellPage } from "../pages/shell.page";

test("open Research directly and return to Overview", async ({ preview }) => {
  const shell = new ShellPage(preview);
  await shell.open("/research");
  await expect(shell.heading).toHaveText("Research");
  await expect(shell.status).toHaveText("Gateway unavailable");
  await expect(shell.workspace("Research")).toHaveAttribute(
    "aria-current",
    "page",
  );
  await shell.workspace("Overview").click();
  await expect(preview).toHaveURL(/\/$/);
  await expect(shell.heading).toHaveText("Overview");
});
