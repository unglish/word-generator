# Trace guide

The finished word shows that something happened. The trace shows why. Use it before
you say where a sound or a spelling comes from.

```ts
import { generateWord } from "@unglish/word-generator";

const { written, trace } = generateWord({ seed: 42, trace: true });
console.log(written.clean, trace);
```

Tracing takes no random numbers and never changes the word. The fields are described in
`src/core/trace.ts`.

## Which field answers what

| Question | Field |
| --- | --- |
| Which engine and writer made it? | `engine`, and `writer` if the language has a spelling |
| How long was the root meant to be? | `syllableCount` and `targetPhonemeCount`, both without affixes |
| How many consonants was each syllable to have? | `syllablePlans` |
| How many roots were tried? | [`selection`](#the-search-for-a-root) |
| How was the root stressed? | `stress`: the `pattern` drawn and its `probability`, or the fixed `rule` |
| When did a sound change? | `stages`: the syllables before and after each [stage](stage-boundaries.md) |
| Which consonants went missing, or were put in? | [`structural`](#structural-events) |
| Which rule changed a sound? | `repairs`: the `rule`, what was there `before` and `after`, and where |
| Why is it spelled like that? | [`graphemeSelections`](#spelling) |
| Which affixes does it have, and why those? | [`morphology`](#affixes) |
| How do I make the word again? | [`random`](#make-the-word-again) |

Nothing describes the attempts that lost, apart from their sizes. Every other field is
about the root that was used.

## The search for a root

The generator draws up to 20 roots and takes the first with the planned number of
sounds. If none has it, the first of the nearest wins.

- `accepted` says whether the root hit the target.
- `selectedAttempt` is its number, starting at zero.
- `sizes` lists the syllables and sounds of each root drawn, in order. Its length is the
  number of attempts.

If no vowel can carry the stress that an affix puts on a root, the generator looks for
another root with the same plan and affixes. `morphology.stressRedraws` counts those
searches. Each has its own 20 attempts, so after one the first attempt is number 20.

The planned length does not change which spelling wins, and the spelling does not
change which root wins.

## Structural events

| Event | What happened |
| --- | --- |
| `rootEnding` | A long root took everything from its last vowel but one as [one piece](fitted-stress.md#the-end-of-a-long-root). `ending` gives that vowel, coda, onset, vowel and coda. |
| `boundaryDrop` | A coda lost its last sound before the next onset. `reason` says why. |
| `onsetNeighborRedraw` | The onset after it was drawn again to suit its new neighbor. |
| `vowelHiatusFallback` | A consonant went between two vowels that the plan did not put together. |
| `aspirationDecision` | A voiceless stop that starts a syllable got a puff of air, or not. `rule` names the chance that counted. |

The reasons for a `boundaryDrop`:

- `equal-sonority`: the two sounds are equally open. Likely, but not certain.
- `rising-coda`: the coda opens toward the next onset. Less likely.
- `illegal-join`: the two can't meet.
- `medial-coda`: dictionary roots rarely have [this cluster there](phoneme-edge-contexts.md#medial-coda-drops).

A sound that one of the `boundaryRules` bans shows up in `repairs` instead, as
`repairClusters`.

To follow a root's coda, compare the `after` of `engineDraws`, where the sounds were
drawn, with the `after` of `generateSyllables`, where syllables were joined. Then look at
`repairs` and at the affixes. A suffix can add a last consonant to a root without one.

## Spelling

`graphemeSelections` has one entry for each sound of the root, or of the whole word with
direct spelling.

- `emitted` holds the letters it got. A letter group can spell two sounds, like the x of
  *box*. It stands at the first, and the second has no letters.
- `weights` lists the letter groups it could have had, with their chances given the
  letters already written. `roll` is the random number that decided.

The letters that an affix changes are in `morphology.parts`.

## Affixes

`morphology` is there unless you switch it off.

- `template` is `bare`, `prefixed`, `suffixed` or `both`.
- `prefix`, `suffix` and `secondSuffix` name the affixes the word has, as the config
  writes them.
- `hostRedraws` lists affixes that [the root could not host](morphological-hiatus.md#which-roots-take-an-affix),
  and what took their place. A `compatibleCount` of 0 means that nothing fitted, so the
  planned one stayed.
- `suffixChoice` shows how the root's [length and ending](fitted-suffixes.md) changed the
  suffix.
- `parts` is the finished spelling as prefix, root and suffixes. Its texts join to
  `written.clean`. An affix's own form, such as *im-* for *in-*, shows here. Direct
  spelling has no parts.

## Make the word again

`random.key` holds the word's key as 16 hex digits. Give its two halves back as the two
numbers that a word takes from `rand`:

```ts
import { generateWord } from "@unglish/word-generator";

function fromKey(key: string) {
  const halves = [key.slice(0, 8), key.slice(8)].map((half) => parseInt(half, 16) / 2 ** 32);
  return generateWord({ rand: () => halves.shift() ?? 0, trace: true });
}
```

Use the same version, config and options. See [random streams](stage-random-streams.md).

## Report a cause

1. Find the pattern with an [analyzer](corpus-diagnostics.md), and take a large sample.
2. Trace words that have it, and put each in one group: drawn that way, spelled that way,
   changed by a join, changed by a repair, made by an affix, or mixed.
3. Fix the largest group at its cause ([tuning](../TUNING.md#4-fix-the-cause)).
4. In the pull request, give the counts before and after, the share of each group, and at
   least one trace.
