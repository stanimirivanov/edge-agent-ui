import { defineConfig } from "@playwright/test";

const port = Number(process.env.EDGEAGENT_E2E_PORT ?? 4173);
if (!Number.isSafeInteger(port) || port < 1024 || port > 65535) {
  throw new Error(
    "EDGEAGENT_E2E_PORT must be an integer between 1024 and 65535",
  );
}

const baseURL = `http://127.0.0.1:${port}`;
export default defineConfig({
  testDir: ".",
  outputDir: "../../test-results",
  forbidOnly: true,
  retries: 0,
  workers: 2,
  use: { baseURL, browserName: "chromium", serviceWorkers: "block" },
  projects: [
    { name: "browser", testMatch: "e2e/**/*.spec.ts" },
    { name: "browser-quality", testMatch: "quality/**/*.spec.ts" },
  ],
  webServer: {
    command: `pnpm --filter @edge-agent/web preview --host 127.0.0.1 --port ${port} --strictPort`,
    url: baseURL,
    reuseExistingServer: false,
  },
});
