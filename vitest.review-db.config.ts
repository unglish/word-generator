import { defineConfig } from "vitest/config";
import { localEnvironment } from "./evaluation/review/db-helpers.js";

const { url, secret, publishable } = localEnvironment();

export default defineConfig({ test: {
  include: ["evaluation/review/**/*.db.test.ts"], environment: "node", fileParallelism: false,
  testTimeout: 30000, hookTimeout: 30000, dangerouslyIgnoreUnhandledErrors: false,
  env: { REVIEW_TEST_URL: url, REVIEW_TEST_SECRET: secret, REVIEW_TEST_KEY: publishable },
} });
