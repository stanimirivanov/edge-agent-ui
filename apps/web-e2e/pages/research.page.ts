import type { Page } from "@playwright/test";

export class ResearchPage {
  constructor(private readonly page: Page) {}

  get status() {
    return this.page.getByRole("status");
  }

  get outcome() {
    return this.page.getByRole("article", { name: "Research outcome" });
  }

  outcomeHeading(name: string) {
    return this.outcome.getByRole("heading", { name });
  }

  get ranking() {
    return this.outcome.getByRole("table", { name: "Ranking" });
  }

  rankingRow(position: number) {
    return this.ranking.getByRole("row").nth(position);
  }

  get evidenceReferences() {
    return this.outcome.getByText("Evidence references");
  }

  evidenceDigest(digest: string) {
    return this.outcome.getByText(digest);
  }

  get outcomeLinks() {
    return this.outcome.getByRole("link");
  }

  digestOnPage(digest: string) {
    return this.page.getByText(digest);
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
