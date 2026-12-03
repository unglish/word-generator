# English sound-first root experiment (#588)

The fitted engine draws an onset, nucleus and coda for each syllable. The prototype instead plans consonant counts between vowels, draws corpus-weighted sound sequences, and assigns consonants to syllables using the audited longest-onset rule before stress. Both engines pass their lexical root through the same chooser, writer and surface realization.

**Revise the prototype and keep the fitted English default.** The prototype produced more typical three-sound sequences and reduced retries. Positional phone-pair scores declined on longer roots. The next experiment should fit internal and final vowel-to-vowel windows separately and check the /ə/ and /ʌ/ distributions by position. In bare roots of three or more syllables, vowel-to-consonant pairs accounted for 83% of the net raw positional score decline. The single projected pair `AH N` accounted for 66%. Development data justify trying that revision. The project reserves the validation seeds and maintainer review for a possible default change. Reader and listener preference was outside this measurement. [Longer-root analysis and traces](long-root-uci.md)

## Paired development results

Five development streams of 10,000 words in each of four public-generator profiles gave 200,000 paired draws. Every pair matched on its random word key, root syllable target, phoneme target, affix plan and whether an affix was actually applied. The realized root syllable histogram also matched in each profile. No validation stream was consumed. The before arm was the fitted English default in commit `8a354d0f`; the after arm opted into `sound-first` on `ed4c820b`. [Quality comparison](quality-comparison.md) · [Profile, per-seed, morphology and root-length results](profiles.json) · [Canonical UCI observations and exact counts](uci.md)

| Profile (50,000 each) | Positional phone-pair median percentile | Phone trigram median percentile | Draws with rare pairs | Spelling median percentile | Mean root attempts |
|---|---:|---:|---:|---:|---:|
| Lexicon, morphology enabled | 40.36 → 40.71 | 15.46 → 21.18 | 4.28% → 2.62% | 3.10 → 3.43 | 2.58 → 2.01 |
| Lexicon, bare | 43.22 → 42.95 | 14.84 → 20.02 | 3.21% → 1.65% | 3.06 → 3.30 | 2.61 → 2.04 |
| Forced bare monosyllables | 62.53 → 62.53 | 59.40 → 59.40 | 0.42% → 0.42% | 29.11 → 29.11 | 1.45 → 1.45 |
| Text, morphology enabled | 54.11 → 54.27 | 31.02 → 33.56 | 3.37% → 2.79% | 9.53 → 9.59 | 1.82 → 1.72 |

In the primary lexicon sample, the share below the tenth reference percentile for phone trigrams fell from 41.99% to 34.98%. Every development seed improved, by 6.12 to 7.60 percentage points. The share of dictionary pronunciations rose from 6.73% to 7.08%, and dictionary spellings rose from 3.93% to 4.01%. Within each 10,000-draw stream the mean share of duplicate spellings fell from 1.18% to 1.11%, and duplicate IPA from 1.43% to 1.41%. The 95th percentile of attempts fell from 7 to 5 and fallback from 1.56% to 1.17%. In 20,481 of these pairs different attempts won. The UCI mover traces label each winning attempt. [Lexicon UCI and guide metrics](uci.md)

The pooled positional pair median conceals a split by initial root length. Two-syllable roots improved from 40.77 to 42.34. Three-syllable roots fell from 29.88 to 27.04. The latter group's share below the tenth percentile increased by 1.79 percentage points. Four- and five-or-more-syllable roots also worsened on that tail measure. The prototype reduced several rare reference pairs substantially, including `NG AH` (266 → 24 draws) and `ZH M` (146 → 4), while `AH AH` increased from 19 to 68. The `AH` projection includes more than one English vowel. [Root-length strata and rare pairs](uci.md)

The primary lexicon sample contained 25,883 actually affixed words in each arm. Among these draws the median phone trigram percentile rose from 20.57 to 27.19, rare-pair incidence fell from 4.95% to 3.52%, and mean attempts fell from 2.40 to 1.91. Among the 24,117 bare draws in that same profile the corresponding values changed from 11.39 to 16.30, 3.56% to 1.66%, and 2.77 to 2.12. The forced monosyllable control had identical spellings, IPA, stress, observed shape, raw sounds and retry counts on all 50,000 pairs. Separate base-versus-candidate replays matched all serialized Word and trace hashes for both existing engines, 2,048 cases each, including morphology, both modes and forced lengths 1–7. [Profile details](profiles.json) · [Existing-engine replay](existing-engine-replay.mjs) · [Replay hashes](existing-engine-hashes.txt)

## Written forms and trace review

Character five-gram scores compare a spelling to ordinary spellings of the same length. In the primary lexicon cohort the share below the first spelling percentile fell from 29.61% to 28.14% and the share below the tenth fell from 73.28% to 72.37%. There were at least 30 eligible same-length peers for 49,828 before and 49,855 after spellings. After excluding dictionary spellings, the primary median still rose from 2.75 to 3.08. The median was 0 in both arms for roots of four or more syllables. At least half scored below every eligible reference peer. The traces illustrate why the improvement in typical letter sequences leaves actual readability open.

- At lexicon seed 101601885, draw 4,235, `distry` /ˈdɪ.stri:/ became `ristwe` /ˈrɪs.twə/. The writer explicitly assigned final `e` to schwa after `tw`. The spelling percentile fell from 97.86 to 1.27. A reader could overlook that second vowel.
- At lexicon seed 2089697863, draw 9,244, `doudaf` /ˈdaʊ.dəf/ became `dering` /di:ˈrɪŋ/. The writer used `e` for /i:/ followed by `ring`. The written score rose from 0.09 to 99.92. Familiar `-ing` letters give little evidence about the intended stress. Both are bare roots.
- At bare-lexicon seed 1304238451, draw 3,568, `assing` /əˈsɪŋ/ became `icheam` /ˈɪ.kʰi:m/. The writer selected `ch` for /k/ and `ea` for /i:/ in the prototype's second syllable. The spelling percentile fell from 99.73 to 0.25.

These examples were selected mechanically as extreme spelling movers with equal written length and root syllable count where both spellings are absent from the reference. The packet also includes the first scheduled draw of each stream. Each example replays from the archived key with tracing on and off. The UCI packet separately includes the first four primary lexicon draws per seed and the largest positive and negative phone-pair score changes in each root stratum. No reader or listener ratings were collected. [Example selection and scores](examples.json) · [Full paired traces](examples-traced.json.gz) · [UCI pair movers](uci.md)

The largest positional phone-pair percentile gain was `itchos` → `intors` (+99.57, seed 3921817393, draw 2,636). Different attempts won (6 → 3). The largest loss was `eckilinshan` → `enyumefurat` (−99.18, seed 69212153, draw 7,126). Attempt 0 won in both arms. Full before and after public traces are respectively in `movers[1].positive[0].traces` and `movers[3].negative[0].traces` in the compressed UCI JSON, alongside the per-position score contributions. [UCI trace packet](uci.json.gz)

## Throughput

In one warmed Node 24.22.1 process on an Apple M1 Max, each engine generated 3,000 untraced words per seed and profile. We alternated arm order by seed and profile, used the public generator and counted output characters in each batch. Each arm generated 60,000 timed words. Timings exclude generator construction and include root proposals, retries, spelling and surface realization. The arm medians summarize five runs separately. The change column takes the median of five within-seed ratios.

| Profile | Fitted median words/s | Sound-first median words/s | Median paired change | Five paired changes, min–max |
|---|---:|---:|---:|---:|
| Lexicon, morphology enabled | 4,553 | 6,728 | +56.0% | +16.6% to +59.3% |
| Lexicon, bare | 4,597 | 7,524 | +62.3% | +58.1% to +66.1% |
| Forced bare monosyllables | 14,827 | 14,957 | +1.0% | −7.7% to +4.0% |
| Text, morphology enabled | 7,586 | 9,330 | +23.3% | +18.8% to +37.0% |

The major throughput gains occur in profiles where the prototype also needed fewer root proposals. The monosyllable rates varied in both directions across seeds. [Benchmark script](perf.mjs) · [Raw run times, checksums and process CPU times](performance.json)

## Methods and reproduction

Fetch the original corpus and onset refs in the candidate checkout with `git fetch origin tag archive/pr-568 tag archive/pr-574 tag archive/issue-587`. Run `bash reproduce.sh CANDIDATE_CHECKOUT BASELINE_CHECKOUT NEW_OUTPUT KENLM_BIN` from this packet after installing the repository's pinned dependencies in both checkouts. Use the pinned commits above. The script uses only the development cohort and public generator entry points. Reference phone percentiles, trigram, rare-pair and dictionary membership use the repository's UCI and guide models fitted to 45,904 ordinary CMU/SCOWL spelling types. The baselines for dictionary overlap and within-stream duplicates differ, so both are retained. [Reproduction script](reproduce.sh) · [Projection](project.mjs) · [Pairing and aggregation](compare.py) · [Raw UCI results](uci.json.gz)

For spelling, build upstream KenLM at commit `4cb443e60b7bf2c0ddf3c745378f76cb59e254e5` with CMake and its Boost dependencies, targeting `lmplz` and `query`. This experiment fits five independent order-five modified Kneser–Ney models to the pinned spelling list. Each word is one line of space-separated letters. Lowercase ASCII spellings are assigned to five folds by the first eight bytes of SHA-256, unsigned big-endian, modulo five. Only other folds contribute training rows. The sentence score includes both word boundaries and is divided by the number of letters plus one. The percentile counts lower-scoring same-fold, same-length dictionary peers, with ties receiving half credit. The summary requires at least 30 peers for spelling medians and tails in each arm. This assay covers 215,656 distinct generated spellings across all draws. [KenLM fit and score script](kenlm.py) · [Model hashes](kenlm-fit.json)

For example, the following builds the two offline tools in a scratch directory. The published runtime and repository lockfile have no KenLM dependency.

```sh
git clone https://github.com/kpu/kenlm.git kenlm
git -C kenlm checkout --detach 4cb443e60b7bf2c0ddf3c745378f76cb59e254e5
cmake -S kenlm -B kenlm-build -DCMAKE_BUILD_TYPE=Release -DCMAKE_POLICY_VERSION_MINIMUM=3.5
cmake --build kenlm-build --parallel 2 --target lmplz query
```

The standard invariant counts matched across both arms. The existing orthographic trace records the root spelling for affixed words, so the surface-mismatch diagnostic flagged 25,883 lexicon and 22,535 text draws in each arm, exactly the actually affixed draws. Other invariant counts were zero.

The boundary comparison includes the audited X5 rule, traces for residual unsupported clusters and instructions for independent reproduction. The flat fit verifier reconstructed 6,992 distinct vowel-to-vowel windows and 65 audited onsets from 20,851 stems representing 42,670 surface observations, with 54,911 weighted windows. [Boundary report](boundaries.md) · [Independent flat table verifier](verify-fit.py) · [Reconstructed counts and hashes](fit-verification.json)
