# Random streams

Each stage of a word draws from a random stream of its own. A change to how one stage
draws leaves every other stage's draws alone. So when you compare two versions seed by
seed, you see the change itself and not a reshuffle of every later choice. The code is in
`src/core/stage-streams.ts`.

## The key of a word

The caller's stream is `options.rand`, or one seeded from `options.seed`, or
`Math.random`. Each word takes exactly two numbers from it, whatever the config and the
options. Each becomes a 32-bit number, and the pair is the word's key. A number outside
[0, 1) throws a `RangeError`.

So `rand` picks the word. It makes no single choice: a `rand` that always gives 0 gives
the same word each time, not the first option everywhere. Two 32-bit numbers keep repeated
keys out of large batches. With one, a million words would repeat about a hundred keys.

## The stream of a stage

A stage's stream is Mulberry32, seeded with

```
seed = fold(fold(fold(fold(0x811c9dc5, fnv1a(stage)), index), hi), lo)
fold(h, x) = fmix32((h ^ x) + 0x9e3779b9)
```

`fmix32` is MurmurHash3's 32-bit finaliser and `fnv1a` is 32-bit FNV-1a over the stage's
name. `index` is 0 for a stage that runs once for the word, and the attempt plus one for a
stage that runs for each root. The key goes in last. Folded first, it would be squeezed to
32 bits that every stream shares, and two keys that met there would give two identical
words.

| Stage | Runs for | What it draws |
| --- | --- | --- |
| `set_constraints` | the word | The root's size, its outer cluster lengths and its touching vowels |
| `plan_morphology` | the word | The template, the affixes, and the number that decides how the root changes the suffix |
| `plan_second_suffix` | the word | The number that decides on a [second suffix](second-suffixes.md) |
| `plan_shape` | each root | Each syllable's onset and coda length |
| `assign_stress` | each root | The [stress pattern](fitted-stress.md), for roots of two syllables or more |
| `select_segments` | each root | The sounds, and onsets drawn again after a join changed |
| `adjust_boundary` | each root | Whether a coda loses a sound before the next onset |
| `repair_vowel_hiatus` | each root | The consonant between two vowels |
| `post_stress_repair` | each root | Vowels that replace ones that can't stay |
| `preview_morphology` | the chosen root | Affixes in place of ones the root can't host, and vowels that the affixes change |
| `spell` | the chosen root | The letters |
| `render_pronunciation` | the chosen root | Puffs of air and weak vowels |

A word whose plan comes out bare is the word that `morphology: false` gives, because the
affix plan has a stream of its own.

Streams are windows on one cycle of 2³² states, and two of them can overlap. Seeds far
apart keep words' keys distinct. They don't make the words' streams independent.

## Reading an opening again

English reads a stressed first *e* before a "k" as in *echo*, not as "ih"
(`pronunciation.stressedRootOpening`). The generator spells the root, swaps the vowel, and
spells it again with the same `spell` numbers. It keeps the new vowel only if every letter
stays the same. This takes no numbers of its own. The trace records it as
`readStressedOpening`. It applies to bare roots of two syllables that hit their planned
length.

## Keep it stable

- `STAGE_STREAM_SCHEME`, which the trace records as `random.scheme`, names the derivation
  above. Change it when the derivation changes, since every word then changes.
- A new, renamed or removed stage changes only its own draws. It needs no new scheme, just
  a row in `src/core/stage-streams.test.ts`, which pins the seed of every stream.
