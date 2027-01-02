# Fitted spelling

Both varieties of English spell roots with the `fitted-pair-trigram` writer. It draws
each root's letters the way dictionary roots spell their sounds. The code is in
`src/core/writers/`, and the settings are in the config's `spelling` section.

## How it draws

A spelled root is a chain of pairs. A pair is a letter group with the one or two sounds
it spells: `ck k`, or `x k s` in *box*. The tables count which pairs follow which in
about 20,750 dictionary roots.

The chance of a pair depends on the two pairs before it. Where the tables saw too little
after those two, a broader view helps out, one level at a time:

1. the two pairs before it
2. the last pair, and the letter just before that pair
3. the last pair
4. the last two letters
5. the last letter
6. how common the pair is anywhere

Each level is smoothed over the one below (Witten and Bell):
`P(pair | history) = (count + T · P(pair | broader history)) / (total + T)`, where `T` is
how many different pairs followed the history.

The writer spells a whole root at once. First it works out, from the end backwards, how
likely each way to go on is to finish the root. Then it draws the pairs from the start,
each by its own chance times the chance to finish after it. So an early letter never
leaves a later sound without a spelling. Each pair takes one random number.

### The root's end

English spells a last sound differently: *thick*, but *panic*. So the tables count a
root's last sound apart, with the stress of its syllable: `k+$` with stress, `k-$`
without. The writer looks a last sound up with its own stress, then with the other, and
then as a sound anywhere. If the tables lack it, `fallbackSpellings` gives the letters.

### One letter group or two

The chain alone writes `x` for "ks" too rarely, because it compares one rare group with
one common one at every level. So a third table counts just that choice: for two sounds
that a group can spell together, how often roots use one group and how often two, by the
letter before and the sound after. The writer keeps the chain's choice of letters and
takes the share of the two sides from this table. A letter that always splits the two
sounds, in 20 places or more with at most one exception, never gets one group. That keeps
`le` from following `r`, as in *modrle*.

## What it never writes

Some letters read as another sound beside certain others. `spelling.misreadings` lists
them, and the writer gives such a pair no chance. English has these:

- a c for "k" before e, i or y, and a c for "s" before a, o or u
- a g for "j" before any letter but e, i and y
- an x for "z" before any letter but e and y (*xenon*), and an x for "k" except before "s"
  or "sh" (*exceed*)
- a `qu` for the "k" of "KYOO", except in *queue*
- a y for "YOO" after a consonant (*cute*), and a final "YOO" and consonant without its
  silent e

`Misreading` in `src/config/language.ts` describes each kind of rule.

The writer finds three more kinds in the tables themselves. It never writes vowel letters
in a row that no root has (*peeeecap*), one consonant letter three times (*hollle*), or
letters that make the vowel before them read short where no root does so (*yummy* for
"YOO-mee").

If every spelling of a root would be misread at its end, the writer allows that one place.

## Special cases

### One-letter words

The tables know letters inside longer words, so a whole word of one vowel needs its own
rule. `oneLetterWords` gives *a* half of the draws for "ay" and *i* a third of those for
"eye". Any other word of one vowel gets a longer spelling. The rule holds for a bare word
of the planned length.

### Initial spellings

A few openings are rare, like the gn of *gnome*. `initialSpellings` lists them: `gn`, `kh`,
`pf` and `ph` in English.

- If no dictionary root has the opening before this next sound, the writer spells the root
  again with the opening held back. It takes the second spelling if that reads the same.
- `mostShare` caps the opening's share for roots of one syllable, or for longer ones, at
  the share it has in the dictionary.
- `avoid` names spellings that never take its place. `kh` never turns into `ch`.

`wordStartOnly` lists openings that need to start the whole word. An x for "z" is one,
because after a prefix it would read as "ks" (*overxeral*).

### After the root

The writer does not see the suffix. The suffix's own rules fix the join, as in
*panicking*. See `boundaryTransforms` in `src/config/english-suffixes.ts`.

## The tables

```sh
npm run fit:writer-tables
```

This needs the tag `archive/pr-568`, which holds the roots. It lines up each root's sounds
with its letters ([writer alignment](cmu-writer-alignment.md)), and writes three tables to
`src/config/data/american/`, or to `--out-dir`. Two runs on one commit give the same
bytes. All three come from one run, because they share the numbers of the pairs. British
English has its own, from [British roots](british-roots.md).

| Table | What it counts |
| --- | --- |
| `fitted-pair-bigram-v2.json` | 618 pairs, and what follows each |
| `fitted-pair-trigram-v2.json` | What follows each of 7,042 histories of two pairs |
| `fitted-pair-join-v1.json` | One group or two, for 33 pairs of sounds in 1,593 places |

Each records where it came from in `source`. Every root has one vote. The fit, in
`evaluation/corpus/writer-fit.ts`, cleans the roots first.

### Roots left out

97 of the 20,848 aligned roots teach the wrong thing and are left out:

- letters and abbreviations read by name, such as *r* and *ems*
- spellings without a vowel letter, such as *nth*
- roots where a vowel sound lines up with a silent consonant, as in *ballet*, *castle* and
  *hour*. Syllabic consonants (*rhythm*) and an r for "er" are real and stay.

Three roots are corrected: *accurate*, *accuracy* and *inaccuracies*. The aligner gives
their second c to the "y" sound. The fit reads them as *cc*, *u* and *r*.

### Spellings too few roots hold

A spelling of one sound that fewer than three roots use is left out. *Croissant* alone
writes an r for "w", and only *cupboard* and *raspberry* write `pb` for "b". From them the
writer learned to write *crug* for "kwug".

## Score it

`npm run score:writer-real-words -- --out <new file>` spells real roots and compares them
with their real spelling ([how it scores](cmu-writer-real-word-score.md)). The tables were
fitted on the same roots, so the score flatters them.
