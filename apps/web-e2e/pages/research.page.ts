import type { Page } from "@playwright/test";

export class ResearchPage {
  constructor(private readonly page: Page) {}

  get status() {
    return this.page.getByRole("status");
  }

  get outcome() {
    return this.page.getByRole("article", { name: "Research outcome" });
  }

  sample(name: string) {
    return this.page.getByRole("button", { name });
  }

  open() {
    return this.page.goto("/research");
  }
}
