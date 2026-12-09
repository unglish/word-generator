# Odd spots on 192 generated roots

### trigram D1

18 of 192 roots odd (9.4%), 23 odd spots.

| Cause | Spots | Share of spots | Roots (first cause) | Share of odd roots | Roots with any |
| --- | ---: | ---: | ---: | ---: | ---: |
| aligner error pair | 0 | 0.0% | 0 | 0.0% | 0 |
| odd group inside one pair | 0 | 0.0% | 0 | 0.0% | 0 |
| junction never seen, even one pair back | 6 | 26.1% | 6 | 33.3% | 6 |
| needs two pairs back: history seen, this pair never after it | 13 | 56.5% | 10 | 55.6% | 11 |
| needs two pairs back: history never seen | 4 | 17.4% | 2 | 11.1% | 4 |
| needs three pairs back (longer than the chain reads) | 0 | 0.0% | 0 | 0.0% | 0 |
| seen in context, rare anyway | 0 | 0.0% | 0 | 0.0% | 0 |

Attributes of all odd spots:

- pairs spanned (root edges count as one): 3 tokens 19 (82.6%), 2 tokens 4 (17.4%)
- level the last pair's draw was seen at: one pair back only 17 (73.9%), neither 6 (26.1%)
- two-pair history of that draw: seen 19 (82.6%), never seen or none 4 (17.4%)
- smallest table count among its pairs: ≥100 15 (65.2%), <10 4 (17.4%), 10–99 4 (17.4%)
- a two-sound pair among its pairs: no 18 (78.3%), yes 5 (21.7%)
- a silent-letter group among its pairs: no 23 (100.0%)
- a pair mostly from known-misaligned roots: no 23 (100.0%)
- position: syllable boundary 11 (47.8%), inside a syllable 9 (39.1%), start 2 (8.7%), end 1 (4.3%)

Backoff spots (the three junction causes) by smallest pair count:

- ≥100: 15 (65.2%), <10: 4 (17.4%), 10–99: 4 (17.4%)
- no silent: 23 (100.0%)
- syllable boundary: 11 (47.8%), end: 1 (4.3%), inside a syllable: 9 (39.1%), start: 2 (8.7%)

First 10 odd roots of each first cause, in seed order:

**junction never seen, even one pair back**

| Seed | Sounds | Spelling | Odd spot | Pairs (# = root edge) | Last draw seen | History | Pair counts | Drawn p |
| --- | --- | --- | --- | --- | --- | --- | --- | ---: |
| 804375 | /bɔɪn.ˈdʒɚ/ | boynger | `oyn` (inside a syllable) | oy=/ɔɪ/ · n=/n/ | neither | seen | min 63 | 0.998 |
| 804900 | /ˈʌ.fɚ.sɪ.həns/ | uffersyhance | `syh` (syllable boundary) | s=/s/ · y=/ɪ/ · h=/h/ | neither | seen | min 247 | 0.969 |
| 805050 | /ˈɛ.stɚk/ | esterck | `rck` (inside a syllable) | er=/ɚ/ · ck=/k/ | neither | seen | min 501 | 0.003 |
| 805150 | /sɛn.ˈdɚb.si:/ | senderbcy | `rbc` (syllable boundary) | er=/ɚ/ · b=/b/ · c=/s/ | neither | seen | min 789 | 0.311 |
| 904300 | /ɚ.ˈweɪ/ | awrway | `wrw` (syllable boundary) | awr=/ɚ/ · w=/w/ | neither | seen | min 1 | 0.971 |
| 905025 | /ˈlaɪ.tʃə/ | lyecha | `yec` (syllable boundary) | ye=/aɪ/ · ch=/tʃ/ | neither | seen | min 7 | 0.393 |

**needs two pairs back: history seen, this pair never after it**

| Seed | Sounds | Spelling | Odd spot | Pairs (# = root edge) | Last draw seen | History | Pair counts | Drawn p |
| --- | --- | --- | --- | --- | --- | --- | --- | ---: |
| 604275 | /pɑ.lət.ˈskeɪ.zəʊ/ | politscazo | `caz` (syllable boundary) | c=/k/ · a=/eɪ/ · z=/z/ | one back | seen | min 229 | 0.848 |
| 704400 | /fʊ.mə.ˈpli:d.hənd/ | fummupleadhand | `mup` (syllable boundary) | mm=/m/ · u=/ə/ · p=/p/ | one back | seen | min 181 | 0.604 |
| 704750 | /ˌslɪk.ˈspɪm.dəl/ | slixpemdle | `ixp` (inside a syllable) | i=/ɪ/ · x=/k s/ · p=/p/ | one back | seen | min 450, two-sound | 0.997 |
| 705000 | /ˈhɛk.sæ.nɪp/ | hexanip | `xan` (syllable boundary) | x=/k s/ · a=/æ/ · n=/n/ | one back | seen | min 450, two-sound | 0.817 |
| 705050 | /mə.ˈzeɪ.keɪ.ʃəs/ | mizacacious | `zac` (syllable boundary) | z=/z/ · a=/eɪ/ · c=/k/ | one back | seen | min 229 | 0.979 |
| 804500 | /ˈæk.sɪk.sən.jə.bæn.də/ | axixeniobanda | `xix` (inside a syllable) | x=/k s/ · i=/ɪ/ · x=/k s/ | one back | seen | min 450, two-sound | 0.002 |
| 804525 | /ˈmɛk.ʃəl/ | mexal | `mex` (inside a syllable) | m=/m/ · e=/ɛ/ · x=/k ʃ/ | one back | seen | min 6, two-sound | 0.058 |
| 804750 | /ˈɚl.ˌreɪt/ | earlrate | `rlr` (syllable boundary) | ear=/ɚ/ · l=/l/ · r=/r/ | one back | seen | min 24 | 0.961 |
| 904225 | /ˌɪ.ˈzi:/ | izzy | `^iz` (start) | # · i=/ɪ/ · zz=/z/ | one back | seen | min 43 | 0.769 |
| 904875 | /ˈnɑp.mɪd/ | nopmid | `pmi` (inside a syllable) | p=/p/ · m=/m/ · i=/ɪ/ | one back | seen | min 4103 | 0.834 |

**needs two pairs back: history never seen**

| Seed | Sounds | Spelling | Odd spot | Pairs (# = root edge) | Last draw seen | History | Pair counts | Drawn p |
| --- | --- | --- | --- | --- | --- | --- | --- | ---: |
| 605000 | /ˈtræ.nɚv/ | tranaerv | `rv$` (end) | aer=/ɚ/ · v=/v/ · # | one back | – | min 3 | end |
| 805075 | /ˈnur.tɚn/ | newrtern | `wrt` (syllable boundary) | ew=/u/ · r=/r/ · t=/t/ | one back | – | min 91 | 0.997 |

### trigram D2

65 of 192 roots odd (33.9%), 127 odd spots.

| Cause | Spots | Share of spots | Roots (first cause) | Share of odd roots | Roots with any |
| --- | ---: | ---: | ---: | ---: | ---: |
| aligner error pair | 2 | 1.6% | 1 | 1.5% | 1 |
| odd group inside one pair | 0 | 0.0% | 0 | 0.0% | 0 |
| junction never seen, even one pair back | 13 | 10.2% | 11 | 16.9% | 11 |
| needs two pairs back: history seen, this pair never after it | 55 | 43.3% | 34 | 52.3% | 36 |
| needs two pairs back: history never seen | 12 | 9.4% | 2 | 3.1% | 10 |
| needs three pairs back (longer than the chain reads) | 45 | 35.4% | 17 | 26.2% | 37 |
| seen in context, rare anyway | 0 | 0.0% | 0 | 0.0% | 0 |

Attributes of all odd spots:

- pairs spanned (root edges count as one): 4 tokens 81 (63.8%), 3 tokens 40 (31.5%), 2 tokens 6 (4.7%)
- level the last pair's draw was seen at: one pair back only 67 (52.8%), two pairs back 45 (35.4%), neither 15 (11.8%)
- two-pair history of that draw: seen 115 (90.6%), never seen or none 12 (9.4%)
- smallest table count among its pairs: ≥100 87 (68.5%), 10–99 32 (25.2%), <10 8 (6.3%)
- a two-sound pair among its pairs: no 107 (84.3%), yes 20 (15.7%)
- a silent-letter group among its pairs: no 107 (84.3%), yes 20 (15.7%)
- a pair mostly from known-misaligned roots: no 125 (98.4%), yes 2 (1.6%)
- position: inside a syllable 77 (60.6%), syllable boundary 33 (26.0%), end 11 (8.7%), start 6 (4.7%)

Backoff spots (the three junction causes) by smallest pair count:

- ≥100: 51 (63.8%), 10–99: 22 (27.5%), <10: 7 (8.8%)
- no silent: 72 (90.0%), silent: 8 (10.0%)
- syllable boundary: 25 (31.3%), inside a syllable: 45 (56.3%), end: 4 (5.0%), start: 6 (7.5%)

First 10 odd roots of each first cause, in seed order:

**aligner error pair**

| Seed | Sounds | Spelling | Odd spot | Pairs (# = root edge) | Last draw seen | History | Pair counts | Drawn p |
| --- | --- | --- | --- | --- | --- | --- | --- | ---: |
| 804000 | /ˈkaʊ.swəld/ | cousewled | `sewl` (inside a syllable) | s=/s/ · ew=/w/ · le=/ə l/ | neither | seen | min 35, bad ew=/w/, silent, two-sound | 0.000 |

**junction never seen, even one pair back**

| Seed | Sounds | Spelling | Odd spot | Pairs (# = root edge) | Last draw seen | History | Pair counts | Drawn p |
| --- | --- | --- | --- | --- | --- | --- | --- | ---: |
| 605100 | /ˈlɑn.wəl/ | lonwhal | `nwha` (inside a syllable) | n=/n/ · wh=/w/ · a=/ə/ | neither | seen | min 94, silent | 0.426 |
| 704450 | /ˈkraɪ.tɚn/ | criteearn | `teea` (inside a syllable) | te=/t/ · ear=/ɚ/ | neither | seen | min 24, silent | 0.006 |
| 804375 | /bɔɪn.ˈdʒɚ/ | boynger | `boyn` (inside a syllable) | b=/b/ · oy=/ɔɪ/ · n=/n/ | neither | seen | min 63 | 0.998 |
| 804525 | /ˈmɛk.ʃəl/ | mexal | `mexa` (inside a syllable) | m=/m/ · e=/ɛ/ · x=/k ʃ/ · a=/ə/ | neither | seen | min 6, two-sound | 0.426 |
| 804900 | /ˈʌ.fɚ.sɪ.həns/ | uffersyhance | `rsyh` (syllable boundary) | er=/ɚ/ · s=/s/ · y=/ɪ/ · h=/h/ | neither | seen | min 247 | 0.969 |
| 805050 | /ˈɛ.stɚk/ | esterck | `erck` (inside a syllable) | er=/ɚ/ · ck=/k/ | neither | seen | min 501 | 0.003 |
| 805075 | /ˈnur.tɚn/ | newrtern | `newr` (inside a syllable) | n=/n/ · ew=/u/ · r=/r/ | neither | seen | min 91 | 0.963 |
| 805150 | /sɛn.ˈdɚb.si:/ | senderbcy | `erbc` (syllable boundary) | er=/ɚ/ · b=/b/ · c=/s/ | neither | seen | min 789 | 0.311 |
| 904300 | /ɚ.ˈweɪ/ | awrway | `awrw` (syllable boundary) | awr=/ɚ/ · w=/w/ | neither | seen | min 1 | 0.971 |
| 904825 | /ˈpeɪ.dʒɚ/ | payger | `payg` (syllable boundary) | p=/p/ · ay=/eɪ/ · g=/dʒ/ | neither | seen | min 209 | 0.636 |

**needs two pairs back: history seen, this pair never after it**

| Seed | Sounds | Spelling | Odd spot | Pairs (# = root edge) | Last draw seen | History | Pair counts | Drawn p |
| --- | --- | --- | --- | --- | --- | --- | --- | ---: |
| 604050 | /ɪ.ˈvɔɪ.tə/ | evoita | `voit` (syllable boundary) | v=/v/ · oi=/ɔɪ/ · t=/t/ | one back | seen | min 135 | 0.993 |
| 604200 | /ˈrɔ.rɔɪ/ | roroy | `oroy` (inside a syllable) | o=/ɔ/ · r=/r/ · oy=/ɔɪ/ | one back | seen | min 63 | 0.955 |
| 604250 | /ˈɪ.dʒəl.ˌfi:s.tʃəp/ | idulfeastiop | `tiop` (inside a syllable) | ti=/tʃ/ · o=/ə/ · p=/p/ | one back | seen | min 24, silent | 0.995 |
| 604275 | /pɑ.lət.ˈskeɪ.zəʊ/ | politscazo | `scaz` (syllable boundary) | s=/s/ · c=/k/ · a=/eɪ/ · z=/z/ | one back | seen | min 229 | 0.848 |
| 604375 | /ˈpraɪ.vɪ.ˌhaɪd/ | privehide | `iveh` (syllable boundary) | i=/aɪ/ · v=/v/ · e=/ɪ/ · h=/h/ | one back | seen | min 1117 | 1.000 |
| 604650 | /ˈwaɪ.mɚ.gən/ | wimergon | `wime` (inside a syllable) | w=/w/ · i=/aɪ/ · m=/m/ · er=/ɚ/ | one back | seen | min 826 | 0.743 |
| 604875 | /ˈsɚd.ləld/ | sardlald | `dlal` (inside a syllable) | d=/d/ · l=/l/ · a=/ə/ · l=/l/ | one back | seen | min 3789 | 0.990 |
| 604900 | /su.ˈneɪs.ˌθɪt/ | soonaysthet | `onay` (inside a syllable) | oo=/u/ · n=/n/ · ay=/eɪ/ | one back | seen | min 209 | 0.434 |
| 704150 | /ˈdɛl.ˌwɑn/ | dealwon | `ealw` (syllable boundary) | ea=/ɛ/ · l=/l/ · w=/w/ | one back | seen | min 200 | 0.604 |
| 704175 | /ˈvɚk/ | virk | `virk` (inside a syllable) | v=/v/ · ir=/ɚ/ · k=/k/ | one back | seen | min 165 | 0.684 |

**needs two pairs back: history never seen**

| Seed | Sounds | Spelling | Odd spot | Pairs (# = root edge) | Last draw seen | History | Pair counts | Drawn p |
| --- | --- | --- | --- | --- | --- | --- | --- | ---: |
| 605000 | /ˈtræ.nɚv/ | tranaerv | `erv$` (end) | aer=/ɚ/ · v=/v/ · # | one back | – | min 3 | end |
| 904325 | /ˌʌ.ˈdaʊ/ | odau | `^oda` (start) | # · o=/ʌ/ · d=/d/ · au=/aʊ/ | one back | – | min 13 | 0.268 |

**needs three pairs back (longer than the chain reads)**

| Seed | Sounds | Spelling | Odd spot | Pairs (# = root edge) | Last draw seen | History | Pair counts | Drawn p |
| --- | --- | --- | --- | --- | --- | --- | --- | ---: |
| 604350 | /ˈkɛn.tɪz/ | kentiz | `tiz$` (end) | t=/t/ · i=/ɪ/ · z=/z/ · # | two back | seen | min 229 | end |
| 604550 | /ˈdɔ.ri:.fɪ.bəl/ | dorefible | `fibl` (inside a syllable) | f=/f/ · i=/ɪ/ · b=/b/ · le=/ə l/ | two back | seen | min 608, two-sound | 0.000 |
| 604825 | /ˈkæ.ˌvæ.mə.pənt/ | calvamipant | `lvam` (syllable boundary) | al=/æ/ · v=/v/ · a=/æ/ · m=/m/ | two back | seen | min 12, silent | 0.956 |
| 605025 | /sæ.ˈvɚn.sə/ | savernsa | `nsa$` (end) | n=/n/ · s=/s/ · a=/ə/ · # | two back | seen | min 3789 | end |
| 704425 | /ˈhæ.fən.ˌveɪndʒ/ | halfenvange | `lfen` (inside a syllable) | al=/æ/ · f=/f/ · e=/ə/ · n=/n/ | two back | seen | min 12, silent | 1.000 |
| 704800 | /ˈkɚ.mə.plən/ | courmiplan | `rmip` (syllable boundary) | our=/ɚ/ · m=/m/ · i=/ə/ · p=/p/ | two back | seen | min 24 | 1.000 |
| 704825 | /ˈflɪl.sprəl/ | flillsprel | `flil` (inside a syllable) | f=/f/ · l=/l/ · i=/ɪ/ · ll=/l/ | two back | seen | min 685 | 0.973 |
| 704875 | /ˈɚ.sə.dən/ | ersodon | `rsod` (syllable boundary) | er=/ɚ/ · s=/s/ · o=/ə/ · d=/d/ | two back | seen | min 2194 | 1.000 |
| 704975 | /ˈɪk.sti:f/ | extif | `xtif` (inside a syllable) | x=/k s/ · t=/t/ · i=/i:/ · f=/f/ | two back | seen | min 450, two-sound | 0.999 |
| 705100 | /ˈgrɑks/ | grox | `grox` (inside a syllable) | g=/g/ · r=/r/ · o=/ɑ/ · x=/k s/ | two back | seen | min 450, two-sound | 0.000 |

### bigram D1

18 of 192 roots odd (9.4%), 21 odd spots.

| Cause | Spots | Share of spots | Roots (first cause) | Share of odd roots | Roots with any |
| --- | ---: | ---: | ---: | ---: | ---: |
| aligner error pair | 0 | 0.0% | 0 | 0.0% | 0 |
| odd group inside one pair | 0 | 0.0% | 0 | 0.0% | 0 |
| junction never seen, even one pair back | 4 | 19.0% | 4 | 22.2% | 4 |
| needs two pairs back: history seen, this pair never after it | 0 | 0.0% | 0 | 0.0% | 0 |
| needs two pairs back: history never seen | 17 | 81.0% | 14 | 77.8% | 14 |
| needs three pairs back (longer than the chain reads) | 0 | 0.0% | 0 | 0.0% | 0 |
| seen in context, rare anyway | 0 | 0.0% | 0 | 0.0% | 0 |

Attributes of all odd spots:

- pairs spanned (root edges count as one): 3 tokens 17 (81.0%), 2 tokens 4 (19.0%)
- level the last pair's draw was seen at: one pair back only 17 (81.0%), neither 4 (19.0%)
- two-pair history of that draw: never seen or none 21 (100.0%)
- smallest table count among its pairs: ≥100 14 (66.7%), 10–99 4 (19.0%), <10 3 (14.3%)
- a two-sound pair among its pairs: no 16 (76.2%), yes 5 (23.8%)
- a silent-letter group among its pairs: no 21 (100.0%)
- a pair mostly from known-misaligned roots: no 21 (100.0%)
- position: syllable boundary 8 (38.1%), inside a syllable 7 (33.3%), start 4 (19.0%), end 2 (9.5%)

Backoff spots (the three junction causes) by smallest pair count:

- ≥100: 14 (66.7%), <10: 3 (14.3%), 10–99: 4 (19.0%)
- no silent: 21 (100.0%)
- start: 4 (19.0%), syllable boundary: 8 (38.1%), end: 2 (9.5%), inside a syllable: 7 (33.3%)

First 10 odd roots of each first cause, in seed order:

**junction never seen, even one pair back**

| Seed | Sounds | Spelling | Odd spot | Pairs (# = root edge) | Last draw seen | History | Pair counts | Drawn p |
| --- | --- | --- | --- | --- | --- | --- | --- | ---: |
| 604325 | /ˈkrutʃ/ | crucc | `cc$` (end) | cc=/tʃ/ · # | neither | – | min 2 | end |
| 604725 | /ˈkɚ.nə/ | currna | `rrn` (syllable boundary) | urr=/ɚ/ · n=/n/ | neither | – | min 41 | 0.933 |
| 704450 | /ˈkraɪ.tɚn/ | crighterrn | `rrn` (inside a syllable) | err=/ɚ/ · n=/n/ | neither | – | min 14 | 0.863 |
| 904300 | /ɚ.ˈweɪ/ | awrway | `wrw` (syllable boundary) | awr=/ɚ/ · w=/w/ | neither | – | min 1 | 0.955 |

**needs two pairs back: history never seen**

| Seed | Sounds | Spelling | Odd spot | Pairs (# = root edge) | Last draw seen | History | Pair counts | Drawn p |
| --- | --- | --- | --- | --- | --- | --- | --- | ---: |
| 604100 | /ˈfaɪ.dəs/ | fydess | `^fy` (start) | # · f=/f/ · y=/aɪ/ | one back | – | min 363 | 0.667 |
| 604275 | /pɑ.lət.ˈskeɪ.zəʊ/ | poletscazo | `caz` (syllable boundary) | c=/k/ · a=/eɪ/ · z=/z/ | one back | – | min 229 | 0.896 |
| 605000 | /ˈtræ.nɚv/ | tranurv | `rv$` (end) | ur=/ɚ/ · v=/v/ · # | one back | – | min 365 | end |
| 704750 | /ˌslɪk.ˈspɪm.dəl/ | slixpimdle | `ixp` (inside a syllable) | i=/ɪ/ · x=/k s/ · p=/p/ | one back | – | min 450, two-sound | 0.999 |
| 705000 | /ˈhɛk.sæ.nɪp/ | hexanip | `xan` (syllable boundary) | x=/k s/ · a=/æ/ · n=/n/ | one back | – | min 450, two-sound | 0.942 |
| 705050 | /mə.ˈzeɪ.keɪ.ʃəs/ | mizacacious | `zac` (syllable boundary) | z=/z/ · a=/eɪ/ · c=/k/ | one back | – | min 229 | 0.498 |
| 804500 | /ˈæk.sɪk.sən.jə.bæn.də/ | axixiniobanda | `xix` (inside a syllable) | x=/k s/ · i=/ɪ/ · x=/k s/ | one back | – | min 450, two-sound | 0.004 |
| 804525 | /ˈmɛk.ʃəl/ | mexil | `mex` (inside a syllable) | m=/m/ · e=/ɛ/ · x=/k ʃ/ | one back | – | min 6, two-sound | 0.082 |
| 804675 | /bɑr.ˈdrəʊld/ | bardrowld | `wld` (inside a syllable) | ow=/əʊ/ · l=/l/ · d=/d/ | one back | – | min 157 | 0.995 |
| 804750 | /ˈɚl.ˌreɪt/ | earlrate | `rlr` (syllable boundary) | ear=/ɚ/ · l=/l/ · r=/r/ | one back | – | min 24 | 0.987 |

### bigram D2

72 of 192 roots odd (37.5%), 142 odd spots.

| Cause | Spots | Share of spots | Roots (first cause) | Share of odd roots | Roots with any |
| --- | ---: | ---: | ---: | ---: | ---: |
| aligner error pair | 0 | 0.0% | 0 | 0.0% | 0 |
| odd group inside one pair | 0 | 0.0% | 0 | 0.0% | 0 |
| junction never seen, even one pair back | 8 | 5.6% | 8 | 11.1% | 8 |
| needs two pairs back: history seen, this pair never after it | 0 | 0.0% | 0 | 0.0% | 0 |
| needs two pairs back: history never seen | 134 | 94.4% | 64 | 88.9% | 71 |
| needs three pairs back (longer than the chain reads) | 0 | 0.0% | 0 | 0.0% | 0 |
| seen in context, rare anyway | 0 | 0.0% | 0 | 0.0% | 0 |

Attributes of all odd spots:

- pairs spanned (root edges count as one): 4 tokens 99 (69.7%), 3 tokens 40 (28.2%), 2 tokens 3 (2.1%)
- level the last pair's draw was seen at: one pair back only 134 (94.4%), neither 8 (5.6%)
- two-pair history of that draw: never seen or none 142 (100.0%)
- smallest table count among its pairs: ≥100 110 (77.5%), 10–99 26 (18.3%), <10 6 (4.2%)
- a two-sound pair among its pairs: no 125 (88.0%), yes 17 (12.0%)
- a silent-letter group among its pairs: no 125 (88.0%), yes 17 (12.0%)
- a pair mostly from known-misaligned roots: no 142 (100.0%)
- position: inside a syllable 88 (62.0%), syllable boundary 29 (20.4%), end 15 (10.6%), start 10 (7.0%)

Backoff spots (the three junction causes) by smallest pair count:

- ≥100: 110 (77.5%), 10–99: 26 (18.3%), <10: 6 (4.2%)
- no silent: 125 (88.0%), silent: 17 (12.0%)
- syllable boundary: 29 (20.4%), start: 10 (7.0%), inside a syllable: 88 (62.0%), end: 15 (10.6%)

First 10 odd roots of each first cause, in seed order:

**junction never seen, even one pair back**

| Seed | Sounds | Spelling | Odd spot | Pairs (# = root edge) | Last draw seen | History | Pair counts | Drawn p |
| --- | --- | --- | --- | --- | --- | --- | --- | ---: |
| 604325 | /ˈkrutʃ/ | crucc | `ucc$` (end) | u=/u/ · cc=/tʃ/ · # | neither | – | min 2 | end |
| 604725 | /ˈkɚ.nə/ | currna | `urrn` (syllable boundary) | urr=/ɚ/ · n=/n/ | neither | – | min 41 | 0.933 |
| 704450 | /ˈkraɪ.tɚn/ | crighterrn | `errn` (inside a syllable) | err=/ɚ/ · n=/n/ | neither | – | min 14 | 0.863 |
| 704850 | /ˈsmɛn.dʒə.beɪ/ | smengiba | `iba$` (end) | i=/ə/ · b=/b/ · a=/eɪ/ · # | neither | – | min 1814 | end |
| 804075 | /ˈsəʊʒ.mɛd/ | sosmed | `sosm` (syllable boundary) | s=/s/ · o=/əʊ/ · s=/ʒ/ · m=/m/ | neither | – | min 33 | 0.904 |
| 804525 | /ˈmɛk.ʃəl/ | mexil | `mexi` (inside a syllable) | m=/m/ · e=/ɛ/ · x=/k ʃ/ · i=/ə/ | neither | – | min 6, two-sound | 0.047 |
| 904300 | /ɚ.ˈweɪ/ | awrway | `awrw` (syllable boundary) | awr=/ɚ/ · w=/w/ | neither | – | min 1 | 0.955 |
| 904825 | /ˈpeɪ.dʒɚ/ | payger | `payg` (syllable boundary) | p=/p/ · ay=/eɪ/ · g=/dʒ/ | neither | – | min 209 | 0.552 |

**needs two pairs back: history never seen**

| Seed | Sounds | Spelling | Odd spot | Pairs (# = root edge) | Last draw seen | History | Pair counts | Drawn p |
| --- | --- | --- | --- | --- | --- | --- | --- | ---: |
| 604050 | /ɪ.ˈvɔɪ.tə/ | ivoiti | `voit` (syllable boundary) | v=/v/ · oi=/ɔɪ/ · t=/t/ | one back | – | min 135 | 0.995 |
| 604100 | /ˈfaɪ.dəs/ | fydess | `^fyd` (start) | # · f=/f/ · y=/aɪ/ · d=/d/ | one back | – | min 363 | 0.996 |
| 604200 | /ˈrɔ.rɔɪ/ | roroy | `oroy` (inside a syllable) | o=/ɔ/ · r=/r/ · oy=/ɔɪ/ | one back | – | min 63 | 0.813 |
| 604250 | /ˈɪ.dʒəl.ˌfi:s.tʃəp/ | idulfiestiop | `dulf` (syllable boundary) | d=/dʒ/ · u=/ə/ · l=/l/ · f=/f/ | one back | – | min 42 | 0.826 |
| 604275 | /pɑ.lət.ˈskeɪ.zəʊ/ | poletscazo | `etsc` (inside a syllable) | e=/ə/ · t=/t/ · s=/s/ · c=/k/ | one back | – | min 1735 | 0.725 |
| 604300 | /ˈdɪn.wɛs/ | dinwess | `dinw` (syllable boundary) | d=/d/ · i=/ɪ/ · n=/n/ · w=/w/ | one back | – | min 826 | 0.673 |
| 604375 | /ˈpraɪ.vɪ.ˌhaɪd/ | privehid | `iveh` (syllable boundary) | i=/aɪ/ · v=/v/ · e=/ɪ/ · h=/h/ | one back | – | min 1117 | 1.000 |
| 604450 | /ˈhaɪ.lən.ʃɑb/ | hylenshob | `^hyl` (start) | # · h=/h/ · y=/aɪ/ · l=/l/ | one back | – | min 363 | 0.945 |
| 604550 | /ˈdɔ.ri:.fɪ.bəl/ | doreefible | `fibl` (inside a syllable) | f=/f/ · i=/ɪ/ · b=/b/ · le=/ə l/ | one back | – | min 608, two-sound | 0.000 |
| 604650 | /ˈwaɪ.mɚ.gən/ | wimergan | `wime` (inside a syllable) | w=/w/ · i=/aɪ/ · m=/m/ · er=/ɚ/ | one back | – | min 826 | 0.595 |
