# Short English words, PR #657

This tag preserves the measurements for generator commit `316547cb`. The comparison identifies the candidate by its pre-commit source digest and the clean baseline by commit `3c791f7c`. The default English generator uses a bare-word retry schedule and permits standalone *a* and *i*.

- [Quality comparison](comparison.md) covers 150,000 traced draws per version, with [machine-readable summaries](comparison.json).
- [Paired pronunciation and spelling comparison](uci/packet.md) covers the 50,000 default draws, with [compressed results](uci/packet.json.gz).
- [Race replays](race.json.gz) contains `outcomes` with one replay seed and trace per target and `transitions` with six comparisons against the intermediate schedule that always let five letters pass on try two.

## Longer samples of bare words

Use the five development seeds from the `lexicon-bare` profile in `evaluation/quality/protocol.json`. Create one `createSeededRng(seed)` stream per seed. Repeatedly call `generateWord({rand, morphology: false, trace: true})` and count `written.clean.length` within each group of `syllables.length`. For one syllable, count 100,000 draws per seed. For two syllables, use the first 50,000 draws per seed. All generated spellings count, including repeats. The dictionary uses one vote per ordinary CMU/SCOWL spelling.

| Syllables | Letters | Main | PR | Reference |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 1 | 0 | 61 | 25 |
| 1 | 2 | 98 | 316 | 61 |
| 1 | 3 | 2,887 | 7,301 | 577 |
| 1 | All | 107,745 | 107,745 | 6,846 |
| 2 | 3 | 0 | 168 | 20 |
| 2 | 4 | 11 | 2,628 | 334 |
| 2 | 5 | 8,357 | 12,766 | 1,660 |
| 2 | 6 | 55,600 | 50,299 | 4,008 |
| 2 | All | 132,750 | 132,750 | 17,195 |

The one-syllable measurements were taken before the two-syllable schedule changed. The latter only changes eligibility for two-syllable roots. The dictionary includes letter names. English licenses only *a* and *i* as single-letter words.

## Race replays

Use `generateWord({seed, morphology: true, trace: true})` for each seed in `outcomes`. Compare the lowercase clean spelling to the target. The pronunciation comparison uses the surface projection from `evaluation/quality/uci/reference.ts`. Each target has a replayable spelling, and 90 have a matching pronunciation. The other ten use an unvoiced initial *th*. Some seeds came from targeted searches, so these examples do not estimate a race completion time.

## Checks

The local check passed lint, type checks, both bounded models, 2,005 generator and quality tests and 416 review tests. The package smoke test, demo worker sync and seven diagnostics passed. The separate spelling certificate model reported identical failures on both revisions.
