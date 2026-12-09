# Odd spots on dictionary roots, trigram, held out by word family (replicate 0)

20851 roots; the trigram spells 12443 wrong (59.7%).
The dictionary's own spellings: D1 odd 1283 (6.2%) with families held out, 581 (2.8%) with the scorer's spelling folds; D2 odd 5859 (28.1%) with families held out.

### trigram D1, wrong and odd

932 of 20851 roots odd (4.5%), 1111 odd spots. Of these, 358 are roots whose own dictionary spelling is odd too.

| Cause | Spots | Share of spots | Roots (first cause) | Share of odd roots | Roots with any | First-cause roots whose control is odd too |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| aligner error pair | 38 | 3.4% | 30 | 3.2% | 30 | 10 (33.3%) |
| odd group inside one pair | 0 | 0.0% | 0 | 0.0% | 0 | 0 (–) |
| one back: pair never before this sound (forced) | 290 | 26.1% | 269 | 28.9% | 269 | 89 (33.1%) |
| one back: unseen pair drawn over seen ones | 65 | 5.9% | 56 | 6.0% | 59 | 18 (32.1%) |
| two back: history never seen | 147 | 13.2% | 50 | 5.4% | 147 | 22 (44.0%) |
| two back: history seen, never before this sound (forced) | 513 | 46.2% | 476 | 51.1% | 490 | 206 (43.3%) |
| two back: unseen pair drawn over seen ones | 58 | 5.2% | 51 | 5.5% | 58 | 13 (25.5%) |
| needs three pairs back (longer than the chain reads) | 0 | 0.0% | 0 | 0.0% | 0 | 0 (–) |
| seen in context, rare anyway | 0 | 0.0% | 0 | 0.0% | 0 | 0 (–) |

Attributes of all odd spots:

- pairs spanned (root edges count as one): 3 tokens 835 (75.2%), 2 tokens 276 (24.8%)
- level the last pair's draw was seen at: one pair back only 739 (66.5%), neither 369 (33.2%), first pair (one pair back at most) 3 (0.3%)
- two-pair history of that draw: seen 948 (85.3%), never seen or none 163 (14.7%)
- smallest table count among its pairs: ≥100 760 (68.4%), 10–99 235 (21.2%), <10 116 (10.4%)
- a two-sound pair among its pairs: no 1015 (91.4%), yes 96 (8.6%)
- a silent-letter group among its pairs: no 961 (86.5%), yes 150 (13.5%)
- a pair mostly from known-misaligned roots: no 1073 (96.6%), yes 38 (3.4%)
- position: syllable boundary 577 (51.9%), inside a syllable 453 (40.8%), end 52 (4.7%), start 29 (2.6%)

Backoff spots (the five one-back and two-back causes): smallest pair count, silent letters, position, and for a seen history its count c(h) and types T(h), whose share T/(c+T) goes to backoff:

- 10–99: 217 (20.2%), ≥100: 760 (70.8%), <10: 96 (8.9%)
- no silent: 951 (88.6%), silent: 122 (11.4%)
- inside a syllable: 428 (39.9%), syllable boundary: 567 (52.8%), end: 50 (4.7%), start: 28 (2.6%)
- seen histories: c(h) 3–5: 124, c(h) 6–20: 269, c(h) > 20: 358, c(h) ≤ 2: 163; median backoff share T/(c+T) 0.31

First 10 odd roots of each first cause, in seed order:

**aligner error pair**

| Seed | Sounds | Spelling | Odd spot | Pairs (# = root edge) | Last draw seen | History | Pair counts | Drawn p |
| --- | --- | --- | --- | --- | --- | --- | --- | ---: |
| coordinated | /k əʊ ɔ r d ə n eɪ t ɪ d/ | coaordinated | `oao` (inside a syllable) | o=/əʊ/ · a=/ɔ/ · or=/r/ | one back | – | min 8, bad or=/r/, silent | 0.469 |
| exquisite | /ɛ k s k w ə z ə t/ | excquisite | `xcq` (inside a syllable) | x=/k s/ · c=/k/ · qu=/w/ | one back | c=25 T=9 | min 15, bad qu=/w/, two-sound | 0.972 |
| exquisitely | /ɛ k s k w ɪ z ɪ t l i:/ | excquisitley | `xcq` (inside a syllable) | x=/k s/ · c=/k/ · qu=/w/ | one back | c=25 T=9 | min 15, bad qu=/w/, two-sound | 0.920 |
| hubris | /h j u b r ə s/ | heubrus | `eub` (syllable boundary) | e=/j/ · u=/u/ · b=/b/ | one back | c=20 T=10 | min 29, bad e=/j/, silent | 0.999 |
| yea | /j eɪ/ | yt | `yt$` (end) | y=/j/ · t=/eɪ/ · # | one back | – | min 18, bad t=/eɪ/, silent | end |
| percussive | /p ɚ k ʌ s ə v/ | percustve | `stv` (inside a syllable) | s=/s/ · t=/ə/ · ve=/v/ | neither | c=14 T=2 | min 16, bad t=/ə/, silent | 0.963 |
| soliloquize | /s ə l ɪ l ə k w aɪ z/ | salillicquise | `icq` (inside a syllable) | i=/ə/ · c=/k/ · qu=/w/ | one back | c=145 T=17 | min 15, bad qu=/w/ | 0.970 |
| breakage | /b r eɪ k ɪ dʒ/ | breakiage | `kia` (inside a syllable) | k=/k/ · i=/ɪ/ · age=/dʒ/ | one back | c=92 T=20 | min 5, bad age=/dʒ/, silent | 0.409 |
| cue | /k j u/ | quew | `uew` (inside a syllable) | qu=/k/ · e=/j/ · w=/u/ | one back | c=1 T=1 | min 4, bad e=/j/, silent | 0.099 |
| hourly | /aʊ r l i:/ | hrley | `^hr` (start) | # · h=/aʊ/ · r=/r/ | neither | c=2 T=1 | min 2, bad h=/aʊ/, silent | 0.928 |

**one back: pair never before this sound (forced)**

| Seed | Sounds | Spelling | Odd spot | Pairs (# = root edge) | Last draw seen | History | Pair counts | Drawn p |
| --- | --- | --- | --- | --- | --- | --- | --- | ---: |
| acme | /æ k m i:/ | accmme | `ccm` (syllable boundary) | cc=/k/ · mm=/m/ | neither | c=9 T=7 | min 71 | 0.189 |
| agitprop | /æ dʒ ə t p r ɔ p/ | ageattprawp | `ttp` (syllable boundary) | tt=/t/ · p=/p/ | neither | c=25 T=8 | min 226 | 0.991 |
| algebraic | /æ l dʒ ə b r eɪ ɪ k/ | algiabraeic | `aei` (syllable boundary) | ae=/eɪ/ · i=/ɪ/ | neither | c=1 T=1 | min 3 | 0.994 |
| aureus | /ɔ r ɛ ə s/ | oreais | `eai` (syllable boundary) | ea=/ɛ/ · i=/ə/ | neither | c=40 T=8 | min 185 | 0.165 |
| blotch | /b l ɑ t tʃ/ | blottch | `ttc` (inside a syllable) | tt=/t/ · ch=/tʃ/ | neither | c=29 T=10 | min 226 | 0.652 |
| boycott | /b ɔɪ k ɑ t/ | buoycot | `oyc` (syllable boundary) | uoy=/ɔɪ/ · c=/k/ | neither | c=3 T=2 | min 3 | 0.703 |
| brochure | /b r əʊ ʃ ʊ r/ | brocheoor | `eoo` (inside a syllable) | che=/ʃ/ · oo=/ʊ/ | neither | c=3 T=3 | min 15, silent | 0.182 |
| comptroller | /k ə m t r əʊ l ɚ/ | commtroller | `mmt` (syllable boundary) | mm=/m/ · t=/t/ | neither | c=31 T=7 | min 157 | 0.995 |
| custodian | /k ə s t əʊ d i: ə n/ | khustodion | `khu` (inside a syllable) | kh=/k/ · u=/ə/ | neither | c=3 T=2 | min 6 | 0.096 |
| desktop | /d ɛ s k t ɑ p/ | desqutop | `qut` (syllable boundary) | qu=/k/ · t=/t/ | neither | c=3 T=2 | min 18 | 0.997 |

**one back: unseen pair drawn over seen ones**

| Seed | Sounds | Spelling | Odd spot | Pairs (# = root edge) | Last draw seen | History | Pair counts | Drawn p |
| --- | --- | --- | --- | --- | --- | --- | --- | ---: |
| ballcock | /b ɔ l k ɑ k/ | ballkhak | `llk` (syllable boundary) | ll=/l/ · kh=/k/ | neither | c=66 T=13 | min 6 | 0.010 |
| cockney | /k ɑ k n i:/ | khaknny | `knn` (syllable boundary) | k=/k/ · nn=/n/ | neither | c=4 T=2 | min 136 | 0.177 |
| coordinating | /k əʊ ɔ r d ə n eɪ t ɪ ŋ/ | cooardinating | `ooa` (syllable boundary) | o=/əʊ/ · oa=/ɔ/ | neither | c=108 T=36 | min 54 | 0.181 |
| coordination | /k əʊ ɔ r d ə n eɪ ʃ ə n/ | cooardination | `ooa` (syllable boundary) | o=/əʊ/ · oa=/ɔ/ | neither | c=108 T=36 | min 54 | 0.181 |
| speechwriter | /s p i: tʃ r aɪ t ɚ/ | speachwriter | `hwr` (syllable boundary) | ch=/tʃ/ · wr=/r/ | neither | c=15 T=6 | min 45, silent | 0.449 |
| banshee | /b æ n ʃ i:/ | banciy | `ciy` (inside a syllable) | ci=/ʃ/ · y=/i:/ | neither | c=2 T=1 | min 113, silent | 0.731 |
| fidget | /f ɪ dʒ ɪ t/ | figiit | `gii` (inside a syllable) | gi=/dʒ/ · i=/ɪ/ | neither | c=6 T=3 | min 21, silent | 0.005 |
| manufacturing | /m æ n j ə f æ k tʃ ɚ ɪ ŋ/ | manyefacturing | `nye` (inside a syllable) | n=/n/ · y=/j/ · e=/ə/ | neither | c=3 T=3 | min 86 | 0.096 |
| overpowering | /əʊ v ɚ p aʊ r ɪ ŋ/ | overpowrring | `wrr` (syllable boundary) | ow=/aʊ/ · rr=/r/ | neither | c=14 T=3 | min 156 | 0.034 |
| peyote | /p ɪ j ɔ t i:/ | piyoty | `iyo` (inside a syllable) | i=/ɪ/ · y=/j/ · o=/ɔ/ | neither | c=1 T=1 | min 86 | 0.236 |

**two back: history never seen**

| Seed | Sounds | Spelling | Odd spot | Pairs (# = root edge) | Last draw seen | History | Pair counts | Drawn p |
| --- | --- | --- | --- | --- | --- | --- | --- | ---: |
| boyfriend | /b ɔɪ f r ɛ n d/ | buoyfriend | `yfr` (inside a syllable) | uoy=/ɔɪ/ · f=/f/ · r=/r/ | one back | – | min 3 | 1.000 |
| physio | /f ɪ z i: əʊ/ | fizzio | `zio` (syllable boundary) | zz=/z/ · i=/i:/ · o=/əʊ/ | one back | – | min 37 | 0.997 |
| plagiarize | /p l eɪ dʒ ɚ aɪ z/ | pleajorize | `eaj` (syllable boundary) | le=/l/ · a=/eɪ/ · j=/dʒ/ | one back | – | min 194, silent | 0.987 |
| reeducation | /r i: ɛ d j ə k eɪ ʃ ə n/ | reedyication | `yic` (syllable boundary) | y=/j/ · i=/ə/ · c=/k/ | one back | – | min 86 | 0.985 |
| yum | /j ʌ m/ | yom | `yom` (inside a syllable) | y=/j/ · o=/ʌ/ · m=/m/ | one back | – | min 86 | 0.226 |
| bourgeoisie | /b ʊ r ʒ w ɑ z i:/ | bourgeoisey | `eoi` (inside a syllable) | ge=/ʒ/ · o=/w/ · i=/ɑ/ | one back | – | min 1, silent | 0.999 |
| hitchhike | /h ɪ tʃ h aɪ k/ | hitschhike | `hhi` (inside a syllable) | tsch=/tʃ/ · h=/h/ · i=/aɪ/ | one back | – | min 2 | 0.812 |
| method | /m ɛ θ ə d/ | methyd | `yd$` (end) | y=/ə/ · d=/d/ · # | one back | – | min 39 | end |
| sludgy | /s l ʌ dʒ i:/ | slougy | `ugy` (inside a syllable) | ou=/ʌ/ · g=/dʒ/ · y=/i:/ | one back | – | min 30 | 0.937 |
| azalea | /ə z eɪ l j ə/ | izalia | `^iz` (start) | # · i=/ə/ · z=/z/ | one back | – | min 209 | 0.985 |

**two back: history seen, never before this sound (forced)**

| Seed | Sounds | Spelling | Odd spot | Pairs (# = root edge) | Last draw seen | History | Pair counts | Drawn p |
| --- | --- | --- | --- | --- | --- | --- | --- | ---: |
| academy | /ə k æ d ə m i:/ | occadymy | `ymy` (inside a syllable) | y=/ə/ · m=/m/ · y=/i:/ | one back | c=5 T=4 | min 42 | 0.752 |
| algebraically | /æ l dʒ ə b r eɪ ɪ k l i:/ | algibrayically | `yic` (syllable boundary) | ay=/eɪ/ · i=/ɪ/ · c=/k/ | one back | c=3 T=2 | min 183 | 1.000 |
| anthologist | /æ n θ ɔ l ə g ɪ s t/ | anthologyst | `gys` (inside a syllable) | g=/g/ · y=/ɪ/ · s=/s/ | one back | c=1 T=1 | min 209 | 0.999 |
| archivist | /ɑ r k ə v ɪ s t/ | arkavist | `kav` (syllable boundary) | k=/k/ · a=/ə/ · v=/v/ | one back | c=30 T=11 | min 725 | 1.000 |
| bobsled | /b ɑ b s l ɛ d/ | bobslead | `bsl` (inside a syllable) | b=/b/ · s=/s/ · l=/l/ | one back | c=70 T=15 | min 2793 | 0.993 |
| bridegroom | /b r aɪ d g r u m/ | bridgroom | `dgr` (inside a syllable) | d=/d/ · g=/g/ · r=/r/ | one back | c=3 T=3 | min 1473 | 1.000 |
| buyout | /b aɪ aʊ t/ | byout | `byo` (syllable boundary) | b=/b/ · y=/aɪ/ · ou=/aʊ/ | one back | c=20 T=6 | min 296 | 0.999 |
| cagey | /k eɪ dʒ i:/ | kagy | `agy` (inside a syllable) | a=/eɪ/ · g=/dʒ/ · y=/i:/ | one back | c=3 T=2 | min 536 | 0.962 |
| cataclysmic | /k æ t ə k l ɪ z m ɪ k/ | caticlizmic | `zmi` (inside a syllable) | z=/z/ · m=/m/ · i=/ɪ/ | one back | c=1 T=1 | min 204 | 0.999 |
| date | /d eɪ t/ | dayt | `yt$` (end) | ay=/eɪ/ · t=/t/ · # | one back | c=1 T=1 | min 183 | end |

**two back: unseen pair drawn over seen ones**

| Seed | Sounds | Spelling | Odd spot | Pairs (# = root edge) | Last draw seen | History | Pair counts | Drawn p |
| --- | --- | --- | --- | --- | --- | --- | --- | ---: |
| algae | /æ l dʒ i:/ | algy | `lgy` (inside a syllable) | l=/l/ · g=/dʒ/ · y=/i:/ | one back | c=2 T=2 | min 536 | 0.931 |
| create | /k r i: eɪ t/ | kreate | `kre` (inside a syllable) | k=/k/ · r=/r/ · e=/i:/ | one back | c=15 T=8 | min 725 | 0.168 |
| creator | /k r i: eɪ t ɚ/ | kreator | `kre` (inside a syllable) | k=/k/ · r=/r/ · e=/i:/ | one back | c=15 T=8 | min 725 | 0.113 |
| okay | /əʊ k eɪ/ | oquet | `^oq` (start) | # · o=/əʊ/ · que=/k/ | one back | c=69 T=14 | min 28, silent | 0.924 |
| phi | /f aɪ/ | fy | `^fy` (start) | # · f=/f/ · y=/aɪ/ | one back | c=803 T=59 | min 338 | 0.954 |
| razzmatazz | /r æ z m ə t æ z/ | rasmatazz | `taz` (inside a syllable) | t=/t/ · a=/æ/ · zz=/z/ | one back | c=205 T=33 | min 37 | 0.061 |
| ruby | /r u b i:/ | rewby | `wby` (inside a syllable) | ew=/u/ · b=/b/ · y=/i:/ | one back | c=4 T=4 | min 85 | 0.033 |
| selfie | /s ɛ l f i:/ | celfy | `lfy` (inside a syllable) | l=/l/ · f=/f/ · y=/i:/ | one back | c=34 T=14 | min 1636 | 0.320 |
| taxi | /t æ k s i:/ | tacksy | `ksy` (inside a syllable) | ck=/k/ · s=/s/ · y=/i:/ | one back | c=22 T=11 | min 433 | 0.424 |
| wee | /w i:/ | wy | `^wy` (start) | # · w=/w/ · y=/i:/ | one back | c=352 T=38 | min 751 | 0.041 |

### trigram D2, wrong and odd

4194 of 20851 roots odd (20.1%), 7230 odd spots. Of these, 2491 are roots whose own dictionary spelling is odd too.

| Cause | Spots | Share of spots | Roots (first cause) | Share of odd roots | Roots with any | First-cause roots whose control is odd too |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| aligner error pair | 179 | 2.5% | 106 | 2.5% | 106 | 63 (59.4%) |
| odd group inside one pair | 0 | 0.0% | 0 | 0.0% | 0 | 0 (–) |
| one back: pair never before this sound (forced) | 530 | 7.3% | 448 | 10.7% | 451 | 284 (63.4%) |
| one back: unseen pair drawn over seen ones | 129 | 1.8% | 96 | 2.3% | 102 | 51 (53.1%) |
| two back: history never seen | 559 | 7.7% | 89 | 2.1% | 503 | 56 (62.9%) |
| two back: history seen, never before this sound (forced) | 2320 | 32.1% | 1749 | 41.7% | 1818 | 1096 (62.7%) |
| two back: unseen pair drawn over seen ones | 465 | 6.4% | 305 | 7.3% | 408 | 155 (50.8%) |
| needs three pairs back (longer than the chain reads) | 3048 | 42.2% | 1401 | 33.4% | 2520 | 786 (56.1%) |
| seen in context, rare anyway | 0 | 0.0% | 0 | 0.0% | 0 | 0 (–) |

Attributes of all odd spots:

- pairs spanned (root edges count as one): 4 tokens 4799 (66.4%), 3 tokens 2258 (31.2%), 2 tokens 173 (2.4%)
- level the last pair's draw was seen at: one pair back only 3450 (47.7%), two pairs back 3083 (42.6%), neither 697 (9.6%)
- two-pair history of that draw: seen 6622 (91.6%), never seen or none 608 (8.4%)
- smallest table count among its pairs: ≥100 5349 (74.0%), 10–99 1364 (18.9%), <10 517 (7.2%)
- a two-sound pair among its pairs: no 6738 (93.2%), yes 492 (6.8%)
- a silent-letter group among its pairs: no 6140 (84.9%), yes 1090 (15.1%)
- a pair mostly from known-misaligned roots: no 7051 (97.5%), yes 179 (2.5%)
- position: inside a syllable 4023 (55.6%), syllable boundary 2333 (32.3%), start 446 (6.2%), end 428 (5.9%)

Backoff spots (the five one-back and two-back causes): smallest pair count, silent letters, position, and for a seen history its count c(h) and types T(h), whose share T/(c+T) goes to backoff:

- ≥100: 2702 (67.5%), 10–99: 933 (23.3%), <10: 368 (9.2%)
- no silent: 3336 (83.3%), silent: 667 (16.7%)
- inside a syllable: 2061 (51.5%), syllable boundary: 1479 (36.9%), start: 277 (6.9%), end: 186 (4.6%)
- seen histories: c(h) 6–20: 949, c(h) 3–5: 472, c(h) > 20: 1357, c(h) ≤ 2: 646; median backoff share T/(c+T) 0.32

First 10 odd roots of each first cause, in seed order:

**aligner error pair**

| Seed | Sounds | Spelling | Odd spot | Pairs (# = root edge) | Last draw seen | History | Pair counts | Drawn p |
| --- | --- | --- | --- | --- | --- | --- | --- | ---: |
| calumet | /k æ l j ə m ɛ t/ | caluamet | `luam` (syllable boundary) | l=/l/ · u=/j/ · a=/ə/ · m=/m/ | one back | c=1 T=1 | min 11, bad u=/j/, silent | 0.978 |
| coordinated | /k əʊ ɔ r d ə n eɪ t ɪ d/ | coaordinated | `coao` (inside a syllable) | c=/k/ · o=/əʊ/ · a=/ɔ/ · or=/r/ | one back | – | min 8, bad or=/r/, silent | 0.469 |
| elsewhere | /ɛ l s w ɛ r/ | elseware | `lsew` (inside a syllable) | l=/l/ · s=/s/ · ew=/w/ | one back | c=30 T=14 | min 35, bad ew=/w/, silent | 0.337 |
| exquisite | /ɛ k s k w ə z ə t/ | excquisite | `excq` (inside a syllable) | e=/ɛ/ · x=/k s/ · c=/k/ · qu=/w/ | one back | c=25 T=9 | min 15, bad qu=/w/, two-sound | 0.972 |
| exquisitely | /ɛ k s k w ɪ z ɪ t l i:/ | excquisitley | `excq` (inside a syllable) | e=/ɛ/ · x=/k s/ · c=/k/ · qu=/w/ | one back | c=25 T=9 | min 15, bad qu=/w/, two-sound | 0.920 |
| fuselage | /f j u s ə l ɑ dʒ/ | fuesolodge | `fues` (syllable boundary) | f=/f j/ · ue=/u/ · s=/s/ | one back | c=1 T=1 | min 3, bad f=/f j/, two-sound | 0.998 |
| kielbasa | /k i: l b ɑ s ə/ | keelbost | `bost` (inside a syllable) | b=/b/ · o=/ɑ/ · s=/s/ · t=/ə/ | two back | c=58 T=15 | min 17, bad t=/ə/, silent | 0.175 |
| oscillation | /ɑ s ə l eɪ ʃ ə n/ | auscellation | `ausc` (inside a syllable) | au=/ɑ/ · s=/s/ · ce=/ə/ | one back | c=2 T=2 | min 31, bad ce=/ə/, silent | 0.179 |
| repudiation | /r ɪ p j u d i: eɪ ʃ ə n/ | repeudiation | `epeu` (inside a syllable) | e=/ɪ/ · p=/p/ · e=/j/ · u=/u/ | two back | c=2 T=1 | min 26, bad e=/j/, silent | 0.999 |
| rupiah | /r u p aɪ ə/ | rheupia | `heup` (syllable boundary) | rhe=/r/ · u=/u/ · p=/p/ | one back | c=3 T=1 | min 3, bad rhe=/r/, silent | 0.998 |

**one back: pair never before this sound (forced)**

| Seed | Sounds | Spelling | Odd spot | Pairs (# = root edge) | Last draw seen | History | Pair counts | Drawn p |
| --- | --- | --- | --- | --- | --- | --- | --- | ---: |
| acme | /æ k m i:/ | accmme | `accm` (syllable boundary) | a=/æ/ · cc=/k/ · mm=/m/ | neither | c=9 T=7 | min 71 | 0.189 |
| agitprop | /æ dʒ ə t p r ɔ p/ | ageattprawp | `attp` (syllable boundary) | a=/ə/ · tt=/t/ · p=/p/ | neither | c=25 T=8 | min 226 | 0.991 |
| aileron | /eɪ l ɚ ɑ n/ | alurrhon | `urrh` (syllable boundary) | urr=/ɚ/ · ho=/ɑ/ | neither | c=3 T=1 | min 8, silent | 0.005 |
| algebraic | /æ l dʒ ə b r eɪ ɪ k/ | algiabraeic | `raei` (syllable boundary) | r=/r/ · ae=/eɪ/ · i=/ɪ/ | neither | c=1 T=1 | min 3 | 0.994 |
| aqualung | /æ k w ə l ə ŋ/ | aqualyng | `alyn` (inside a syllable) | a=/ə/ · l=/l/ · y=/ə/ · ng=/ŋ/ | neither | c=10 T=3 | min 42 | 0.989 |
| arroyo | /ɚ ɔɪ əʊ/ | uroyo | `royo` (syllable boundary) | ur=/ɚ/ · oy=/ɔɪ/ · o=/əʊ/ | neither | c=1 T=1 | min 56 | 0.754 |
| aureus | /ɔ r ɛ ə s/ | oreais | `reai` (syllable boundary) | r=/r/ · ea=/ɛ/ · i=/ə/ | neither | c=40 T=8 | min 185 | 0.165 |
| blotch | /b l ɑ t tʃ/ | blottch | `ottc` (inside a syllable) | o=/ɑ/ · tt=/t/ · ch=/tʃ/ | neither | c=29 T=10 | min 226 | 0.652 |
| bouquets | /b əʊ k eɪ z/ | bolkaise | `olka` (inside a syllable) | o=/əʊ/ · lk=/k/ · ai=/eɪ/ | neither | c=6 T=4 | min 24, silent | 0.298 |
| boycott | /b ɔɪ k ɑ t/ | buoycot | `uoyc` (syllable boundary) | uoy=/ɔɪ/ · c=/k/ | neither | c=3 T=2 | min 3 | 0.703 |

**one back: unseen pair drawn over seen ones**

| Seed | Sounds | Spelling | Odd spot | Pairs (# = root edge) | Last draw seen | History | Pair counts | Drawn p |
| --- | --- | --- | --- | --- | --- | --- | --- | ---: |
| ballcock | /b ɔ l k ɑ k/ | ballkhak | `allk` (syllable boundary) | a=/ɔ/ · ll=/l/ · kh=/k/ | neither | c=66 T=13 | min 6 | 0.010 |
| bedeck | /b ɪ d ɛ k/ | bideke | `deke` (inside a syllable) | d=/d/ · e=/ɛ/ · ke=/k/ | neither | c=170 T=22 | min 132, silent | 0.000 |
| cockney | /k ɑ k n i:/ | khaknny | `hakn` (syllable boundary) | kh=/k/ · a=/ɑ/ · k=/k/ · nn=/n/ | neither | c=4 T=2 | min 6 | 0.177 |
| coordinating | /k əʊ ɔ r d ə n eɪ t ɪ ŋ/ | cooardinating | `cooa` (syllable boundary) | c=/k/ · o=/əʊ/ · oa=/ɔ/ | neither | c=108 T=36 | min 54 | 0.181 |
| coordination | /k əʊ ɔ r d ə n eɪ ʃ ə n/ | cooardination | `cooa` (syllable boundary) | c=/k/ · o=/əʊ/ · oa=/ɔ/ | neither | c=108 T=36 | min 54 | 0.181 |
| cougar | /k u g ɚ/ | cougure | `ougu` (inside a syllable) | ou=/u/ · g=/g/ · ure=/ɚ/ | neither | c=1 T=1 | min 55 | 0.002 |
| speechwriter | /s p i: tʃ r aɪ t ɚ/ | speachwriter | `achw` (syllable boundary) | ea=/i:/ · ch=/tʃ/ · wr=/r/ | neither | c=15 T=6 | min 45, silent | 0.449 |
| suave | /s w ɑ v/ | swave | `swav` (inside a syllable) | s=/s/ · w=/w/ · a=/ɑ/ · ve=/v/ | neither | c=70 T=20 | min 314, silent | 0.883 |
| voicemail | /v ɔɪ s m eɪ l/ | voyssmail | `oyss` (syllable boundary) | oy=/ɔɪ/ · ss=/s/ | neither | c=6 T=2 | min 56 | 0.159 |
| banshee | /b æ n ʃ i:/ | banciy | `nciy` (inside a syllable) | n=/n/ · ci=/ʃ/ · y=/i:/ | neither | c=2 T=1 | min 113, silent | 0.731 |

**two back: history never seen**

| Seed | Sounds | Spelling | Odd spot | Pairs (# = root edge) | Last draw seen | History | Pair counts | Drawn p |
| --- | --- | --- | --- | --- | --- | --- | --- | ---: |
| ferocious | /f ɚ əʊ ʃ ə s/ | furrowtious | `wtio` (inside a syllable) | ow=/əʊ/ · ti=/ʃ/ · ou=/ə/ | one back | – | min 132, silent | 0.996 |
| hospitality | /h ɑ s p ə t æ l ə t i:/ | hostpatality | `stpa` (inside a syllable) | st=/s/ · p=/p/ · a=/ə/ | one back | – | min 3 | 0.165 |
| midyear | /m ɪ d j ɪ r/ | middyear | `ddye` (inside a syllable) | dd=/d/ · y=/j/ · ea=/ɪ/ | one back | – | min 38 | 0.975 |
| physio | /f ɪ z i: əʊ/ | fizzio | `zzio` (syllable boundary) | zz=/z/ · i=/i:/ · o=/əʊ/ | one back | – | min 37 | 0.997 |
| plagiarize | /p l eɪ dʒ ɚ aɪ z/ | pleajorize | `leaj` (syllable boundary) | le=/l/ · a=/eɪ/ · j=/dʒ/ | one back | – | min 194, silent | 0.987 |
| yikes | /j aɪ k s/ | yycs | `^yyc` (start) | # · y=/j/ · y=/aɪ/ · c=/k/ | one back | – | min 95 | 0.342 |
| zloty | /z l ɔ t i:/ | zlaughty | `^zla` (start) | # · z=/z/ · l=/l/ · augh=/ɔ/ | one back | – | min 12, silent | 0.952 |
| casual | /k æ ʒ ə w ə l/ | cashual | `shua` (inside a syllable) | sh=/ʒ/ · u=/ə w/ · a=/ə/ | one back | – | min 1, two-sound | 0.994 |
| casualness | /k æ ʒ ə w ə l n ɛ s/ | cashualness | `shua` (inside a syllable) | sh=/ʒ/ · u=/ə w/ · a=/ə/ | one back | – | min 1, two-sound | 0.856 |
| colorization | /k ʌ l ɚ ə z eɪ ʃ ə n/ | coloreization | `reiz` (syllable boundary) | ore=/ɚ/ · i=/ə/ · z=/z/ | one back | – | min 2 | 1.000 |

**two back: history seen, never before this sound (forced)**

| Seed | Sounds | Spelling | Odd spot | Pairs (# = root edge) | Last draw seen | History | Pair counts | Drawn p |
| --- | --- | --- | --- | --- | --- | --- | --- | ---: |
| academe | /æ k ə d i: m/ | acudem | `cude` (inside a syllable) | c=/k/ · u=/ə/ · d=/d/ · e=/i:/ | one back | c=6 T=4 | min 530 | 0.401 |
| academy | /ə k æ d ə m i:/ | occadymy | `adym` (syllable boundary) | a=/æ/ · d=/d/ · y=/ə/ · m=/m/ | one back | c=3 T=3 | min 42 | 0.348 |
| acropolis | /ə k r ɑ p ə l ə s/ | accropolous | `ccro` (inside a syllable) | cc=/k/ · r=/r/ · o=/ɑ/ | one back | c=7 T=4 | min 71 | 0.999 |
| affidavit | /æ f ə d eɪ v ə t/ | affodavet | `odav` (syllable boundary) | o=/ə/ · d=/d/ · a=/eɪ/ · v=/v/ | one back | c=50 T=14 | min 1109 | 0.996 |
| algebra | /æ l dʒ ə b r ə/ | algiabre | `giab` (syllable boundary) | gi=/dʒ/ · a=/ə/ · b=/b/ | one back | c=4 T=3 | min 16, silent | 0.958 |
| algebraically | /æ l dʒ ə b r eɪ ɪ k l i:/ | algibrayically | `ayic` (syllable boundary) | ay=/eɪ/ · i=/ɪ/ · c=/k/ | one back | c=3 T=2 | min 183 | 1.000 |
| anthologist | /æ n θ ɔ l ə g ɪ s t/ | anthologyst | `ogys` (inside a syllable) | o=/ə/ · g=/g/ · y=/ɪ/ · s=/s/ | one back | c=1 T=1 | min 209 | 0.999 |
| antiwar | /æ n t aɪ w ɔ r/ | antywar | `ntyw` (syllable boundary) | n=/n/ · t=/t/ · y=/aɪ/ · w=/w/ | one back | c=35 T=10 | min 338 | 0.969 |
| apogee | /æ p ə dʒ i:/ | appogy | `ppog` (syllable boundary) | pp=/p/ · o=/ə/ · g=/dʒ/ | one back | c=5 T=3 | min 158 | 1.000 |
| archipelago | /ɑ r k ə p ɛ l ə g əʊ/ | arkapelego | `rkap` (syllable boundary) | r=/r/ · k=/k/ · a=/ə/ · p=/p/ | one back | c=30 T=11 | min 725 | 0.228 |

**two back: unseen pair drawn over seen ones**

| Seed | Sounds | Spelling | Odd spot | Pairs (# = root edge) | Last draw seen | History | Pair counts | Drawn p |
| --- | --- | --- | --- | --- | --- | --- | --- | ---: |
| ache | /eɪ k/ | ake | `^ake` (start) | # · a=/eɪ/ · ke=/k/ | one back | c=50 T=20 | min 132, silent | 0.559 |
| algae | /æ l dʒ i:/ | algy | `algy` (inside a syllable) | a=/æ/ · l=/l/ · g=/dʒ/ · y=/i:/ | one back | c=2 T=2 | min 536 | 0.931 |
| antipodal | /æ n t ɪ p ə d ə l/ | antippodle | `podl` (inside a syllable) | pp=/p/ · o=/ə/ · d=/d/ · le=/ə l/ | one back | c=53 T=18 | min 158, two-sound | 0.000 |
| belfry | /b ɛ l f r i:/ | bellfry | `lfry` (inside a syllable) | ll=/l/ · f=/f/ · r=/r/ · y=/i:/ | one back | c=157 T=33 | min 612 | 0.189 |
| create | /k r i: eɪ t/ | kreate | `^kre` (start) | # · k=/k/ · r=/r/ · e=/i:/ | one back | c=15 T=8 | min 725 | 0.168 |
| creator | /k r i: eɪ t ɚ/ | kreator | `^kre` (start) | # · k=/k/ · r=/r/ · e=/i:/ | one back | c=15 T=8 | min 725 | 0.113 |
| crucifix | /k r u s ə f ɪ k s/ | crusofix | `ruso` (inside a syllable) | r=/r/ · u=/u/ · s=/s/ · o=/ə/ | one back | c=14 T=4 | min 576 | 0.105 |
| deuterium | /d u t i: r i: ə m/ | duttirium | `dutt` (syllable boundary) | d=/d/ · u=/u/ · tt=/t/ | one back | c=38 T=19 | min 226 | 0.028 |
| dippy | /d ɪ p i:/ | dipy | `dipy` (inside a syllable) | d=/d/ · i=/ɪ/ · p=/p/ · y=/i:/ | one back | c=183 T=24 | min 1960 | 0.505 |
| dweeb | /d w i: b/ | dweab | `dwea` (inside a syllable) | d=/d/ · w=/w/ · ea=/i:/ | one back | c=35 T=14 | min 326 | 0.091 |

**needs three pairs back (longer than the chain reads)**

| Seed | Sounds | Spelling | Odd spot | Pairs (# = root edge) | Last draw seen | History | Pair counts | Drawn p |
| --- | --- | --- | --- | --- | --- | --- | --- | ---: |
| alcohol | /æ l k ə h ɑ l/ | alkahall | `lkah` (syllable boundary) | l=/l/ · k=/k/ · a=/ə/ · h=/h/ | two back | c=30 T=11 | min 725 | 1.000 |
| alcoholic | /æ l k ə h ɑ l ɪ k/ | alkaholic | `lkah` (syllable boundary) | l=/l/ · k=/k/ · a=/ə/ · h=/h/ | two back | c=30 T=11 | min 725 | 1.000 |
| alveolar | /æ l v i: ə l ɚ/ | alvialar | `lvia` (syllable boundary) | l=/l/ · v=/v/ · i=/i:/ · a=/ə/ | two back | c=39 T=15 | min 864 | 0.740 |
| amenable | /ə m ɛ n ə b ə l/ | amenible | `enib` (syllable boundary) | e=/ɛ/ · n=/n/ · i=/ə/ · b=/b/ | two back | c=105 T=19 | min 1615 | 1.000 |
| amok | /ə m ʌ k/ | amuk | `amuk` (inside a syllable) | a=/ə/ · m=/m/ · u=/ʌ/ · k=/k/ | two back | c=97 T=22 | min 725 | 0.165 |
| annex | /æ n ɛ k s/ | annecs | `necs` (inside a syllable) | nn=/n/ · e=/ɛ/ · c=/k/ · s=/s/ | two back | c=265 T=16 | min 136 | 0.920 |
| anthracite | /æ n θ r ə s aɪ t/ | anthrocyte | `rocy` (inside a syllable) | r=/r/ · o=/ə/ · c=/s/ · y=/aɪ/ | two back | c=13 T=8 | min 338 | 0.504 |
| anthropomorphic | /æ n θ r ə p ə m ɔ r f ɪ k/ | anthropamorphic | `pamo` (inside a syllable) | p=/p/ · a=/ə/ · m=/m/ · o=/ɔ/ | two back | c=116 T=28 | min 1005 | 0.999 |
| anthropomorphism | /æ n θ r ə p ə m ɔ r f ɪ z ə m/ | anthropamorphism | `pamo` (inside a syllable) | p=/p/ · a=/ə/ · m=/m/ · o=/ɔ/ | two back | c=116 T=28 | min 1005 | 0.999 |
| antipasto | /æ n t i: p ɑ s t əʊ/ | antiposto | `tipo` (inside a syllable) | t=/t/ · i=/i:/ · p=/p/ · o=/ɑ/ | two back | c=8 T=5 | min 864 | 0.680 |

### trigram D1, wrong and odd, dictionary spelling not odd

574 of 574 roots odd (100.0%), 666 odd spots. Of these, 0 are roots whose own dictionary spelling is odd too.

| Cause | Spots | Share of spots | Roots (first cause) | Share of odd roots | Roots with any | First-cause roots whose control is odd too |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| aligner error pair | 23 | 3.5% | 20 | 3.5% | 20 | 0 (0.0%) |
| odd group inside one pair | 0 | 0.0% | 0 | 0.0% | 0 | 0 (–) |
| one back: pair never before this sound (forced) | 193 | 29.0% | 180 | 31.4% | 180 | 0 (0.0%) |
| one back: unseen pair drawn over seen ones | 43 | 6.5% | 38 | 6.6% | 40 | 0 (0.0%) |
| two back: history never seen | 75 | 11.3% | 28 | 4.9% | 75 | 0 (0.0%) |
| two back: history seen, never before this sound (forced) | 290 | 43.5% | 270 | 47.0% | 278 | 0 (0.0%) |
| two back: unseen pair drawn over seen ones | 42 | 6.3% | 38 | 6.6% | 42 | 0 (0.0%) |
| needs three pairs back (longer than the chain reads) | 0 | 0.0% | 0 | 0.0% | 0 | 0 (–) |
| seen in context, rare anyway | 0 | 0.0% | 0 | 0.0% | 0 | 0 (–) |

Attributes of all odd spots:

- pairs spanned (root edges count as one): 3 tokens 480 (72.1%), 2 tokens 186 (27.9%)
- level the last pair's draw was seen at: one pair back only 419 (62.9%), neither 244 (36.6%), first pair (one pair back at most) 3 (0.5%)
- two-pair history of that draw: seen 578 (86.8%), never seen or none 88 (13.2%)
- smallest table count among its pairs: ≥100 451 (67.7%), 10–99 139 (20.9%), <10 76 (11.4%)
- a two-sound pair among its pairs: no 618 (92.8%), yes 48 (7.2%)
- a silent-letter group among its pairs: no 562 (84.4%), yes 104 (15.6%)
- a pair mostly from known-misaligned roots: no 643 (96.5%), yes 23 (3.5%)
- position: syllable boundary 326 (48.9%), inside a syllable 270 (40.5%), end 49 (7.4%), start 21 (3.2%)

Backoff spots (the five one-back and two-back causes): smallest pair count, silent letters, position, and for a seen history its count c(h) and types T(h), whose share T/(c+T) goes to backoff:

- 10–99: 128 (19.9%), ≥100: 451 (70.1%), <10: 64 (10.0%)
- no silent: 555 (86.3%), silent: 88 (13.7%)
- inside a syllable: 255 (39.7%), syllable boundary: 321 (49.9%), end: 47 (7.3%), start: 20 (3.1%)
- seen histories: c(h) 3–5: 70, c(h) > 20: 204, c(h) 6–20: 166, c(h) ≤ 2: 118; median backoff share T/(c+T) 0.32

First 10 odd roots of each first cause, in seed order:

**aligner error pair**

| Seed | Sounds | Spelling | Odd spot | Pairs (# = root edge) | Last draw seen | History | Pair counts | Drawn p |
| --- | --- | --- | --- | --- | --- | --- | --- | ---: |
| coordinated | /k əʊ ɔ r d ə n eɪ t ɪ d/ | coaordinated | `oao` (inside a syllable) | o=/əʊ/ · a=/ɔ/ · or=/r/ | one back | – | min 8, bad or=/r/, silent | 0.469 |
| hubris | /h j u b r ə s/ | heubrus | `eub` (syllable boundary) | e=/j/ · u=/u/ · b=/b/ | one back | c=20 T=10 | min 29, bad e=/j/, silent | 0.999 |
| yea | /j eɪ/ | yt | `yt$` (end) | y=/j/ · t=/eɪ/ · # | one back | – | min 18, bad t=/eɪ/, silent | end |
| percussive | /p ɚ k ʌ s ə v/ | percustve | `stv` (inside a syllable) | s=/s/ · t=/ə/ · ve=/v/ | neither | c=14 T=2 | min 16, bad t=/ə/, silent | 0.963 |
| soliloquize | /s ə l ɪ l ə k w aɪ z/ | salillicquise | `icq` (inside a syllable) | i=/ə/ · c=/k/ · qu=/w/ | one back | c=145 T=17 | min 15, bad qu=/w/ | 0.970 |
| breakage | /b r eɪ k ɪ dʒ/ | breakiage | `kia` (inside a syllable) | k=/k/ · i=/ɪ/ · age=/dʒ/ | one back | c=92 T=20 | min 5, bad age=/dʒ/, silent | 0.409 |
| cue | /k j u/ | quew | `uew` (inside a syllable) | qu=/k/ · e=/j/ · w=/u/ | one back | c=1 T=1 | min 4, bad e=/j/, silent | 0.099 |
| hourly | /aʊ r l i:/ | hrley | `^hr` (start) | # · h=/aʊ/ · r=/r/ | neither | c=2 T=1 | min 2, bad h=/aʊ/, silent | 0.928 |
| taxicab | /t æ k s i: k æ b/ | taxceecab | `axc` (inside a syllable) | a=/æ/ · x=/k s/ · cee=/i:/ | one back | c=39 T=12 | min 1, bad cee=/i:/, silent, two-sound | 0.004 |
| thundershower | /θ ʌ n d ɚ ʃ aʊ w ɚ/ | thundershouewor | `uew` (syllable boundary) | ou=/aʊ/ · ew=/w/ | neither | c=2 T=1 | min 29, bad ew=/w/, silent | 0.138 |

**one back: pair never before this sound (forced)**

| Seed | Sounds | Spelling | Odd spot | Pairs (# = root edge) | Last draw seen | History | Pair counts | Drawn p |
| --- | --- | --- | --- | --- | --- | --- | --- | ---: |
| agitprop | /æ dʒ ə t p r ɔ p/ | ageattprawp | `ttp` (syllable boundary) | tt=/t/ · p=/p/ | neither | c=25 T=8 | min 226 | 0.991 |
| aureus | /ɔ r ɛ ə s/ | oreais | `eai` (syllable boundary) | ea=/ɛ/ · i=/ə/ | neither | c=40 T=8 | min 185 | 0.165 |
| blotch | /b l ɑ t tʃ/ | blottch | `ttc` (inside a syllable) | tt=/t/ · ch=/tʃ/ | neither | c=29 T=10 | min 226 | 0.652 |
| brochure | /b r əʊ ʃ ʊ r/ | brocheoor | `eoo` (inside a syllable) | che=/ʃ/ · oo=/ʊ/ | neither | c=3 T=3 | min 15, silent | 0.182 |
| comptroller | /k ə m t r əʊ l ɚ/ | commtroller | `mmt` (syllable boundary) | mm=/m/ · t=/t/ | neither | c=31 T=7 | min 157 | 0.995 |
| custodian | /k ə s t əʊ d i: ə n/ | khustodion | `khu` (inside a syllable) | kh=/k/ · u=/ə/ | neither | c=3 T=2 | min 6 | 0.096 |
| devout | /d ɪ v aʊ t/ | divvout | `vvo` (inside a syllable) | vv=/v/ · ou=/aʊ/ | neither | c=1 T=1 | min 2 | 0.959 |
| diuretic | /d aɪ u r ɛ t ɪ k/ | dyuretic | `dyu` (syllable boundary) | d=/d/ · y=/aɪ/ · u=/u/ | neither | c=12 T=2 | min 338 | 0.328 |
| embalm | /ɛ m b ɑ m/ | embamm | `mm$` (end) | mm=/m/ · # | neither | c=1 T=1 | min 157 | end |
| enthusiasm | /ɪ n θ u z i: æ z ə m/ | intheoosiasm | `eoo` (inside a syllable) | the=/θ/ · oo=/u/ | neither | c=1 T=1 | min 5, silent | 0.130 |

**one back: unseen pair drawn over seen ones**

| Seed | Sounds | Spelling | Odd spot | Pairs (# = root edge) | Last draw seen | History | Pair counts | Drawn p |
| --- | --- | --- | --- | --- | --- | --- | --- | ---: |
| ballcock | /b ɔ l k ɑ k/ | ballkhak | `llk` (syllable boundary) | ll=/l/ · kh=/k/ | neither | c=66 T=13 | min 6 | 0.010 |
| cockney | /k ɑ k n i:/ | khaknny | `knn` (syllable boundary) | k=/k/ · nn=/n/ | neither | c=4 T=2 | min 136 | 0.177 |
| coordinating | /k əʊ ɔ r d ə n eɪ t ɪ ŋ/ | cooardinating | `ooa` (syllable boundary) | o=/əʊ/ · oa=/ɔ/ | neither | c=108 T=36 | min 54 | 0.181 |
| coordination | /k əʊ ɔ r d ə n eɪ ʃ ə n/ | cooardination | `ooa` (syllable boundary) | o=/əʊ/ · oa=/ɔ/ | neither | c=108 T=36 | min 54 | 0.181 |
| banshee | /b æ n ʃ i:/ | banciy | `ciy` (inside a syllable) | ci=/ʃ/ · y=/i:/ | neither | c=2 T=1 | min 113, silent | 0.731 |
| fidget | /f ɪ dʒ ɪ t/ | figiit | `gii` (inside a syllable) | gi=/dʒ/ · i=/ɪ/ | neither | c=6 T=3 | min 21, silent | 0.005 |
| overpowering | /əʊ v ɚ p aʊ r ɪ ŋ/ | overpowrring | `wrr` (syllable boundary) | ow=/aʊ/ · rr=/r/ | neither | c=14 T=3 | min 156 | 0.034 |
| sinewy | /s ɪ n j u i:/ | synuy | `nuy` (syllable boundary) | n=/n/ · u=/j u/ · y=/i:/ | neither | c=18 T=10 | min 334, two-sound | 0.443 |
| triage | /t r aɪ ɪ dʒ/ | triidge | `rii` (syllable boundary) | r=/r/ · i=/aɪ/ · i=/ɪ/ | neither | c=123 T=37 | min 1324 | 0.214 |
| counterclockwise | /k aʊ n t ɚ k l ɔ k w aɪ z/ | counterclawquize | `awq` (syllable boundary) | aw=/ɔ/ · q=/k/ | neither | c=15 T=7 | min 74 | 0.249 |

**two back: history never seen**

| Seed | Sounds | Spelling | Odd spot | Pairs (# = root edge) | Last draw seen | History | Pair counts | Drawn p |
| --- | --- | --- | --- | --- | --- | --- | --- | ---: |
| physio | /f ɪ z i: əʊ/ | fizzio | `zio` (syllable boundary) | zz=/z/ · i=/i:/ · o=/əʊ/ | one back | – | min 37 | 0.997 |
| plagiarize | /p l eɪ dʒ ɚ aɪ z/ | pleajorize | `eaj` (syllable boundary) | le=/l/ · a=/eɪ/ · j=/dʒ/ | one back | – | min 194, silent | 0.987 |
| reeducation | /r i: ɛ d j ə k eɪ ʃ ə n/ | reedyication | `yic` (syllable boundary) | y=/j/ · i=/ə/ · c=/k/ | one back | – | min 86 | 0.985 |
| yum | /j ʌ m/ | yom | `yom` (inside a syllable) | y=/j/ · o=/ʌ/ · m=/m/ | one back | – | min 86 | 0.226 |
| method | /m ɛ θ ə d/ | methyd | `yd$` (end) | y=/ə/ · d=/d/ · # | one back | – | min 39 | end |
| sludgy | /s l ʌ dʒ i:/ | slougy | `ugy` (inside a syllable) | ou=/ʌ/ · g=/dʒ/ · y=/i:/ | one back | – | min 30 | 0.937 |
| bosom | /b ʊ z ə m/ | bousm | `usm` (inside a syllable) | ou=/ʊ/ · s=/z ə/ · m=/m/ | one back | – | min 9, two-sound | 1.000 |
| honky | /h ɔ ŋ k i:/ | hawnky | `wnk` (syllable boundary) | aw=/ɔ/ · n=/ŋ/ · k=/k/ | one back | – | min 74 | 0.922 |
| sensual | /s ɛ n ʃ ə w ə l/ | scensiual | `iua` (inside a syllable) | si=/ʃ/ · u=/ə w/ · a=/ə/ | one back | – | min 18, silent, two-sound | 0.994 |
| genuine | /dʒ ɛ n j ə w ə n/ | genuon | `uon` (inside a syllable) | u=/ə w/ · o=/ə/ · n=/n/ | one back | – | min 26, two-sound | 1.000 |

**two back: history seen, never before this sound (forced)**

| Seed | Sounds | Spelling | Odd spot | Pairs (# = root edge) | Last draw seen | History | Pair counts | Drawn p |
| --- | --- | --- | --- | --- | --- | --- | --- | ---: |
| academy | /ə k æ d ə m i:/ | occadymy | `ymy` (inside a syllable) | y=/ə/ · m=/m/ · y=/i:/ | one back | c=5 T=4 | min 42 | 0.752 |
| anthologist | /æ n θ ɔ l ə g ɪ s t/ | anthologyst | `gys` (inside a syllable) | g=/g/ · y=/ɪ/ · s=/s/ | one back | c=1 T=1 | min 209 | 0.999 |
| archivist | /ɑ r k ə v ɪ s t/ | arkavist | `kav` (syllable boundary) | k=/k/ · a=/ə/ · v=/v/ | one back | c=30 T=11 | min 725 | 1.000 |
| bridegroom | /b r aɪ d g r u m/ | bridgroom | `dgr` (inside a syllable) | d=/d/ · g=/g/ · r=/r/ | one back | c=3 T=3 | min 1473 | 1.000 |
| cagey | /k eɪ dʒ i:/ | kagy | `agy` (inside a syllable) | a=/eɪ/ · g=/dʒ/ · y=/i:/ | one back | c=3 T=2 | min 536 | 0.962 |
| cataclysmic | /k æ t ə k l ɪ z m ɪ k/ | caticlizmic | `zmi` (inside a syllable) | z=/z/ · m=/m/ · i=/ɪ/ | one back | c=1 T=1 | min 204 | 0.999 |
| date | /d eɪ t/ | dayt | `yt$` (end) | ay=/eɪ/ · t=/t/ · # | one back | c=1 T=1 | min 183 | end |
| daydream | /d eɪ d r i: m/ | daidream | `idr` (inside a syllable) | ai=/eɪ/ · d=/d/ · r=/r/ | one back | c=8 T=2 | min 227 | 0.999 |
| doglike | /d ɔ g l aɪ k/ | doglyc | `yc$` (end) | y=/aɪ/ · c=/k/ · # | one back | c=16 T=7 | min 338 | end |
| due | /d u/ | du | `du$` (end) | d=/d/ · u=/u/ · # | one back | c=38 T=19 | min 576 | end |

**two back: unseen pair drawn over seen ones**

| Seed | Sounds | Spelling | Odd spot | Pairs (# = root edge) | Last draw seen | History | Pair counts | Drawn p |
| --- | --- | --- | --- | --- | --- | --- | --- | ---: |
| algae | /æ l dʒ i:/ | algy | `lgy` (inside a syllable) | l=/l/ · g=/dʒ/ · y=/i:/ | one back | c=2 T=2 | min 536 | 0.931 |
| create | /k r i: eɪ t/ | kreate | `kre` (inside a syllable) | k=/k/ · r=/r/ · e=/i:/ | one back | c=15 T=8 | min 725 | 0.168 |
| creator | /k r i: eɪ t ɚ/ | kreator | `kre` (inside a syllable) | k=/k/ · r=/r/ · e=/i:/ | one back | c=15 T=8 | min 725 | 0.113 |
| okay | /əʊ k eɪ/ | oquet | `^oq` (start) | # · o=/əʊ/ · que=/k/ | one back | c=69 T=14 | min 28, silent | 0.924 |
| phi | /f aɪ/ | fy | `^fy` (start) | # · f=/f/ · y=/aɪ/ | one back | c=803 T=59 | min 338 | 0.954 |
| selfie | /s ɛ l f i:/ | celfy | `lfy` (inside a syllable) | l=/l/ · f=/f/ · y=/i:/ | one back | c=34 T=14 | min 1636 | 0.320 |
| taxi | /t æ k s i:/ | tacksy | `ksy` (inside a syllable) | ck=/k/ · s=/s/ · y=/i:/ | one back | c=22 T=11 | min 433 | 0.424 |
| wee | /w i:/ | wy | `^wy` (start) | # · w=/w/ · y=/i:/ | one back | c=352 T=38 | min 751 | 0.041 |
| anorexia | /æ n ɚ ɛ k s i: ə/ | anarexiyah | `xiy` (syllable boundary) | x=/k s/ · i=/i:/ · yah=/ə/ | one back | c=10 T=6 | min 1, silent, two-sound | 0.004 |
| length | /l ɛ ŋ k θ/ | lenkth | `enk` (inside a syllable) | e=/ɛ/ · n=/ŋ/ · k=/k/ | one back | c=2 T=2 | min 303 | 0.718 |

### trigram D2, wrong and odd, dictionary spelling not odd

1703 of 1703 roots odd (100.0%), 2604 odd spots. Of these, 0 are roots whose own dictionary spelling is odd too.

| Cause | Spots | Share of spots | Roots (first cause) | Share of odd roots | Roots with any | First-cause roots whose control is odd too |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| aligner error pair | 72 | 2.8% | 43 | 2.5% | 43 | 0 (0.0%) |
| odd group inside one pair | 0 | 0.0% | 0 | 0.0% | 0 | 0 (–) |
| one back: pair never before this sound (forced) | 201 | 7.7% | 164 | 9.6% | 164 | 0 (0.0%) |
| one back: unseen pair drawn over seen ones | 61 | 2.3% | 45 | 2.6% | 48 | 0 (0.0%) |
| two back: history never seen | 170 | 6.5% | 33 | 1.9% | 161 | 0 (0.0%) |
| two back: history seen, never before this sound (forced) | 798 | 30.6% | 653 | 38.3% | 668 | 0 (0.0%) |
| two back: unseen pair drawn over seen ones | 199 | 7.6% | 150 | 8.8% | 176 | 0 (0.0%) |
| needs three pairs back (longer than the chain reads) | 1103 | 42.4% | 615 | 36.1% | 939 | 0 (0.0%) |
| seen in context, rare anyway | 0 | 0.0% | 0 | 0.0% | 0 | 0 (–) |

Attributes of all odd spots:

- pairs spanned (root edges count as one): 4 tokens 1692 (65.0%), 3 tokens 836 (32.1%), 2 tokens 76 (2.9%)
- level the last pair's draw was seen at: one pair back only 1210 (46.5%), two pairs back 1118 (42.9%), neither 276 (10.6%)
- two-pair history of that draw: seen 2407 (92.4%), never seen or none 197 (7.6%)
- smallest table count among its pairs: ≥100 1902 (73.0%), 10–99 509 (19.5%), <10 193 (7.4%)
- a two-sound pair among its pairs: no 2482 (95.3%), yes 122 (4.7%)
- a silent-letter group among its pairs: no 2165 (83.1%), yes 439 (16.9%)
- a pair mostly from known-misaligned roots: no 2532 (97.2%), yes 72 (2.8%)
- position: inside a syllable 1458 (56.0%), syllable boundary 764 (29.3%), end 207 (7.9%), start 175 (6.7%)

Backoff spots (the five one-back and two-back causes): smallest pair count, silent letters, position, and for a seen history its count c(h) and types T(h), whose share T/(c+T) goes to backoff:

- ≥100: 936 (65.5%), 10–99: 360 (25.2%), <10: 133 (9.3%)
- no silent: 1147 (80.3%), silent: 282 (19.7%)
- inside a syllable: 746 (52.2%), syllable boundary: 474 (33.2%), start: 99 (6.9%), end: 110 (7.7%)
- seen histories: c(h) 6–20: 336, c(h) 3–5: 163, c(h) > 20: 475, c(h) ≤ 2: 272; median backoff share T/(c+T) 0.33

First 10 odd roots of each first cause, in seed order:

**aligner error pair**

| Seed | Sounds | Spelling | Odd spot | Pairs (# = root edge) | Last draw seen | History | Pair counts | Drawn p |
| --- | --- | --- | --- | --- | --- | --- | --- | ---: |
| calumet | /k æ l j ə m ɛ t/ | caluamet | `luam` (syllable boundary) | l=/l/ · u=/j/ · a=/ə/ · m=/m/ | one back | c=1 T=1 | min 11, bad u=/j/, silent | 0.978 |
| coordinated | /k əʊ ɔ r d ə n eɪ t ɪ d/ | coaordinated | `coao` (inside a syllable) | c=/k/ · o=/əʊ/ · a=/ɔ/ · or=/r/ | one back | – | min 8, bad or=/r/, silent | 0.469 |
| fuselage | /f j u s ə l ɑ dʒ/ | fuesolodge | `fues` (syllable boundary) | f=/f j/ · ue=/u/ · s=/s/ | one back | c=1 T=1 | min 3, bad f=/f j/, two-sound | 0.998 |
| twas | /t w ʌ z/ | tewoes | `^tew` (start) | # · t=/t/ · ew=/w/ | one back | c=820 T=58 | min 35, bad ew=/w/, silent | 0.006 |
| usage | /j u s ə dʒ/ | eusage | `^eus` (start) | # · e=/j/ · u=/u/ · s=/s/ | one back | c=18 T=9 | min 26, bad e=/j/, silent | 0.923 |
| ruminant | /r u m ə n ə n t/ | rheuminant | `eumi` (inside a syllable) | rhe=/r/ · u=/u/ · m=/m/ · i=/ə/ | two back | c=40 T=12 | min 3, bad rhe=/r/, silent | 0.939 |
| ruminate | /r u m ɪ n eɪ t/ | rheuminate | `eumi` (inside a syllable) | rhe=/r/ · u=/u/ · m=/m/ · i=/ɪ/ | two back | c=40 T=12 | min 3, bad rhe=/r/, silent | 0.874 |
| rumination | /r u m ɪ n eɪ ʃ ə n/ | rheumination | `eumi` (inside a syllable) | rhe=/r/ · u=/u/ · m=/m/ · i=/ɪ/ | two back | c=40 T=12 | min 3, bad rhe=/r/, silent | 0.871 |
| semiannual | /s ɛ m i: æ n j ə w ə l/ | semianual | `ianu` (inside a syllable) | i=/i:/ · a=/æ/ · n=/n j/ · u=/ə w/ | one back | – | min 10, bad n=/n j/, two-sound | 0.000 |
| serenely | /s ɚ i: n ə l i:/ | surreyonally | `reyo` (syllable boundary) | urr=/ɚ/ · ey=/i:/ · on=/n/ | neither | c=1 T=1 | min 3, bad on=/n/, silent | 0.055 |

**one back: pair never before this sound (forced)**

| Seed | Sounds | Spelling | Odd spot | Pairs (# = root edge) | Last draw seen | History | Pair counts | Drawn p |
| --- | --- | --- | --- | --- | --- | --- | --- | ---: |
| aileron | /eɪ l ɚ ɑ n/ | alurrhon | `urrh` (syllable boundary) | urr=/ɚ/ · ho=/ɑ/ | neither | c=3 T=1 | min 8, silent | 0.005 |
| aqualung | /æ k w ə l ə ŋ/ | aqualyng | `alyn` (inside a syllable) | a=/ə/ · l=/l/ · y=/ə/ · ng=/ŋ/ | neither | c=10 T=3 | min 42 | 0.989 |
| brochure | /b r əʊ ʃ ʊ r/ | brocheoor | `heoo` (inside a syllable) | che=/ʃ/ · oo=/ʊ/ | neither | c=3 T=3 | min 15, silent | 0.182 |
| cherubic | /tʃ ɚ u b ɪ k/ | churubec | `huru` (syllable boundary) | ch=/tʃ/ · ur=/ɚ/ · u=/u/ | neither | c=8 T=3 | min 339 | 0.482 |
| dower | /d aʊ r/ | daure | `daur` (inside a syllable) | d=/d/ · au=/aʊ/ · re=/r/ | neither | c=3 T=3 | min 12, silent | 0.428 |
| embalm | /ɛ m b ɑ m/ | embamm | `amm$` (end) | a=/ɑ/ · mm=/m/ · # | neither | c=1 T=1 | min 157 | end |
| gaga | /g ɑ g ʌ/ | goggoe | `ggoe` (inside a syllable) | gg=/g/ · oe=/ʌ/ | neither | c=8 T=4 | min 1 | 0.005 |
| girdle | /g ɚ d ə l/ | guerrddle | `errd` (syllable boundary) | uerr=/ɚ/ · dd=/d/ | neither | c=1 T=1 | min 1 | 0.332 |
| heinous | /h eɪ n ə s/ | hayness | `hayn` (syllable boundary) | h=/h/ · ay=/eɪ/ · n=/n/ | neither | c=5 T=5 | min 183 | 0.977 |
| imagery | /ɪ m ə dʒ r i:/ | imajry | `majr` (syllable boundary) | m=/m/ · a=/ə/ · j=/dʒ/ · r=/r/ | neither | c=9 T=5 | min 230 | 0.895 |

**one back: unseen pair drawn over seen ones**

| Seed | Sounds | Spelling | Odd spot | Pairs (# = root edge) | Last draw seen | History | Pair counts | Drawn p |
| --- | --- | --- | --- | --- | --- | --- | --- | ---: |
| bedeck | /b ɪ d ɛ k/ | bideke | `deke` (inside a syllable) | d=/d/ · e=/ɛ/ · ke=/k/ | neither | c=170 T=22 | min 132, silent | 0.000 |
| coordinating | /k əʊ ɔ r d ə n eɪ t ɪ ŋ/ | cooardinating | `cooa` (syllable boundary) | c=/k/ · o=/əʊ/ · oa=/ɔ/ | neither | c=108 T=36 | min 54 | 0.181 |
| coordination | /k əʊ ɔ r d ə n eɪ ʃ ə n/ | cooardination | `cooa` (syllable boundary) | c=/k/ · o=/əʊ/ · oa=/ɔ/ | neither | c=108 T=36 | min 54 | 0.181 |
| cougar | /k u g ɚ/ | cougure | `ougu` (inside a syllable) | ou=/u/ · g=/g/ · ure=/ɚ/ | neither | c=1 T=1 | min 55 | 0.002 |
| voicemail | /v ɔɪ s m eɪ l/ | voyssmail | `oyss` (syllable boundary) | oy=/ɔɪ/ · ss=/s/ | neither | c=6 T=2 | min 56 | 0.159 |
| banshee | /b æ n ʃ i:/ | banciy | `nciy` (inside a syllable) | n=/n/ · ci=/ʃ/ · y=/i:/ | neither | c=2 T=1 | min 113, silent | 0.731 |
| doily | /d ɔɪ l i:/ | doylley | `doyl` (syllable boundary) | d=/d/ · oy=/ɔɪ/ · ll=/l/ | neither | c=2 T=2 | min 60 | 0.122 |
| fidget | /f ɪ dʒ ɪ t/ | figiit | `igii` (inside a syllable) | i=/ɪ/ · gi=/dʒ/ · i=/ɪ/ | neither | c=6 T=3 | min 21, silent | 0.005 |
| overpowering | /əʊ v ɚ p aʊ r ɪ ŋ/ | overpowrring | `powr` (syllable boundary) | p=/p/ · ow=/aʊ/ · rr=/r/ | neither | c=14 T=3 | min 156 | 0.034 |
| triage | /t r aɪ ɪ dʒ/ | triidge | `trii` (syllable boundary) | t=/t/ · r=/r/ · i=/aɪ/ · i=/ɪ/ | neither | c=123 T=37 | min 1324 | 0.214 |

**two back: history never seen**

| Seed | Sounds | Spelling | Odd spot | Pairs (# = root edge) | Last draw seen | History | Pair counts | Drawn p |
| --- | --- | --- | --- | --- | --- | --- | --- | ---: |
| ferocious | /f ɚ əʊ ʃ ə s/ | furrowtious | `wtio` (inside a syllable) | ow=/əʊ/ · ti=/ʃ/ · ou=/ə/ | one back | – | min 132, silent | 0.996 |
| hospitality | /h ɑ s p ə t æ l ə t i:/ | hostpatality | `stpa` (inside a syllable) | st=/s/ · p=/p/ · a=/ə/ | one back | – | min 3 | 0.165 |
| casual | /k æ ʒ ə w ə l/ | cashual | `shua` (inside a syllable) | sh=/ʒ/ · u=/ə w/ · a=/ə/ | one back | – | min 1, two-sound | 0.994 |
| colorization | /k ʌ l ɚ ə z eɪ ʃ ə n/ | coloreization | `reiz` (syllable boundary) | ore=/ɚ/ · i=/ə/ · z=/z/ | one back | – | min 2 | 1.000 |
| reeducation | /r i: ɛ d j ə k eɪ ʃ ə n/ | reedyication | `dyic` (syllable boundary) | d=/d/ · y=/j/ · i=/ə/ · c=/k/ | one back | – | min 86 | 0.985 |
| spatula | /s p æ tʃ ʊ l ə/ | spachulla | `chul` (syllable boundary) | ch=/tʃ/ · u=/ʊ/ · ll=/l/ | one back | – | min 124 | 0.923 |
| echelon | /ɛ ʃ ə l ɑ n/ | eschulan | `chul` (syllable boundary) | sch=/ʃ/ · u=/ə/ · l=/l/ | one back | – | min 17, silent | 0.979 |
| policewoman | /p ə l i: s w ʊ m ə n/ | polisswoman | `issw` (inside a syllable) | i=/i:/ · ss=/s/ · w=/w/ | one back | – | min 422 | 1.000 |
| anion | /æ n aɪ ɔ n/ | annyon | `nnyo` (syllable boundary) | nn=/n/ · y=/aɪ/ · o=/ɔ/ | one back | – | min 131 | 0.993 |
| soft | /s ɑ f t/ | sopht | `pht$` (end) | ph=/f/ · t=/t/ · # | one back | – | min 367 | end |

**two back: history seen, never before this sound (forced)**

| Seed | Sounds | Spelling | Odd spot | Pairs (# = root edge) | Last draw seen | History | Pair counts | Drawn p |
| --- | --- | --- | --- | --- | --- | --- | --- | ---: |
| academe | /æ k ə d i: m/ | acudem | `cude` (inside a syllable) | c=/k/ · u=/ə/ · d=/d/ · e=/i:/ | one back | c=6 T=4 | min 530 | 0.401 |
| academy | /ə k æ d ə m i:/ | occadymy | `adym` (syllable boundary) | a=/æ/ · d=/d/ · y=/ə/ · m=/m/ | one back | c=3 T=3 | min 42 | 0.348 |
| acropolis | /ə k r ɑ p ə l ə s/ | accropolous | `ccro` (inside a syllable) | cc=/k/ · r=/r/ · o=/ɑ/ | one back | c=7 T=4 | min 71 | 0.999 |
| anthologist | /æ n θ ɔ l ə g ɪ s t/ | anthologyst | `ogys` (inside a syllable) | o=/ə/ · g=/g/ · y=/ɪ/ · s=/s/ | one back | c=1 T=1 | min 209 | 0.999 |
| archipelago | /ɑ r k ə p ɛ l ə g əʊ/ | arkapelego | `rkap` (syllable boundary) | r=/r/ · k=/k/ · a=/ə/ · p=/p/ | one back | c=30 T=11 | min 725 | 0.228 |
| atherosclerosis | /æ θ ɚ əʊ s k l ɚ əʊ s ɪ s/ | athorosclerosys | `sys$` (end) | s=/s/ · y=/ɪ/ · s=/s/ · # | one back | c=32 T=8 | min 209 | end |
| atrocious | /ə t r əʊ ʃ ə s/ | attrocious | `ttro` (inside a syllable) | tt=/t/ · r=/r/ · o=/əʊ/ | one back | c=9 T=4 | min 226 | 0.956 |
| chatroom | /tʃ æ t r u m/ | chattroom | `ttro` (inside a syllable) | tt=/t/ · r=/r/ · oo=/u/ | one back | c=9 T=4 | min 226 | 0.963 |
| chi | /k aɪ/ | kai | `kai$` (end) | k=/k/ · ai=/aɪ/ · # | one back | c=1 T=1 | min 5 | end |
| consume | /k ə n s u m/ | consoom | `soom` (inside a syllable) | s=/s/ · oo=/u/ · m=/m/ | one back | c=4 T=4 | min 262 | 0.999 |

**two back: unseen pair drawn over seen ones**

| Seed | Sounds | Spelling | Odd spot | Pairs (# = root edge) | Last draw seen | History | Pair counts | Drawn p |
| --- | --- | --- | --- | --- | --- | --- | --- | ---: |
| ache | /eɪ k/ | ake | `^ake` (start) | # · a=/eɪ/ · ke=/k/ | one back | c=50 T=20 | min 132, silent | 0.559 |
| create | /k r i: eɪ t/ | kreate | `^kre` (start) | # · k=/k/ · r=/r/ · e=/i:/ | one back | c=15 T=8 | min 725 | 0.168 |
| creator | /k r i: eɪ t ɚ/ | kreator | `^kre` (start) | # · k=/k/ · r=/r/ · e=/i:/ | one back | c=15 T=8 | min 725 | 0.113 |
| crucifix | /k r u s ə f ɪ k s/ | crusofix | `ruso` (inside a syllable) | r=/r/ · u=/u/ · s=/s/ · o=/ə/ | one back | c=14 T=4 | min 576 | 0.105 |
| dippy | /d ɪ p i:/ | dipy | `dipy` (inside a syllable) | d=/d/ · i=/ɪ/ · p=/p/ · y=/i:/ | one back | c=183 T=24 | min 1960 | 0.505 |
| enthusiast | /ɛ n θ u z i: æ s t/ | enthewsiast | `ewsi` (inside a syllable) | ew=/u/ · s=/z/ · i=/i:/ | one back | c=18 T=10 | min 85 | 0.996 |
| enthusiastic | /ɪ n θ u z i: æ s t ɪ k/ | inthewsiastic | `ewsi` (inside a syllable) | ew=/u/ · s=/z/ · i=/i:/ | one back | c=18 T=10 | min 85 | 0.996 |
| enthusiastically | /ɪ n θ u z i: æ s t ɪ k l i:/ | inthewsiastically | `ewsi` (inside a syllable) | ew=/u/ · s=/z/ · i=/i:/ | one back | c=18 T=10 | min 85 | 0.996 |
| frugal | /f r u g ə l/ | frugle | `rugl` (inside a syllable) | r=/r/ · u=/u/ · g=/g/ · le=/ə l/ | one back | c=5 T=5 | min 549, two-sound | 0.000 |
| gimmicky | /g ɪ m ɪ k i:/ | gimiky | `miky` (inside a syllable) | m=/m/ · i=/ɪ/ · k=/k/ · y=/i:/ | one back | c=10 T=6 | min 725 | 0.290 |

**needs three pairs back (longer than the chain reads)**

| Seed | Sounds | Spelling | Odd spot | Pairs (# = root edge) | Last draw seen | History | Pair counts | Drawn p |
| --- | --- | --- | --- | --- | --- | --- | --- | ---: |
| amenable | /ə m ɛ n ə b ə l/ | amenible | `enib` (syllable boundary) | e=/ɛ/ · n=/n/ · i=/ə/ · b=/b/ | two back | c=105 T=19 | min 1615 | 1.000 |
| annex | /æ n ɛ k s/ | annecs | `necs` (inside a syllable) | nn=/n/ · e=/ɛ/ · c=/k/ · s=/s/ | two back | c=265 T=16 | min 136 | 0.920 |
| anthracite | /æ n θ r ə s aɪ t/ | anthrocyte | `rocy` (inside a syllable) | r=/r/ · o=/ə/ · c=/s/ · y=/aɪ/ | two back | c=13 T=8 | min 338 | 0.504 |
| antipasto | /æ n t i: p ɑ s t əʊ/ | antiposto | `tipo` (inside a syllable) | t=/t/ · i=/i:/ · p=/p/ · o=/ɑ/ | two back | c=8 T=5 | min 864 | 0.680 |
| apoplectic | /æ p ə p l ɛ k t ɪ k/ | apaplectic | `papl` (inside a syllable) | p=/p/ · a=/ə/ · p=/p/ · l=/l/ | two back | c=58 T=21 | min 3411 | 1.000 |
| assault | /ə s ɔ l t/ | asalt | `^asa` (start) | # · a=/ə/ · s=/s/ · a=/ɔ/ | two back | c=79 T=21 | min 209 | 0.994 |
| austral | /ɔ s t r ə l/ | awestryl | `tryl` (inside a syllable) | t=/t/ · r=/r/ · y=/ə/ · l=/l/ | two back | c=2 T=2 | min 42 | 0.966 |
| biotechnological | /b aɪ əʊ t ɛ k n ə l ɑ dʒ ɪ k ə l/ | biotechnalogical | `hnal` (syllable boundary) | ch=/k/ · n=/n/ · a=/ə/ · l=/l/ | two back | c=223 T=27 | min 194 | 0.987 |
| boondocks | /b u n d ɑ k s/ | boondox | `ndox` (inside a syllable) | n=/n/ · d=/d/ · o=/ɑ/ · x=/k s/ | two back | c=75 T=20 | min 415, two-sound | 0.000 |
| bridesmaid | /b r aɪ d z m eɪ d/ | bridsmade | `idsm` (syllable boundary) | i=/aɪ/ · d=/d/ · s=/z/ · m=/m/ | two back | c=12 T=2 | min 603 | 1.000 |