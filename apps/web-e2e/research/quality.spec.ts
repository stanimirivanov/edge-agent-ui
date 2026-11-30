import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "../fixtures/browser";
import { ResearchPage } from "../pages/research.page";

test.use({ viewport: { width: 360, height: 740 } });

test("inspect the expired artifact and its evidence by keyboard on a narrow screen", async ({
  preview,
}) => {
  const research = new ResearchPage(preview);
  await research.open();
  const expired = research.sample("Expired artifact");
  await expired.focus();
  await preview.keyboard.press("Enter");
  await expect(expired).toBeFocused();
  await expect(expired).toHaveAttribute("aria-pressed", "true");

  const evidence = research.outcome.getByText("Evidence source", {
    exact: true,
  });
  await evidence.focus();
  await preview.keyboard.press("Enter");
  await expect(
    research.outcome.getByText("Synthetic daily bars"),
  ).toBeVisible();

  expect(
    await preview.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(360);

  const scan = await new AxeBuilder({ page: preview })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(scan.violations).toEqual([]);
});
