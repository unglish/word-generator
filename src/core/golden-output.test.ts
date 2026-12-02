import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  captureGoldenOutput, GOLDEN_ENGINES, GOLDEN_UPDATE_COMMAND, serializeGoldenOutput, type GoldenOutput,
} from "../test-support/golden-output.js";

// Compare the registered engines against the same four public-API cases.
describe.each(GOLDEN_ENGINES)("golden output for $id", ({ id, fixture }) => {
  const serialized = readFileSync(fixture, "utf8");
  const recorded = JSON.parse(serialized) as GoldenOutput;
  const current = captureGoldenOutput(id);
  const hint = `Generated output or stage draw counts changed. If that is intended, run \`${GOLDEN_UPDATE_COMMAND}\` and commit the reviewed fixture diff; see CONTRIBUTING.md on what a moved draw count means.`;

  it.each(current.cases.map(golden => [golden.name, golden] as const))("matches the recorded words for %s", (name, golden) => {
    const expected = recorded.cases.find(entry => entry.name === name);
    expect(expected, hint).toBeDefined();
    expect(golden, hint).toEqual(expected);
  });

  // Also catches added or removed cases and hand edits to the fixture.
  it("is byte-identical to what the update script writes", () => {
    expect(serialized, hint).toBe(serializeGoldenOutput(current));
  });
});
