# Sound measurements for the written-length chooser

The three chooser policies use the same `sound-first` tables. Each draw has a fourth observation for root analysis: attempt zero, after root repair and affix sound/stress resolution, whether it passed the sound test or the writer accepted its spelling. The target-off result can advance past a phoneme-count mismatch. It is a separate observation. The experiment observes each final lexical root at the same stage. Surface scores use each policy’s emitted segmented pronunciation with any realized affixes.

[Profile comparisons and refit results](RESULTS.md) · [Per-seed comparisons](summary.json) · [Raw pooled counts](pooled-counts.json.gz) · [Vowel screen](screen.json) · [Refit confirmation](refit.json) · [Two traced selections](witnesses.json)

## Methods and inputs

- Root total variation uses the four families in `evaluation/corpus/fit-letter-filter.ts`. The archived E2 corpus gives each of 42,670 retained surface spellings a vote for its terminal stem’s own pronunciation, covering 20,851 distinct stems. Phone identities and vocabulary follow the E2 adapter (including the ER convention). Both directions of vowel-neighbor counts distinguish position and vowel stress. The interlude family counts the complete consonant sequence between vowels with both vowels and both stress marks. Total variation is half the sum of absolute normalized cell differences. The corpus has no dependency on generated syllable boundaries for these events.
- The same CMU root-type-derived benchmark is used for all profiles. The text generator deliberately favors short, frequent-word shapes. Its absolute distance to this dictionary benchmark includes that shape difference. Compare paired policies within a profile. Interlude cells are sparse, so per-seed distances can exceed pooled distances even without a generator change.
- The independent surface reference gives one vote to each of 45,904 ordinary CMU spellings. `projectSurface`, `fitUci` and `fitMembership` supply the standard unstressed ARPABET projection, fold-and-length-matched positional bigram percentile, and rare-pair occurrence. A generated word is rare if it contains an adjacent pair found in at most four ordinary reference rows. The reference rare rate uses leave-one-reference-row-out membership. Surface rank deltas compare draws with a rank on both arms. Examples with one phone can have a percentile because the installed UCI scorer assigns its ordinary equal-score midrank.
- Paired comparison rows give root, surface rank and rare-pair changes on identical keys. The reference-TV delta is the second arm’s distance minus the first arm’s. Pooled event histograms are normalized after combining counts across seeds. Seed-specific TV and guide scores use each individual 10,000-word sample. Each row also gives unchanged E2-mapped root phones, unchanged CV shape and unchanged final spelling plus E2-mapped root phones for comparison with the precedent on #589.
- The optional refit modifies one nucleus outcome in the onset-conditioned fitted table in process. Its analysis and development confirmation are separate from the three original policy arms.

## Reproduction

From this directory with the pinned checkout’s dependencies and the `archive/issue-555-e2` tag:

```sh
node --import tsx assess.mjs ../measure/projections /tmp/589-sound-assessment
node --import tsx screen.mjs ../measure/projections > /tmp/589-vowel-screen.json
node --import tsx witnesses.mjs > /tmp/589-witnesses.json
node --import tsx refit.mjs /tmp/589-sound-refit
```

The first command verifies the archived E2 table digest and the shipped UCI descriptor and row digests. It requires the twenty complete projection streams in protocol order within each file, then writes all profile/seed comparisons and compressed pooled count tables. The screen reproduces the initial choice of a vowel and position on the first 2,000 draws of three development streams. The two witness replays show the initial vowel and alternate spellings at the selected attempt. The last command reproduces the separate calibration and confirmation against this experiment’s original chooser prototype using the public generator API. The two directory arguments for generated results must be fresh. No reserved generator validation seeds are used.
