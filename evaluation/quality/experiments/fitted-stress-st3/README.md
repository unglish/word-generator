# ST3 (#640): stress planned before sounds on joint-rime-onset

Evidence for PR #642. Base "ST1" is 00c9df49, the head of PR #641, extracted to a folder `st1`.
"Branch" is `stress/planned-before-sounds` (feature commit 76e9fbeb; measured from a snapshot that
differs from the commit only in one unexported helper), extracted to `branch`. Scripts named
`scripts/` are in this folder; the rest (measure.ts, stress-rates.ts, stress-table.py, end-stress.ts,
final-rhotic.ts, paired.ts) are in the `archive/pr-641` tag under
`evaluation/quality/experiments/fitted-stress-st1/scripts/`. `paired.ts` output (`paired.json`, 19 MB)
is not kept; rerun it to regenerate. Corpus: the aligned audited dictionary roots (20,848). All runs use bun.

Results are in `results/`. `results/sound-read.md` holds the maintainer's blind read.

## 0. Scope checks

| Check | Command | Result |
| --- | --- | --- |
| Root syllable count after structural repairs vs the shape plan (ST1, joint-rime-onset) | `bun scripts/plan-length.ts st1 3000000 20000` (natural, 4 and 7 syllables) | 0 of 60,000 roots differ. No repair adds or drops a syllable, so the brief's fallback is unreachable; the branch throws instead. |
| sound-first byte-identical to ST1 | `bun scripts/identical.ts st1 <checkout> sound-first 3000000 20000` | 0 of 20,000 seeds differ, traced and untraced |
| legacy-weighted byte-identical to ST1 | same, `legacy-weighted` | 0 of 20,000 seeds differ, traced and untraced |
| Golden fixtures | `npm run golden:update` | only `golden-output.joint-rime-onset.json` changes |

## 1. Paired words and repairs (seeds 3,000,000–3,099,999, default engine)

`bun paired.ts st1 branch 3000000 100000 paired.json` (log: `results/paired.log`)

- Changed: 72,614 of 100,000 words (72.6%); spelling 71,964, pronunciation 72,587.
  Kinds: root consonants differ 66,500; vowels differ, consonants same 5,493; stress only 620; later stage only 1.
  Selected attempt differs in 28,053.
- Determinism (first 2,000 seeds on the branch): traced word minus trace equals untraced, and two runs agree: 2,000 of 2,000.
- Root lengths are the same on both sides (plan_shape is untouched): 1: 21,381; 2: 53,052; 3: 17,464; 4: 5,948; 5+: 2,155.

| Repair (words with it, of 100,000) | ST1 | Branch |
| --- | ---: | ---: |
| any repair | 12,033 | 9,562 |
| repairStressedNuclei | 1,468 | **3** |
| repairNucleusWordPositions | 4,676 | 3,005 |
| clearBannedSecondaryStress | 2,279 | 1,809 |
| alternateUnstressedRootNucleus | 2,234 | 2,695 |
| repairClusters | 1,134 | 1,144 |
| repairAffixBoundaryNucleus | 809 | 974 |
| repairFinalStressedNuclei | 380 | 412 |
| readUnstressedEnding / readStressedOpening | 71 / 59 | 61 / 57 |
| alternateMedialOnset | 49 | 44 |
| repairNucleusRime | 47 | 54 |
| respellUnstressedEnding | 16 | 19 |

Acceptance line: `bun scripts/rsn-hits.ts branch 3000000 100000` finds the 3 words. All 3 are
one-syllable roots that drew /ə/ (eining, spirls, reenth); one-syllable roots plan nothing.
**repairStressedNuclei replaces a vowel in 0 of 78,619 roots of two or more syllables (0.000%).**
The prototype left 0.01%.

## 2. Dictionary measures (seeds 2,604,000–2,653,999, 50,000 roots, `word.lexical.root`)

`bun measure.ts <side> aligned.jsonl default lexical 2604000 50000 out/measure-<side>.json`,
`bun stress-rates.ts <side> default 2604000 50000`, `bun stress-rates.ts branch dictionary 0 0`,
`python3 -I stress-table.py`, `bun end-stress.ts aligned.jsonl 2604000 50000 ... st1=st1 branch=branch`.
Outputs in `results/`.

Stress pattern distance (total variation from the dictionary; measure.ts floors in brackets):

| Syllables | ST1 | Branch | Floor |
| --- | ---: | ---: | ---: |
| 2 | 7.83% | 1.21% | 0.43% |
| 3 | 10.83% | 5.99% | 1.33% |
| 4 | 28.14% | 5.24% | 1.94% |
| 5 (stress-rates) | 27.6% | 5.4% | |

End stress at two syllables: dictionary 17.3%, ST1 23.0%, branch **18.9%** (19.3% at the dictionary's vowel mix).
Remaining gap is mostly V-then-V roots (dictionary 16.6%, branch 20.2%) and V-then-ɚ (4.3% vs 8.2%).
Longer roots: final primary at 3/4/5 syllables 4.1/0.9/0.3% dictionary, 9.8/4.4/2.6% ST1, 4.4/1.3/0.8% branch.

Adjacent stressed syllables (P or S next to P or S), by root length:

| Syllables | Dictionary | ST1 | Branch |
| --- | ---: | ---: | ---: |
| 2 | 27.6% | 31.0% | 27.8% |
| 3 | 13.5% | 18.9% | 14.0% |
| 4 | 8.8% | 18.3% | 9.7% |
| 5 | 11.4% | 23.0% | 10.1% |

Secondaries per root: all roots (measure.ts) dictionary 0.371, ST1 0.317, branch 0.268.
By length (stress-rates): 2: 0.28 / 0.31 / 0.27; 3: 0.41 / 0.48 / 0.37; 4: 0.66 / 0.78 / 0.62; 5: 1.03 / 1.12 / 1.01.
The all-roots figure is low because generated roots are shorter (mean 2.15 syllables against 2.59), not because each length is short of secondaries.

Reduced vowels (/ə ɪ ɚ/) in unstressed syllables: dictionary 77.09%, ST1 77.38%, branch **79.11%**.
The branch now overshoots by 2 points. Unstressed full vowels per 100 roots: dictionary 27.72, ST1 18.66, branch 18.24;
medial closed 0.31 / 0.49 / 0.09; final closed 1.95 / 3.20 / 3.10. Share of /eɪ/ that is unstressed 3.09 / 6.21 / 5.47.

Never-attested sequences (roots holding a boundary-crossing sequence that no other dictionary root has; dictionary scored leave-one-out):

| Measure | Dictionary | ST1 | Branch |
| --- | ---: | ---: | ---: |
| Pair, segmental (stress ignored) | 0.50% | 0.93% | 0.76% |
| Pair, stress-only | 0.51% | 1.51% | 1.31% |
| Pair, any (stress counted) | 1.01% | 2.44% | 2.07% |
| 2–3 sound sequence, segmental | 13.76% | 28.68% | 28.43% |
| 2–3 sound sequence, stress-only | 5.61% | 11.73% | 11.39% |
| 2–3 sound sequence, any | 19.37% | 40.41% | 39.82% |

Rime mismatch (total variation) by position and stress:

| Context | ST1 | Branch | Floor |
| --- | ---: | ---: | ---: |
| medial unstressed | 14.77% | **6.85%** | 1.26% |
| medial stressed | 18.41% | 22.09% | 2.70% |
| initial unstressed | 14.09% | 13.93% | 2.52% |
| initial stressed | 18.08% | 18.10% | 2.49% |
| final unstressed | 23.14% | 22.49% | 1.79% |
| final stressed | 32.64% | 30.53% | 5.28% |

Medial stressed got worse. Its coda-length mismatch went from 3.05% to 9.36%: generated stressed medial
syllables are open 69.75% of the time against the dictionary's 78.61% (ST1 75.96%), while unstressed
medial ones moved towards the dictionary (82.15% → 87.39%, dictionary 92.43%). Inferred cause: the
shape planner closes medial syllables more often than the dictionary does, and the planning draw puts
stress on closed syllables, so the excess closures now pile up on stressed medials instead of being
spread. The stress plan cannot fix closure counts it is handed; ST4's "forced coda length from the
shape plan" is where this lands.

## 3. Final /ɚ/ with primary stress (seed-476 stream, 12,000 words)

`bun final-rhotic.ts <side>` (`results/final-rhotic.txt`)

| Engine | ST1 | Branch |
| --- | ---: | ---: |
| joint-rime-onset | 225/1,420 = 15.8% | **124/1,490 = 8.3%** |
| legacy-weighted | 300/1,558 = 19.3% | 300/1,558 = 19.3% (unchanged, as required) |

Dictionary about 4%. Halved, still about twice the dictionary.

## 4. Speed

`node scripts/perf-compare.mjs --base <00c9df49 full extract> --head .` on a quiet laptop, 10 alternating rounds (`results/speed.txt`):
median head/base time **1.029 (+2.9%)**, range 0.998–1.051; limit +5%, pass. Throughput about 2,260 w/s against 2,330.
Nine rounds of ten are slower, so the cost is probably real. Not profiled. Candidates: the nucleus
sampler now builds a string key per planned draw and a reweighted row table per new key; and 28% of
words select a different attempt, so the work mix differs. ST1 measured +1.3% against main.

## 5. Paired words

`bun scripts/sample.ts st1 branch 7000000 40` and `... 7100000 30 3`: `results/paired-words.md`.
Of the 40 consecutive words, 10 are unchanged (8 of them one-syllable roots), 4 changed vowels and stress
on the same consonants, 26 are a different root. Of the 30 long roots, 28 are a different root.

Problems seen in the after column:
- /ə/ before a vowel-initial suffix, as in goceraing /gəʊˈsɛ.rə.ɪŋ/ and selintermobaing. Measured with
  `bun scripts/schwa-hiatus.ts <side> 3000000 20000`: 87 words in ST1, 127 on the branch (0.44% to 0.64%).
  The base has it; planning makes an unstressed open final /ə/ more likely, and the suffix then lands on it.
- Initial stressed /ɚ/ spelled "aer": aerverpliply /ˈɚ.vɚ.pʰləp.li:/. Writer issue.
- Unstressed /ən/ spelled "ine": inetrine /ˈaɪn.trən/. Writer issue.
- Two secondaries in a row at the start: illudehyphal /ˌɪˌlu.dəˈhaɪ.fəl/ (pattern SSUPU, which the table has in 37 of 1,110 five-syllable roots).

## 6. Gate

`npm run check` exit 0 (127 files, 1,857 tests; review 24 files, 409 tests). `npm run build` exit 0.
