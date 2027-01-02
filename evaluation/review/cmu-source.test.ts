import { spawnSync } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { describe, expect, it } from "vitest";
import { parseCmuPhone, parseCmuRecords, selectCompatibleCmu } from "../corpus/cmu.js";
import { buildReference } from "./wordlikeness/model.js";

describe("CMU source records", () => {
  it("reads rows with their source lines, without comments and blank lines", () => {
    expect(parseCmuRecords("  Cat(02) K AE2 T XX  # note  \r\n;;; whole comment\n\nlast L AE1 S T")).toEqual([
      { line: 1, label: "Cat(02)", tokens: ["K", "AE2", "T", "XX"] },
      { line: 4, label: "last", tokens: ["L", "AE1", "S", "T"] },
    ]);
  });

  it.each(["AH", "AH3", "AH10", "B1", "ah0", "X", "1", "", "ER-1"])("does not coerce malformed phone %j", token => {
    expect(parseCmuPhone(token)).toBeNull();
  });

  it.each([0, 1, 2] as const)("keeps vowel stress %s explicit", stress => {
    expect(parseCmuPhone(`AH${stress}`)).toEqual({ kind: "vowel", raw: `AH${stress}`, base: "AH", stress });
    expect(parseCmuPhone(`ER${stress}`)).toEqual({ kind: "vowel", raw: `ER${stress}`, base: "ER", stress });
    expect(parseCmuPhone("R")).toEqual({ kind: "consonant", raw: "R", base: "R" });
  });
});

describe("wordlikeness compatibility population", () => {
  it("retains the first valid unlabelled form and exact first-exclusion order", () => {
    const text = ["bad(2) X", "can't X", "123 AH1", "café K AE1 F EY1", "empty", "cat K XX T", "cat K AE1 T",
      "CAT K AH1 T", "novowel K T", "cat(3) K AE1 T", "other AH0 DH ER0 # comment"].join("\n");
    const selected = selectCompatibleCmu(parseCmuRecords(text));
    expect(selected.entries.map(entry => [entry.spelling, entry.tokens])).toEqual([["cat", ["K", "AE1", "T"]], ["other", ["AH0", "DH", "ER0"]]]);
    expect(selected.excluded).toEqual({ alternate_pronunciation: 2, non_ascii_spelling: 3, unsupported_pronunciation: 2, duplicate_spelling: 1, no_vowel: 1 });
    expect(buildReference(text, "fixture").corpus.excluded).toEqual(selected.excluded);
  });

  it("does not infer a default pronunciation from a numbered alternative", () => {
    const selected = selectCompatibleCmu(parseCmuRecords("only(2) OW1 N L IY0\ninvalid X\ninvalid(2) IH1 N V AE0 L IH0 D"));
    expect(selected.entries).toEqual([]);
    expect(selected.excluded).toEqual({ alternate_pronunciation: 2, unsupported_pronunciation: 1 });
  });

  it("returns detached tokens and phone interpretations", () => {
    const records = parseCmuRecords("cat K AE1 T");
    const before = structuredClone(records);
    const selected = selectCompatibleCmu(records);
    expect(records).toEqual(before);
    selected.entries[0].tokens[0] = "B";
    selected.entries[0].phones[0].base = "B";
    expect(records).toEqual(before);
    expect(selectCompatibleCmu(records).entries[0].tokens).toEqual(["K", "AE1", "T"]);
  });

  it("preserves aggregate order invariance only when selected forms are unchanged", () => {
    const rows = ["cat K AE1 T", "bat B AE1 T", "about AH0 B AW1 T"];
    const a = buildReference(rows.join("\n"), "test");
    const b = buildReference([...rows].reverse().join("\n"), "test");
    expect(b.characters).toEqual(a.characters);
    expect(b.constituents).toEqual(a.constituents);
    expect(b.initial_onsets).toEqual(a.initial_onsets);
    const conflict = ["cat K AE1 T", "CAT K AH1 T"];
    expect(selectCompatibleCmu(parseCmuRecords(conflict.join("\n"))).entries[0].tokens).toEqual(["K", "AE1", "T"]);
    expect(selectCompatibleCmu(parseCmuRecords(conflict.reverse().join("\n"))).entries[0].tokens).toEqual(["K", "AH1", "T"]);
  });
});

describe("implementation provenance at the CLI", () => {
  it("keeps the historical model tied to its original implementation", async () => {
    const directory = await mkdtemp(join(tmpdir(), "cmu-provenance-test-"));
    try {
      const output = join(directory, "scores.json");
      const result = spawnSync(process.execPath, ["--import", "tsx", "evaluation/review/wordlikeness/cli.ts", "score",
        "--model", "evaluation/review/wordlikeness/artifacts/reference-v1.json",
        "--snapshot", "evaluation/review/studies/written-v1-baseline.json", "--out", output], { encoding: "utf8" });
      expect(result.status).not.toBe(0);
      expect(result.stderr).toContain("Reference model provenance mismatch");
      await expect(readFile(output)).rejects.toMatchObject({ code: "ENOENT" });
    } finally { await rm(directory, { recursive: true, force: true }); }
  });
});
