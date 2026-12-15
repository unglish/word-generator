# Blind read, respelled (2026-12-15)

The maintainer read 180 pairs on the default engine: #641 (stress after sounds) against this PR
(stress planned before sounds). 120 pairs are consecutive seeds from 8,200,000 whose words differ
(46 identical seeds skipped); 60 are roots of 3+ syllables from 8,300,000. Sides were shuffled per
row. Each word was shown as a fixed respelling (`scripts/respell.mjs`: one spelling per sound,
hyphenated syllables, main stress in capitals), with real spellings hidden by default.

| Block | This PR | #641 | Even | Sign test |
| --- | ---: | ---: | ---: | ---: |
| All lengths (120) | 25 | 28 | 67 | p = 0.78 |
| Roots of 3+ syllables (60) | 20 | 16 | 24 | p = 0.62 |
| Total (180) | 45 | 44 | 91 | p = 1.0 |

`scripts/picks.mjs` lists the respelled pairs each side won. 66.5% of roots change every consonant
between the two versions, so most pairs compare unrelated words; the read tests whether words got
audibly worse, not the rate changes the measures show.

This PR picked (seeds): 8200003 8200006 8200009 8200020 8200035 8200041 8200058 8200059 8200060
8200061 8200065 8200076 8200079 8200084 8200085 8200092 8200100 8200105 8200107 8200109 8200113
8200141 8200142 8200156 8200163 8300002 8300056 8300075 8300076 8300096 8300101 8300114 8300122
8300129 8300134 8300144 8300194 8300217 8300218 8300223 8300224 8300228 8300229 8300230 8300236

#641 picked (seeds): 8200007 8200008 8200010 8200014 8200023 8200024 8200030 8200037 8200046
8200049 8200053 8200066 8200075 8200077 8200078 8200095 8200102 8200112 8200114 8200115 8200121
8200134 8200135 8200138 8200144 8200147 8200149 8200157 8300003 8300008 8300026 8300044 8300046
8300088 8300091 8300095 8300098 8300104 8300146 8300148 8300149 8300175 8300197 8300212

All other seeds in the two blocks were called even.
