import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:4188";

export default defineConfig({
  testDir: "demo/yule/browser",
  use: {
    baseURL,
    browserName: "chromium",
    headless: true,
    reducedMotion: "reduce",
    launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH },
  },
  webServer: {
    // The demo imports the generator from dist.
    command: "npx tsc && npx vite --host 127.0.0.1 --port 4188 --strictPort",
    url: `${baseURL}/yule.html`,
  },
});
