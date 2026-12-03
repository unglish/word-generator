# English medial closure contexts after review

The source cohort has 20,851 audited stems and 42,670 surface spellings. The main estimate counts each matching position in a stem once. A separate reading of the same cohort's complete surface pronunciations tests how stripping affixes changes the sample. Both use the ordinal spelling alignment in reference.py. CMU supplies phones and spellings, so matching the next written vowel group is an inference about letter ownership. On generated words the writer checks the actual owner.

## Estimates from the reviewed roots

The [following-vowel calibration](followers/README.md) updates the shipped proposals for ck and tch by accounting for existing spellings and the remaining eligible writer decisions. The table below preserves the original length-stratified estimates and the current dg fit.

The preceding stressed vowel is spelled with one letter and the target consonant sits between consecutive vowel nuclei. The revised screen uses AE/a, EH/e, IH/i, AH/u, and AA/o. It keeps the ordinary guard against tense followers except for root-final IY spelled y after K or CH. The JH group must be e or eo with following consonant material. ER spelled er therefore qualifies. No audited positive JH word had a root-final, isolated e.

| Closure | Root syllables | All matching stem positions | After removing reviewed joins | Proposal |
| --- | --- | ---: | ---: | ---: |
| ck | 2 | 54/58 | 31/35 | 89% |
| ck | 3 | 29/37 | 16/24 | 67% |
| ck | 4+ | 9/31 | 5/27 | 19% |
| tch | All lengths pooled | 19/25 | 7/13 | 54% |
| dg | 2 | 9/13 | 9/13 | 69% |
| dg | 3 | 3/6 | 2/5 | 40% |
| dg | 4+ | 0/15 | 0/14 | 0% |

Each fraction gives the closure among recognizable competing spellings, namely c/k/ck, ch/tch, and g/j/dg. The last column rounds the restricted fraction. The probabilities apply to new eligible proposals after the writer checks the original selection. Existing spellings, random draws, available quota, and length and spelling budgets also affect the final share. The small affricate strata give approximate probabilities. Zero occurrences in the longer dg sample give a conservative default for this cohort.

We inspected the 185 matching positions in the revised stem screen. The reproducible review list in review-context.py removes 40 K, 12 CH and two JH positions whose target spelling coincides with a recognizable current suffix, compound or contraction boundary. Examples include check-up, black-en, scratch-y, fly-catch-er, allegedly and drudg-ery. The full word-level lists are in named_joins_removed in review-context.json. This is a sensitivity to recognizable joins. The audit does not establish authoritative morpheme boundaries or make related stem types independent. A mechanical spelling-and-sound segmentation, reported separately, can split hockey as hock + ey, ketchup as ketch + up, or ruckus as ruck + us.

## What changed about vowel contexts

- The original stem screen found no K or JH window after UH spelled u. CH had one, butchery. Across all 42,670 ordinary surfaces these cells contain 0, 0, and 2 positions, respectively. We removed UH from the shared default preceding-vowel table. The earlier paired run had applied 14 ck and three tch edits in this context.
- Before root-final y, the source has 13 ck spellings and seven tch spellings before IY. It also has six ck spellings before ey pronounced IY, including hockey and jockey. The English inventory supplies final IY as y. Those six ey rows are outside the fitted English window. A custom profile can license ey where the final nucleus owns both letters.
- The previous dg rule admitted every vowel spelling beginning with e. Of its 38 generated edits, the right vowel owned er in 11, e in 21 and ea in six. The narrower rule retains the e in er. Among the original measured stems, dg precedes e in nine and eo in three (bludgeon, curmudgeon, dudgeon). The two ea competitors are pageant and pageantry, both written g. Generated English currently assigns direct eo to tense /i:/ only, so the existing tense guard still applies. The root-final e guard also excludes the old trace whose yoozwije + s became yoozwidge + s, where the last root e spells an audible /ə/.
- The extracted stems have no dg among four EH or eight AA JH windows before e-initial spelling. The full ordinary surfaces have dg in 9/16 and 3/14, respectively. The source maps ledger to ledge and dodger to dodge. Keeping these preceding vowels avoids treating an extraction artifact as a sound rule. The complementary surface counts are AE 5/13, IH 12/25, AH 18/18 and UH 0/0. Surface types share families and serve here as an extraction check, not a replacement root fit.

## Reproduce

Use the pinned CMUdict file from the corpus build and the source rows in archive/pr-568. No Python packages are required.

```sh
git show archive/pr-568:evaluation/experiments/x5-syllabified-root-reference/run/mapped-roots.jsonl.gz > mapped-roots.jsonl.gz
curl -fsSLo cmudict.dict https://raw.githubusercontent.com/cmusphinx/cmudict/74790861f652b15e4ac49015a90074ad62a27690/cmudict.dict
python3 review-context.py mapped-roots.jsonl.gz cmudict.dict review-context.json
```

The script verifies the CMUdict SHA-256 digest, reads spellings at the audit's recorded line numbers, and checks every label before counting its pronunciation.
