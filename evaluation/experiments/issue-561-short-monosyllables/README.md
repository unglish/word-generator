# Bare monosyllable spelling lengths

The calibration used the fitted English default at `06c0becb2f9b72be939a542f5379353312fe0716`. The five lexicon-bare development streams in `evaluation/quality/protocol.json` each supplied 100,000 unforced draws with morphology disabled. Every generated output with one realized syllable contributed one observation of `written.clean.length`, including repeated spellings. Each file records consecutive 10,000-draw blocks, per-length counts, selection outcomes and the first traced example of each short length and acceptance route. The normal test uses block zero from all five streams.

The pinned ordinary reference intersects the selected CMU spelling types with the ordinary English and American SCOWL lists through size 60. Each of the 45,904 spellings contributes its first compatible unlabelled pronunciation. The 6,846 pronunciations with exactly one vowel phone include 25 one-letter spellings, 61 two-letter spellings and 577 three-letter spellings. The combined reference numerator is 663. The dictionary retains inflections and distinct homophones. Generated draws sample bare roots with replacement.

| Spelling length | Reference share | Fitted share across 107,745 monosyllables | Range across five seeds | SD across ten test-sized blocks | Gate |
| --- | ---: | ---: | ---: | ---: | ---: |
| Two letters | 0.891% | 0.810% | 0.669–0.881% | 0.0875 pp | 0.541–1.173% |
| Three letters | 8.428% | 5.102% | 4.919–5.229% | 0.1844 pp | 4.440–9.262% |
| At most three letters | 9.684% | 5.912% | 5.725–6.110% | 0.2197 pp | 5.203–10.572% |

Each test-sized block pooled 10,000 draws from each seed, yielding 10,645–11,059 monosyllables. At the gate's minimum of 10,000 monosyllables, the fitted-bin binomial standard errors are 0.0896, 0.2200 and 0.2358 percentage points. Each covers its observed block SD. The lower bounds subtract three such errors from the fitted shares rounded to 0.01 percentage point. The upper bounds add three errors evaluated at the exact dictionary shares. These tolerances allow further movement toward the dictionary while protecting against a decline from the fitted baseline.

## Sensitivity

All three replays ran the guard's actual assertions. In the original 50,000-draw sample there were 88 two-letter and 545 three-letter forms among 10,645 monosyllables. All 88 used the delayed schedule. Without the schedule, 24 two-letter forms survived as fallbacks and 608 had three letters. Raising the one-syllable letter band's peak minimum from four to five produced 564 two-letter forms and zero three-letter forms. At seed 2380207674, zero-based draw 30, the default returned `may` at attempt 4 with letter penalty 0.5. Raising the peak returned `bo` at attempt 6 with penalty 1.5 through the delayed schedule. The combined share still passed in each configuration.

The third replay moved every third two-letter and every ninth three-letter output into the four-letter bin after generation. The two individual checks passed at 59 and 485 forms. Only the combined check failed at 544/10,645 (5.110%). This is a constructed count perturbation.

## Reproduction

Use the checkout of this archive tag, Node 24, Python 3.10+ and the committed npm lockfile. From the repository root run the following commands. Each probe writes to the supplied empty output directory. The mutation replay creates temporary sibling test files and removes them when it finishes.

```sh
npm ci
packet=evaluation/experiments/issue-561-short-monosyllables
out=$(mktemp -d)
for stream in 0 1 2 3 4; do
  node --import tsx "$packet/measure.mjs" fitted "$stream" 10 "$out"
  node --import tsx "$packet/measure.mjs" unscheduled "$stream" 1 "$out"
  node --import tsx "$packet/measure.mjs" raisedPeak "$stream" 1 "$out"
done
python3 "$packet/summarize.py" "$out" > "$out/summary.json"
diff "$packet/summary.json" "$out/summary.json"
python3 "$packet/mutations.py" "$out"
npm test -- evaluation/quality/short-monosyllables.test.ts src/core/length-semantics.test.ts
```
