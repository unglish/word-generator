# PR #665 evidence

- `calibration/calib-roots-main.*`: 30-stream roots calibration on main e15afe33 (`npm run calibrate:phonemes -- --stage roots --count 30`).
- `calibration/calib-<commit>.json`: the first eight streams at each commit since #643 (`--seeds ... --generator-root <checkout>`).
- `band-case-report.md`, `two-syl-report.md`: band on against band off (`band-off.patch`), 150,000 draws per arm, against audited stems and ordinary spellings. Scripts in `scripts/` were run with `bun` from the repository root; they read `mapped-roots.jsonl` extracted from `archive/pr-568`.
