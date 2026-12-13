# Supported root starts for #619

This comparison uses the implementation at the parent of this evidence commit and the baseline at ab2b90da66ea93606cc00304d165838bc1f924ba. Each of the five reserved seeds per lexicon profile contributes 40,000 draws. This extends the usual sample for this question. The forced one-syllable profile was excluded.

## Replay

From the root of the tagged checkout, install the locked dependencies with npm ci. Keep the baseline source in the scratch directory. The probes load the revised generator from the checkout.

```sh
mkdir -p tmp/validation
git archive ab2b90da66ea93606cc00304d165838bc1f924ba src package.json tsconfig.json | tar -x -C tmp/validation
cp evaluation/experiments/issue-619-production/* tmp/validation/
cd tmp/validation
node --import tsx production.mjs
python3 production.py
```

The first command in the scratch directory checks each expected change with tracing on and off. The second compares all 400,000 pairs against the baseline using the public generators. Each line lists a seed, the draw count and the number of changes. Stream order can vary. See production.log for the observed counts.

The frozen trial supplied fresh-cases.json and fresh-counts.json before implementation. In the case file, index is zero-based, s and new are whole words, r and root are their lexical spellings, w and weights give the first draw distributions, i is the zero-based selected attempt and via and after give the two acceptance modes. For changed cases the probe checks both surfaces and lexical roots, verifies the new spelling ledger, and checks the new selection against the trial. For all draws it checks the key, winning attempt, attempts executed, pronunciation and expected spelling. It also compares complete traces for unchanged targeted starts and the first 100 unchanged draws at indices below 100 in each stream.

## Results

| Profile | Draws | Changes | Root kh | Root pf | Root ph | Ordinary matches |
|---|---:|---:|---:|---:|---:|---:|
| Bare | 200,000 | 27 | 164 → 158 | 50 → 46 | 1,385 → 1,368 | 19,737 → 19,737 |
| Default | 200,000 | 25 | 161 → 154 | 48 → 44 | 1,352 → 1,338 | 12,404 → 12,405 |
| Affixed subset of default | 103,666 | 17 | 94 → 90 | 31 → 29 | 694 → 683 | 5,898 → 5,899 |

The counts refer to root starts, including roots after a prefix. For complete words the totals across the two profiles changed from 315 to 303 for kh, 91 to 84 for pf and 2,657 to 2,628 for ph. Four changes occurred behind a prefix. The revised words comprised 31 distinct spelling pairs. Each stream contributed between two and eleven changes.

## Eligibility and spelling quality

Of 3,160 eligible starts, 2,804 had an unchanged spelling after reweighting. Of the remaining 356, the length and fallback check removed 202, the support check removed 75, four moved to another target group and the kh to ch exception removed 23. The remaining 52 all passed. Of these, 49 became shorter and three retained their length. The length penalty rose in 32 cases but each still qualified at its original attempt. No two-letter or seven-letter monosyllable counts changed.

| One-syllable roots by length | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---:|---:|---:|---:|---:|---:|
| Current | 98 | 2,679 | 46,906 | 28,902 | 7,420 | 13 |
| Trial | 98 | 2,711 | 46,876 | 28,906 | 7,414 | 13 |

Only one changed spelling was in the pinned ordinary list. It matched the listed pronunciation. No dictionary match was lost. The other 51 spellings have no direct reference pronunciation check. The writer's own IPA staying identical does not establish how a reader will pronounce a new spelling.

**Letter sequences.** Of the 52 changed draws, 3 current spellings and 14 trial spellings had at least one three-letter sequence missing from the 45,904 ordinary spellings, counting ^ and $ as boundary markers. The trial had 16 unseen occurrences, including seven fah and five fuv. Draws can repeat a spelling. This descriptive diagnostic is sensitive to dictionary coverage and was not a predeclared pass threshold.

## Trace examples

Draw indices are zero-based. The production trace reports the chosen spelling and its actual score.

- Seed 1246218775, draw 25898, key `e1318fc4e2d0ecd8`. The ph weight fell from 93.74% to 9.58%. At roll 0.6489, *phoyer* became *foyer* on attempt four. The surface projected to F OY ER for both and agreed with the ordinary entry.
- Seed 1009669289, draw 9856, key `9f2f91bf48b5d889`. The ph weight fell from 54.35% to 9.58% at roll 0.4838. *Phove* became *fuve* on attempt two. Both kept /fʌv/. The new spelling introduces fuv.
- Seed 1913126773, draw 6361, key `f93e73561a4a0c4f`. The kh weight fell from 54.72% to 0.15% at roll 0.5708, producing *kedbon* in place of *kheadbon*. Both qualified on attempt one.

