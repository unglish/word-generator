# WX2: a read-back measure for the writer (#604)

A time-boxed spike for exploration WX2 of
[#604](https://github.com/unglish/word-generator/issues/604). Nothing here merges
to `main`. Each claim is labelled **measured**, **inferred** or **guess**.

## Recommendation

- **Reader: a letter-to-sound reader fitted on W3's aligned corpus**
  (`reader.ts`). For each letter group (1 to 4 letters) at a place in a
  spelling, it estimates how often those letters, in that letter context, were
  aligned as one unit spelling a given sound. The context is the letter before
  and the three letters after, with word-edge markers. It backs off to letter
  classes (front vowel letter `e i y`, back vowel letter `a o u`, consonant,
  edge) and then to no context, with Witten–Bell smoothing. It reads letters
  only: no stress, syllables or sounds. It is fitted on nine folds and reads
  words from the tenth (`foldOf`), so a dictionary word never vouches for
  itself.
- **Score: the weakest unit on the intended reading.** Split the spelling into
  units that yield the intended sounds, choosing the split the reader likes
  best. For each unit, take the reader's probability for the intended sounds
  over its probability for the best reading of the same letters in the same
  place. The word's score is the lowest of these ratios. It is computed
  separately over consonant units and vowel units.
- **Threshold: flag a word when a consonant unit's ratio is below 0.02, or a
  vowel unit's ratio is below 0.001.** Measured on held-out dictionary roots,
  this flags 1.1% of real spellings on consonants and 3.3% on either
  (`results/ceiling.md`).
- **Accept line: not fully met.** Measured: the flag catches 31 of the 35
  witnesses and passes 25 of the 27 dictionary controls. It misses both #536
  witnesses (hard `ch` before `e` is common in English), one loosely specified
  #504 witness by a hair (`eloongable`, 0.052), and one #504 witness whose
  intended sounds I had to guess (`opirgidedgal`). It flags two named #504
  controls, `genre` and `regime`: French loans whose `g`=/ʒ/ no letter-based
  reader of English gets right. Details are below.
- **Do not use the existing `reading` data as the reader.** It flags all 35
  witnesses, but it also flags 12 of 27 controls and 57% of real dictionary
  roots. It certifies the legacy writer's own spellings more readily than real
  English spellings (measured; see [rejected](#what-i-tried-and-rejected)).

### How it would become a column in the real-word scorer (W2)

Inferred design, not built:

1. Move `reader.ts`, the `scores` function and `READ_BACK` from `thresholds.ts`
   into `evaluation/corpus/read-back.ts`, with tests. The tests should cover
   determinism, a held-out fold (a root's own spelling never trains its
   reader), and a few witness rows (`gack`, `safe`, `cechvunded`, the `chef`
   control).
2. In `real-word-cli.ts`, fit the reader once from W3's aligned corpus. Either
   call `alignRoots` in-process, or take `--aligned PATH` and check it against
   a pinned hash. The W3 alignment of the pinned inputs has SHA-256
   `521278ea…1c13` (measured, identical here and in two clean sandbox runs).
3. For each target root and replicate, call `setFold(foldOf(root.spelling))`.
   Read the writer's spelling against the root's mapped sounds and record the
   read-back flag.
4. Add `misread` to `MEASURES`, with `misread (consonant)` and
   `misread (vowel)` as sub-measures. Like `dictionary rare`, add
   `dictionary misread`: the real spelling read back. Report the median
   replicate and range by syllable count, as the other measures are.
5. Cost: one replicate of the whole baseline run, which loads the roots,
   spells 20,849 of them with the writer and reads each spelling back, took
   about 27 s of user CPU locally (measured, on a loaded machine). I did not
   time the reader on its own.

For W4 review packets, the same reader can read generated words against their
traced sounds, using all folds.

## The witness table

Sources: **issue** means the sounds are the issue's IPA, with stress and
syllable marks dropped and /kʰ/ written /k/. **loose** means the issue gives
only a gloss ("jack", "ends like joys") or no sounds. Then I kept the issue's
stated sound for the faulty unit and read every other letter in its most
ordinary way. `gaol` and `fishnet` are not in CMUdict, so their sounds are hand
transcriptions too. **root** means the audited root's aligned sounds. **cmu**
means the first CMUdict pronunciation, mapped through the corpus's own
token-to-sound table.

Kinds: **witness** must flag. **control** is a dictionary word the issue names;
it must pass. **added** is a dictionary control I added for a pattern the issue
names without listing words; it must pass. **exception** is an English exception
the issue names (`of`, `gaol`); either verdict is acceptable.

The numbers are each unit's ratio (lower is worse). The flag is consonant <
0.02 or vowel < 0.001. "Inventory" is the existing `reading` data's verdict.
Measured (`results/witnesses.md`, `results/witnesses.jsonl`).

| Issue | Kind | Spelling | Intended | Sounds from | Reader's best reading | Weakest consonant unit | Weakest vowel unit | Read-back | Inventory |
| ---: | --- | --- | --- | --- | --- | --- | --- | :---: | :---: |
| #504 | witness | `gack` | /dʒ æ k/ | loose | /g æ k/ | `g=/dʒ/` 1.3e-05 | — | **flag** | flag |
| #504 | witness | `gane` | /dʒ eɪ n/ | loose | /g eɪ n/ | `g=/dʒ/` 1.1e-06 | — | **flag** | flag |
| #504 | witness | `gavishy` | /dʒ æ v ə ʃ i:/ | issue | /g æ v ɪ ʃ i:/ | `g=/dʒ/` 5.7e-06 | `i=/ə/` 0.00068 | **flag** | flag |
| #504 | witness | `chogoys` | /tʃ ɔ dʒ ɔɪ z/ | loose | /tʃ ə g ɔɪ z/ | `g=/dʒ/` 6.2e-05 | `o=/ɔ/` 0.98 | **flag** | flag |
| #504 | witness | `itagable` | /ɪ t ə dʒ ə b ə l/ | loose | /aɪ t ə g ə b ə l/ | `g=/dʒ/` 2.3e-05 | `i=/ɪ/` 0.55 | **flag** | flag |
| #504 | witness | `eloongable` | /ɪ l u n dʒ ə b ə l/ | loose | /ɛ l u ŋ g ə b ə l/ | `g=/dʒ/` 0.052 | `e=/ɪ/` 0.65 | pass | flag |
| #504 | witness | `opirgidedgal` | /əʊ p ɚ g ɪ d ɛ dʒ ə l/ | loose | /əʊ p ɚ dʒ aɪ d ɛ dʒ ə l/ | `g=/g/` 0.084 | `i=/ɪ/` 0.075 | pass | flag |
| #504 | witness | `fagoss` | /f æ ʒ ə s/ | issue | /f ə g ɔ s/ | `g=/ʒ/` 1e-06 | `o=/ə/` 0.024 | **flag** | flag |
| #504 | witness | `cogar` | /k əʊ ʒ ɚ/ | issue | /k ɑ g ɚ/ | `g=/ʒ/` 1e-06 | `o=/əʊ/` 0.094 | **flag** | flag |
| #504 | witness | `magorly` | /m ɑ ʒ ɚ l i:/ | issue | /m ə g ɚ l i:/ | `g=/ʒ/` 1e-06 | `a=/ɑ/` 0.012 | **flag** | flag |
| #504 | witness | `itegurk` | /ɪ t ɛ ʒ ɚ k/ | loose | /ɪ t ɪ g ɚ k/ | `g=/ʒ/` 1e-06 | `e=/ɛ/` 0.59 | **flag** | flag |
| #504 | witness | `turnmaisegorrer` | /t ɚ n m eɪ s ɛ ʒ ɔ r ɚ/ | loose | /t ɚ n m eɪ s ə g ɔ r ɚ/ | `g=/ʒ/` 1e-06 | `e=/ɛ/` 0.027 | **flag** | flag |
| #504 | witness | `sproggiligat` | /s p r ɔ g ɪ l ɪ ʒ æ t/ | loose | /s p r ɑ g ɪ l ə g æ t/ | `g=/ʒ/` 1e-06 | `o=/ɔ/` 0.16 | **flag** | flag |
| #504 | control | `jack` | /dʒ æ k/ | root | /dʒ æ k/ | — | — | pass | pass |
| #504 | control | `jane` | /dʒ eɪ n/ | cmu | /dʒ eɪ n/ | — | — | pass | pass |
| #504 | control | `joys` | /dʒ ɔɪ z/ | cmu | /dʒ ɔɪ z/ | — | — | pass | pass |
| #504 | control | `manageable` | /m æ n ɪ dʒ ə b ə l/ | cmu | /m æ n æ dʒ ə b ə l/ | — | `a=/ɪ/` 0.29 | pass | flag |
| #504 | control | `genre` | /ʒ ɑ n r ə/ | root | /dʒ ə n ɚ/ | — | `n=/ɑ n/` 6.2e-05 | **flag** | flag |
| #504 | control | `regime` | /r ə ʒ i: m/ | root | /r ɛ dʒ aɪ m/ | `g=/ʒ/` 1e-06 | `i=/i:/` 0.0015 | **flag** | flag |
| #504 | added | `gem` | /dʒ ɛ m/ | root | /dʒ ə m/ | — | `e=/ɛ/` 0.16 | pass | pass |
| #504 | added | `giant` | /dʒ aɪ ə n t/ | root | /g i: ə n t/ | `g=/dʒ/` 0.43 | `i=/aɪ/` 0.62 | pass | pass |
| #504 | added | `gap` | /g æ p/ | root | /g æ p/ | — | — | pass | pass |
| #504 | exception | `gaol` | /dʒ eɪ l/ | loose | /g ɔ l/ | `g=/dʒ/` 1.2e-05 | `ao=/eɪ/` 6.7e-06 | **flag** | flag |
| #504 | exception | `margarine` | /m ɑ r dʒ ɚ ə n/ | root | /m ɑ r g ɚ i: n/ | `g=/dʒ/` 0.00038 | `i=/ə/` 0.19 | **flag** | flag |
| #504 | exception | `algae` | /æ l dʒ i:/ | root | /æ l eɪ/ | `g=/dʒ/` 0.025 | `ae=/i:/` 0.0054 | pass | flag |
| #507 | witness | `safe` | /s ɑ v/ | issue | /s eɪ f/ | `fe=/v/` 1e-06 | `a=/ɑ/` 0.013 | **flag** | flag |
| #507 | witness | `brofe` | /b r ɑ v/ | issue | /b r ə f/ | `fe=/v/` 1e-06 | `o=/ɑ/` 0.071 | **flag** | flag |
| #507 | witness | `acowfe` | /ɑ k aʊ v/ | issue | /ə k əʊ f/ | `fe=/v/` 0.00067 | `a=/ɑ/` 0.0092 | **flag** | flag |
| #507 | witness | `staldife` | /s t ɑ l d ɪ v/ | issue | /s t æ l d aɪ f/ | `fe=/v/` 1e-06 | `i=/ɪ/` 0.019 | **flag** | flag |
| #507 | witness | `gofe` | /g ɔ v/ | issue | /g ə f/ | `fe=/v/` 1e-06 | `o=/ɔ/` 0.16 | **flag** | flag |
| #507 | witness | `bodilfed` | /b ɔ d ɪ l v d/ | issue | /b ə d ɪ l t/ | `fe=/v/` 0.0038 | `o=/ɔ/` 0.029 | **flag** | flag |
| #507 | witness | `sofing` | /s ʌ v ɪ ŋ/ | issue | /s əʊ f ɪ ŋ/ | `f=/v/` 2.3e-06 | `o=/ʌ/` 0.00022 | **flag** | flag |
| #507 | witness | `urcteefer` | /ɚ k t i: v ɚ/ | issue | /ɚ k t i: f ɚ/ | `f=/v/` 1e-06 | — | **flag** | flag |
| #507 | witness | `phunied` | /v ʌ n i: d/ | issue | /f u n aɪ d/ | `ph=/v/` 1e-06 | `u=/ʌ/` 0.32 | **flag** | flag |
| #507 | witness | `pherlorb` | /v ɛ r l ɚ b/ | issue | /f ɚ l ɔ r b/ | `p=/v/` 0.0041 | — | **flag** | flag |
| #507 | witness | `phalbrel` | /v æ l b r ɪ l/ | issue | /f ɑ l b r ə l/ | `ph=/v/` 1e-06 | `e=/ɪ/` 0.0015 | **flag** | flag |
| #507 | witness | `shephor` | /ʃ ɛ v ɚ/ | issue | /ʃ ə f ɚ/ | `ph=/v/` 1e-06 | `e=/ɛ/` 0.11 | **flag** | flag |
| #507 | control | `safe` | /s eɪ f/ | root | /s eɪ f/ | — | — | pass | pass |
| #507 | control | `life` | /l aɪ f/ | root | /l aɪ f/ | — | — | pass | pass |
| #507 | control | `knife` | /n aɪ f/ | root | /n aɪ f/ | — | — | pass | pass |
| #507 | added | `brave` | /b r eɪ v/ | root | /b r eɪ v/ | — | — | pass | pass |
| #507 | added | `love` | /l ʌ v/ | root | /l ʌ v/ | — | — | pass | flag |
| #507 | added | `phone` | /f əʊ n/ | root | /f əʊ n/ | — | — | pass | pass |
| #507 | exception | `of` | /ʌ v/ | root | /ɔ f/ | `f=/v/` 0.074 | `o=/ʌ/` 0.002 | pass | flag |
| #507 | exception | `thereof` | /ð ɛ r ʌ v/ | root | /ð ɛ r i: ɔ f/ | `f=/v/` 0.069 | `o=/ʌ/` 4.8e-05 | **flag** | flag |
| #507 | exception | `stephen` | /s t i: v ə n/ | cmu | /s t ɛ f ə n/ | `h=/v/` 0.012 | `p=/i:/` 2.1e-05 | **flag** | flag |
| #536 | witness | `suchetands` | /s u k ɪ t ə n d z/ | issue | /s ʌ ʃ ɛ t æ n d z/ | `ch=/k/` 0.038 | `a=/ə/` 0.0028 | pass | flag |
| #536 | witness | `vucheaneet` | /v ʌ k ɛ n i: t/ | issue | /v ʌ k i: n i: t/ | — | `ea=/ɛ/` 0.18 | pass | flag |
| #536 | control | `chorus` | /k ɔ r ə s/ | root | /k ɚ ə s/ | — | — | pass | flag |
| #536 | control | `chemist` | /k ɛ m ɪ s t/ | root | /k ɛ m ɪ s t/ | — | — | pass | flag |
| #536 | added | `orchestra` | /ɔ r k ə s t r ə/ | root | /ɔ r k ɛ s t r ə/ | — | `e=/ə/` 0.33 | pass | flag |
| #536 | added | `ache` | /eɪ k/ | root | /ə ʃ/ | `che=/k/` 0.44 | `a=/eɪ/` 0.06 | pass | flag |
| #536 | added | `school` | /s k u l/ | root | /s k u l/ | — | — | pass | flag |
| #488 | witness | `cechvunded` | /s ɛ ʃ v ʊ n d ɪ d/ | issue | /s ɛ k v ʌ n d ɪ d/ | `ch=/ʃ/` 0.0058 | `u=/ʊ/` 0.0021 | **flag** | flag |
| #488 | witness | `sachto` | /s æ ʃ t əʊ/ | loose | /s æ k t əʊ/ | `ch=/ʃ/` 0.013 | — | **flag** | flag |
| #488 | witness | `pechpaintion` | /p ɛ ʃ p eɪ n ʃ ə n/ | loose | /p ɛ k p eɪ n ʃ ə n/ | `ch=/ʃ/` 0.006 | — | **flag** | flag |
| #488 | witness | `cuchgons` | /k ʌ ʃ g ə n z/ | loose | /k ʌ k g ə n z/ | `ch=/ʃ/` 0.012 | — | **flag** | flag |
| #488 | witness | `roochwoous` | /r u ʃ w u ə s/ | loose | /r u k w u ə s/ | `ch=/ʃ/` 0.0098 | — | **flag** | flag |
| #488 | witness | `guchjaer` | /g ʌ ʃ dʒ eɪ ɚ/ | loose | /g ʌ k dʒ ɚ/ | `ch=/ʃ/` 0.014 | — | **flag** | flag |
| #488 | witness | `kailchjovses` | /k eɪ l ʃ dʒ əʊ v s ɪ z/ | loose | /k eɪ l tʃ dʒ ʌ v s ɪ z/ | `ch=/ʃ/` 0.0092 | `o=/əʊ/` 0.89 | **flag** | flag |
| #488 | witness | `rehichjoocary` | /r ɪ h ɪ ʃ dʒ u k ɚ i:/ | loose | /r ɪ h ɪ k dʒ u k ɛ r i:/ | `ch=/ʃ/` 0.0056 | — | **flag** | flag |
| #488 | control | `chef` | /ʃ ɛ f/ | root | /tʃ ɛ f/ | `ch=/ʃ/` 0.13 | — | pass | flag |
| #488 | control | `machine` | /m ə ʃ i: n/ | root | /m ə tʃ aɪ n/ | `ch=/ʃ/` 0.34 | `i=/i:/` 0.32 | pass | flag |
| #488 | control | `niche` | /n ɪ tʃ/ | root | /n i: ʃ/ | `che=/tʃ/` 0.5 | `i=/ɪ/` 0.97 | pass | pass |
| #488 | control | `cache` | /k æ ʃ/ | root | /k æ k/ | `che=/ʃ/` 0.87 | — | pass | flag |
| #488 | control | `ashtray` | /æ ʃ t r eɪ/ | root | /æ ʃ t r eɪ/ | — | — | pass | pass |
| #488 | control | `fishnet` | /f ɪ ʃ n ɛ t/ | loose | /f ɪ ʃ n ə t/ | — | `e=/ɛ/` 0.76 | pass | pass |
| #488 | control | `mushroom` | /m ʌ ʃ r u m/ | root | /m ʌ ʃ r u m/ | — | — | pass | pass |

Totals for each score form (measured, `results/witnesses.md`):

| Score form | Witnesses flagged | Controls passed | Exceptions flagged |
| --- | ---: | ---: | ---: |
| **read-back: consonant < 0.02 or vowel < 0.001** | **31 / 35** | **25 / 27** | 4 / 6 |
| consonant unit < 0.02 alone | 31 / 35 | 26 / 27 | 3 / 6 |
| vowel unit < 0.001 alone | 2 / 35 | 26 / 27 | 3 / 6 |
| any unit < 0.01 (no consonant/vowel split) | 29 / 35 | 25 / 27 | 6 / 6 |
| posterior P(intended sounds \| letters) < 0.01 | 34 / 35 | 25 / 27 | 6 / 6 |
| sound error rate of the best reading ≥ 0.2 | 29 / 35 | 17 / 27 | 6 / 6 |
| best reading ≠ intended sounds | 35 / 35 | 14 / 27 | 6 / 6 |
| inventory: any unit not certified | 35 / 35 | 15 / 27 | 6 / 6 |

Why each miss and failed control happens:

- **#536, `suchetands` and `vucheaneet`: measured, a real limit.** In the
  aligned corpus, `ch` directly before `e` spells /k/ in 30 roots (`chemist`,
  `orchestra`, `archetype`, `lichen`) and /tʃ/ in 54 (`check`, `cheap`). A reader fitted on
  English cannot call /k/ there a misreading. `suchetands` reaches 0.038, and
  `vucheaneet` reads its `ch` as /k/ outright. #536 is a frequency problem
  (136 words per 20,000), not a per-word reading problem. A distribution
  measure over many words is the right tool for it (inferred). The probe
  `chandle` /kændəl/, hard `ch` before `a`, is flagged at 0.0061
  (`results/blind-spots.md`).
- **`eloongable`: measured, near miss.** After a consonant and before `a`,
  `g` spells /dʒ/ in 2 of the 52 training occurrences of that context
  (`margarine`, `algae`). That gives a ratio of 0.052. The witness is also
  loose: its sounds are my reconstruction of the issue's suffix mechanism.
- **`opirgidedgal`: inferred, probably not a misreading.** The issue blames
  `dg` before `a`. The reader reads `dg` as /dʒ/ there, which is what the
  writer meant. The flag the reader does raise is on the first `g`: I guessed
  /g/, and the reader reads /dʒ/ before `i`, as in *margin*. The intended
  sounds are a guess, so this row says little.
- **`genre` and `regime` (named controls): measured, lexical exceptions.** In
  the whole aligned corpus, `g` on its own spells /ʒ/ in two roots, `adagio`
  and `regime`. With `regime`'s fold held out, one remains. `genre` also has
  `e`=/ɑ/. Any letter-based reader of English
  reads these French loans with /dʒ/. A reader cannot pass them and still flag
  `fagoss` without knowing the words (inferred).

## Reference rates

### Ceiling: real dictionary spellings read back against their own sounds

20,848 aligned audited roots. Each is read by a reader fitted on the other nine
folds. Measured (`results/ceiling.md`).

| Root syllables | Roots | Read-back flag | Consonant < 0.02 | Vowel < 0.001 | Best reading = intended |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1 | 3,542 | 2.6% | 0.6% | 2.1% | 78.6% |
| 2 | 7,583 | 2.8% | 1.1% | 1.9% | 58.9% |
| 3 | 5,341 | 3.7% | 1.3% | 2.7% | 47.4% |
| 4 or more | 4,382 | 4.1% | 1.6% | 2.7% | 39.4% |
| All | 20,848 | 3.3% | 1.1% | 2.3% | 55.2% |

The real-English flags are mostly lexical exceptions (measured, from the unit
lists in `results/ceiling.md`): `s`=/z/ (`crimson`, `damsel`, `absolve`), `th`=/ð/
(`although`, `smooth`, `than`), hard `g` before a front vowel (`begin`,
`gestapo`, `collagen`), French `ch`=/ʃ/ (`champagne`, `charade`), and `g`=/ʒ/
(`regime`, `lingerie`). The reader gets the exact pronunciation of only 55% of
real roots, mostly through vowel letters. That is why the score judges single
units against their alternatives rather than the whole reading.

### Baseline: the legacy writer spelling real sounds

The 20,851 audited roots, spelled by `createRootSpeller(englishConfig)` with the
W2 scorer's seeds `writerSeed(spelling, 0..4)`, and read back against the same
sounds. The reader holds out the fold of the root's real spelling. Cells are the
median replicate, with the range across the 5 replicates. 10 of 104,255 writer
calls threw and are left out. Measured (`results/legacy.md`, run in the sandbox).

| Root syllables | Roots | Read-back flag | Consonant < 0.02 | Vowel < 0.001 | Best reading = intended |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1 | 3,544 | 10.4% (10.0–10.5) | 1.4% (1.2–1.5) | 9.1% (8.9–9.1) | 60.2% |
| 2 | 7,583 | 10.2% (10.1–10.4) | 2.7% (2.7–2.8) | 7.7% (7.5–7.8) | 33.0% |
| 3 | 5,340 | 13.1% (12.5–13.7) | 5.1% (5.1–5.5) | 8.1% (7.7–8.5) | 18.2% |
| 4 or more | 4,382 | 16.0% (15.2–16.2) | 6.8% (6.6–7.3) | 9.7% (9.3–9.9) | 7.4% |
| All | 20,849 | 12.1% (11.9–12.3) | 4.0% (3.9–4.1) | 8.4% (8.3–8.6) | 28.3% |

A fitted writer has to beat 12.1% overall, against a ceiling of 3.3%
(measured). The gap grows with length on consonants and is flat on vowels.

What the flag finds in legacy output, from replicate 0 (measured, with examples
from `results/legacy.md`):

- **Consonants:** /ʃ/ written `s` in `-tion` (178 roots: `abreveaysan` for
  *abbreviation*). Dropped or swallowed /s/ after `ck` (55: `ackent` for
  *accent*). Hard `g` before a front vowel (58: `ageny` for *agony*, `bigin` for
  *begin*). /v/ written `fe` (40: `abofe` for *above*, #507). /ʒ/ written `z` or
  `ge` (`aluzan` for *allusion*, `dicigean` for *decision*). Coda /ʃ/ written
  `ch` (28: `achtray` for *ashtray*, #488). /dʒ/ written `g` before a back vowel
  (19: `gack` for *jack*, #504). Hard `ch` (13: `cherictor` for *character*,
  #536).
- **Vowels:** /ʌ/ written `o` in a closed syllable (520 roots: `abdoct` for
  *abduct*, `abropt` for *abrupt*). /ɑ/ written `a` (284: `adapt` for *adopt*).
  /ʊ/ written `u` (65: `buck` for *book*). `-ium` written `-eam` (74: `atream`
  for *atrium*).

So the four issues' families appear in the writer's output on real sounds, as
the tracker said. The largest read-back failures, though, are `-tion` written
`-san` and /ʌ/ written `o` (measured counts; that they matter most is inferred).

## What the measure cannot see

Each item comes with examples. The probes are in `results/blind-spots.md`.

1. **Grouping.** The score compares readings of the same letters in the same
   place. It never asks whether a reader would group the letters differently.
   `lapholm` meant as /læp həʊm/ passes, though the reader's own best reading
   puts `ph` together as /f/ (measured). False digraphs across a join (#514)
   are in this class. The posterior score sees grouping, but it also flags
   `mishap` (measured, posterior 6.1e-05), and it grows with word length
   (below).
2. **Misreadings English also licenses.** `ch`=/k/ before `e` (#536), and in
   general any correspondence that some real words use in the same letter
   context. Overuse of a licit spelling is a distribution question (measured
   for #536; general claim inferred).
3. **Lexical exceptions in real words** are flagged: `genre`, `regime`, `tiger`
   (`g` after a front vowel letter and before `er` is /dʒ/ in all 5 training
   occurrences), `smooth`, `crimson` (measured). They raise the ceiling to 1.1% on consonants. A writer
   that copies such words is not penalised for copying, but it is flagged for
   them.
4. **Stress.** The reader does not see stress. It cannot tell when doubling or
   a split vowel cues the wrong stress, or when a full vowel should be reduced
   (inferred from the design). It does catch the vowel-length cues it can see
   in letters: `tigger` for /taɪgɚ/ and `ban` for /beɪn/ are flagged
   (measured).
5. **Subtle vowel misreadings.** The vowel threshold, 0.001, is loose because
   English vowel letters are ambiguous. `stome` for /stɑm/ passes at 0.013
   (measured). Only gross vowel misreadings are flagged.
6. **Suffixes.** The reader is fitted on bare roots. Suffixed words are read
   with root statistics: `lobbed` /lɑbd/ is flagged on `ed`=/d/, while `jumped`
   passes (measured). Score roots, or fit on inflected forms too, before using
   it on whole generated words (inferred).
7. **Context beyond three letters.** A split-vowel marker more than three
   letters away, or a cue across a join, is out of sight (inferred from the
   design).
8. **Shared alignment errors.** The reader and a fitted writer both come from
   W3's alignments. An alignment mistake that both inherit looks normal to
   both (inferred). The reader conditions on letters and a writer on sounds,
   so they share the letter groups but not the model.
9. **Sounds outside the reference.** Intended sounds for generated words come
   from the generator. Where the generator's sound is not English (W3's
   reduced vowels, WX3), the reader judges the spelling against a target
   English never spells (inferred).

## What I tried and rejected

### The existing `reading` data as a reader

`inventory-reader.ts` builds the closest thing the `reading` data allows. It
splits the spelling into hand-set inventory units, one per intended sound. A
unit passes when its obligation holds: `single-phone`, `following-letter` with
an allowed next letter, or `open-vowel-or-split-marker` before a vowel letter
or a consonant and final `e`. A word-final silent `e` is free.

- **It cannot read.** It has no reading for letters outside its inventory and
  gives no best reading, only a certificate per unit (measured by
  construction).
- **It rejects most of real English.** 57.2% of dictionary roots have a unit
  it cannot certify (measured, `results/inventory-breakdown.md`). In 32.2% the
  letter group is absent: `e`=/ɪ/ in *accented*, `-le`, `x`=/k s/, `u`=/j u/.
  In 23.5% it marks the unit lexical or unsupported: `o`=/ɔ/, `a`=/ɑ/, `ti`=/ʃ/,
  `ch`=/k/. In 17.8% an open-vowel or following-letter obligation fails.
  Some of the open-vowel failures are mine: it has no syllables, so I
  approximated an open syllable from letters (inferred).
- **It favours its own writer.** It flags legacy spellings less often than
  real spellings of the same sounds at every length above one syllable:
  45.3% against 53.4% at two syllables, 48.2% against 65.7% at three, and
  57.1% against 80.8% at four or more. Overall it is 44.9% against 57.2%
  (measured). This is the circularity the tracker warns about.
- On the witnesses it flags all 35 but passes only 15 of 27 controls. It fails
  `chorus`, `chemist`, `orchestra`, `ache`, `school`, `chef`, `machine` and
  `cache` because `ch`=/k/ and `ch`=/ʃ/ are marked lexical, and `love` because
  `o`=/ʌ/ is (measured).

It remains useful for what it was built for: certifying a single unit during
spelling coverage. As a whole-word judge it is a list of the legacy writer's
own choices.

### Other score forms (measured, `results/ceiling.md`, `results/legacy.md`)

| Score form | Witnesses | Controls | Ceiling, all | Ceiling, 1 → 4+ syllables | Legacy, all |
| --- | ---: | ---: | ---: | --- | ---: |
| **weakest unit, split: consonant < 0.02 or vowel < 0.001** | **31/35** | **25/27** | **3.3%** | 2.6% → 4.1% | **12.1%** |
| weakest unit, no split: any < 0.01 | 29/35 | 25/27 | 5.6% | 3.8% → 7.7% | 19.8% |
| posterior P(intended \| letters) < 0.01 | 34/35 | 25/27 | 12.0% | 4.9% → 19.3% | 37.8% |
| sound error rate of the best reading ≥ 0.2 | 29/35 | 17/27 | 23.4% | 21.3% → 20.1% | 49.4% |
| best reading = intended (flag when not) | 35/35 | 14/27 | 44.8% | 21.4% → 60.6% | 71.7% |

- **Exact match and sound error rate** judge the reader's single best guess.
  English vowel letters make that guess wrong for 45% of real roots, so they
  cannot pass controls.
- **The posterior** flags the most witnesses. But it is a product over the
  whole word, so ordinary ambiguity accumulates: its ceiling grows from 4.9%
  at one syllable to 19.3% at four or more. A long real word gets flagged for
  being long (measured). It is the only form that sees grouping (above). Keep
  it as a secondary diagnostic, not the flag (inferred).
- **The weakest unit without the consonant/vowel split** has a 5.6% ceiling,
  because vowel ambiguity uses up the threshold. One threshold for both would
  either flag many real vowels or miss consonant witnesses. With the split,
  the consonant ceiling is 1.1% and stays between 0.6% and 1.6% across lengths
  (measured).
- **Thresholds.** On the ceiling, consonant thresholds 0.003, 0.01, 0.02 and
  0.05 flag 0.7%, 1.0%, 1.1% and 1.5%. Vowel thresholds 0.001, 0.003 and 0.01
  flag 2.3%, 3.2% and 4.8%. I took the knee of each curve. The witnesses also
  informed the consonant value: the #488 witnesses score 0.0056 to 0.014, so
  0.01 would miss three of them for 0.1 points less ceiling. Vowel 0.001 keeps
  vowel flags near the consonant level (inferred judgement). Legacy flags about 3.6 times the ceiling on both columns
  (measured).

### Reader variants (measured)

| Variant | Ceiling read-back | Ceiling consonant | Exact | Witnesses | Controls |
| --- | ---: | ---: | ---: | ---: | ---: |
| **left-first chain, front/back vowel classes (chosen)** | **3.3%** | **1.1%** | **55.2%** | **31/35** | **25/27** |
| left-first chain, one vowel class | 3.2% | 1.1% | 55.1% | 31/35 | 25/27 |
| left-last chain, front/back vowel classes | 3.4% | 1.1% | 54.4% | 32/35 | 25/27 |

- The **chain** decides which context to drop first. `left-first` drops the
  letter before the group, then narrows the right side. `left-last` keeps the
  left letter until the right side is one letter. `left-first` reads real
  roots slightly better, so I chose it on the ceiling, not on the witnesses
  (`results/ceiling-left-last-split.md`, `results/witnesses-left-last-split.md`).
- The **front/back split** came from reading a witness. With one vowel class,
  `g` before an unseen `a` context backs off to "consonant letter, `g`, any
  vowel", and soft `g` before `e`/`i` leaks in. The split leaves the ceiling
  and the accept count unchanged. It widens the margin on soft-`g` witnesses:
  `gack` goes from 0.0022 to 0.000013 and `eloongable` from 0.072 to 0.052
  (`results/ceiling-left-first-vowel.md`, `results/witnesses-left-first-vowel.md`). It
  is an English-specific fact about c and g, the one the inventory's `soft`
  and `hard` readings encode. It lives in evaluation code, not in a writer.
- My **first context** was the letter before and two letters after. It missed
  split vowels: `jane`'s `a` could not see the final `e`, and the control was
  flagged at 0.031. Widening to three letters with the end marker fixed it.
  That run's output was not kept.

### Not tried

- **A joint grapheme–phoneme n-gram model** (Bisani & Ney style). It is the
  standard approach to letter-to-sound conversion. But it is one joint model;
  a writer fitted the same way would be the same model read the other way,
  which is the circularity the tracker rules out (inferred).
- **An external letter-to-sound system,** such as eSpeak NG's English rules.
  This is the better third option if independence matters more than
  dependencies: its rules were written without this corpus or its
  alignments. It would be an evaluation-only dependency, its accent differs
  from CMU's, and its phone set would need a map (guess; not tried).

## Reproduce

Inputs: the pinned `cmudict.dict`, the Phase 1 root ledger, and W3's aligned
corpus. Build the ledger as `docs/cmu-root-reference.md` describes. Build the
corpus with `npm run align:writer-roots` on the W3 branch
(`docs/cmu-writer-alignment.md`). From this directory:

```sh
bun witnesses.ts ALIGNED_JSONL CMUDICT results/witnesses.jsonl > results/witnesses.md
bun witnesses.ts ALIGNED_JSONL CMUDICT "" left-first vowel > results/witnesses-left-first-vowel.md
bun witnesses.ts ALIGNED_JSONL CMUDICT "" left-last split > results/witnesses-left-last-split.md
bun ceiling.ts ALIGNED_JSONL left-first split > results/ceiling.md
bun ceiling.ts ALIGNED_JSONL left-first vowel > results/ceiling-left-first-vowel.md
bun ceiling.ts ALIGNED_JSONL left-last split > results/ceiling-left-last-split.md
bun legacy.ts CMUDICT ROOT_JSON ALIGNED_JSONL 5 > results/legacy.md
bun inventory-breakdown.ts ALIGNED_JSONL > results/inventory-breakdown.md
bun blind-spots.ts ALIGNED_JSONL > results/blind-spots.md
```

`node --import tsx` runs the same files. The scripts are deterministic.
`sandbox.md` records two clean runs on throwaway machines. They rebuilt the
inputs from their pins and reproduced every committed report byte for byte.
The one exception is `witnesses.jsonl`, where bun and node differ in the last
digits of 11 floating-point values; the committed copy is node's. The large
per-root outputs (`ceiling.jsonl`, 7.5 MB; `legacy.jsonl`, 44 MB) are not
committed; `sandbox.md` gives their hashes.

## Files

| File | What it is |
| --- | --- |
| `reader.ts` | The letter reader, the intended-path and best-reading decoders, and the score forms. |
| `thresholds.ts` | The recommended flag and the thresholds of the compared forms. |
| `inventory-reader.ts` | The `reading`-data checker. |
| `cases.ts` | Witnesses and controls from the four issues, and the CMU sound lookup. |
| `summary.ts` | Report tables. |
| `witnesses.ts`, `ceiling.ts`, `legacy.ts`, `inventory-breakdown.ts`, `blind-spots.ts` | The runs behind every number above. |
| `results/` | Their raw output. |
| `sandbox.md` | The clean reproduction runs and their hashes. |
