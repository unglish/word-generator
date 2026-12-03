# Why the positional phone score fell for longer roots

The clearest loss comes from the middle and end of longer bare words. Vowel-to-consonant pairs account for 83% of the net decline in their mean raw bigram score. The pair `AH N` contributes 66% on its own. Disyllables gain on the same measure. This makes the position of a sampled vowel-to-vowel window a better next experiment than changing the overall consonant budget. [Score decomposition](long-root-uci.json) · [Paired shape comparison](long-root-shapes.json)

## Where the score moves

The scorer sums the held-out dictionary probability of each phone pair at its absolute position in the word, starting from a constant of 1. It then ranks that sum against dictionary spellings in the same fold and at the same projected phone length. The following table standardizes each engine to the same joint distribution of root syllable count and realized surface phone length. Each stratum with at least ten draws per arm receives its share of the pooled sample. This retains more than 99.6% of each cohort shown. The positional and phone-pair contributions sum to the mean raw-score difference. The percentile is a separate, nonlinear rank. [Frozen scorer](../../quality/uci/scorer.ts) · [Probe](long-root-uci.mjs)

| Profile and root length | Fitted, prototype eligible for standardization | Mean percentile, fitted → prototype | Change in mean raw score × 1,000 |
| --- | ---: | ---: | ---: |
| Bare lexicon, 2 syllables | 26,577, 26,573 | 44.83 → 45.96 | +0.627 |
| Bare lexicon, 3+ syllables | 12,737, 12,728 | 33.72 → 31.49 | −2.159 |
| Default lexicon, 2 syllables | 26,542, 26,542 | 43.97 → 45.13 | +0.714 |
| Default lexicon, 3+ syllables | 12,690, 12,687 | 32.02 → 30.90 | −1.283 |

Among longer bare roots, pairs starting at phone positions 5 through 9 contribute −1.785 of the −2.159 raw change per thousand words. Grouping those same draws by pair family gives −1.782 for vowel→consonant pairs. Grouping by individual pair gives −1.420 for `AH N` and −0.366 for `AH L`, with 37.4 and 9.7 fewer occurrences per thousand words respectively. These partitions overlap. On bare disyllables, consonant→vowel and consonant→consonant pairs instead contribute gains of +0.387 and +0.314. With morphology enabled the decline is less concentrated in one pair, though positions 5–9 still contribute 86% of the net raw loss and `AH N` contributes 36%. [Position, family and token breakdowns](long-root-uci.json)

One matched example is *breanerden* /ˈbri:.nɚ.dən/ (83rd percentile) and *breadepir* /ˈbri:.di:.pɪr/ (9th). Both have three root syllables, eight projected phones and the same winning attempt. The first has `AH N` at positions 7–8. Another draw, *izerfran* → *imanwed*, moves `AH N` from positions 6–7 to positions 3–4. These show how the positional scorer distinguishes endings. Several other phones also changed. The examples are draws 20 and 60 of primary lexicon development seed 69212153. [Paired score packet](uci.json.gz)

## What the planner and vowels explain

The two schedules agree on realized total interlude lengths and both edge lengths for 68% of longer bare word pairs. Among 3,772 pairs with the same lengths, the same winning attempt and no candidate hiatus, the mean score still falls 1.64 percentile points. The corresponding disyllables gain 1.45 points across 13,267 pairs. Across all 12,766 longer bare pairs with percentile peers in both arms, the 337 with an initially empty consonant run contribute only −0.17 points to the overall −2.25-point mean paired change. Holding all lengths fixed still allows the actual phone sequence and stress to differ. [Draw-level partitions](long-root-shapes.json)

`AH` in UCI is a stress-stripped ARPAbet label shared by generated /ə/ and /ʌ/. The scorer also discards syllable boundaries. Separately, the selected attempt's pre-stress `engineDraws` trace preserves exact lexical vowel identities, and the archived fit distinguishes dictionary AH0 (mapped to /ə/) from AH1/AH2 (mapped to /ʌ/). Those data reveal a positional mismatch before spelling or surface realization.

| Share of right nuclei in roots with 3+ syllables | Audited roots | Fitted bare draws | Prototype bare draws |
| --- | ---: | ---: | ---: |
| Internal /ə/ | 32.1% | 32.1% | 34.4% |
| Final /ə/ | 38.0% | 30.7% | 27.3% |
| Internal /i:/ | 7.8% | 8.1% | 11.9% |
| Final /i:/ | 13.8% | 13.2% | 11.0% |

The archived corpus contributes 23,863 surface-weighted internal right nuclei and 15,404 final right nuclei in these longer roots. The prototype pools windows from both positions and from disyllables when fitting. It moves the shares of schwa and /i:/ away from both positional reference distributions. This supports testing a position-sensitive window draw. The contribution of either vowel in isolation remains unmeasured because neighboring consonants, stress repairs and retry outcomes can also change. [Reference counts](long-root-reference.json) · [Generated nucleus counts](long-root-uci.json)

## One revision to test

For roots with three or more nuclei, fit the existing vowel-to-vowel window outcomes separately when their right nucleus is internal or final. Preserve the surface weights, total-length planner, syllabification rule, scorer and disyllable path. Use the existing pooled distribution when a positional cell lacks sufficient support. This changes one experimental factor.

Repeat these same development schedules. The evidence for advancing that revision would be recovery toward the fitted long-root median and below-10th-percentile rate, a smaller matched-length `AH N` deficit and raw vowel shares closer to their measured positions. Check that disyllable and monosyllable controls retain their outputs and that trigram, rare-pair, spelling, retry and throughput results still support the candidate. A human pronunciation comparison would address reader preference separately. [Primary results by root size](uci.md)

## Reproduce

From the candidate checkout use the pinned captures and projections produced by `reproduce.sh`. Set `packet` to the evidence directory and `out` to the directory containing those captures.

```sh
node --import tsx "$packet/long-root-uci.mjs" "$out/fitted" "$out/candidate" "$out/long-root-uci.json"
python3 "$packet/long-root-shapes.py" "$out/fitted.full.gz" "$out/candidate.full.gz" "$out/long-root-shapes.json"
git fetch origin tag archive/pr-568
python3 "$packet/long-root-reference.py" "$out/long-root-reference.json"
```
