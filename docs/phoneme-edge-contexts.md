# Sounds at edges and joins

Settings that depend on where in the root a sound stands. For which vowels go with which
consonants, see [rimes](root-rime-compatibility.md).

## Vowels at the edges of a word

`checkedVowels` lists short vowels that need a consonant after them at the end of a word,
as in *book*. English has /ɪ ɛ æ ʌ ʊ/.

`nucleusWordPosition` on a phoneme sets its weight as the first sound of a root, as the
last, and anywhere else. A zero rules the place out. English uses it for the vowel of
*book*, which starts almost no word and ends none. Without it, `startWord`, `midWord` and
`endWord` give the weight by syllable: first, last or between. For a root of one syllable
both edges must allow the vowel.

Both settings look at the root without its affixes, and the repairs follow them too.
`joint-rime-onset` draws vowels from its tables instead of these weights, so there the
weights only matter for repairs.

## Where two syllables join

After drawing a root's sounds, the generator settles its joins, in this order:

1. **Medial coda drops**, below.
2. **Equal sounds.** A coda may lose its last sound before an onset that is just as open
   (`sonority.equalSonorityDrop`), or if the coda itself opens toward the onset
   (`sonority.risingCodaDrop`). Both are chances out of 100.
3. **Illegal joins.** The coda loses sounds until it and the onset can meet.
4. **Bans.** The coda loses the sounds that `boundaryRules` ban, and the root loses the
   single onsets in `medialOnsetDrops`.

If a join changed, the `joint-rime-onset` engine draws the next onset again to suit it.

A rule in `boundaryRules` names codas and onsets by their sounds or features. It can also
compare their place and voicing (`relation`), and `except` lists pairs that are fine after
all. With `mode: "allow-only"`, the coda may meet nothing but the onsets named.

### Medial coda drops

Dictionary roots have /ŋk/ before an "s" in one word, *prankster*. So English shortens it
to /ŋ/ there 98 times out of 100. `root.medialCodaDrops` gives the whole `coda`, the first
sound of the next onset, the chance, and in `keepBefore` the syllables that keep it.

### Medial onset alternations

After /ŋk/, an "s" becomes "sh" before *-un*, as in *function*, and "t" before some other
endings, as in *sanctify*. `root.medialOnsetAlternations` lists them. This happens after
stress and the vowel repairs, and takes no random numbers.

Both settings belong to the `joint-rime-onset` engine. An empty list switches one off.
