import { render } from "@solidjs/testing-library";
import { expect, test } from "vitest";
import { ResearchPage } from "./ResearchPage";

test("explains why research artifacts are unavailable", () => {
  const view = render(() => <ResearchPage />);
  expect(view.getByRole("heading", { name: "Research" })).toBeTruthy();
  expect(
    view.getByText(
      "Research artifacts are unavailable while Gateway is disconnected.",
    ),
  ).toBeTruthy();
});
