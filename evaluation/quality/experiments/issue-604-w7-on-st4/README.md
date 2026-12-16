# #604 W7 on ST4: `letterLengthTargets` ON vs OFF

Measurement on `feat/640-st4-stress-engine-tables` (`3a2765d1`) comparing `englishConfig` with `syllableStructure.letterLengthTargets` / `letterLengthRelaxedAfter` enabled ("band-on") vs cleared ("band-off"). `letterLengthTargets` was kept unchanged on the branch.

## Files

- [`scripts/compare.mts`](scripts/compare.mts) — runs 200k `lexicon-bare` (`8,000,000..8,199,999`), 50k `lexicon-default` (`8,200,000..8,249,999`), 50k ST4 root metrics (`4,000,000..4,049,999`), 10-round speed benchmarks, and paired examples.
- [`results/w7-on-st4.md`](results/w7-on-st4.md) — formatted tables and paired examples.
- [`results/w7-on-st4.json`](results/w7-on-st4.json) — machine-readable summary counts.

## Summary & Recommendation

- Turning `letterLengthTargets` off eliminates retries caused by the 4-letter monosyllable floor, making generation **1.35×–1.36×** faster (`3,288–3,373` vs `2,434–2,470` w/s), reducing mean attempts (`1.96 → 1.40`), cutting rare monosyllable digraph starts (`kh` `45 → 13`, `pf` `14 → 3`, `wh` `752 → 577`), improving `mono/stressed` Rime TV (`16.45% → 13.64%`), and restoring `Stress 2-syl TV` (`2.69% → 0.94%`).
- However, dropping the band completely pushes `<=3`-letter monosyllables to **`18.12%`** (`1.46%` 2-letter + `16.64%` 3-letter) — nearly double CMU's `9.68%` (`0.89%` + `8.43%`) — vs `2.83%` (`0.11%` + `2.72%`) with the band on.
- **Decision:** Keep `letterLengthTargets` enabled in PR #643 and address the 2–3 letter monosyllable band + digraph inflation in #619 rather than dropping the band outright.
