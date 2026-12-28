# English root engines

`joint-rime-onset` is the only built-in root engine. Omitting `root.engine`
selects it. To inspect the chosen engine and the returned root's shape plan,
use the public generator with tracing enabled.

```ts
import { createGenerator, englishConfig } from "@unglish/word-generator";

const generator = createGenerator(englishConfig);
const word = generator.generateWord({ seed: 588, trace: true });
console.log(word.trace?.engine, word.trace?.syllablePlans);
```

The pipeline chooses the root's phoneme and syllable counts. The engine then
uses the same `set_constraints` stream to choose the final coda length, the
initial onset length and where adjacent vowels can occur, in that order.
Each retry keeps those choices and draws a new syllable plan from `plan_shape`.

The engine draws from the config's `root.fittedRoots`. English's are in
`src/config/data/american/e2-engine-tables-v2.json`. Rebuild them
with `npm run fit:engine-tables`. The tables split onset-to-nucleus and rime
distributions by stress level (`P`, `S`, `U`), and root-final rimes by root
length as well. `rootEndings` counts the whole endings of roots of three or more
syllables, `vowelPairs` two vowels in a row, and `onsetVowels` the vowels after
each whole onset. The `mono:P` rows include only
primary-stressed monosyllables. For coda fallback, `prepareRimes` exhausts
same-vowel fitted rimes across stress and position rows before trying codas
without a vowel match. See [planned stress](./fitted-stress.md#planned-before-sounds).

Run `npm run smoke:package-engines` to test the shipped engine in a fresh npm
consumer. After a build, `npm run demo:check-worker-sync` checks the demo worker.

## Replaying the sound-first experiment

The `sound-first` module and its data have been removed. To replay that
experiment or use `legacy-weighted`, use the
[earlier code and instructions](https://github.com/unglish/word-generator/blob/9aec729ecb7a31f964a2287e3c6bc957132a1f9e/docs/e3-engine-bakeoff.md#replaying-the-sound-first-experiment)
together. Only that experiment recorded `interludePlan` and `derivedBoundaries`.

## Earlier engines

The experimental IDs `independent`, `vowel-neighbor`, and `joint-rime` were retired after the comparison. The archive contains the five engine implementations, their tests, the fitting tools, and instructions for replaying the comparison. [Five-engine archive](https://github.com/unglish/word-generator/tree/archive/issue-555-engine-bakeoff/evaluation/experiments/issue-555-e3)
