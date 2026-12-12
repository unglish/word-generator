import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";

const text = readFileSync(process.argv[2], "utf8");
const { source } = JSON.parse(
  readFileSync(new URL("../../../src/core/writers/data/fitted-writer-v1.json", import.meta.url)),
);
assert.equal(createHash("sha256").update(text).digest("hex"), source.alignedDigest);
export const aligned = text
  .trim()
  .split("\n")
  .map((l) => JSON.parse(l));
assert.equal(aligned.length, 20848);
