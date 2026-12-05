# How written-length relaxation affects text and lexicon words

Keep the existing two-letter relaxation schedule in text mode. In the two text profiles, the schedule generated more exact readings of the 100 common-word targets on all five development streams. It also generated more wrong readings of those spellings. It mostly moved final spellings from three letters to two. The finished share at three letters or shorter barely moved. The lexicon profiles produced smaller and less consistent coverage gains, and support retaining the established lexicon behavior while running the separate #589 chooser experiment.

The fitted English `joint-rime-onset` engine came from merged main `413d69c3f0764da4ed902553be8bff8316aa3944`. The shared arm uses the shipped English config. The disabled arm removes only `syllableStructure.letterLengthRelaxedAfter`. The lexicon-only arm uses the shared arm’s config in lexicon mode and the disabled arm’s config in text mode. The two-letter schedule is `{1: {2: 5}}`, where 5 is a zero-based attempt index. The letter target bands, including `[2, 4, 6, 8]` for monosyllables, and the global relaxed acceptance thresholds are held fixed. [#562](https://github.com/unglish/word-generator/issues/562) · [#449](https://github.com/unglish/word-generator/pull/449) · [#589](https://github.com/unglish/word-generator/issues/589)

## Paired counts

All four profiles have five development streams of 10,000 consecutive word keys each. The three profiles already in the quality protocol use their assigned streams. Text bare reuses the text-default streams with morphology set to false. The three arms use identical keys within each profile. This is 200,000 paired profile/key observations. Generating both distinct configurations took 400,000 traced draws. The table shows the disabled arm followed by the enabled arm. In lexicon mode, the lexicon-only arm reproduces the shared arm. In text mode, it reproduces the disabled arm.

| Profile | Affixes | Keys | Scheduled | Changed spelling / IPA / either | Final 2, 3, ≤3 off → on | Spelling draws off → on | Exact draws off → on | Wrong draws off → on | Exact types off → on |
|---|---|---:|---:|---:|---|---:|---:|---:|---:|
| lexicon-default | all | 50,000 | 80 | 77 / 75 / 77 | 11, 196, 207 → 36, 183, 219 | 22 → 24 | 15 → 16 | 7 → 8 | 10 → 11 |
| lexicon-default | bare | 24,117 | 36 | 35 / 35 / 35 | 11, 192, 203 → 36, 167, 203 | 22 → 24 | 15 → 16 | 7 → 8 | 10 → 11 |
| lexicon-default | affixed | 25,883 | 44 | 42 / 40 / 42 | 0, 4, 4 → 0, 16, 16 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 |
| lexicon-bare | all | 50,000 | 88 | 86 / 85 / 87 | 24, 610, 634 → 88, 547, 635 | 80 → 86 | 57 → 60 | 22 → 24 | 22 → 25 |
| text-default | all | 50,000 | 205 | 202 / 202 / 202 | 7, 1195, 1202 → 124, 1098, 1222 | 124 → 146 | 78 → 95 | 45 → 49 | 27 → 40 |
| text-default | bare | 27,465 | 124 | 123 / 123 / 123 | 7, 1193, 1200 → 124, 1083, 1207 | 123 → 145 | 77 → 94 | 45 → 49 | 26 → 39 |
| text-default | affixed | 22,535 | 81 | 79 / 79 / 79 | 0, 2, 2 → 0, 15, 15 | 1 → 1 | 1 → 1 | 0 → 0 | 1 → 1 |
| text-bare | all | 50,000 | 214 | 211 / 211 / 211 | 15, 2185, 2200 → 214, 1996, 2210 | 197 → 237 | 118 → 147 | 78 → 87 | 32 → 47 |

The schedule was used in 205 of 32,582 selected monosyllabic roots with text morphology enabled and 214 of 32,582 with it disabled. The corresponding lexicon figures are 80 of 10,710 and 88 of 10,645. These denominators come from the selected root before affixes. All three spelling bins in the table refer to finished words, with the stated subgroup denominator. In the 21,162 finished text monosyllables with morphology enabled, two-letter words rose from 7 to 124, three-letter words fell from 1,194 to 1,097, and at-most-three-letter words rose from 1,201 to 1,221.

With morphology enabled, 81 of 205 scheduled text roots and 44 of 80 scheduled lexicon roots received an affix. There were 79 and 42 changed finished words in those subgroups respectively. The same affix status held within every pair. Of the 205 scheduled text selections, 66 finished above three letters. The gains in exact common-word readings in these morphology-enabled profiles all came from words that finished bare.

The [#561](https://github.com/unglish/word-generator/issues/561) reference has 6,846 monosyllables among 45,904 CMU/SCOWL surface spellings through size 60. Counts for two, three and at most three letters are 61, 577 and 663. The corresponding fitted bare lexicon counts in this sample are 88, 545 and 633 among 10,645 finished monosyllables with the schedule, against 24, 608 and 632 with it disabled. Thus the schedule puts the two-letter bin near the ordinary-dictionary share (0.83% vs 0.89%), while the overall short-word bin stays near 5.95% (reference 9.68%). This dictionary reference describes lexical types and gives a baseline for the regression test. It supplies no running-text frequency target.

## Target coverage

Coverage uses the 100 spellings measured in #449, extracted from `demo/commonWordsWorker.js` at the pinned commit. It compares the full lexical word after affixation and stress resolution with any recorded pronunciation for that spelling in pinned CMUdict `74790861f652b15e4ac49015a90074ad62a27690`. There are 150 readings across the list, with alternatives for 39 words. The method uses the generator’s published segment identities, ignores aspiration and syllable boundaries, distinguishes schwa (CMU AH0) from stressed STRUT (AH1/AH2), and compares lexical stress for multisyllables. Isolated monosyllables have their stress mark ignored so a recorded weak reading can qualify if its segments match. Generated /ɚ/ maps to CMU's rhotic ER and ambiguous /ɜ/ is classified separately as unmapped. In text with morphology, unmapped target draws were 1 → 2. In bare text they were 1 → 3. In lexicon with morphology they were 0 → 0, and in bare lexicon they were 1 → 2. First-pronunciation-only and surface-reading sensitivity counts are in the summary. Counting only the first dictionary pronunciation also added 13 distinct targets in text with morphology (26 to 39) and 15 in bare text (30 to 45). Matching surface pronunciations gave the same counts as the primary comparison.

Text with morphology gained 14 exact target types and lost *she*. Its net exact-token gain was +17, made up of 21 gains and 4 losses at the paired-key level. Bare text gained 16 exact target types and also lost *she*. Its net exact-token gain of +29 came from 33 gains and 4 losses. The per-seed net exact-token gains were +2, +7, +2, +1 and +5 for text with morphology, and +4, +10, +2, +3 and +10 for bare text. Lexicon with morphology ranged from 0 to +1. Bare lexicon ranged from −1 to +2. The summary names every observed target and records spellings with wrong or unmapped pronunciations. An absent target at this sample size means that the sample never found a matching reading. #449's 10-million-draw measurements used spelling-only coverage on a different engine and cannot be used as exact-reading counts.

## Traced examples

Each pair below is from text with morphology enabled, seed 4167471042. Draw indices and attempt indices are zero-based. The stream JSON keeps the complete public traces.

| Draw | Key | Schedule disabled | Schedule enabled | Trace evidence |
|---:|---|---|---|---|
| 7,009 | `29d81cae45cdc696` | *oil* /ɔɪl/, attempt 10 | *we* /wiː/, attempt 5 | Grapheme selection writes *wee*, then `gapSpelling:we` emits the two-letter spelling before length scoring. The finished lexical phones equal CMU W IY1. |
| 754 | `15f44aa1a023d2ee` | *osh* /ɑʃ/, attempt 6 | *at* /ɑt/, attempt 5 | Grapheme selections write *a* for /ɑ/ and *t* for /t/. The spelling matches, while the vowel differs from CMU AE1 T. |
| 2,226 | `9c623e6020e0aa1a` | *she* /ʃiː/, attempt 6 | *po* /pʰəʊ/, attempt 5 | Scheduled selection ends the search on the two-letter option, before it can accept an exact *she*. |
| 422 | `e4794054134ab4c4` | *eable* /ˈiː.ə.bəl/, attempt 0 fallback | *awable* /ˈɔ.ə.bəl/, attempt 5 | The writer emits *aw* for repaired /ɔ/. Both traces realize the same *-able* suffix, so the root choice changes a six-letter finished word, even though both selected roots scored two letters. |

## Reproduction

Use Bun 1.1.42, Python 3 and [the pinned CMU dictionary](https://raw.githubusercontent.com/cmusphinx/cmudict/74790861f652b15e4ac49015a90074ad62a27690/cmudict.dict), whose SHA-256 is `81917843c7f44ce2b094ac63873c2c7a4cf802040792c455ba3ca406891c3d22`.

```sh
bash reproduce.sh /path/to/word-generator /path/to/cmudict.dict /tmp/562-reproduction
```

`paired.mjs` calls the public generator with `trace: true` on both distinct configs. It checks the returned engine, word key, planning targets and actual affix status on every pair. A change in output or selected index must accompany a scheduled acceptance. `controls.mjs` independently instantiates all three arms and checks full traced outputs on 10,240 representative profile/key pairs, including 28 scheduled selections. It also replays seed 957 before the schedule opens and seed 10 with the schedule exercised, and compares traced and untraced outputs for every representative key. An independent implementation recounted the first full stream in each profile and reproduced the key tallies. A second full run using Node 24.22.1 and the locked tsx 4.21.0 reproduced all 20 streams’ key hashes, counts and target classifications. The saved examples also matched in spelling, pronunciation and selected attempt. One raw trace hash differed between Node and Bun. Replaying those controls and comparing the saved examples isolated differences of one floating-point step in diagnostic log probabilities, at most 2.23 × 10⁻¹⁶.

`summary.json.gz` (reproduced as `summary.json`) contains per-seed and pooled histograms, named targets and paired changes. `streams.tar.gz` contains the 20 original stream files and their complete trace witnesses. `controls.json` records the replay checks. `summarize.py` independently checks that all four profiles supply their five development streams and reconciles per-stratum totals, the final length bins and the target states with the paired transitions. The reserved validation streams did not run.
