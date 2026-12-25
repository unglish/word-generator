# Root nucleus/coda compatibility

The generator compiles one root rime policy from the language configuration.
Generation, nucleus repair, and the check before spelling use that policy.
Stress and word-position repairs both choose replacements through the same
candidate selector.

## Contract and boundaries

A `bannedNucleusCodaCombinations` entry excludes the Cartesian product of its
nucleus and coda sounds anywhere within a syllable. It is not an exact-rime
template. An entry with [`followingOnset`](#the-next-sound) is only about the
sound right after the nucleus. Custom configurations supply the entire rule set.

The default English configuration excludes /ɚ/ before /ŋ/ and /r/. It also
excludes /i: u eɪ aɪ aʊ əʊ ɔɪ ɜ ʊ/ before /ŋ/ (#463). Inside an English root
/ŋ/ follows only /ɪ ɛ æ ʌ ɑ ɔ ə/; of CMU's 45,904 ordinary words only
*faring* has another vowel before it. The short vowels keep /ŋ/, so rimes
such as *bang*, *hangs*, *thank*, *sing* and *song* are
available, including extended codas such as /æŋz/ and /æŋk/.

English also excludes /ʊ/ before a coda /n/ or /m/, which English almost never
has (#500). A following /n/ or /m/ onset is unaffected, as in *woman*.

### Rimes after a whole onset

A `wholeOnsetRimes` entry lists whole onsets, the only nuclei that may follow
them and any coda sounds they ban. Other onsets are unaffected, even with the
same last sound. Leave each onset a vowel that can be stressed before every coda
sound it allows, because stress repair throws when it finds none.
English uses it for a consonant and /j/. *Cute*, *cure* and *document* put /u/,
/ʊ/, /ɚ/ or /ə/ after one, and only 9 of 523 dictionary root syllables have
another vowel there. It also bans /ŋ/, which only the unstressed /ə/ could
precede. /j/ alone takes any vowel, as in *yard*. The generator checks
the rule wherever it chooses an onset or a nucleus, and before spelling.

An entry can also have `after`, the nuclei and last coda sounds that must come
before the onset. The onset then can't start a root or follow an open syllable.
English uses it for /gw/, which follows only /æŋ/, /ɪŋ/ or /ɛŋ/ and takes only
/ɪ/, /ə/ or /i:/, as in *language*, *penguin* and *linguine*. That covers all 36
ordinary CMU words with /ŋgw/. /i:/ is also the only one of the three that can
end a root under primary stress. The generator checks `after` when it chooses an
onset or a nucleus. The check before spelling covers the nucleus only, so don't
let a boundary rule drop a listed coda sound before the onset.

### The next sound

An entry with `followingOnset: true` bans its consonants only right after the
nucleus: as the first sound of its coda or, when it has no coda, as the first
sound of the next root syllable. They can still come later in the coda. A rule
that lists every consonant but one says that the nucleus stands only before that
one. English uses `followingOnset` for /ɚ/ + /r/ (#410). The rhotic vowel already carries the r-colouring: CMU has
ER + R only across affix and compound joins (*overrule*, *interracial*), and
root-internally the /r/ merges into the vowel (*stirring* /ɚ ɪ ŋ/, *furry*
/ɚ i/, *erring* /ɛ r ɪ ŋ/).

The rule applies where the following onset or the nucleus is chosen: onset
selection after an open syllable (rejection reason `nucleus-onset`), stress and
edge repair (counted in `positivePairExclusions`), and the root check before
spelling. Only a following root syllable counts. Prefix and suffix joins are
exempt, so *over-* + an /r/-initial root keeps its /ɚ r/.

The nucleus repair also runs after a coda deletion exposes a forbidden pair.
For example, a custom boundary rule can remove /l/ from /ɚl.r/. The nucleus
selector then chooses a vowel licensed before /r/ and records
`repairNucleusRime` in the `repairNucleusWordPositions` stage.

Stress repair keeps its existing trigger: the first nucleus of a primary-marked
syllable whose sound belongs to `stressedNucleusBan`. This includes lexical
monosyllables. Alternatives retain nucleus-only relative weights (`nucleus ?? 1`)
and explicit word-edge eligibility. Edge repair keeps its per-segment trigger,
nucleus-times-position weights, and legacy positional fallback.

Both pools exclude alternatives incompatible with any retained coda segment.
Of the vowels left, both repairs keep those whose whole rime with the retained
coda occurs in the fitted rime tables, so a repair cannot put a long vowel before
/kt/ (#539). If the tables hold none of them, every legal vowel stays eligible.
The tables have no rime for a custom vowel or for /ɜ/, English's second symbol
for "ur", so a repair picks one only when no fitted vowel is legal.
Individual weights must be finite and positive. An invoked repair with an empty
eligible pool or overflowing total weight throws before selection RNG. Untouched
nuclei do not trigger that check. Pool order and the single selection draw,
including singleton pools, are preserved. No coda deletion or new sampler is used.

Final lexical stress can promote another root vowel after affix assembly. For
those existing replacements, compatibility is checked against the retained root
coda that will be spelled, using the root's offset in the assembled word. The
existing assembled-word edge eligibility and the `preview_morphology` stream's draws
are preserved.
Affix-only repairs receive no additional pair constraint. This does not promise
legality of final morphology, vowel alternations, or surface reduction.

The coda of every root syllable is checked against each of its nucleus segments
immediately before `generateWrittenForm`, after copied-back final stress repairs.
Later custom reduction may introduce an excluded pair. Public generation
currently builds one nucleus segment; multi-segment contracts are tested with
hand-built repair inputs.

## Trace

Changed root nucleus repairs include a detached `nucleusReplacement` record:
root-relative coordinates, retained coda, word-edge flags used for selection,
weighting policy, eligible entry count, positive pair exclusions, and total weight.
`unattestedRimeExclusions` counts the legal vowels skipped for their whole rime.
For `repairFinalStressedNuclei`, coordinates are root-relative while edge flags
refer to the assembled word, matching existing selection behavior. Its stage
snapshot uses assembled coordinates; add `lexical.rootSyllableStart` to locate the
corresponding root event. Affix-only repairs have no root replacement record.
Other repair records retain their existing shape.

## Evidence

Historical dependency-control measurements are preserved in the annotated tag
`archive/pr-324-before-main-2026-11-05`. They do not certify current main or a
rebased head. Fresh comparisons and validation results belong in PR #324 and its
archive tag, following [the evidence policy](./experiments.md).
