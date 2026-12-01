import type { Page } from "./browser";

export const sessionPath = "/browser/v1/session";
export const noStore = { "Cache-Control": "no-store" };

export function mockSessionStatus(
  page: Page,
  status = 401,
  session = "sign_in_required",
) {
  return page.route(sessionPath, (route) =>
    route.fulfill({ status, headers: noStore, json: { status: session } }),
  );
}
