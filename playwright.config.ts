import { defineConfig, devices } from "@playwright/test";

/**
 * E2E runs against a production build, so it exercises the same rendering and
 * caching behaviour users get. Storage is in-memory and shared by all tests in a
 * run: tests must create their own data (unique titles) and never assume an empty list.
 *
 * Parallel worktrees: set E2E_PORT to the slice's port (docs/roadmap/DELIVERY-ROADMAP.md §7). Outside CI an existing
 * server on the port is reused, so never share a port between worktrees.
 */
const PORT = Number(process.env.E2E_PORT ?? 3100);
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `pnpm build && pnpm start --port ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
