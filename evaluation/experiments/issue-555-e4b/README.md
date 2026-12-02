# English root-engine calibration

These measurements describe the fitted `joint-rime-onset` implementation from #581 and the historical `legacy-weighted` control. Both run through the published generator entry points. The calibration branch changes tests, fixtures, and evaluation tooling. The English default switches in the following PR.

## Phoneme distributions

`phonemes/e4a-roots-calibration.json` and `phonemes/e4a-full-calibration.json` contain all thirty 200,000-word streams, counts and proposals for each stage. The limits use the worst observed value plus three sample standard deviations, rounded outward. `phonemes/legacy/` contains paired measurements for ten of those seeds. All thirty streams had complete inventory coverage. The raw seed-42 counts can be replayed through the explicit fitted engine with the checked-in tool.

```sh
npm run calibrate:phonemes -- --stage roots --root-engine joint-rime-onset --count 30 --output "$EVIDENCE_OUT/roots.json"
npm run calibrate:phonemes -- --stage fullCmu --root-engine joint-rime-onset --count 30 --output "$EVIDENCE_OUT/full.json"
```

The bare-root total-variation limit drops from 7.39 to 4.11 percentage points. The finished-word limit rises from 6.76 to 9.47. `phonemes/*-sound-contexts.json` records the 4,000 paired seed-42 public traces used to locate the change in /j/, KIT, and /ŋ/. All observed root-onset /j/ occurrences were singletons, 62 fitted versus 165 legacy. Both arms selected the same affixes. Fitted draw 7 spells *yoolshaled* and retains /j/.

## Written forms and length

The ten files under `spelling/` contain 200,000 draws each. Every common trigram was compared with its relative frequency in CMU × SCOWL size 60. The fitted maxima were 3.664× for `ans` and 2.871× for `ses`. The engine-specific ceilings are 4.04 and 3.16, including the standard ten-percent margin. The common 2.82 ceiling applies to the other trigrams. Seed-42 `ans` occurs 4,194 times, 2,387 within the root and 1,807 at the suffix join, with replayable examples for both. The corresponding legacy counts were 966 and 962. See the `examples` and `origins` fields. The `ses` example at seed 20261123 and draw 133 is in `review-samples.jsonl`.

The `length/` files contain the complete letter histograms for unforced bare words at seeds 42, 43 and 44. The dictionary reference file records both the historical comparison and the frozen ordinary-word population. Of the fitted monosyllables in these 600,000 draws, 0.84–0.89% had two letters and 4.98–5.20% had three. The legacy ranges were 1.11–1.23% and 6.82–7.26%. The fitted mean was 4.37 letters and the legacy mean was 4.28.

## Behaviour tests

`review-samples.jsonl` contains final stress counts per seed, final /k/ spelling choices before a medial onset and repeatable spelling witnesses. The pooled mix of following sounds changes when rimes are sampled jointly. The test also checks the environments that select hard `k` and `ck`, and the separate `ct` preference. The fitted public sample spells 91 of 108 eligible /k/ with `k` or `ck`, and 362 of 391 with `c` before /t/. The legacy counts are 189 of 291 and 271 of 331. In six further 12,000-word streams, final rhotic schwa in polysyllables had primary stress in 6.36–9.41% of fitted cases and 3.81–4.82% of legacy cases. Neither engine gave any of those vowels secondary stress.

`spelling-witnesses.jsonl` records public seeds for four rare environments in each engine. Legacy-specific phone /eɪ/ plus /ʃ/ and final /əʊr/ fixtures still use the weighted engine. Shared writer and repair tests exercise attainable fitted rimes as well. The original golden words replay for all 160 historical draws. An additional fixture replays the same seeds with the fitted engine.

From the checkout root with dependencies installed, set `EVIDENCE_OUT` to a new empty directory and run the following. The two streamed probes print JSON lines. Use `LEGACY_QUALITY=1` with the two distribution suites to check the historical ceilings.

```sh
pack=evaluation/experiments/issue-555-e4b
node --import tsx "$pack/written-ngram-fit.mjs"
node --import tsx "$pack/sound-contexts.mjs"
node --import tsx "$pack/letter-references.mjs"
for engine in legacy-weighted joint-rime-onset; do
  for seed in 42 43 44; do node --import tsx "$pack/letter-fit.mjs" "$engine" "$seed"; done
done
node --import tsx "$pack/review-samples.mjs"
node --import tsx "$pack/spelling-witnesses.mjs"
LEGACY_QUALITY=1 npm test -- src/core/phoneme-quality.test.ts src/core/ngram-quality.test.ts
```
