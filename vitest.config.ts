import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const isCI = process.env.CI === "true";

export default defineConfig({
  test: {
    // CI runs tests before dist exists. The browser build uses dist so the
    // classic word worker stays self-contained instead of importing a chunk.
    alias: { "../../dist/index.js": fileURLToPath(new URL("./src/index.ts", import.meta.url)) },
    // Avoid intermittent birpc timeout flake ("onTaskUpdate") seen in forks pool.
    pool: "threads",
    // High-core local hosts otherwise saturate CPUs and time out statistical samples.
    maxWorkers: 4,
    // Each worker loads the engine and its data once, not once per test file.
    isolate: false,
    include: [
      "src/**/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}",
      "scripts/lib/phoneme-calibration.test.ts",
      "evaluation/quality/**/*.test.ts",
      "demo/vocal/*.test.ts",
      "demo/yule/**/*.test.ts",
      "demo/nye/**/*.test.ts",
    ],
    exclude: ["src/**/*.perf.test.ts", "**/node_modules/**"],
    environment: "node",
    // Files run in parallel on CI too. CI used to be forced to one worker to
    // dodge a worker-RPC timeout ("onTaskUpdate"). Re-checked 2026-11-10 (#377):
    // 10 parallel runs on ubuntu-latest (4 vCPU), 5 of them set to
    // fail on unhandled errors, all passed with no RPC or unhandled errors,
    // and `npm test` dropped from 289-505 s serial to 165-318 s.
    // Extend timeouts for long-running statistical tests
    testTimeout: isCI ? 120_000 : 60_000,
    teardownTimeout: isCI ? 30_000 : 10_000,
  },
});
