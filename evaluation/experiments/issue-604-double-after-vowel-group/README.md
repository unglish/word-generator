# #604 W5: doubling after a vowel group, and ck after a long vowel (trigram only)

Branch `feat/604-double-after-vowel-group`, on `f2149f57`:
- `fbe111a9`: mark a letter that continues its pair in the letter histories
- `e38b7f3e`: give ck no chance after anything but a short vowel letter (taken from config `hardLetters` with `onlyAfterShortVowel`)

`npm run check` passed at e38b7f3e (see check.log).

## Held-out exact match (W2 scorer, family split, 5 replicates)
| main f2149f57 | marks fbe111a9 | marks + ck e38b7f3e |
| ---: | ---: | ---: |
| 41.87% | 41.96% | 41.98% |

## Speed (trigram, 16k words, best of 3)
main 0.413–0.418 ms/word; e38b7f3e 0.420–0.426 ms/word (about +2%). Letter-level derivation at build time goes from 6.9 to 9.7 ms.

## Hashes over seeds 2,604,000–2,607,999 (output / trace weights)
- legacy 849eed38915e0392 / e90174bf63f4df43: identical at all three commits
- bigram 76d9176a5af5e005 / cb744a8d776f263c: identical
- control f573dbf7b34c1a5b / cc61c7bb1b1ec104: identical
- trigram: main bc6b12f4a6e285db / ed238d19222c6745 → fbe111a9 08e3d475f06ba9d8 / 44fd307628ff79f0 → e38b7f3e 66e9572d5ee820f6 / f489c2d8b691360e

## Rule report rows (16,000 words, seed 7,604,000)

| Measure | Dictionary | main `f2149f57` | marks `fbe111a9` | marks + ck rule `e38b7f3e` | Band |
| --- | ---: | ---: | ---: | ---: | --- |
| `pattern:nc-to-nk` ◆ | 45 of 20848 (0.22%) | 8 of 16000 (0.05%) | 9 of 16000 (0.06%) | 9 of 16000 (0.06%) | ≤ 74.1 roots |
| `ng:ink-share` ◆ | 229 of 240 (95.4%) | 150 of 160 (93.8%) | 145 of 154 (94.2%) | 145 of 154 (94.2%) | 80.4%–100.0% |
| `pattern:ae-hard-c-to-k` | 0 of 20848 (0.00%) | 0 of 16000 (0.00%) | 0 of 16000 (0.00%) | 0 of 16000 (0.00%) | ≤ 5.0 roots |
| `pattern:ae-hard-g-to-gue` ◆ | 0 of 20848 (0.00%) | 1 of 16000 (0.01%) | 0 of 16000 (0.00%) | 0 of 16000 (0.00%) | ≤ 5.0 roots |
| `pattern:ie-ue-hard-c-to-k` | 0 of 20848 (0.00%) | 0 of 16000 (0.00%) | 0 of 16000 (0.00%) | 0 of 16000 (0.00%) | ≤ 5.0 roots |
| `pattern:magic-e` ◆ | 41 of 20848 (0.20%) | 44 of 16000 (0.27%) | 39 of 16000 (0.24%) | 39 of 16000 (0.24%) | ≤ 67.9 roots |
| `silent-e:closed-e-digraph` ◆ | 93 of 3154 (2.9%) | 108 of 3154 (3.4%) | 91 of 3178 (2.9%) | 91 of 3177 (2.9%) | 0.0%–17.9% |
| `silent-e:split-share` ◆ | 1938 of 3154 (61.4%) | 1739 of 3154 (55.1%) | 1767 of 3178 (55.6%) | 1766 of 3177 (55.6%) | 46.4%–76.4% |
| `pattern:magic-e-ie-ue` ◆ | 31 of 20848 (0.15%) | 25 of 16000 (0.16%) | 22 of 16000 (0.14%) | 22 of 16000 (0.14%) | ≤ 52.6 roots |
| `pattern:ie-ue-before-e-coda` | 0 of 20848 (0.00%) | 0 of 16000 (0.00%) | 0 of 16000 (0.00%) | 0 of 16000 (0.00%) | ≤ 5.0 roots |
| `pattern:ae-before-e-coda` | 0 of 20848 (0.00%) | 0 of 16000 (0.00%) | 0 of 16000 (0.00%) | 0 of 16000 (0.00%) | ≤ 5.0 roots |
| `pattern:ae-unsplit-to-ai` ◆ | 4 of 20848 (0.02%) | 6 of 16000 (0.04%) | 7 of 16000 (0.04%) | 7 of 16000 (0.04%) | ≤ 11.1 roots |
| `pattern:oa-to-split` ◆ | 83 of 20848 (0.40%) | 64 of 16000 (0.40%) | 67 of 16000 (0.42%) | 67 of 16000 (0.42%) | ≤ 132.4 roots |
| `pattern:ew-cluster-simplify` | 0 of 20848 (0.00%) | 1 of 16000 (0.01%) | 1 of 16000 (0.01%) | 1 of 16000 (0.01%) | ≤ 5.0 roots |
| `pattern:ow-cluster-simplify` ◆ | 3 of 20848 (0.01%) | 2 of 16000 (0.01%) | 3 of 16000 (0.02%) | 3 of 16000 (0.02%) | ≤ 9.6 roots |
| `pattern:ks-to-x` ◆ | 35 of 20848 (0.17%) | 95 of 16000 (0.59%) **out** | 90 of 16000 (0.56%) **out** | 90 of 16000 (0.56%) **out** | ≤ 58.7 roots |
| `ks:x-share-root-final` ◆ | 98 of 121 (81.0%) | 45 of 75 (60.0%) **out** | 43 of 75 (57.3%) **out** | 43 of 75 (57.3%) **out** | 66.0%–96.0% |
| `ks:x-share-medial` ◆ | 355 of 441 (80.5%) | 131 of 241 (54.4%) **out** | 132 of 241 (54.8%) **out** | 132 of 241 (54.8%) **out** | 65.5%–95.5% |
| `ks:x-share-medial-at-sample-contexts` ◆ | 355 of 441 (80.5%); 57.8% at the sample's contexts | 131 of 241 (54.4%) | 132 of 241 (54.8%) | 132 of 241 (54.8%) | 42.8%–72.8% |
| `x:share-after-vowel` ◆ | 500 of 603 (82.9%) | 194 of 279 (69.5%) | 195 of 282 (69.1%) | 195 of 282 (69.1%) | ≤ 97.9% |
| `x:share-after-n` ◆ | 6 of 10 (60.0%) | 7 of 62 (11.3%) | 6 of 59 (10.2%) | 6 of 59 (10.2%) | ≤ 75.0% |
| `x:share-after-consonant` | 0 of 5 (0.0%) | 0 of 11 (0.0%) | 0 of 11 (0.0%) | 0 of 11 (0.0%) | ≤ 15.0% |
| `x:share-at-end` ◆ | 98 of 123 (79.7%) | 45 of 75 (60.0%) | 43 of 75 (57.3%) | 43 of 75 (57.3%) | ≤ 94.7% |
| `x:share-at-before-vowel` ◆ | 197 of 246 (80.1%) | 99 of 181 (54.7%) | 99 of 180 (55.0%) | 99 of 180 (55.0%) | ≤ 95.1% |
| `x:share-at-before-consonant` ◆ | 211 of 249 (84.7%) | 57 of 96 (59.4%) | 59 of 97 (60.8%) | 59 of 97 (60.8%) | ≤ 99.7% |
| `x:roots` ◆ | 527 of 20848 (2.53%) | 230 of 16000 (1.44%) | 234 of 16000 (1.46%) | 234 of 16000 (1.46%) | ≤ 2.53% |
| `pattern:cx-to-x` | 0 of 20848 (0.00%) | 0 of 16000 (0.00%) | 0 of 16000 (0.00%) | 0 of 16000 (0.00%) | ≤ 5.0 roots |
| `pattern:cst-to-xt` ◆ | 3 of 20848 (0.01%) | 2 of 16000 (0.01%) | 3 of 16000 (0.02%) | 3 of 16000 (0.02%) | ≤ 9.6 roots |
| `pattern:gz-to-x` ◆ | 1 of 20848 (0.00%) | 10 of 16000 (0.06%) **out** | 8 of 16000 (0.05%) **out** | 8 of 16000 (0.05%) **out** | ≤ 6.5 roots |
| `gz:x-share` ◆ | 53 of 54 (98.1%) | 25 of 36 (69.4%) **out** | 26 of 36 (72.2%) **out** | 26 of 36 (72.2%) **out** | 83.1%–100.0% |
| `pattern:sibilant-s-epenthesis` ◆ | 3 of 20848 (0.01%) | 1 of 16000 (0.01%) | 0 of 16000 (0.00%) | 0 of 16000 (0.00%) | ≤ 9.6 roots |
| `pattern:cw-before-u-to-kw` | 0 of 20848 (0.00%) | 0 of 16000 (0.00%) | 0 of 16000 (0.00%) | 0 of 16000 (0.00%) | ≤ 5.0 roots |
| `pattern:cw-to-qu` | 0 of 20848 (0.00%) | 0 of 16000 (0.00%) | 0 of 16000 (0.00%) | 0 of 16000 (0.00%) | ≤ 5.0 roots |
| `kw:qu-share` ◆ | 258 of 288 (89.6%) | 124 of 146 (84.9%) | 130 of 154 (84.4%) | 131 of 155 (84.5%) | 74.6%–100.0% |
| `kw:kw-letters` ◆ | 20 of 288 (6.9%) | 12 of 146 (8.2%) | 13 of 154 (8.4%) | 13 of 155 (8.4%) | 0.0%–21.9% |
| `pattern:no-final-v` | 2 of 20848 (0.01%) | 0 of 16000 (0.00%) | 0 of 16000 (0.00%) | 0 of 16000 (0.00%) | ≤ 8.1 roots |
| `pattern:no-final-j` | 2 of 20848 (0.01%) | 1 of 16000 (0.01%) | 1 of 16000 (0.01%) | 1 of 16000 (0.01%) | ≤ 8.1 roots |
| `pattern:no-final-i` ◆ | 79 of 20848 (0.38%) | 51 of 16000 (0.32%) | 48 of 16000 (0.30%) | 48 of 16000 (0.30%) | ≤ 126.3 roots |
| `pattern:ngx-to-nks` | 0 of 20848 (0.00%) | 0 of 16000 (0.00%) | 0 of 16000 (0.00%) | 0 of 16000 (0.00%) | ≤ 5.0 roots |
| `pattern:eng-to-ing` ◆ | 1 of 20848 (0.00%) | 1 of 16000 (0.01%) | 0 of 16000 (0.00%) | 0 of 16000 (0.00%) | ≤ 6.5 roots |
| `pattern:ngk-to-nk` | 0 of 20848 (0.00%) | 0 of 16000 (0.00%) | 0 of 16000 (0.00%) | 0 of 16000 (0.00%) | ≤ 5.0 roots |
| `pattern:ckt-to-ct` | 4 of 20848 (0.02%) | 5 of 16000 (0.03%) | 5 of 16000 (0.03%) | 5 of 16000 (0.03%) | ≤ 11.1 roots |
| `pattern:iy-to-y` | 4 of 20848 (0.02%) | 3 of 16000 (0.02%) | 3 of 16000 (0.02%) | 3 of 16000 (0.02%) | ≤ 11.1 roots |
| `pattern:uw-to-w` | 1 of 20848 (0.00%) | 0 of 16000 (0.00%) | 0 of 16000 (0.00%) | 0 of 16000 (0.00%) | ≤ 6.5 roots |
| `pattern:iw-to-w` ◆ | 6 of 20848 (0.03%) | 16 of 16000 (0.10%) **out** | 11 of 16000 (0.07%) | 11 of 16000 (0.07%) | ≤ 14.2 roots |
| `silent-e:hard-g-e` | 1 of 20848 (0.00%) | 0 of 16000 (0.00%) | 0 of 16000 (0.00%) | 0 of 16000 (0.00%) | ≤ 6.5 roots |
| `silent-e:final-v` | 2 of 20848 (0.01%) | 0 of 16000 (0.00%) | 0 of 16000 (0.00%) | 0 of 16000 (0.00%) | ≤ 8.1 roots |
| `silent-e:after-cluster-long` ◆ | 22 of 181 (12.2%) | 90 of 770 (11.7%) | 89 of 765 (11.6%) | 89 of 765 (11.6%) | 0.0%–27.2% |
| `hard-c:ck-not-after-short` ◆ | 1 of 20848 (0.00%) | 10 of 16000 (0.06%) **out** | 15 of 16000 (0.09%) **out** | 0 of 16000 (0.00%) | ≤ 6.5 roots |
| `hard-c-onset:k-before-ei-er` ◆ | 13 of 305 (4.3%) | 27 of 206 (13.1%) | 26 of 209 (12.4%) | 26 of 209 (12.4%) | 0.0%–19.3% |
| `hard-g:g-before-e-i-y` ◆ | 114 of 20848 (0.55%) | 108 of 16000 (0.68%) | 107 of 16000 (0.67%) | 107 of 16000 (0.67%) | ≤ 180.0 roots |
| `hard-g:u-after-ng` | 1 of 20848 (0.00%) | 0 of 16000 (0.00%) | 0 of 16000 (0.00%) | 0 of 16000 (0.00%) | ≤ 6.5 roots |
| `doubling:two-or-more` ◆ | 133 of 20848 (0.64%) | 100 of 16000 (0.63%) | 120 of 16000 (0.75%) | 116 of 16000 (0.73%) | ≤ 209.1 roots |
| `doubling:final-bdg` | 4 of 20848 (0.02%) | 4 of 16000 (0.03%) | 4 of 16000 (0.03%) | 4 of 16000 (0.03%) | ≤ 11.1 roots |
| `doubling:after-vowel-group` ◆ | 23 of 20848 (0.11%) | 57 of 16000 (0.36%) **out** | 39 of 16000 (0.24%) | 37 of 16000 (0.23%) | ≤ 40.3 roots |
| `doubling:before-consonant` ◆ | 431 of 20848 (2.07%) | 197 of 16000 (1.23%) | 221 of 16000 (1.38%) | 221 of 16000 (1.38%) | ≤ 666.6 roots |
| `doubling:medial-onset` ◆ | 988 of 3073 (32.2%) | 720 of 2202 (32.7%) | 743 of 2222 (33.4%) | 743 of 2221 (33.5%) | 17.2%–47.2% |
| `doubling:medial-closure` ◆ | 149 of 407 (36.6%) | 113 of 383 (29.5%) | 112 of 389 (28.8%) | 112 of 389 (28.8%) | 21.6%–51.6% |
| `budget:vowel-run-root` ◆ | 267 of 20848 (1.28%) | 90 of 16000 (0.56%) | 93 of 16000 (0.58%) | 93 of 16000 (0.58%) | ≤ 414.8 roots |
| `budget:consonant-run-root` ◆ | 159 of 20848 (0.76%) | 130 of 16000 (0.81%) | 147 of 16000 (0.92%) | 147 of 16000 (0.92%) | ≤ 249.1 roots |
| `budget:final-consonants-root` ◆ | 205 of 20848 (0.98%) | 159 of 16000 (0.99%) | 179 of 16000 (1.12%) | 179 of 16000 (1.12%) | ≤ 319.7 roots |
| `junction:same-letter-two-sounds` ◆ | 94 of 20848 (0.45%) | 38 of 16000 (0.24%) | 39 of 16000 (0.24%) | 39 of 16000 (0.24%) | ≤ 149.3 roots |
| `junction:tripled-letter` | 0 of 20848 (0.00%) | 3 of 16000 (0.02%) | 3 of 16000 (0.02%) | 3 of 16000 (0.02%) | ≤ 5.0 roots |
| Measure (of 50,000 fixed roots) | pre-#614 1e979bd5 | #614 4b70c98a | main f2149f57 | marks fbe111a9 | marks+ck e38b7f3e |
| --- | ---: | ---: | ---: | ---: | ---: |
| two-or-more | 310 | 367 | 363 | 394 | 384 |
| consonant-run-5 | 336 | 382 | 394 | 415 | 416 |
| final-consonants-4 | 434 | 461 | 467 | 504 | 504 |
| before-consonant | 566 | 720 | 691 | 796 | 796 |
| any-doubled-consonant | 5690 | 5816 | 5802 | 5899 | 5893 |
| after-vowel-group | 87 | 131 | 135 | 75 | 75 |
| ck-not-after-short | 9 | 55 | 59 | 37 | 0 |
## 1. Every affected root, held fixed (50,000 legacy roots from seed 7,604,000, writer seed = index)

Each row is one root's sounds spelled by the trigram on main (`f2149f57`), after the letter marks (`fbe111a9`) and after the ck rule (`e38b7f3e`), with the same writer seed. Rows: every root that matches either measure on any side. `a` = doubled consonant or ck after a vowel of two or more letters; `c` = ck after anything but one short-vowel letter.

| # | main | marks | marks + ck rule | measures main → final |
| ---: | --- | --- | --- | --- |
| 582 | `fladock` (f=f l=l a=ɑ d=d o=əʊ ck=k) | `fladock` | `fladok` (f=f l=l a=ɑ d=d o=əʊ k=k) | ck-not-after-short → – |
| 706 | `yustows` (y=j u=u s=s t=t ow=aʊ s=z) | `yousstows` | `yousstows` (y=j ou=u ss=s t=t ow=aʊ s=z) | – → after-vowel-group |
| 725 | `drokeforeck` (d=d r=r o=əʊ k=k e=ə f=f ore=ɔ ck=k) | `drokuffock` | `drokuffock` (d=d r=r o=əʊ k=k u=ə ff=f o=ɔ ck=k) | after-vowel-group, ck-not-after-short → – |
| 1103 | `greasshy` (g=g r=r ea=i: ss=s h=h y=i:) | `greacehy` | `greacehy` (g=g r=r ea=i: ce=s h=h y=i:) | after-vowel-group → – |
| 1142 | `amalaucks` (a=æ m=m a=ə l=l au=ɔ ck=k s=s) | `amalaucce` | `amalaucce` (a=æ m=m a=ə l=l au=ɔ c=k ce=s) | after-vowel-group, ck-not-after-short → – |
| 1247 | `adaissor` (a=ə d=d ai=eɪ ss=s or=ɚ) | `adayzer` | `adayzer` (a=ə d=d ay=eɪ z=s er=ɚ) | after-vowel-group → – |
| 1482 | `stoota` (s=s t=t oo=u t=t a=ə) | `stoutta` | `stoutta` (s=s t=t ou=u tt=t a=ə) | – → after-vowel-group |
| 1600 | `outtovieverden` (ou=u tt=t o=ə v=v ie=i: v=v er=ɚ d=d e=ə n=n) | `outiviverden` | `outiviverden` (ou=u t=t i=ə v=v i=i: v=v er=ɚ d=d e=ə n=n) | after-vowel-group → – |
| 2071 | `daissm` (d=d ai=eɪ ss=s m=ə+m) | `daism` | `daism` (d=d ai=eɪ s=s m=ə+m) | after-vowel-group → – |
| 2145 | `hilack` (h=h i=aɪ l=l a=eɪ ck=k) | `hillack` | `hillak` (h=h i=aɪ ll=l a=eɪ k=k) | ck-not-after-short → – |
| 2548 | `poinjureck` (p=p oi=ɔɪ n=n j=dʒ ure=ɚ ck=k) | `poinjurk` | `poinjurk` (p=p oi=ɔɪ n=n j=dʒ ur=ɚ k=k) | after-vowel-group, ck-not-after-short → – |
| 2599 | `pracesettoage` (p=p r=r a=æ ce=s se=ɛ tt=t oa=əʊ ge=dʒ) | `pracetoge` | `pracetoge` (p=p r=r a=æ c=s e=ɛ t=t o=əʊ ge=dʒ) | after-vowel-group → – |
| 2711 | `bluzzarff` (b=b l=l u=ʌ zz=z ar=ɚ ff=f) | `bluzzarff` | `bluzzarff` (b=b l=l u=ʌ zz=z ar=ɚ ff=f) | after-vowel-group → after-vowel-group |
| 2822 | `sexcissine` (s=s e=ɛ x=k+s ci=aɪ ss=s i=i: ne=n) | `sexcissine` | `sexcissine` (s=s e=ɛ x=k+s ci=aɪ ss=s i=i: ne=n) | after-vowel-group → after-vowel-group |
| 3143 | `caisson` (c=k ai=eɪ ss=s o=ə n=n) | `caisson` | `caisson` (c=k ai=eɪ ss=s o=ə n=n) | after-vowel-group → after-vowel-group |
| 3361 | `colopprent` (c=k olo=ɚ pp=p r=r e=ɛ n=n t=t) | `corrprent` | `corrprent` (c=k orr=ɚ p=p r=r e=ɛ n=n t=t) | after-vowel-group → – |
| 4145 | `seawaic` (s=s ea=i: w=w ai=eɪ c=k) | `seawack` | `seawak` (s=s ea=i: w=w a=eɪ k=k) | – → – |
| 4512 | `etoregwoorrow` (e=ɛ t=t ore=ɚ g=ʒ w=w oo=ʊ rr=r ow=əʊ) | `etargwooro` | `etargwooro` (e=ɛ t=t ar=ɚ g=ʒ w=w oo=ʊ r=r o=əʊ) | after-vowel-group → – |
| 4559 | `heinnoymen` (h=h ei=aɪ nn=n oy=ɔɪ m=m e=ə n=n) | `hinnoymen` | `hinnoymen` (h=h i=aɪ nn=n oy=ɔɪ m=m e=ə n=n) | after-vowel-group → – |
| 5294 | `meaceabittaic` (m=m ea=i: ce=s a=ə b=b i=ɪ tt=t ai=eɪ c=k) | `mecibitack` | `mecibitac` (m=m e=i: c=s i=ə b=b i=ɪ t=t a=eɪ c=k) | – → – |
| 5626 | `eimeow` (ei=i: me=m ow=aʊ) | `eammow` | `eammow` (ea=i: mm=m ow=aʊ) | – → after-vowel-group |
| 5666 | `seappa` (s=s ea=i: pp=p a=ə) | `seapa` | `seapa` (s=s ea=i: p=p a=ə) | after-vowel-group → – |
| 6237 | `lusetheillhip` (l=l u=u s=s e=ɛ th=θ ei=aɪ ll=l h=h i=ə p=p) | `lusetheilhip` | `lusetheilhip` (l=l u=u s=s e=ɛ th=θ ei=aɪ l=l h=h i=ə p=p) | after-vowel-group → – |
| 6374 | `mallick` (m=m a=æ ll=l i=i: ck=k) | `mallic` | `mallic` (m=m a=æ ll=l i=i: c=k) | ck-not-after-short → – |
| 6456 | `couttrit` (c=k ou=u tt=t r=r i=ɪ t=t) | `couttrit` | `couttrit` (c=k ou=u tt=t r=r i=ɪ t=t) | after-vowel-group → after-vowel-group |
| 6508 | `deaggers` (d=d ea=i: gg=g er=ɚ s=z) | `deaguers` | `deaguers` (d=d ea=i: gu=g er=ɚ s=z) | after-vowel-group → – |
| 6698 | `crascetanormal` (c=k r=r a=æ s=s ce=ɛ t=t a=æ n=n or=ɚ m=m a=ə l=l) | `cracesettannermal` | `cracesettannermal` (c=k r=r a=æ ce=s se=ɛ tt=t a=æ nn=n er=ɚ m=m a=ə l=l) | – → after-vowel-group |
| 6875 | `afecktella` (a=ə f=f e=eɪ ck=k t=t e=ɛ ll=l a=ə) | `afecktella` | `afectella` (a=ə f=f e=eɪ c=k t=t e=ɛ ll=l a=ə) | ck-not-after-short → – |
| 7837 | `purpooff` (p=p ur=ɚ p=p oo=u ff=f) | `purpooff` | `purpooff` (p=p ur=ɚ p=p oo=u ff=f) | after-vowel-group → after-vowel-group |
| 8020 | `greldock` (g=g r=r e=ɛ l=l d=d o=əʊ ck=k) | `greldock` | `greldok` (g=g r=r e=ɛ l=l d=d o=əʊ k=k) | ck-not-after-short → – |
| 8333 | `kaippay` (k=k ai=aɪ pp=p ay=eɪ) | `kaipay` | `kaipay` (k=k ai=aɪ p=p ay=eɪ) | after-vowel-group → – |
| 8371 | `susiesce` (s=s u=u si=ʒ e=ɛ sce=s) | `suscess` | `suscess` (s=s u=u s=ʒ ce=ɛ ss=s) | – → after-vowel-group |
| 8672 | `varick` (v=v a=ɛ r=r i=i: ck=k) | `varick` | `varic` (v=v a=ɛ r=r i=i: c=k) | ck-not-after-short → – |
| 9246 | `awessure` (awe=ɔ ss=ʃ ure=ɚ) | `ausure` | `ausure` (au=ɔ s=ʃ ure=ɚ) | after-vowel-group → – |
| 9294 | `durssue` (d=d ur=ɚ ss=ʃ ue=u) | `durssue` | `durssue` (d=d ur=ɚ ss=ʃ ue=u) | after-vowel-group → after-vowel-group |
| 9498 | `kingreck` (k=k i=ɪ n=ŋ g=g r=r e=i: ck=k) | `kingric` | `kingric` (k=k i=ɪ n=ŋ g=g r=r i=i: c=k) | ck-not-after-short → – |
| 9594 | `partereck` (p=p ar=ɚ t=t ere=ɚ ck=k) | `partark` | `partark` (p=p ar=ɚ t=t ar=ɚ k=k) | after-vowel-group, ck-not-after-short → – |
| 9741 | `pricesetter` (p=p r=r i=aɪ ce=s se=ɛ tt=t er=ɚ) | `pricesetter` | `pricesetter` (p=p r=r i=aɪ ce=s se=ɛ tt=t er=ɚ) | after-vowel-group → after-vowel-group |
| 10432 | `rostoota` (r=r o=əʊ s=s t=t oo=u t=t a=ə) | `rostoutta` | `rostoutta` (r=r o=əʊ s=s t=t ou=u tt=t a=ə) | – → after-vowel-group |
| 10950 | `stuck` (s=s t=t u=u ck=k) | `stuck` | `stuke` (s=s t=t u=u ke=k) | ck-not-after-short → – |
| 11404 | `pharchicken` (ph=f a=ɑ r=r chi=ʃ ck=k e=ə n=n) | `pharshken` | `pharshken` (ph=f a=ɑ r=r sh=ʃ k=k e=ə n=n) | ck-not-after-short → – |
| 11825 | `lilligopernock` (l=l i=ɪ ll=l i=ə g=g o=əʊ p=p er=ɚ n=n o=əʊ ck=k) | `lilligopernock` | `lilligopernok` (l=l i=ɪ ll=l i=ə g=g o=əʊ p=p er=ɚ n=n o=əʊ k=k) | ck-not-after-short → – |
| 11963 | `huduessue` (h=h u=ʌ d=d ue=u ss=s ue=u) | `hudoussue` | `hudoussue` (h=h u=ʌ d=d ou=u ss=s ue=u) | after-vowel-group → after-vowel-group |
| 12279 | `erick` (e=ɛ r=r i=i: ck=k) | `eric` | `eric` (e=ɛ r=r i=i: c=k) | ck-not-after-short → – |
| 12519 | `schoonakeouzza` (s=s ch=k oo=u n=n a=eɪ ke=k ou=aʊ zz=z a=ɑ) | `schoonakeousa` | `schoonakeousa` (s=s ch=k oo=u n=n a=eɪ ke=k ou=aʊ s=z a=ɑ) | after-vowel-group → – |
| 12657 | `enomeassurinow` (e=ɛ n=n o=ə m=m ea=i: ss=ʃ u=ʊ r=r i=ə n=n ow=aʊ) | `enamichurinow` | `enamichurinow` (e=ɛ n=n a=ə m=m i=i: ch=ʃ u=ʊ r=r i=ə n=n ow=aʊ) | after-vowel-group → – |
| 13074 | `moussar` (m=m ou=u ss=s ar=ɚ) | `moussor` | `moussor` (m=m ou=u ss=s or=ɚ) | after-vowel-group → after-vowel-group |
| 13192 | `salvimevanock` (s=s al=æ v=v i=ɪ m=m e=ə v=v a=ə n=n o=əʊ ck=k) | `salvimevanock` | `salvimevanoc` (s=s al=æ v=v i=ɪ m=m e=ə v=v a=ə n=n o=əʊ c=k) | ck-not-after-short → – |
| 13251 | `reallersio` (r=r ea=ɪ ll=l er=ɚ si=ʒ o=əʊ) | `reallorzo` | `reallorzo` (r=r ea=ɪ ll=l or=ɚ z=ʒ o=əʊ) | after-vowel-group → after-vowel-group |
| 13654 | `sheidereck` (sh=ʃ ei=i: d=d ere=ɚ ck=k) | `sheedark` | `sheedark` (sh=ʃ ee=i: d=d ar=ɚ k=k) | after-vowel-group, ck-not-after-short → – |
| 14548 | `teammost` (t=t ea=i: mm=m o=əʊ s=s t=t) | `teamost` | `teamost` (t=t ea=i: m=m o=əʊ s=s t=t) | after-vowel-group → – |
| 14638 | `surnoy` (s=s ur=ɚ n=n oy=ɔɪ) | `cirrhnnoy` | `cirrhnnoy` (c=s irrh=ɚ nn=n oy=ɔɪ) | – → after-vowel-group |
| 14822 | `teassul` (t=t ea=ɛ ss=ʃ u=ʊ l=l) | `tessul` | `tessul` (t=t e=ɛ ss=ʃ u=ʊ l=l) | after-vowel-group → – |
| 15145 | `caisologa` (c=k ai=eɪ s=s o=ɑ l=l o=ə g=dʒ a=ə) | `caissaloga` | `caissaloga` (c=k ai=eɪ ss=s a=ɑ l=l o=ə g=dʒ a=ə) | – → after-vowel-group |
| 15590 | `aturescessip` (a=æ t=tʃ ure=ɚ s=s ce=ɪ ss=s i=i: p=p) | `atchercissip` | `atchercissip` (a=æ tch=tʃ er=ɚ c=s i=ɪ ss=s i=i: p=p) | after-vowel-group → – |
| 15611 | `cruely` (c=k r=r ue=u l=l y=aɪ) | `cruelleye` | `cruelleye` (c=k r=r ue=u ll=l eye=aɪ) | – → after-vowel-group |
| 15631 | `foricket` (f=f o=ɔ r=r i=aɪ ck=k e=ə t=t) | `foricket` | `foriket` (f=f o=ɔ r=r i=aɪ k=k e=ə t=t) | ck-not-after-short → – |
| 15640 | `denclock` (d=d e=ɪ n=n c=k l=l o=əʊ ck=k) | `denclock` | `dencloc` (d=d e=ɪ n=n c=k l=l o=əʊ c=k) | ck-not-after-short → – |
| 15768 | `naallic` (n=n aa=ɑ ll=l i=i: c=k) | `nallic` | `nallic` (n=n a=ɑ ll=l i=i: c=k) | after-vowel-group → – |
| 16040 | `earrowborce` (ea=ɪ rr=r ow=əʊ b=b o=ɔ r=r ce=s) | `eroborce` | `eroborce` (e=ɪ r=r o=əʊ b=b o=ɔ r=r ce=s) | after-vowel-group → – |
| 16203 | `reannay` (r=r ea=i: nn=n ay=eɪ) | `rennay` | `rennay` (r=r e=i: nn=n ay=eɪ) | after-vowel-group → – |
| 16251 | `cruelly` (c=k r=r ue=u ll=l y=i:) | `cruelly` | `cruelly` (c=k r=r ue=u ll=l y=i:) | after-vowel-group → after-vowel-group |
| 16437 | `podutoreck` (p=p o=ɑ d=dʒ u=u t=t ore=ɚ ck=k) | `podutyrc` | `podutyrc` (p=p o=ɑ d=dʒ u=u t=t yr=ɚ c=k) | after-vowel-group, ck-not-after-short → – |
| 16981 | `reallandar` (r=r ea=ɪ ll=l a=ə n=n d=d a=ɑ r=r) | `reallandar` | `reallandar` (r=r ea=ɪ ll=l a=ə n=n d=d a=ɑ r=r) | after-vowel-group → after-vowel-group |
| 17299 | `prelock` (p=p r=r e=ɪ l=l o=əʊ ck=k) | `prillock` | `preloc` (p=p r=r e=ɪ l=l o=əʊ c=k) | ck-not-after-short → – |
| 17481 | `tiennusiogy` (t=t ie=aɪ nn=n u=u si=ʒ o=ə g=dʒ y=i:) | `tineusiogy` | `tineusiogy` (t=t i=aɪ ne=n u=u si=ʒ o=ə g=dʒ y=i:) | after-vowel-group → – |
| 17505 | `prouffing` (p=p r=r ou=aʊ ff=f i=ɪ ng=ŋ) | `prowfing` | `prowfing` (p=p r=r ow=aʊ f=f i=ɪ ng=ŋ) | after-vowel-group → – |
| 17568 | `goutta` (g=g ou=u tt=t a=ə) | `goutta` | `goutta` (g=g ou=u tt=t a=ə) | after-vowel-group → after-vowel-group |
| 17645 | `olophatiptaock` (o=ɑ l=l o=ə ph=f a=æ t=t i=aɪ p=p t=t a=ʌ o=w+ʌ ck=k) | `olophatiptouock` | `olophatiptaoc` (o=ɑ l=l o=ə ph=f a=æ t=t i=aɪ p=p t=t a=ʌ o=w+ʌ c=k) | ck-not-after-short → – |
| 18990 | `manjureck` (m=m a=æ n=n j=dʒ ure=ɚ ck=k) | `mangark` | `mangark` (m=m a=æ n=n g=dʒ ar=ɚ k=k) | after-vowel-group, ck-not-after-short → – |
| 19136 | `traisray` (t=t r=r ai=eɪ s=s r=r ay=eɪ) | `traissray` | `traissray` (t=t r=r ai=eɪ ss=s r=r ay=eɪ) | – → after-vowel-group |
| 19342 | `jeappa` (j=dʒ ea=i: pp=p a=ə) | `jeepa` | `jeepa` (j=dʒ ee=i: p=p a=ə) | after-vowel-group → – |
| 19502 | `renixcellita` (r=r e=i: n=n i=ɪ x=k+s ce=ə ll=l i=ɪ t=t a=ə) | `renixelita` | `renixelita` (r=r e=i: n=n i=ɪ x=k+s e=ə l=l i=ɪ t=t a=ə) | after-vowel-group → – |
| 19844 | `ememimbock` (e=ɛ m=m e=ɛ m=m i=ɪ m=m b=b o=əʊ ck=k) | `ememimbock` | `ememimbok` (e=ɛ m=m e=ɛ m=m i=ɪ m=m b=b o=əʊ k=k) | ck-not-after-short → – |
| 19912 | `citanuckst` (c=s i=ɪ t=t a=ə n=n u=u ck=k s=s t=t) | `citinucst` | `citinucst` (c=s i=ɪ t=t i=ə n=n u=u c=k s=s t=t) | ck-not-after-short → – |
| 20232 | `plescelliza` (p=p l=l e=ɛ s=s ce=ə ll=l i=ɪ z=z a=ə) | `plesiliza` | `plesiliza` (p=p l=l e=ɛ s=s i=ə l=l i=ɪ z=z a=ə) | after-vowel-group → – |
| 20480 | `leisuress` (le=l i=i: s=z ure=ɚ ss=s) | `leazerse` | `leazerse` (l=l ea=i: z=z er=ɚ se=s) | after-vowel-group → – |
| 20645 | `tuccregerff` (t=t u=ʌ cc=k r=r e=ɛ g=dʒ er=ɚ ff=f) | `tuccrejuref` | `tuccrejuref` (t=t u=ʌ cc=k r=r e=ɛ j=dʒ ure=ɚ f=f) | after-vowel-group → – |
| 20858 | `nalypremoloreck` (n=n a=æ l=l y=ɪ p=p r=r e=ə m=m o=ʌ l=l ore=ɚ ck=k) | `nalypremullark` | `nalypremullark` (n=n a=æ l=l y=ɪ p=p r=r e=ə m=m u=ʌ ll=l ar=ɚ k=k) | after-vowel-group, ck-not-after-short → – |
| 20878 | `echmatmulack` (e=ɪ ch=k m=m a=eɪ t=t m=m u=ə l=l a=eɪ ck=k) | `echmatmulack` | `echmatmulac` (e=ɪ ch=k m=m a=eɪ t=t m=m u=ə l=l a=eɪ c=k) | ck-not-after-short → – |
| 21247 | `vebjeess` (v=v e=ɛ b=b j=dʒ ee=i: ss=s) | `vebbgiece` | `vebbgiece` (v=v e=ɛ bb=b g=dʒ ie=i: ce=s) | after-vowel-group → – |
| 21299 | `ontock` (o=əʊ n=n t=t o=əʊ ck=k) | `ontock` | `ontok` (o=əʊ n=n t=t o=əʊ k=k) | ck-not-after-short → – |
| 21473 | `scajurelly` (s=s c=k a=ə j=dʒ ure=ɚ ll=l y=aɪ) | `scajourlly` | `scajourlly` (s=s c=k a=ə j=dʒ our=ɚ ll=l y=aɪ) | after-vowel-group → after-vowel-group |
| 21591 | `frierrap` (f=f r=r ie=ɛ rr=r a=æ p=p) | `frierap` | `frierap` (f=f r=r ie=ɛ r=r a=æ p=p) | after-vowel-group → – |
| 21703 | `cousark` (c=k ou=ʌ s=s a=ɑ r=r k=k) | `coussark` | `coussark` (c=k ou=ʌ ss=s a=ɑ r=r k=k) | – → after-vowel-group |
| 22270 | `taintoress` (t=t ai=eɪ n=n t=t ore=ɚ ss=s) | `tainterse` | `tainterse` (t=t ai=eɪ n=n t=t er=ɚ se=s) | after-vowel-group → – |
| 22423 | `saissing` (s=s ai=eɪ ss=s i=ɪ ng=ŋ) | `saissing` | `saissing` (s=s ai=eɪ ss=s i=ɪ ng=ŋ) | after-vowel-group → after-vowel-group |
| 22647 | `dearrick` (d=d ea=ɪ rr=r i=ɪ ck=k) | `dearrick` | `dearrick` (d=d ea=ɪ rr=r i=ɪ ck=k) | after-vowel-group → after-vowel-group |
| 23025 | `surtherff` (s=s ur=ɚ th=ð er=ɚ ff=f) | `surtherff` | `surtherff` (s=s ur=ɚ th=ð er=ɚ ff=f) | after-vowel-group → after-vowel-group |
| 23049 | `renaissalavetum` (r=r e=ɛ n=n ai=ə ss=s a=ɑ l=l a=eɪ v=v e=i: t=t u=ə m=m) | `renaissalavetum` | `renaissalavetum` (r=r e=ɛ n=n ai=ə ss=s a=ɑ l=l a=eɪ v=v e=i: t=t u=ə m=m) | after-vowel-group → after-vowel-group |
| 23107 | `bluboimmert` (b=b l=l u=ʌ b=b oi=ɔɪ mm=m er=ɚ t=t) | `bluboimmert` | `bluboimmert` (b=b l=l u=ʌ b=b oi=ɔɪ mm=m er=ɚ t=t) | after-vowel-group → after-vowel-group |
| 23129 | `coomertereck` (c=k oo=u m=m er=ɚ t=t ere=ɚ ck=k) | `coomertark` | `coomertark` (c=k oo=u m=m er=ɚ t=t ar=ɚ k=k) | after-vowel-group, ck-not-after-short → – |
| 23306 | `cheama` (ch=tʃ ea=i: m=m a=ə) | `cheamma` | `cheamma` (ch=tʃ ea=i: mm=m a=ə) | – → after-vowel-group |
| 23571 | `certereck` (c=s er=ɚ t=t ere=ɚ ck=k) | `certark` | `certark` (c=s er=ɚ t=t ar=ɚ k=k) | after-vowel-group, ck-not-after-short → – |
| 23604 | `hescellen` (h=h e=ɛ s=s ce=ə ll=l e=ə n=n) | `hescellen` | `hescellen` (h=h e=ɛ s=s ce=ə ll=l e=ə n=n) | after-vowel-group → after-vowel-group |
| 24228 | `lalock` (l=l a=ɑ l=l o=əʊ ck=k) | `lollock` | `lalowk` (l=l a=ɑ l=l ow=əʊ k=k) | ck-not-after-short → – |
| 24268 | `rericket` (r=r e=ɪ r=r i=aɪ ck=k e=ə t=t) | `rericket` | `reriket` (r=r e=ɪ r=r i=aɪ k=k e=ə t=t) | ck-not-after-short → – |
| 24356 | `gabiennertillanoef` (g=g a=eɪ b=b ie=i: nn=n er=ɚ t=t i=ɪ ll=l a=ə n=n oe=u f=f) | `gabynertillanoef` | `gabynertillanoef` (g=g a=eɪ b=b y=i: n=n er=ɚ t=t i=ɪ ll=l a=ə n=n oe=u f=f) | after-vowel-group → – |
| 24780 | `tigimpturess` (t=t i=aɪ g=dʒ i=ə m=m pt=t ure=ɚ ss=s) | `tigimpterse` | `tigimpterse` (t=t i=aɪ g=dʒ i=ə m=m pt=t er=ɚ se=s) | after-vowel-group → – |
| 25840 | `acannmoussile` (a=æ c=k a=æ nn=n m=m ou=u ss=s i=ə le=l) | `acannmosil` | `acannmosil` (a=æ c=k a=æ nn=n m=m o=u s=s i=ə l=l) | after-vowel-group → – |
| 26044 | `reannoy` (r=r ea=i: nn=n oy=ɔɪ) | `reknoy` | `reknoy` (r=r e=i: kn=n oy=ɔɪ) | after-vowel-group → – |
| 26315 | `oryhock` (o=ɔ r=r y=i: h=h o=əʊ ck=k) | `oryhock` | `oryhok` (o=ɔ r=r y=i: h=h o=əʊ k=k) | ck-not-after-short → – |
| 26986 | `abyrff` (a=æ b=b yr=ɚ ff=f) | `aberrff` | `aberrff` (a=æ b=b err=ɚ ff=f) | after-vowel-group → after-vowel-group |
| 27342 | `elirack` (e=ɛ l=l i=aɪ r=r a=eɪ ck=k) | `elirac` | `elirac` (e=ɛ l=l i=aɪ r=r a=eɪ c=k) | ck-not-after-short → – |
| 27354 | `weiss` (w=w ei=i: ss=s) | `wiece` | `wiece` (w=w ie=i: ce=s) | after-vowel-group → – |
| 27399 | `mundics` (m=m u=ʌ n=n d=d ic=aɪ s=s) | `mundicss` | `mundicss` (m=m u=ʌ n=n d=d ic=aɪ ss=s) | – → after-vowel-group |
| 27498 | `roussor` (r=r ou=aʊ ss=s or=ɚ) | `roussor` | `roussor` (r=r ou=aʊ ss=s or=ɚ) | after-vowel-group → after-vowel-group |
| 27734 | `ebadock` (e=ɪ b=b a=æ d=d o=əʊ ck=k) | `ebaddock` | `ebadowc` (e=ɪ b=b a=æ d=d ow=əʊ c=k) | ck-not-after-short → – |
| 27856 | `teassote` (t=t ea=ɪ ss=ʃ o=əʊ te=t) | `teashote` | `teashote` (t=t ea=ɪ sh=ʃ o=əʊ te=t) | after-vowel-group → – |
| 27865 | `anscellsprel` (a=æ n=n s=s ce=ə ll=l s=s p=p r=r e=ə l=l) | `anscellsprel` | `anscellsprel` (a=æ n=n s=s ce=ə ll=l s=s p=p r=r e=ə l=l) | after-vowel-group → after-vowel-group |
| 27883 | `weareassue` (w=w ea=ɪ r=r ea=eɪ ss=ʃ ue=u) | `wearessue` | `wearessue` (w=w ea=ɪ r=r e=eɪ ss=ʃ ue=u) | after-vowel-group → – |
| 27957 | `keillber` (k=k ei=eɪ ll=l b=b er=ɚ) | `keilber` | `keilber` (k=k ei=eɪ l=l b=b er=ɚ) | after-vowel-group → – |
| 27959 | `badaissust` (b=b a=æ d=d ai=eɪ ss=s u=j+ə s=s t=t) | `badaissust` | `badaissust` (b=b a=æ d=d ai=eɪ ss=s u=j+ə s=s t=t) | after-vowel-group → after-vowel-group |
| 28016 | `bouffolk` (b=b ou=ʊ ff=f o=ɔ lk=k) | `boufolk` | `boufolk` (b=b ou=ʊ f=f o=ɔ lk=k) | after-vowel-group → – |
| 28158 | `fluoff` (f=f l=l uo=ɔ ff=f) | `fluof` | `fluof` (f=f l=l uo=ɔ f=f) | after-vowel-group → – |
| 28359 | `dealforeck` (d=d ea=i: l=l f=f ore=ɔ ck=k) | `dealfauc` | `dealfauc` (d=d ea=i: l=l f=f au=ɔ c=k) | after-vowel-group, ck-not-after-short → – |
| 28410 | `saummock` (s=s au=aʊ mm=m o=ə ck=k) | `saumach` | `saumach` (s=s au=aʊ m=m a=ə ch=k) | after-vowel-group → – |
| 28691 | `eallark` (ea=i: ll=l ar=ɚ k=k) | `elark` | `elark` (e=i: l=l ar=ɚ k=k) | after-vowel-group → – |
| 28914 | `taxuack` (t=t a=æ x=k+s u=ə+w a=eɪ ck=k) | `taxuach` | `taxuach` (t=t a=æ x=k+s u=ə+w a=eɪ ch=k) | ck-not-after-short → – |
| 29359 | `peamatstate` (p=p ea=ɛ m=m a=eɪ t=t s=s t=t a=eɪ te=t) | `peammatstate` | `peammatstate` (p=p ea=ɛ mm=m a=eɪ t=t s=s t=t a=eɪ te=t) | – → after-vowel-group |
| 30230 | `jonscess` (j=dʒ o=ɑ n=n s=s ce=ɛ ss=s) | `jonscess` | `jonscess` (j=dʒ o=ɑ n=n s=s ce=ɛ ss=s) | after-vowel-group → after-vowel-group |
| 30265 | `ascess` (a=ʌ s=s ce=ɛ ss=s) | `ascess` | `ascess` (a=ʌ s=s ce=ɛ ss=s) | after-vowel-group → after-vowel-group |
| 30770 | `retaissorse` (r=r e=i: t=t ai=eɪ ss=s o=ɔ r=r se=s) | `retasaurse` | `retasaurse` (r=r e=i: t=t a=eɪ s=s au=ɔ r=r se=s) | after-vowel-group → – |
| 30795 | `etitanock` (e=ɛ t=t i=ə t=t a=æ n=n o=əʊ ck=k) | `etitanock` | `etitanoc` (e=ɛ t=t i=ə t=t a=æ n=n o=əʊ c=k) | ck-not-after-short → – |
| 30804 | `soutte` (s=s ou=u tt=t e=eɪ) | `suitay` | `suitay` (s=s ui=u t=t ay=eɪ) | after-vowel-group → – |
| 31049 | `dopeevilisock` (d=d o=ɑ p=p ee=i: v=v i=ə l=l i=ɪ s=s o=əʊ ck=k) | `dopievalissock` | `dopievalisoc` (d=d o=ɑ p=p ie=i: v=v a=ə l=l i=ɪ s=s o=əʊ c=k) | ck-not-after-short → – |
| 31067 | `curpauff` (c=k ur=ɚ p=p au=ɔ ff=f) | `curpoff` | `curpoff` (c=k ur=ɚ p=p o=ɔ ff=f) | after-vowel-group → – |
| 31541 | `cucketersue` (c=k u=ʌ ck=k e=ə t=t er=ɚ s=s ue=u) | `cuckaterrssue` | `cuckaterrssue` (c=k u=ʌ ck=k a=ə t=t err=ɚ ss=s ue=u) | – → after-vowel-group |
| 31566 | `subicturef` (s=s u=ʌ b=b i=ɪ c=k t=t ure=ɚ f=f) | `subictaurff` | `subictaurff` (s=s u=ʌ b=b i=ɪ c=k t=t aur=ɚ ff=f) | – → after-vowel-group |
| 31742 | `erspixcellitin` (er=ɚ s=s p=p i=ɪ x=k+s ce=ə ll=l i=ɪ t=t i=ə n=n) | `erspixcellitin` | `erspixcellitin` (er=ɚ s=s p=p i=ɪ x=k+s ce=ə ll=l i=ɪ t=t i=ə n=n) | after-vowel-group → after-vowel-group |
| 32189 | `earrigy` (ea=ɪ rr=r i=ɪ g=dʒ y=i:) | `earrigy` | `earrigy` (ea=ɪ rr=r i=ɪ g=dʒ y=i:) | after-vowel-group → after-vowel-group |
| 32492 | `twoccur` (t=t wo=u cc=k ur=ɚ) | `toccur` | `toccur` (t=t o=u cc=k ur=ɚ) | after-vowel-group → – |
| 32628 | `brearrow` (b=b r=r ea=ɪ rr=r ow=əʊ) | `bryro` | `bryro` (b=b r=r y=ɪ r=r o=əʊ) | after-vowel-group → – |
| 33618 | `headder` (h=h ea=ɛ dd=d er=ɚ) | `header` | `header` (h=h ea=ɛ d=d er=ɚ) | after-vowel-group → – |
| 33740 | `hunnilmerick` (h=h u=ʌ nn=n i=ə l=l m=m e=ɛ r=r i=i: ck=k) | `hunnilmeric` | `hunnilmeric` (h=h u=ʌ nn=n i=ə l=l m=m e=ɛ r=r i=i: c=k) | ck-not-after-short → – |
| 33954 | `uniticker` (u=ʌ n=n i=ɪ t=t i=i: ck=k er=ɚ) | `unitiquer` | `unitiquer` (u=ʌ n=n i=ɪ t=t i=i: qu=k er=ɚ) | ck-not-after-short → – |
| 34043 | `drealloid` (d=d r=r ea=ɪ ll=l oi=ɔɪ d=d) | `drealloid` | `drealloid` (d=d r=r ea=ɪ ll=l oi=ɔɪ d=d) | after-vowel-group → after-vowel-group |
| 34081 | `shelousemiffed` (sh=ʃ e=ɛ l=l ou=u se=s m=m i=ɪ ffe=f d=t) | `sheloussmiffed` | `sheloussmiffed` (sh=ʃ e=ɛ l=l ou=u ss=s m=m i=ɪ ffe=f d=t) | – → after-vowel-group |
| 35076 | `bourrate` (b=b ou=ʊ rr=r a=eɪ te=t) | `burate` | `burate` (b=b u=ʊ r=r a=eɪ te=t) | after-vowel-group → – |
| 35140 | `smeally` (s=s m=m ea=ɪ ll=l y=aɪ) | `smilly` | `smilly` (s=s m=m i=ɪ ll=l y=aɪ) | after-vowel-group → – |
| 35301 | `dicayll` (d=d i=ɪ c=k ay=i: ll=l) | `dicayle` | `dicayle` (d=d i=ɪ c=k ay=i: le=l) | after-vowel-group → – |
| 36067 | `susoutta` (s=s u=ə s=s ou=u tt=t a=ə) | `susoutta` | `susoutta` (s=s u=ə s=s ou=u tt=t a=ə) | after-vowel-group → after-vowel-group |
| 36223 | `hairouess` (h=h ai=ɛ r=r oue=u ss=s) | `hairuice` | `hairuice` (h=h ai=ɛ r=r ui=u ce=s) | after-vowel-group → – |
| 37159 | `erryline` (e=ɪ rr=r y=i: l=l i=aɪ ne=n) | `earryline` | `earryline` (ea=ɪ rr=r y=i: l=l i=aɪ ne=n) | – → after-vowel-group |
| 37387 | `rholvercuicken` (rh=r o=əʊ l=l v=v er=ɚ c=k ui=ə ck=k e=ə n=n) | `rolvercocan` | `rolvercocan` (r=r o=əʊ l=l v=v er=ɚ c=k o=ə c=k a=ə n=n) | after-vowel-group, ck-not-after-short → – |
| 37575 | `whistrock` (wh=w i=aɪ s=s t=t r=r o=əʊ ck=k) | `whistrock` | `whistroc` (wh=w i=aɪ s=s t=t r=r o=əʊ c=k) | ck-not-after-short → – |
| 37684 | `braptock` (b=b r=r a=æ p=p t=t o=əʊ ck=k) | `braptoec` | `braptoec` (b=b r=r a=æ p=p t=t oe=əʊ c=k) | ck-not-after-short → – |
| 37724 | `squentaiff` (s=s q=k u=w e=ɛ n=n t=t ai=ɪ ff=f) | `squentiff` | `squentiff` (s=s q=k u=w e=ɛ n=n t=t i=ɪ ff=f) | after-vowel-group → – |
| 37728 | `voommate` (v=v oo=u mm=m a=eɪ te=t) | `voommate` | `voommate` (v=v oo=u mm=m a=eɪ te=t) | after-vowel-group → after-vowel-group |
| 38007 | `yulenick` (y=j u=u le=l n=n i=aɪ ck=k) | `yulenick` | `yulenike` (y=j u=u le=l n=n i=aɪ ke=k) | ck-not-after-short → – |
| 38129 | `truck` (t=t r=r u=u ck=k) | `truck` | `truke` (t=t r=r u=u ke=k) | ck-not-after-short → – |
| 38173 | `cuckamelounce` (c=k u=u ck=k a=ə m=m e=ɛ l=l ou=aʊ n=n ce=s) | `cuckamelounce` | `cucamelounce` (c=k u=u c=k a=ə m=m e=ɛ l=l ou=aʊ n=n ce=s) | ck-not-after-short → – |
| 38185 | `gagesettus` (g=g a=eɪ ge=dʒ se=ɛ tt=t u=u s=s) | `gajettuce` | `gajettuce` (g=g a=eɪ j=dʒ e=ɛ tt=t u=u ce=s) | after-vowel-group → – |
| 38361 | `poiceal` (p=p oi=ɔɪ ce=s a=ə l=l) | `poissle` | `poissle` (p=p oi=ɔɪ ss=s le=ə+l) | – → after-vowel-group |
| 38931 | `cossajotterpauff` (c=k o=ɑ ss=s a=ɑ j=dʒ o=ɔ tt=t er=ɚ p=p au=ɔ ff=f) | `cossajotterpoaf` | `cossajotterpoaf` (c=k o=ɑ ss=s a=ɑ j=dʒ o=ɔ tt=t er=ɚ p=p oa=ɔ f=f) | after-vowel-group → – |
| 39020 | `leillennive` (l=l ei=ɛ ll=l e=ɛ nn=n i=i: ve=v) | `leillennive` | `leillennive` (l=l ei=ɛ ll=l e=ɛ nn=n i=i: ve=v) | after-vowel-group → after-vowel-group |
| 39037 | `voyezzah` (v=v oye=ɔɪ zz=z ah=ɑ) | `voyezzah` | `voyezzah` (v=v oye=ɔɪ zz=z ah=ɑ) | after-vowel-group → after-vowel-group |
| 39048 | `nak` (n=n a=aɪ k=k) | `nack` | `nak` (n=n a=aɪ k=k) | – → – |
| 39191 | `sickass` (s=s i=aɪ ck=k a=æ ss=s) | `cycass` | `cycass` (c=s y=aɪ c=k a=æ ss=s) | ck-not-after-short → – |
| 39261 | `cololly` (c=k olo=ɚ ll=l y=aɪ) | `cololly` | `cololly` (c=k olo=ɚ ll=l y=aɪ) | after-vowel-group → after-vowel-group |
| 39617 | `cheappa` (ch=tʃ ea=i: pp=p a=ə) | `cheapa` | `cheapa` (ch=tʃ ea=i: p=p a=ə) | after-vowel-group → – |
| 39782 | `rhydrick` (rh=r y=aɪ d=d r=r i=i: ck=k) | `rhydric` | `rhydric` (rh=r y=aɪ d=d r=r i=i: c=k) | ck-not-after-short → – |
| 40020 | `schoimman` (sch=ʃ oi=ɔɪ mm=m a=ə n=n) | `schoymen` | `schoymen` (sch=ʃ oy=ɔɪ m=m e=ə n=n) | after-vowel-group → – |
| 40223 | `illoyella` (i=ɪ ll=l oye=ɔɪ ll=l a=ə) | `illoila` | `illoila` (i=ɪ ll=l oi=ɔɪ l=l a=ə) | after-vowel-group → – |
| 40249 | `booxcellant` (b=b oo=ʊ x=k+s ce=ə ll=l a=eɪ n=n t=t) | `booxcellant` | `booxcellant` (b=b oo=ʊ x=k+s ce=ə ll=l a=eɪ n=n t=t) | after-vowel-group → after-vowel-group |
| 40252 | `tolteammuimauterba` (t=t o=əʊ l=l t=t ea=i: mm=m u=ə+w i=ɪ m=m au=ɔ t=t er=ɚ b=b a=ə) | `tolteammuimauterba` | `tolteammuimauterba` (t=t o=əʊ l=l t=t ea=i: mm=m u=ə+w i=ɪ m=m au=ɔ t=t er=ɚ b=b a=ə) | after-vowel-group → after-vowel-group |
| 40375 | `spestock` (s=s p=p e=ɛ s=s t=t o=əʊ ck=k) | `spestoc` | `spestoc` (s=s p=p e=ɛ s=s t=t o=əʊ c=k) | ck-not-after-short → – |
| 40427 | `escess` (e=ɪ s=s ce=ɛ ss=s) | `escess` | `escess` (e=ɪ s=s ce=ɛ ss=s) | after-vowel-group → after-vowel-group |
| 40485 | `gourie` (g=g ou=ʊ r=r ie=i:) | `gourri` | `gourri` (g=g ou=ʊ rr=r i=i:) | – → after-vowel-group |
| 40616 | `roommate` (r=r oo=u mm=m a=eɪ te=t) | `roommate` | `roommate` (r=r oo=u mm=m a=eɪ te=t) | after-vowel-group → after-vowel-group |
| 41023 | `earnay` (ear=ɚ n=n ay=eɪ) | `arrnnay` | `arrnnay` (arr=ɚ nn=n ay=eɪ) | – → after-vowel-group |
| 41618 | `terick` (t=t e=ɛ r=r i=i: ck=k) | `terrick` | `teric` (t=t e=ɛ r=r i=i: c=k) | ck-not-after-short → – |
| 41774 | `urnarmpaigff` (ur=ɚ n=n a=ɑ r=r m=m p=p aig=eɪ ff=f) | `aernarmpaigff` | `aernarmpaigff` (aer=ɚ n=n a=ɑ r=r m=m p=p aig=eɪ ff=f) | after-vowel-group → after-vowel-group |
| 41977 | `fordumpraissble` (f=f o=ɔ r=r d=d u=ʌ m=m p=p r=r ai=eɪ ss=s b=b le=ə+l) | `fordumpraseble` | `fordumpraseble` (f=f o=ɔ r=r d=d u=ʌ m=m p=p r=r a=eɪ se=s b=b le=ə+l) | after-vowel-group → – |
| 42285 | `bourrulliage` (b=b ou=ʊ rr=r u=ʌ ll=l i=j a=ə ge=dʒ) | `bourulliage` | `bourulliage` (b=b ou=ʊ r=r u=ʌ ll=l i=j a=ə ge=dʒ) | after-vowel-group → – |
| 42527 | `ammosilaic` (a=æ mm=m o=ə s=z i=ɪ l=l ai=eɪ c=k) | `amosillack` | `amosilayc` (a=æ m=m o=ə s=z i=ɪ l=l ay=eɪ c=k) | – → – |
| 42570 | `plutebautock` (p=p l=l u=u t=t e=ə b=b au=ɔ t=t o=əʊ ck=k) | `plutebautock` | `plutebautok` (p=p l=l u=u t=t e=ə b=b au=ɔ t=t o=əʊ k=k) | ck-not-after-short → – |
| 42784 | `caisspee` (c=k ai=eɪ ss=s p=p ee=i:) | `caisspee` | `caisspee` (c=k ai=eɪ ss=s p=p ee=i:) | after-vowel-group → after-vowel-group |
| 42892 | `gakeoscirrive` (g=g a=eɪ ke=k o=əʊ s=s ci=aɪ rr=r i=i: ve=v) | `gacoscirive` | `gacoscirive` (g=g a=eɪ c=k o=əʊ s=s ci=aɪ r=r i=i: ve=v) | after-vowel-group → – |
| 43033 | `moncesettle` (m=m o=ʌ n=n ce=s se=ɛ tt=t le=ə+l) | `moncesettle` | `moncesettle` (m=m o=ʌ n=n ce=s se=ɛ tt=t le=ə+l) | after-vowel-group → after-vowel-group |
| 43255 | `bloirren` (b=b l=l oi=ɔɪ rr=r e=ə n=n) | `bloiron` | `bloiron` (b=b l=l oi=ɔɪ r=r o=ə n=n) | after-vowel-group → – |
| 43317 | `serenpic` (s=s e=ɪ r=r e=ɛ n=n p=p i=i: c=k) | `searrenpic` | `searrenpic` (s=s ea=ɪ rr=r e=ɛ n=n p=p i=i: c=k) | – → after-vowel-group |
| 43354 | `ridonabock` (r=r i=aɪ d=d o=ə n=n a=ə b=b o=əʊ ck=k) | `ridonabock` | `ridonaboac` (r=r i=aɪ d=d o=ə n=n a=ə b=b oa=əʊ c=k) | ck-not-after-short → – |
| 43508 | `acarkka` (a=æ c=k ar=ɚ kk=k a=ə) | `accurke` | `accurke` (a=æ cc=k ur=ɚ k=k e=ə) | after-vowel-group → – |
| 43521 | `houmboggay` (hou=aʊ mb=m o=ɑ gg=g ay=eɪ) | `hoummogay` | `hoummogay` (hou=aʊ mm=m o=ɑ g=g ay=eɪ) | – → after-vowel-group |
| 43795 | `plailland` (p=p l=l ai=æ ll=l a=ə n=n d=d) | `plailand` | `plailand` (p=p l=l ai=æ l=l a=ə n=n d=d) | after-vowel-group → – |
| 43837 | `oleheiff` (o=əʊ le=l h=h ei=aɪ ff=f) | `olehiff` | `olehiff` (o=əʊ le=l h=h i=aɪ ff=f) | after-vowel-group → – |
| 44673 | `colossia` (c=k olo=ɚ ss=s i=j a=ə) | `curcia` | `curcia` (c=k ur=ɚ c=s i=j a=ə) | after-vowel-group → – |
| 44693 | `surly` (s=s ur=ɚ l=l y=aɪ) | `surrlly` | `surrlly` (s=s urr=ɚ ll=l y=aɪ) | – → after-vowel-group |
| 45037 | `neveilly` (n=n e=ɛ v=v ei=eɪ ll=l y=aɪ) | `neveilly` | `neveilly` (n=n e=ɛ v=v ei=eɪ ll=l y=aɪ) | after-vowel-group → after-vowel-group |
| 45171 | `attaissay` (a=ə tt=t ai=eɪ ss=ʃ ay=eɪ) | `attaishay` | `attaishay` (a=ə tt=t ai=eɪ sh=ʃ ay=eɪ) | after-vowel-group → – |
| 45326 | `raxpick` (r=r a=æ x=k+s p=p i=aɪ ck=k) | `raxpick` | `raxpic` (r=r a=æ x=k+s p=p i=aɪ c=k) | ck-not-after-short → – |
| 45891 | `enoimmarate` (e=ɪ n=n oi=ɔɪ mm=m a=ɛ r=r a=ə te=t) | `enoimmarate` | `enoimmarate` (e=ɪ n=n oi=ɔɪ mm=m a=ɛ r=r a=ə te=t) | after-vowel-group → after-vowel-group |
| 46163 | `tascess` (t=t a=ə s=s ce=ɛ ss=s) | `tascess` | `tascess` (t=t a=ə s=s ce=ɛ ss=s) | after-vowel-group → after-vowel-group |
| 46180 | `surly` (s=s ur=ɚ l=l y=aɪ) | `searlly` | `searlly` (s=s ear=ɚ ll=l y=aɪ) | – → after-vowel-group |
| 46387 | `colonnay` (c=k olo=ɚ nn=n ay=eɪ) | `cournnay` | `cournnay` (c=k our=ɚ nn=n ay=eɪ) | after-vowel-group → after-vowel-group |
| 46605 | `houllah` (hou=aʊ ll=l ah=ə) | `houlla` | `houlla` (hou=aʊ ll=l a=ə) | after-vowel-group → after-vowel-group |
| 46670 | `croissleth` (c=k r=w oi=ɑ ss=s l=l e=ɪ th=θ) | `croissleth` | `croissleth` (c=k r=w oi=ɑ ss=s l=l e=ɪ th=θ) | after-vowel-group → after-vowel-group |
| 46906 | `cassique` (c=k a=æ ss=s i=i: que=k) | `cassick` | `cassike` (c=k a=æ ss=s i=i: ke=k) | – → – |
| 47479 | `aweck` (awe=ɔ ck=k) | `awek` | `awek` (awe=ɔ k=k) | after-vowel-group, ck-not-after-short → – |
| 47520 | `coadrok` (c=k oa=ɔ d=d r=r o=əʊ k=k) | `coadrock` | `coadroch` (c=k oa=ɔ d=d r=r o=əʊ ch=k) | – → – |
| 47660 | `reallervelon` (r=r ea=ɪ ll=l er=ɚ v=v e=ɛ l=l o=ə n=n) | `reallervelon` | `reallervelon` (r=r ea=ɪ ll=l er=ɚ v=v e=ɛ l=l o=ə n=n) | after-vowel-group → after-vowel-group |
| 47781 | `glantock` (g=g l=l a=æ n=n t=t o=əʊ ck=k) | `glantock` | `glantoc` (g=g l=l a=æ n=n t=t o=əʊ c=k) | ck-not-after-short → – |
| 48128 | `escess` (e=ɪ s=s ce=ɛ ss=s) | `escess` | `escess` (e=ɪ s=s ce=ɛ ss=s) | after-vowel-group → after-vowel-group |
| 48546 | `omacress` (o=əʊ m=m a=ə c=k re=ɚ ss=s) | `omechers` | `omechers` (o=əʊ m=m e=ə ch=k er=ɚ s=s) | after-vowel-group → – |
| 49143 | `meforeck` (m=m e=ɪ f=f ore=ɔ ck=k) | `myphack` | `myphack` (m=m y=ɪ ph=f a=ɔ ck=k) | after-vowel-group, ck-not-after-short → – |
| 49290 | `chumoxily` (ch=tʃ u=ʌ m=m o=əʊ x=k+s i=ə l=l y=i:) | `chumoxcelly` | `chumoxcelly` (ch=tʃ u=ʌ m=m o=əʊ x=k+s ce=ə ll=l y=i:) | – → after-vowel-group |
| 49310 | `rentoress` (r=r e=i: n=n t=t ore=ɚ ss=s) | `renters` | `renters` (r=r e=i: n=n t=t er=ɚ s=s) | after-vowel-group → – |
| 49315 | `bastock` (b=b a=æ s=s t=t o=əʊ ck=k) | `bastock` | `bastoc` (b=b a=æ s=s t=t o=əʊ c=k) | ck-not-after-short → – |
| 49706 | `trygreck` (t=t r=r y=i: g=g r=r e=i: ck=k) | `trygric` | `trygric` (t=t r=r y=i: g=g r=r i=i: c=k) | ck-not-after-short → – |
| 49956 | `surceallay` (s=s ur=ɚ c=s ea=i: ll=l ay=eɪ) | `surcealay` | `surcealay` (s=s ur=ɚ c=s ea=i: l=l ay=eɪ) | after-vowel-group → – |
| 49979 | `persegoefflug` (p=p er=ɚ s=s e=ə g=g oe=əʊ ff=f l=l u=ə g=g) | `persegofflug` | `persegofflug` (p=p er=ɚ s=s e=ə g=g o=əʊ ff=f l=l u=ə g=g) | after-vowel-group → – |

212 roots.

## 2. Every affected word in the rule report's sample (16,000 words from seed 7,604,000)

Seeds where main or the final commit matches either measure. The root is chosen by written length, so a seed's sounds can change with the writer; both sides' sounds are shown.

| seed | main | after | measures main → after |
| ---: | --- | --- | --- |
| 7604310 | `stoota` /ˈstu.tə/ (s=s t=t oo=u t=t a=ə) | `stoutta` /ˈstu.tə/ (s=s t=t ou=u tt=t a=ə) | – → after-vowel-group |
| 7604322 | `studesauck` /ˈstu.dəˌsɔk/ (s=s t=t u=u d=d e=ə s=s au=ɔ ck=k) | `studesaulk` /ˈstu.dəˌsɔk/ (s=s t=t u=u d=d e=ə s=s au=ɔ lk=k) | after-vowel-group, ck-not-after-short → – |
| 7604570 | `misnaallelens` /ˌmɪsˈnɑ.lɛ.lənz/ (n=n aa=ɑ ll=l e=ɛ l=l e=ə n=n) | `misnallelens` /ˌmɪsˈnɑ.lɛ.lənz/ (n=n a=ɑ ll=l e=ɛ l=l e=ə n=n) | after-vowel-group → – |
| 7604582 | `fladocks` /ˈflɑ.dəʊks/ (f=f l=l a=ɑ d=d o=əʊ ck=k) | `fladochs` /ˈflɑ.dəʊks/ (f=f l=l a=ɑ d=d o=əʊ ch=k) | ck-not-after-short → – |
| 7605482 | `restoutta` /ˌrɪˈstu.tə/ (s=s t=t ou=u tt=t a=ə) | `restoutta` /ˌrɪˈstu.tə/ (s=s t=t ou=u tt=t a=ə) | after-vowel-group → after-vowel-group |
| 7605574 | `wearrowly` /ˈwɪ.rəʊ.li:/ (w=w ea=ɪ rr=r ow=əʊ) | `diffily` /ˈdɪ.fi:.li:/ (d=d i=ɪ ff=f y=i:) | after-vowel-group → – |
| 7605600 | `outtoviverden` /ˈu.tə.vi:.vɚ.dən/ (ou=u tt=t o=ə v=v i=i: v=v er=ɚ d=d e=ə n=n) | `outtoviverden` /ˈu.tə.vi:.vɚ.dən/ (ou=u tt=t o=ə v=v i=i: v=v er=ɚ d=d e=ə n=n) | after-vowel-group → after-vowel-group |
| 7605631 | `oystesauffs` /ˈɔɪ.sti:.səfs/ (oy=ɔɪ s=s t=t e=i: s=s au=ɔ ff=f) | `oysteasoafs` /ˈɔɪ.sti:.səfs/ (oy=ɔɪ s=s t=t ea=i: s=s oa=ɔ f=f) | after-vowel-group → – |
| 7606071 | `daissum` /ˈdeɪ.səm/ (d=d ai=eɪ ss=s u=ə m=m) | `hoggle` /ˈhɑ.gəl/ (h=h o=ɑ gg=g le=ə+l) | after-vowel-group → – |
| 7606822 | `sexcissined` /sɪkˈsaɪ.si:nd/ (s=s e=ɛ x=k+s ci=aɪ ss=s i=i: ne=n) | `sexciceined` /sɪkˈsaɪ.si:nd/ (s=s e=ɛ x=k+s ci=aɪ ce=s i=i: ne=n) | after-vowel-group → – |
| 7607086 | `graissues` /ˈgreɪ.ʃuz/ (g=g r=r ai=eɪ ss=ʃ ue=u) | `grayssues` /ˈgreɪ.ʃuz/ (g=g r=r ay=eɪ ss=ʃ ue=u) | after-vowel-group → after-vowel-group |
| 7607143 | `caisson` /ˈkʰeɪ.sən/ (c=k ai=eɪ ss=s o=ə n=n) | `caisson` /ˈkʰeɪ.sən/ (c=k ai=eɪ ss=s o=ə n=n) | after-vowel-group → after-vowel-group |
| 7607326 | `excellowed` /ˈɪk.səˌləʊd/ (e=ɪ x=k+s ce=ə ll=l ow=əʊ) | `excellowed` /ˈɪk.səˌləʊd/ (e=ɪ x=k+s ce=ə ll=l ow=əʊ) | after-vowel-group → after-vowel-group |
| 7607440 | `auffed` /ɑft/ (au=ɑ ff=f) | `acked` /ækt/ (a=æ ck=k) | after-vowel-group → – |
| 7607531 | `headdrul` /hɪˈdrʊl/ (h=h ea=ɛ dd=d r=r u=ʊ l=l) | `headdrul` /hɪˈdrʊl/ (h=h ea=ɛ dd=d r=r u=ʊ l=l) | after-vowel-group → after-vowel-group |
| 7607542 | `scess` /sɛs/ (s=s ce=ɛ ss=s) | `scess` /sɛs/ (s=s ce=ɛ ss=s) | after-vowel-group → after-vowel-group |
| 7607622 | `croissees` /ˌkʰwɑˈsi:z/ (c=k r=w oi=ɑ ss=s ee=i:) | `croissees` /ˌkʰwɑˈsi:z/ (c=k r=w oi=ɑ ss=s ee=i:) | after-vowel-group → after-vowel-group |
| 7607765 | `outtying` /ˈuˌtʰi:.ɪŋ/ (ou=u tt=t y=i:) | `outtying` /ˈuˌtʰi:.ɪŋ/ (ou=u tt=t y=i:) | after-vowel-group → after-vowel-group |
| 7608333 | `retaissock` /rɪˈtʰeɪ.sək/ (r=r e=ɛ t=t ai=eɪ ss=s o=ə ck=k) | `redaissive` /ri:ˈdeɪ.səv/ (r=r e=i: d=d ai=eɪ ss=s i=ə ve=v) | after-vowel-group → after-vowel-group |
| 7608474 | `overchescessing` /ˈəʊ.vɚˌkʰɪˌsɛs.ɪŋ/ (ch=k e=ɪ s=s ce=ɛ ss=s) | `overchescessing` /ˈəʊ.vɚˌkʰɪˌsɛs.ɪŋ/ (ch=k e=ɪ s=s ce=ɛ ss=s) | after-vowel-group → after-vowel-group |
| 7608512 | `etersiwoorrows` /ˌɛˈtʰɚʒ.wʊ.rəʊz/ (e=ɛ t=t er=ɚ si=ʒ w=w oo=ʊ rr=r ow=əʊ) | `etersiwooros` /ˌɛˈtʰɚʒ.wʊ.rəʊz/ (e=ɛ t=t er=ɚ si=ʒ w=w oo=ʊ r=r o=əʊ) | after-vowel-group → – |
| 7608559 | `heinnoymen` /ˌhaɪˈnɔɪ.mən/ (h=h ei=aɪ nn=n oy=ɔɪ m=m e=ə n=n) | `hynnoymen` /ˌhaɪˈnɔɪ.mən/ (h=h y=aɪ nn=n oy=ɔɪ m=m e=ə n=n) | after-vowel-group → – |
| 7608763 | `roussette` /ˈruˌsɛt/ (r=r ou=u ss=s e=ɛ tte=t) | `roussette` /ˈruˌsɛt/ (r=r ou=u ss=s e=ɛ tte=t) | after-vowel-group → after-vowel-group |
| 7609170 | `islacerisick` /ˈaɪ.ləˌsɛ.rɪ.zi:k/ (is=aɪ l=l a=ə c=s e=ɛ r=r i=ɪ s=z i=i: ck=k) | `islacerisic` /ˈaɪ.ləˌsɛ.rɪ.zi:k/ (is=aɪ l=l a=ə c=s e=ɛ r=r i=ɪ s=z i=i: c=k) | ck-not-after-short → – |
| 7609357 | `dyeckage` /ˈdaɪ.kədʒ/ (d=d ye=aɪ ck=k a=ə ge=dʒ) | `diakage` /ˈdaɪ.kədʒ/ (d=d ia=aɪ k=k a=ə ge=dʒ) | after-vowel-group, ck-not-after-short → – |
| 7609382 | `scillyity` /ˌsaɪˈlɪ.ə.tʰi:/ (s=s ci=aɪ ll=l y=aɪ) | `sillyity` /ˌsaɪˈlɪ.ə.tʰi:/ (s=s i=aɪ ll=l y=aɪ) | after-vowel-group → – |
| 7609735 | `antaizzahs` /ˈæn.tʰeɪˌzɑz/ (a=æ n=n t=t ai=eɪ zz=z ah=ɑ) | `eskeepahs` /əˈski:ˌpʰɑz/ (e=ɪ s=s k=k ee=i: p=p ah=ɑ) | after-vowel-group → – |
| 7609794 | `trourie` /ˌtʰrɔˈri:/ (t=t r=r ou=ɔ r=r ie=i:) | `trourri` /ˌtʰrɔˈri:/ (t=t r=r ou=ɔ rr=r i=i:) | – → after-vowel-group |
| 7609836 | `oilyrock` /ˈɔɪ.lɪ.rəʊk/ (oi=ɔɪ l=l y=ɪ r=r o=əʊ ck=k) | `oileeroc` /ˈɔɪ.lɪ.rəʊk/ (oi=ɔɪ l=l ee=ɪ r=r o=əʊ c=k) | ck-not-after-short → – |
| 7610370 | `matay` /ˌmæˈtʰeɪ/ (m=m a=æ t=t ay=eɪ) | `moutta` /ˈmaʊ.tə/ (m=m ou=aʊ tt=t a=ə) | – → after-vowel-group |
| 7610651 | `diattels` /ˈdaɪ.təlz/ (d=d ia=aɪ tt=t e=ə l=l) | `dittels` /ˈdaɪ.təlz/ (d=d i=aɪ tt=t e=ə l=l) | after-vowel-group → – |
| 7610792 | `mouttaed` /ˈmu.təd/ (m=m ou=u tt=t a=ə) | `mouttaed` /ˈmu.təd/ (m=m ou=u tt=t a=ə) | after-vowel-group → after-vowel-group |
| 7611189 | `onscess` /ˈɔnˌsɛs/ (o=ɔ n=n s=s ce=ɛ ss=s) | `onscess` /ˈɔnˌsɛs/ (o=ɔ n=n s=s ce=ɛ ss=s) | after-vowel-group → after-vowel-group |
| 7611313 | `yucee` /ˈjuˌsi:/ (y=j u=u c=s ee=i:) | `youssee` /ˈjuˌsi:/ (y=j ou=u ss=s ee=i:) | – → after-vowel-group |
| 7611539 | `excesses` /ˈɪˌkʰɛs.ɪz/ (e=ɪ x=k ce=ɛ ss=s) | `excesses` /ˈɪˌkʰɛs.ɪz/ (e=ɪ x=k ce=ɛ ss=s) | after-vowel-group → after-vowel-group |
| 7611915 | `pautta` /ˈpʰɔ.tə/ (p=p au=ɔ tt=t a=ə) | `poutta` /ˈpʰɔ.tə/ (p=p ou=ɔ tt=t a=ə) | after-vowel-group → after-vowel-group |
| 7612251 | `appixcelladins` /əˈpʰɪk.sə.leɪ.dɪnz/ (a=æ pp=p i=ɪ x=k+s ce=ə ll=l a=eɪ d=d i=ɪ n=n) | `appexcelladins` /əˈpʰɪk.sə.leɪ.dɪnz/ (a=æ pp=p e=ɪ x=k+s ce=ə ll=l a=eɪ d=d i=ɪ n=n) | after-vowel-group → after-vowel-group |
| 7612559 | `lindocksed` /laɪnˈdəʊkst/ (l=l i=aɪ n=n d=d o=əʊ ck=k s=s) | `lindoksed` /laɪnˈdəʊkst/ (l=l i=aɪ n=n d=d o=əʊ k=k s=s) | ck-not-after-short → – |
| 7612695 | `escessing` /ˈɪˌsɛs.ɪŋ/ (e=ɪ s=s ce=ɛ ss=s) | `escessing` /ˈɪˌsɛs.ɪŋ/ (e=ɪ s=s ce=ɛ ss=s) | after-vowel-group → after-vowel-group |
| 7612744 | `inouggereotener` /ˌɪnˈaʊ.dʒɪ.rə.tɪn.ɚ/ (ou=aʊ gg=dʒ e=ɛ re=r o=ʌ t=t e=ɛ n=n) | `inowjeruttener` /ˌɪnˈaʊ.dʒɪ.rə.tɪn.ɚ/ (ow=aʊ j=dʒ e=ɛ r=r u=ʌ tt=t e=ɛ n=n) | after-vowel-group → – |
| 7613294 | `deressuing` /ˈdɚ.ʃu.ɪŋ/ (d=d ere=ɚ ss=ʃ ue=u) | `dearssuing` /ˈdɚ.ʃu.ɪŋ/ (d=d ear=ɚ ss=ʃ ue=u) | after-vowel-group → after-vowel-group |
| 7613337 | `rouggo` /ˈraʊ.dʒəʊ/ (r=r ou=aʊ gg=dʒ o=əʊ) | `rowjow` /ˈraʊ.dʒəʊ/ (r=r ow=aʊ j=dʒ ow=əʊ) | after-vowel-group → – |
| 7613844 | `bourris` /ˈbʊˌri:z/ (b=b ou=ʊ rr=r i=i:) | `bourris` /ˈbʊˌri:z/ (b=b ou=ʊ rr=r i=i:) | after-vowel-group → after-vowel-group |
| 7614093 | `scessored` /ˈsi:.sɚd/ (s=s ce=i: ss=s or=ɚ) | `seesored` /ˈsi:.sɚd/ (s=s ee=i: s=s or=ɚ) | after-vowel-group → – |
| 7614274 | `earritur` /əˈrɪ.tɚ/ (ea=ɪ rr=r i=ɪ t=t ur=ɚ) | `earritur` /əˈrɪ.tɚ/ (ea=ɪ rr=r i=ɪ t=t ur=ɚ) | after-vowel-group → after-vowel-group |
| 7614398 | `cossue` /ˈkʰʌ.ʃu/ (c=k o=ʌ ss=ʃ ue=u) | `coussue` /ˈkʰʌ.ʃu/ (c=k ou=ʌ ss=ʃ ue=u) | – → after-vowel-group |
| 7614532 | `eyella` /ˈaɪ.lə/ (eye=aɪ ll=l a=ə) | `eilla` /ˈaɪ.lə/ (ei=aɪ ll=l a=ə) | after-vowel-group → after-vowel-group |
| 7615172 | `faissioing` /ˈfeɪs.jəʊ.ɪŋ/ (f=f ai=eɪ ss=s i=j o=əʊ) | `faissioing` /ˈfeɪs.jəʊ.ɪŋ/ (f=f ai=eɪ ss=s i=j o=əʊ) | after-vowel-group → after-vowel-group |
| 7615209 | `fouppie` /ˈfaʊ.pʰi:/ (f=f ou=aʊ pp=p ie=i:) | `foupie` /ˈfaʊ.pʰi:/ (f=f ou=aʊ p=p ie=i:) | after-vowel-group → – |
| 7615459 | `cunnaissusness` /kʰʌˈneɪs.jəs.nəs/ (c=k u=ʌ nn=n ai=eɪ ss=s u=j+ə s=s) | `cunnaissusness` /kʰʌˈneɪs.jəs.nəs/ (c=k u=ʌ nn=n ai=eɪ ss=s u=j+ə s=s) | after-vowel-group → after-vowel-group |
| 7615574 | `twobbied` /ˈtʰu.bi:d/ (t=t wo=u bb=b y=i:) | `rucowed` /ˈrʌ.kaʊd/ (r=r u=ʌ c=k ow=aʊ) | after-vowel-group → – |
| 7615825 | `lillegopernocks` /ˌlɪ.ləˈgəʊ.pɚ.nəʊks/ (l=l i=ɪ ll=l e=ə g=g o=əʊ p=p er=ɚ n=n o=əʊ ck=k) | `lillegopernocs` /ˌlɪ.ləˈgəʊ.pɚ.nəʊks/ (l=l i=ɪ ll=l e=ə g=g o=əʊ p=p er=ɚ n=n o=əʊ c=k) | ck-not-after-short → – |
| 7616487 | `turterness` /ˈtʰɚ.tɚ.nəs/ (t=t ur=ɚ t=t er=ɚ) | `couttaness` /ˈkʰʌ.tə.nəs/ (c=k ou=ʌ tt=t a=ə) | – → after-vowel-group |
| 7616523 | `copangurff` /kəˈpʰæŋ.ɚf/ (c=k o=ə p=p a=æ ng=ŋ ur=ɚ ff=f) | `copanref` /kəˈpʰæŋ.ɚf/ (c=k o=ə p=p a=æ n=ŋ re=ɚ f=f) | after-vowel-group → – |
| 7616626 | `awells` /ɑlz/ (awe=ɑ ll=l) | `ats` /æts/ (a=æ t=t) | after-vowel-group → – |
| 7616856 | `swoota` /ˈswu.tə/ (s=s w=w oo=u t=t a=ə) | `swoutta` /ˈswu.tə/ (s=s w=w ou=u tt=t a=ə) | – → after-vowel-group |
| 7616906 | `standock` /ˈstæn.dəʊk/ (s=s t=t a=æ n=n d=d o=əʊ ck=k) | `standoc` /ˈstæn.dəʊk/ (s=s t=t a=æ n=n d=d o=əʊ c=k) | ck-not-after-short → – |
| 7617011 | `hoessubed` /ˈhəʊ.ʃəbd/ (h=h oe=əʊ ss=ʃ u=ə b=b) | `hoeshubed` /ˈhəʊ.ʃəbd/ (h=h oe=əʊ sh=ʃ u=ə b=b) | after-vowel-group → – |
| 7617032 | `fearris` /ˈfɪ.rɪs/ (f=f ea=ɪ rr=r i=ɪ s=s) | `fearris` /ˈfɪ.rɪs/ (f=f ea=ɪ rr=r i=ɪ s=s) | after-vowel-group → after-vowel-group |
| 7617220 | `gauff` /gɔf/ (g=g au=ɔ ff=f) | `gough` /gɔf/ (g=g ou=ɔ gh=f) | after-vowel-group → – |
| 7617358 | `toutta` /ˈtʰu.tʰə/ (t=t ou=u tt=t a=ə) | `toutta` /ˈtʰu.tʰə/ (t=t ou=u tt=t a=ə) | after-vowel-group → after-vowel-group |
| 7617481 | `oallied` /ˈəʊ.laɪd/ (oa=əʊ ll=l y=aɪ) | `adieued` /ˈʌˌdud/ (a=ʌ d=d ieu=u) | after-vowel-group → – |
| 7617971 | `weassua` /ˈwi:ʃ.wə/ (w=w ea=i: ss=ʃ u=w a=ə) | `weeshwha` /ˈwi:ʃ.wə/ (w=w ee=i: sh=ʃ wh=w a=ə) | after-vowel-group → – |
| 7618109 | `disveibbaws` /ˌdɪsˈveɪˌbɔz/ (v=v ei=eɪ bb=b aw=ɔ) | `disveibaws` /ˌdɪsˈveɪˌbɔz/ (v=v ei=eɪ b=b aw=ɔ) | after-vowel-group → – |
| 7618248 | `railule` /ˈreɪl.jəl/ (r=r ai=eɪ l=l u=j+ə le=l) | `reillule` /ˈreɪl.jəl/ (r=r ei=eɪ ll=l u=j+ə le=l) | – → after-vowel-group |
| 7618638 | `surnoy` /sɚˈnɔɪ/ (s=s ur=ɚ n=n oy=ɔɪ) | `surrnnoy` /sɚˈnɔɪ/ (s=s urr=ɚ nn=n oy=ɔɪ) | – → after-vowel-group |
| 7618793 | `ecadourre` /ˈɪ.kʰə.dɔ.rə/ (e=ɪ c=k a=ə d=d ou=ɔ rr=r e=ɜ) | `ecadoure` /ˈɪ.kʰə.dɔ.rə/ (e=ɪ c=k a=ə d=d ou=ɔ r=r e=ɜ) | after-vowel-group → – |
| 7618822 | `teassuls` /tʰɛˈʃʊlz/ (t=t ea=ɛ ss=ʃ u=ʊ l=l) | `tessuls` /tʰɛˈʃʊlz/ (t=t e=ɛ ss=ʃ u=ʊ l=l) | after-vowel-group → – |
| 7619145 | `caissalega` /ˈkʰeɪ.sɑ.lə.dʒə/ (c=k ai=eɪ ss=s a=ɑ l=l e=ə g=dʒ a=ə) | `caissalega` /ˈkʰeɪ.sɑ.lə.dʒə/ (c=k ai=eɪ ss=s a=ɑ l=l e=ə g=dʒ a=ə) | after-vowel-group → after-vowel-group |
| 7619161 | `awetta` /ˈɔ.tʰə/ (awe=ɔ tt=t a=ə) | `awetah` /ˈɔ.tʰə/ (awe=ɔ t=t ah=ə) | after-vowel-group → – |
| 7619631 | `unforicket` /ˌʌnˌfɔˈraɪ.kət/ (f=f o=ɔ r=r i=aɪ ck=k e=ə t=t) | `unforichet` /ˌʌnˌfɔˈraɪ.kət/ (f=f o=ɔ r=r i=aɪ ch=k e=ə t=t) | ck-not-after-short → – |
| 7619640 | `denclocking` /ˈdɪn.kʰləʊk.ɪŋ/ (d=d e=ɪ n=n c=k l=l o=əʊ ck=k) | `dencloking` /ˈdɪn.kʰləʊk.ɪŋ/ (d=d e=ɪ n=n c=k l=l o=əʊ k=k) | ck-not-after-short → – |
| 7619659 | `echalauff` /ɛˈkæ.ləf/ (e=ɛ ch=k a=æ l=l au=ɔ ff=f) | `echalauf` /ɛˈkæ.ləf/ (e=ɛ ch=k a=æ l=l au=ɔ f=f) | after-vowel-group → – |
| 7619783 | `rearrowed` /rɪˈrəʊd/ (r=r ea=ɪ rr=r ow=əʊ) | `rearrowed` /rɪˈrəʊd/ (r=r ea=ɪ rr=r ow=əʊ) | after-vowel-group → after-vowel-group |

## 3. Unfiltered paired seeds 2,604,000–2,604,019

| seed | main | after | sounds (after) | changed |
| ---: | --- | --- | --- | --- |
| 2604000 | `etestress` | `etestress` | /ˈɪˌtʰɛ.strɪs/ |  |
| 2604001 | `etasimal` | `etazimal` | /ˌɛˈtʰeɪʒ.məl/ | yes |
| 2604002 | `rextub` | `rextub` | /ˈrɪk.stəb/ |  |
| 2604003 | `pacias` | `pacias` | /ˈpʰæ.ʃəz/ |  |
| 2604004 | `earlained` | `earlained` | /ˈɚ.lənd/ |  |
| 2604005 | `looded` | `looded` | /ˈlʊd.ɪd/ |  |
| 2604006 | `laireald` | `lairyld` | /ˈlɛ.ri:ld/ | yes |
| 2604007 | `equashics` | `equashics` | /əˈkʰweɪ.ʃɪks/ |  |
| 2604008 | `cassand` | `cassand` | /ˈkʰæ.sənd/ |  |
| 2604009 | `mirlpting` | `mirlpting` | /ˈmɚlpt.ɪŋ/ |  |
| 2604010 | `mites` | `mites` | /maɪts/ |  |
| 2604011 | `aniciet` | `anishet` | /æˈnɪ.ʃət/ | yes |
| 2604012 | `overtovely` | `overtovely` | /ˈəʊ.vɚˌtʰʌv.li:/ |  |
| 2604013 | `sinute` | `sinute` | /ˈsɪn.jət/ |  |
| 2604014 | `wonarm` | `wonarm` | /ˈwɑˌnɑrm/ |  |
| 2604015 | `uffle` | `uffle` | /ˈʌ.fəl/ |  |
| 2604016 | `attinal` | `attinal` | /ˈæ.tʰə.nəl/ |  |
| 2604017 | `impallenth` | `impalenth` | /ˈaɪmˌpʰæ.li:nθ/ | yes |
| 2604018 | `lamall` | `lamall` | /ˈlɑˌmɔl/ |  |
| 2604019 | `polyees` | `menjoys` | /ˈmɛnˌdʒɔɪz/ | yes |

## 4. Other movers: seeds 2,604,000–2,607,999

660 of 4,000 words changed; 495 with the same root sounds. The first draw that differs, grouped, most frequent first (top 25):

| changes | first differing draw | examples (main → after) |
| ---: | --- | --- |
| 165 | the root's sounds changed (root chosen by written length) | `polyees` → `menjoys`, `clantelded` → `plencented`, `ectaics` → `orthiles`, `kaillahs` → `caisers` |
| 6 | /f/ ph → f after `^` | `phomelet` → `foamlet`, `phymbook` → `fimbook`, `phombavid` → `fambavid`, `phidrail` → `fidrail` |
| 5 | /k/ c → k after `^` | `caymbe` → `kimebee`, `coutavorke` → `kowtavorke`, `cagerity` → `kegiourity`, `croosures` → `kewosures` |
| 4 | /l/ l → ll after `e` | `glelaics` → `glellacs`, `elilopic` → `ellilopic`, `relcua` → `rellqua`, `belfties` → `bellfties` |
| 4 | /l/ ll → l after `e` | `cellacella` → `celacella`, `pellgriesment` → `pelgriesment`, `sellobbles` → `selobbles`, `tellieve` → `telieve` |
| 3 | /l/ ll → l after `a` | `impallenth` → `impalenth`, `allersimels` → `alarsimals`, `allibroisas` → `alibroisas` |
| 3 | /l/ l → ll after `a` | `wannalyhic` → `wannallehack`, `peerinalower` → `peerinallower`, `hanalejuses` → `hanallegiouses` |
| 3 | /n/ n → kn after `^` | `nolling` → `knolling`, `nomection` → `knomection`, `nozzervermas` → `knoservermas` |
| 3 | /ɪ/ e → i after `d` | `dexiciate` → `dixiciate`, `denothered` → `dinnothered`, `didoomaidemetaer` → `didoomaidimetaer` |
| 3 | /ʌ/ o → u after `c` | `conines` → `cunnens`, `parcononspy` → `parcunancepy`, `conion` → `cunion` |
| 3 | /ŋ/ ng → ngh after `i` | `dingels` → `dinghells`, `dingaed` → `dinghaed`, `hinguch` → `hinghach` |
| 3 | /i:/ ea → e after `l` | `epleafta` → `eplefta`, `vampleaned` → `vamplened`, `carleasable` → `carlesable` |
| 2 | /s/ ss → s after `e` | `cessigher` → `cesigher`, `pesseyer` → `peseyer` |
| 2 | /b/ b → bb after `a` | `chabonism` → `chabbonism`, `gablarded` → `gabblarded` |
| 2 | /p/ p → pp after `a` | `apmysts` → `appmysts`, `hingapevent` → `hingappevent` |
| 2 | /g/ gg → g after `o` | `boggles` → `bogles`, `doggelates` → `dogelates` |
| 2 | /f/ f → ph after `^` | `infirind` → `inphyrind`, `fambunt` → `phambunt` |
| 2 | /aʊ/ ou → ow after `h` | `dehouded` → `dehowded`, `pyhoudal` → `pyhowdal` |
| 2 | /u/ ou → oo after `m` | `mouleed` → `mooleed`, `mousts` → `moosts` |
| 2 | /s/ s → c after `^` | `seaphobe` → `cephobe`, `sessed` → `cessed` |
| 2 | /ɚ/ ur → orr after `w` | `wursima` → `worrshma`, `wurverba` → `worrverba` |
| 2 | /d/ de → d after `i` | `snidelarred` → `snidlarred`, `chideal` → `chidal` |
| 2 | /l/ l → ll after `i` | `anilachmas` → `anillachmas`, `ilkserred` → `illxared` |
| 2 | /s/ c → s after `n` | `incediel` → `insidel`, `sconcers` → `sconsers` |
| 2 | /ɪ/ i → e after `d` | `dipteaked` → `depteaked`, `dibent` → `debent` |

### Traces for the ten largest groups (first example each)

- **/f/ ph → f after `^`** — seed 2604651: `phomelet` → `foamlet` /ˈfəʊm.lət/
  - main groups: ph=f o=əʊ me=m l=l e=ə t=t; draw at /f/: f 0.087, ph 0.913
  - after groups: f=f oa=əʊ m=m l=l e=ə t=t; draw: f 0.957, ph 0.043
- **/k/ c → k after `^`** — seed 2604261: `caymbe` → `kimebee` /ˈkʰaɪmˌbi:/
  - main groups: c=k ay=aɪ m=m b=b e=i:; draw at /k/: c 0.209, k 0.479, ch 0.301, qu 0.011
  - after groups: k=k i=aɪ me=m b=b ee=i:; draw: c 0.041, k 0.542, ch 0.395, qu 0.021
- **/l/ l → ll after `e`** — seed 2604260: `glelaics` → `glellacs` /ˈglɛ.leɪks/
  - main groups: g=g l=l e=ɛ l=l ai=eɪ c=k; draw at /l/: l 0.780, ll 0.220
  - after groups: g=g l=l e=ɛ ll=l a=eɪ c=k; draw: l 0.227, ll 0.773
- **/l/ ll → l after `e`** — seed 2604552: `cellacella` → `celacella` /ˈsɛ.leɪ.sɪ.lə/
  - main groups: c=s e=ɛ ll=l a=eɪ c=s e=ɛ ll=l a=ə; draw at /l/: l 0.629, ll 0.371
  - after groups: c=s e=ɛ l=l a=eɪ c=s e=ɛ ll=l a=ə; draw: l 0.922, ll 0.078
- **/l/ ll → l after `a`** — seed 2604017: `impallenth` → `impalenth` /ˈaɪmˌpʰæ.li:nθ/
  - main groups: i=aɪ m=m p=p a=æ ll=l e=i: n=n th=θ; draw at /l/: l 0.644, ll 0.356
  - after groups: i=aɪ m=m p=p a=æ l=l e=i: n=n th=θ; draw: l 0.847, ll 0.153
- **/l/ l → ll after `a`** — seed 2604318: `wannalyhic` → `wannallehack` /ˈwɑ.nə.lɪ.hək/
  - main groups: w=w a=ɑ nn=n a=ə l=l y=ɪ h=h i=ə c=k; draw at /l/: l 0.992, ll 0.008
  - after groups: w=w a=ɑ nn=n a=ə ll=l e=ɪ h=h a=ə ck=k; draw: l 0.439, ll 0.561
- **/n/ n → kn after `^`** — seed 2604385: `nolling` → `knolling` /ˈnəʊl.ɪŋ/
  - main groups: n=n o=əʊ ll=l; draw at /n/: n 0.207, kn 0.758, gn 0.035
  - after groups: kn=n o=əʊ ll=l; draw: n 0.081, kn 0.732, gn 0.187
- **/ɪ/ e → i after `d`** — seed 2604744: `dexiciate` → `dixiciate` /dɪkˈsɪ.ʃət/
  - main groups: d=d e=ɪ x=k+s i=ɪ ci=ʃ a=ə te=t; draw at /ɪ/: i 0.719, e 0.281
  - after groups: d=d i=ɪ x=k+s i=ɪ ci=ʃ a=ə te=t; draw: i 0.756, e 0.244
- **/ʌ/ o → u after `c`** — seed 2605213: `conines` → `cunnens` /ˈkʰʌ.nənz/
  - main groups: c=k o=ʌ n=n i=ə ne=n; draw at /ʌ/: u 0.686, o 0.147, ou 0.166
  - after groups: c=k u=ʌ nn=n e=ə n=n; draw: u 0.846, o 0.143, ou 0.011
- **/ŋ/ ng → ngh after `i`** — seed 2605634: `dingels` → `dinghells` /ˌdɪŋˈɛlz/
  - main groups: d=d i=ɪ ng=ŋ e=ɛ l=l; draw at /ŋ/: n 0.003, ng 0.284, ngh 0.711
  - after groups: d=d i=ɪ ngh=ŋ e=ɛ ll=l; draw: n 0.002, ng 0.007, ngh 0.991
