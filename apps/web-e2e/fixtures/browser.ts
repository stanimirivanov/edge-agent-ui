import { test as base, type Page } from "@playwright/test";

export const test = base.extend<{ preview: Page }>({
  preview: async ({ page, baseURL }, use) => {
    if (!baseURL)
      throw new Error("The browser fixture requires a built preview");
    const origin = new URL(baseURL).origin;
    const unexpected: string[] = [];
    let pageErrors = 0;
    page.on("pageerror", () => {
      pageErrors += 1;
    });
    await page.context().route("**/*", (route) => {
      const request = route.request();
      if (
        new URL(request.url()).origin !== origin ||
        ["xhr", "fetch"].includes(request.resourceType())
      ) {
        unexpected.push(request.resourceType());
        return route.abort();
      }
      return route.continue();
    });
    await use(page);
    if (pageErrors > 0) {
      throw new Error(
        `The standalone preview raised ${pageErrors} uncaught browser error(s)`,
      );
    }
    if (unexpected.length > 0) {
      throw new Error(
        `The standalone preview made unexpected requests: ${unexpected.join(", ")}`,
      );
    }
  },
});

export { expect } from "@playwright/test";
export type { Page };
