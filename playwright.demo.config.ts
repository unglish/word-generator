import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.DEMO_E2E_PORT ?? 4175);

export default defineConfig({
  testDir: "demo/browser",
  fullyParallel: true,
  workers: 2,
  timeout: 120000,
  expect: { timeout: 30000 },
  retries: 0,
  use: { baseURL: `http://127.0.0.1:${port}`, trace: "retain-on-failure" },
  projects: [{ name: "desktop", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `npm run build && npx vite preview --host 127.0.0.1 --port ${port} --strictPort`,
    url: `http://127.0.0.1:${port}/index.html`,
    reuseExistingServer: false,
    timeout: 600000,
  },
});
