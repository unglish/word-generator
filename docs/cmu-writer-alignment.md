# Writer alignment

W3 in [#604](https://github.com/unglish/word-generator/issues/604) lines up
each audited root's sounds with its letters and counts which letter groups
spell which sounds. W4 fits candidate writers from its output.

## Run

```sh
npm run align:writer-roots -- \
  --source "$CMU_SOURCE" --phase-one "$ROOT_JSON" --out /tmp/writer-alignment
```

The inputs are the ones the [writer real-word score](cmu-writer-real-word-score.md)
takes, loaded and checked by the same code (`evaluation/corpus/writer-roots.ts`).
The output directory must not exist. The tool writes three files into it:

- `aligned.jsonl`, the aligned corpus, one root per line. This is the main
  output: W4 refits from it.
- `counts.json`, letter-group counts by sound, kept per fold.
- `report.md`, coverage, the aligner's fit and the checks below.

Two runs on the same commit give byte-identical files. Keep them out of the
repository; put the numbers in the PR description and archive tag
([where evidence lives](experiments.md#where-evidence-lives)).

## Aligned corpus

Each line is one aligned root, in population order:

```json
{"spelling":"bottle","fold":7,"pairs":[
  {"letters":"b","sounds":["b"],"tokens":["B"],"syllable":0,"slots":["onset"],"stress":"primary","edge":"initial"},
  …,
  {"letters":"le","sounds":["ə","l"],"tokens":["AH0","L"],"syllable":1,"slots":["nucleus","coda"],"stress":"unstressed","edge":"final"}]}
```

- `fold` is `foldOf(spelling)` from `evaluation/corpus/real-word-score.ts`.
- The pairs cover every letter and every sound, in order. `letters` spell
  `sounds`. `tokens` are the CMU tokens behind the sounds, one each.
- `syllable`, `stress` and `edge` describe the syllable of the pair's first
  sound. `stress` is `primary`, `secondary` or `unstressed`; a one-syllable
  root is `primary`. `edge` is `only`, `initial`, `medial` or `final`.
- `slots` gives `onset`, `nucleus` or `coda` for each sound. A later sound sits
  in the next syllable when its slot is `onset` and the slot before it is not,
  as in `x`=/k s/ in `taxi`.

## Count tables

`counts.json` holds `contextFree[sounds][letters]` and
`byContext[sounds][context][letters]`. Sounds are joined with a space. The
context is `slots|stress|edge`, as in `nucleus+coda|unstressed|final`. Each
count is an array with one entry per fold, so a fit that holds out fold k
uses the sum minus entry k. Keys are sorted.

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
`e` spells /ə/ and `l` spells /l/. It is allowed only where CMU writes a
syllabic consonant, an unstressed nucleus followed by a coda sound of the
same syllable.

Fitting is deterministic. Stage 1 fits `group` and `swap` pairs for 20
iterations, starting with every pair at weight 1, so every alignment of a root
starts equally likely. Stage 2 adds `span` pairs and refits all roots for 20
iterations; pairs stage 1 left at zero and the `span` share start at one over
the number of sound tokens. Each root's best alignment is then decoded, and
an exact tie at a step goes to the first candidate in a fixed order: `group`
by letter count, then `span`, then `swap`.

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

## Report

- **Coverage.** Every root that did not align, with the reason.
- **Checks.** The 30 most frequent letter groups for ten sounds, every 500th
  aligned root, the 30 rarest pairs that occur at least twice, and agreement
  with the hand-set grapheme inventory.
- **Letter groups that span sounds.** Roots with a pair covering two sounds,
  and every such pair with examples. The spelling ledger holds one unit per
  sound today ([writer seam](writer-seam.md)), so this sizes that decision.
- **Reduced vowels** (exploration WX3). Letter groups for /ə/ and the other
  unstressed vowels, and how well the neighbouring sounds predict them: the
  share of cases whose letter group is the most frequent one in its context,
  held out by fold.
