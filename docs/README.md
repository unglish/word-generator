# Docs

Start with the [README](../README.md) to use the package and with
[Contributing](../CONTRIBUTING.md) to change it.

## How words are made

- [The stages of a word](stage-boundaries.md): what happens in which order, and in which file
- [Random streams](stage-random-streams.md): how a seed becomes a word
- [Trace guide](word-trace-diagnostics.md): what `trace: true` records
- [Dictionary form and spoken form](lexical-realization.md): `word.lexical` and `word.syllables`

## English

- [Fitted roots and stress](fitted-stress.md)
- [Fitted spelling](fitted-writer.md)
- [Affixes and the root beside them](morphological-hiatus.md)
- [Fitted suffixes](fitted-suffixes.md) and [second suffixes](second-suffixes.md)
- [Vowels and the consonants around them](root-rime-compatibility.md)
- [Sounds at edges and joins](phoneme-edge-contexts.md)
- [English codas](attested-codas.md)
- [British English](british-english.md), and [where its tables come from](british-roots.md)
- [Narrow IPA](narrow-ipa.md) for the speech synthesizer

## Measure a change

- [Quality baselines](quality-baselines.md): compare two versions of the generator
- [Pronunciation review](uci-review-packet.md): see which sounds changed
- [Corpus diagnostics](corpus-diagnostics.md): compare with ordinary English
- [Sound sequence report](sound-sequences.md): find sequences that are too common
- [Dictionary score for sounds](phonotactic-scoring.md)
- [Writer real-word score](cmu-writer-real-word-score.md)
- [Where evidence lives](experiments.md#where-evidence-lives), and experiments that were closed

## Ask people

- [Human review](human-review.md): the anonymous review page, its setup and exports
- [Wordlikeness scores](wordlikeness-evaluation.md) for the reviewed words
- [Blind comparison](written-comparison.md), its [collection](written-collection.md) and its
  [statistics](written-inference-method.md)
- [Lingua](lingua-diagnostic.md) and [other offline tools](wordlikeness-tools.md): proposals

## Dictionary references

- [CMU references](cmu-references.md), their [source contract](cmu-corpus-contract.md) and a
  [matched population](cmu-matched-reference.md)
- [Root reference](cmu-root-reference.md): which roots and affixes English words have
- [Syllabified roots](cmu-syllabified-reference.md) and
  [letters matched to sounds](cmu-writer-alignment.md)

## History

These notes describe earlier versions. Names and files have changed since.

- [Root engines](e3-engine-bakeoff.md) and [vowel tables](e2-vowel-neighbor-fitting.md)
- [Shared suffix rules](design-morphology-rules.md)
- [Random numbers and checks](design-rng-and-quality-dx.md)
- [Linguistic improvement plan](linguistic-improvement-plan.md)
- The writer before this one: [letters by context](design-grapheme-conditioning.md),
  [letters by position](grapheme-selection.md), [doubling](phoneme-aware-doubling.md)
- Stress by rule: [syllable weight](syllable-weight.md),
  [vowel quantity](english-partial-quantity.md)
