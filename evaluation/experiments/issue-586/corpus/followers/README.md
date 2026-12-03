# Following vowels in English ck and tch proposals

We fit the probability of an additional writer proposal to the spellings that already exist on the baseline and to positions where the writer can legally add one. The earlier candidate applied one proposal rate across following vowel letters. That overshot the dictionary before a and o and left much of the available gain before e and i unused.

## Reference and generation screens

The dictionary cohort has 20,851 audited stems and 42,670 surface spellings drawn from their families. The [dictionary audit](../review-context.md) identifies stress, singleton intervocalic consonants, matching short vowel spellings, acceptable following phones, and transparent joins. The letter group is the complete contiguous run of written vowel letters. The stem fit excludes the reviewed joins. Surface counts include related inflections and derivatives, so they serve as an affix-extraction sensitivity.

Both dictionary and generated proportions count c/k/ck as the recognizable alternatives for /k/ and ch/tch for /tʃ/. The generated screen uses the traced root spelling and sound ownership, including the tense-vowel exception for root-final /i:/ spelled y. Words with an existing hard-c repair, an earlier probability decision or a spelling budget that prevents an edit still contribute to the denominator. The generator's maximum pass keeps the ordinary policy, quotas, and budgets active and forces eligible ck/tch proposals to 100% before any following vowel-letter group.

The generator development counts pool lexicon-default, lexicon-bare, and text-default, each with five continuous streams of 10,000 words. The fourth published development profile forces monosyllables and contributes zero medial boundaries. For a dictionary target fraction R, baseline with B closure spellings in N recognized positions, and M closures with 100% proposals, the fitted proposal is 100 × (R × N − B) / (M − B), rounded to the closest integer and bounded to 0–100. The full generator is replayed at the fitted setting to check the actual result.

| Spelling and following letters | Reviewed root spellings | Baseline | With 100% proposals | Fitted proposal |
| --- | ---: | ---: | ---: | ---: |
| ck before a | 3/19 | 32/396 | 236/396 | 15% |
| ck before o | 3/19 | 31/155 | 71/155 | 0% |
| ck before e, i, u, y | 46/48 | 178/394 | 282/394 | 100% |
| tch before e, i, u, y | 7/13 | 0/185 | 113/185 | 88% |

The stem examples before a include *cockatoo* and *macaroni*. Before o they include *beckon*, *hickory* and *second*. The zero proposal before o retains existing ck spellings there. The dictionary surface proportions are 11/33 before a and 8/54 before o. Before e and i respectively, 42/43 and 3/3 reviewed roots had ck; 154/156 and 77/77 whole surfaces had ck. Even at 100% the available proposals cannot reach these front-vowel fractions. In the u cell, just two reviewed roots give *ruckus* and *faculty*. The maximum realized generator share stays below both the stem and the 8/10 surface estimates.

We pooled e/i/u/y for tch because individual root cells are small. All seven tch-before-y references in the original root screen are transparent derivatives; two ch alternatives survive the boundary review. The y exception remains licensed by the wider spellings, with 7/9 tch in that surface cell. No o windows occur in either dictionary cohort. The only two tch-before-a stem examples are *betcha* and *gotcha*. English no longer proposes tch in either context. The sole ck-before-ie example is the inflection *duckies*. We do not infer a general medial rule for that group. The fit also excludes vowel groups with no measured dictionary support such as ea. The source intervals and sample sizes leave considerable uncertainty, especially for the affricate.

## Realized spelling shares

| Following letters | Development baseline | Revised development | Independent baseline | Previous independent | Revised independent |
| --- | ---: | ---: | ---: | ---: | ---: |
| ck before a | 32/396 | 61/396 | 14/247 | 106/247 | 46/247 |
| ck before o | 31/155 | 31/155 | 9/60 | 24/60 | 9/60 |
| ck before e | 98/184 | 152/184 | 50/91 | 68/91 | 72/91 |
| ck before i | 73/137 | 111/137 | 36/70 | 46/70 | 52/70 |
| ck before u | 6/56 | 14/56 | 4/21 | 5/21 | 8/21 |
| ck before y | 1/17 | 5/17 | 0/7 | 1/7 | 2/7 |
| tch before a | 0/133 | 0/133 | 0/88 | 23/88 | 0/88 |
| tch before o | 0/75 | 0/75 | 0/35 | 10/35 | 0/35 |
| tch before e, i, u, y | 0/185 | 96/185 | 0/88 | 38/88 | 54/88 |

Development has 112+28+35+10 = 185 recognized ch/tch positions before e/i/u/y. The independent cohort has 43+18+20+7 = 88. These are word-spelling shares in the sampled environments. Reader preference was not measured.

## Reproduce

Use the two source checkouts and package setup from the enclosing evidence packet. Set the shell variables baseline and candidate to their paths, packet to this directory, and out to a scratch directory. The previous variable refers to the first revised implementation, fb9e3890b332d10cb5edec1f06df6cb765d9d7aa. Run these commands from a checkout with the repository dependencies installed.

```sh
for profile in lexicon-bare lexicon-default text-default; do
  node --import tsx "$packet/follower-coverage.mjs" "$baseline" "$candidate" "$profile" "$out/maximum" maximum
  node --import tsx "$packet/follower-coverage.mjs" "$baseline" "$candidate" "$profile" "$out/realized" realized
done
node --import tsx "$packet/follower-coverage.mjs" "$baseline" "$candidate" lexicon-bare-independent "$out/realized" realized
node --import tsx "$packet/follower-coverage.mjs" "$baseline" "$previous" lexicon-bare-independent "$out/previous" realized
python3 "$packet/calibrate.py" "$packet/../review-context.json" "$out/maximum" "$out/follower-fit.json" "$out/realized" "$out/previous"
```

The independent bare-lexicon sensitivity evaluates one word for each integer seed from 1,000,000 through 1,059,999. The estimates above use only the development streams. [Counts and fitted rates](follower-fit.json)
