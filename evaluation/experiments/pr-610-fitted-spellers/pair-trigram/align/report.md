# Writer alignment

- **Version.** `writer-alignment-v2` at revision `4150930f6f44f8e2bcae8fa468eb41db6e389bbd`.
- **Inputs.** CMUdict SHA-256 `81917843c7f44ce2b094ac63873c2c7a4cf802040792c455ba3ca406891c3d22`, Phase 1 root ledger digest `2eacf788dd396e5207908c613d6689390e462d0488fa6e847606e08c124ce467`, root coda audit `e8076811e7dd4a7a1a47daec6fd60284ee7bdd984e5765fb93cadd4c4ff08dbd`.
- **Population.** 20851 audited roots, one vote each, with their first CMU pronunciation, as the [writer real-word score](cmu-writer-real-word-score.md) loads them. 20851 syllabify and map.
- **Syllables.** `audited-min3` (`root-boundaries-v1`).
- **Sounds.** The `cmu-legacy-english-v2` adapter with the E2 fitting identity: AH0 → /ə/, AH1 → /ʌ/, AH2 → /ʌ/, ER0 → /ɚ/, ER1 → /ɚ/, ER2 → /ɚ/, OW → /əʊ/. A one-syllable root takes primary stress.
- **Folds.** `foldOf`: the first four bytes of SHA-256 of `writer-real-word-fold-v1:<spelling>`, modulo 10.

## Aligner

- **Limits.** At most 4 letters spell one sound, and one letter spells at most 2 sounds. 89 pairs use 4 letters (`eigh` 28, `ough` 24, `augh` 13, `aigh` 5, `orrh` 4, `arrh` 2, `ngue` 2, `othe` 2, …). With 3 letters per sound, 0 more roots would have no alignment at all, and those pairs would have to split differently. With 1 sound per letter, 486 more roots would have no alignment at all (absolutism, activism, actual, acuity, acumen, albumin, altruism, ambiguity, amulet, aneurysm, animism, antagonism, …). A larger limit only adds candidates that the fit has to rule out.
- **Iterations.** 20 in stage 1 and 20 in stage 2, fixed.
- **Final shares.** Expected chunks: group 0.98906, span 0.01094; a swap counts as two groups.
- **Span probability** of 1119 adjacent sound pairs: /k s/ 0.802, /g z/ 0.838, /j u/ 0.887, /j ə/ 0.697, /u tʃ/ 0.000, /g j/ 0.465.
- **Boundary probability** of 533 adjacent letter pairs: `ll` 0.000, `rr` 0.032, `ea` 0.152, `ey` 0.224, `ee` 0.033, `ne` 0.556, `st` 0.998, `sc` 0.832.
- **Pairs.** 134902: 132809 group, 1477 span, 616 swap.

| Stage | Iteration | Log score | Roots with no alignment |
| ---: | ---: | ---: | ---: |
| 1 | 1 | -52753.4 | 489 |
| 1 | 2 | -238471.2 | 489 |
| 1 | 3 | -158040.6 | 489 |
| 1 | 4 | -146092.1 | 489 |
| 1 | 5 | -144146.8 | 489 |
| 1 | 6 | -143848.8 | 489 |
| 1 | 7 | -143764.6 | 489 |
| 1 | 8 | -143729.4 | 489 |
| 1 | 9 | -143718.3 | 489 |
| 1 | 10 | -143714.6 | 489 |
| 1 | 11 | -143711.8 | 489 |
| 1 | 12 | -143708.9 | 489 |
| 1 | 13 | -143706.1 | 489 |
| 1 | 14 | -143703.4 | 489 |
| 1 | 15 | -143701.2 | 489 |
| 1 | 16 | -143700.1 | 489 |
| 1 | 17 | -143699.8 | 489 |
| 1 | 18 | -143699.6 | 489 |
| 1 | 19 | -143699.4 | 489 |
| 1 | 20 | -143699.3 | 489 |
| 2 | 1 | -155121.1 | 3 |
| 2 | 2 | -132234.5 | 3 |
| 2 | 3 | -129682.7 | 3 |
| 2 | 4 | -129473.7 | 3 |
| 2 | 5 | -129391.6 | 3 |
| 2 | 6 | -129315.8 | 3 |
| 2 | 7 | -129278.3 | 3 |
| 2 | 8 | -129265.9 | 3 |
| 2 | 9 | -129253.4 | 3 |
| 2 | 10 | -129247.1 | 3 |
| 2 | 11 | -129241.7 | 3 |
| 2 | 12 | -129228.6 | 3 |
| 2 | 13 | -129217.9 | 3 |
| 2 | 14 | -129213.8 | 3 |
| 2 | 15 | -129213.4 | 3 |
| 2 | 16 | -129210.3 | 3 |
| 2 | 17 | -129207.9 | 3 |
| 2 | 18 | -129204.4 | 3 |
| 2 | 19 | -129194.9 | 3 |
| 2 | 20 | -129188.1 | 3 |

## Coverage

20848 of 20851 audited roots aligned (100.0%). 3 did not:

- `q`: no alignment within 4 letters per sound and 2 sounds per letter.
- `w`: no alignment within 4 letters per sound and 2 sounds per letter.
- `x`: no alignment within 4 letters per sound and 2 sounds per letter.

## Checks on the alignment

### The 30 most frequent letter groups for 10 sounds

Single-sound pairs only. Pairs that cover two sounds are in their own table below.

- **/k/**, 6747 pairs, 19 letter groups: `c` 4606 (abacus), `k` 819 (aardvark), `ck` 501 (aback), `q` 244 (adequacy), `ch` 237 (achene), `ke` 152 (airstrike), `cc` 74 (acclaim), `que` 33 (antique), `lk` 28 (balk), `qu` 20 (communique), `x` 9 (anxious), `cch` 6 (bacchanal), `che` 6 (ache), `kh` 6 (ankh), `g` 2 (length), `dk` 1 (handkerchief), `ki` 1 (sukiyaki), `kk` 1 (markka), `tsc` 1 (postscript).
- **/s/**, 7576 pairs, 15 letter groups: `s` 5500 (abacus), `c` 789 (absorbency), `ce` 494 (abeyance), `ss` 468 (abscess), `se` 224 (abstruse), `ps` 29 (psalm), `z` 27 (blitz), `sc` 24 (disciplinarian), `sce` 6 (acquiesce), `sse` 6 (connoisseur), `pse` 3 (pseudo), `st` 3 (chestnut), `e` 1 (deluxe), `mps` 1 (palimpsest), `tc` 1 (bankruptcy).
- **/ʃ/**, 2015 pairs, 22 letter groups: `ti` 1033 (abbreviation), `sh` 638 (abash), `ci` 122 (acacia), `ssi` 51 (accession), `ch` 40 (brochure), `si` 20 (apprehension), `sch` 18 (borscht), `ss` 18 (assurance), `che` 15 (brioche), `ce` 14 (cetacean), `s` 14 (censure), `sci` 7 (conscience), `i` 6 (anxious), `sc` 6 (cognoscenti), `shi` 4 (cushion), `c` 2 (aficionado), `tsh` 2 (hotshot), `chi` 1 (marchioness), `chsi` 1 (fuchsias), `se` 1 (nauseous), `t` 1 (unstructured), `x` 1 (xi).
- **/i:/**, 5105 pairs, 24 letter groups: `y` 2198 (ability), `i` 973 (abbreviate), `e` 868 (abalone), `ee` 399 (abductee), `ea` 356 (agleam), `ie` 194 (achieve), `ey` 66 (abbey), `ae` 9 (aegis), `ei` 7 (caffeine), `eo` 6 (congresspeople), `oe` 6 (amoeba), `ce` 5 (obscene), `ay` 3 (assay), `is` 3 (challis), `a` 2 (bologna), `h` 2 (vehemence), `cee` 1 (exceed), `ies` 1 (hysterectomies), `ill` 1 (tortilla), `it` 1 (esprit), `oy` 1 (buoy), `ree` 1 (backstreet), `se` 1 (dioceses), `uis` 1 (marquis).
- **/eɪ/**, 2855 pairs, 23 letter groups: `a` 2229 (abate), `ai` 258 (abstain), `ay` 209 (airway), `e` 35 (andante), `eigh` 26 (airfreight), `ea` 21 (backbreaking), `t` 20 (ballet), `ey` 19 (abeyance), `ei` 13 (beige), `aigh` 5 (straight), `ae` 4 (brae), `eig` 3 (deign), `aig` 2 (arraign), `ee` 2 (puree), `ah` 1 (graham), `ait` 1 (parfait), `ate` 1 (reiterates), `au` 1 (gauge), `er` 1 (dossier), `h` 1 (tabbouleh), `ie` 1 (lingerie), `s` 1 (demesne), `te` 1 (buffeted).
- **/ə/**, 11313 pairs, 33 letter groups: `a` 3789 (a), `o` 2909 (abandon), `i` 1814 (abdicate), `e` 1735 (abdomen), `u` 598 (abacus), `ou` 289 (adulterous), `y` 50 (acetylene), `ce` 31 (acquiescence), `ai` 19 (bargain), `t` 18 (apostle), `ah` 11 (ayatollah), `te` 10 (chasten), `au` 4 (authentic), `oi` 4 (connoisseur), `ui` 4 (biscuit), `eig` 3 (foreign), `er` 3 (caterpillar), `ia` 3 (parliament), `ie` 3 (kerchief), `al` 2 (ophthalmologist), `eau` 2 (bureaucrat), `h` 1 (silhouette), `ha` 1 (inhalation), `hi` 1 (exhibition), `ih` 1 (chihuahua), `le` 1 (solely), `ne` 1 (cabinetry), `oh` 1 (matzoh), `on` 1 (monsieur), `que` 1 (racquetball).
- **/ɪ/**, 7826 pairs, 20 letter groups: `i` 6101 (abdication), `e` 1261 (accented), `y` 247 (abysmal), `a` 81 (advantage), `ea` 45 (acreage), `ee` 37 (auctioneer), `o` 15 (chairwomen), `u` 10 (agribusiness), `ou` 8 (cretaceous), `ui` 5 (build), `ie` 4 (duckies), `ce` 2 (scenario), `ei` 2 (weird), `eo` 2 (luncheonette), `ai` 1 (mountaineer), `ey` 1 (beyond), `ier` 1 (chandeliers), `m` 1 (disembody), `n` 1 (preadolescence), `yn` 1 (synapse).
- **/t/**, 9450 pairs, 11 letter groups: `t` 8365 (abbot), `te` 795 (abate), `tt` 247 (abattoir), `tte` 25 (anisette), `d` 5 (accursed), `pt` 4 (comptroller), `z` 4 (mozzarella), `n` 2 (interpolate), `th` 1 (discotheque), `the` 1 (apartheid), `ti` 1 (platinum).
- **/ɚ/**, 4122 pairs, 38 letter groups: `er` 2194 (abuser), `or` 648 (abductor), `ur` 365 (absurd), `ar` 327 (afterward), `ir` 165 (admirable), `ure` 135 (acupuncture), `re` 71 (acquire), `urr` 41 (blurry), `r` 28 (acquirer), `ear` 24 (dearth), `our` 24 (adjourn), `err` 14 (aberration), `orr` 13 (corral), `yr` 13 (labyrinth), `arr` 10 (arraign), `cer` 6 (ascertain), `o` 5 (andiron), `ere` 4 (ampere), `orrh` 4 (gonorrhea), `aer` 3 (aerobics), `aur` 3 (aurora), `irr` 3 (shirr), `ter` 3 (intermediary), `arrh` 2 (arrhythmia), `her` 2 (herb), `oar` 2 (cupboard), `ore` 2 (mentored), `a` 1 (sarcoma), `are` 1 (cabaret), `awr` 1 (awry).
- **/aɪ/**, 2072 pairs, 24 letter groups: `i` 1472 (abide), `y` 363 (acidify), `igh` 115 (airtight), `eye` 19 (buckeye), `ie` 17 (belie), `ci` 14 (disciple), `ig` 11 (align), `ei` 10 (atheism), `ay` 8 (ayatollah), `ye` 7 (bye), `ai` 6 (bonsai), `ir` 5 (andiron), `uy` 5 (buy), `is` 4 (island), `ih` 3 (annihilate), `a` 2 (naive), `eigh` 2 (height), `ia` 2 (diamond), `oy` 2 (coyote), `ae` 1 (maestro), `ais` 1 (aisle), `aye` 1 (aye), `ey` 1 (geyser), `ic` 1 (indict).

### Every 500th aligned root

Roots 0, 500, 1000, … of the aligned corpus in population order, the first 40.

0. `a`: a=ə
500. `airlock`: ai=ɛ · r=r · l=l · o=ɔ · ck=k
1000. `apostrophe`: a=ə · p=p · o=ɑ · s=s · t=t · r=r · o=ə · ph=f · e=i:
1500. `axon`: a=æ · x=k s · o=ɑ · n=n
2000. `bilateral`: b=b · i=aɪ · l=l · a=æ · t=t · er=ɚ · a=ə · l=l
2500. `brigade`: b=b · r=r · i=ə · g=g · a=eɪ · de=d
3000. `cartel`: c=k · a=ɑ · r=r · t=t · e=ɛ · l=l
3500. `civility`: c=s · i=ə · v=v · i=ɪ · l=l · i=ə · t=t · y=i:
4000. `concourse`: c=k · o=ɑ · n=n · c=k · ou=ɔ · r=r · se=s
4500. `countermeasure`: c=k · ou=aʊ · n=n · t=t · er=ɚ · m=m · ea=ɛ · s=ʒ · ure=ɚ
5000. `debate`: d=d · e=ə · b=b · a=eɪ · te=t
5500. `diaphragm`: d=d · i=aɪ · a=ə · ph=f · r=r · ag=æ · m=m
6000. `drive`: d=d · r=r · i=aɪ · ve=v
6500. `endeavor`: e=ɪ · n=n · d=d · ea=ɛ · v=v · or=ɚ
7000. `expeditious`: e=ɛ · x=k s · p=p · e=ə · d=d · i=ɪ · ti=ʃ · ou=ə · s=s
7500. `fist`: f=f · i=ɪ · s=s · t=t
8000. `funnel`: f=f · u=ʌ · nn=n · e=ə · l=l
8500. `grandchild`: g=g · r=r · a=æ · n=n · d=d · ch=tʃ · i=aɪ · l=l · d=d
9000. `heartbroken`: h=h · ea=ɑ · r=r · t=t · b=b · r=r · o=əʊ · k=k · e=ə · n=n
9500. `hussy`: h=h · u=ʌ · ss=s · y=i:
10000. `iniquity`: i=ɪ · n=n · i=ɪ · q=k · u=w · i=ɪ · t=t · y=i:
10500. `joust`: j=dʒ · ou=aʊ · s=s · t=t
11000. `lessor`: l=l · e=ɛ · ss=s · or=ɚ
11500. `male`: m=m · a=eɪ · le=l
12000. `microscopically`: m=m · i=aɪ · c=k · r=r · o=ə · s=s · c=k · o=ɑ · p=p · i=ɪ · c=k · all=l · y=i:
12500. `mural`: m=m · u=j ʊ · r=r · a=ə · l=l
13000. `nova`: n=n · o=əʊ · v=v · a=ə
13500. `pageant`: p=p · a=æ · ge=dʒ · a=ə · n=n · t=t
14000. `perturb`: p=p · er=ɚ · t=t · ur=ɚ · b=b
14500. `pope`: p=p · o=əʊ · pe=p
15000. `provincial`: p=p · r=r · o=ə · v=v · i=ɪ · n=n · ci=ʃ · a=ə · l=l
15500. `reckless`: r=r · e=ɛ · ck=k · l=l · e=ə · ss=s
16000. `rise`: r=r · i=aɪ · se=z
16500. `scrimmage`: s=s · c=k · r=r · i=ɪ · mm=m · a=ɪ · ge=dʒ
17000. `signature`: s=s · i=ɪ · g=g · n=n · a=ə · t=tʃ · ure=ɚ
17500. `spade`: s=s · p=p · a=eɪ · de=d
18000. `strep`: s=s · t=t · r=r · e=ɛ · p=p
18500. `tablecloth`: t=t · a=eɪ · b=b · le=ə l · c=k · l=l · o=ɔ · th=θ
19000. `tinderbox`: t=t · i=ɪ · n=n · d=d · er=ɚ · b=b · o=ɑ · x=k s
19500. `tussle`: t=t · u=ʌ · ss=s · le=ə l

### The 30 rarest pairs that occur at least twice

Rarest first by pair count; ties by letters, then sounds.

| Pair | Kind | Pairs | Roots | Examples |
| --- | --- | ---: | ---: | --- |
| `a`=/aɪ/ | group | 2 | 2 | naive, oxidative |
| `a`=/i:/ | group | 2 | 2 | bologna, karaoke |
| `a`=/i: ə/ | span | 2 | 2 | dementia, minutia |
| `ach`=/ɑ/ | group | 2 | 2 | yacht, yachtsman |
| `ag`=/æ/ | group | 2 | 2 | diaphragm, intaglio |
| `ah`=/æ/ | group | 2 | 2 | dahlia, pah |
| `ai`=/æ/ | group | 2 | 2 | daiquiri, plaid |
| `aig`=/eɪ/ | group | 2 | 2 | arraign, campaign |
| `al`=/ə/ | group | 2 | 2 | ophthalmologist, ophthalmology |
| `ao`=/aʊ/ | group | 2 | 2 | ciao, kaolin |
| `ar`=/r/ | group | 2 | 2 | complementary, elementary |
| `arrh`=/ɚ/ | group | 2 | 2 | arrhythmia, diarrhea |
| `au`=/æ/ | group | 2 | 2 | aunt, auntie |
| `awe`=/ɔ/ | group | 2 | 2 | awed, awesomeness |
| `c`=/ʃ/ | group | 2 | 2 | aficionado, beneficent |
| `cc`=/tʃ/ | group | 2 | 2 | cappuccino, fettuccine |
| `ce`=/ɪ/ | group | 2 | 2 | scenario, tumescent |
| `ci`=/tʃ/ | group | 2 | 2 | ancient, ciao |
| `d`=/i: dʒ/ | span | 2 | 2 | procedural, procedure |
| `e`=/j ɛ/ | span | 2 | 2 | lorgnette, vignette |
| `e`=/u/ | group | 2 | 2 | ewe, tissue |
| `eau`=/ə/ | group | 2 | 2 | bureaucrat, bureaucratic |
| `ee`=/eɪ/ | group | 2 | 2 | puree, toupee |
| `ei`=/ɪ/ | group | 2 | 2 | weird, weirdo |
| `eigh`=/aɪ/ | group | 2 | 2 | height, heighten |
| `eo`=/ɪ/ | group | 2 | 2 | luncheonette, truncheon |
| `ewr`=/r/ | group | 2 | 2 | typewriter, typewriting |
| `f`=/v/ | group | 2 | 2 | of, thereof |
| `g`=/k/ | group | 2 | 2 | length, strength |
| `g`=/n/ | group | 2 | 2 | lasagna, monsignor |

### Agreement with the hand-set grapheme inventory

The aligner never reads `src/elements/graphemes/`. This compares its single-sound pairs with that inventory afterwards.

121786 of 132809 single-sound pair tokens (91.7%) are a sound and letter group the inventory lists. 399 distinct pairs are not listed. The 25 most frequent:

- `e`=/ɪ/: 1261 pairs in 1233 roots (accented, acknowledge, acknowledgment)
- `i`=/i:/: 973 pairs in 955 roots (abbreviate, abbreviation, academia)
- `te`=/t/: 795 pairs in 795 roots (abate, abbreviate, abdicate)
- `ll`=/l/: 685 pairs in 682 roots (actually, all, allay)
- `ss`=/s/: 468 pairs in 460 roots (abscess, abyss, access)
- `ne`=/n/: 407 pairs in 406 roots (acetone, acetylene, achene)
- `a`=/ɛ/: 353 pairs in 351 roots (actuary, agrarian, airfare)
- `re`=/r/: 281 pairs in 278 roots (adhere, admire, adore)
- `u`=/w/: 281 pairs in 280 roots (adequacy, adequate, antiquate)
- `de`=/d/: 255 pairs in 255 roots (abide, abrade, accede)
- `tt`=/t/: 247 pairs in 246 roots (abattoir, acquittal, admittance)
- `t`=/tʃ/: 235 pairs in 235 roots (accentuate, actual, actuality)
- `a`=/ɔ/: 230 pairs in 229 roots (albeit, alder, alderman)
- `ff`=/f/: 211 pairs in 210 roots (affable, affably, affair)
- `le`=/l/: 210 pairs in 209 roots (agile, aisle, ale)
- `mm`=/m/: 181 pairs in 181 roots (accommodate, accommodation, ammeter)
- `rr`=/r/: 180 pairs in 180 roots (aberrant, abhorrence, abhorrent)
- `me`=/m/: 179 pairs in 178 roots (academe, adventuresome, aerodrome)
- `pp`=/p/: 165 pairs in 165 roots (appall, apparatchik, apparatus)
- `ke`=/k/: 152 pairs in 150 roots (airstrike, alike, apelike)
- `nn`=/n/: 149 pairs in 149 roots (annals, anneal, annelid)
- `se`=/z/: 146 pairs in 146 roots (accuse, advertise, advertisement)
- `i`=/j/: 106 pairs in 106 roots (aficionado, alienate, alleluia)
- `all`=/l/: 101 pairs in 101 roots (academically, acoustically, aerobically)
- `ai`=/ɛ/: 94 pairs in 94 roots (affair, aforesaid, again)

### Pairs that cover two sounds

2018 of 20848 aligned roots (9.7%) have at least one. Most frequent first.

| Pair | Kind | Pairs | Roots | Examples |
| --- | --- | ---: | ---: | --- |
| `le`=/ə l/ | swap | 608 | 608 | able, abominable, accessible |
| `x`=/k s/ | span | 450 | 450 | affix, affixing, ambidextrous |
| `u`=/j u/ | span | 366 | 366 | abuse, abuser, abusing |
| `u`=/j ə/ | span | 197 | 197 | accumulate, accumulation, accumulator |
| `s`=/z ə/ | span | 119 | 119 | absolutism, activism, adventurism |
| `u`=/j ʊ/ | span | 49 | 49 | aneurysm, bravura, bureau |
| `x`=/g z/ | span | 47 | 47 | auxiliary, coexist, coexistence |
| `u`=/ə w/ | span | 29 | 29 | actual, casual, casualness |
| `a`=/i: eɪ/ | span | 23 | 23 | appreciate, appreciation, baa |
| `g`=/g j/ | span | 20 | 20 | ague, argue, argued |
| `c`=/k j/ | span | 17 | 17 | barbecue, barbecued, cue |
| `l`=/ə l/ | span | 14 | 14 | commingling, cyclist, disgruntling |
| `u`=/g w/ | span | 14 | 14 | anguish, bilingual, distinguish |
| `n`=/n j/ | span | 12 | 12 | continue, continued, genuine |
| `l`=/l j/ | span | 8 | 8 | devalue, devalued, eigenvalue |
| `o`=/w ʌ/ | span | 7 | 7 | anyone, everyone, once |
| `b`=/b j/ | span | 6 | 6 | beautician, beautifully, beautify |
| `m`=/ə m/ | span | 6 | 6 | algorithm, algorithmic, atheism |
| `x`=/k ʃ/ | span | 6 | 6 | bisexual, heterosexual, homosexual |
| `a`=/i: æ/ | span | 4 | 4 | confidentiality, oceanic, partiality |
| `s`=/ɛ s/ | span | 4 | 4 | ems, ls, s |
| `te`=/ə t/ | swap | 4 | 4 | baccalaureate, inchoate, laureate |
| `a`=/i: ɛ/ | span | 3 | 3 | beneficiary, fiduciary, judiciary |
| `f`=/f j/ | span | 3 | 3 | curfew, few, fueling |
| `h`=/h j/ | span | 3 | 3 | hew, hue, hued |
| `o`=/i: əʊ/ | span | 3 | 3 | braggadocio, fellatio, ratio |
| `o`=/j ɔ/ | span | 3 | 3 | senor, senora, signor |
| `p`=/p j/ | span | 3 | 3 | pew, pewter, spew |
| `a`=/i: ə/ | span | 2 | 2 | dementia, minutia |
| `d`=/i: dʒ/ | span | 2 | 2 | procedural, procedure |
| `e`=/j ɛ/ | span | 2 | 2 | lorgnette, vignette |
| `k`=/k j/ | span | 2 | 2 | askew, skew |
| `l`=/ɛ l/ | span | 2 | 2 | l, ls |
| `le`=/ɛ l/ | swap | 2 | 2 | marveled, quantifiable |
| `m`=/m j/ | span | 2 | 2 | mew, muenster |
| `m`=/m w/ | span | 2 | 2 | memoir, moi |
| `n`=/ɑ n/ | span | 2 | 2 | gendarme, genre |
| `n`=/ɛ n/ | span | 2 | 2 | n, nth |
| `r`=/ɑ r/ | span | 2 | 2 | abattoir, r |
| `t`=/t i:/ | span | 2 | 2 | t, ts |
| `x`=/g ʒ/ | span | 2 | 2 | luxuriant, luxury |
| `z`=/t s/ | span | 2 | 2 | schizophrenia, zeitgeist |
| `a`=/j æ/ | span | 1 | 1 | cognac |
| `a`=/w ə/ | span | 1 | 1 | semiannual |
| `a`=/ə n/ | span | 1 | 1 | predominately |
| `a`=/ɪ eɪ/ | span | 1 | 1 | vitiate |
| `b`=/b i:/ | span | 1 | 1 | b |
| `c`=/s i:/ | span | 1 | 1 | c |
| `d`=/d i:/ | span | 1 | 1 | d |
| `d`=/d j/ | span | 1 | 1 | fondue |
| `d`=/dʒ j/ | span | 1 | 1 | modulate |
| `e`=/i: ɛ/ | span | 1 | 1 | ems |
| `e`=/w ɛ/ | span | 1 | 1 | trowel |
| `f`=/ɑ f/ | span | 1 | 1 | coif |
| `f`=/ɛ f/ | span | 1 | 1 | f |
| `g`=/dʒ i:/ | span | 1 | 1 | g |
| `ge`=/ə dʒ/ | swap | 1 | 1 | lineage |
| `h`=/eɪ tʃ/ | span | 1 | 1 | h |
| `i`=/w ɪ/ | span | 1 | 1 | bouillon |
| `j`=/dʒ eɪ/ | span | 1 | 1 | j |
| `k`=/k eɪ/ | span | 1 | 1 | k |
| `m`=/ɛ m/ | span | 1 | 1 | m |
| `p`=/p i:/ | span | 1 | 1 | p |
| `r`=/aɪ ɚ/ | span | 1 | 1 | choir |
| `r`=/ʌ r/ | span | 1 | 1 | conjurer |
| `s`=/i: z/ | span | 1 | 1 | ids |
| `s`=/k s/ | span | 1 | 1 | angst |
| `s`=/ɑ z/ | span | 1 | 1 | bourgeoisie |
| `s`=/ɪ z/ | span | 1 | 1 | ms |
| `se`=/ə s/ | swap | 1 | 1 | archdiocese |
| `t`=/t w/ | span | 1 | 1 | repertoire |
| `u`=/g ɪ/ | span | 1 | 1 | dingus |
| `u`=/i: ə/ | span | 1 | 1 | consortium |
| `u`=/ʌ w/ | span | 1 | 1 | homosexual |
| `v`=/v i:/ | span | 1 | 1 | v |
| `v`=/v j/ | span | 1 | 1 | revue |
| `v`=/v w/ | span | 1 | 1 | reservoir |
| `y`=/w aɪ/ | span | 1 | 1 | y |
| `z`=/z i:/ | span | 1 | 1 | z |
