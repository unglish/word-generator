# Fitted stress

English draws a root's stress from counts fitted to the dictionary
([#640](https://github.com/unglish/word-generator/issues/640), steps ST1,
ST3 and ST4). One draw sets the level of every syllable at once: primary, secondary or
unstressed. English runs no ranked constraints, no secondary draw and no
rhythmic pass. A config that names rule-based stress gets those rules.

The default engine, `joint-rime-onset`, draws the pattern from the root's
shape plan before it picks any sound. The [planned stress](#planned-before-sounds)
guides vowel selection. In an unstressed final syllable it also guides the
choice of a single onset consonant. If /ə/ separates two single consonants
there, the first helps predict the second. The other engines
pick a root's sounds first, and the stress stage draws the pattern from them
([The draw](#the-draw)).

## Use it in a config

`stress` holds either a table and the nucleus bans, or the rule-based
`primary`, `secondary` and `rhythmic` rules. `validateConfig` rejects a config
that names both. It also rejects a table that has no pattern for a root length
the config can generate, so a draw never meets a length it cannot stress.

This config keeps English's table and lets /ɚ/ carry secondary stress:

```ts
import { createGenerator, englishConfig } from "@unglish/word-generator";

const { stress } = englishConfig.pronunciation;
if (stress.fitted === undefined) throw new Error("English stress is fitted");

const generator = createGenerator({
  ...englishConfig,
  pronunciation: {
    ...englishConfig.pronunciation,
    stress: {
      fitted: stress.fitted,
      nucleus: { ...stress.nucleus, secondaryStressBan: ["ə"] },
    },
  },
});
```

A table fitted from another lexicon has the shape described under
[Table](#table). Pass its parsed JSON as `fitted`. `validateConfig` checks it.

With `trace: true`, `trace.fittedStress` records the pattern the root drew and
the probability the draw gave it. `planned: true` marks a pattern drawn from
the shape plan, and its probability is then that draw's. A one-syllable root
and a config with rule-based stress have no `fittedStress`.

## Regenerate the table

```sh
npm run fit:stress-table -- --source "$CMU_SOURCE" --phase-one "$ROOT_JSON"
```

The inputs are the ones the [writer alignment](cmu-writer-alignment.md) takes.
The command runs the aligner once and overwrites
`src/core/data/fitted-stress-v1.json` (`--out` writes it elsewhere). Two runs
on the same commit give byte-identical files. Rerun it whenever the aligner or
a rule that leaves roots out changes.

The table records where it came from in `source`: the aligner version, the
SHA-256 of the aligned corpus, the input pins, and how many roots each rule
below left out.

## Roots fitted

The table is fitted from the aligned roots the
[fitted writers](fitted-writer.md#roots-left-out) use. Each root is one vote.
Under `writer-alignment-v2`, of 20,848 aligned roots:

| Left out | Roots | Why |
| --- | ---: | --- |
| Left out of every fitted table | 97 | Letter names and pairs that spell a vowel with no vowel letter |
| One syllable | 3,515 | A one-syllable root has one pattern |
| No primary stress | 9 | CMU marks none (`tonsil`, `rehab`) |
| Several primary stresses | 218 | CMU marks two or more (`archbishop`, `alongside`) |

That leaves 17,009 roots. A generated root always has exactly one primary, so
a root with none or with two would teach a pattern the generator cannot
produce.

## Table

A table requires `patterns` and `nuclei`. It can also include
`finalSingleOnsets`, `finalOnsetsByContext` and `finalSchwaCodas` independently.
English's file also records `version` and `source`. Here is an excerpt.

```json
{
  "patterns": {
    "2": { "PU": 4234, "PS": 1923, "UP": 1153, "SP": 134 },
    "3": { "PUU": 1575, "UPU": 1497, "PUS": 1256 }
  },
  "nuclei": {
    "initial": { "aɪ": { "open": [442, 157, 148], "closed": [105, 4, 0] } },
    "medial": { "ə": { "open": [0, 0, 4318], "closed": [0, 0, 480] } },
    "final": { "ɚ": { "open": [16, 10, 1295], "closed": [50, 72, 231] } }
  },
  "finalSingleOnsets": { "h": [24, 151, 14], "w": [21, 143, 57] },
  "finalOnsetsByContext": { "eɪ": { "ʃ": [3, 680, 4] } },
  "finalSchwaCodas": { "ʃ": { "l": 61, "n": 992, "p": 2, "s": 59, "z": 2 } }
}
```

- **`patterns`.** Keyed by syllable count, then by pattern: one letter per
  syllable, `P` primary, `S` secondary, `U` unstressed. Each value is how many
  fitted roots have that pattern. A pattern has exactly one `P`. English has
  patterns for 2 to 8 syllables: four for two syllables and 38 for five.
- **`nuclei`.** Keyed by position (`initial`, `medial` for any syllable
  between, `final`), then by nucleus, its sounds joined by one space. Under
  `open` and `closed`, whether a coda closes the syllable, three counts:
  fitted syllables with primary, secondary and no stress. Either may be left
  out.
- **`finalSingleOnsets`** counts final syllables with exactly one onset phone,
  keyed by that phone, in the same primary, secondary, unstressed order.
  An affricate such as /tʃ/ counts as one phone. A cluster like /tw/ contributes
  no count to /w/. Omitting the field skips the stress multiplier.
- **`finalOnsetsByContext`** counts unstressed final syllables with one onset
  phone. The outer key is the last sound of the preceding syllable, the inner
  key is the onset. Each triple counts endings with no coda, one coda phone
  and two or more coda phones, in that order. English has 9,422 such syllables.
  Omitting the field skips the adjustment for coda length.
- **`finalSchwaCodas`** counts unstressed root-final syllables with exactly
  one consonant on each side of /ə/. The outer key is the onset sound and
  the inner key is the coda sound. For instance, the entry for `ʃ` then
  `n` counts /ʃən/. Omitting this field preserves the original coda weights.

Every count is a whole number, and each pattern counts at least one root. A
table needs patterns for each root length from 2 to 7, and for any longer
length the config's syllable weights can draw. The table holds counts only.
The draw computes every rate from them.

## The draw

This is the draw from the sounds, which `sound-first` and `legacy-weighted`
make. For a root of two or more syllables the stage weighs each pattern of
that length and draws one:

```
weight(pattern) = roots(pattern) × factor(level 1, syllable 1) × … × factor(level n, syllable n)

factor(level, syllable) = ((count + m × share) / (seen + m)) / share
```

- `count` is the number of fitted syllables in the syllable's position, with
  its nucleus and its closure, that carry `level`.
- `seen` is the same number summed over the three levels.
- `share` is the share of all fitted syllables in that position that carry
  `level`.
- `m` is 1.

`roots(pattern)` says how common the pattern is. Each factor says how much more
or less often this vowel carries this level than a syllable in its position
does on average. A vowel the dictionary never has there gives every level a
factor of 1, so the rest of the root decides. With `m` at 1, a vowel seen once
lands halfway between no evidence and its one example.

The draw takes one number from `assign_stress`. A one-syllable root takes the
primary and draws nothing. The draw orders the patterns itself, most frequent
first and ties by pattern, so key order in the JSON changes no word.

## Planned before sounds

`joint-rime-onset` draws the pattern before any sound, from the shape plan of
a root of two or more syllables. The plan fixes how many syllables the root
has and whether a coda closes each one. Each pattern of that length is
weighed and one drawn:

```
weight(pattern) = roots(pattern) × share(level 1, syllable 1) × … × share(level n, syllable n)

share(level, syllable) = (closed + 0.5) / (all + 1)
```

- `all` is the number of fitted syllables in the syllable's position that
  carry `level`, summed over every nucleus and both closures.
- `closed` is the part of `all` whose closure is the plan's for this
  syllable: closed when the plan gives it a coda, open when not.

The draw takes one number from `assign_stress`, before the engine draws any
sound from `select_segments`.

### Consonants in unstressed endings

When the plan ends in `U` and calls for one onset phone in that syllable,
the engine adjusts the onset weights for the previous sound. It gives more
weight to consonants that often start unstressed endings and less to those
that usually start stressed ones. The same adjustment applies if trimming
the preceding coda forces a new onset draw.

Within `finalSingleOnsets`, let `share` be the fraction of all counts that
are unstressed. For each phone, `seen` sums its three counts and `weak`
is its unstressed count.

```
rate = (weak + 10 × share) / (seen + 10)
multiplier = (rate / share) ^ (2 / 3)
```

The ten added observations at the overall rate keep sparse evidence from
ruling out a sound. The exponent softens the adjustment to keep overall
root sound frequencies close to the reference. A missing phone keeps its
original weight. With no variation in stress, the entire adjustment is
skipped.

Next, the engine looks up `finalOnsetsByContext` using the preceding sound
and the planned coda length. After /eɪ/, for instance, /ʃ/ begins just three
unstressed open endings in the fitted roots, but 680 endings with one coda
phone, as in *station*. The engine blends the counts for the available
single onsets with 32 observations at their stress-adjusted probabilities.
If `n` is the sum of those counts, the probability for each onset is

```
probability = (count + 32 × stressAdjustedProbability) / (n + 32)
```

With no matching counts or only a position-based fallback row, the
stress-adjusted probabilities stand. If a coda trim forces a redraw, the
engine looks up the new preceding sound using the same planned coda length.

The sampler applies both adjustments in one draw. It keeps the overlapping
part of each choice's original random interval and moves only the remaining
portions to other phones. The order of legal fallbacks stays the same.

### Vowels and codas

The engine then draws each nucleus from the stress-keyed onset-conditioned
tables (`e2-engine-tables-v2.json`, rebuilt via `npm run fit:engine-tables`
with distinct-root weighting and primary-only monosyllables `mono:P`),
multiplied by how much more often the planned closure occurs for that vowel at
that level:

```
multiplier(vowel) = P(vowel | position, closure, level) / P(vowel | position, level)
```

Using the `(position, level)` stress-keyed base with a closure-given-stress
multiplier preserves custom `FittedStressTable` overrides without double-counting
stress. For both polysyllables and `mono:P`, the denominator uses the exact onset
backoff-depth marginal `(1 - λ) · P_raw + λ · P_add64` matching the onset
class-backoff model, floored at `1e-4` so a planned level makes an unattested
vowel rare without ruling it out, and any supported vowel with positive
`byNucleusProbability` absent from that stress bucket is introduced from the
smoothed marginal floor. When stress-keyed rows are absent for a `(position,
level)` bucket (after checking `position:P` for `S`), `createNucleusSampler` falls
back per bucket to the position-only onset table multiplied by `P(vowel | level,
position, closure) / P(vowel | position, closure)`. The multipliers are cached
once per generator.

For one-syllable roots (`pos === "mono"`), both `joint-rime-onset` and
`sound-first` condition on primary stress (`"P"`) and planned closure, drawing
from `mono:P` multiplied by `P(vowel | mono:P, closure) / P(vowel | mono:P)`
derived from `rimeByPosStress["mono:P"]`. English also sets
`CODA_ZERO_WEIGHT_MID_WORD = 18000` (`src/config/weights.ts`) so medial
open-syllable rates stay aligned with the fitted tables.

When picking a coda, `prepareRimes` tries `(position, stress)` rows in
`rimeByPosStress` first, then `position:P` (when secondary-stressed), then
position-only `rimeByPos`, and tries non-empty same-vowel fitted rimes across
those sources before falling back to vowel-blind audited or legal codas
([#621](https://github.com/unglish/word-generator/issues/621)).

For an unstressed final syllable with a one-phone onset, /ə/ and a planned
one-phone coda, the engine uses the onset to refine the coda draw. For
example, /ʃ/ favors /n/ as in *motion*, while /b/ favors /l/ as in *table*.
This happens during `engineDraws`, before boundary adjustments or spelling.

The engine counts only legal one-phone codas available for this draw. It
blends the observed counts with 32 observations at the original rime
probabilities. Let `n` be the sum of the observed counts for this onset.

```
P(coda) = (count(onset, coda) + 32 × originalProbability(coda)) / (n + 32)
```

This keeps unseen legal choices available. Missing evidence and fallbacks
to another coda length leave the distribution alone. The sampler applies
the existing repetition penalty to both the original and blended weights
before redistributing intervals as in the onset draw. That keeps each
seed on its original coda whenever possible and uses no extra random number.

The stress stage applies the planned pattern and draws nothing. No structural
repair adds or removes a syllable, so the root always has the plan's length;
a root that did not would stop the word with an error.

## What the draw leaves to later stages

The draw applies no ban. `post_stress_repair` enforces the stressed-nucleus
ban and the secondary-stress ban in `stress.nucleus`.

- In the table /ə/ is never primary or secondary, so its factor for those
  levels is close to zero and the repair that replaces a stressed schwa seldom
  runs.
- English bans secondary stress on /ɚ/. The dictionary has it on 177 of 3,946
  fitted /ɚ/ syllables (`network`, `framework`), so the draw sometimes puts it
  there and the repair removes it.

English's edge alternations `unstressedRootNuclei.initial` and `.final` are
empty. The draw already gives each vowel the stress the dictionary gives it,
so a list that turns an unstressed full vowel at a root's edge into a weak one
would push full vowels below the dictionary's rate. The coda-conditioned
`finalByCoda` list still applies.

## Known limit

`sound-first` and `legacy-weighted` pick vowels without knowing the stress.
They make more roots than the dictionary does whose first vowel is a schwa,
such as /ə/ then a full vowel, and those roots must take stress on the last
syllable. So two-syllable roots, and roots ending in /ɚ/, are end-stressed
more often than in the dictionary. Given the vowels, the draw matches the
dictionary. `joint-rime-onset` plans the stress first, so it does not have
this fault.

The planned draw sees only whether a syllable is closed, not which vowel it
will get. The vowel then follows the level, so a vowel that the dictionary
seldom gives a level can still land there when the onset or the repetition
penalty leaves little else.
