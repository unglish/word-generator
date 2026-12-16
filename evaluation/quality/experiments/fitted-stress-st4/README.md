# ST4 (#640) & #621: Stress-keyed fitted engine tables and same-vowel coda fallback (v3 post-review fixes)

Evidence packet for `feat/640-st4-stress-engine-tables` (`d1dd3320`) against `origin/main` (`39c21297`), refreshed after resolving all three sampling findings from Astra 6.3's review:

1. Backoff-depth marginal closure denominator `m(v | λ) = (1 - λ) · P_raw(v) + λ · P_add64(v)` matching `materializeClassBackoffWeights`'s interpolation depth (and unified `mono:P` through `reweightStressNucleusRows`).
2. Promoting supported positive-probability custom `FittedStressTable` override vowels absent from the bucket's base rows.
3. Cached per-bucket stress source resolution (`pos:stress` → `pos:P` → `position` fallback with legacy stress multipliers) so empty or partially populated stress tables preserve onset conditioning.

## Files

- [`collect.mts`](collect.mts) — computes paired word samples, 50k root metrics, 20k repair counts, and 20k sound-sequence comparisons.
- [`verify-621.mts`](verify-621.mts) — checks pre-repair closed root-final syllables across 20k traced words (`3,000,000..3,019,999`) for vowel-blind audit fallback hits (`0 / 15,671`).
- [`st4-summary.md`](st4-summary.md) — 50k root rime/stress/novelty metrics and 20k repair counts.
- [`st4-metrics.json`](st4-metrics.json) — machine-readable summary of all ST4 measurements.
- [`paired-words.md`](paired-words.md) — 20 consecutive default words (`7,000,000..7,000,019`) and 10 consecutive 3+ syllable root words (`>=7,100,000`).
- [`sound-sequences-diff.md`](sound-sequences-diff.md) — top movers between `39c21297` and HEAD; full tables in [`sound-sequences-base.md`](sound-sequences-base.md) and [`sound-sequences-head.md`](sound-sequences-head.md).
- [`perf-compare.txt`](perf-compare.txt) — 10-round paired speed check (`0.878`, `-12.2%`).
- [`verify-621.txt`](verify-621.txt) — pre-repair `#621` verification output.
- [`calibration-roots.json`](calibration-roots.json) — 30-seed `k=3` calibration run for `roots` (`npm run calibrate:phonemes -- --stage roots --count 30`).
- [`calibration-full.json`](calibration-full.json) — 30-seed `k=3` calibration run for `fullCmu` (`npm run calibrate:phonemes -- --stage fullCmu --count 30`).

## Key Outcomes

- **Rime Total Variation (50k roots `4,000,000..4,049,999`):** `mono/stressed` `30.80% -> 16.00%`, `initial/stressed` `17.47% -> 9.08%`, `initial/unstressed` `13.43% -> 8.48%`, `medial/stressed` `22.13% -> 6.83%`, `medial/unstressed` `7.58% -> 3.29%`, `final/stressed` `30.84% -> 15.03%`, `final/unstressed` `22.76% -> 9.78%`.
- **Medial Open Rate:** stressed `68.96% -> 74.42%` (dict `78.61%`); unstressed `88.20% -> 89.97%` (dict `92.42%`).
- **Unstressed Reduced Share:** `78.89% -> 78.12%` (dict `77.09%`).
- **Repairs (20k words `3,000,000..3,019,999`):** words with any repair dropped `1,983 (9.92%) -> 524 (2.62%)`; `repairStressedNuclei` `0` (both 1-syl and 2+syl).
- **`#621` vowel-blind coda fallback:** `0 / 15,671` pre-repair final/mono closed syllables.
- **Speed (`perf-compare.mjs` 10 rounds × 10,000 words):** median head/base time `0.878` (`-12.2%`, range `0.848-0.915`).
