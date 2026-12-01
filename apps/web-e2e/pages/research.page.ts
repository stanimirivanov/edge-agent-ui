import type { Page } from "@playwright/test";

export class ResearchPage {
  constructor(private readonly page: Page) {}

  get status() {
    return this.page.getByRole("status");
  }

  get outcome() {
    return this.page.getByRole("article", { name: "Research outcome" });
  }

  get requestId() {
    return this.page.getByRole("textbox", { name: "Request ID" });
  }

  get readOutcome() {
    return this.page.getByRole("button", { name: "Read outcome" });
  }

  sample(name: string) {
    return this.page.getByRole("button", { name });
  }

  async read(id: string) {
    await this.requestId.fill(id);
    await this.readOutcome.click();
  }

  open() {
    return this.page.goto("/research");
  }
}
