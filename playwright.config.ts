import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1,
  reporter: [["html", { open: "never" }], ["list"]],
  testMatch: process.env.LIVE_SMOKE === "1" ? "**/live-smoke.spec.ts"
    : process.env.DEMO_FAILURE === "1" ? "**/failure-demo.spec.ts"
    : ["**/directory.spec.ts", "**/profile-companies.spec.ts"],
  outputDir: "test-results",
  use: {
    baseURL: "http://127.0.0.1:3127",
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "desktop",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1280, height: 800 },
      },
    },
    {
      name: "mobile",
      use: {
        ...devices["Pixel 7"],
      },
    },
  ],
  webServer: {
    command: "npm run start -- --hostname 127.0.0.1 --port 3127",
    url: "http://127.0.0.1:3127",
    reuseExistingServer: false,
    timeout: 180_000,
    env: process.env.LIVE_SMOKE === "1" ? {} : {
      DUMMYJSON_BASE_URL: "http://127.0.0.1:4011",
      NODE_OPTIONS: "--require ./e2e/dummyjson-preload.cjs",
    },
  },
});
