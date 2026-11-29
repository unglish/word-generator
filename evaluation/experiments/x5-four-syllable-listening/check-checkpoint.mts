import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import { createGenerator, englishConfig } from "../../../src/index.js";
import { withExperimentalRootStress } from "../../../src/core/experimental-root-stress.js";
import { profiles } from "../../../evaluation/x2/config.js";
import { strategies } from "../../../evaluation/x2/strategies.js";
import { createGenerator as beforeGenerator, englishConfig as beforeConfig } from "../x5-four-syllable-joint/base/src/index.js";
import { withExperimentalRootStress as beforeExperiment } from "../x5-four-syllable-joint/base/src/core/experimental-root-stress.js";
import { strategies as beforeStrategies } from "../x5-four-syllable-joint/base/evaluation/x2/strategies.js";

const here = new URL("./", import.meta.url);
const base = new URL("../x5-four-syllable-joint/base/evaluation/x2/fits/", here);
const work = new URL("../../../evaluation/x2/fits/", here);
process.env.X2_RHYTHM_VARIANT = "stable-topup";
process.env.X2_RHYTHM_FIT = fileURLToPath(new URL("stable-topup.json", base));
const old = beforeGenerator(beforeExperiment(beforeConfig, { stress: (await beforeStrategies(fileURLToPath(base), 5)).C }));
process.env.X2_RHYTHM_FIT = fileURLToPath(new URL("stable-topup.json", work));
const revised = createGenerator(withExperimentalRootStress(englishConfig, { stress: (await strategies(fileURLToPath(work), 5)).C }));
const ordinary = beforeGenerator(beforeConfig);

function forKey(key: string) {
  const draws = [key.slice(0, 8), key.slice(8)].map(s => Number.parseInt(s, 16) / 2 ** 32);
  return () => {
    const draw = draws.shift();
    assert(draw !== undefined);
    return draw;
  };
}

let lexicon = 0;
let text = 0;
let forced = 0;
const data = gunzipSync(await readFile(new URL("population.jsonl.gz", here))).toString("utf8").trimEnd();
for (const line of data.split("\n")) {
  const { profile, key, C } = JSON.parse(line);
  const p = profiles.find(p => p.id === profile);
  assert(p);
  const current = revised.generateWord({ ...p.options, trace: true, rand: forKey(key) });
  const previous = old.generateWord({ ...p.options, trace: false, rand: forKey(key) });
  const { trace, ...generated } = current;
  assert.deepEqual(generated, previous, key);
  assert.equal(trace?.random?.key, key);
  assert.deepEqual([current.written.clean, current.pronunciation, trace?.selection?.selectedAttempt, trace?.selection?.attemptsExecuted],
    [C.text, C.ipa, C.w, C.e], key);
  lexicon++;
}
for (const morphology of [true, false]) {
  for (let syllableCount = 1; syllableCount <= 7; syllableCount++) {
    for (let seed = 0; seed < 64; seed++) {
      const input = { mode: "lexicon", syllableCount, seed, morphology } as const;
      assert.deepEqual(revised.generateWord(input), old.generateWord(input), JSON.stringify(input));
      forced++;
    }
  }
  for (let seed = 0; seed < 1000; seed++) {
    const input = { mode: "text", seed, trace: true, morphology } as const;
    assert.deepEqual(revised.generateWord(input), ordinary.generateWord(input), String(seed));
    text++;
  }
}
console.log(lexicon, "lexicon words match the checkpoint and its archived attempt choices.");
console.log(forced, "additional lexicon words match over all seven supported forced root lengths.");
console.log(text, "text words and complete traces match the ordinary checkpoint generator.");
