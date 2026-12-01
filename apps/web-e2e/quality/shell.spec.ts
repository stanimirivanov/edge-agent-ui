import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "../fixtures/browser";
import { mockSessionStatus } from "../fixtures/gateway";
import { ResearchPage } from "../pages/research.page";
import { ShellPage } from "../pages/shell.page";

test.use({ viewport: { width: 360, height: 740 } });

test("the narrow workspace can be used with a keyboard", async ({
  preview,
}) => {
  const shell = new ShellPage(preview);
  await shell.open();
  await expect(shell.workspace("Research")).toBeInViewport();

  await preview.keyboard.press("Tab");
  await expect(
    preview.getByRole("link", { name: "Skip to content" }),
  ).toBeFocused();
  await preview.keyboard.press("Enter");
  await expect(preview.getByRole("main")).toBeFocused();

  expect(
    await preview.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(360);
});

test("Research has no automated accessibility violations", async ({
  preview,
}) => {
  const shell = new ShellPage(preview);
  const research = new ResearchPage(preview);
  await mockSessionStatus(preview);
  await shell.open("/research");
  await expect(shell.heading).toHaveText("Research");
  await expect(research.signIn).toBeVisible();

  const scan = await new AxeBuilder({ page: preview })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();

  expect(scan.violations).toEqual([]);
});
