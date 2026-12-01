import { render } from "@solidjs/testing-library";
import { expect, test } from "vitest";
import { ResearchPage } from "./ResearchPage";

test("offers a Request ID form before an outcome is requested", () => {
  const view = render(() => (
    <ResearchPage
      canSignOut
      outcome={undefined}
      readOutcome={() => {}}
      session="authenticated"
      signInPath="/browser/v1/session/sign-in"
      signOut={() => {}}
    />
  ));
  expect(view.getByRole("heading", { name: "Research" })).toBeTruthy();
  expect(view.getByRole("textbox", { name: "Request ID" })).toBeTruthy();
  expect(view.getByRole("button", { name: "Read outcome" })).toBeTruthy();
  expect(view.queryByRole("article", { name: "Research outcome" })).toBeNull();
});
