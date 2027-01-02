import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { captureGoldenOutput, GOLDEN_VARIETIES } from "../test-support/golden-output.js";

it.each(GOLDEN_VARIETIES)("makes the recorded words of $name", ({ config, fixture }) => {
  const hint = "Generated words changed. If that is meant, run `npm run golden:update` and review the diff.";
  expect(captureGoldenOutput(config), hint).toBe(readFileSync(fixture, "utf8"));
});
