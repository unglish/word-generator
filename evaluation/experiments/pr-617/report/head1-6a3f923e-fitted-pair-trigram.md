# Writer rule report

- **Writer.** `fitted-pair-trigram` at revision `6a3f923ea223bdf5c141298fbbfa5394a58627f1`, with the fitted config: no medial onset doubling and no gap spellings.
- **Sample.** 16000 words, seeds 7604000 to 7619999, from `createGenerator(config).generateWord({ seed, trace: true })`. Each root is read from its trace's base spelling: its sounds, and the letters each unit's cells hold.
- **Dictionary.** The 20848 roots of the aligned corpus, SHA-256 `0ce2c65f691755cf7771314323700569997809c765d4e5093fd59c394e2d6090`, one vote each. The fitted writer tables were fitted from the same corpus.
- **Band.** One heuristic for every rule, shown as information. A pattern: at most 2 times the dictionary's share of roots, times the sample's roots, plus 5. A share: within 15 points of the dictionary's. A ceiling: at most 15 points above it. Roots with an x: at most the dictionary's share. A share at the sample's contexts: within 15 points of the dictionary's rate at each sample site's context (what comes before and where the site sits, else what comes before, else every site).
- **Status.** Each rule's status for `fitted-pair-trigram`, as `evaluation/corpus/writer-rule-inventory.ts` records it. The report is a guide for review packets, not a gate: a status changes by hand.

## Out of band (9 of 64 measures)

- `pattern:ks-to-x`
- `pattern:gz-to-x`
- `pattern:iw-to-w`
- `ks:x-share-root-final`
- `ks:x-share-medial`
- `ks:x-share-medial-at-sample-contexts`
- `gz:x-share`
- `hard-c:ck-not-after-short`
- `doubling:after-vowel-group`

## Rules

46 entries name measures. 44 have nothing to count (retired 24, ported 4, kept 16); their notes in the inventory say why.

| Rule | Status | Measure | Dictionary | Writer | Band | |
| --- | --- | --- | ---: | ---: | --- | --- |
| `spellingRule:nc-to-nk` | retired | `pattern:nc-to-nk` | 45 of 20848 (0.22%) | 8 of 16000 (0.05%) | ≤ 74.1 roots | in |
|  |  | `ng:ink-share` | 229 of 240 (95.4%) | 153 of 165 (92.7%) | 80.4%–100.0% | in |
| `spellingRule:ae-hard-c-to-k` | retired | `pattern:ae-hard-c-to-k` | 0 of 20848 (0.00%) | 0 of 16000 (0.00%) | ≤ 5.0 roots | in |
| `spellingRule:ae-hard-g-to-gue` | retired | `pattern:ae-hard-g-to-gue` | 0 of 20848 (0.00%) | 1 of 16000 (0.01%) | ≤ 5.0 roots | in |
| `spellingRule:ie-ue-hard-c-to-k` | retired | `pattern:ie-ue-hard-c-to-k` | 0 of 20848 (0.00%) | 1 of 16000 (0.01%) | ≤ 5.0 roots | in |
| `spellingRule:magic-e` | retired | `pattern:magic-e` | 41 of 20848 (0.20%) | 46 of 16000 (0.29%) | ≤ 67.9 roots | in |
|  |  | `silent-e:closed-e-digraph` | 93 of 3154 (2.9%) | 111 of 3150 (3.5%) | 0.0%–17.9% | in |
|  |  | `silent-e:split-share` | 1938 of 3154 (61.4%) | 1732 of 3150 (55.0%) | 46.4%–76.4% | in |
| `spellingRule:magic-e-ie-ue` | retired | `pattern:magic-e-ie-ue` | 31 of 20848 (0.15%) | 27 of 16000 (0.17%) | ≤ 52.6 roots | in |
| `spellingRule:ie-ue-before-e-coda` | retired | `pattern:ie-ue-before-e-coda` | 0 of 20848 (0.00%) | 0 of 16000 (0.00%) | ≤ 5.0 roots | in |
| `spellingRule:ae-before-e-coda` | retired | `pattern:ae-before-e-coda` | 0 of 20848 (0.00%) | 0 of 16000 (0.00%) | ≤ 5.0 roots | in |
| `spellingRule:ae-unsplit-to-ai` | retired | `pattern:ae-unsplit-to-ai` | 4 of 20848 (0.02%) | 6 of 16000 (0.04%) | ≤ 11.1 roots | in |
| `spellingRule:oa-to-split` | retired | `pattern:oa-to-split` | 83 of 20848 (0.40%) | 64 of 16000 (0.40%) | ≤ 132.4 roots | in |
| `spellingRule:ew-cluster-simplify` | retired | `pattern:ew-cluster-simplify` | 0 of 20848 (0.00%) | 2 of 16000 (0.01%) | ≤ 5.0 roots | in |
| `spellingRule:ow-cluster-simplify` | retired | `pattern:ow-cluster-simplify` | 3 of 20848 (0.01%) | 2 of 16000 (0.01%) | ≤ 9.6 roots | in |
| `spellingRule:ks-to-x` | open | `pattern:ks-to-x` | 35 of 20848 (0.17%) | 108 of 16000 (0.68%) | ≤ 58.7 roots | **out** |
|  |  | `ks:x-share-root-final` | 98 of 121 (81.0%) | 38 of 72 (52.8%) | 66.0%–96.0% | **out** |
|  |  | `ks:x-share-medial` | 355 of 441 (80.5%) | 90 of 237 (38.0%) | 65.5%–95.5% | **out** |
|  |  | `ks:x-share-medial-at-sample-contexts` | 355 of 441 (80.5%); 56.1% at the sample's contexts | 90 of 237 (38.0%) | 41.1%–71.1% | **out** |
|  |  | `x:share-after-vowel` | 500 of 603 (82.9%) | 135 of 271 (49.8%) | ≤ 97.9% | in |
|  |  | `x:share-after-n` | 6 of 10 (60.0%) | 6 of 66 (9.1%) | ≤ 75.0% | in |
|  |  | `x:share-after-consonant` | 0 of 5 (0.0%) | 0 of 11 (0.0%) | ≤ 15.0% | in |
|  |  | `x:share-at-end` | 98 of 123 (79.7%) | 38 of 72 (52.8%) | ≤ 94.7% | in |
|  |  | `x:share-at-before-vowel` | 197 of 246 (80.1%) | 59 of 183 (32.2%) | ≤ 95.1% | in |
|  |  | `x:share-at-before-consonant` | 211 of 249 (84.7%) | 44 of 93 (47.3%) | ≤ 99.7% | in |
|  |  | `x:roots` | 527 of 20848 (2.53%) | 174 of 16000 (1.09%) | ≤ 2.53% | in |
| `spellingRule:cx-to-x` | retired | `pattern:cx-to-x` | 0 of 20848 (0.00%) | 0 of 16000 (0.00%) | ≤ 5.0 roots | in |
| `spellingRule:cst-to-xt` | retired | `pattern:cst-to-xt` | 3 of 20848 (0.01%) | 5 of 16000 (0.03%) | ≤ 9.6 roots | in |
| `spellingRule:gz-to-x` | open | `pattern:gz-to-x` | 1 of 20848 (0.00%) | 19 of 16000 (0.12%) | ≤ 6.5 roots | **out** |
|  |  | `gz:x-share` | 53 of 54 (98.1%) | 13 of 39 (33.3%) | 83.1%–100.0% | **out** |
|  |  | `x:share-after-vowel` | 500 of 603 (82.9%) | 135 of 271 (49.8%) | ≤ 97.9% | in |
|  |  | `x:share-after-n` | 6 of 10 (60.0%) | 6 of 66 (9.1%) | ≤ 75.0% | in |
|  |  | `x:share-after-consonant` | 0 of 5 (0.0%) | 0 of 11 (0.0%) | ≤ 15.0% | in |
|  |  | `x:share-at-end` | 98 of 123 (79.7%) | 38 of 72 (52.8%) | ≤ 94.7% | in |
|  |  | `x:share-at-before-vowel` | 197 of 246 (80.1%) | 59 of 183 (32.2%) | ≤ 95.1% | in |
|  |  | `x:share-at-before-consonant` | 211 of 249 (84.7%) | 44 of 93 (47.3%) | ≤ 99.7% | in |
|  |  | `x:roots` | 527 of 20848 (2.53%) | 174 of 16000 (1.09%) | ≤ 2.53% | in |
| `spellingRule:sibilant-s-epenthesis` | retired | `pattern:sibilant-s-epenthesis` | 3 of 20848 (0.01%) | 1 of 16000 (0.01%) | ≤ 9.6 roots | in |
| `spellingRule:cw-before-u-to-kw` | retired | `pattern:cw-before-u-to-kw` | 0 of 20848 (0.00%) | 0 of 16000 (0.00%) | ≤ 5.0 roots | in |
| `spellingRule:cw-to-qu` | retired | `pattern:cw-to-qu` | 0 of 20848 (0.00%) | 0 of 16000 (0.00%) | ≤ 5.0 roots | in |
|  |  | `kw:qu-share` | 258 of 288 (89.6%) | 122 of 144 (84.7%) | 74.6%–100.0% | in |
|  |  | `kw:kw-letters` | 20 of 288 (6.9%) | 12 of 144 (8.3%) | 0.0%–21.9% | in |
| `spellingRule:no-final-v` | retired | `pattern:no-final-v` | 2 of 20848 (0.01%) | 0 of 16000 (0.00%) | ≤ 8.1 roots | in |
| `spellingRule:no-final-j` | retired | `pattern:no-final-j` | 2 of 20848 (0.01%) | 1 of 16000 (0.01%) | ≤ 8.1 roots | in |
| `spellingRule:no-final-i` | retired | `pattern:no-final-i` | 79 of 20848 (0.38%) | 54 of 16000 (0.34%) | ≤ 126.3 roots | in |
| `spellingRule:ngx-to-nks` | retired | `pattern:ngx-to-nks` | 0 of 20848 (0.00%) | 0 of 16000 (0.00%) | ≤ 5.0 roots | in |
| `spellingRule:eng-to-ing` | retired | `pattern:eng-to-ing` | 1 of 20848 (0.00%) | 1 of 16000 (0.01%) | ≤ 6.5 roots | in |
| `spellingRule:ngk-to-nk` | retired | `pattern:ngk-to-nk` | 0 of 20848 (0.00%) | 0 of 16000 (0.00%) | ≤ 5.0 roots | in |
| `spellingRule:ckt-to-ct` | retired | `pattern:ckt-to-ct` | 4 of 20848 (0.02%) | 5 of 16000 (0.03%) | ≤ 11.1 roots | in |
| `spellingRule:iy-to-y` | retired | `pattern:iy-to-y` | 4 of 20848 (0.02%) | 3 of 16000 (0.02%) | ≤ 11.1 roots | in |
| `spellingRule:uw-to-w` | retired | `pattern:uw-to-w` | 1 of 20848 (0.00%) | 0 of 16000 (0.00%) | ≤ 6.5 roots | in |
| `spellingRule:iw-to-w` | open | `pattern:iw-to-w` | 6 of 20848 (0.03%) | 16 of 16000 (0.10%) | ≤ 14.2 roots | **out** |
| `silentE:swap` | retired | `silent-e:split-share` | 1938 of 3154 (61.4%) | 1732 of 3150 (55.0%) | 46.4%–76.4% | in |
| `silentE:marker` | retired | `silent-e:split-share` | 1938 of 3154 (61.4%) | 1732 of 3150 (55.0%) | 46.4%–76.4% | in |
|  |  | `silent-e:hard-g-e` | 1 of 20848 (0.00%) | 0 of 16000 (0.00%) | ≤ 6.5 roots | in |
| `silentE:append` | retired | `silent-e:final-v` | 2 of 20848 (0.01%) | 0 of 16000 (0.00%) | ≤ 8.1 roots | in |
| `silentE.codaLimit` | retired | `silent-e:after-cluster-long` | 22 of 181 (12.2%) | 92 of 775 (11.9%) | 0.0%–27.2% | in |
| `silentE.excludedCodas` | retired | `silent-e:split-share` | 1938 of 3154 (61.4%) | 1732 of 3150 (55.0%) | 46.4%–76.4% | in |
| `hardLetter:hard-c.onlyAfterShortVowel` | open | `hard-c:ck-not-after-short` | 1 of 20848 (0.00%) | 10 of 16000 (0.06%) | ≤ 6.5 roots | **out** |
| `letterContext:hard-c-onset` | retired | `hard-c-onset:k-before-ei-er` | 13 of 305 (4.3%) | 27 of 205 (13.2%) | 0.0%–19.3% | in |
| `orthographicRepair:hard-g-silent-u` | retired | `hard-g:g-before-e-i-y` | 114 of 20848 (0.55%) | 107 of 16000 (0.67%) | ≤ 180.0 roots | in |
|  |  | `hard-g:u-after-ng` | 1 of 20848 (0.00%) | 0 of 16000 (0.00%) | ≤ 6.5 roots | in |
| `doubling.maxPerWord` | retired | `doubling:two-or-more` | 133 of 20848 (0.64%) | 99 of 16000 (0.62%) | ≤ 209.1 roots | in |
| `doubling.neverDoubleFinal` | retired | `doubling:final-bdg` | 4 of 20848 (0.02%) | 4 of 16000 (0.03%) | ≤ 11.1 roots | in |
| `doubling.neverDoubleAfter` | open | `doubling:after-vowel-group` | 23 of 20848 (0.11%) | 57 of 16000 (0.36%) | ≤ 40.3 roots | **out** |
| `doubling.neverDouble` | retired | `doubling:before-consonant` | 431 of 20848 (2.07%) | 206 of 16000 (1.29%) | ≤ 666.6 roots | in |
| `medialOnsetDoubling` | retired | `doubling:medial-onset` | 988 of 3073 (32.2%) | 720 of 2205 (32.7%) | 17.2%–47.2% | in |
| `medialClosureSpelling` | retired | `doubling:medial-closure` | 149 of 407 (36.6%) | 113 of 382 (29.6%) | 21.6%–51.6% | in |
| `spellingBudget:respell` | retired | `budget:vowel-run-root` | 267 of 20848 (1.28%) | 95 of 16000 (0.59%) | ≤ 414.8 roots | in |
|  |  | `budget:consonant-run-root` | 159 of 20848 (0.76%) | 127 of 16000 (0.79%) | ≤ 249.1 roots | in |
|  |  | `budget:final-consonants-root` | 205 of 20848 (0.98%) | 162 of 16000 (1.01%) | ≤ 319.7 roots | in |
| `deduplicateAdjacentLetters` | retired | `junction:same-letter-two-sounds` | 94 of 20848 (0.45%) | 37 of 16000 (0.23%) | ≤ 149.3 roots | in |
|  |  | `junction:tripled-letter` | 0 of 20848 (0.00%) | 0 of 16000 (0.00%) | ≤ 5.0 roots | in |
| `deduplicateSyllableJoin` | retired | `junction:same-letter-two-sounds` | 94 of 20848 (0.45%) | 37 of 16000 (0.23%) | ≤ 149.3 roots | in |
|  |  | `junction:tripled-letter` | 0 of 20848 (0.00%) | 0 of 16000 (0.00%) | ≤ 5.0 roots | in |

### Measures no entry names

| Measure | Dictionary | Writer | Band | |
| --- | ---: | ---: | --- | --- |
| `doubling:final-fslzk` | 248 of 354 (70.1%) | 323 of 434 (74.4%) | 55.1%–85.1% | in |

## Status check

The statuses are for `fitted-pair-trigram`. For another writer this compares that writer's sample with them.

Retired, with a measure out of band:

- none

Open, with every measure in band:

- none

## x at /k s/ and /g z/

By the two sounds, what comes before (a vowel, /n/ or /ŋ/, another consonant, the root's start) and where the site sits (the root's end, or inside it before a vowel or a consonant). The sites columns give each context's share of all sites, so a difference between the sample's sounds and the dictionary's shows.

| Context | Dictionary x | Dictionary sites | Writer x | Writer sites |
| --- | ---: | ---: | ---: | ---: |
| /k s/ after vowel, end | 92 of 114 (80.7%) | 18.4% | 34 of 66 (51.5%) | 19.0% |
| /k s/ after vowel, before-vowel | 144 of 192 (75.0%) | 31.1% | 44 of 99 (44.4%) | 28.4% |
| /k s/ after vowel, before-consonant | 211 of 241 (87.6%) | 39.0% | 44 of 67 (65.7%) | 19.3% |
| /k s/ after n, end | 6 of 7 (85.7%) | 1.1% | 4 of 6 (66.7%) | 1.7% |
| /k s/ after n, before-vowel | – | 0.0% | 2 of 38 (5.3%) | 10.9% |
| /k s/ after n, before-consonant | 0 of 3 (0.0%) | 0.5% | 0 of 22 (0.0%) | 6.3% |
| /k s/ after consonant, before-vowel | – | 0.0% | 0 of 7 (0.0%) | 2.0% |
| /k s/ after consonant, before-consonant | 0 of 5 (0.0%) | 0.8% | 0 of 4 (0.0%) | 1.1% |
| /g z/ after vowel, end | 0 of 2 (0.0%) | 0.3% | – | 0.0% |
| /g z/ after vowel, before-vowel | 53 of 54 (98.1%) | 8.7% | 13 of 39 (33.3%) | 11.2% |
| all | 506 of 618 (81.9%) | 618 | 141 of 348 (40.5%) | 348 |

### /k s/ at the root's end, by the sound before

The sites of `ks:x-share-root-final`.

| Sound before | Dictionary x | Dictionary sites | Writer x | Writer sites |
| --- | ---: | ---: | ---: | ---: |
| ɪ | 17 of 32 (53.1%) | 26.4% | 14 of 24 (58.3%) | 33.3% |
| ɑ | 25 of 26 (96.2%) | 21.5% | 3 of 5 (60.0%) | 6.9% |
| ɛ | 23 of 23 (100.0%) | 19.0% | 4 of 4 (100.0%) | 5.6% |
| æ | 15 of 15 (100.0%) | 12.4% | 2 of 3 (66.7%) | 4.2% |
| ŋ | 6 of 7 (85.7%) | 5.8% | 4 of 6 (66.7%) | 8.3% |
| ʌ | 5 of 6 (83.3%) | 5.0% | – | 0.0% |
| ɔ | 3 of 4 (75.0%) | 3.3% | 1 of 1 (100.0%) | 1.4% |
| ɚ | 0 of 2 (0.0%) | 1.7% | 0 of 9 (0.0%) | 12.5% |
| əʊ | 2 of 2 (100.0%) | 1.7% | 6 of 8 (75.0%) | 11.1% |
| ə | 2 of 2 (100.0%) | 1.7% | 2 of 7 (28.6%) | 9.7% |
| aɪ | 0 of 1 (0.0%) | 0.8% | 1 of 3 (33.3%) | 4.2% |
| eɪ | 0 of 1 (0.0%) | 0.8% | 1 of 2 (50.0%) | 2.8% |
| all | 98 of 121 (81.0%) | 121 | 38 of 72 (52.8%) | 72 |

### /k s/ inside a root, by the sound before

The sites of `ks:x-share-medial`.

| Sound before | Dictionary x | Dictionary sites | Writer x | Writer sites |
| --- | ---: | ---: | ---: | ---: |
| ɛ | 164 of 170 (96.5%) | 38.5% | 38 of 53 (71.7%) | 22.4% |
| ɪ | 99 of 103 (96.1%) | 23.4% | 29 of 45 (64.4%) | 19.0% |
| æ | 29 of 63 (46.0%) | 14.3% | 10 of 23 (43.5%) | 9.7% |
| ɑ | 55 of 61 (90.2%) | 13.8% | 3 of 5 (60.0%) | 2.1% |
| ə | 2 of 12 (16.7%) | 2.7% | 1 of 3 (33.3%) | 1.3% |
| əʊ | 0 of 9 (0.0%) | 2.0% | 0 of 3 (0.0%) | 1.3% |
| ʌ | 4 of 7 (57.1%) | 1.6% | 3 of 10 (30.0%) | 4.2% |
| r | 0 of 5 (0.0%) | 1.1% | 0 of 7 (0.0%) | 3.0% |
| ŋ | 0 of 3 (0.0%) | 0.7% | 2 of 60 (3.3%) | 25.3% |
| ɚ | 0 of 3 (0.0%) | 0.7% | 0 of 13 (0.0%) | 5.5% |
| ʊ | 0 of 2 (0.0%) | 0.5% | 0 of 2 (0.0%) | 0.8% |
| ɔ | 2 of 2 (100.0%) | 0.5% | – | 0.0% |
| eɪ | 0 of 1 (0.0%) | 0.2% | 2 of 5 (40.0%) | 2.1% |
| i: | – | 0.0% | 1 of 2 (50.0%) | 0.8% |
| l | – | 0.0% | 0 of 2 (0.0%) | 0.8% |
| s | – | 0.0% | 0 of 2 (0.0%) | 0.8% |
| aʊ | – | 0.0% | 1 of 1 (100.0%) | 0.4% |
| u | – | 0.0% | 0 of 1 (0.0%) | 0.4% |
| all | 355 of 441 (80.5%) | 441 | 90 of 237 (38.0%) | 237 |

## Examples out of band

Up to three sample roots per measure: for a pattern, roots that hold it; for a share, roots with a site on the side the writer leans to (a hit when it is at or above the dictionary, a miss when below).

- `pattern:ks-to-x`: 7604210 wakstineless (w=w a=eɪ k=k s=s t=t i=i: ne=n); 7604337 peckseats (p=p e=ɛ ck=k s=s ea=i: t=t); 7604429 precksai (p=p r=r e=ɛ ck=k s=s ai=aɪ)
- `pattern:gz-to-x`: 7605181 vevigzances (v=v e=ɛ v=v i=ə g=g z=z a=ə n=n ce=s); 7605605 wagzont (w=w a=æ g=g z=z o=ɑ n=n t=t); 7605975 onvigzuring (o=ə n=n v=v i=ɪ g=g z=z ure=ɚ)
- `pattern:iw-to-w`: 7604494 fliwange (f=f l=l i=ɪ w=w a=ə n=n ge=dʒ); 7604944 sciweets (sc=s i=ɪ w=w ee=i: t=t); 7606479 rudiwalk (r=r u=u d=d i=ɪ w=w a=ɑ lk=k)
- `ks:x-share-root-final`: 7604408 prubicsal (p=p r=r u=u b=b i=ɪ c=k s=s); 7605150 gipsics (g=dʒ i=aɪ p=p s=s i=ɪ c=k s=s); 7605853 sorksing (s=s or=ɚ k=k s=s)
- `ks:x-share-medial`: 7604032 tenivorksatmy (t=t e=ɛ n=n i=ə v=v or=ɚ k=k s=s a=ə t=t m=m y=i:); 7604159 usccil (u=ʌ s=s c=k c=s i=ə l=l); 7604210 wakstineless (w=w a=eɪ k=k s=s t=t i=i: ne=n)
- `ks:x-share-medial-at-sample-contexts`: 7604032 tenivorksatmy (t=t e=ɛ n=n i=ə v=v or=ɚ k=k s=s a=ə t=t m=m y=i:); 7604159 usccil (u=ʌ s=s c=k c=s i=ə l=l); 7604210 wakstineless (w=w a=eɪ k=k s=s t=t i=i: ne=n)
- `gz:x-share`: 7604349 haguzzle (h=h a=æ gu=g zz=z le=ə+l); 7605181 vevigzances (v=v e=ɛ v=v i=ə g=g z=z a=ə n=n ce=s); 7605605 wagzont (w=w a=æ g=g z=z o=ɑ n=n t=t)
- `hard-c:ck-not-after-short`: 7604322 studesauck (s=s t=t u=u d=d e=ə s=s au=ɔ ck=k); 7604582 fladocks (f=f l=l a=ɑ d=d o=əʊ ck=k); 7609170 islacerisick (is=aɪ l=l a=ə c=s e=ɛ r=r i=ɪ s=z i=i: ck=k)
- `doubling:after-vowel-group`: 7604322 studesauck (s=s t=t u=u d=d e=ə s=s au=ɔ ck=k); 7604570 misnaallelens (n=n aa=ɑ ll=l e=ɛ l=l e=ə n=n); 7605482 restoutta (s=s t=t ou=u tt=t a=ə)
