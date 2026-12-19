# English root engines

English selects `joint-rime-onset`. Select `legacy-weighted` explicitly to replay the previous English engine. A language config that omits `rootEngine` uses `legacy-weighted`.

Both `joint-rime-onset` and `sound-first` read `src/core/engines/data/e2-engine-tables-v2.json` (`FITTED_ENGINE_TABLES_VERSION = "e2-engine-tables-v2"`, built via `npm run fit:engine-tables` with `weighting: "distinct"` and `monoExcludedUnstressed: 5`). The `v2` tables split onset→nucleus and rime distributions by stress level (`P`, `S`, `U`) and keep only primary-stressed monosyllables under `mono:P`, which both engines pair with closure conditioning on monosyllables. For coda fallback, `prepareRimes` exhausts same-vowel fitted rimes across stress-keyed and position-only rows before falling back to vowel-blind codas.

## Replaying the sound-first experiment

The npm tarball includes the experimental module and its English tables. Its deep import and the trace fields `interludePlan` and `derivedBoundaries` are experimental and may change between releases.

In an installed tarball, import `@unglish/word-generator/dist/core/engines/sound-first.js` once, then select `rootEngine: "sound-first"`. With a written-length band in the config, sound-first accepts a phoneme-matching root one letter outside its preferred spelling range from the first try. The root must still fall inside the outer band. English sets no band. [Root letter-length acceptance](../README.md#root-letter-length-acceptance)

In a source checkout, import the experimental module once to register its factory and English data. Then select it through the public generator.

```ts
import { createGenerator, englishConfig } from "../src/index.js";
import "../src/core/engines/sound-first.js";

const generator = createGenerator({ ...englishConfig, rootEngine: "sound-first" });
const word = generator.generateWord({ seed: 588, trace: true });
```

For a root with several vowels, the planner allocates a total number of consonants to each gap. For each gap the sampler draws the entire consonant group and next vowel together from the English corpus, conditioned on the preceding vowel and requested length. If that context has no legal observation, it pools across preceding vowels and then tries the nearest available lengths. The initial onset, first vowel and final coda use the fitted engine's edge distributions. A monosyllable uses its existing edge plan.

In roots of three or more syllables, the planner weights each gap length by its observed frequency at that position, while preserving the root’s consonant budget. The sampler also conditions each sound sequence on whether the next vowel belongs to an internal syllable or the final syllable. It combines the counts observed in that position with the pooled distribution. Each distinct outcome observed in the position contributes one observation's worth of pooled weight. A context with no positional observations uses the pooled distribution. Two-syllable roots use the pooled distribution directly.

The boundary rule takes the longest suffix of each consonant group attested word-initially in at least three distinct audited stems. Any remaining consonants end the preceding syllable. The sampler checks whether the resulting divisions are legal for the variety. The generator then runs hiatus repair, the configured structural repairs, stress assignment and the shared writing and root-selection stages.

In a trace, `interludePlan` records the requested lengths. `derivedBoundaries.sounds` records the original sound sequence and `codaLengths` gives the number of consonants to the left of each cut. Compare `engineDraws.after` with the subsequent stage snapshots to see where repairs or stress changed the root. The two standard engines record their per-syllable plans in `syllablePlans`.

## Earlier engines

The experimental IDs `independent`, `vowel-neighbor`, and `joint-rime` were retired after the comparison. The archive contains the five engine implementations, their tests, the fitting tools, and instructions for replaying the comparison. [Five-engine archive](https://github.com/unglish/word-generator/tree/archive/issue-555-engine-bakeoff/evaluation/experiments/issue-555-e3)

Run `npm run smoke:package-engines` to replay the two shipped engines in a fresh npm consumer. After a build, `npm run demo:check-worker-sync` replays the English default through the demo worker. The main-branch test workflow runs both checks before deploying the demo.
