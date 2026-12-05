# Paired written-targeting measurements

The study uses the sound-first engine from 413d69c3 in all three arms. The control opts in to that engine and leaves the shipped chooser in place. The off arm disables written-length scoring, scheduled relaxation, and the late medial-doubling length guard. The respell arm writes a sound-eligible root up to three times using the existing writer. A root whose spellings all miss the written acceptance criteria is vetoed, and search continues with the next root. A writer veto is an event in the respell arm.

The four profiles match #562. The lexicon profiles each use their five designated development seeds from the quality protocol. The two text profiles share the five text-default seeds. Each profile and seed uses the first 10,000 consecutive 64-bit word keys. Every arm takes the same key and receives the same root-length and morphology planning inputs. The harness checks the 20 key digests against the #562 archive. Validation seeds were reserved.

## Counts

- A retained root's spelling comes from `trace.baseSpelling.surface`, after root spelling rules and any late root doubling. The scored root's letters come from `trace.selection.selected.letters`, before the late finalizer. Finished word lengths include the realized affixes. Monosyllable subgroups use the root's lexical syllable count or the finished word's surface syllable count as appropriate.
- A lexical root identity contains its syllable boundaries, phonemes by onset, nucleus and coda, and lexical stress. Realized affix identity uses prefix or suffix role, the planned form, the resolved written form and phones, and its allomorph index. A separate emitted affix field records the text remaining after written attachment and repairs.
- Spelling diversity is the number of distinct strings among the finished words or retained root spellings in each profile or stream. Profile totals deduplicate across the five streams. Length counts and target hits preserve draw multiplicity.
- Exact target coverage counts the published `word.lexical.syllables` against any normalized reading for the same spelling in the #562 reference. The 100 target spellings, 150 readings and normalization come from archive/issue-562 at 324ce525. The exact-match scorer preserves schwa versus STRUT and multisyllabic stress and ignores monosyllabic stress. A target spelling with ambiguous or unrecognized generator segments is reported as unmapped. `reference-562.json` also preserves the #561 ordinary-dictionary comparison denominators of 45,904 spellings and 6,846 monosyllables. The latter include 61 with two letters, 577 with three and 663 with at most three.
- A root attempt is one draw of a sound structure. A physical writer call spells one root once. Spelling retries are calls after that same root's first write, including writes during exhaustion. Writer vetoes count sound-eligible roots rejected after writing. Fallback counts one per returned word that exhausts search without meeting the arm's acceptance criteria.
- The clean control replay compares the full JSON of each returned word and trace. The separate off audit compares spelling, IPA, selected root index and attempts executed against the unchanged chooser with both length-related configuration fields removed. The audit uses the first 1,000 keys of the first development stream in each profile.

## Outputs

- `summary.md` and `summary.json` give the pooled counts, per-stream checks and reproducible trace-witness coordinates.
- `streams/` gives separate counts for each profile-seed pair, with each arm split by realized affix status.
- `projections/` has one gzip JSONL file for each profile-seed pair. A row records profile, mode, morphology, seed, zero-based draw and word key. Each `arms` entry has the written word, emitted IPA, retained root spelling and syllables, full lexical syllables, full surface syllables, realized affixes, and selected attempt and spelling indices. In each row `firstProposal` contains attempt 0's root both before and after affix resolution, plus its assembled lexical syllables and affixes. `firstSoundEligible` describes the first eligible proposal, or is null when all proposals miss the sound criterion. These proposal syllables precede surface realization.
- `controls/` records the independent configuration-only checks.
- `witnesses.json.gz` retains complete public traces for the first observed example of each recorded behavior in each profile, deduplicated when one key illustrates multiple behaviors.

With Node 24 and the lockfile dependencies installed in the prototype checkout, and a separate unmodified 413d69c3 checkout with the full `src/` directory and `package.json` available:

```sh
bash reproduce.sh /path/to/prototype /path/to/413d69c3 /tmp/589-output /tmp/589-witness-scratch
```

The harness accepts `MEASURE_WORKERS` to control stream concurrency. It imports the engine's existing opt-in module and generates every word through `createGenerator(...).generateWord(...)`. All compressed projections are independently replayed by the summarizer for key identity, lengths, and spelling diversity. Scratch receives full trace witnesses during generation.
