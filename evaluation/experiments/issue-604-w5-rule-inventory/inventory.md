# W5: every spelling rule today's speller applies, measured for `fitted-pair-trigram`

Groundwork for step W5 of #604. For each rule: where it lives, what it does, when it runs, whether it runs when the writer is `fitted-pair-trigram`, how often the thing it exists for shows up, and a recommendation. Made at `origin/main` `86e7030d`. A scratch study; nothing is committed. How to rerun: `NOTES.md`.

## How it was measured

- **Sounds held fixed** (measured): 50,000 consecutive seeds from 3604000, every word (26,008 affixed). Each root is the default generator's. `legacy` is the default generator's own word. The trigram spells the same root on the same spell stream and the same suffix in view, then runs what a fitted config runs after the writer (join rules, budget check, consonant-letter cap; no gap spellings, no medial onset doubler). Replicated on 20,000 seeds from 4604000: every headline number moved by under 6 points (`out/replicate-4604000/`).
- **Dictionary**: 20,848 audited CMU roots from the writer alignment, one vote each, letters grouped as the aligner grouped them.
- **Dictionary sounds respelled by the trigram** (`out/dict-respelled/`): 3 draws per dictionary root. In sample, since the tables were fitted on these roots. It separates "the tables do not know this" from "generated sounds reach contexts the tables never saw".
- **Fire counts** come from the trace: `baseSpelling.edits` and `trace.repairs` of the selected attempt, and the join steps replayed per word.
- **Acceptance cases** run end to end through the public API, each issue on its own sample.

Counts are words unless a row says sites. Percentages are of the words or sites where the pattern can occur. Examples for every nonzero count are in `out/measures.md` (five per cell, seed order).

**Labels.** *Measured*: the number is in the files. *Inferred*: follows from measured numbers and the code, not tested directly. *Guess*: judgement.

**What runs with the trigram.** Nothing inside `legacy` runs: no grapheme weights, spelling rules, silent e, hard-letter or letter-context respelling, selection doubling, coverage planner or deduplication. Gap spellings and the medial onset doubler are off by config. What still runs: the join rules, the `-ity` rules, the final budget check and the consonant-letter cap. All of these read the root as plain letters; none reads the trigram's letter groups. (Measured from the census: `scripts/census.ts`.)

## Summary

| Recommendation | Rules |
| --- | --- |
| **Retire** (tables cover it) | grapheme weights and conditions; 27 of the 29 spelling rules (all but `ks-to-x` and `gz-to-x`, which become a port); silent e swap, marker, append and coda limit; `hard-c-onset`; `hard-g-silent-u`; the doubling model's limits; the medial onset doubler and closure spellings; the coverage planner and the in-writer caps; gap spellings; both deduplications; the seven legacy-path repairs that never run for English |
| **Port** (tables do not cover it) | hard-c letter check, with the suffix in view (in the writer); soft-c letter check (same port); root-final `c` and final `ff ss ll zz ck` (in the writer, as end-of-root context); `x` for /k s/ and /g z/ (in the writer) |
| **Keep as is** (does not depend on the writer) | `y-to-i` and its `-es`, the closed-syllable drop-e, the four join doublings, `hard-c-to-ck`, `unstressed-ic-to-ick`, `collapse-triple-letter`, the `-ity` rules, the final budget check and consonant-letter cap |
| **Fix regardless** (wrong for both) | the join's drop-e reads `/e$/` and removes vowel and softening e's: port it to read letter groups; `y-to-i` runs before the drop-e (`gryed`); three vowel letters at the join (no rule); for `legacy` while it stays default: `nc-to-nk` rewrites `nct` (`adjunct`), `iw-to-w`/`uw-to-w`/`iy-to-y` and the deduplications delete sounds (#489), `hard-g-silent-u` after /ŋ/ (#550) |

## 1. Grapheme choice

| Rule | Where | What it does | When | With trigram | Measure | Recommendation |
| --- | --- | --- | --- | --- | --- | --- |
| Grapheme weights, positional weights and conditions | `src/elements/graphemes/*.ts`, `src/core/grapheme-selection.ts`, `spelling-context.ts` | Picks each sound's letters from hand-set weights and context conditions: /k/ before /w/ is `c`. | Inside `legacy`, per sound | No. Replaced by the tables | W4 held-out exact match: `legacy` 15.2%, trigram 40.4% (#604 comment, measured there) | **Retire** (measured). Test: the W2 real-word scorer on the family split. |
| Suffix in view (`following`, `attachment`) | `write.ts:1436`, `hard-letter.ts`, `respellLetterContexts` `write.ts:1370` | Lets legacy's choices and hard-letter checks see the planned suffix: `gamfic` + `-ing` becomes `gamfick`. | Inside `legacy` | No. The fitted writers ignore it | Changes legacy's root in 1,047 of 26,008 affixed words: silent e left off 463, `c` → `k`/`ck` 125, other 459 (measured, `out/suffix-view.txt`) | **Port** the part the hard-c check needs (see §4). The silent-e part is covered by the joins' drop-e (inferred). |

## 2. Spelling rules (`spellingRules`, `src/config/english.ts:389–667`, applied by `applySpellingRules` `write.ts:191`)

All run inside `legacy` after grapheme choice: syllable scope per syllable, word scope on the joined root. None runs with the trigram. "Pattern" columns: the rule's own regex (with its letter roles) in the root as written, in words. Legacy fire counts are words of 50,000.

| Rule | Line | What it does (example) | Legacy fires | Pattern: trigram | Pattern: dictionary | Recommendation |
| --- | ---: | --- | ---: | ---: | ---: | --- |
| `nc-to-nk` | 391 | `nc` before a consonant or the end → `nk` (`banc` → `bank`) | 59 | 39 (0.08%) | 45 (0.22%: `adjunct`, `conjunction`, `bronc`) | **Retire** (measured). For legacy: **fix regardless**, it turns `nct` into `nkt`. Test: /ŋk/ written `nk`/`nc` share; trigram 94.7%, dictionary 95.4%. |
| `ae-hard-c-to-k` | 402 | closed /eɪ/ `ae` + `c` → `k` so magic-e gives `ake` | 66 | 0 | 0 | **Retire** (measured). |
| `ae-hard-g-to-gue` | 412 | `aeg` → `ague` (`vague`) | 8 | 1 | 0 | **Retire** (measured). |
| `ie-ue-hard-c-to-k` | 428 | closed `ie`/`ue` + `c` → `k` (`bike`, `duke`) | 173 | 3 | 0 | **Retire** (measured). |
| `magic-e` | 440 | split a closed e-digraph: `tiem` → `time` | 3,436 | 109 (0.22%) | 41 (0.20%) | **Retire** (measured). Test: closed e-digraph rate within the dictionary's. See §3 for the split share. |
| `magic-e-ie-ue` | 456 | finish the split for `ie`/`ue` | 93 | 60 (0.12%) | 31 (0.15%) | **Retire** (measured). |
| `ie-ue-before-e-coda` | 471 | `iece` → `ice` | 13 | 2 | 0 | **Retire** (measured). |
| `ae-before-e-coda` | 488 | `aege` → `age` | 53 | 0 | 0 | **Retire** (measured). |
| `ae-unsplit-to-ai` | 504 | closed `ae` left unsplit → `ai` (`faech` → `faich`) | 106 | 12 | 4 | **Retire** (measured). |
| `oa-to-split` | 518 | `oa` + one coda letter → `o_e`, 86% (`boat` → `bote`) | 986 | 197 (0.39%) | 83 (0.40%) | **Retire** (measured). |
| `ew-cluster-simplify` | 530 | `ew` before two consonants → `u` | 0 | 2 | 0 | **Retire** (measured; never fires today). |
| `ow-cluster-simplify` | 537 | /əʊ/ `ow` before two consonants → `ou` | 22 | 8 | 3 | **Retire** (measured). |
| `ks-to-x` | 549 | `ks` after a vowel or `n` → `x`, 25% | 57 | 342 (0.68%) | 35 (0.17%) | **Port**, in the writer (measured gap, inferred place). Root-final /k s/ written `x`: legacy 8.8%, trigram 48.6%, dictionary 81.0%; elsewhere 21.0% / 38.7% / 80.5%. On dictionary sounds the trigram writes `x` 77.7%, so the gap is generated contexts the tables back off from, not missing knowledge (measured). Not as a letter regex. |
| `cx-to-x` | 555 | `cx` → `x` | 12 | 0 | 0 | **Retire** (measured). |
| `cst-to-xt` | 562 | `cst` → `xt` | 134 | 21 (0.04%) | 3 (`ecstasy`) | **Retire** (measured). |
| `gz-to-x` | 569 | `gz` before a vowel → `x`, 85% (`egzam` → `exam`) | 77 | 42 | 1 | **Port**, in the writer (measured gap). /g z/ before a vowel written with `x`: legacy 81.1%, trigram 28.4%, dictionary 98.1% (95 sites). On dictionary sounds the trigram gets 98.1%, so it is the same back-off gap as `ks-to-x` (measured). |
| `sibilant-s-epenthesis` | 576 | `chs`/`shs` → `ches`/`shes` | 1 | 17 (0.03%) | 3 | **Retire** (measured). The `-es` join handles the suffix. |
| `cw-before-u-to-kw` | 585 | `cwu` → `kwu` | 46 | 0 | 0 | **Retire** (measured). |
| `cw-to-qu` | 592 | `cw` → `qu` | 529 | 0 | 0 | **Retire** (measured). /k w/ written `qu`: legacy 89.4%, trigram 81.4%, dictionary 89.6%; `kw` letters 9.8% / 9.3% / 6.9%. |
| `no-final-v` | 599 | final `v` → `ve`, 95% | 29 | 17 (0.03%) | 2 | **Retire** (measured; small). |
| `no-final-j` | 606 | final `j` → `ge`, 95% | 0 | 2 | 2 | **Retire** (measured). |
| `no-final-i` | 613 | final `i` → `y`, 95% | 665 | 231 (0.46%) | 79 (0.38%: `alibi`, `bikini`) | **Retire** (measured). |
| `ngx-to-nks` | 620 | `ngx` → `nks` | 0 | 0 | 0 | **Retire** (measured; never fires). |
| `eng-to-ing` | 627 | final `eng(s)` → `ing`, 95% | 1 | 1 | 1 (`ginseng`) | **Retire** (measured). |
| `ngk-to-nk` | 634 | `ngk`/`ngc` → `nk`/`nc` | 0 | 0 | 0 | **Retire** (measured; never fires). |
| `ckt-to-ct` | 641 | `ckt` → `ct` | 81 | 16 | 4 (`cocktail`) | **Retire** (measured). |
| `iy-to-y` | 648 | `iy` → `y` | 5 | 11 | 4 (`teriyaki`) | **Retire** (measured). For legacy: **fix regardless** (#489, deletes a vowel). |
| `uw-to-w` | 655 | `uw` → `w` | 14 | 1 | 1 (`thruway`) | **Retire** (measured). For legacy: **fix regardless** (#489). |
| `iw-to-w` | 662 | `iw` → `w` | 72 | 20 (0.04%) | 6 (`kiwi`, `taxiway`) | **Retire** (measured). For legacy: **fix regardless** (#489). |

## 3. Silent e

| Rule | Where | What it does (example) | When | With trigram | Measure (legacy / trigram / dictionary) | Recommendation |
| --- | --- | --- | --- | --- | --- | --- |
| `silentE:swap` and `silentE:marker` (magic-e for long vowels, 35%) | `english.ts:324`, `applySilentE` `write.ts:1137` | Long vowel + one coda consonant gets the split shape: `tiem`/`taim` → `time` | Inside `legacy`, after the syllables | No | Fires in 2,710 and 3,319 words. Root-final long vowel + one coda: split shape 61.4% / 50.5% / 61.5% of 10,346 / 10,346 / 3,154 sites. On dictionary sounds the trigram gives 59.7% (measured). | **Retire** (measured). The 11-point shortfall on generated sounds is the back-off gap, not a missing rule (inferred). Test: split share within a band of the dictionary's on held-fixed sounds. |
| `silentE:append` (after /v/, 95%) | `english.ts:355`, `appendSilentE` `write.ts:1223` | Final `v` gets an `e`: `lov` → `love` | Inside `legacy` | No | Fires in 618 words. Root ends in `v`: 0 / 17 (0.03%) / 2 (0.01%). | **Retire** (measured). |
| `codaLimit` (split only across one consonant) | `english.ts:362` | No split across a cluster: `snunde` is not written | Inside `legacy` | No | Long vowel + 2 or more coda sounds written as a split across the cluster: 8.7% / 10.9% / 12.2%. | **Retire** (measured). |
| `excludedCodas` (no split after /w j h/) | `english.ts:353` | No `e` after a glide coda | Inside `legacy` | No | Not measured separately; covered by the split-shape rows. | **Retire** (inferred). |
| Hard /g/ followed by silent e (#535) | effect of `silentE:marker` | `smog` written `smoge` | Inside `legacy` | No | Root ends `ge` for /g/: 20 / 0 / 1 (`renege`). | **Retire** (measured): the trigram does not do it. |

## 4. Hard-letter and letter-context respelling

| Rule | Where | What it does (example) | When | With trigram | Measure (legacy / trigram / dictionary) | Recommendation |
| --- | --- | --- | --- | --- | --- | --- |
| `hard-c`, soft-letter test | `english.ts:698`, `hard-letter.ts`, `respellHardLetters` `write.ts:1622` | `c` for /k/ before e, i or y (in the root or the suffix's first letter) → `k` or `ck`: `farcew` → `farkew`, `panic` + `-ing` → `panicking` | Inside `legacy`; sees the suffix | No. Only the join's `hard-c-to-ck` (stressed short vowel) and `unstressed-ic-to-ick` (-ic) reach the trigram | Fires in 1,640 words (all three tests). Inside the root: 0 / 53 (0.11%) / 1. At the join, after the join rules: 0 / 77 of 24,886 (0.31%) / –. The join rules fire 156 and 81 times on trigram roots and 0 on legacy roots. Examples: `thacceeds`, `recessionts`, `miereac·ed`. | **Port** into the writer (measured gap). The trigram spells a whole root at once, so "a `c` for /k/ cannot precede a group starting e, i or y, nor end the root before such a suffix" can be a zero in its chain: no extra draws. It needs the suffix's first letter as input. Test: no `c` for /k/ before e/i/y in 20,000 held-fixed words and at the join. |
| `hard-c`, root-final test | same | Root-final `c`/`cs` outside -ic/-ac → `k`/`ck`: `molstisc` → `molstisk`; kept before a suffix starting t, a, o, u | Inside `legacy` | No | Root ends in such a `c`: 2 / 237 (0.47%) / 18 (0.09%). One-syllable roots with a short vowel and final /k/: `c` in 302 of 715 trigram roots, 15 of 708 legacy, 12 of 132 dictionary (measured, `scripts/peek.ts`). | **Port** into the writer as end-of-root context (measured gap; place inferred). Trigram on dictionary sounds: 0.13%, near the dictionary's 0.09%, so this too is generated contexts (measured). |
| `hard-c`, `ck` only after a short single vowel | same | `yarck` → `yark` | Inside `legacy` | No | 0 / 16 / 1. | **Retire** (measured; small). |
| `letterContext:soft-c` | `english.ts:717`, `respellLetterContexts` `write.ts:1370` | `c`/`sc` for /s/ before a, o, u → `s`: `canc` + `-able` | Inside `legacy`, after the coverage planner; sees the suffix | No | Fires in 435 words. `c`/`sc` for /s/ before a, o, u: 0 / 15 (0.03%) / 2 (`facade`). | **Port** with the hard-c check (same mechanism, small). Measured. |
| `letterContext:hard-c-onset` | `english.ts:719` | onset `k` before /eɪ/ or /ɚ/ written a/o/u → `c`: `kader` → `cader` | Inside `legacy` | No | Fires in 847 words. Share written `k`: 0% / 10.2% / 4.3% (`kale`, `kapok`). | **Retire** (measured; `k` reads right there, guess). |
| `orthographicRepair:hard-g-silent-u` | `english.ts:688`, `write.ts:2218` | Insert `u` after `g` before e/i/y across a syllable join: `gegi` → `guegi` | Inside `legacy` | No | Fires in 275 words. `g` for /g/ before e/i/y still in the root: 547 (1.09%) / 370 (0.74%) / 114 (0.55%: `get`, `give`). Its harm, a silent `u` after `ng` for /ŋ/ (#550): 220 / 2 / 1. | **Retire** (measured). For legacy: **fix regardless** (#550). |
| Soft `g` before a, o, u (#504; no rule today) | – | `gack` for /dʒæk/ | – | – | `g` for /dʒ/ or /ʒ/ before a, o, u: 56 / 35 / 2. | Not a rule. Could join the hard-c port as a third letter check (guess). |

## 5. Doubling

| Rule | Where | What it does (example) | When | With trigram | Measure (legacy / trigram / dictionary) | Recommendation |
| --- | --- | --- | --- | --- | --- | --- |
| Selection doubling model (lax-vowel trigger 80%, `finalDoublingOnly f s l z k`, `neverDouble`, `neverDoubleFinal b d g`, `neverDoubleAfter ea`, suppressions, realizations `k → ck`) | `english.ts:289`, `spelling-doubling.ts`, `write.ts:2000` | Doubles a consonant after a short vowel: `bel` → `bell` | Inside `legacy`, per sound | No | Doubles in 2,613 words (`ll` 699, `ss` 414, `ck` 337, `ff` 268). One-syllable root, short vowel, final /f s l z k/, written doubled: 80.6% / 48.6% / 70.1%. On dictionary sounds the trigram gives 57.4%: a gap even in sample. Two or more doubles in a root: 0.05% / 0.67% / 0.64%. Final `bb dd gg`: 0 / 11 / 4. Double before a consonant: 0.01% / 1.11% / 2.07%. After a vowel group: 2 / 74 / 23. | Limits: **retire** (measured; trigram at the dictionary's rates). Final doubling: **port** as end-of-root context in the writer, the same work as the root-final `c` (measured gap; place inferred). |
| `medialOnsetDoubling` | `english.ts:299`, `medial-onset-doubling.ts:143` | Doubles a single medial onset after a stressed short vowel: `leter` → `letter` | After the writer, on the selected attempt (`finalize_root_spelling`) | No (off by config) | Fires in 548 words. Sites after a stressed open /æ ɛ ɪ ʌ/ written with one letter, onset /b d f g l m n p s t/, doubled: 13.7% / 25.8% / 32.2% (#517). | **Retire** (measured; trigram nearer the dictionary). Test: that share, held fixed. |
| `medialClosureSpelling` (`ck`, `tch`, `dg`) | `english.ts:303`, same file | `jaket` → `jacket`, `kichen` → `kitchen` | Same | No (off by config) | Fires in 118 words. Same sites with /k tʃ dʒ/: 18.2% / 26.2% / 36.6%. | **Retire** (measured). |

## 6. Spelling budgets

| Rule | Where | What it does | When | With trigram | Measure (legacy / trigram / dictionary) | Recommendation |
| --- | --- | --- | --- | --- | --- | --- |
| Coverage planner (`spellingBudget:respell`) under `preserve-phones`, with the caps 4 consonant letters, 4 consonant graphemes, 3 final consonant letters, 2 vowel letters | `english.ts:676`, `spelling-coverage.ts`, `writeCoverageSpelling` `write.ts:1568` | Respells within the caps before and after word rules | Inside `legacy` | No | Respells in 78 words; infeasible in 138. In the root: 3+ vowel letters 0.18% / 0.75% / 1.28%; 5+ consonant letters 0.11% / 0.72% / 0.76%; 4+ final consonant letters 0.57% / 0.80% / 0.98%. | **Retire** for the fitted writer (measured; the trigram is under the dictionary on all three). WX5 decides the caps themselves. |
| Final budget check (`final-morphology`) | `generate.ts:427` | Measures the affixed word; skips the cap when over budget | After the join | Yes, letters | Over budget, cap skipped: 431 / 698 of 26,008. | **Keep as is** (measured). |
| Consonant-letter cap at the join | `generate.ts:461` (`repairConsonantLetters`) | Cuts consonant letters past 4 in the affixed word | After the join | Yes, letters | Fired 0 / 0 times in 26,008 affixed words. | **Keep as is**; it never fires (measured). WX5 can delete it. |

## 7. Gap spellings

| Rule | Where | What it does | When | With trigram | Measure | Recommendation |
| --- | --- | --- | --- | --- | --- | --- |
| 16 entries (`be`, `he`, `me`, `we`, `to`/`two`, `do`, `you`, `any`, `people`, `would`, `could`, `who`, `when`, `which`, `what`) | `english.ts:370`, `gap-spelling.ts:76` | Replaces a bare word whose sounds match exactly: /tu/ → `to` 85%, `two` 15% | After the writer and pronunciation, per bare attempt | No (off by config) | Fired in 11 of 50,000 words. Constructed 1,000 draws per entry (`out/gap-spellings.md`): the trigram writes the real word for `people` 97.7%, `any` 97.5%, `could` 96.2%, `to`/`two` 60.1%, `who` 49.6%, `when` 41.4%, `which` 28.0%, `you` 30.2%, `be` 27.9%, `do` 18.4%, `would` 8.2% (`wood` 91.8%), `what` 0%. Legacy's writer writes them 0–9%. | **Retire** (measured). The `what` entry is /wɑt/ but CMU has /wʌt/, so the tables cannot give it; the trigram writes `watt`. These are in-sample homophones (`wood`, `two`), which is a copying question for WX4, not a rule. |

## 8. Junction and letter repairs inside the writer

| Rule | Where | What it does (example) | When | With trigram | Measure (legacy / trigram / dictionary) | Recommendation |
| --- | --- | --- | --- | --- | --- | --- |
| `deduplicateAdjacentLetters` | `write.ts:2034` | Drops a letter when two choices in a syllable meet on the same letter: `ee`+`ed` → `eed` | Inside `legacy`, per choice | No | Fires in 24 words. | **Retire** (measured). For legacy: **fix regardless** where it deletes a sound (#489). |
| `deduplicateSyllableJoin` | `write.ts:2150` | Same across a syllable join: `c`+`c` for /k s/ → `c` | Inside `legacy` | No | Fires in 234 words. Root sound with no letters: 193 / 0 / –. Same letter across two sounds' groups (`accent`): 5 / 146 (0.29%) / 94 (0.45%). | **Retire** (measured). For legacy: **fix regardless** (#489). |
| `repairConsonantPileups`, `repairJunctions:backstop`, `repairConsonantLetters`, `repairFinalConsonantLetters`, `repairVowelLetters`, `repairVowelLetters:postJoin`, `postSpellingBackstop` | `write.ts:541`, `793`, `877`, `974`, `1036`, `writeLegacySpelling` `1669` | Delete letters to meet caps (the older path) | Inside `legacy`, only when the policy is not `preserve-phones` | No | 0 fires in 50,000 words: English uses `preserve-phones`, so `writeLegacySpelling` never runs (measured). | **Retire** (measured; dead for English). |
| False digraph over coda + /h/ (#514; no rule today) | – | `wosheek` /wɑz.hi:k/ | – | – | 121 / 87 / 52 (dictionary: compounds, `anthill`). | Not a writer rule; #514 puts the guard in the root-join rules (keep outside W5). |

## 9. Joins (affix boundary rules, `english.ts:35–142`, `attach.ts:268`)

These run for both writers, after the writer, on the selected attempt. They read the root as plain letters. Counts are affixed words of 26,008 (sounds held fixed).

| Rule | Line | What it does (example) | Fires: legacy / trigram | Failure it causes or misses: legacy / trigram | Recommendation |
| --- | ---: | --- | ---: | --- | --- |
| `y-to-i` (and `-es` after consonant + y) | 35, 37 | `cry` + `-ed` → `cried`, `cry` + `-s` → `cries` | 582 / 488; `-es` 307 / 270 | Consonant + `y` left before a non-i suffix (`gry·ed`, because `ye` is dropped after `y-to-i` ran): 11 / 4. `ii` at the join (`thrai·ing`, `perpi·ing`): 17 / 47. | **Keep as is** (measured). **Fix regardless**: run the e-drop before `y-to-i` for `ye` (`gryed`), small. `ii` is English (`skiing`); the trigram's rise follows from retiring `no-final-i` (inferred). |
| `drop-silent-e` (`/e$/`) | 40 | Drop a final e before a vowel suffix: `make` + `-ing` → `making` | 2,500 / 2,896 | Took a vowel's e (`nakee` → `naked`, `subte` → `subting`): 208 / 240. Took `re` for /ɚ/ after a consonant (#549, `mabring`): 39 / 3. Took the softening e of `ge`/`ce` before a, o, u (#545): 9 / 20. | **Fix regardless**, then **port** to read letter groups (measured). With the trigram the root's groups are exact (`ee`=/i:/, `ge`=/dʒ/, `re`=/ɚ/), so the join can drop only a silent e and keep a softening e before a, o, u. Test: the three failure counts at zero with ordinary drops (`making`) unchanged. |
| `drop-silent-e` (closed syllable; `-ist -ism -ian -ial -s`) | 42 | Drop the silent e of a closed root before those suffixes | 519 / 791 | Silent e kept before a vowel suffix: 0 / 0. | **Keep as is** (measured). |
| `double-consonant`, `double-voiceless-s`, `voiced-s-to-zz` | 77, 85, 91 | Double a final consonant after a stressed short vowel: `stop` + `-ing` → `stopping` | 610 / 620; 21 / 36; 12 / 6 | Doubled the last letter of a vowel group (`wer·ring`; English after stressed /ɚ/, `stirring`): 53 / 49. After a multi-letter group (`colonn·ed` with `olo`=/ɚ/): 0 / 3. | **Keep as is** (measured). Reading groups would stop the 3 trigram cases (inferred). |
| `hard-c-to-ck`, `unstressed-ic-to-ick` | 97, 105 | `panic` + `-ing` → `panicking` | 0 / 156; 0 / 81 | See hard-c at the join (§4): 77 trigram words still end in `c` before e/i/y. | **Keep as is** (measured); the writer port covers what they miss. |
| `collapse-triple-letter` | 139 | `full` + `-ly` → `fully` | 6 / 11 | Tripled letter in the word: 3 / 3. | **Keep as is** (measured). |
| `ity-velar-softening`, `ity-diphthong-flattening` | 782, 790 | `electric` + `-ity` → `electricity` (sound); `divine` → `divinity` | 10 / 10; 0 / 1 | Sound changed, letters kept (`bokis·ity`): 11 / 10 of 150 `-ity` words. | **Keep as is** (measured; the flattening TODO in the code stands for both). |
| Three vowel letters across the join (no rule) | – | `spau·ed`, `ritia·ing` | – | 107 / 254 (0.43% / 1.02%). | **Fix regardless** at the join (measured; worse with the trigram). |

## 10. Rules not in the issue's list

- **The suffix in view** (§1) and **soft g before a, o, u** (§4) are behaviours, not named rules.
- **`hard-c-onset`** (§4) is a letter-context rule the issue's list folds into "letter-context respelling".
- **The seven legacy-path repairs** (§8) are named in code but never run for English.
- **Sound repairs that appear in the trace** (`repairStressedNuclei`, `alternateUnstressedRootNucleus`, `repairClusters`, `clearBannedSecondaryStress`) change sounds before spelling. They are outside W5.
- **The `in-` → `im-` allomorph and `-ed`/`-s` allomorphs** are morphology. Outside W5, as #604 says.

## Acceptance cases

Each issue's own sample rerun end to end at `86e7030d`, today's default against the same config with the trigram writer (`gapSpellings: []`, no medial onset doubler). Each writer picks its own roots, so the columns are different words. Counts are words; all measured. Full tables and five examples per cell: `out/acceptance.md`.

| Issue | Measure | Today | Trigram | Verdict |
| --- | --- | ---: | ---: | --- |
| #486 | /ʃ/ written `s` in an onset | 85 | 15 | Reduced |
| #486 | initial `ci`/`ti`/`si` for /ʃ/; initial `ew` for /u/ | 4; 2 | 0; 0 | Gone |
| #486 | consonant + `re` for final /ɚ/ | 81 | 7 | Reduced |
| #486 | /kw/ written `kw`; /b/ written `pb` | 15; 1 | 18; 2 | Unchanged (`kwoodmap`, `cupbwises`) |
| #486 comment | /ʃ/ written `ce`; `sc`; `sch` | 4; 9; 23 | 20; 17; 22 | Worse for `ce` and `sc`, unchanged for `sch`. Many `ce` are the -aceous shape (`turtaceates`), but `rescon` for /rəˈʃɑn/ misreads. |
| #488 | coda /ʃ/ written `ch` | 25 | 3 | Reduced |
| #489 | a root sound with no letters; a vowel with none; selections differ from the letters | 72; 9; 5,368 | 0; 0; 0 | Gone. The trigram has no rewrites, so its trace and letters agree by construction. |
| #504 | onset /dʒ/ written `g` before a, o, u | 30 | 3 | Reduced |
| #504 | `ge`/`dge` lost its e before a suffix's a, o, u | 2 | 5 | Worse (a join fault; see §9) |
| #504 comment | /ʒ/ written `g` before a, o, u | 0 | 3 | Worse (`degamaral`) |
| #507 | onset /v/ written `ph`; root-final /v/ written `f` | 9; 2 | 0; 1 | Gone; unchanged |
| #510 | root-final /k s/ written `x` | 7.0% of 86 | 26.8% of 71 | Reduced, still far below the dictionary's 81%. Its `other` 7 are `fakes`, `clokes` (split VCe over /ks/), which read well. |
| #517 | words with a stressed short vowel + medial consonant, doubled | 14.8% of 2,358 | 37.7% of 2,262 | Reduced, perhaps overshot: per site held fixed the dictionary is 32.2%, trigram 25.8%. The issue's main measure, the `quality:pr` trigram distance, was not rerun. |
| #534 | /dʒ/ before /g d r/ misread | 1 | 3 | Worse, tiny (`famnagract`). Today's count was already 1 after #520. |
| #535 | root ends `ge` for /g/ | 8 | 3 | Reduced (`tinege`). Held fixed it was 20 → 0. |
| #536 | /k/ written `ch` | 121 | 285 | Worse. Some are hard-ch shapes (`chloride`, `chrotechs`), but `cheda`, `changumed` misread. |
| #545 | root `ge` lost its e before a, o, u | 7 | 6 | Unchanged (the join, not the writer) |
| #547 | coda /k/ written `lk` after i or u | 0 | 1 | Unchanged (`vaulks`, which reads like *caulks*) |
| #549 | `re` for /ɚ/ lost its e at the join | 11 | 1 | Reduced. The join fault remains; the trigram rarely writes `re`. |
| #550 | `u` after `ng` for /ŋ/ | 39 | 0 | Gone |
| #514 (related) | `sh ch th ph gh` over a coda + /h/; h lost after a digraph | 55; 8 | 39; 0 | Reduced; gone |
| #557 (related) | hyphenated form ≠ clean form | 918 | 0 | Gone. Inferred: the fitted writer gives the parts and the word from one spelling. |
| #454 (related) | final /s/ chose `ce`/`se` and the root differs | 78 | 0 | Gone (as #489) |
| #457 (related) | inventory fallback /i:/ `ee` | 0 | 0 | Does not apply: only `legacy` has an inventory fallback, and today's count is already 0. |

**What could not be rerun.** #517's main measure is the `quality:pr` trigram distance, which needs the suites; I used the issue comment's screen. #489's trace half (rewrites that the trace does not name) is moot for the trigram, which has no rewrites. #534's original 11 words were on a commit before #520; today's count is already 1.

## Proposed order of work

Smallest and safest first. "Fitted only" changes no default output.

1. **Retirement tests** (fitted only, tests only). One test file that spells held-fixed sounds with the trigram config and checks each retired rule's pattern against a band around the dictionary rate (§2, §3, §5, §6, §8). Names the rules it retires.
2. **Hard-c and soft-c letter check in the fitted writer, seeing the suffix's first letter** (fitted only). Adds `following` to the fitted chain as a final-letter constraint.
3. **End-of-root context in the fitted writer** for root-final `c` and final `ff ss ll zz ck`, and the `x` back-off gap for /k s/ and /g z/ (fitted only). Decide first whether this is a table change (W4/W6) or a writer rule; the dictionary-sounds respell says the tables know it (guess on the fix).
4. **The join's drop-e reads letter groups** (changes default output). Keep a vowel's e, `re` for /ɚ/, and the softening e of `ge`/`ce` before a, o, u; drop `ye`'s e before `y-to-i`. Fixes #545, #549 and `gryed` for both writers.
5. **Three vowel letters at the join** (changes default output). Needs a decision on the spelling (`-ying`? a hyphen? a different suffix form): guess.
6. **Legacy-only fixes, only if `legacy` stays default for a while** (changes default output): `nc-to-nk` sparing `nct`; `iw`/`uw`/`iy` and the deduplications not deleting sounds (#489); `hard-g-silent-u` not after /ŋ/ (#550).
7. **W6**: switch the default, then delete the retired rules and config by name in its own PR (changes default output).
