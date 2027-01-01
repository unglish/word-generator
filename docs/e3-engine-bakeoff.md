# Root engines

English uses `joint-rime-onset`, the default when you omit `root.engine`.
Use `phonotactics` to build roots from weighted phonemes without fitted root counts. To inspect the chosen engine and the returned root's shape plan,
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

## Building roots without a root dictionary

For a complete language with its own sounds, stress, spelling and no English
imports, see [Tamiku](../examples/tamiku.mts). It uses the
`@unglish/word-generator/core` entry point.

This example borrows the English sounds and spelling. It sets its own length
weights and stresses the first syllable. Each root has two syllables,
each with one starting consonant, one vowel and no ending consonant.

```ts
import { createGenerator, englishConfig } from "@unglish/word-generator";

const generator = createGenerator({
  ...englishConfig,
  phonology: { ...englishConfig.phonology, stress: { rule: "first" } },
  root: {
    engine: "phonotactics",
    generationWeights: {
      onsetLength: {
        monosyllabic: [[1, 1]], followingNucleus: [[1, 1]], default: [[1, 1]],
      },
      codaLength: {
        monosyllabic: {}, monosyllabicDefault: [[0, 1]],
        polysyllabicNonzero: [], zeroWeightMidWord: 1, zeroWeightEndOfWord: 1,
      },
      boundaryPolicy: { equalSonorityDrop: 0, risingCodaDrop: 0 },
    },
  },
  targets: {
    phonemeLengthWeights: [[4, 1]],
    phonemeToSyllableWeights: { 4: [[2, 1]] },
  },
});

const word = generator.generateWord({ seed: 26, morphology: false, trace: true });
console.log(word.trace?.engine, word.written.clean, word.pronunciation);
// phonotactics berry ˈbɛ.ri:
```

Inspect `word.lexical.root` for the sounds before surface pronunciation.
Here the root has four sounds, /b ɛ r i:/, even though the writer uses five letters.

- Each sound's weight in the onset, nucleus or coda is multiplied by its
  position weight. A zero rules it out. Explicit `nucleusWordPosition` weights
  take precedence over the syllable position. Each syllable has one nucleus.
- For a root with multiple syllables and no fixed initial length, the first
  onset uses `onsetLength.default`. Only a syllable immediately after an open
  syllable uses `onsetLength.followingNucleus`.
- The engine tries the planned cluster lengths first. It checks cluster limits,
  vowel and consonant combinations, and syllable joins as it draws. If it gets
  stuck, it can revisit an earlier sound or try another supported length.
  If no legal root fits the constraints, generation throws an error.
- The engine ignores `root.fittedRoots` even if inherited from an English
  config. It can use explicit edge length profiles, but it never samples
  coda sounds from dictionary counts. Set `root.hiatusPolicy.fallbackBridgeOnsets`
  explicitly if you want consonants inserted between unplanned adjacent vowels.
- With a [fixed stress rule](./pronunciation-config-migration.md#stress-schema),
  the engine chooses a vowel that can carry stress at the required position.
  With `"none"`, every vowel can be unstressed. With a fitted stress table,
  it keeps at least one vowel that can carry primary stress in an allowed
  position, then draws from the patterns that fit. If a suffix moves stress,
  a replacement vowel must also fit its position in the root. If no vowel
  fits the surrounding consonants, the engine searches again with the same
  syllable plan and affixes. It now requires a stressable vowel at the
  affected position as well. Each position can trigger this search once.
  `trace.morphology.stressRedraws` lists those positions, starting at zero,
  for the selected attempt.
- The example keeps English spelling. To get the same pronunciation without
  a written form, set `spelling: { writer: "none" }`. To supply one spelling
  per sound, use the [direct writer](../README.md#choosing-a-spelling).

## Fitted English roots

`joint-rime-onset` draws from the config's `root.fittedRoots`. English's are in
`src/config/data/american/e2-engine-tables-v2.json`. Rebuild them
with `npm run fit:engine-tables`. The tables split onset-to-nucleus and rime
distributions by stress level (`P`, `S`, `U`), and root-final rimes by root
length as well. `rootEndings` counts the whole endings of roots of three or more
syllables, `vowelPairs` two vowels in a row, and `onsetVowels` the vowels after
each whole onset. The `mono:P` rows include only
primary-stressed monosyllables. For coda fallback, `prepareRimes` exhausts
same-vowel fitted rimes across stress and position rows before trying codas
without a vowel match. See [planned stress](./fitted-stress.md#planned-before-sounds).

Run `npm run smoke:package-engines` to test both engines in a fresh npm
consumer. After a build, `npm run demo:check-worker-sync` checks the demo worker.

## Replaying the sound-first experiment

The `sound-first` module and its data have been removed. To replay that
experiment or use `legacy-weighted`, use the
[earlier code and instructions](https://github.com/unglish/word-generator/blob/9aec729ecb7a31f964a2287e3c6bc957132a1f9e/docs/e3-engine-bakeoff.md#replaying-the-sound-first-experiment)
together. Only that experiment recorded `interludePlan` and `derivedBoundaries`.

## Earlier engines

The experimental IDs `independent`, `vowel-neighbor`, and `joint-rime` were retired after the comparison. The archive contains the five engine implementations, their tests, the fitting tools, and instructions for replaying the comparison. [Five-engine archive](https://github.com/unglish/word-generator/tree/archive/issue-555-engine-bakeoff/evaluation/experiments/issue-555-e3)
