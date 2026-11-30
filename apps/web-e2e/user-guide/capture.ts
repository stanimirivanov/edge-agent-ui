import type { Page, TestInfo } from "@playwright/test";

export async function captureGuideStep(
  page: Page,
  info: TestInfo,
  copy: { title: string; body: string },
) {
  if (process.env.EDGEAGENT_E2E_MODE !== "user-guide") return;

  const screenshot = await page.screenshot({ animations: "disabled" });
  await info.attach("guide-step", {
    contentType: "application/json",
    body: JSON.stringify({ ...copy, image: screenshot.toString("base64") }),
  });
}
