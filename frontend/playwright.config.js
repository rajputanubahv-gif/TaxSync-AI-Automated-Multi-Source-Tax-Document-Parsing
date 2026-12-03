// Browser tests: npm run build, then npm run test:e2e (first time: npx playwright install chromium).
// Starts its own throw-away backend (backend/scripts/e2e_server.py: temporary database, fake models, no e-mail),
// so your real accounts and documents are never touched.
import { defineConfig, devices } from "@playwright/test";

const win = process.platform === "win32";
const python = process.env.PYTHON || (win ? "..\\backend\\.venv\\Scripts\\python.exe" : "../backend/.venv/bin/python");
const port = Number(process.env.E2E_PORT || 5077);

export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { outputFolder: "e2e-report", open: "never" }]] : "list",
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], viewport: { width: 1360, height: 900 } } }],
  webServer: {
    command: `"${python}" ../backend/scripts/e2e_server.py`,
    url: `http://127.0.0.1:${port}/api/health`,
    env: { E2E_PORT: String(port) },
    reuseExistingServer: false,
    timeout: 180_000,
    stdout: "pipe",
  },
});
