# Writer alignment

W3 in [#604](https://github.com/unglish/word-generator/issues/604) lines up
each audited root's sounds with its letters. W4 fits candidate writers from
its output.

## Run

```sh
npm run align:writer-roots -- \
  --source "$CMU_SOURCE" --phase-one "$ROOT_JSON" --out /tmp/writer-alignment
```

The inputs are the ones the [writer real-word score](cmu-writer-real-word-score.md)
takes, loaded and checked by the same code (`evaluation/corpus/writer-roots.ts`).
The output directory must not exist. The tool writes two files into it:

- `aligned.jsonl`, the aligned corpus, one root per line. W4 fits from it,
  and the [rule report](fitted-writer.md#rule-report) counts the dictionary
  side of each measure from it.
- `report.md`, coverage, the aligner's fit and the checks below.

Two runs on the same commit give byte-identical files. Keep them out of the
repository; put the numbers in the PR description and archive tag
([where evidence lives](experiments.md#where-evidence-lives)).

## Aligned corpus

Each line is one aligned root, in population order:

```json
{"spelling":"taxi","fold":0,"pairs":[
  {"letters":"t","sounds":[{"sound":"t","token":"T","syllable":0,"slot":"onset","stress":"primary","edge":"initial"}]},
  …,
  {"letters":"x","sounds":[
    {"sound":"k","token":"K","syllable":0,"slot":"coda","stress":"primary","edge":"initial"},
    {"sound":"s","token":"S","syllable":1,"slot":"onset","stress":"unstressed","edge":"final"}]},
  …]}
```

- `fold` is `foldOf(spelling)` from `evaluation/corpus/real-word-score.ts`.
  See [Folds](#folds) before holding one out.
- The pairs cover every letter and every sound, in order. `letters` spell
  `sounds`.
- Each sound carries its own place in the root: `token` is the CMU token
  behind it, `syllable` its syllable from 0, `slot` is `onset`, `nucleus` or
  `coda`, `stress` is that syllable's `primary`, `secondary` or `unstressed`
  (a one-syllable root is `primary`), and `edge` is `only`, `initial`,
  `medial` or `final`. The two sounds of a pair can sit in different
  syllables, as `x` does in `taxi`.

## Aligner

`evaluation/corpus/writer-alignment.ts` learns letter groups by expectation
maximisation, in the style of m2m-aligner. It reads each root's letters, its
sounds, and the syllable, slot and stress of each sound. It does not read the
grapheme inventory in `src/elements/graphemes/`, and it has no list of vowel
letters, so it works for any lexicon with pronunciations, spellings and
syllables. The report compares the result with the inventory afterwards.

A pair is one of three kinds:

| Kind | Letters | Sounds | Example |
| --- | ---: | ---: | --- |
| `group` | 1 to 4 | 1 | `igh`=/aɪ/, `ck`=/k/, `te`=/t/ |
| `span` | 1 | 2 | `x`=/k s/, `u`=/j u/ |
| `swap` | 2 | 2, reversed | `le`=/ə l/ |

There is no pair without a sound: a silent letter joins a neighbouring group.

The model spells sounds, as a writer does. The weight of an alignment has three
learned terms:

- **Pairs.** For each pair, P(letters | sounds). A `swap` takes the product
  of its two one-letter groups, crossed: in `le`=/ə l/, `e` spells /ə/ and
  `l` spells /l/.
- **Sound spans.** For each pair, the span probability of the two sounds
  where it starts: the share of chunks, over all roots, that start at sound a
  before sound b and give one letter to both. A `span` takes it; a `group`,
  and each half of a `swap`, takes one minus it. /j u/ is one letter in
  most roots and /u tʃ/ in none, so `future` keeps `u`=/j u/ against
  `u`=/j/ `t`=/u tʃ/.
- **Letter boundaries.** For each gap between two adjacent letters, the
  boundary probability of that letter pair: the share of the gaps between
  those two letters, over all roots, that fall between two pairs. A gap inside
  a pair takes one minus it. This is how one root's alignment hears what other
  roots say about the same letters. `ll` is one group in `bell`, `fill` and
  `small` alike, so its boundary probability is near 0 and `ball` keeps
  `ll` against `al`=/ɔ/ from `talk`. `ey` is one group in `they`, `abbey` and
  `alley`, so `honey` keeps `ey` against `ne`=/n/ from `tone`.

Against version 1 the two new terms change 1,111 roots. Two samples of 40,
each read one by one at a fixed stride and offset from the other, came out
24 better, 7 worse and 9 neither, then 25 better, 12 worse and 3 neither.
On 166 roots aligned by hand, 141 come out right (v1 84); on the 69 of them
drawn at a fixed stride from the population, 67 (v1 63).

The boundary term counts the letters a second time, so the weight is a score,
not a probability. The fit re-estimates every term from expected counts all
the same, and the trace in the report is the log of the summed weight.

A `swap` is allowed wherever an unstressed nucleus is followed by a coda sound
of the same syllable. That covers CMU's syllabic consonants, /ə/ before l, m
or n, which are 608 of the 616 swaps in the corpus. The other 8 are listed
under [known errors](#known-errors).

Fitting is deterministic. Stage 1 fits `group` and `swap` pairs for 20
iterations, starting with every pair at weight 1 and every boundary
probability at 1/2, so every alignment of a root starts equally likely. Stage
2 adds `span` pairs and refits all roots for 20 iterations. Pairs stage 1 left
at zero, and every span probability, start at one over the number of sound
tokens; the boundary probabilities carry over. Each root's best alignment is
then decoded, and an exact tie at a step goes to the first candidate in a fixed
order: `group` by letter count, then `span`, then `swap`.

A pair the fit never saw has weight 0, so the fitted model cannot align a
root that needs one. A letter pair it never saw is a boundary half the time.

### What was tried first

Each variant was run on all 20,851 roots and read on the same test words.

- **Joint probability, one side single** (m2m-aligner's default shapes). The
  joint model prefers fewer, larger pairs, so `nation` came out
  `tio`=/ʃ/ `n`=/ə n/ in 1,902 roots.
- **Joint probability with 2:2 groups.** Groups grew into syllables:
  `atio`=/eɪ ʃ/, `ick`=/ɪ k/, `st`=/s t/.
- **P(letters | sounds), one stage.** `nation` was right, but rare sound pairs
  took one letter at little cost: `p`=/s aɪ/ in `psychology`. Fitting
  `span` pairs in a second stage fixed this.
- **Free 2:2 groups, or a symmetric P(letters | sounds) × P(sounds | letters).**
  Both merged a vowel with its neighbour where a split exists: `it`=/ə t/,
  `ar`=/ɛ r/, `ia`=/i: ə/.
- **No `swap`.** Every `-le` root came out crossed, as `l`=/ə/ `e`=/l/ or
  `t`=/ə/ `le`=/l/. A `swap` with its own learned share also lost to the crossed
  reading. A `swap` allowed anywhere absorbed silent `e`: `te`=/eɪ t/ in `late`.

Version 2 compared four changes against v1 on all roots, on 166 roots
aligned by hand and on 40 changed roots read one by one. It keeps two of
them, the span probability and the boundary probability. The others:

- **The boundary term alone,** with the one span share of v1. It fixed the
  doubled consonants and the silent-e digraphs as well as both terms
  together, but left `u` taking only /j/ in 64 roots, with the next letter
  taking /u/: `future` as `u`=/j/ `t`=/u tʃ/. A writer fitted from that
  learns a letter that spells a vowel and a consonant at once, and can drop
  a letter when it spells. Hand-aligned roots right: 125 of 166 (both terms
  141), 64 of the 69 drawn at a stride (both terms 67). Read root by root
  where the two differ, 16 of 40 were better with both terms and 18 with
  this one alone; with both, /j/ moves onto a consonant letter in 62 roots
  (see [known errors](#known-errors)).
- **The span probability alone,** with no boundary term. It changed 281
  roots: of 40 read, 15 better, 16 worse. It fixed `u`=/j u/ but none of the
  doubled consonants or silent-e digraphs; 103 of 166 hand-aligned roots
  right.
- **The grapheme inventory as starting weights.** Pairs the inventory lists,
  with its doubled consonants, started at weight 1 and the rest at 0.1 or
  0.001. Expectation maximisation forgot the start: 3 roots changed. It also
  lists neither `ey`=/i:/ nor `ee`=/ɪ/.

### Limits

`maxLetters` is 4 because `eigh`, `ough` and `augh` spell one sound.
`maxSounds` is 2: one letter for two sounds covers `x` and `u`, and only the
letter-name roots `q`, `w` and `x` need more. The report counts the roots each
limit keeps and the pairs that reach it.

### Folds

The aligner is fitted on every fold at once, so a root's alignment was
learned with that root in view. A fit from `aligned.jsonl` that holds out a
fold therefore sees a little of it. A held-out evaluation that must be clean
refits the aligner without the held-out fold and aligns that fold with the
refitted model. Because an unseen pair has weight 0, some held-out roots then
have no alignment. With version 1, refitting without fold 0 left `eh`,
`hajj` and `y`, 3 of the fold's 2,163 roots, with none and changed the
alignment of 28 others. Version 2 has not been refitted per fold.

## Known errors

Measured on the 20,848 aligned roots of `writer-alignment-v2`, largest class
first. Counts are roots; v1 is version 1 counted the same way. The writer fit
leaves out the roots in which a pair gives a vowel sound to letters with no
vowel letter, as `t`=/eɪ/ in `ballet` does
([Roots left out](fitted-writer.md#roots-left-out)).

- **The boundary term moves a silent letter to the wrong side of a cluster:**
  about 165 roots (v1 about 5). `sc` for /s/ splits and the `c` joins the
  vowel (71): `ce`=/ə/ in `adolescence`, `ce`=/ɛ/ in `ascend`, `ce`=/i:/ in
  `scene`, `ci`=/aɪ/ in `disciple`, `science` and `excite`. A silent `e`
  before `w` joins the `w` (35): `ew`=/w/ in `farewell`, `alewife` and
  `sideways`. The silent `t` of `-stle` and `-sten` takes the vowel (25):
  `castle` is `s`=/s/ `t`=/ə/ `le`=/l/, `fasten` has `te`=/ə/. `-et` for /eɪ/
  splits (20): `ballet` is `lle`=/l/ `t`=/eɪ/. Smaller: `x`=/g/ `h`=/z/ in
  `exhibit` (6), `oi`=/w/ `r`=/aɪ ɚ/ in `choir` (6), `x`=/k/ `i`=/ʃ/ in
  `anxious` (6).
- **A silent-e consonant group takes the `e` of a vowel digraph:** 119 roots
  (v1 248). `break`, `heart`, `steer`, `attorney`, `honey` and `chimney` are
  now right, and 53 of the 72 word-final `-ey` for /i:/ come out `ey` (v1 6).
  The other 19 follow `k`, `c`, `s`, `g` or `v`, whose silent-e groups are
  common: `key`, `monkey` and `whiskey` end `ke·y` (`cagey` and `pricey` are
  defensible as `cage·y`). Also still wrong: `ceiling` and `deceive` start
  `ce·i`, `neutral` starts `ne·u`, `amateur` ends `te·ur`, and `aneurysm` and
  `neurasthenia` now start `ne·u` too. The count is a consonant group ending
  in `e` followed by a vowel spelled from `a`, `e`, `i`, `u` or `y`, whose
  sound is not /ə/, /æ/ or /ʌ/. A few are right, at a compound boundary as in
  `here·in`. With /ə/, /æ/ and /ʌ/ the count is 164 (v1 293).
- **A consonant letter takes the /j/ that belongs to the vowel after it:** 79
  roots (v1 15). This is the cost of the span probability: /g j/ is one
  letter in about half the chunks that start there (0.465 in the report), so
  `configure` is `g`=/g j/ `ure`=/ɚ/,
  `value` and `argue` end `l`=/l j/ or `g`=/g j/ `ue`=/u/, `beauty` starts
  `b`=/b j/ `eau`=/u/, and `hue` and `cue` are `h`=/h j/ and `c`=/k j/
  `ue`=/u/. Version 1 split a final `ue` as `u`=/j/ `e`=/u/, which is the
  closest the record format comes to `ue`=/j u/.
- **`i`=/ɪ/ `er`=/r/:** 39 roots (v1 14), `cashier`, `cavalier`, `chandelier`.
- **`ti` or `ci` for /ʃ/ takes a sounded `i`, so the next letter spells two
  sounds:** 34 roots (v1 23). `dementia` ends `ti`=/ʃ/ `a`=/i: ə/,
  `negotiate` has `a`=/i: eɪ/, and `appreciate`, right in v1 as `c`=/ʃ/
  `i`=/i:/, now has `ci`=/ʃ/ `a`=/i: eɪ/.
- **`c`=/k/ `qu`=/w/ in acqu-:** 15 roots (v1 15).
- **`u`=/g w/ after `ng`=/ŋ/:** 14 roots (v1 0), `language`, `distinguish`,
  `linguist`. The `g` belongs to /g/ and the `u` to /w/.
- **Swaps that should not fire:** the 8 that are not /ə/ before l, m or n
  (v1 26): `te`=/ə t/ in `laureate`, `inchoate`, `roseate` and
  `baccalaureate`, `le`=/ɛ l/ in `marveled` and `quantifiable`, `ge`=/ə dʒ/
  in `lineage`, `se`=/ə s/ in `archdiocese`. `tribute`, `volume`,
  `knowledge`, `chocolate` and `gangrene` are now right.
- **`u` takes only /j/ and the next letter takes /u/:** 2 roots (v1 64).
  `debut` ends `u`=/j/ `t`=/u/. `tissue` ends `u`=/j/ `e`=/u/, the accepted
  reading of a final `ue`. `future`, `ambiguous` and `tribute` are now right.
- **A doubled consonant split across two groups:** none (v1 224). `ll` is one
  group in 789 roots and split in none. In -ically the silent `a` joins the
  `ll`, as `c`·`all`·`y` in `basically`.
- **Odd one-off groups,** such as `ffe`=/f/ `d`=/t/ in `miffed` and `ve`=/v/
  `h`=/i:/ in `vehement`. `measure`, `business`, `exhaust` and `annual` are
  now right.

## Report

- **Coverage.** Every root that did not align, with the reason.
- **Aligner.** The limits, the final shares, the span probability of six
  check sound pairs, the boundary probability of eight check letter pairs,
  and the trace.
- **Checks.** The 30 most frequent letter groups for ten sounds, every 500th
  aligned root, the 30 rarest pairs that occur at least twice, agreement
  with the hand-set grapheme inventory, and every pair that covers two sounds.
  Each pair table counts both pairs and the distinct roots they come from.

The reduced-vowel question (exploration WX3) and the first sizing of the
two-sound pairs left the tool before merge. Their code and report are in
the tag `archive/pr-608`.
