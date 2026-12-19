# PR #666 evidence

- `band-case-report.md`: band on against band off, 150,000 draws per arm on the `lexicon-bare` and `lexicon-default` development seeds at e15afe33; letter lengths against audited stems and ordinary spellings, speed, dictionary words, common words, paired examples.
- `two-syl-report.md`: two-syllable roots, engine against writer, band on and off.
- `pairs.md`: 100,000 paired seeds, main (c0fe43b9) against this PR, with respellings and one-letter word counts.
- `calibration/`: 30-stream roots and fullCmu calibrations for main and this PR (`npm run calibrate:phonemes`).
- `scripts/`: the scratch scripts, run with `bun` from the repository root. `mapped-roots.jsonl` comes from `archive/pr-568`.
