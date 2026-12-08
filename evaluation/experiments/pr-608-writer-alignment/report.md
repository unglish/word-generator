# Writer alignment

- **Version.** `writer-alignment-v1` at revision `cb8cf5278f18eb36d996bbb534046de846990b70`.
- **Inputs.** CMUdict SHA-256 `81917843c7f44ce2b094ac63873c2c7a4cf802040792c455ba3ca406891c3d22`, Phase 1 root ledger digest `2eacf788dd396e5207908c613d6689390e462d0488fa6e847606e08c124ce467`, root coda audit `e8076811e7dd4a7a1a47daec6fd60284ee7bdd984e5765fb93cadd4c4ff08dbd`.
- **Population.** 20851 audited roots, one vote each, with their first CMU pronunciation, as the [writer real-word score](cmu-writer-real-word-score.md) loads them. 20851 syllabify and map.
- **Syllables.** `audited-min3` (`root-boundaries-v1`).
- **Sounds.** The `cmu-legacy-english-v2` adapter with the E2 fitting identity: AH0 → /ə/, AH1 → /ʌ/, AH2 → /ʌ/, ER0 → /ɚ/, ER1 → /ɚ/, ER2 → /ɚ/, OW → /əʊ/. A one-syllable root takes primary stress.
- **Folds.** `foldOf`: the first four bytes of SHA-256 of `writer-real-word-fold-v1:<spelling>`, modulo 10.

## Aligner

- **Limits.** At most 4 letters spell one sound, and one letter spells at most 2 sounds. 114 pairs use 4 letters (`eigh` 26, `ough` 24, `augh` 13, `aigh` 5, `orrh` 3, `wled` 3, `arrh` 2, `char` 2, …). With 3 letters per sound, 0 more roots would have no alignment at all, and those pairs would have to split differently. With 1 sound per letter, 486 more roots would have no alignment at all (absolutism, activism, actual, acuity, acumen, albumin, altruism, ambiguity, amulet, aneurysm, animism, antagonism, …). A larger limit only adds candidates that the fit has to rule out.
- **Iterations.** 20 in stage 1 and 20 in stage 2, fixed.
- **Final shares.** group 0.98998, span 0.01002; a swap takes group².
- **Pairs.** 135034: 133073 group, 1306 span, 655 swap.

| Stage | Iteration | Log-likelihood | Roots with no alignment |
| ---: | ---: | ---: | ---: |
| 1 | 1 | 40786.8 | 489 |
| 1 | 2 | -182033.0 | 489 |
| 1 | 3 | -128429.7 | 489 |
| 1 | 4 | -123315.8 | 489 |
| 1 | 5 | -122328.8 | 489 |
| 1 | 6 | -122057.3 | 489 |
| 1 | 7 | -121949.2 | 489 |
| 1 | 8 | -121899.7 | 489 |
| 1 | 9 | -121875.0 | 489 |
| 1 | 10 | -121861.1 | 489 |
| 1 | 11 | -121852.4 | 489 |
| 1 | 12 | -121846.3 | 489 |
| 1 | 13 | -121841.4 | 489 |
| 1 | 14 | -121837.0 | 489 |
| 1 | 15 | -121832.8 | 489 |
| 1 | 16 | -121828.3 | 489 |
| 1 | 17 | -121823.3 | 489 |
| 1 | 18 | -121819.3 | 489 |
| 1 | 19 | -121816.7 | 489 |
| 1 | 20 | -121814.8 | 489 |
| 2 | 1 | -133150.8 | 3 |
| 2 | 2 | -115312.9 | 3 |
| 2 | 3 | -113704.5 | 3 |
| 2 | 4 | -113636.5 | 3 |
| 2 | 5 | -113621.3 | 3 |
| 2 | 6 | -113611.8 | 3 |
| 2 | 7 | -113604.0 | 3 |
| 2 | 8 | -113593.2 | 3 |
| 2 | 9 | -113586.7 | 3 |
| 2 | 10 | -113580.6 | 3 |
| 2 | 11 | -113575.7 | 3 |
| 2 | 12 | -113568.6 | 3 |
| 2 | 13 | -113552.2 | 3 |
| 2 | 14 | -113539.0 | 3 |
| 2 | 15 | -113536.1 | 3 |
| 2 | 16 | -113535.2 | 3 |
| 2 | 17 | -113534.3 | 3 |
| 2 | 18 | -113533.0 | 3 |
| 2 | 19 | -113531.1 | 3 |
| 2 | 20 | -113529.0 | 3 |

## Coverage

20848 of 20851 audited roots aligned (100.0%). 3 did not:

- `q`: no alignment within 4 letters per sound and 2 sounds per letter.
- `w`: no alignment within 4 letters per sound and 2 sounds per letter.
- `x`: no alignment within 4 letters per sound and 2 sounds per letter.

## Checks on the alignment

### The 30 most frequent letter groups for 10 sounds

Single-sound pairs only. Letter groups that also spell a neighbouring sound are in the open question on spanning groups.

- **/k/**, 6770 pairs, 24 letter groups: `c` 4549 (abacus), `k` 837 (aardvark), `ck` 495 (aback), `q` 243 (adequacy), `ch` 234 (achene), `ke` 154 (airstrike), `cal` 98 (academically), `cc` 59 (acclaim), `que` 30 (antique), `qu` 21 (bouquet), `x` 18 (deluxe), `lk` 7 (folk), `che` 6 (ache), `kh` 5 (ankh), `g` 3 (angst), `cch` 2 (bacchanal), `cqu` 2 (lacquer), `ikh` 1 (sheikh), `iqu` 1 (daiquiri), `ki` 1 (sukiyaki), `kk` 1 (markka), `qua` 1 (quay), `quet` 1 (etiquette), `ulk` 1 (caulk).
- **/s/**, 7590 pairs, 20 letter groups: `s` 5406 (abacus), `c` 803 (absorbency), `ce` 494 (abeyance), `ss` 461 (abscess), `se` 228 (abstruse), `sc` 93 (abscess), `ps` 29 (psalm), `z` 26 (blitz), `st` 25 (apostle), `sse` 6 (crevasse), `sce` 5 (acquiesce), `ous` 3 (luscious), `pse` 3 (pseudo), `ise` 2 (porpoise), `ds` 1 (windswept), `dso` 1 (handsome), `e` 1 (deluxe), `mps` 1 (palimpsest), `nsie` 1 (monsieur), `tc` 1 (bankruptcy).
- **/ʃ/**, 2007 pairs, 23 letter groups: `ti` 1032 (abbreviation), `sh` 638 (abash), `ci` 110 (acacia), `ssi` 51 (accession), `ch` 44 (brochure), `si` 20 (apprehension), `sch` 18 (borscht), `ss` 18 (assurance), `c` 15 (aficionado), `ce` 12 (cetacean), `s` 12 (censure), `che` 11 (brioche), `sc` 7 (cognoscenti), `sci` 6 (conscience), `shi` 4 (cushion), `she` 2 (sheikdom), `chi` 1 (marchioness), `chsi` 1 (fuchsias), `cial` 1 (especially), `seo` 1 (nauseous), `t` 1 (unstructured), `tio` 1 (emotionally), `x` 1 (xi).
- **/i:/**, 5115 pairs, 28 letter groups: `y` 2245 (ability), `i` 983 (abbreviate), `e` 896 (abalone), `ee` 387 (abductee), `ea` 353 (agleam), `ie` 194 (achieve), `ey` 8 (abbey), `ley` 7 (alley), `ae` 6 (aegis), `eo` 6 (congresspeople), `key` 6 (dickey), `hae` 3 (archaeological), `oe` 3 (amoeba), `a` 2 (bologna), `chi` 2 (gnocchi), `eh` 2 (vehemence), `eip` 1 (receipt), `ies` 1 (hysterectomies), `ill` 1 (tortilla), `is` 1 (debris), `it` 1 (esprit), `lis` 1 (challis), `ree` 1 (backstreet), `say` 1 (assay), `sis` 1 (chassis), `ucci` 1 (fettuccine), `uis` 1 (marquis), `zi` 1 (palazzi).
- **/eɪ/**, 2864 pairs, 21 letter groups: `a` 2263 (abate), `ai` 258 (abstain), `ay` 208 (airway), `e` 36 (andante), `eigh` 26 (airfreight), `et` 20 (ballet), `ey` 19 (abeyance), `ei` 13 (beige), `aigh` 5 (straight), `ae` 3 (brae), `eig` 3 (deign), `aig` 1 (campaign), `ait` 1 (parfait), `ate` 1 (reiterates), `ee` 1 (toupee), `eh` 1 (tabbouleh), `er` 1 (dossier), `es` 1 (demesne), `fete` 1 (buffeted), `gae` 1 (reggae), `raig` 1 (arraign).
- **/ə/**, 11303 pairs, 30 letter groups: `a` 3792 (a), `o` 2910 (abandon), `i` 1810 (abdicate), `e` 1778 (abdomen), `u` 622 (abacus), `ou` 272 (adulterous), `y` 50 (acetylene), `ai` 18 (bargain), `ah` 9 (cheetah), `io` 4 (complexion), `ui` 4 (biscuit), `eig` 3 (foreign), `er` 3 (caterpillar), `ia` 3 (parliament), `iou` 3 (anxious), `te` 3 (often), `eau` 2 (bureaucrat), `ha` 2 (graham), `hi` 2 (exhibition), `l` 2 (ophthalmologist), `lah` 2 (ayatollah), `anc` 1 (blancmange), `ho` 1 (silhouette), `nais` 1 (reconnaissance), `nois` 1 (connoisseur), `oh` 1 (matzoh), `rou` 1 (torturous), `t` 1 (rustlers), `tal` 1 (developmentally), `yah` 1 (aliyah).
- **/ɪ/**, 7810 pairs, 20 letter groups: `i` 6108 (abdication), `e` 1283 (accented), `y` 245 (abysmal), `a` 78 (acreage), `ea` 44 (appear), `o` 15 (chairwomen), `us` 8 (agribusiness), `ee` 5 (career), `ou` 5 (cretaceous), `eo` 4 (luncheonette), `hy` 3 (rhythm), `in` 3 (indefeasible), `cis` 2 (rescission), `cen` 1 (preadolescence), `em` 1 (disembody), `ie` 1 (variegate), `rha` 1 (hemorrhage), `su` 1 (missus), `u` 1 (busy), `yn` 1 (synapse).
- **/t/**, 9442 pairs, 10 letter groups: `t` 8358 (abattoir), `te` 808 (abate), `tt` 241 (acquittal), `tte` 21 (anisette), `pt` 3 (comptroller), `ta` 3 (complementary), `z` 3 (mozzarella), `ed` 2 (accursed), `fed` 2 (miffed), `eid` 1 (apartheid).
- **/ɚ/**, 4122 pairs, 38 letter groups: `er` 2202 (abuser), `or` 649 (abductor), `ur` 355 (absurd), `ar` 329 (afterward), `ir` 166 (admirable), `ure` 118 (acupuncture), `re` 92 (acquire), `urr` 40 (blurry), `r` 38 (acquirer), `ear` 23 (earl), `our` 21 (adjourn), `err` 14 (aberration), `orr` 13 (corral), `yr` 13 (labyrinth), `arr` 9 (arrange), `ro` 5 (andiron), `aer` 3 (aerobics), `aur` 3 (aurora), `her` 3 (herb), `irr` 3 (shirr), `orrh` 3 (gonorrhea), `arrh` 2 (arrhythmia), `char` 2 (saccharin), `ore` 2 (mentored), `a` 1 (sarcoma), `awr` 1 (awry), `ern` 1 (government), `irrh` 1 (cirrhosis), `oar` 1 (starboard), `olo` 1 (colonel).
- **/aɪ/**, 2072 pairs, 22 letter groups: `i` 1493 (abide), `y` 366 (acidify), `igh` 116 (airtight), `ie` 21 (belie), `eye` 19 (buckeye), `ig` 11 (align), `ay` 8 (ayatollah), `ye` 7 (bye), `ai` 6 (bonsai), `ei` 4 (eigenvalue), `ia` 3 (diamond), `is` 3 (island), `uy` 3 (buy), `a` 2 (naive), `nih` 2 (annihilate), `oy` 2 (coyote), `ae` 1 (maestro), `ais` 1 (aisle), `aye` 1 (aye), `h` 1 (apartheid), `ic` 1 (indict), `ioc` 1 (dioceses).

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
4500. `countermeasure`: c=k · ou=aʊ · n=n · t=t · er=ɚ · m=m · e=ɛ · as=ʒ · ure=ɚ
5000. `debate`: d=d · e=ə · b=b · a=eɪ · te=t
5500. `diaphragm`: d=d · i=aɪ · a=ə · ph=f · r=r · ag=æ · m=m
6000. `drive`: d=d · r=r · i=aɪ · ve=v
6500. `endeavor`: e=ɪ · n=n · d=d · ea=ɛ · v=v · or=ɚ
7000. `expeditious`: e=ɛ · x=k s · p=p · e=ə · d=d · i=ɪ · ti=ʃ · ou=ə · s=s
7500. `fist`: f=f · i=ɪ · s=s · t=t
8000. `funnel`: f=f · u=ʌ · nn=n · e=ə · l=l
8500. `grandchild`: g=g · r=r · a=æ · n=n · d=d · ch=tʃ · i=aɪ · l=l · d=d
9000. `heartbroken`: he=h · a=ɑ · r=r · t=t · b=b · r=r · o=əʊ · k=k · e=ə · n=n
9500. `hussy`: h=h · u=ʌ · ss=s · y=i:
10000. `iniquity`: i=ɪ · n=n · i=ɪ · q=k · u=w · i=ɪ · t=t · y=i:
10500. `joust`: j=dʒ · ou=aʊ · s=s · t=t
11000. `lessor`: l=l · e=ɛ · ss=s · or=ɚ
11500. `male`: m=m · a=eɪ · le=l
12000. `microscopically`: m=m · i=aɪ · c=k · r=r · o=ə · s=s · c=k · o=ɑ · p=p · i=ɪ · cal=k · l=l · y=i:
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

Rarest first; ties by letters, then sounds.

| Pair | Kind | Roots | Examples |
| --- | --- | ---: | --- |
| `a`=/aɪ/ | group | 2 | naive, oxidative |
| `a`=/i:/ | group | 2 | bologna, picayune |
| `a`=/i: æ/ | span | 2 | confidentiality, partiality |
| `a`=/i: ə/ | span | 2 | dementia, minutia |
| `ach`=/ɑ/ | group | 2 | yacht, yachtsman |
| `ag`=/æ/ | group | 2 | diaphragm, intaglio |
| `ah`=/æ/ | group | 2 | dahlia, pah |
| `arrh`=/ɚ/ | group | 2 | arrhythmia, diarrhea |
| `aso`=/z/ | group | 2 | unreasonable, unreasoning |
| `au`=/æ/ | group | 2 | aunt, auntie |
| `cch`=/k/ | group | 2 | bacchanal, bacchanalia |
| `char`=/ɚ/ | group | 2 | saccharin, saccharine |
| `chi`=/i:/ | group | 2 | gnocchi, zucchini |
| `cis`=/ɪ/ | group | 2 | rescission, scissor |
| `com`=/ɑ/ | group | 2 | accommodate, accommodation |
| `cqu`=/k/ | group | 2 | lacquer, racquetball |
| `d`=/i: dʒ/ | span | 2 | procedural, procedure |
| `di`=/dʒ/ | group | 2 | cordial, soldier |
| `eau`=/ə/ | group | 2 | bureaucrat, bureaucratic |
| `ed`=/t/ | group | 2 | accursed, hoofed |
| `egu`=/g/ | group | 2 | lifeguard, safeguard |
| `eh`=/i:/ | group | 2 | vehemence, vehement |
| `f`=/f j/ | span | 2 | curfew, few |
| `f`=/v/ | group | 2 | of, thereof |
| `fed`=/t/ | group | 2 | miffed, understaffed |
| `g`=/n/ | group | 2 | lasagna, monsignor |
| `g`=/ʒ/ | group | 2 | adagio, regime |
| `ge`=/g/ | group | 2 | geyser, renege |
| `ge`=/u dʒ/ | swap | 2 | deluge, refuge |
| `ge`=/ə dʒ/ | swap | 2 | knowledge, mortgage |

### Agreement with the hand-set grapheme inventory

The aligner never reads `src/elements/graphemes/`. This compares its single-sound pairs with that inventory afterwards.

122142 of 133073 single-sound pair tokens (91.8%) are a sound and letter group the inventory lists. 454 distinct pairs are not listed. The 25 most frequent:

- `e`=/ɪ/: 1283 (accented, adhere, adherence)
- `i`=/i:/: 983 (abbreviate, abbreviation, academia)
- `te`=/t/: 808 (abate, abbreviate, abdicate)
- `ll`=/l/: 577 (actually, allay, allegation)
- `ss`=/s/: 461 (abscess, abyss, access)
- `ne`=/n/: 428 (acetone, acetylene, achene)
- `a`=/ɛ/: 333 (actuary, agrarian, airfare)
- `re`=/r/: 320 (adhere, admire, adore)
- `u`=/w/: 305 (adequacy, adequate, anguish)
- `de`=/d/: 267 (abide, abrade, accede)
- `tt`=/t/: 241 (acquittal, admittance, admittedly)
- `t`=/tʃ/: 229 (accentuate, actual, actuality)
- `ff`=/f/: 202 (affable, affably, affair)
- `le`=/l/: 193 (aisle, ale, alehouse)
- `me`=/m/: 178 (academe, adventuresome, aerodrome)
- `pp`=/p/: 165 (appall, apparatchik, apparatus)
- `ke`=/k/: 154 (airstrike, alike, apelike)
- `mm`=/m/: 151 (ammeter, ammo, ammonia)
- `se`=/z/: 145 (accuse, advertise, advertisement)
- `nn`=/n/: 136 (annals, anneal, annelid)
- `rr`=/r/: 133 (aberrant, abhorrence, abhorrent)
- `a`=/ɔ/: 131 (albeit, alder, alderman)
- `u`=/j/: 108 (ague, ambiguous, argue)
- `cal`=/k/: 98 (academically, acoustically, aerobically)
- `ai`=/ɛ/: 94 (affair, aforesaid, again)

## Open question: letter groups that span sounds

1898 of 20848 aligned roots (9.1%) have at least one pair that covers two sounds, 1961 such pairs in all: 1306 where one letter spells two sounds and 655 where two letters spell two sounds in reverse order.

`qu` for /k w/: 0 pairs join it into one group; 242 times `q`=/k/ is followed by a pair that spells /w/ with `u`.

| Pair | Kind | Roots | Examples |
| --- | --- | ---: | --- |
| `le`=/ə l/ | swap | 626 | able, abominable, accessible |
| `x`=/k s/ | span | 435 | affix, affixing, ambidextrous |
| `u`=/j u/ | span | 291 | abuse, abuser, abusing |
| `u`=/j ə/ | span | 180 | accumulate, accumulation, accumulator |
| `s`=/z ə/ | span | 119 | absolutism, activism, adventurism |
| `u`=/j ʊ/ | span | 47 | bravura, bureau, bureaucracy |
| `x`=/g z/ | span | 44 | auxiliary, coexist, coexistence |
| `u`=/ə w/ | span | 16 | actual, evacuated, evacuating |
| `a`=/i: eɪ/ | span | 13 | baa, differentiate, differentiation |
| `x`=/k ʃ/ | span | 12 | anxious, bisexual, complexion |
| `l`=/ə l/ | span | 11 | commingling, cyclist, giggly |
| `e`=/ɪ g/ | span | 8 | exhaust, exhaustion, exhibit |
| `m`=/ə m/ | span | 7 | algorithm, algorithmic, atheism |
| `o`=/w ʌ/ | span | 7 | anyone, everyone, once |
| `t`=/u tʃ/ | span | 6 | future, futurism, futurist |
| `d`=/dʒ ə/ | span | 5 | gradualism, graduate, graduating |
| `te`=/ə t/ | swap | 5 | baccalaureate, chocolate, etiquette |
| `s`=/ɛ s/ | span | 4 | ems, ls, s |
| `s`=/ʒ ə/ | span | 4 | casual, casualness, casualty |
| `a`=/i: ɛ/ | span | 3 | beneficiary, fiduciary, judiciary |
| `c`=/k j/ | span | 3 | evacuated, evacuating, evacuation |
| `n`=/n j/ | span | 3 | poignancy, poignant, sinewy |
| `o`=/j ɔ/ | span | 3 | senor, senora, signor |
| `o`=/w ɑ/ | span | 3 | bourgeoisie, coif, vichyssoise |
| `p`=/p j/ | span | 3 | pew, pewter, spew |
| `s`=/u ʒ/ | span | 3 | unusual, usual, usury |
| `te`=/u t/ | swap | 3 | contribute, solute, tribute |
| `z`=/t s/ | span | 3 | palazzi, schizophrenia, zeitgeist |
| `a`=/i: æ/ | span | 2 | confidentiality, partiality |
| `a`=/i: ə/ | span | 2 | dementia, minutia |
| `d`=/i: dʒ/ | span | 2 | procedural, procedure |
| `f`=/f j/ | span | 2 | curfew, few |
| `ge`=/u dʒ/ | swap | 2 | deluge, refuge |
| `ge`=/ə dʒ/ | swap | 2 | knowledge, mortgage |
| `ge`=/ɪ dʒ/ | swap | 2 | acknowledge, encourage |
| `i`=/j ɪ/ | span | 2 | insignificance, insignificant |
| `k`=/u k/ | span | 2 | ukase, ukulele |
| `l`=/ɛ l/ | span | 2 | l, ls |
| `le`=/u l/ | swap | 2 | ovule, tubule |
| `le`=/ɛ l/ | swap | 2 | marveled, quantifiable |
| `n`=/ɑ n/ | span | 2 | gendarme, genre |
| `n`=/ɛ n/ | span | 2 | n, nth |
| `o`=/i: əʊ/ | span | 2 | fellatio, ratio |
| `s`=/ʃ ə/ | span | 2 | sensual, sensuous |
| `t`=/j ɛ/ | span | 2 | lorgnette, vignette |
| `t`=/t i:/ | span | 2 | t, ts |
| `t`=/t ə/ | span | 2 | disgruntling, subtly |
| `te`=/ɪ t/ | swap | 2 | collegiate, inaugurate |
| `u`=/w ə/ | span | 2 | tenuous, unambiguous |
| `x`=/g ʒ/ | span | 2 | luxuriant, luxury |
| `a`=/j æ/ | span | 1 | cognac |
| `a`=/r i:/ | span | 1 | karaoke |
| `a`=/w ə/ | span | 1 | homosexual |
| `a`=/ə j/ | span | 1 | intrauterine |
| `a`=/ɪ eɪ/ | span | 1 | vitiate |
| `b`=/b i:/ | span | 1 | b |
| `c`=/s i:/ | span | 1 | c |
| `d`=/d i:/ | span | 1 | d |
| `d`=/dʒ j/ | span | 1 | modulate |
| `e`=/i: ɛ/ | span | 1 | ems |
| `e`=/w ɛ/ | span | 1 | trowel |
| `e`=/w ɪ/ | span | 1 | queer |
| `e`=/ɚ eɪ/ | span | 1 | lingerie |
| `e`=/ɛ g/ | span | 1 | exhortation |
| `f`=/ɛ f/ | span | 1 | f |
| `g`=/dʒ i:/ | span | 1 | g |
| `g`=/g j/ | span | 1 | gewgaw |
| `g`=/ɪ dʒ/ | span | 1 | acknowledgment |
| `h`=/eɪ tʃ/ | span | 1 | h |
| `h`=/h j/ | span | 1 | hew |
| `i`=/ə n/ | span | 1 | predominately |
| `i`=/ə w/ | span | 1 | genuine |
| `j`=/dʒ eɪ/ | span | 1 | j |
| `k`=/k eɪ/ | span | 1 | k |
| `k`=/k ə/ | span | 1 | twinkly |
| `le`=/ɪ l/ | swap | 1 | vaudeville |
| `m`=/m j/ | span | 1 | mew |
| `m`=/ɛ m/ | span | 1 | m |
| `me`=/i: m/ | swap | 1 | phoneme |
| `me`=/u m/ | swap | 1 | volume |
| `me`=/ə m/ | swap | 1 | handsome |
| `na`=/ə n/ | swap | 1 | predominately |
| `ne`=/i: n/ | swap | 1 | gangrene |
| `ne`=/u n/ | swap | 1 | tribune |
| `ne`=/ə n/ | swap | 1 | genuine |
| `o`=/w aɪ/ | span | 1 | choir |
| `p`=/p i:/ | span | 1 | p |
| `r`=/ɑ r/ | span | 1 | r |
| `r`=/ʌ r/ | span | 1 | conjurer |
| `s`=/i: z/ | span | 1 | ids |
| `s`=/ɑ s/ | span | 1 | croissant |
| `s`=/ɪ z/ | span | 1 | ms |
| `se`=/ə s/ | swap | 1 | archdiocese |
| `t`=/ə tʃ/ | span | 1 | fettuccine |
| `u`=/g ɪ/ | span | 1 | dingus |
| `u`=/i: ə/ | span | 1 | consortium |
| `u`=/ɑ w/ | span | 1 | chihuahua |
| `v`=/v i:/ | span | 1 | v |
| `y`=/w aɪ/ | span | 1 | y |
| `z`=/z i:/ | span | 1 | z |

## Open question: reduced vowels

Cases are single-sound pairs whose sound is the nucleus of an unstressed syllable. An /ə/ also sits inside 994 pairs that span sounds (`le`=/ə l/ 626, `u`=/j ə/ 180, `s`=/z ə/ 119, `u`=/ə w/ 16, `l`=/ə l/ 11, `m`=/ə m/ 7, `d`=/dʒ ə/ 5, `te`=/ə t/ 5, `s`=/ʒ ə/ 4, `a`=/i: ə/ 2, `ge`=/ə dʒ/ 2, `s`=/ʃ ə/ 2, `t`=/t ə/ 2, `u`=/w ə/ 2, `a`=/w ə/ 1, `a`=/ə j/ 1, `i`=/ə n/ 1, `i`=/ə w/ 1, `k`=/k ə/ 1, `me`=/ə m/ 1, `na`=/ə n/ 1, `ne`=/ə n/ 1, `se`=/ə s/ 1, `t`=/ə tʃ/ 1, `u`=/i: ə/ 1), and 3 /ə/ nuclei carry stress, 3 of them in one-syllable roots. Neither is counted below.

### Letter groups for /ə/

11300 cases.

- `a`: 3790 (33.5%)
- `o`: 2910 (25.8%)
- `i`: 1810 (16.0%)
- `e`: 1777 (15.7%)
- `u`: 622 (5.5%)
- `ou`: 272 (2.4%)
- `y`: 50 (0.4%)
- `ai`: 18 (0.2%)
- `ah`: 9 (0.1%)
- `io`: 4 (0.0%)
- `ui`: 4 (0.0%)
- `eig`: 3 (0.0%)
- `er`: 3 (0.0%)
- `ia`: 3 (0.0%)
- `iou`: 3 (0.0%)
- `te`: 3 (0.0%)
- `eau`: 2 (0.0%)
- `ha`: 2 (0.0%)
- `hi`: 2 (0.0%)
- `l`: 2 (0.0%)
- `lah`: 2 (0.0%)
- `anc`: 1 (0.0%)
- `ho`: 1 (0.0%)
- `nais`: 1 (0.0%)
- `nois`: 1 (0.0%)
- `oh`: 1 (0.0%)
- `rou`: 1 (0.0%)
- `t`: 1 (0.0%)
- `tal`: 1 (0.0%)
- `yah`: 1 (0.0%)

### Other unstressed vowels

| Sound | Cases | Letter groups, most frequent first |
| --- | ---: | --- |
| /aɪ/ | 215 | `i` 78.1%, `y` 20.0%, `oy` 0.9%, `eye` 0.5%, `igh` 0.5% |
| /aʊ/ | 14 | `ou` 78.6%, `ow` 14.3%, `au` 7.1% |
| /eɪ/ | 88 | `a` 70.5%, `ay` 12.5%, `e` 6.8%, `ai` 4.5%, `eigh` 2.3%, `ae` 1.1%, `eh` 1.1%, `et` 1.1% |
| /i:/ | 3400 | `y` 63.1%, `i` 22.0%, `e` 10.4%, `ie` 2.9%, `ee` 0.4%, `ea` 0.3%, `ey` 0.2%, `ley` 0.2%, `key` 0.2%, `hae` 0.1% |
| /u/ | 229 | `u` 73.8%, `e` 6.6%, `o` 6.6%, `ou` 4.4%, `oo` 2.6%, `ue` 2.2%, `ew` 1.3%, `w` 0.9%, `heu` 0.4%, `ieu` 0.4% |
| /æ/ | 315 | `a` 99.7%, `an` 0.3% |
| /ɑ/ | 284 | `o` 57.7%, `a` 37.7%, `au` 2.5%, `ah` 0.4%, `al` 0.4%, `aw` 0.4%, `e` 0.4%, `ho` 0.4%, `sar` 0.4% |
| /ɔ/ | 122 | `o` 80.3%, `au` 11.5%, `a` 4.1%, `ou` 1.6%, `al` 0.8%, `aw` 0.8%, `oh` 0.8% |
| /ɔɪ/ | 15 | `oi` 73.3%, `oy` 26.7% |
| /əʊ/ | 620 | `o` 90.6%, `ow` 5.0%, `row` 2.1%, `ough` 0.6%, `oa` 0.3%, `oe` 0.3%, `ot` 0.3%, `aoh` 0.2%, `au` 0.2%, `eau` 0.2% |
| /ɚ/ | 3213 | `er` 56.9%, `or` 17.0%, `ar` 10.1%, `ur` 4.4%, `ure` 3.6%, `re` 2.8%, `ir` 1.5%, `r` 0.9%, `urr` 0.4%, `orr` 0.3% |
| /ɛ/ | 326 | `e` 94.5%, `a` 2.8%, `ae` 1.2%, `ai` 0.9%, `ar` 0.3%, `ea` 0.3% |
| /ɪ/ | 3920 | `i` 66.8%, `e` 29.3%, `a` 2.0%, `y` 1.5%, `o` 0.2%, `ou` 0.1%, `eo` 0.1%, `cen` 0.0%, `em` 0.0%, `ie` 0.0% |
| /ʊ/ | 27 | `u` 44.4%, `eu` 14.8%, `oo` 14.8%, `ou` 11.1%, `o` 7.4%, `hu` 3.7%, `our` 3.7% |

### How well the neighbouring sounds predict the letters

Share of cases whose letter group is the most frequent one for its context. **Held out**: each fold's majorities come from the other nine folds (`foldOf`), and an unseen context backs off to their overall majority. **In sample**: majorities from all cases, an upper bound that rises with the number of contexts. The neighbours are the sounds just before and after the pair in the root, `#` at a word edge. Vowels with at least 100 cases.

| Sound | Cases | No context | Previous sound | Next sound | Both neighbours (in sample) | Contexts (both) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| /ə/ | 11300 | 33.5% | 46.4% | 45.7% | 60.4% (63.1%) | 436 |
| /aɪ/ | 215 | 78.1% | 80.9% | 80.0% | 87.0% (96.3%) | 108 |
| /i:/ | 3400 | 63.1% | 64.4% | 84.2% | 85.3% (89.6%) | 272 |
| /u/ | 229 | 73.8% | 71.2% | 73.8% | 82.5% (94.8%) | 104 |
| /æ/ | 315 | 99.7% | 99.7% | 99.7% | 99.7% (99.7%) | 94 |
| /ɑ/ | 284 | 57.7% | 66.5% | 82.7% | 81.0% (95.4%) | 110 |
| /ɔ/ | 122 | 80.3% | 72.1% | 87.7% | 87.7% (97.5%) | 48 |
| /əʊ/ | 620 | 90.6% | 90.3% | 90.5% | 91.8% (94.5%) | 196 |
| /ɚ/ | 3213 | 56.9% | 62.6% | 58.5% | 68.2% (74.0%) | 430 |
| /ɛ/ | 326 | 94.5% | 93.6% | 94.5% | 95.4% (97.9%) | 81 |
| /ɪ/ | 3920 | 66.8% | 76.9% | 75.0% | 85.6% (88.0%) | 310 |

### /ə/ in its 25 most frequent contexts

| Previous _ next | Cases | Most frequent letter group | Its share | Next two |
| --- | ---: | --- | ---: | --- |
| ʃ _ n | 1076 | `o` | 94.4% | `a` 3.3%, `e` 2.0% |
| m _ n | 427 | `a` | 33.7% | `e` 31.4%, `i` 23.9% |
| k _ n | 332 | `o` | 83.4% | `a` 8.4%, `e` 6.3% |
| k _ l | 229 | `a` | 73.4% | `o` 21.8%, `u` 2.6% |
| t _ n | 214 | `a` | 33.6% | `e` 30.4%, `i` 16.8% |
| l _ t | 166 | `i` | 48.2% | `e` 26.5%, `a` 18.7% |
| r _ n | 154 | `a` | 33.8% | `o` 31.2%, `e` 23.4% |
| l _ dʒ | 148 | `o` | 83.1% | `i` 6.8%, `a` 5.4% |
| s _ n | 143 | `e` | 50.3% | `o` 25.2%, `i` 14.7% |
| r _ s | 140 | `e` | 32.1% | `a` 20.7%, `o` 12.9% |
| k _ m | 139 | `o` | 84.9% | `u` 10.1%, `a` 3.6% |
| d _ n | 136 | `e` | 61.8% | `a` 19.1%, `i` 12.5% |
| n _ l | 130 | `a` | 70.0% | `e` 13.1%, `o` 10.0% |
| l _ n | 126 | `e` | 38.9% | `a` 30.2%, `o` 13.5% |
| r _ t | 126 | `i` | 42.9% | `a` 40.5%, `e` 8.7% |
| i: _ n | 120 | `a` | 54.2% | `e` 26.7%, `o` 19.2% |
| s _ l | 118 | `e` | 25.4% | `i` 22.9%, `o` 22.9% |
| t _ l | 114 | `a` | 55.3% | `i` 23.7%, `e` 12.3% |
| dʒ _ n | 113 | `e` | 64.6% | `i` 15.0%, `o` 13.3% |
| m _ t | 112 | `a` | 50.9% | `e` 30.4%, `i` 17.9% |
| t _ m | 109 | `o` | 32.1% | `i` 29.4%, `a` 14.7% |
| n _ s | 106 | `e` | 30.2% | `i` 22.6%, `ou` 20.8% |
| i: _ l | 102 | `a` | 85.3% | `o` 14.7% |
| s _ b | 102 | `u` | 44.1% | `i` 39.2%, `a` 10.8% |
| n _ t | 93 | `a` | 34.4% | `e` 26.9%, `i` 24.7% |
