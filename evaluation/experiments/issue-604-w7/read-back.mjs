import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import assert from "node:assert/strict";
import { aligned } from "./reference.mjs";
import { LetterReader, read, scores } from "./reader.ts";
import { foldOf, FOLD_COUNT } from "../../corpus/real-word-score.ts";
import { arms } from "./arms.mjs";

const profile = JSON.parse(readFileSync(new URL("../../quality/protocol.json", import.meta.url))).profiles.find(
  (p) => p.id === "lexicon-bare",
);
const inputs = aligned.map(({ spelling, fold, pairs }) => ({
  spelling,
  fold,
  syllables: pairs.flatMap((p) => p.sounds).filter((s) => s.slot === "nucleus").length,
  pairs: pairs.map((p) => ({ letters: p.letters, sounds: p.sounds.map((s) => s.sound) })),
}));
const reader = new LetterReader(inputs);
const groups = Array.from({ length: FOLD_COUNT }, () => new Map());
for (const seed of profile.seeds.development) {
  const batch = gunzipSync(readFileSync(profile.id + "-" + seed + ".jsonl.gz"))
    .toString()
    .trim()
    .split("\n");
  for (const line of batch) {
    const { words } = JSON.parse(line);
    words.forEach(({ spelling, root, template }, i) => {
      assert.equal(template, "bare");
      const group = groups[foldOf(spelling)];
      const key = spelling + "|" + root;
      if (!group.has(key))
        group.set(
          key,
          arms.map(() => 0),
        );
      group.get(key)[i]++;
    });
  }
}
const blank = () => ({ words: 0, exact: 0, consonant: 0, vowel: 0, either: 0 });
const result = Object.fromEntries([...arms, "reference"].map((arm) => [arm, blank()]));
function score(spelling, intended, record) {
  const s = scores(read(reader, spelling, intended), intended);
  const c = s.weakestConsonant < 0.02,
    v = s.weakestVowel < 0.001;
  for (const [arm, mult] of record) {
    const r = result[arm];
    r.words += mult;
    if (s.exact) r.exact += mult;
    if (c) r.consonant += mult;
    if (v) r.vowel += mult;
    if (c || v) r.either += mult;
  }
}
for (const [fold, group] of groups.entries()) {
  reader.setFold(fold);
  for (const w of inputs)
    if (w.fold === fold)
      score(
        w.spelling,
        w.pairs.flatMap((p) => p.sounds),
        [["reference", 1]],
      );
  for (const [key, counts] of group) {
    const [spelling, root] = key.split("|");
    score(
      spelling,
      root.split(" "),
      arms.map((arm, i) => [arm, counts[i]]),
    );
  }
}
for (const a of arms) assert.equal(result[a].words, 50000);
writeFileSync("read-back.json", JSON.stringify(result, null, 2) + "\n");
console.log(result);
