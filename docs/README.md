# Docs Index

This directory contains design notes, diagnostics workflows, and tuning docs.

- [`human-review.md`](./human-review.md): anonymous written-plausibility studies,
  private Supabase setup, owner exports, and pilot interpretation.
- [`quality-baselines.md`](./quality-baselines.md): frozen linguistic quality
  baselines, and how to capture and compare a change against them.
- [`word-trace-diagnostics.md`](./word-trace-diagnostics.md): how to diagnose
  generation behavior with `trace: true`.
- [Tracing root codas](./coda-extensions.md) shows where to look for a coda
  change between the initial draw and the finished word.
- [`morphological-hiatus.md`](./morphological-hiatus.md): preserved vowel boundaries,
  insertion policy, and measured tradeoffs.
- [`phonotactic-scoring.md`](./phonotactic-scoring.md): scoring heuristics used
  to evaluate phonotactic quality.
- [`design-grapheme-conditioning.md`](./design-grapheme-conditioning.md):
  rationale for grapheme context rules and conditioning.
- [`design-morphology-rules.md`](./design-morphology-rules.md): how
  suffixes share spelling, sound and stress rules, and the fixes planned next.
- [`design-rng-and-quality-dx.md`](./design-rng-and-quality-dx.md): RNG and
  quality tooling design decisions.
- [`stage-random-streams.md`](./stage-random-streams.md): how each generation
  stage gets its own random stream from a per-word key.
- [`attested-codas.md`](./attested-codas.md): attested coda cluster references.
- [`experiments.md`](./experiments.md): where PR evidence lives (PR descriptions
  and `archive/pr-<number>` tags, not `main`), and experiments closed without
  merging with their measured outcomes.
- [Spelling coverage policy](./spelling-coverage-policy.md) explains the
  consonant-letter cap and how to interpret older spelling budgets.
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
- [Fitted writer](./fitted-writer.md) explains the pair trigram, its tables
  and the earlier comparison with the control and bigram writers.
- [`fitted-stress.md`](./fitted-stress.md): the fitted stress table English
  draws root stress from, the draw and how to regenerate the table.
- [British English](british-english.md) shows how British words differ from
  American ones.
- [British roots](british-roots.md) explains where the British tables come from,
  how to rebuild them, and what they get wrong.
- [English inflections](english-inflections.md) explains how to try and rebuild
  the experimental English table.
- [Fitted suffixes](fitted-suffixes.md) explains how English chooses a suffix by
  the root it attaches to.
- [Second suffixes](second-suffixes.md) explains how words like *painters* get two
  suffixes.
- [Fitted inflections](fitted-inflections.md) shows how to choose among a few
  suffixes with a custom table and read its trace.
- [Inflection reference](inflection-reference.md) explains how to measure suffix
  choice by root ending and stress in the audited dictionary.
- [`sound-sequences.md`](./sound-sequences.md): ranks the sound sequences the
  generator's roots hold far more often than the dictionary's roots.
- [`e2-vowel-neighbor-fitting.md`](./e2-vowel-neighbor-fitting.md): E2 fitting tool,
  experimental vowel-neighbor / ER→ɚ assumption, and estimation arms.
- [English root engine](./e3-engine-bakeoff.md) describes `joint-rime-onset`
  and links to the earlier comparison engines.
- [`stage-boundaries.md`](./stage-boundaries.md): X1 decided stage boundaries for
  root engines.
- [`writer-seam.md`](./writer-seam.md): the writer seam, what a writer supplies,
  and which spelling stages stay in the pipeline.
