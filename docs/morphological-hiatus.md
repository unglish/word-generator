# Preserve vowel adjacency at affix boundaries

The default English morphology policy keeps both vowels when an affix meets a
vowel-initial or vowel-final root. Previously it inserted /h/ into the phoneme
sequence. Affix letters are fixed and the root writer sees only the root's
phonemes, so that /h/ was pronounced but never spelled: `showing` came out as
/ˈʃəʊ.həŋ/. It is now /ˈʃəʊ.ɪŋ/, with the same spelling (since #475 the `-ing`
vowel no longer reduces to /ə/ before /ŋ/).

This change concerns phonemic representation at prefix/root and root/suffix
boundaries. Vowel pairs inside roots are planned separately; see
[root vowel pairs](./cmu-root-reference.md#root-vowel-pairs). Davidson & Erker's
[2014 acoustic study](https://blogs.bu.edu/danerker/files/2020/10/Davidson-Erker-2014_Case-against-hiatus-resolution_Language.pdf)
distinguishes within-word vowel sequences from lexical glides and word-boundary
realizations. That evidence supports avoiding universal consonant insertion;
it does not establish an optimal hiatus frequency for generated words. Phonetic
transitions, glottalization, and dialect-specific linking need their own explicit
realization policies rather than a universal lexical /h/.

## Configuration and trace

`englishConfig.morphology.boundaryPolicy` sets both
`enablePrefixRootFallback` and `enableRootSuffixFallback` to `false`.
Custom configurations can still explicitly enable either fallback and configure
its weighted consonants. Omitting these optional flags retains the legacy `true`
behavior. Enabled fallback insertion still affects phones only; it does not add
a written grapheme. Affixes' lexical consonants remain intact.

The additive `morphHiatusDecision` structural event records each eligible vowel
boundary's type, assembled syllable coordinates, boundary-time nuclei, effective
fallback flag, and outcome: `preserved`, `inserted`, or `no-bridge-candidate`.
Existing `morphPrefixHiatusFallback` and `morphSuffixHiatusFallback` events retain
their insertion-only meaning. Tracing consumes no random numbers.

Decisions are recorded when the planned affixes are assembled onto each root
attempt, before final stress repair and pronunciation (see
[`lexical-realization.md`](./lexical-realization.md)). Recorded nuclei can still
change later through stressed-nucleus repair or vowel reduction. A preserved
boundary keeps an empty left coda and right onset, with both nuclei present.
Historical traces without decision events have unknown opportunity counts, even
when their existing events show that insertion occurred.

When a custom policy enables insertion, the bridge draw comes from the
attempt's `preview_morphology` stream (see
[`stage-random-streams.md`](./stage-random-streams.md)), so it never shifts root
selection directly. Disabling it removes that draw, which reshuffles later
look-ahead choices in the same attempt but no other stage's draws. A changed
look-ahead can still change which attempt is selected, and with it the
finishing stages' streams.

## Affix host conditions

Keeping both vowels is right for native suffixes (*showing*, *agreed*), but
English rarely joins a Latinate vowel-initial suffix to a root that ends in an
open vowel: there is no *sofa-ous* or *-ity* after open /ə/ (#462). An affix's
optional `hostCondition` lists conditions on the root syllable at the join,
the final syllable for a suffix and the first for a prefix. Each condition
names at least one of `stress`, `nucleus` or `coda`, as a
`BoundarySyllableCondition` does, and the root must meet one of them.

English puts `[{ coda: {} }, { nucleus: { sounds: ["ɚ"] } }]` on `-ous`,
`-ive`, `-al`, `-ity`, `-ist`, `-ize`, `-ism`, `-ary`, `-ory`, `-ery`, `-ian`,
`-ial`, `-ation`, `-ition` and `-ution`. These take a closed root syllable or
a final /ɚ/ (*famous*, *military*). Native vowel-initial suffixes (`-ing`,
`-ed`, `-er`, `-est`, `-able`) have no host condition.

Bare `-tion` follows /k/ or /p/ (*action*, *option*) and bare /ʃən/ spelled
`-sion` follows /n/ or /l/ (*tension*, *compulsion*). These stress
the preceding syllable. The linked forms use `stressEffect` set to
`primary-no-clash`. It stresses the first suffix syllable (/eɪ/, /ɪ/ or /u/),
demotes an earlier primary stress to secondary and clears stress on the
immediately preceding syllable. This models the common pattern in the
[ordinary CMU reference](../data/cmu/ordinary/README.md). Of 823 spellings
ending in `-ation`, `-ition` or `-ution`, 771 end in stress pattern 0–1–0.
The linked forms split their weight by spelling count (731, 61 and 31).
English reserves 90% of the original `-tion` weight for trying a bare join
first because eligible /k/ and /p/ hosts are scarce. The rest goes directly
to linked forms. The initial combined weight stays at 14 plus 5 for `-sion`.

The word plan still draws its affixes before the root, on the
`plan_morphology` stream. On each root attempt, before boundary nucleus repair
and affix assembly, an affix whose condition the root fails is redrawn by
weight from the affixes in the same pool that the root meets and that have a
positive weight. If the rejected affix has a `hostGroup`, compatible members
of that group take priority. English groups the five endings above so a root
that cannot take bare `-tion` can still take `-ation`. If no member fits, the
whole compatible pool remains available. The redraw comes from the attempt's `preview_morphology`
stream. It takes no draw when the root fits the planned affix or when only
one affix fits, so roots that fit and bare words keep their words and draws.
When no affix fits, the planned affix is kept. The redrawn affix's own
boundary rules then apply, such as the open-final repairs on `-ed`, `-ing`
and `-able`.

`MorphologyTrace.hostRedraws` records each affix the root failed: its
`boundary`, the `planned` and `selected` spellings, the `compatibleCount` of
fitting affixes after group preference, and an `outcome` of `redrawn` or `fallback`. The trace's
`prefix`, `suffix` and `syllableReduction` then describe the attached affixes.

## Evidence

With the default policy, affixed words carry no morphology bridge. The only
structural change from inserting bridges is the deleted /h/ onset; other output
movement comes from look-ahead resampling after the bridge draw is removed.

The comparison against post-#309/#310 main (including the draw-parity control),
the original pre-#309 comparison, and its preregistered probe are kept at tag
`archive/evidence-pre-cleanup`:

```sh
git fetch origin tag archive/evidence-pre-cleanup
git show archive/evidence-pre-cleanup:evaluation/quality/experiments/morphological-hiatus-rebased/README.md
git show archive/evidence-pre-cleanup:evaluation/experiments/morphological-hiatus/comparison.md
git show archive/evidence-pre-cleanup:evaluation/quality/probes/morphological-hiatus/README.md
```

Improved human wordlikeness and reading agreement require separate blinded
evidence. Neither zero observed bridge insertions nor a lower corpus distance
establishes those outcomes.
