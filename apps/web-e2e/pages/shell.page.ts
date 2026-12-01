import type { Page } from "@playwright/test";

export class ShellPage {
  constructor(private readonly page: Page) {}

  get heading() {
    return this.page.getByRole("heading", { level: 1 });
  }

  workspace(name: "Overview" | "Research") {
    return this.page.getByRole("navigation").getByRole("link", { name });
  }

  open(path: "/" | "/research" = "/") {
    return this.page.goto(path);
  }
}
