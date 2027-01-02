# Phonotactic Scoring

Measures how "English-like" generated words sound based on their phoneme sequences, using a pure TypeScript scorer with zero external dependencies.

## How It Works

1. **Generate words** using the word generator engine
2. **Convert IPA → ARPABET**: The generator uses IPA internally (`æ`, `tʃ`, `eɪ`); the scorer uses ARPABET (`AE`, `CH`, `EY`). The bridge module (`src/phonotactic/ipa-to-arpabet.ts`) handles conversion via direct lookup.
3. **Score via bigram model**: Words are scored against the historical ARPABET table (976,831 transitions) using conditional log₂-probabilities with Laplace smoothing. Its source population remains unresolved; the separate historical score baseline declares 123,892 words.
4. **Assert thresholds**: Tests verify the regression tolerance and the per-bigram floor.

## Scoring Algorithm

**Bigram conditional log-probabilities with Laplace smoothing:**

- Word boundary markers (`#`) at start and end
- `P(phoneme_i | phoneme_{i-1}) = (count + 1) / (total + V)` (Laplace)
- Sum log₂ probabilities across all bigrams
- **Per-bigram normalization**: total score ÷ bigram count

More negative = less probable. Per-bigram normalization divides by each word's transition count; it does not establish complete independence from word length.

## Calibration

Historical English baseline (declares 123,892 words; original population not reconstructed):

| Metric | Value |
|--------|-------|
| Per-bigram mean | -3.89 |
| Per-bigram median | -3.84 |
| Per-bigram min | -7.92 |
| Per-bigram max | -2.37 |

Generated baseline (5,000 words from seed 42, measured 2026-12-27):

| Metric | Value |
|--------|-------|
| Per-bigram mean | -3.87 |
| Gap from English | -0.02 |

## Quality Gates

| Gate | Threshold | What it catches |
|------|-----------|-----------------|
| **Regression tolerance** | < baseline + 0.25 | New changes making things worse |
| **Per-bigram floor** | > -8.5 | Individual words with implausible phoneme sequences |
| **Performance** | > 5k words/sec | Generation speed regression |

## Architecture

```
src/phonotactic/
├── score.ts              # Pure scorer — ARPABET in, scores out (no generator deps)
├── ipa-to-arpabet.ts     # IPA → ARPABET direct lookup
├── arpabet-bigrams.ts    # Pre-computed bigram frequency table from CMU dict
├── english-baseline.json # Baseline stats (English + generated)
└── phonotactic.test.ts   # Quality gates, regression checks, unit tests
```

The scorer has no dependency on the generator — it's a pure function from ARPABET strings to scores. The `generateAndScore` helper lives in the test file to keep this boundary clean.

## Setup

```bash
npm ci        # install (no Python required)
npm test      # run all tests including phonotactic gates
```

## Constructing reference data

`npm test` needs no reference data beyond what the repository holds. To count
the dictionary's phone transitions, or to score every dictionary word with this
scorer, see [Building the CMU references](cmu-references.md). Neither replaces
`src/phonotactic/arpabet-bigrams.ts` or `english-baseline.json`. Adopting one in
the scorer or a gate needs its own comparison on the same words, in a frozen
study.
