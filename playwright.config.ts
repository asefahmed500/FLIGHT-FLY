import { defineConfig } from "@playwright/test"

/**
 * FlightFly end-to-end QA harness.
 * Runs a REAL headed Chromium against a locally served build on a free port.
 * Override the target with QA_BASE_URL, or switch to headless with QA_HEADLESS=1.
 *
 * NOTE: reuseExistingServer is intentionally false. Ports like 3000/3100 are
 * commonly occupied by OTHER projects on this machine, and reusing whatever
 * answers there silently tests the wrong application. A dedicated port plus
 * a fresh server guarantees the suite always runs against FlightFly.
 */
export default defineConfig({
  testDir: "./tests/e2e",
  outputDir: "./tests/reports/artifacts",
  webServer: {
    command: "pnpm dev -p 3210",
    url: "http://localhost:3210",
    reuseExistingServer: false,
    timeout: 180_000,
    stdout: "ignore",
    stderr: "pipe",
  },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 120_000,
  expect: { timeout: 20_000 },
  reporter: [
    ["list"],
    ["html", { outputFolder: "tests/reports/html", open: "never" }],
    ["json", { outputFile: "tests/reports/results.json" }],
  ],
  use: {
    baseURL: process.env.QA_BASE_URL || "http://localhost:3210",
    browserName: "chromium",
    headless: process.env.QA_HEADLESS === "1",
    viewport: { width: 1440, height: 1000 },
    launchOptions: { args: ["--start-maximized"] },
    trace: "off",
    screenshot: "only-on-failure",
    video: "off",
    actionTimeout: 20_000,
    navigationTimeout: 60_000,
  },
})
