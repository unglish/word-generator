# English sound-first roots with position-specific vowel windows

**Advance the positional revision to blinded human review. Keep the fitted English engine as the default.** The revision reversed the original prototype’s longer-root pronunciation regression on every primary development stream. It preserved the original prototype’s spellings, pronunciations and full traces for all 166,896 one- and two-syllable controls across the four profiles. Written scores changed little overall, and most longer spellings are still unusual by dictionary standards. The next decision needs evidence about what people can read and pronounce. [Blinded reading sample](reading-sample.md) · [Original experiment](https://github.com/unglish/word-generator/tree/archive/pr-592/evaluation/experiments/issue-588)

## Comparison

Each arm generated 200,000 words on the same development keys. The four profiles each have five continuous streams of 10,000 draws. The fitted default is commit `8a354d0f`, the original sound-first engine is `ed4c820b` and the positional revision is `3d9ead8b`. Both experimental arms register the same `sound-first` engine id in their respective checkouts. The revised model weights vowel-to-vowel windows by whether their right vowel is internal or final in a root of three or more syllables. It backs off to the pooled legal window distribution when positional support is sparse. All three use the same root chooser and writer. Validation seeds remain available for a potential default change. [Fit and source counts](position-fit.md) · [Clean fitted manifest](fitted-manifest.json.gz) · [Clean pooled manifest](pooled-manifest.json.gz) · [Clean revised manifest](revised-manifest.json.gz)

### Longer-root pronunciation

UCI ranks each emitted sequence of surface phones against dictionary pronunciations of the same length in its held-out fold. The following table covers lexical roots, including any affixes present in the emitted word. Tail rates use draws with a same-length peer. In the 3+ primary cohort there were 12,732 / 12,734 / 12,734 eligible ranks among 12,736 draws. The fitted and revised runs scored every 3- and 4-syllable draw. [Complete UCI scores and per-seed tails](profiles.json)

| Lexicon with morphology, root syllables | Draws per arm | Median pair percentile, fitted / pooled / revised | Below 10th percentile, fitted / pooled / revised |
|---|---:|---:|---:|
| 1 | 10,710 | 56.55 / 56.55 / 56.55 | 5.08% / 5.08% / 5.08% |
| 2 | 26,554 | 40.77 / 42.34 / 42.34 | 14.25% / 13.79% / 13.79% |
| 3 | 8,769 | 29.88 / 27.04 / 31.15 | 22.88% / 24.67% / 20.95% |
| 4 | 2,969 | 17.63 / 17.14 / 20.54 | 37.52% / 38.56% / 33.45% |
| 5+ | 998 | 10.89 / 9.63 / 14.93 | 48.49% / 50.40% / 42.27% |
| 3+ combined | 12,736 | 24.94 / 23.29 / 27.30 | 28.29% / 29.92% / 25.53% |

For 3+ roots, the median gain versus the pooled model ranged from 2.74 to 5.14 percentile points across the five streams. The tail shrank by 3.54 to 5.14 percentage points versus pooled and 1.74 to 4.13 points versus fitted. The 5+ group has only about 200 draws per seed. In the individual four-syllable stratum one seed had a 0.34-point higher tail than fitted. The comparison measures development-set behavior. [Fitted versus revised UCI](uci-fitted.md) · [Pooled versus revised UCI](uci-pooled.md)

A separate calculation gave each arm the same distribution of root syllables and realized surface phone count. We retained cells with at least ten draws in every arm and weighted each by its combined count. For primary lexicon 3+ roots, the mean pair percentile at these matched lengths was 32.02 / 30.90 / 33.70. In bare lexicon it was 33.71 / 31.48 / 35.04. The projected `AH N` pair accounted for much of the original deficit. Its bare-root raw-score contribution was 0.011171 / 0.009751 / 0.010331, closing 41% of the gap from pooled to fitted. Primary lexicon closed 93%. The denominator here is standardized words. This measure adds the dictionary probability at each position where the pair occurs. [Matched-length results](long-roots.json) · [Scorer and aggregation](long-roots.mjs)

### What moved in the lexical root

The trace’s selected pre-stress `engineDraws` event records /ə/ and /ʌ/ separately. Both feed the surface `AH` projection. For bare roots with at least three syllables we counted every right nucleus, including draws without a UCI peer. Each arm had 18,206 internal and 12,769 final right nuclei. The archived stem reference has 23,863 internal and 15,404 final surface-weighted observations.

| Right nucleus and position | Audited stems | Fitted | Pooled | Revised |
|---|---:|---:|---:|---:|
| /ə/ internal | 32.08% | 32.14% | 34.37% | 32.80% |
| /ə/ final | 38.02% | 30.68% | 27.25% | 32.41% |
| /i:/ internal | 7.79% | 8.12% | 11.92% | 10.64% |
| /i:/ final | 13.83% | 13.16% | 10.99% | 14.31% |

The reference, pooled and revised counts of final schwa were 5,857/15,404, 3,479/12,769 and 4,138/12,769. The original prose rounded the unchanged 3,479/12,769 to 27.3%. All three other measured vowel/position cells also moved closer to their reference values than pooled. Final schwa is still 5.61 points below the audited share. The 2,560 forced mono/disyllable controls and 20,480 existing-engine controls matched completely. A separate full-word comparison covered every naturally sampled one- and two-syllable result as well as the forced monosyllable profile. Across 103,937 mono- and 62,959 disyllables the archived public Word and trace records were byte-identical between pooled and revised. The independent boundary audit agreed on all 57,561 medial divisions. [Independent controls](control-hashes.txt) · [Sample-wide counts by seed](short-controls.json) · [Boundary audit](revised-boundaries.md)

## Pronunciation, written forms and retries

Each cell gives fitted / pooled / revised. Percentiles use same-length held-out dictionary peers. Retry figures are total root attempts, including the first proposal. The forced monosyllables are the identical-output control. [Full profile, morphology, length and seed results](profiles.json)

| Profile | Median phone trigram percentile | Words with a rare phone pair | Median spelling percentile | Spelling below first percentile | Mean attempts |
|---|---:|---:|---:|---:|---:|
| Lexicon with morphology | 15.46 / 21.18 / 21.99 | 4.28% / 2.62% / 2.60% | 3.10 / 3.43 / 3.47 | 29.61% / 28.14% / 27.88% | 2.58 / 2.01 / 2.02 |
| Lexicon bare | 14.84 / 20.02 / 21.20 | 3.21% / 1.65% / 1.52% | 3.06 / 3.30 / 3.40 | 30.49% / 29.43% / 28.96% | 2.61 / 2.04 / 2.04 |
| Forced monosyllables | 59.40 / 59.40 / 59.40 | 0.42% / 0.42% / 0.42% | 29.11 / 29.11 / 29.11 | 1.33% / 1.33% / 1.33% | 1.45 / 1.45 / 1.45 |
| Text with morphology | 31.02 / 33.56 / 34.02 | 3.37% / 2.79% / 2.72% | 9.53 / 9.59 / 9.60 | 18.02% / 17.11% / 16.77% | 1.82 / 1.72 / 1.72 |

In primary lexicon, 6.73% / 7.08% / 7.08% had dictionary pronunciations and 3.93% / 4.01% / 4.01% had dictionary spellings. Within-seed duplicate spelling rates averaged 1.18% / 1.11% / 1.12% and duplicate IPA rates 1.43% / 1.41% / 1.41%. Fallback rates were 1.56% / 1.17% / 1.18%. The 25,883 actually affixed draws had median phone-pair percentiles of 41.47 / 41.83 / 42.41. The 24,117 bare draws in that same profile had 38.95 / 39.29 / 40.82. The quality harness’s existing root-spelling-versus-final-spelling diagnostic flagged all actually affixed words in each arm. Other invariant counts were zero. [Standard quality against fitted](quality-fitted.md) · [Against pooled](quality-pooled.md)

KenLM compares written letter sequences independently of phone scores. Among primary roots with three or more syllables, 72.56% / 71.48% / 70.46% of KenLM-eligible spellings were still below the first dictionary percentile. The best-scoring revised changes can still lead readers toward a different pronunciation. Among 5,136 changed, same-length primary long-root pairs with both spellings absent from the reference, the largest percentile gain was `ackorsy` → `emerger` (0.3 → 69.4). The revised writer emitted /ɪˈmɚ.gɚ/ with hard /g/ before `e`. The largest loss was `harrogating` → `harroforing` (54.9 → 2.2). The first eligible scheduled example was `whilithmib` → `whilismath` (0.0 → 2.5). Membership in the 45,904-type reference is the filter here. [Three-arm spelling scores and keys](spelling-movers.json) · [Traced replay](spelling-traces.json.gz) · [Blinded reading sample](reading-sample.md)

The canonical UCI packets include full public traces of the five largest positive and five largest negative phone-pair percentile changes in each eligible prior-root length stratum, first-stage differences, both winning attempt indices, the exact seed, stream key and draw index. Against pooled, the biggest gain was `ebricsplords` → `instroltants` (+99.53 percentile points, seed 2089697863, draw 6,271, different winners). The largest decline was `retemunon` → `retemieperd` (−94.56, seed 69212153, draw 1,302, same winning attempt). When different attempts won, those traces describe independent root proposals. [Full fitted–revised UCI traces](uci-fitted.json.gz) · [Full pooled–revised UCI traces](uci-pooled.json.gz)

## Throughput

All three engines used their public untraced generators in one warmed process on an Apple M1 Max, Node 24.22.1. Each profile and development stream contributed 6,000 timed words per arm with arm order rotated, after 1,500 warm-up words per engine and profile. These are arm medians and separately calculated median within-seed speed changes. The raw report includes every run time and output checksum. [Benchmark](performance.mjs) · [Raw timings](performance.json)

| Profile | Fitted words/s | Pooled words/s | Revised words/s | Revised versus fitted | Revised versus pooled |
|---|---:|---:|---:|---:|---:|
| Lexicon with morphology | 4,831 | 7,479 | 7,685 | +62.2% | +4.6% |
| Lexicon bare | 4,878 | 7,656 | 7,897 | +56.2% | -0.4% |
| Forced monosyllables | 15,343 | 15,561 | 15,320 | +1.3% | -2.0% |
| Text with morphology | 8,096 | 10,259 | 10,292 | +28.1% | +1.0% |

## Reproduce

Use `bash reproduce.sh FITTED_CHECKOUT POOLED_CHECKOUT REVISED_CHECKOUT NEW_OUTPUT KENLM_BIN` with the three clean commits above, the repository’s installed dependencies, and Python 3.10 or newer. Set `PYTHON` to select that interpreter. KenLM is an offline diagnostic built from `4cb443e60b7bf2c0ddf3c745378f76cb59e254e5`. The spelling model and five fold hashes match the original experiment. KenLM uses one letter per token, sentence boundaries, normalization per letter plus the end marker, and at least 30 reference peers in the same spelling-length fold. UCI uses the repository's pinned projections and scorer. Both draw from the same 45,904 ordinary spelling types. Repeated generated draws are retained. No held-out generator cohort was used. See the separate boundary report for its corpus-side replay command. [Reproduction script](reproduce.sh) · [KenLM model hashes](kenlm-fit.json) · [Corpus fit verification](position-fit.json)
