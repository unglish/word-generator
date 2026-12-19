# E2 vowel-neighbor table fitting

Refs [#555](https://github.com/unglish/word-generator/issues/555) item E2, with
X4 estimation arms. Builds on the X5 mapped roots in
[cmu-syllabified-reference.md](./cmu-syllabified-reference.md).

The `vowel-neighbor` fitting assumption labels corpus data. To replay the retired generator of the same name, use the [engine archive](./e3-engine-bakeoff.md).

## Experimental assumption (pending maintainer)

No maintainer decision on X5b was recorded on #555 when this tool landed. The
fitter therefore states the following experimental assumption so it can be
accepted or revised without changing the tool's shape. Full machine-readable
copy: `evaluation/corpus/fit-assumption.ts`.

1. **Vowel-neighbor tables.** Fit selection tables around each vowel and its
   neighbouring sounds (V→next, previous→V, vowel-to-vowel interlude). Counts
   do not depend on where the generator places the medial syllable break. X5b
   found that break is a length-budget artefact, not a phonological convention.
2. **audited-min3 when syllables are required.** For #304 onset/rime
   reconciliation and any rime-unit cell, apply audited-min3 to both dictionary
   and generated populations (X5).
3. **`ER0/1/2` → `/ɚ/`.** Matches the generator's single r-coloured vowel.
   `/ɜ/` identity stays a separate question.
4. **Keep the declared `AH` convention** (`AH0`→ə, `AH1/2`→ʌ).
5. **Keep the shipping letter-length filter.** Paired filter-on / filter-off
   runs measure its effect; they do not remove it. (English dropped the
   filter later; see [root letter-length acceptance](../README.md#root-letter-length-acceptance).)

Evidence tags: `archive/issue-555-x5b`, `archive/issue-555-x5b-letter-filter-v2`,
and the E2 measurement packet at **`archive/pr-574`** (see
[experiments.md](./experiments.md)).

## Tooling

| Entry | Role |
| --- | --- |
| `evaluation/corpus/fit-cli.ts` | Raw counts (surface and distinct), held-out estimation, manifest |
| `evaluation/corpus/fit-letter-filter.ts` | Paired letter-filter measurement against mapped CMU roots |
| `evaluation/corpus/fit-tables.ts` | Vowel-neighbor and audited-min3 slot counting |
| `evaluation/corpus/fit-estimate.ts` | Raw MLE, add-α, and class-backoff comparison |

```sh
# Measurement packet (counts, estimation, letter-filter results, README)
git fetch origin tag archive/pr-574
git show archive/pr-574:evaluation/experiments/e2-vowel-neighbor-fit/README.md

# Mapped roots used for the packet
git show archive/pr-568:evaluation/experiments/x5-syllabified-root-reference/run/mapped-roots.jsonl.gz \
  | gunzip > /tmp/mapped-roots.jsonl

# Counts + estimation (fresh output directory each run)
node --import tsx evaluation/corpus/fit-cli.ts \
  --mapped-roots /tmp/mapped-roots.jsonl \
  --out /tmp/e2-fit-run

# Paired letter-filter measurement (shipping filter kept)
node --import tsx evaluation/corpus/fit-letter-filter.ts \
  --mapped-roots /tmp/mapped-roots.jsonl \
  --out /tmp/e2-letter-filter.json \
  --words-per-seed 10000
```

Two fit runs from the same mapped-roots bytes produce byte-identical
`counts-surface.json` and `counts-distinct.json`.

## Reconciliation

- **E1a audited root pairs.** Native (pre-ER-mapping) adjacent-pair totals must
  match the pinned census: 20,851 stems / 42,670 surfaces and 116,157 /
  212,430 internal pairs. The CLI checks this unless `--skip-population-check`.
- **#304 onset/rime.** The X5 mapped-roots producer already recounts all 3,076
  frozen constituent cells on the 117,485-entry compatibility population before
  emitting rows. E2 consumes those rows; syllable slots here use audited-min3
  with the ER→ɚ fit projection.
- **Onset/rime parity.** Permitted + withheld onset events equal permitted +
  withheld rime events under audited-min3.

## Estimation arms (X4)

Held-out folds (80/10/10 by **stressed pronunciation** hash, seed
`e2-vowel-neighbor-v1`) compare methods on the full audited reference and on a
deterministic 16,000-stem subsample. Homographs that share a CMU reading
(`arc`/`ark`) stay in the same fold.

- **raw** — unsmoothed MLE;
- **add-alpha** — additive smoothing over the train vocabulary; α chosen on dev
  from `{0.5,1,2,4,8,16,32,64}`;
- **class-backoff** — position/stress marginal → natural-class context → full
  identity, with the same α grid.

Every method is graded on the **same** held-out event population. Coverage is
`coveredEvents / events`. A zero-probability prediction (raw MLE on an unseen
cell) makes `meanNats` the string `"Infinity"`; `finiteMeanNats` averages only
the covered share. Diversity (`meanEffectiveSupport`) and rare-tail mass come
from each method's fitted predictive distribution, not from raw count shares.
No method is promoted into the generator here.

## Letter-length filter

At the time of this work the shipping band stayed on; English has since
dropped it. The letter-filter CLI regenerates the five
`lexicon-bare` development seeds with and without `letterLengthTargets`, and
reports total-variation distance on the vowel-neighbor tables against CMU and
between arms. Full-packet figures live in `archive/pr-574`, not on `main`.
