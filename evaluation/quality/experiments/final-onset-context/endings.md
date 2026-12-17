# Unstressed final syllables in the English generator

The [standard comparison](comparison.md) uses a clean baseline at `f330ddb9` with the same source tree as `98d15401` on main. The candidate includes the new counts. I read each archived Word and its trace to measure the endings below.

An eligible root has at least two syllables and ends in an unstressed syllable starting with one consonant. The suffix is outside this root. A context here consists of the preceding sound, the onset and the number of coda phones (0, 1 or 2+). Unseen counts eligible roots whose context never occurs in the fitted table. Repairs counts all words with at least one recorded repair.

The three distance columns (whole ending, context and onset) show total variation in percent against 9,422 eligible endings from the same alignment that supplied the counts. Smaller values mean the distributions are closer. The last two columns count open final syllables starting with /ʃ/ and final /ʃən/ among eligible roots. These measurements describe corpus fit. Human preference was not tested.

## lexicon-default

| Seed | Version | Draws | Eligible | Unseen | Repairs | Whole ending | Context | Onset | Open /ʃ/ | /ʃən/ |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 101601885 | baseline | 10000 | 4145 | 339 | 267 | 32.82 | 38.80 | 6.40 | 184 | 213 |
| 101601885 | candidate | 10000 | 4152 | 204 | 222 | 27.66 | 29.98 | 6.50 | 59 | 273 |
| 2089697863 | baseline | 10000 | 4130 | 355 | 270 | 31.40 | 37.93 | 5.73 | 174 | 204 |
| 2089697863 | candidate | 10000 | 4119 | 204 | 234 | 26.56 | 29.23 | 6.41 | 53 | 291 |
| 3921817393 | baseline | 10000 | 4145 | 363 | 268 | 32.68 | 38.65 | 6.44 | 168 | 199 |
| 3921817393 | candidate | 10000 | 4153 | 212 | 228 | 27.88 | 30.24 | 7.39 | 48 | 271 |
| 3948943232 | baseline | 10000 | 4118 | 345 | 260 | 31.58 | 39.08 | 7.21 | 156 | 176 |
| 3948943232 | candidate | 10000 | 4100 | 181 | 213 | 27.27 | 31.25 | 7.01 | 37 | 247 |
| 69212153 | baseline | 10000 | 4178 | 360 | 321 | 32.21 | 37.97 | 5.78 | 176 | 207 |
| 69212153 | candidate | 10000 | 4184 | 205 | 265 | 27.56 | 29.29 | 6.51 | 58 | 285 |
| **All** | baseline | 50000 | 20716 | 1762 | 1386 | 29.08 | 34.54 | 6.21 | 858 | 999 |
| **All** | candidate | 50000 | 20708 | 1006 | 1162 | 24.34 | 25.30 | 6.45 | 255 | 1367 |

## lexicon-bare

| Seed | Version | Draws | Eligible | Unseen | Repairs | Whole ending | Context | Onset | Open /ʃ/ | /ʃən/ |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1304238451 | baseline | 10000 | 4205 | 412 | 258 | 33.63 | 37.85 | 5.49 | 186 | 221 |
| 1304238451 | candidate | 10000 | 4206 | 236 | 212 | 27.90 | 29.33 | 5.49 | 53 | 299 |
| 1498885173 | baseline | 10000 | 4140 | 356 | 218 | 32.45 | 37.02 | 5.96 | 158 | 200 |
| 1498885173 | candidate | 10000 | 4139 | 198 | 185 | 27.24 | 28.51 | 5.65 | 46 | 279 |
| 1696751198 | baseline | 10000 | 4201 | 334 | 236 | 31.59 | 36.87 | 5.58 | 158 | 198 |
| 1696751198 | candidate | 10000 | 4186 | 185 | 177 | 27.04 | 29.45 | 6.96 | 34 | 279 |
| 2380207674 | baseline | 10000 | 4160 | 345 | 248 | 32.99 | 37.75 | 6.09 | 168 | 196 |
| 2380207674 | candidate | 10000 | 4165 | 197 | 207 | 27.56 | 29.19 | 6.92 | 41 | 285 |
| 772709128 | baseline | 10000 | 4197 | 397 | 225 | 32.56 | 37.48 | 6.27 | 149 | 201 |
| 772709128 | candidate | 10000 | 4188 | 226 | 185 | 27.54 | 29.14 | 6.72 | 42 | 274 |
| **All** | baseline | 50000 | 20903 | 1844 | 1185 | 29.76 | 33.54 | 5.49 | 819 | 1016 |
| **All** | candidate | 50000 | 20884 | 1042 | 966 | 24.49 | 24.62 | 6.09 | 216 | 1416 |

## Checks across samples

All five default streams and all five bare-root streams have fewer words with repairs, fewer unseen contexts and lower whole-ending distance. The five separate 10,000-word bare monosyllable archives have identical SHA-256 digests before and after.

Three additional default streams of 10,000 words each (seeds 911110, 2025661 and 5011203) produced 12,531 eligible roots before and 12,536 after. Unseen contexts fell from 1,129 to 623 and words with repairs from 827 to 676. Whole-ending distance fell from 29.83% to 25.19%. Onset distance rose from 6.57% to 7.05%. There were 29,213 distinct spellings after the change, down from 29,242.

## Tradeoffs

In the default benchmark the combined endings better match the reference even though the distribution of their first consonant alone moves farther away. The reference has 1,187 /ʃ/ onsets among 9,422 eligible endings (12.6%). Their share drops from 2,209 of 20,716 (10.7%) to 1,998 of 20,708 (9.6%). The open /ʃ/ endings are still overrepresented and /ʃən/ remains underrepresented.

The [paired pronunciation report](uci/packet.md) identifies 4,590 changed spellings, 1,621 changes in winning attempt and no changes to words with monosyllabic roots in the default sample. Distinct spellings fell by 85 and 53 additional words had a spelling in the ordinary dictionary. The 85 fewer distinct spellings include a decline of 119 distinct spellings outside that dictionary and a gain of 34 inside it.

## Traced draws

Each row keeps the same planned syllable shapes, stress pattern and selected attempt. The first three final syllables changed in `engineDraws`. On the last, the recorded `onsetNeighborRedraw` used the /n/ remaining after a coda drop. To replay a row, start `createSeededRng` at its stream seed and call `generateWord({ rand, trace: true })` through that draw index. The automated tests use controlled counts and find examples by phonological context.

| Stream | Draw (zero-based) | Before | After | Plan | Attempt | Final change |
|---:|---:|---|---|---|---:|---|
| 101601885 | 2501 | mulashy | mulator | PSU | 1 | /ʃə/ → /tɚ/ before repairs |
| 101601885 | 2275 | hinsehin | hinsation | UPU | 0 | /hən/ → /ʃən/ |
| 101601885 | 56 | jugizircance | jugiservance | UPUU | 0 | /kəns/ → /vəns/ |
| 69212153 | 3464 | cunsontled | cunsentialed | PUU | 0 | Onset redrawn from /b/ to /ʃ/ instead of /t/ |
