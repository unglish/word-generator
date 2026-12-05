# Written targeting on the sound-first engine

Each profile reports 50,000 paired development keys. Length bins are 2 / 3 / at most 3.
Spelling diversity counts distinct finished spellings and distinct root spellings in the 50,000-draw profile.
The exact-target counts use the same 100 spellings and all 150 dictionary readings from #562.

| Profile | Arm | Retained root | Scored root | Finished word | Finished monosyllables | Unique finished / root | List hits | Exact draws / types | Wrong | Unmapped |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| lexicon-default | control | 80 / 563 / 643 | 80 / 563 / 643 | 36 / 188 / 224 | 36 / 181 / 217 | 47761 / 43848 | 25 | 17 / 11 | 8 | 0 |
| lexicon-default | noTarget | 308 / 2378 / 2697 | 308 / 2416 / 2735 | 100 / 807 / 916 | 98 / 659 / 765 | 47475 / 43276 | 52 | 32 / 21 | 19 | 1 |
| lexicon-default | respell | 51 / 518 / 569 | 51 / 518 / 569 | 26 / 169 / 195 | 24 / 163 / 187 | 47793 / 43939 | 25 | 19 / 12 | 6 | 0 |
| lexicon-bare | control | 90 / 559 / 649 | 90 / 559 / 649 | 90 / 559 / 649 | 88 / 545 / 633 | 43795 / 43795 | 84 | 60 / 25 | 22 | 2 |
| lexicon-bare | noTarget | 289 / 2256 / 2559 | 289 / 2306 / 2609 | 289 / 2256 / 2559 | 281 / 1974 / 2267 | 43293 / 43293 | 157 | 102 / 39 | 55 | 0 |
| lexicon-bare | respell | 68 / 512 / 580 | 68 / 512 / 580 | 68 / 512 / 580 | 60 / 499 / 559 | 43934 / 43934 | 76 | 51 / 20 | 23 | 2 |
| text-default | control | 205 / 2049 / 2254 | 205 / 2049 / 2254 | 124 / 1098 / 1222 | 124 / 1097 / 1221 | 37713 / 27498 | 146 | 95 / 40 | 49 | 2 |
| text-default | noTarget | 1003 / 6310 / 7322 | 1003 / 6320 / 7332 | 553 / 3546 / 4104 | 553 / 3503 / 4061 | 37357 / 27195 | 242 | 154 / 42 | 84 | 4 |
| text-default | respell | 101 / 1753 / 1854 | 101 / 1753 / 1854 | 59 / 932 / 991 | 59 / 931 / 990 | 37579 / 27393 | 123 | 82 / 36 | 39 | 2 |
| text-bare | control | 214 / 1997 / 2211 | 214 / 1997 / 2211 | 214 / 1997 / 2211 | 214 / 1996 / 2210 | 27435 / 27435 | 237 | 147 / 47 | 87 | 3 |
| text-bare | noTarget | 1016 / 6221 / 7246 | 1016 / 6231 / 7256 | 1016 / 6221 / 7246 | 1015 / 6155 / 7179 | 27133 / 27133 | 416 | 268 / 48 | 144 | 4 |
| text-bare | respell | 109 / 1732 / 1841 | 109 / 1732 / 1841 | 109 / 1732 / 1841 | 109 / 1731 / 1840 | 27334 / 27334 | 208 | 131 / 42 | 75 | 2 |

## Search costs

| Profile | Arm | Root attempts / draw | Writes / draw | Writer vetoes / affected draws | Spelling retries / affected draws | Selected retries | Fallbacks | Scheduled selections |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| lexicon-default | control | 2.0131 | 1.8804 | 0 / 0 | 0 / 0 | 0 | 596 | 80 |
| lexicon-default | noTarget | 1.1516 | 1.0000 | 0 / 0 | 0 / 0 | 0 | 253 | 0 |
| lexicon-default | respell | 1.8604 | 3.3683 | 34412 / 12945 | 80922 / 15197 | 3749 | 507 | 48 |
| lexicon-bare | control | 2.0350 | 1.8966 | 0 / 0 | 0 / 0 | 0 | 610 | 88 |
| lexicon-bare | noTarget | 1.1596 | 1.0000 | 0 / 0 | 0 / 0 | 0 | 257 | 0 |
| lexicon-bare | respell | 1.8884 | 3.4241 | 35228 / 13082 | 82757 / 15245 | 3630 | 531 | 60 |
| text-default | control | 1.7295 | 1.6407 | 0 / 0 | 0 / 0 | 0 | 128 | 205 |
| text-default | noTarget | 1.0874 | 1.0000 | 0 / 0 | 0 / 0 | 0 | 4 | 0 |
| text-default | respell | 1.5882 | 2.4597 | 22516 / 10436 | 50511 / 12863 | 4000 | 101 | 101 |
| text-bare | control | 1.7289 | 1.6394 | 0 / 0 | 0 / 0 | 0 | 128 | 214 |
| text-bare | noTarget | 1.0874 | 1.0000 | 0 / 0 | 0 / 0 | 0 | 4 | 0 |
| text-bare | respell | 1.5932 | 2.4683 | 22723 / 10528 | 50736 / 12851 | 3839 | 101 | 109 |

## Changes at the same word key

| Profile | Pair | Root index | Lexical root | Root spelling | Realized affixes | Spelling | IPA | Root and affixes held, spelling changed | Exact gains / losses |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| lexicon-default | control -> noTarget | 14905 | 14893 | 14945 | 2052 | 14945 | 14893 | 52 | 27 / 12 |
| lexicon-default | control -> respell | 3732 | 3728 | 3751 | 505 | 3751 | 3728 | 24 | 6 / 4 |
| lexicon-default | noTarget -> respell | 12908 | 12900 | 14976 | 1717 | 14828 | 12900 | 1916 | 14 / 27 |
| lexicon-bare | control -> noTarget | 14944 | 14933 | 14992 | 0 | 14992 | 14933 | 62 | 82 / 40 |
| lexicon-bare | control -> respell | 3612 | 3606 | 3633 | 0 | 3633 | 3606 | 30 | 5 / 14 |
| lexicon-bare | noTarget -> respell | 13044 | 13034 | 15027 | 0 | 15027 | 13034 | 1995 | 30 / 81 |
| text-default | control -> noTarget | 12819 | 12800 | 12841 | 1074 | 12841 | 12800 | 43 | 125 / 66 |
| text-default | control -> respell | 3982 | 3975 | 3993 | 342 | 3993 | 3976 | 19 | 9 / 22 |
| text-default | noTarget -> respell | 10402 | 10381 | 12855 | 863 | 12771 | 10381 | 2370 | 54 / 126 |
| text-bare | control -> noTarget | 12807 | 12788 | 12830 | 0 | 12830 | 12788 | 43 | 224 / 103 |
| text-bare | control -> respell | 3822 | 3815 | 3832 | 0 | 3832 | 3815 | 18 | 18 / 34 |
| text-bare | noTarget -> respell | 10493 | 10472 | 12842 | 0 | 12842 | 10472 | 2370 | 89 / 226 |

## Replay checks

200,000 control words and full traces matched clean 413d69c3. All 20 word-key digests matched #562.
3,480 trace-on/off word comparisons matched.

| Profile | Reference-off keys | Different spelling | Different IPA | Different root index | Different attempts |
| --- | --- | --- | --- | --- | --- |
| lexicon-bare | 1000 | 0 | 0 | 0 | 0 |
| lexicon-default | 1000 | 0 | 0 | 0 | 0 |
| text-bare | 1000 | 0 | 0 | 0 | 0 |
| text-default | 1000 | 0 | 0 | 0 | 0 |
