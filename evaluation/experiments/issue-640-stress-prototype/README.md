# Stress prototype for #640

This packet holds a throwaway prototype of root stress drawn from a table fitted to the audited dictionary roots, and the probes and results behind [#640](https://github.com/unglish/word-generator/issues/640). The tag's commit sits on `main` at `920dbbfb`.

The prototype is not production code. It reads an environment variable inside the engine, loads its table with `node:fs`, and has not been through `npm run check`. All runs use development seeds. No run uses the validation cohort in `evaluation/quality/protocol.json`.

## Variants

The environment variable `PROTO_VARIANT` selects the behaviour.

| Value | Behaviour |
| --- | --- |
| `off` | `main`, unchanged. Its output is byte-identical to `920dbbfb` on 20,000 words for both engines. |
| `skip`, also the value when unset | Today's stage with one added condition. A syllable whose vowel is in `stressedNucleusBan` is not a candidate for primary stress while another syllable can take it. |
| `fitted` | One draw of the whole pattern after the sounds are drawn, from `P(pattern | syllable count) × ∏ P(vowel, open or closed | stress level, position)`. It replaces the primary, secondary and rhythmic steps. |
| `planned` | The pattern is drawn with the syllable shape, before the sounds. Each vowel draw is reweighted by `P(vowel | level, position, shape) / P(vowel | position, shape)`. On `sound-first` the open or closed shape is known only for the last syllable. |

The prototype changes these files:

- `data/proto-stress-table.json`, the fitted table. `probes/fit-stress.ts` builds it from the 17,306 audited roots of two or more syllables.
- `src/core/proto-stress.ts`, new. It holds the table loader, the variant switch, the planned pattern draw and the vowel reweighting.
- `src/core/pronounce.ts`. `applyStress` applies the planned pattern or the fitted draw and returns before the hand-set steps.
- `src/core/ot-stress.ts`, the `skip` condition.
- `src/core/engines/fitted-common.ts`, `joint-rime-onset.ts`, `sound-first-engine.ts` and `sound-first-windows.ts`, the `planned` draw and reweighting.

## Rerun

The probes run with `bun` (1.1.42 here) and take the repository path as an argument. `ALIGNED` is the aligned corpus that `npm run align:writer-roots` writes, with SHA-256 `0ce2c65f691755cf7771314323700569997809c765d4e5093fd59c394e2d6090` and 20,848 roots.

```sh
E=evaluation/experiments/issue-640-stress-prototype
bun $E/probes/fit-stress.ts "$ALIGNED" data/proto-stress-table.json

# Stress, vowel, rime and novelty measures against the dictionary. ENGINE is default or sound-first.
PROTO_VARIANT=fitted bun $E/probes/measure.ts "$PWD" "$ALIGNED" default lexical 2604000 50000 /tmp/fitted.json

# One line per seed: seed, written form, pronunciation.
PROTO_VARIANT=fitted bun $E/probes/dump-words-engine.ts "$PWD" default 2604000 20000 /tmp/words-fitted.tsv

# How often each repair stage changes the selected root, and where stress lands on a schwa.
PROTO_VARIANT=fitted bun $E/probes/repairs.ts "$PWD" 2604000 20000
PROTO_VARIANT=off bun $E/probes/schwa-stress.ts "$PWD" "$ALIGNED" 2604000 20000

# The project's own report.
PROTO_VARIANT=fitted bun evaluation/corpus/sound-sequences-cli.ts --aligned "$ALIGNED" --out /tmp/seq-fitted.md --top 400
```

`probes/summarize.py results` prints the side-by-side table in `results/SUMMARY-all-variants.txt` from the JSON files.

## Results

`results/SUMMARY-all-variants.txt` has every measure for every run. Each run also has a readable `.txt` report and a `.json` file. File names give the variant, the engine, the mode and the first seed. A name without `proto-` is `main`, and `proto-on` is the `skip` variant.

Default engine (`joint-rime-onset`). Rates come from 50,000 roots and word counts from 20,000 words.

| Measure | Dictionary | Today | `skip` | `fitted` | `planned` |
| --- | ---: | ---: | ---: | ---: | ---: |
| Words rewritten by `repairStressedNuclei` | | 12.02% | 1.41% | 1.49% | 0.01% |
| Words with any recorded repair | | 27.95% | 18.76% | 15.56% | 13.35% |
| 4-syllable roots with first-syllable stress only | 4.29% | 33.43% | 32.58% | 8.72% | 4.67% |
| 4-syllable roots in the "information" shape | 29.42% | 3.89% | 3.10% | 19.95% | 30.43% |
| 2-syllable roots stressed on the last syllable | 15.39% | 12.62% | 16.09% | 21.08% | 16.81% |
| Secondary stresses per 4-syllable root | 0.651 | 0.393 | 0.367 | 0.813 | 0.635 |
| Share of all /eɪ/ that is unstressed | 3.09% | 25.13% | 23.92% | 3.25% | 3.62% |
| Rows of `report:sound-sequences` at 20 times the dictionary rate or more | | 185 | 176 | 128 | 112 |
| Words that differ from today | | | 11.86% | 47.89% | 73.36% |

Both engines, 50,000 roots, seeds 2604000 to 2653999. The English column scores each dictionary root against the other 20,847. Mismatch is total variation from the dictionary. Its noise floor comes from resampling the dictionary at the sample's size.

| Measure | English | Default today | Default `fitted` | Default `planned` | Sound-first today | Sound-first `fitted` | Sound-first `planned` |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Roots with an adjacent sound pair the dictionary lacks, stress counted | 1.01% | 4.66% | 2.06% | 1.93% | 3.49% | 1.28% | 1.73% |
| Roots with a 2 or 3 sound sequence the dictionary lacks, stress counted | 19.36% | 45.80% | 39.39% | 38.94% | 38.00% | 27.41% | 30.54% |
| The same, stress ignored | 13.76% | 29.77% | 28.43% | 28.09% | 19.55% | 16.28% | 16.72% |
| Stress pattern mismatch, 2 syllables (floor 0.43%) | | 9.05% | 9.81% | 1.64% | 10.39% | 7.69% | 1.76% |
| Stress pattern mismatch, 3 syllables (floor 1.33%) | | 19.74% | 11.87% | 6.17% | 19.61% | 9.06% | 2.40% |
| Stress pattern mismatch, 4 syllables (floor 1.94%) | | 55.65% | 28.53% | 4.86% | 55.85% | 17.88% | 3.13% |
| Unstressed full vowels in closed final syllables, per 100 roots | 1.95 | 9.48 | 2.17 | 2.28 | 8.66 | 1.63 | 3.91 |
| Rime mismatch, one-syllable roots (floor 7.1%) | | 31.01% | 31.01% | 31.01% | 28.29% | 28.29% | 28.29% |
| Rime mismatch, unstressed medial syllables (floor 1.3%) | | 27.45% | 14.49% | 7.18% | 21.58% | 4.64% | 5.89% |

A second seed range, 3000000 to 3049999, moved the pair rate by at most 0.22 points, the sequence rate by at most 0.5 and the 4-syllable pattern mismatch by at most 3.63.

Other results in this packet:

- **Where stress lands today.** Primary stress lands on /ə/ in 2,403 of 15,605 roots of two or more syllables. In 88.6% of them another syllable held a full vowel (`probes/schwa-stress.ts`).
- **Repair stages.** `results/repairs-proto-*.txt` lists how often each stage fires under each variant.
- **The project's report.** `results/seq-proto-*.md` is `report:sound-sequences` on 20,000 roots for each variant, top 400 rows. The revision each report prints is a commit of the scratch copy the prototype was built in, not a commit of this repository.
- **The hiatus bridge.** 375 of 20,000 roots hold a medial lone /h/, and the bridge inserted it in 175 (`probes/medial-h.ts`). The dictionary has 305 such roots in 20,848.
- **The engine tables.** In `data/fitted/e2-engine-tables-v1.json` the `mono` rime, nucleus and coda tables equal the `final` ones, and the `mono` onset table equals the `init` one (`probes/tables-pooled.ts`).

## Words

`words/` holds the first 2,000 words of each run, seeds 2604000 to 2605999, one line per seed with the written form and the pronunciation. `dump-words-engine.ts` regenerates the full 20,000.

| File | Engine | Variant |
| --- | --- | --- |
| `words-main.tsv` | default | `main` |
| `words-proto-on.tsv` | default | `skip` |
| `words-proto-fitted.tsv` | default | `fitted` |
| `words-proto-planned.tsv` | default | `planned` |
| `words-sf-main.tsv` | sound-first | `main` |
| `words-sf-fitted.tsv` | sound-first | `fitted` |
| `words-sf-planned.tsv` | sound-first | `planned` |

## Limits

- **Reader preference is untested.** Every number measures closeness to the dictionary.
- **Roots only.** The audited dictionary holds no affixed words.
- **The table is fit on the roots it is scored against.** No roots were held out.
- **Generated roots are shorter than dictionary roots.** They average 2.15 syllables against 2.59, so every generated rate is slightly low against the English column. Comparisons between variants are unaffected.
- **The measurement normalises one vowel.** The dictionary side writes every unstressed CMU `AH` as /ə/. `measure.ts` rewrites a generated unstressed /ʌ/ to /ə/ to match.
- **"Stress counted" novelty is a lower bound on stress faults.** A root with a sequence that is new even with stress ignored counts only in the "stress ignored" row.
- **No timing was measured.**
