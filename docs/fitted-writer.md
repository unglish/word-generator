# Fitted writers

W4 in [#604](https://github.com/unglish/word-generator/issues/604) fits writers
from the [writer alignment](cmu-writer-alignment.md). The first is the
context-free control, `fitted-context-free`, a baseline that later fitted
writers must beat. The second is the [pair bigram](#the-pair-bigram-writer),
`fitted-pair-bigram`, the first that reads context. The third is the
[pair trigram](#the-pair-trigram-writer), `fitted-pair-trigram`, which reads
two pairs back. None is the default.

## Regenerate the tables

```sh
npm run fit:writer-tables -- --source "$CMU_SOURCE" --phase-one "$ROOT_JSON"
```

The inputs are the ones the aligner takes. The command runs the aligner once
and overwrites the three tables in `src/core/writers/data/`:
`fitted-writer-v1.json` for the control, `fitted-pair-bigram-v2.json` for the
pair bigram and `fitted-pair-trigram-v2.json` for the pair trigram
(`--out-dir` writes them elsewhere). Two runs on the same commit give
byte-identical tables. Rerun it whenever the aligner changes.

Each table records where it came from in `source`: the aligner version, the
SHA-256 of the aligned corpus (the bytes `npm run align:writer-roots` writes to
`aligned.jsonl`), the input pins, `roots`, the number of roots it was fitted
from, and `leftOut`, the rule that left roots out and how many. Each root
fitted is one vote.

## Roots left out

CMU lists letters and spelled-out abbreviations as words: `r` is /ɑ r/, `s` is
/ɛ s/ and `ems` is /i: ɛ m ɛ s/. Fitted from them, the pair writers learnt `r`
for /ɑ r/, and the root edges around it then spelled a whole root /ɑr/ as `r`.

The aligner also gives a vowel sound to a silent consonant in some real roots:
`t` for /eɪ/ in `ballet`, `bouquet` and `cabaret`, `t` for /ə/ in `castle`,
`w` for /u/ in `nephew`, `h` for /aʊ/ in `hour`. Fitted from them, the pair
writers spelled a root's final /eɪ/ as `t` or `h` (`sifet`, `burbh`) and its
final /u/ as `w` (`rabbw`).

`evaluation/corpus/writer-fit.ts` leaves a root out of all three tables when
any of these holds:

- every letter of its spelling is read by that letter's English name, in
  order (`isReadByLetterNames`, with the 26 names in the corpus's sounds);
- its spelling has no vowel letter, `a e i o u y` (`hasNoVowelLetter`);
- one of its aligned pairs gives a vowel sound, a sound in a nucleus, to
  letters with no vowel letter (`spellsVowelWithoutVowelLetter`). Two kinds
  of pair are English and stay: a syllabic consonant, whose sounds are /ə/
  and one consonant in either order (`l` for /ə l/ in `giggly`, `m` for
  /ə m/ in `rhythm`, `s` for /z ə/ in `prism`), and `r` for /ɚ/
  (`acquirer`).

Under `writer-alignment-v2` the rule leaves out 97 of the 20,848 aligned roots,
recorded as `letter-name-and-vowelless-pair-roots-v1`. The first two clauses
leave out 28: the one-letter roots `b` to `z` except `a` (CMU reads `a` /ə/,
the article), `baa`, `ems`, `ls`, `ts`, `ms` and `nth`. The third leaves out
69 more, among them 20 with `t` for /eɪ/, 18 with `t` for /ə/ and 4 with `w`
for /u/. No table holds a pair that spells a vowel sound with no vowel letter
except the syllabic consonants and `r` for /ɚ/. The `r` for /ɑ r/ that the
aligner gave `abattoir` left with it.

## Table

- **`sounds`.** For each sound, the letter groups of one-sound pairs and how
  many pairs use each, most frequent first: /k/ is `c`, `k`, `ck`, `q`, `ch`
  and so on.
- **`sequences`.** For two adjacent sounds that some pair spells as one, as
  `x` spells /k s/ and `le` spells /ə l/: `joint` counts the letter groups of
  those pairs, and `split` counts the pairs that spell the first sound alone
  and are followed by the second. Each pair start is one decision, so the
  counts match a writer that reads left to right.

## The control writer

`src/core/writers/fitted-context-free.ts` reads the root's sounds left to
right. At each sound it looks up the sound and the next one in `sequences`. If
the pair is there, it draws whether one pair spells both, at
`joint / (joint + split)`, and then which letter group. Otherwise it draws a
letter group for the sound from `sounds`. It reads no neighbour, position or
stress beyond that lookup, ignores `following` and `attachment`, and draws only
from `input.rand`.

The base spelling has one phone and one unit per sound, as the
[seam](writer-seam.md#what-a-writer-must-supply) needs. A letter group for two
sounds goes on the first phone's unit, and the second phone gets an empty
unit. A `swap` such as `le` for /ə l/ therefore puts both letters on /ə/. The
trace records one grapheme selection per phone, with the counts it drew from.
It records no orthography trace, so `quality:compare` counts its traced words
as missing one.

A sound the generator can emit and the table lacks takes the language
inventory's most frequent spelling of it. For English that is /ɜ/, which CMU
never gives under the fitting identity, spelled `e`.
`src/core/writers/language-adapters.ts` builds this from the language config
and fails when neither source spells a sound in the inventory.

## The pair bigram writer

`src/core/writers/fitted-pair-chain.ts` reads an aligned root as a chain of
pairs, each a letter group with the one or two sounds it spells, as `ck k` or
`x k s`, between two root edges. The root's last sound is keyed apart, as
[the root's end](#the-roots-end) describes. Its table,
`src/core/writers/data/fitted-pair-bigram-v2.json` (52 KB, 19 KB gzipped),
lists the pairs, the root edge first and then most frequent first, and for each
pair how often each pair follows it. What follows the edge opens a root, and
the edge following a pair closes one. That is how it learns that `ck` does not
open a root and that a silent-e group such as `te` closes one.

The chance of a pair after the one before it is Witten-Bell smoothed:
P(w | h) = (c(h, w) + T(h)·P(w)) / (c(h) + T(h)), where T(h) is the number of
distinct pairs seen after h and P(w) is w's share of all pairs that follow
anything. A pair never seen after h keeps T(h)·P(w) / (c(h) + T(h)).

It spells a whole root at once. Given the root's sounds, a backward pass sums,
for each pair that can stand before each sound, the probability of every way
to spell the rest of the root and close it. The pass keeps its states in flat
typed arrays, one set per root. A forward pass then draws each pair
in proportion to its probability times that sum. The spelling is drawn in
proportion to its probability under the model, so an early letter never
strands a later sound, as `c` for /s/ before /k/ would. Each draw takes one
number from `input.rand`.

A two-sound pair goes on the first phone, with an empty unit on the second, as
in the control. A sound no one-sound pair spells takes the inventory's most
frequent spelling (for English, `e` for /ɜ/). That pair counts as seen once,
nothing is recorded around it, and every transition into or out of it backs
off to P(w). The trace records each draw's letter groups with the
chance of drawing each, given the pair before and the sounds still to spell. The shared phone order, base spelling and
trace records live in `src/core/writers/fitted-spelling.ts`.

## The pair trigram writer

The pair trigram is the same model one order up: `fitted-pair-chain.ts` builds
both writers, and `fitted-pair-bigram.ts` and `fitted-pair-trigram.ts` only
name them. The bigram's output did not change when the two were joined.

The chance of a pair depends on the two pairs before it. When the table has
seen too little after those two pairs, it falls back, one level at a time, to
a shorter view of what was written:

1. the two pairs before it;
2. the last pair and the letter just before that pair;
3. the last pair alone;
4. the last two letters written;
5. the last letter written;
6. the pair's share of all pairs.

Each level is Witten-Bell smoothed over the level below it:
P(w | h) = (c(h, w) + T(h)·P(w | lower)) / (c(h) + T(h)). A history the
table never saw passes the level below it through unchanged. Every level is
counted from the same fitted roots, and nothing is tuned.

The letter levels matter where two pairs were never followed by the next
sound in any root. Without them the draw fell straight back to the last pair
alone and ignored the letters beside it, so `sh` then `a` drew /k/ as if
nothing came before the `a`. With them, the `h` before the `a` still counts.

At the root's start the letters read `^`. A root's first pair has no two-pair
history; its draw backs off from the root edge to `^`, which counts the same
first pairs. Before the second pair the last two letters are `^` and the
first pair's letter when that pair has one letter, as `^b` in `box`.

Its table, `src/core/writers/data/fitted-pair-trigram-v2.json` (214 KB, 68 KB
gzipped), holds only the two-pair level. It numbers pairs as the bigram table
does, records how many pairs that table has and is checked against it when
loaded. It lists each two-pair history seen in a fitted root, 7,460 of them,
and how often each pair follows it, 29,981 counts in all. No count is pruned.

The letter levels are not stored. `fitted-pair-letter-levels.ts` sums them
from the two tables when the writer is built, in a few milliseconds. Each
pair after a root's first, and each root's end, is counted in the two-pair
level after the two pairs before it, and its letter keys depend only on those
two pairs. So each letter level is the two-pair level summed over the
histories that share a key. A root's first pair follows the edge alone, with
every key `^`; the bigram table counts it after the edge. The sums have 3,970
letter-and-pair histories, 554 two-letter histories and 27 one-letter
histories. Neither table changed when the letter levels were added.

Whole-root sampling works as in the bigram, with the state widened to the last
two pairs. States of the same last pair whose pair before ends in the same
letter share every level below two pairs, so the backward pass smooths those
once and adds the two-pair level only for histories the table has.
Two-sound pairs, the fallback and the trace are as in the bigram. Each draw
takes one number from `input.rand`.

## The root's end

A chain fitted on plain sounds never sees where the root ends when it scores
a pair. Every level counts a pair at all positions, so medial spellings
dominate, and the end enters a draw only through the chance of finishing after
it. Stress is missing too. The trigram wrote too few final `ff ss ll zz ck`
(48.6% against the dictionary's 70.1% in one-syllable roots with a short
vowel), `c` for a stressed final /k/ (`thric`, `gric`), a bare final `c`
(`purvehoc`), and too few `x` for a final /k s/. Stressed one-syllable /ɪk/
took the counts of the unstressed `-ic`.

So the v2 tables key a root's last sound apart. The fit marks the last sound of
each aligned root with its syllable's stress and an end mark: `+` for primary
or secondary stress, `-` for none, then `$`. `thick` is counted as `th θ`,
`i ɪ`, `ck k+$`, and `panic` ends in `c k-$`. A two-sound pair that ends a
root marks its second sound, as `x k s+$` in `box`. Every other sound is keyed
as itself, and every level of the chain reads the keys as before. The letter
levels read only letters, so they see no mark. The fit runs the left-out
rule on the plain sounds before it marks the end; marked first, roots such as
`e` /i:/ came back into the fit. `pairKeys` in
`evaluation/corpus/writer-fit.ts` builds the keys, and `rootEndSound` in
`src/core/writers/fitted-pair-bigram-data.ts` names them.

The writer marks the last sound of its input the same way, from the stress of
that sound's syllable, before it draws. A one-sound pair for it is looked up in
a fixed order, and the first key the table has wins:

1. its own end key (`k+$`);
2. the end key of the other stress (`k-$`);
3. the plain sound (`k`);
4. the inventory fallback, as for any sound no pair spells.

A two-sound pair that ends the root is looked up under the end key alone, so
`x` spells a final /k s/ only where a fitted root ended in it. Under
`writer-alignment-v2` the end keys took the fit from 606 pairs to 862, and
leaving out the roots with a vowel sound on no vowel letter took it to 827.
/w/ and /h/ never end a fitted root, so they take their plain key, and /ɜ/
takes the fallback as before. Ten sounds end only stressed fitted roots: /ɪ ɛ æ ɔ ʊ ʌ aʊ j ð ʒ/. An
unstressed one takes the stressed key. Nothing is tuned: the end key is a new key at every level, not a
new level or weight.

On 50,000 roots held fixed, the trigram's final doubling in one-syllable roots
with a short vowel rose from 48.6% to 70.4%, its `c` for that /k/ fell from
302 to 83 of 715, and its `x` for a final /k s/ rose from 48.6% to 60.2%. The
cost is `-eic` and `-aic` for an unstressed final /i:k/, /aɪk/ or /eɪk/,
sequences the dictionary lacks, which back off to the unstressed `-ic`.

The pair bigram reads the same table, so it changed too. Its doubling rose
from 44.1% to 69.2% and its `c` for that /k/ fell from 320 to 89 of 715. Its
`x` for a final /k s/ fell from 77.3% to 72.2%. It does not take the misread
pairs, and its `c` for /k/ before e, i or y inside a root rose from 111 to 146
of the same 50,000 roots. The study is in the
tag `archive/issue-604-w5-root-end`.

## Letters the next letter misreads

Some letters read as another sound before certain letters. A `c` for /k/
reads /s/ before e, i or y, and a `c` or `sc` for /s/ reads /k/ before a, o or
u. The tables do not know this. Fitted from real roots, they still gave `c`
for /k/ before e in generated roots (`thacceeds`, `recessionts`) and `c` for
/s/ before a (`pacarmar`).

The pair trigram gives such a pair no chance before a pair whose letters start
with one of those letters. Since it draws a whole root in proportion to the
chain's probability, this draws from the chain's spellings that contain no
such pair, in their own proportions. It needs no repair pass and no extra
draw. A root whose sounds never put a misread pair next to those letters is
spelled as before, draw for draw.

`src/core/writers/language-adapters.ts` takes the pairs from the language
config, as `legacy` reads them:

- A hard letter in `writtenFormConstraints.hardLetters` (`c` for /k/) misreads
  before its `softBefore` letters (e, i, y). Its test reads letters, so every
  one-sound pair for its sound whose letters end in it counts: `c`, `cc` and
  `tsc` for /k/.
- A letter context in `writtenFormConstraints.letterContexts` misreads its
  `forms` (`c` and `sc` for /s/) before its `hardBefore` letters (a, o, u). A
  context limited to some onsets is left out, since the chain reads letters,
  not syllable slots.

The pair bigram and the control do not take the pairs, and their roots did
not change.

The rule needs no entry for an end-keyed pair. A pair that ends the root is
followed only by the root edge, which has no letters, so `c k-$` is never
misread inside the root. The join covers it before a suffix, as below.

The chain does not see the suffix. A `c` for /k/ that ends the root before an
e-, i- or y-initial suffix is left to the join. There `hard-c-to-ck` and
`unstressed-ic-to-ick` write `ck` as before (`panicking`), and
`hard-c-to-ck-before-soft` and `hard-c-to-k-before-soft` respell any `c` they
leave (`miereaked`). The join runs for every writer, so it also respells such
a `c` from the bigram and the control. See
[consonant doubling](grapheme-selection.md#consonant-doubling-before-vowel-suffixes-513).
Letting the chain read the suffix's first letter instead put no `c` there at
all, and the chain then drew `k` or `ch` where the join would have written
`ck`: `elempanicking` became `elempaniking` and `macking` became `maching`.

## Config

The tables already hold doubling and common-word spellings, so a fitted writer
runs without the two pipeline stages that would add them a second time:

```ts
const doubling = { ...englishConfig.doubling };
delete doubling.medialOnset;
const config = { ...englishConfig, writer: "fitted-context-free", gapSpellings: [], doubling };
// or writer: "fitted-pair-bigram" or "fitted-pair-trigram"
```

`writtenFormConstraints` and `syllableStructure.letterLengthTargets` stay as
English has them. The consonant-letter cap still applies to affixed words, and
roots are still chosen by written length.

## Score

`npm run score:writer-real-words -- … --writer fitted-context-free` (or
`fitted-pair-bigram`, `fitted-pair-trigram`) scores it on the same roots as
`legacy`. The tables are fitted on every fold, so these numbers are in sample:
a root's own spelling is in the table that spells it. The more context a
writer reads, the more it memorises, so in-sample numbers flatter the pair
trigram most. Folds split by spelling, so a held-out root's relatives
(`approximate`, `approximated`) can sit in the folds a table was fitted on. See [folds](cmu-writer-alignment.md#folds)
before holding one out.

## Rule report

W5 retires `legacy`'s spelling rules one by one. Each rule's status for the
pair trigram (retired, ported, kept or open) is a judgement recorded in
`evaluation/corpus/writer-rule-inventory.ts`.
`src/core/writers/retired-rules.test.ts` holds that table to the config and
the trace: every rule the config names has an entry, each entry carries the
evidence its status needs, its measures exist, and no retired or ported rule
runs for the trigram. No test reads a rate.

How far each rule's pattern or shape sits from the dictionary is in a report:

```sh
npm run report:writer-rules -- --aligned "$ALIGNED_DIR/aligned.jsonl" --out /tmp/writer-rules.md \
  [--writer fitted-pair-trigram] [--words 16000] [--first-seed 7604000]
```

`aligned.jsonl` is the aligned corpus `npm run align:writer-roots` writes. The
dictionary side is counted from it at run time, one vote per aligned root, so
the report reads any lexicon the aligner reads. It prints the corpus's SHA-256
and whether the writer tables were fitted from it. The sample is `--words`
words from consecutive seeds, spelled through the public generator with the
config the writer runs with: a fitted writer (`fitted-…`) takes the config in
[Config](#config), any other the English config as is. Each root's sounds and
letter groups are read from its trace's base spelling. The measures and
detectors are in `evaluation/corpus/writer-rules.ts` and come from the W5 rule
inventory, tag `archive/issue-604-w5-rule-inventory`.

The report prints:

- every measured rule with its status, each of its measures on the dictionary
  and on the sample, and one band for all rules, shown as information. A
  pattern legacy removed may reach twice the dictionary's share of roots plus
  five roots; a share may sit 15 points either side of the dictionary's; an
  `x` share is read from above only, 15 points over the dictionary at most; the
  share of roots with an `x` at most the dictionary's. `ks:x-share-medial-at-sample-contexts`
  sets the dictionary's rate at each sample site's context (what comes before
  and where it sits), so it reads the writer rather than the sounds the
  generator chose;
- the measures no entry names, and a status check: retired rules with a
  measure out of band, and open rules with every measure in band;
- `x` at /k s/ and /g z/ by what comes before and where the site sits, and
  /k s/ at the root's end and inside it by the sound before. Each row gives its
  share of all sites on both sides, so a difference between the sample's
  sounds and the dictionary's shows next to the rate;
- up to three sample roots for each measure out of band.

The report is a guide for review packets, not a gate. A rate band fails for
reasons that come from the generator's sound mix as well as from the writer,
and its rates are English. When a writer change moves a rule in or out of the
band, say so in the PR and change its status by hand. Two runs on the same
commit and inputs give byte-identical reports. Keep reports out of the
repository; put the numbers in the PR description and archive tag
([where evidence lives](experiments.md#where-evidence-lives)).
