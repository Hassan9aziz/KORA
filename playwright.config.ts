import { defineConfig } from "@playwright/test"
export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 45000,
  workers: 1,
  use: {
    baseURL: "http://127.0.0.1:8555",
    channel: process.env.CI ? undefined : "msedge",
    headless: true,
    viewport: { width: 1360, height: 900 },
    trace: "retain-on-failure",
  },
  webServer: {
    command:
      "pnpm exec vite --config vite.desktop.config.ts --host 127.0.0.1 --port 8555",
    url: "http://127.0.0.1:8555",
    reuseExistingServer: !process.env.CI,
  },
})
