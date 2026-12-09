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

The model spells sounds, as a writer does. The probability of a root's
letters is the sum over its alignments of the product over pairs of the
kind's share and P(letters | sounds). A `swap` takes the `group` share
squared and the product of its two one-letter groups, crossed: in `le`=/ə l/,
`e` spells /ə/ and `l` spells /l/. It is allowed wherever an unstressed
nucleus is followed by a coda sound of the same syllable. That covers CMU's
syllabic consonants, /ə/ before l, m or n, which are 629 of the 655 swaps in
the corpus. The other 26 are listed under [known errors](#known-errors).

Fitting is deterministic. Stage 1 fits `group` and `swap` pairs for 20
iterations, starting with every pair at weight 1, so every alignment of a root
starts equally likely. Stage 2 adds `span` pairs and refits all roots for 20
iterations; pairs stage 1 left at zero and the `span` share start at one over
the number of sound tokens. Each root's best alignment is then decoded, and
an exact tie at a step goes to the first candidate in a fixed order: `group`
by letter count, then `span`, then `swap`.

A pair the fit never saw has weight 0, so the fitted model cannot align a
root that needs one.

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
have no alignment. Refitting without fold 0 left `eh`, `hajj` and `y`, 3 of
the fold's 2,163 roots, with none and changed the alignment of 28 others.

## Known errors

Measured on the 20,848 aligned roots, largest class first. Counts are roots.

- **A silent-e consonant group takes the `e` of a vowel digraph:** 245
  roots. `break` is `b·re·a·k`, `attorney` ends `ne·y`, `ceiling` starts
  `ce·i`, `steer` is `s·te·e·r`, `neutral` starts `ne·u`. The count is a
  consonant group ending in `e` followed by a vowel spelled from `a`, `e`,
  `i`, `u` or `y`, whose sound is not /ə/, /æ/ or /ʌ/. A few of these are
  right, at a compound boundary as in `here·in`. With /ə/, /æ/ and /ʌ/ the
  count is 290, and most of the extra 45 are right, as in `make·up`,
  `where·as` and `notice·ably`.
- **A doubled consonant is split across two groups:** 227 roots. `cal` spells
  /k/ before `l` in -ically (98, `basically`), `al` spells /ɔ/ before `l` (75,
  `ball`; no root has `a`=/ɔ/ before `ll`), and `ar` spells /ɛ/ before `r`
  (21, `arrogant`). The other 33 are one-offs such as `com`=/ɑ/ in
  `accommodate`. Over all roots, `ll` is one group in 578 roots and split in
  214. `er`·`r` at a compound boundary, as in `under·rate`, is right and not
  counted.
- **`u` takes only /j/ and the next letter takes /u/:** 66 roots. `argue`
  ends `u`=/j/ `e`=/u/, and `future` has `t`=/u tʃ/.
- **`ti` or `ci` for /ʃ/ takes a sounded `i`, so the next letter spells two
  sounds:** 23 roots. `dementia` ends `ti`=/ʃ/ `a`=/i: ə/, and `negotiate`
  has `a`=/i: eɪ/.
- **Swaps that should not fire:** the 26 that are not /ə/ before l, m or n,
  such as `ge`=/ə dʒ/ in `knowledge`, `te`=/ə t/ in `chocolate`, `te`=/u t/ in
  `contribute` and `ne`=/i: n/ in `gangrene`.
- **Smaller classes:** `c`=/k/ `qu`=/w/ in acqu- (15), `e`=/ɛ/ `as`=/ʒ/ in
  `measure` (14), `i`=/ɪ/ `er`=/r/ in `cashier` (14), `e`=/ɪ g/ `xh`=/z/ in
  `exhaust` (9), `us`=/ɪ/ `i`=/z/ in `business` (8).
- **Odd one-off groups,** such as `fed`=/t/ in `miffed` and `wled`=/l/ in
  `knowledge`.

## Report

- **Coverage.** Every root that did not align, with the reason.
- **Checks.** The 30 most frequent letter groups for ten sounds, every 500th
  aligned root, the 30 rarest pairs that occur at least twice, agreement
  with the hand-set grapheme inventory, and every pair that covers two sounds.
  Each pair table counts both pairs and the distinct roots they come from.

The reduced-vowel question (exploration WX3) and the first sizing of the
two-sound pairs left the tool before merge. Their code and report are in
the tag `archive/pr-608`.
