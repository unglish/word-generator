import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync, gzipSync } from "node:zlib";
import { createGenerator } from "../x5-four-syllable-joint/engine-wider/src/index.js";
import type { Syllable } from "../x5-four-syllable-joint/engine-wider/src/types.js";
import { withExperimentalRootStress } from "../x5-four-syllable-joint/engine-wider/src/core/experimental-root-stress.js";
import { loadSurfaceScorer, projectSurface } from "../x5-four-syllable-joint/engine-wider/evaluation/quality/uci/reference.js";
import { profiles, targets } from "../x5-four-syllable-joint/engine-wider/evaluation/x2/config.js";
import { jointStrategies } from "../x5-four-syllable-joint/engine-wider/evaluation/x2/joint-strategies.js";
import { vowelDistance } from "../x5-four-syllable-joint/engine-wider/evaluation/x2/phonological-preview.js";

const packet = fileURLToPath(new URL("../x5-four-syllable-joint/", import.meta.url));
const output = resolve(process.argv[2] ?? fileURLToPath(new URL("./", import.meta.url)));
process.chdir(join(packet, "engine-wider"));
process.env.X2_RHYTHM_VARIANT = "stable-topup";
process.env.X2_RHYTHM_FIT = "evaluation/x2/fits/stable-topup.json";
const variants = await jointStrategies(join(packet, "wider-final-fit.json"));
const reference = await loadSurfaceScorer();
const labels = ["C", "O"] as const;
const generators = labels.map(arm => createGenerator(withExperimentalRootStress(targets.production, { stress: variants[arm] })));
const records: string[] = [];
const seen = new Set<string>();

function contour(syllables: readonly Pick<Syllable, "stress">[]) {
  return syllables.map(s => s.stress === "ˈ" ? "1" : s.stress === "ˌ" ? "2" : "0").join("");
}

for (const profile of profiles) {
  for (let block = 0; block < 15; block++) {
    const prefix = join(packet, "replication", ["production", profile.id, block].join("-"));
    const shard = JSON.parse(await readFile(prefix + ".json", "utf8"));
    assert.equal(shard.reference, reference.descriptorSha256);
    const indices = labels.map(arm => 1 + shard.labels.indexOf(arm));
    assert(indices.every(i => i > 0));
    const source = gunzipSync(await readFile(prefix + ".pairs.gz")).toString("utf8").trimEnd();
    const counts = { total: 0, scored: 0, wins: 0, ties: 0, losses: 0, delta: 0 };
    const distances = [0, 0];
    for (const line of source.split("\n")) {
      const row = JSON.parse(line);
      const key = row[0];
      const archived = indices.map(i => row[i]);
      assert.equal(archived[0].r.length, archived[1].r.length);
      if (archived[0].r.length !== 4) continue;
      assert.match(key, /^[a-f0-9]{16}$/);
      assert(!seen.has(profile.id + "/" + key));
      seen.add(profile.id + "/" + key);
      const words = generators.map((generator, i) => {
        const rolls = [key.slice(0, 8), key.slice(8)].map(hex => Number.parseInt(hex, 16) / 2 ** 32);
        const word = generator.generateWord({ ...profile.options, trace: true, rand: () => {
          const roll = rolls.shift();
          assert(roll !== undefined);
          return roll;
        } });
        assert.equal(rolls.length, 0);
        assert.equal(word.trace?.random?.key, key);
        assert(word.trace?.selection && word.lexical);
        const projection = projectSurface(word);
        const score = projection.kind === "projected" ? reference.scorer.score(projection.phones)?.bigram.percentile ?? null : null;
        const actual = [word.written.clean, word.pronunciation, contour(word.lexical.root), contour(word.syllables),
          word.trace.selection.selectedAttempt, word.trace.selection.attemptsExecuted, word.trace.summary.morphologyApplied, score];
        const { text, ipa, r, s, w, e, t, i: savedScore } = archived[i];
        assert.deepEqual(actual, [text, ipa, r, s, w, e, t, savedScore], key);
        return word;
      });
      const [stable, candidate] = archived;
      const switched = stable.w !== candidate.w;
      let mechanism = "winner switch";
      let vowel = null;
      if (!switched) {
        const distance = vowelDistance(words[0].syllables, words[1].syllables);
        assert(distance === 0 || distance === 1, key);
        distances[distance]++;
        if (distance === 1) {
          mechanism = "one vowel";
          for (const [slot, syllable] of words[0].syllables.entries()) {
            for (const [index, phone] of syllable.nucleus.entries()) {
              const after = words[1].syllables[slot].nucleus[index].sound;
              if (phone.sound !== after) vowel = { syllable: slot + 1, before: phone.sound, after };
            }
          }
          assert(vowel);
        } else if (stable.s !== candidate.s) mechanism = "stress contour";
        else if (stable.ipa !== candidate.ipa) mechanism = "other rendering";
        else mechanism = "same pronunciation";
      }
      counts.total++;
      const delta = stable.i === null || candidate.i === null ? null : candidate.i - stable.i;
      if (delta !== null) {
        counts.scored++;
        counts.delta += delta;
        counts[delta > 0 ? "wins" : delta < 0 ? "losses" : "ties"]++;
      }
      records.push(JSON.stringify({ profile: profile.id, block, key, mechanism, vowel, delta, C: stable, O: candidate }));
    }
    const expected = shard.arms.A.counts;
    assert.equal(counts.total, expected["length/4"]);
    for (const [i, count] of distances.entries()) assert.equal(count, expected["preview/sameWinnerVowelDistance/" + i] ?? 0);
    const paired = shard.pairs["O-C/root4"];
    assert.deepEqual([counts.scored, counts.wins, counts.losses, counts.ties], [paired.n, paired.wins, paired.losses, paired.ties]);
    assert(Math.abs(counts.delta - paired.delta) < 1e-7);
    console.log(profile.id, block, counts.total);
  }
}
await writeFile(join(output, "population.jsonl.gz"), gzipSync(records.join("\n") + "\n"));
