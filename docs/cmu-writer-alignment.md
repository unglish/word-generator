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

- `aligned.jsonl`, the aligned corpus, one root per line. W4 fits from it.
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

The model spells sounds, as a writer does. The weight of an alignment has two
learned terms:

- **Pairs.** For each pair, the kind's share times P(letters | sounds). A
  `swap` takes the `group` share squared and the product of its two
  one-letter groups, crossed: in `le`=/ə l/, `e` spells /ə/ and `l` spells
  /l/.
- **Letter boundaries.** For each gap between two adjacent letters, the
  boundary probability of that letter pair: the share of the gaps between
  those two letters, over all roots, that fall between two pairs. A gap inside
  a pair takes one minus it. This is how one root's alignment hears what other
  roots say about the same letters. `ll` is one group in `bell`, `fill` and
  `small` alike, so its boundary probability is near 0 and `ball` keeps
  `ll` against `al`=/ɔ/ from `talk`. `ey` is one group in `they`, `abbey` and
  `alley`, so `honey` keeps `ey` against `ne`=/n/ from `tone`. Against
  version 1 the term changed 945 roots; of 40 read one by one at a fixed
  stride, 22 got better, 12 worse and 6 neither.

The boundary term counts the letters a second time, so the weight is a score,
not a probability. The fit re-estimates both terms from expected counts all
the same, and the trace in the report is the log of the summed weight.

A `swap` is allowed wherever an unstressed nucleus is followed by a coda sound
of the same syllable. That covers CMU's syllabic consonants, /ə/ before l, m
or n, which are 610 of the 629 swaps in the corpus. The other 19 are listed
under [known errors](#known-errors).

Fitting is deterministic. Stage 1 fits `group` and `swap` pairs for 20
iterations, starting with every pair at weight 1 and every boundary
probability at 1/2, so every alignment of a root starts equally likely. Stage
2 adds `span` pairs and refits all roots for 20 iterations; pairs stage 1 left
at zero and the `span` share start at one over the number of sound tokens, and
the boundary probabilities carry over. Each root's best alignment is then
decoded, and an exact tie at a step goes to the first candidate in a fixed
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
  took one letter at little cost: `p`=/s aɪ/ in `psychology`. Fitting the
  `span` share in a second stage fixed this.
- **Free 2:2 groups, or a symmetric P(letters | sounds) × P(sounds | letters).**
  Both merged a vowel with its neighbour where a split exists: `it`=/ə t/,
  `ar`=/ɛ r/, `ia`=/i: ə/.
- **No `swap`.** Every `-le` root came out crossed, as `l`=/ə/ `e`=/l/ or
  `t`=/ə/ `le`=/l/. A `swap` with its own learned share also lost to the crossed
  reading. A `swap` allowed anywhere absorbed silent `e`: `te`=/eɪ t/ in `late`.

Version 2 compared four changes against v1 on all roots, on 166 hand-aligned
roots and on 40 changed roots read one by one. The letter-boundary term is the
one kept. The others:

- **A span share per pair of sounds,** alone or with the boundary term. A
  span's share was the share of chunks starting at sound a, before sound b,
  that are one letter for both, so /j u/ stayed on `u` in `future`,
  `ambiguous` and `tribute` (79 roots more than the boundary term alone). It
  also let a consonant letter take /j/: `configure` as `g`=/g j/ `ure`=/ɚ/ and
  `argue` as `g`=/g j/ `ue`=/u/ (62 roots), with `ci`=/ʃ/ `a`=/i: eɪ/ in
  `appreciate` and `u`=/g w/ in `language`. Alone it changed 281 roots: of 40
  read, 15 better, 16 worse. With the boundary term it differed from the
  boundary term alone in 236 roots: of 40 read, 16 better, 18 worse.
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
first. Counts are roots; v1 is version 1 counted the same way.

- **The boundary term moves a silent letter to the wrong side of a cluster:**
  about 170 roots, none in v1. A silent `e` before `w` joins the `w`:
  `ew`=/w/ in `farewell` and `alewife` (33). `sc` for /s/ splits: `ce`=/ə/ in
  `adolescence` (29), `ce`=/ɛ/ in `ascend` (21), also `scene` and `visceral`.
  `-et` for /eɪ/ splits: `ballet` is `lle`=/l/ `t`=/eɪ/ (20). The silent `t`
  of `-stle` and `-sten` takes the vowel: `castle` is `s`=/s/ `t`=/ə/
  `le`=/l/, `fasten` has `te`=/ə/ (24). Smaller: `x`=/g/ `h`=/z/ in `exhaust`
  (9), `a`=/u ə/ in `annual` (8), `oi`=/w/ in `choir` (8), `x`=/k/ `i`=/ʃ/
  in `anxious` (6).
- **A silent-e consonant group takes the `e` of a vowel digraph:** 117 roots
  (v1 248). `break`, `heart`, `steer`, `attorney`, `honey` and `chimney` are
  now right, and 53 of the 72 word-final `-ey` for /i:/ come out `ey` (v1 6).
  The other 19 follow `k`, `c`, `s`, `g` or `v`, whose silent-e groups are
  common: `key`, `monkey` and `whiskey` end `ke·y` (`cagey` and `pricey` are
  defensible as `cage·y`). Also still wrong: `ceiling` and `deceive` start
  `ce·i`, `neutral` starts `ne·u`, `amateur` ends `te·ur`. The count is a
  consonant group ending in `e` followed by a vowel spelled from `a`, `e`,
  `i`, `u` or `y`, whose sound is not /ə/, /æ/ or /ʌ/. A few are right, at a
  compound boundary as in `here·in`. With /ə/, /æ/ and /ʌ/ the count is 162
  (v1 293).
- **`u` takes only /j/ and the next letters take /u/:** 64 roots (v1 64).
  `argue` ends `u`=/j/ `e`=/u/, `future` has `t`=/u tʃ/, and `ambiguous` now
  ends `u`=/j/ `ou`=/u/ `s`=/ə s/. A word-final `ue` for /j u/ cannot be one
  pair, because a span has one letter.
- **`i`=/ɪ/ `er`=/r/:** 39 roots (v1 14), `cashier`, `cavalier`, `chandelier`.
- **`ti` or `ci` for /ʃ/ takes a sounded `i`, so the next letter spells two
  sounds:** 20 roots (v1 23). `dementia` ends `ti`=/ʃ/ `a`=/i: ə/, and
  `negotiate` has `a`=/i: eɪ/.
- **Swaps that should not fire:** the 19 that are not /ə/ before l, m or n
  (v1 26). Most are the `u` class above, as `te`=/u t/ in `tribute` and
  `me`=/u m/ in `volume`; others are `te`=/ə t/ in `laureate` and `ge`=/ə dʒ/
  in `lineage`. `knowledge`, `chocolate` and `gangrene` are now right.
- **A doubled consonant split across two groups:** none (v1 224). `ll` is one
  group in 789 roots and split in none. In -ically the silent `a` joins the
  `ll`, as `c`·`all`·`y` in `basically`.
- **Smaller classes:** `c`=/k/ `qu`=/w/ in acqu- (15, v1 15). `measure` and
  `business` are now right.
- **Odd one-off groups,** such as `ffe`=/f/ `d`=/t/ in `miffed` and `ve`=/v/
  `h`=/i:/ in `vehement`.

## Report

- **Coverage.** Every root that did not align, with the reason.
- **Aligner.** The limits, the final shares, the boundary probability of
  eight check letter pairs, and the trace.
- **Checks.** The 30 most frequent letter groups for ten sounds, every 500th
  aligned root, the 30 rarest pairs that occur at least twice, agreement
  with the hand-set grapheme inventory, and every pair that covers two sounds.
  Each pair table counts both pairs and the distinct roots they come from.

The reduced-vowel question (exploration WX3) and the first sizing of the
two-sound pairs left the tool before merge. Their code and report are in
the tag `archive/pr-608`.
