import type { Page } from "@playwright/test";

export class ResearchPage {
  constructor(private readonly page: Page) {}

  get status() {
    return this.page.getByRole("status", { name: "Research lookup" });
  }

  get sessionStatus() {
    return this.page.getByRole("status", { name: "Browser session" });
  }

  get previewStatus() {
    return this.page.getByRole("status", { name: "Research preview" });
  }

  get signIn() {
    return this.page.getByRole("link", { name: "Sign in", exact: true });
  }

  get signOut() {
    return this.page.getByRole("button", { name: "Sign out of EdgeAgent" });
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
