# Docs Index

This directory contains design notes, diagnostics workflows, and tuning docs.

- [`human-review.md`](./human-review.md): anonymous written-plausibility studies,
  private Supabase setup, owner exports, and pilot interpretation.
- [`quality-baselines.md`](./quality-baselines.md): frozen linguistic quality
  baselines, and how to capture and compare a change against them.
- [`word-trace-diagnostics.md`](./word-trace-diagnostics.md): how to diagnose
  generation behavior with `trace: true`.
- [`morphological-hiatus.md`](./morphological-hiatus.md): preserved vowel boundaries,
  insertion policy, and measured tradeoffs.
- [`phonotactic-scoring.md`](./phonotactic-scoring.md): scoring heuristics used
  to evaluate phonotactic quality.
- [`design-grapheme-conditioning.md`](./design-grapheme-conditioning.md):
  rationale for grapheme context rules and conditioning.
- [`design-rng-and-quality-dx.md`](./design-rng-and-quality-dx.md): RNG and
  quality tooling design decisions.
- [`stage-random-streams.md`](./stage-random-streams.md): how each generation
  stage gets its own random stream from a per-word key.
- [`attested-codas.md`](./attested-codas.md): attested coda cluster references.
- [`experiments.md`](./experiments.md): where PR evidence lives (PR descriptions
  and `archive/pr-<number>` tags, not `main`), and experiments closed without
  merging with their measured outcomes.
- [`spelling-coverage-policy.md`](./spelling-coverage-policy.md): phone-preserving
  spelling budgets, licensed respellings and `trace.spellingBudgets`.
- [`resolved-allomorphs.md`](./resolved-allomorphs.md): selected affix forms,
  explicit morphology parts, and planned/resolved trace provenance.
- [`pronunciation-config-migration.md`](./pronunciation-config-migration.md):
  current stress/aspiration pronunciation schema reference.
- [`narrow-ipa.md`](./narrow-ipa.md): Chimera Speak export lens (`r→ɹ`,
  `əʊ→oʊ`, `ɜ→ɝ`); projection ≠ identity resolution.
- [`phoneme-identity.md`](./phoneme-identity.md): observational identities and
  scoring projections for the legacy inventory.
- [`cmu-syllabified-reference.md`](./cmu-syllabified-reference.md): X5 CMU-to-legacy
  mapping and audited-min3 syllabification for E2.
- [`cmu-writer-real-word-score.md`](./cmu-writer-real-word-score.md): scores the
  writer on audited CMU roots: exact match, rare trigrams, real words, duplicates.
- [`cmu-writer-alignment.md`](./cmu-writer-alignment.md): aligns audited CMU
  roots' sounds with their letters, the corpus fitted writers learn from.
- [`fitted-writer.md`](./fitted-writer.md): the fitted writer tables, the
  context-free control and the pair bigram and pair trigram writers.
- [`fitted-stress.md`](./fitted-stress.md): the fitted stress table English
  draws root stress from, the draw and how to regenerate the table.
- [English inflections](english-inflections.md) explains how to try and rebuild
  the experimental English table.
- [Fitted inflections](fitted-inflections.md) shows how to provide a custom
  suffix table and read a selection trace.
- [Inflection reference](inflection-reference.md) explains how to measure suffix
  choice by root ending and stress in the audited dictionary.
- [`sound-sequences.md`](./sound-sequences.md): ranks the sound sequences the
  generator's roots hold far more often than the dictionary's roots.
- [`e2-vowel-neighbor-fitting.md`](./e2-vowel-neighbor-fitting.md): E2 fitting tool,
  experimental vowel-neighbor / ER→ɚ assumption, and estimation arms.
- [`e3-engine-bakeoff.md`](./e3-engine-bakeoff.md): English’s default root engine
  (`joint-rime-onset`) and the alternatives used for comparison.
- [`stage-boundaries.md`](./stage-boundaries.md): X1 decided stage boundaries for
  root engines.
- [`writer-seam.md`](./writer-seam.md): the writer seam, what a writer supplies,
  and which spelling stages stay in the pipeline.

- [`coda-extensions.md`](./coda-extensions.md): optional root coda validation.
