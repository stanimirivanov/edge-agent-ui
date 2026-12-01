import { expect, test } from "../fixtures/browser";
import { ResearchPage } from "../pages/research.page";
import { captureGuideStep } from "../user-guide/capture";

test(
  "inspect synthetic Research outcomes and their evidence",
  { tag: "@user-guide" },
  async ({ preview }, info) => {
    const research = new ResearchPage(preview);
    await test.step("Read a published Research artifact", async () => {
      await research.open();
      await expect(research.previewStatus).toHaveText(
        "Synthetic research preview",
      );
      await expect(research.sample("Published artifact")).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      await expect(
        research.outcome.getByRole("heading", { name: "Published artifact" }),
      ).toBeVisible();
      await expect(research.outcome).toContainText("RA-SYN-018");
      await expect(research.outcome).toContainText("15:10:00 UTC");
      await research.outcome
        .getByText("Evidence source", { exact: true })
        .click();
      await expect(
        research.outcome.getByText("Synthetic daily bars"),
      ).toBeVisible();
      await expect(research.outcome.getByText("EV-SYN-018")).toBeVisible();
      await expect(
        research.outcome.getByText("15:08:30 UTC", { exact: false }),
      ).toBeVisible();
      await captureGuideStep(preview, info, {
        title: "Read a published Research artifact",
        body: "In the synthetic Research preview, select Published artifact and check the decision cutoff. Open Evidence source to see the dataset and when it was available.",
      });
    });
    await test.step("Compare the expired artifact", async () => {
      await research.sample("Expired artifact").click();
      await expect(preview).toHaveURL(/sample=expired$/);
      await preview.reload();
      await expect(research.sample("Expired artifact")).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      await expect(
        research.outcome.getByRole("heading", { name: "Expired artifact" }),
      ).toBeVisible();
      await expect(research.outcome).toContainText("RA-SYN-018");
      await expect(research.outcome).toContainText("15:10:00 UTC");
      await expect(research.outcome).toContainText("Expired at");
      await expect(research.outcome).toContainText("15:40:00 UTC");
      await research.outcome
        .getByText("Evidence source", { exact: true })
        .click();
      await expect(research.outcome.getByText("EV-SYN-018")).toBeVisible();
      await expect(
        research.outcome.getByText("15:08:30 UTC", { exact: false }),
      ).toBeVisible();
      await captureGuideStep(preview, info, {
        title: "Compare the expired artifact",
        body: "Select Expired artifact. Check Expired at separately from Decision cutoff. The artifact reference and its source still identify the original result.",
      });
    });
    await test.step("Understand an abstention", async () => {
      await research.sample("Abstention").click();
      await expect(
        research.outcome.getByRole("heading", { name: "Abstention" }),
      ).toBeVisible();
      await expect(research.outcome).toContainText("RQ-SYN-021");
      await expect(research.outcome).toContainText("Insufficient history");
      await expect(research.outcome).toContainText(
        "12 of 30 required trading sessions",
      );
      await expect(
        research.outcome.getByText("Research artifact", { exact: true }),
      ).toHaveCount(0);
      await expect(
        research.outcome.getByText("Expired at", { exact: true }),
      ).toHaveCount(0);
      await research.outcome
        .getByText("Evidence source", { exact: true })
        .click();
      await expect(research.outcome.getByText("EV-SYN-021")).toBeVisible();
      await expect(
        research.outcome.getByText("15:06:00 UTC", { exact: false }),
      ).toBeVisible();
      await captureGuideStep(preview, info, {
        title: "Understand an abstention",
        body: "Select Abstention and read the reason the request ended. Open Evidence source to compare the 12 available trading sessions with the 30 the request required.",
      });
    });
  },
);
