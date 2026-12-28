# Fitted writers

The [pair trigram](#the-pair-trigram-writer) (`fitted-pair-trigram`) is the
writer for both English varieties. It learns from the [writer alignment](cmu-writer-alignment.md)
and reads two pairs back. [Issue #604](https://github.com/unglish/word-generator/issues/604)
also tested a context-free control and a standalone pair bigram. The
trigram still uses the bigram table for shorter contexts.

A config names its tables in `fittedSpellings`. `validateConfig` checks that one
run fitted all three. English's come from `src/config/data/american/`.

## Regenerate the tables

```sh
npm run fit:writer-tables -- --source "$CMU_SOURCE" --phase-one "$ROOT_JSON"
```

The inputs are the ones the aligner takes. The command runs the aligner once
and overwrites three tables in `src/config/data/american/`. These are
`fitted-pair-bigram-v2.json`, `fitted-pair-trigram-v2.json` and
`fitted-pair-join-v1.json`. Use `--out-dir` to write them elsewhere.
Two runs on the same commit give byte-identical tables. Rerun the command
whenever the aligner changes.

Each table records where it came from in `source`: the aligner version, the
SHA-256 of the aligned corpus (the bytes `npm run align:writer-roots` writes to
`aligned.jsonl`), the input pins, `roots`, the number of roots it was fitted
from, `leftOut`, the rule that left roots out and how many, and `corrected`,
the rule that corrected roots and how many. Each root fitted is one vote.

## Roots left out

CMU lists letters and spelled-out abbreviations as words: `r` is /ɑ r/, `s` is
/ɛ s/ and `ems` is /i: ɛ m ɛ s/. Fitted from them, the pair writers learnt `r`
for /ɑ r/, and the root edges around it then spelled a whole root /ɑr/ as `r`.

The aligner also gives a vowel sound to a silent consonant in some real roots:
`t` for /eɪ/ in `ballet`, `bouquet` and `cabaret`, `t` for /ə/ in `castle`,
`w` for /u/ in `nephew`, `h` for /aʊ/ in `hour`. Fitted from them, the pair
writers spelled a root's final /eɪ/ as `t` or `h` (`sifet`, `burbh`) and its
final /u/ as `w` (`rabbw`).

`evaluation/corpus/writer-fit.ts` leaves a root out of every table when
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

## Roots corrected

The aligner reads the "ccur" of `accurate`, `accuracy` and `inaccuracies` as
`c` for /k/, `c` for /j/ and `ur` for /ɚ/. It reads the same letters of
`accuse` and `occupy` as `cc` for /k/ and then `u`. Fitted from the three, the
pair writers spelled /j/ as `c` in any root (`peffcues`, `ccondrodding`).

`withDoubledC` in `evaluation/corpus/writer-fit.ts` reads the three as `cc`,
`u` and `r` before any table is fitted, recorded as `doubled-c-before-yur-v1`.
The roots stay in the fit, because they are evidence that English doubles the
`c` there. No other fitted root gives `c` to /j/, so no table holds that pair.

## Spellings too few roots hold

A spelling that one or two dictionary roots hold is no evidence of how
English spells a sound. The aligner gives `r` for /w/ to `croissant` alone
and `pb` for /b/ only to `cupboard` and `raspberry`. Fitted from them, the
pair trigram wrote "kwug" as `crug` and put `pb` in generated roots
([#486](https://github.com/unglish/word-generator/issues/486)).

So the pair tables leave out a one-sound pair whose letters fewer than
three fitted roots hold for its sound (`MIN_ONE_SOUND_PAIR_ROOTS` in
`evaluation/corpus/writer-fit.ts`). The roots are counted by letters and
plain sound, wherever in the root the pair stands and at any stress, since
a spelling that ends few roots is no rarer for that: `dd` for /d/ ends
only `add` and `odd` but is in 85 roots. The counts stay keyed as the
tables key them, so a root's last sound is still counted apart under its
end key. A left-out pair gets no number in either table, and no count is
made to or from it. Nor does a pair that only ever follows a left-out pair,
since no count would reach it: `u` for /ʊ/ ends only `milieu`, after the
left-out `ie` for /j/, and kept alone it left the writer no spelling for a
root that ends in /ʊ/. The rest of each root is counted as before, and the
other pairs keep their order. Two-sound pairs are not left out here; the
join table has [its own rule](#the-join-table).

Under `writer-alignment-v2` the rule leaves out 208 of the 766 one-sound
pair keys: 138 whose letters one root holds for the sound, 69 that two
roots hold, and `u` for /ʊ/ at the root's end. Among them are `r` for /w/,
`pb` for /b/, `cz` for /z/ (`czar`), `ge` for a final hard /g/ (`renege`),
`aye` for /aɪ/ and `h` for /θ/ (`eighth`). Every English sound keeps a
spelling, so only /ɜ/ still needs its `fallbackSpellings` entry.

## Table

The pair trigram uses the [bigram table](#the-pair-bigram-writer), the
[trigram counts](#the-pair-trigram-writer) and the [join table](#the-join-table).

## The control writer (historical)

The retired context-free control chose spellings from counts for individual
sounds and adjacent sound pairs. For each pair it drew whether one letter
group covered both sounds and then drew the letters. It did not condition
those draws on position, stress or previous letters.

## The pair bigram writer

`src/core/writers/fitted-pair-chain.ts` reads an aligned root as a chain of
pairs, each a letter group with the one or two sounds it spells, as `ck k` or
`x k s`, between two root edges. The root's last sound is keyed apart, as
[the root's end](#the-roots-end) describes. Its table,
`src/config/data/american/fitted-pair-bigram-v2.json` (47 KB, 17 KB gzipped),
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
in the control. A sound missing from the one-sound pairs needs an explicit
`fallbackSpellings` entry (for English, `e` for /ɜ/). That pair counts as seen once,
nothing is recorded around it, and every transition into or out of it backs
off to P(w). The trace records each draw's letter groups with the
chance of drawing each, given the pair before and the sounds still to spell. The shared phone order, base spelling and
trace records live in `src/core/writers/spelling.ts`.

## The pair trigram writer

`fitted-pair-trigram.ts` builds the shared model in `fitted-pair-chain.ts`
with the trigram counts enabled.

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

Its table, `src/config/data/american/fitted-pair-trigram-v2.json` (203 KB, 64 KB
gzipped), holds only the two-pair level. It numbers pairs as the bigram table
does and records how many pairs that table has, which `validateConfig` checks.
It lists each two-pair history seen in a fitted root, 7,042 of them,
and how often each pair follows it, 29,353 counts in all. No count is pruned
beyond those of the [spellings too few roots hold](#spellings-too-few-roots-hold).

The letter levels are not stored. `fitted-pair-chain.ts` sums them from the
two tables when the writer is built, and `fitted-pair-letter-levels.ts` holds a
plain version of the same sums for the tests. Each pair
after a root's first, and each root's end, is counted in the two-pair level
after the two pairs before it, unless one of the three is left out, and its
letter keys depend only on those two pairs. So each letter level is the
two-pair level summed over the histories that share a key. A root's first pair
follows the edge alone, with every key `^`; the bigram table counts it after
the edge. The sums have 3,724 letter-and-pair histories, 551 two-letter
histories and 27 one-letter histories. Neither table changed when the letter
levels were added.

Whole-root sampling works as in the bigram, with the state widened to the last
two pairs. States of the same last pair whose pair before ends in the same
letter share every level below two pairs, so the backward pass smooths those
once and adds the two-pair level only for histories the table has.
Two-sound pairs, the fallback and the trace are as in the bigram, except that
the [join table](#one-pair-or-two) sets the odds of one pair against two.
Each draw takes one number from `input.rand`. An alternative spelling reuses
these numbers in draw order, taking another only if it needs more pairs.

## One-letter words

The fitted table learns letters inside longer words, and the training
filter excludes spellings read as letter names. A single vowel needs an
explicit rule to use a single letter as a whole word. English's
`writtenFormConstraints.oneLetterWords` assigns half the spelling draw to
*a* for /eɪ/ and one third to *i* for /aɪ/. These are modeling choices,
with one share for each familiar spelling (*a*, *ay* and *i*, *eye*, *aye*
in their respective groups). They are not estimates of usage frequency.
Only the root *aye* holds `aye`, so the fitted table no longer has it (see
[spellings too few roots hold](#spellings-too-few-roots-hold)), and the
rest of the draw for /aɪ/ goes to the longer spellings it has.

The writer reuses the original roll and divides the remaining probability
among longer spellings in their fitted proportions. It records the new
weights and the chosen letters in the ordinary spelling trace. This applies
only to an entire bare vowel that matches the phoneme target. An affix or
a missed target leaves the fitted draw for these two vowels alone. See
[root letter-length acceptance](../README.md#root-letter-length-acceptance).

Any other entire bare vowel never stands as one letter. The writer reuses
the original roll over the longer spellings alone, in their fitted
proportions, and records those weights in the trace. Without this, the
fitted table writes fragments such as *y* or *e* for a whole word /i:/.
English's former written-length band hid them by rejecting one-letter roots.
If a sound has no longer spelling, the fitted draw stands.

## Initial spellings

English keeps root-initial `gn` for /n/, `kh` for /k/, and `pf` or `ph` for /f/ when the
fitted roots show that spelling before the next sound. The spellings are listed in
`writtenFormConstraints.initialSpellings`. This applies to the
root even after a prefix. Either stress on a root-final sound counts as evidence.

When the selected spelling lacks that support, the writer tries a second
path through the same root. It caps each unsupported initial group's share
among single-sound choices at its share at the root edge, before looking at
the rest of this root. The other single-sound choices split the excess in
proportion to their weights. The odds of joining two sounds stay the same.

The alternative must start with two letters seen for the first two sounds in
the fitted roots. It cannot start with another of these four groups or
replace `kh` with `ch` for /k/. The writer tries this alternative only
when the root matches its phoneme target. Only the chosen path contributes
spelling cells and draw weights to the trace.

Three starts also have a set share for the root's length, because each fits one
length of root (#619). `ph` takes at most 7 of 222 one-syllable roots that start
with /f/, `gn` 3 of 444 longer roots that start with /n/, and `kh` 1 of 290
one-syllable and 2 of 1,719 longer roots that start with /k/. These caps apply
to every root, even where the fitted roots support the spelling. Longer `ph`
roots and one-syllable `gn` roots have no cap. The other spellings split what a
cap frees, but `kh` never gives any to `ch`.

To see each restriction in action, call `generateWord` with
`{ syllableCount: 1, morphology: false, trace: true, seed }`. Seeds 124,
3849 and 4226 give *foy*, *kowse* and *faw*. Check the first entry of
`trace.graphemeSelections` for the letter chosen for /f/ or /k/.

An `x` for /z/ also reads as "ks" once a prefix stands before it
(`overxeral`). English lists it in `writtenFormConstraints.wordStartOnly`, and
the writer gives such a spelling no chance at the start of a root when
`prefixed` is set.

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
4. the sound's spelling in `fallbackSpellings`.

A two-sound pair that ends the root is looked up under the end key alone, so
`x` spells a final /k s/ only where a fitted root ended in it. Under
`writer-alignment-v2` the end keys took the fit from 606 pairs to 862,
leaving out the roots with a vowel sound on no vowel letter took it to 827,
and leaving out [spellings too few roots hold](#spellings-too-few-roots-hold)
took it to 619. /w/ and /h/ never end a fitted root, and the fit keeps no
end key for /ɛ æ ʊ/, so these five take their plain key. /ɜ/ takes the
fallback as before. /ɪ ʌ ɔ aʊ ð j ʒ/ have only a stressed end key; a final
unstressed sound takes that key. Nothing is tuned: the end key is a new key at every level, not a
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
with one of those letters, or with a listed group such as `ea`. Since it draws a whole root in proportion to the
chain's probability, this draws from the chain's spellings that contain no
such pair, in their own proportions. It needs no repair pass and no extra
draw. A root whose sounds never put a misread pair next to those letters is
spelled as before, draw for draw.

`src/core/writers/spelling-adapter.ts` takes the pairs from the language
config:

- A hard letter in `writtenFormConstraints.hardLetters` (`c` for /k/) misreads
  before its `softBefore` letters (e, i, y). Its test reads letters, so every
  one-sound pair for its sound whose letters end in it counts: `c`, `cc` and
  `tsc` for /k/.
- A letter context in `writtenFormConstraints.letterContexts` misreads its
  `forms` (`c` and `sc` for /s/) before its `hardBefore` letters (a, o, u). A
  rule with the retired `onsetBefore` condition fails validation. See the
  [migration guide](../README.md#migrating-custom-language-settings).
- English's `soft-g` contexts make `g` and `gg` for /dʒ/, and `g` for /ʒ/,
  misread before every letter but e, i and y, consonants included (`bengle`
  for /ˈbɪn.dʒəl/, #504).
- English's `x-as-z` context makes `x` for /z/ misread before every letter but
  e and y, the only letters a dictionary root writes after it at its start
  (*xenon*, *xylophone*). Without it roots started `xumpy` and `xarp` (#487).
- English's `w-before-u` context makes `u` and `qu` for /w/ misread before
  another `u` (`scuute`, #686). A `u` still spells /w/ before other vowel
  letters, as in *quick* and *suave*. The `y-before-u` context does the same for
  `u` as /j/ (`scabuu`). Only two fitted roots write `uu`, *vacuum* and
  *continuum*.
- A letter context can also list `hardBeforeSounds`: sounds its `forms`
  misread before however they are spelled, unless that sound and one more end
  the root. English's `k-before-y-sound` context stops `qu` and `que` spelling
  the /k/ of /kju/ inside a root, which gave `quudowns` and `queuke`. Of the
  fitted roots only *queue* writes it so, and a root can still end that way.
- `hardAfterConsonantBefore` lists sounds the `forms` misread before only where
  a consonant sound comes before them. English's `y-after-consonant` context
  stops `y` spelling the /j/ of /ju/, /jʊ/ and /jɚ/ there, which gave `scabyou`
  and `pyourst`: the writer had carried *you* and *your* over from the start of
  a root. After a consonant, none of the 430 fitted roots with /ju/ or /jʊ/
  writes a `y`, and 2 of the 47 with /jɚ/ do (*lanyard*, *vineyard*). Before
  other vowels a `y` can stay, as in *canyon* and *backyard*.
- `hardExceptBeforeSounds` lists the only sounds the `forms` read right before.
  They misread before every other sound and at the root's end. English uses it
  for `x`: as /k/ before /s/ and /ʃ/ (*exceed*, *anxious*), as /g/ before /z/
  and /ʒ/ (*exhibit*), and as /k ʃ/ before /u/ (*sexual*). No fitted root writes
  `x` for a lone /k/ anywhere else. The writer did, in about 1 word in 1,700,
  because its broader histories count `x` without the sound after it: `extudes`
  for /ɛkˈtudz/ and `dexon` for /ˈdɛk.ʃən/.
- `hardBeforeLast` lists letters the `forms` misread before only where that
  letter alone ends the root. English's `yoo-before-last` context gives a `u`
  for /ju/ its silent e there: *cute*, and `cupe` rather than `cup`. Of the 71
  fitted roots that end this way, one has no e, and it ends in `r`. Other long
  vowels have no such rule: /u/ and /əʊ/ already leave the e off about as often
  as the dictionary does.

The adapter takes one more set from the table itself: runs of letters across
two spellings that read wrong and that no fitted root writes. There are three
kinds.

- **Vowel letters.** English seldom runs them on: before another vowel it
  writes *payout* and *flower*, not `ai` or `ou`. A pair of two or more vowel
  letters therefore misreads before each vowel letter, and each group of two,
  that no fitted root writes after it. `oi` can stand before `a` (*sequoia*)
  but not before `o` or `au`. Without this, roots with
  [two vowels in a row](./cmu-root-reference.md#root-vowel-pairs) gave
  `peeeecap` and `coiouted` (#685).
- **Three of one consonant letter.** `ll` for /l/ misreads before `l` and
  `le`, and `l` before `ll`, so the writer can't produce `hollle` (#674).
- **A vowel letter before letters that make it read short.** A double
  consonant, `ck`, `tch`, `dge` or `x` makes the one vowel letter before it
  read short: `yummy` for "YOO-mee" (#517), `candax` for "KAN-dayks" (#671).
  Each vowel letter misreads before the ones no fitted root writes after it
  for its sound. The rule covers short vowels too, where it only bars
  combinations English doesn't use, such as `a` before `vv`. Pairs a root does write stay: `o` before `ll` (*controller*),
  `u` before `tt` (*tutti*).

The earlier bigram and control writers ignored these pairs.

The rule needs no entry for an end-keyed pair. A pair that ends the root is
followed only by the root edge, which has no letters, so `c k-$` is never
misread inside the root. The join covers it before a suffix, as below.

The chain does not see the suffix. A `c` for /k/ that ends the root before an
e-, i- or y-initial suffix is left to the join. There `hard-c-to-ck` and
`unstressed-ic-to-ick` write `ck` as before (`panicking`), and
`hard-c-to-ck-before-soft` and `hard-c-to-k-before-soft` respell any `c` they
leave (`miereaked`). See
[consonant doubling](grapheme-selection.md#consonant-doubling-before-vowel-suffixes-513).
Letting the chain read the suffix's first letter instead put no `c` there at
all, and the chain then drew `k` or `ch` where the join would have written
`ck`: `elempanicking` became `elempaniking` and `macking` became `maching`.

## One pair or two

Where a two-sound pair can spell the next two sounds, as `x` spells /k s/,
the chain's own odds wrote it far less often than English does. The trigram
wrote `x` at 52.8% of root-final /k s/ against the dictionary's 81%, at 38%
inside a root against 80.5%, and at 33.3% of /g z/ before a vowel against
98.1%. `x k s` is one pair for two sounds, and the histories it backs off
through rarely saw it. They did see the one-sound /k/ pair, which follows
those histories before many other sounds. Witten-Bell discounts the unseen
`x` at every level: `pe` saw /k/ 46 times (*peck*, *pecan*) and `x` never,
while the dictionary writes `x` after `e` 243 times of 252. So which sound
comes next leaked into the choice between one pair and two.

### The join table

`fitted-pair-join-v1.json` counts only that choice. For two plain sounds that
some fitted pair spells as one (`x` for /k s/ and /g z/, `le` for /ə l/, `u`
for /j u/, 33 in all), each pair that starts at the first sound with the
second after it is one count: joined when it spells both, split when it spells
the first alone. The count is keyed by the last letter written before the two
sounds (`^` at the root's start) and the sound after them: `e C t` before the
consonant /t/, `a V ɪ` before the vowel /ɪ/, `o $` at the root's end.
`fitPairJoinTable` in `evaluation/corpus/writer-fit.ts` fits it from the same
roots as the pair tables. It holds 1,593 contexts (24 KB, 5.8 KB gzipped).

Three choices in the key each answer a fault of the first table, which keyed
the class of the sound before:

- **The letter before, not the sound.** The choice is between letters, and
  English writes `x` after a vowel letter. /ɚ/ is a vowel sound written with
  an `r`, and the dictionary never writes `x` after it (*waterworks*).
  Keyed by sound, the table wrote `corxated`.
- **The root's end is its own context at every level.** The pair tables key a
  root's last sound apart, and so does this one: `n $` is 6 joined of 7
  (*sphinx*, *lynx*), and inside a root the dictionary never joins after `n`.
  When the end shared a level with the inside, the end's counts wrote `nx`
  inside roots (`sunxin`).
- **A pair only one root holds is not counted.** One root cannot tell a
  spelling from an accident of the aligner: its `s` for /k s/ in *angst* and
  `t` for /t w/ in *repertoire* are each in one root. Such a pair's place is
  counted neither joined nor split, and two sounds that only such pairs spell
  get no entry. That takes the 48 sequences of the control's table to 33.

`src/core/writers/fitted-pair-joins.ts` smooths the table as the chain smooths
its levels, with Witten-Bell on the two outcomes:
P(join | h) = (c(h, joined) + T(h)·P(join | lower)) / (c(h) + T(h)), where
T(h) is how many of the two outcomes h saw. From the top:

1. the last letter and the sound after;
2. the last letter and what follows: a vowel, a consonant or the root's end;
3. the last letter's class (a vowel letter, `n`, another letter, or the
   root's start) and what follows;
4. the chain's own chance of one pair at that draw.

At the root's end levels 1 and 2 are the same, so it is counted once. The
lower levels are sums of the stored one, taken when the writer is built.

A context the table never saw passes the level below it through. So where the
table has nothing to say, the chain's own odds stand, and those lean to two
pairs. /k s/ after `n` before a vowel is in no fitted root, and the trigram
splits it as before. Nothing below the classes pools every context of the two
sounds: /k s/ joins 80% of the time over all, and a level that said so wrote
`x` after any consonant the table had not seen.

One rule stands above the levels. A letter the table saw split at least 20
times and joined at most once never takes one pair for those two sounds. One
join is no evidence, as in the fit: *gnarled* alone writes `le` for /ə l/ after
`r`, against 135 splits. Smoothing kept that chance alive, and the class added
the odds of `b`, `d` and `t`, so roots came out as `fogrled` and `modrle`.
The rule reads all of a letter's places together, whatever follows. For
/ə l/ it covers `r`, `v`, `m`, `h` and `n` among the consonant letters, each
with 46 splits or more. The next letter with no more than one join is `w`,
with 7 splits, so any threshold from 8 to 46 picks the same letters there.
Thin evidence stays with the levels because it can mislead: the only /g z/ after
`i` is *zigzag*, which would rule out `x`.

`n` has its own class because it is the one consonant letter the dictionary
joins /k s/ after. With the other consonant letters it would lend them its
`nx`.

### How the trigram uses it

The backward pass is the chain's own. At a draw where a two-sound pair can
start and both sides have a chance, the forward pass sums the weights of the
two-sound options. Their share of the total is the chain's own chance of one
pair, with everything that follows weighed in. The join odds give the chance
J for that letter and that sound after, and the draw scales the two-sound
options by J over the chain's share, and the one-sound options by (1 − J)
over theirs. The share of one pair at that draw is then exactly J. Within
each side the options keep the chain's proportions, so the chain still chooses
the letters.

The draw stays an exact sample. The scaled weights add up to what they did
before, so every sum the backward pass made still holds, and each draw is in
proportion to the scaled chain's probability of every way to finish the root.
Where the table saw nothing J is the chain's share, and the draw is the
chain's, weight for weight. A draw where one side has no chance, because a
pair would misread, keeps the chain's odds too.

The first version scaled each option's chance before what follows was weighed
in. What follows then moved the share away from J. After a rare pair the
chain has seen little, so its chance of the next pair is flat. After the
common one-sound pair it is sharp, and low for any sound the dictionary
rarely puts there. So a rare two-sound pair finished better than its odds
said. The table gave `x` for /k ʃ/ a 3% chance over the sample's 122 places
and the trigram wrote it at 30 of them (`squaxal`); `t` for /t w/ went from
0 of 53 to 9 of 51.

Only the trigram used the join table during the comparison.

### What it changed

The [archived rule report](#rule-report-archived) sampled 16,000 words
starting at seed 7,604,000.

| Measure | Before | After | Dictionary |
| --- | ---: | ---: | ---: |
| /k s/ or /g z/ after a vowel other than /ɚ/ written `x` | 54.4% | 76.4% | 83.6% |
| /k s/ or /g z/ after /ɚ/ written `x` | 0 of 23 | 0 of 25 | 0 of 5 |
| /k s/ after /n/ or /ŋ/ inside a root written `x` | 2 of 60 | 2 of 56 | 0 of 3 |
| /k s/ at the root's end written `x` | 52.8% | 60.0% | 81.0% |
| /k s/ inside a root written `x` | 38.0% | 54.4% | 57.8% at the sample's contexts |
| /g z/ before a vowel written `x` | 33.3% | 69.4% | 98.1% |
| Roots with an `x` | 1.09% | 1.44% | 2.53% |
| `x` for /k ʃ/ | 4.5% | 1.8% | 4.8% |
| `le` or `l` for /ə l/ | 16.5% | 22.3% | 29.3% |
| `u` for /j u/ | 60.7% | 83.8% | 90.3% |

Three things to know when reading it:

- **The root's end reads low because of where the sample ends its roots.**
  The trigram now writes `x` there at the dictionary's rate for the letter
  before: nearly always after `a`, `e` and `o`, about half the time after `i`
  (15 of 31; the rest are *physics*, *politics*), never after `r`. The sample
  ends 27 of its 75 such roots after `i` and 10 after `r`; the dictionary, 31
  and 2 of 121.
- **/g z/ is thin.** The dictionary writes `x` for it after `e` and once after
  `u`. Its one /g z/ after `i` is *zigzag*, two pairs, and Witten-Bell gives
  one root half the weight at its level.
- **Held-out exact match fell.** On dictionary roots held out by word family,
  the trigram alone matches 42.33%, and with the table 41.87%. The chain reads
  more of what was written than the table's key does, and on real words that
  wins. The table is for the roots the generator makes, whose histories the
  chain never saw.

## Config

`englishConfig` names `fitted-pair-trigram`. Omitting `spelling.writer` selects
the same writer. Its tables already cover doubling and common spellings.
`validateConfig` rejects `gapSpellings`. See the
[config migration guide](../README.md#migrating-custom-language-settings)
and the [writer interface](writer-seam.md) for custom settings.

## Score

`npm run score:writer-real-words -- … --writer fitted-pair-trigram` scores it
on the same roots.
The tables are fitted on every fold, so these numbers are in sample: a root's
own spelling is in the table that spells it. The more context a
writer reads, the more it memorises, so in-sample numbers flatter the pair
trigram most. Folds split by spelling, so a held-out root's relatives
(`approximate`, `approximated`) can sit in the folds a table was fitted on. See [folds](cmu-writer-alignment.md#folds)
before holding one out.

## Rule report (archived)

W5 retired `legacy`'s spelling rules one by one, and #669 deleted the
`legacy` writer. The W5 rule inventory, `retired-rules` test, detector module,
and `report:writer-rules` script were later retired; they remain viewable in
Git history under tag `archive/issue-604-w5-rule-inventory`.

The archived report printed:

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
