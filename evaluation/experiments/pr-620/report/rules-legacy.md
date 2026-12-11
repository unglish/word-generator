# Writer rule report

- **Writer.** `legacy` at revision `f2149f579dbae59c76919e6e16f851a9c7a782ca`, with `legacyEnglishConfig`: the medial onset doubler and the gap spellings.
- **Sample.** 16000 words, seeds 7604000 to 7619999, from `createGenerator(config).generateWord({ seed, trace: true })`. Each root is read from its trace's base spelling: its sounds, and the letters each unit's cells hold.
- **Dictionary.** The 20848 roots of the aligned corpus, SHA-256 `0ce2c65f691755cf7771314323700569997809c765d4e5093fd59c394e2d6090`, one vote each. The fitted writer tables were fitted from the same corpus.
- **Band.** One heuristic for every rule, shown as information. A pattern: at most 2 times the dictionary's share of roots, times the sample's roots, plus 5. A share: within 15 points of the dictionary's. A ceiling: at most 15 points above it. Roots with an x: at most the dictionary's share. A share at the sample's contexts: within 15 points of the dictionary's rate at each sample site's context (what comes before and where the site sits, else what comes before, else every site).
- **Status.** Each rule's status for `fitted-pair-trigram`, as `evaluation/corpus/writer-rule-inventory.ts` records it. The report is a guide for review packets, not a gate: a status changes by hand.

## Out of band (9 of 64 measures)

- `pattern:gz-to-x`
- `ks:x-share-root-final`
- `ks:x-share-medial`
- `ks:x-share-medial-at-sample-contexts`
- `x:share-after-consonant`
- `gz:x-share`
- `hard-g:u-after-ng`
- `doubling:medial-onset`
- `doubling:medial-closure`

## Rules

46 entries name measures. 44 have nothing to count (retired 24, ported 4, kept 16); their notes in the inventory say why.

| Rule | Status | Measure | Dictionary | Writer | Band | |
| --- | --- | --- | ---: | ---: | --- | --- |
| `spellingRule:nc-to-nk` | retired | `pattern:nc-to-nk` | 45 of 20848 (0.22%) | 0 of 16000 (0.00%) | ≤ 74.1 roots | in |
|  |  | `ng:ink-share` | 229 of 240 (95.4%) | 145 of 162 (89.5%) | 80.4%–100.0% | in |
| `spellingRule:ae-hard-c-to-k` | retired | `pattern:ae-hard-c-to-k` | 0 of 20848 (0.00%) | 0 of 16000 (0.00%) | ≤ 5.0 roots | in |
| `spellingRule:ae-hard-g-to-gue` | retired | `pattern:ae-hard-g-to-gue` | 0 of 20848 (0.00%) | 0 of 16000 (0.00%) | ≤ 5.0 roots | in |
| `spellingRule:ie-ue-hard-c-to-k` | retired | `pattern:ie-ue-hard-c-to-k` | 0 of 20848 (0.00%) | 0 of 16000 (0.00%) | ≤ 5.0 roots | in |
| `spellingRule:magic-e` | retired | `pattern:magic-e` | 41 of 20848 (0.20%) | 0 of 16000 (0.00%) | ≤ 67.9 roots | in |
|  |  | `silent-e:closed-e-digraph` | 93 of 3154 (2.9%) | 29 of 3331 (0.9%) | 0.0%–17.9% | in |
|  |  | `silent-e:split-share` | 1938 of 3154 (61.4%) | 2035 of 3331 (61.1%) | 46.4%–76.4% | in |
| `spellingRule:magic-e-ie-ue` | retired | `pattern:magic-e-ie-ue` | 31 of 20848 (0.15%) | 0 of 16000 (0.00%) | ≤ 52.6 roots | in |
| `spellingRule:ie-ue-before-e-coda` | retired | `pattern:ie-ue-before-e-coda` | 0 of 20848 (0.00%) | 0 of 16000 (0.00%) | ≤ 5.0 roots | in |
| `spellingRule:ae-before-e-coda` | retired | `pattern:ae-before-e-coda` | 0 of 20848 (0.00%) | 0 of 16000 (0.00%) | ≤ 5.0 roots | in |
| `spellingRule:ae-unsplit-to-ai` | retired | `pattern:ae-unsplit-to-ai` | 4 of 20848 (0.02%) | 0 of 16000 (0.00%) | ≤ 11.1 roots | in |
| `spellingRule:oa-to-split` | retired | `pattern:oa-to-split` | 83 of 20848 (0.40%) | 49 of 16000 (0.31%) | ≤ 132.4 roots | in |
| `spellingRule:ew-cluster-simplify` | retired | `pattern:ew-cluster-simplify` | 0 of 20848 (0.00%) | 0 of 16000 (0.00%) | ≤ 5.0 roots | in |
| `spellingRule:ow-cluster-simplify` | retired | `pattern:ow-cluster-simplify` | 3 of 20848 (0.01%) | 0 of 16000 (0.00%) | ≤ 9.6 roots | in |
| `spellingRule:ks-to-x` | open | `pattern:ks-to-x` | 35 of 20848 (0.17%) | 51 of 16000 (0.32%) | ≤ 58.7 roots | in |
|  |  | `ks:x-share-root-final` | 98 of 121 (81.0%) | 14 of 75 (18.7%) | 66.0%–96.0% | **out** |
|  |  | `ks:x-share-medial` | 355 of 441 (80.5%) | 57 of 248 (23.0%) | 65.5%–95.5% | **out** |
|  |  | `ks:x-share-medial-at-sample-contexts` | 355 of 441 (80.5%); 57.4% at the sample's contexts | 57 of 248 (23.0%) | 42.4%–72.4% | **out** |
|  |  | `x:share-after-vowel` | 500 of 603 (82.9%) | 76 of 281 (27.0%) | ≤ 97.9% | in |
|  |  | `x:share-after-n` | 6 of 10 (60.0%) | 17 of 59 (28.8%) | ≤ 75.0% | in |
|  |  | `x:share-after-consonant` | 0 of 5 (0.0%) | 4 of 16 (25.0%) | ≤ 15.0% | **out** |
|  |  | `x:share-at-end` | 98 of 123 (79.7%) | 14 of 75 (18.7%) | ≤ 94.7% | in |
|  |  | `x:share-at-before-vowel` | 197 of 246 (80.1%) | 32 of 174 (18.4%) | ≤ 95.1% | in |
|  |  | `x:share-at-before-consonant` | 211 of 249 (84.7%) | 51 of 107 (47.7%) | ≤ 99.7% | in |
|  |  | `x:roots` | 527 of 20848 (2.53%) | 97 of 16000 (0.61%) | ≤ 2.53% | in |
| `spellingRule:cx-to-x` | retired | `pattern:cx-to-x` | 0 of 20848 (0.00%) | 0 of 16000 (0.00%) | ≤ 5.0 roots | in |
| `spellingRule:cst-to-xt` | retired | `pattern:cst-to-xt` | 3 of 20848 (0.01%) | 0 of 16000 (0.00%) | ≤ 9.6 roots | in |
| `spellingRule:gz-to-x` | open | `pattern:gz-to-x` | 1 of 20848 (0.00%) | 7 of 16000 (0.04%) | ≤ 6.5 roots | **out** |
|  |  | `gz:x-share` | 53 of 54 (98.1%) | 26 of 33 (78.8%) | 83.1%–100.0% | **out** |
|  |  | `x:share-after-vowel` | 500 of 603 (82.9%) | 76 of 281 (27.0%) | ≤ 97.9% | in |
|  |  | `x:share-after-n` | 6 of 10 (60.0%) | 17 of 59 (28.8%) | ≤ 75.0% | in |
|  |  | `x:share-after-consonant` | 0 of 5 (0.0%) | 4 of 16 (25.0%) | ≤ 15.0% | **out** |
|  |  | `x:share-at-end` | 98 of 123 (79.7%) | 14 of 75 (18.7%) | ≤ 94.7% | in |
|  |  | `x:share-at-before-vowel` | 197 of 246 (80.1%) | 32 of 174 (18.4%) | ≤ 95.1% | in |
|  |  | `x:share-at-before-consonant` | 211 of 249 (84.7%) | 51 of 107 (47.7%) | ≤ 99.7% | in |
|  |  | `x:roots` | 527 of 20848 (2.53%) | 97 of 16000 (0.61%) | ≤ 2.53% | in |
| `spellingRule:sibilant-s-epenthesis` | retired | `pattern:sibilant-s-epenthesis` | 3 of 20848 (0.01%) | 0 of 16000 (0.00%) | ≤ 9.6 roots | in |
| `spellingRule:cw-before-u-to-kw` | retired | `pattern:cw-before-u-to-kw` | 0 of 20848 (0.00%) | 0 of 16000 (0.00%) | ≤ 5.0 roots | in |
| `spellingRule:cw-to-qu` | retired | `pattern:cw-to-qu` | 0 of 20848 (0.00%) | 1 of 16000 (0.01%) | ≤ 5.0 roots | in |
|  |  | `kw:qu-share` | 258 of 288 (89.6%) | 131 of 159 (82.4%) | 74.6%–100.0% | in |
|  |  | `kw:kw-letters` | 20 of 288 (6.9%) | 24 of 159 (15.1%) | 0.0%–21.9% | in |
| `spellingRule:no-final-v` | retired | `pattern:no-final-v` | 2 of 20848 (0.01%) | 0 of 16000 (0.00%) | ≤ 8.1 roots | in |
| `spellingRule:no-final-j` | retired | `pattern:no-final-j` | 2 of 20848 (0.01%) | 0 of 16000 (0.00%) | ≤ 8.1 roots | in |
| `spellingRule:no-final-i` | retired | `pattern:no-final-i` | 79 of 20848 (0.38%) | 10 of 16000 (0.06%) | ≤ 126.3 roots | in |
| `spellingRule:ngx-to-nks` | retired | `pattern:ngx-to-nks` | 0 of 20848 (0.00%) | 0 of 16000 (0.00%) | ≤ 5.0 roots | in |
| `spellingRule:eng-to-ing` | retired | `pattern:eng-to-ing` | 1 of 20848 (0.00%) | 0 of 16000 (0.00%) | ≤ 6.5 roots | in |
| `spellingRule:ngk-to-nk` | retired | `pattern:ngk-to-nk` | 0 of 20848 (0.00%) | 0 of 16000 (0.00%) | ≤ 5.0 roots | in |
| `spellingRule:ckt-to-ct` | retired | `pattern:ckt-to-ct` | 4 of 20848 (0.02%) | 0 of 16000 (0.00%) | ≤ 11.1 roots | in |
| `spellingRule:iy-to-y` | retired | `pattern:iy-to-y` | 4 of 20848 (0.02%) | 0 of 16000 (0.00%) | ≤ 11.1 roots | in |
| `spellingRule:uw-to-w` | retired | `pattern:uw-to-w` | 1 of 20848 (0.00%) | 0 of 16000 (0.00%) | ≤ 6.5 roots | in |
| `spellingRule:iw-to-w` | open | `pattern:iw-to-w` | 6 of 20848 (0.03%) | 0 of 16000 (0.00%) | ≤ 14.2 roots | in |
| `silentE:swap` | retired | `silent-e:split-share` | 1938 of 3154 (61.4%) | 2035 of 3331 (61.1%) | 46.4%–76.4% | in |
| `silentE:marker` | retired | `silent-e:split-share` | 1938 of 3154 (61.4%) | 2035 of 3331 (61.1%) | 46.4%–76.4% | in |
|  |  | `silent-e:hard-g-e` | 1 of 20848 (0.00%) | 4 of 16000 (0.03%) | ≤ 6.5 roots | in |
| `silentE:append` | retired | `silent-e:final-v` | 2 of 20848 (0.01%) | 0 of 16000 (0.00%) | ≤ 8.1 roots | in |
| `silentE.codaLimit` | retired | `silent-e:after-cluster-long` | 22 of 181 (12.2%) | 62 of 743 (8.3%) | 0.0%–27.2% | in |
| `silentE.excludedCodas` | retired | `silent-e:split-share` | 1938 of 3154 (61.4%) | 2035 of 3331 (61.1%) | 46.4%–76.4% | in |
| `hardLetter:hard-c.onlyAfterShortVowel` | open | `hard-c:ck-not-after-short` | 1 of 20848 (0.00%) | 0 of 16000 (0.00%) | ≤ 6.5 roots | in |
| `letterContext:hard-c-onset` | retired | `hard-c-onset:k-before-ei-er` | 13 of 305 (4.3%) | 0 of 234 (0.0%) | 0.0%–19.3% | in |
| `orthographicRepair:hard-g-silent-u` | retired | `hard-g:g-before-e-i-y` | 114 of 20848 (0.55%) | 159 of 16000 (0.99%) | ≤ 180.0 roots | in |
|  |  | `hard-g:u-after-ng` | 1 of 20848 (0.00%) | 65 of 16000 (0.41%) | ≤ 6.5 roots | **out** |
| `doubling.maxPerWord` | retired | `doubling:two-or-more` | 133 of 20848 (0.64%) | 11 of 16000 (0.07%) | ≤ 209.1 roots | in |
| `doubling.neverDoubleFinal` | retired | `doubling:final-bdg` | 4 of 20848 (0.02%) | 0 of 16000 (0.00%) | ≤ 11.1 roots | in |
| `doubling.neverDoubleAfter` | open | `doubling:after-vowel-group` | 23 of 20848 (0.11%) | 3 of 16000 (0.02%) | ≤ 40.3 roots | in |
| `doubling.neverDouble` | retired | `doubling:before-consonant` | 431 of 20848 (2.07%) | 3 of 16000 (0.02%) | ≤ 666.6 roots | in |
| `medialOnsetDoubling` | retired | `doubling:medial-onset` | 988 of 3073 (32.2%) | 278 of 2098 (13.3%) | 17.2%–47.2% | **out** |
| `medialClosureSpelling` | retired | `doubling:medial-closure` | 149 of 407 (36.6%) | 57 of 340 (16.8%) | 21.6%–51.6% | **out** |
| `spellingBudget:respell` | retired | `budget:vowel-run-root` | 267 of 20848 (1.28%) | 20 of 16000 (0.13%) | ≤ 414.8 roots | in |
|  |  | `budget:consonant-run-root` | 159 of 20848 (0.76%) | 15 of 16000 (0.09%) | ≤ 249.1 roots | in |
|  |  | `budget:final-consonants-root` | 205 of 20848 (0.98%) | 89 of 16000 (0.56%) | ≤ 319.7 roots | in |
| `deduplicateAdjacentLetters` | retired | `junction:same-letter-two-sounds` | 94 of 20848 (0.45%) | 4 of 16000 (0.03%) | ≤ 149.3 roots | in |
|  |  | `junction:tripled-letter` | 0 of 20848 (0.00%) | 0 of 16000 (0.00%) | ≤ 5.0 roots | in |
| `deduplicateSyllableJoin` | retired | `junction:same-letter-two-sounds` | 94 of 20848 (0.45%) | 4 of 16000 (0.03%) | ≤ 149.3 roots | in |
|  |  | `junction:tripled-letter` | 0 of 20848 (0.00%) | 0 of 16000 (0.00%) | ≤ 5.0 roots | in |

### Measures no entry names

| Measure | Dictionary | Writer | Band | |
| --- | ---: | ---: | --- | --- |
| `doubling:final-fslzk` | 248 of 354 (70.1%) | 336 of 434 (77.4%) | 55.1%–85.1% | in |

## Status check

The statuses are for `fitted-pair-trigram`. For another writer this compares that writer's sample with them.

Retired, with a measure out of band:

- `orthographicRepair:hard-g-silent-u`: `hard-g:u-after-ng`
- `medialOnsetDoubling`: `doubling:medial-onset`
- `medialClosureSpelling`: `doubling:medial-closure`

Open, with every measure in band:

- `spellingRule:iw-to-w`
- `hardLetter:hard-c.onlyAfterShortVowel`
- `doubling.neverDoubleAfter`

## x at /k s/ and /g z/

By the two sounds, what comes before (a vowel, /n/ or /ŋ/, another consonant, the root's start) and where the site sits (the root's end, or inside it before a vowel or a consonant). The sites columns give each context's share of all sites, so a difference between the sample's sounds and the dictionary's shows.

| Context | Dictionary x | Dictionary sites | Writer x | Writer sites |
| --- | ---: | ---: | ---: | ---: |
| /k s/ after vowel, end | 92 of 114 (80.7%) | 18.4% | 10 of 71 (14.1%) | 19.9% |
| /k s/ after vowel, before-vowel | 144 of 192 (75.0%) | 31.1% | 1 of 101 (1.0%) | 28.4% |
| /k s/ after vowel, before-consonant | 211 of 241 (87.6%) | 39.0% | 39 of 76 (51.3%) | 21.3% |
| /k s/ after n, end | 6 of 7 (85.7%) | 1.1% | 4 of 4 (100.0%) | 1.1% |
| /k s/ after n, before-vowel | – | 0.0% | 5 of 31 (16.1%) | 8.7% |
| /k s/ after n, before-consonant | 0 of 3 (0.0%) | 0.5% | 8 of 24 (33.3%) | 6.7% |
| /k s/ after consonant, before-vowel | – | 0.0% | 0 of 9 (0.0%) | 2.5% |
| /k s/ after consonant, before-consonant | 0 of 5 (0.0%) | 0.8% | 4 of 7 (57.1%) | 2.0% |
| /g z/ after vowel, end | 0 of 2 (0.0%) | 0.3% | – | 0.0% |
| /g z/ after vowel, before-vowel | 53 of 54 (98.1%) | 8.7% | 26 of 33 (78.8%) | 9.3% |
| all | 506 of 618 (81.9%) | 618 | 97 of 356 (27.2%) | 356 |

### /k s/ at the root's end, by the sound before

The sites of `ks:x-share-root-final`.

| Sound before | Dictionary x | Dictionary sites | Writer x | Writer sites |
| --- | ---: | ---: | ---: | ---: |
| ɪ | 17 of 32 (53.1%) | 26.4% | 3 of 27 (11.1%) | 36.0% |
| ɑ | 25 of 26 (96.2%) | 21.5% | 1 of 8 (12.5%) | 10.7% |
| ɛ | 23 of 23 (100.0%) | 19.0% | 2 of 5 (40.0%) | 6.7% |
| æ | 15 of 15 (100.0%) | 12.4% | 1 of 7 (14.3%) | 9.3% |
| ŋ | 6 of 7 (85.7%) | 5.8% | 4 of 4 (100.0%) | 5.3% |
| ʌ | 5 of 6 (83.3%) | 5.0% | – | 0.0% |
| ɔ | 3 of 4 (75.0%) | 3.3% | 0 of 1 (0.0%) | 1.3% |
| ɚ | 0 of 2 (0.0%) | 1.7% | 0 of 8 (0.0%) | 10.7% |
| əʊ | 2 of 2 (100.0%) | 1.7% | 1 of 7 (14.3%) | 9.3% |
| ə | 2 of 2 (100.0%) | 1.7% | 0 of 5 (0.0%) | 6.7% |
| aɪ | 0 of 1 (0.0%) | 0.8% | 1 of 2 (50.0%) | 2.7% |
| eɪ | 0 of 1 (0.0%) | 0.8% | 1 of 1 (100.0%) | 1.3% |
| all | 98 of 121 (81.0%) | 121 | 14 of 75 (18.7%) | 75 |

### /k s/ inside a root, by the sound before

The sites of `ks:x-share-medial`.

| Sound before | Dictionary x | Dictionary sites | Writer x | Writer sites |
| --- | ---: | ---: | ---: | ---: |
| ɛ | 164 of 170 (96.5%) | 38.5% | 14 of 58 (24.1%) | 23.4% |
| ɪ | 99 of 103 (96.1%) | 23.4% | 8 of 47 (17.0%) | 19.0% |
| æ | 29 of 63 (46.0%) | 14.3% | 6 of 21 (28.6%) | 8.5% |
| ɑ | 55 of 61 (90.2%) | 13.8% | 3 of 9 (33.3%) | 3.6% |
| ə | 2 of 12 (16.7%) | 2.7% | 1 of 3 (33.3%) | 1.2% |
| əʊ | 0 of 9 (0.0%) | 2.0% | 0 of 2 (0.0%) | 0.8% |
| ʌ | 4 of 7 (57.1%) | 1.6% | 3 of 11 (27.3%) | 4.4% |
| r | 0 of 5 (0.0%) | 1.1% | 4 of 11 (36.4%) | 4.4% |
| ŋ | 0 of 3 (0.0%) | 0.7% | 13 of 55 (23.6%) | 22.2% |
| ɚ | 0 of 3 (0.0%) | 0.7% | 1 of 16 (6.3%) | 6.5% |
| ʊ | 0 of 2 (0.0%) | 0.5% | 0 of 1 (0.0%) | 0.4% |
| ɔ | 2 of 2 (100.0%) | 0.5% | – | 0.0% |
| eɪ | 0 of 1 (0.0%) | 0.2% | 2 of 4 (50.0%) | 1.6% |
| i: | – | 0.0% | 2 of 5 (40.0%) | 2.0% |
| l | – | 0.0% | 0 of 3 (0.0%) | 1.2% |
| s | – | 0.0% | 0 of 2 (0.0%) | 0.8% |
| all | 355 of 441 (80.5%) | 441 | 57 of 248 (23.0%) | 248 |

## Examples out of band

Up to three sample roots per measure: for a pattern, roots that hold it; for a share, roots with a site on the side the writer leans to (a hit when it is at or above the dictionary, a miss when below).

- `pattern:gz-to-x`: 7604250 igzitaitmufevmutal (i=ɪ g=g z=z i=ə t=t ai=eɪ t=t m=m u=ə f=f e=ɛ v=v m=m u=ə t=t a=ə l=l); 7607898 ragzan (r=r a=æ g=g z=z a=ə n=n); 7613472 outurgzal (ur=ɚ g=g z=z a=ə l=l)
- `ks:x-share-root-final`: 7604103 naloaks (n=n a=ə l=l oa=əʊ k=k s=s); 7604239 sloaks (s=s l=l oa=əʊ k=k s=s); 7604408 prubicsal (p=p r=r u=u b=b i=ɪ c=k s=s)
- `ks:x-share-medial`: 7604032 tenovurcsotmy (t=t e=ɛ n=n o=ə v=v ur=ɚ c=k s=s o=ə t=t m=m y=i:); 7604045 flicsast (f=f l=l i=ɪ c=k s=s a=ə s=s t=t); 7604068 ceckisting (c=s e=ɛ ck=k+s i=ɪ s=s t=t)
- `ks:x-share-medial-at-sample-contexts`: 7604032 tenovurcsotmy (t=t e=ɛ n=n o=ə v=v ur=ɚ c=k s=s o=ə t=t m=m y=i:); 7604045 flicsast (f=f l=l i=ɪ c=k s=s a=ə s=s t=t); 7604068 ceckisting (c=s e=ɛ ck=k+s i=ɪ s=s t=t)
- `x:share-after-consonant`: 7607059 warxtosts (w=w a=ɑ r=r x=k+s t=t o=ə s=s t=t); 7609765 parxteest (p=p a=ɑ r=r x=k+s t=t ee=i: s=s t=t); 7612268 marxteacted (m=m a=ɑ r=r x=k+s t=t ea=ɛ c=k t=t)
- `gz:x-share`: 7604250 igzitaitmufevmutal (i=ɪ g=g z=z i=ə t=t ai=eɪ t=t m=m u=ə f=f e=ɛ v=v m=m u=ə t=t a=ə l=l); 7607898 ragzan (r=r a=æ g=g z=z a=ə n=n); 7613472 outurgzal (ur=ɚ g=g z=z a=ə l=l)
- `hard-g:u-after-ng`: 7604196 sungue (s=s u=ʌ ng=ŋ u= e=ə); 7604267 dinguer (d=d i=ɪ ng=ŋ u= er=ɚ); 7604352 linguys (l=l i=ɪ ng=ŋ u= y=i:)
- `doubling:medial-onset`: 7604032 tenovurcsotmy (t=t e=ɛ n=n o=ə v=v ur=ɚ c=k s=s o=ə t=t m=m y=i:); 7604035 digispima (d=d i=ɪ g=g i=ɪ s=s p=p i=ɪ m=m a=ə); 7604051 anatimees (a=æ n=n a=æ t=t i=ɪ m=m ee=i: s=s)
- `doubling:medial-closure`: 7604078 sachor (s=s a=æ ch=tʃ or=ɚ); 7604110 icoffevam (i=ɪ c=k o=ə ff=f e=ɛ v=v a=ə m=m); 7604188 trecasing (t=t r=r e=ɛ c=k ase=eɪ+z)
