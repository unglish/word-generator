# @unglish/word-generator

Generate English-like nonce words, or the words of a language you make up.

## Install

```bash
npm install @unglish/word-generator
```

## Quick start

```ts
import { generateWord, generateWords } from "@unglish/word-generator";

const one = generateWord();
console.log(one.written.clean);

const same = generateWord({ seed: 42 });
console.log(same.written.clean, same.pronunciation);

const batch = generateWords(5, { seed: 42 });
console.log(batch.map((word) => word.written.clean));
```

The same version, config, options and seed always give the same word. A seeded
batch gives different words, the same ones each time.

| Option | What it does |
| --- | --- |
| `seed` | A whole number that picks the word or the batch. |
| `rand` | Your own random stream, in place of `seed`. See [random numbers](#random-numbers). |
| `syllableCount` | How many syllables the root has, from 1 to 7. |
| `morphology` | Set to `false` for bare roots, without prefixes and suffixes. |
| `trace` | Set to `true` to record how the word was made in `word.trace`. |

| Part of a word | What it holds |
| --- | --- |
| `written.clean` | The spelling. |
| `written.hyphenated` | The same with a soft hyphen (`&shy;`) between the syllables of a bare root. |
| `pronunciation` | The IPA. |
| `syllables` | The spoken sounds, by syllable. They are yours to change. |
| `lexical` | The sounds [before weak vowels and puffs of air](./docs/lexical-realization.md), and the bare root. |

`syllableCount` counts the root alone. A one-syllable root with *-ing* has two
syllables, and *un-* and *-ness* can make it three.

### British English

The package makes American English unless you give it another config. The British
one has an entry point of its own, so its tables load only when you import them.

```ts
import { createGenerator } from "@unglish/word-generator";
import { britishEnglishConfig } from "@unglish/word-generator/british-english";

const { generateWord, generateWords } = createGenerator(britishEnglishConfig);
```

[British English](./docs/british-english.md) shows what differs.

### Large batches in Node

`@unglish/word-generator/parallel` makes batches on worker threads. The words are
the ones `generateWords` gives for the same seed.

```ts
import { createWordPool } from "@unglish/word-generator/parallel";

const pool = createWordPool();
const words = await pool.generateWords(50_000, { seed: 42 });
const compact = await pool.generateCompact(50_000, { seed: 42 }); // { clean, hyphenated, pronunciation }
const strings = await pool.generateStrings(50_000, { seed: 42 }); // spellings only
await pool.close();
```

- `generateWordsParallel`, `generateCompactWordsParallel` and
  `generateWordStringsParallel` do the same for American English on one shared
  pool. `closeWordPool` closes it.
- `createWordPool({ config, workers })` takes another language and a number of
  workers. The default is one for each processor, and 8 at most.
- The calling thread makes batches of up to 50 words itself.
- Workers start when they are needed and stop after a minute without work. They
  never keep your program running.
- Ask for strings or compact words if you need no more. Whole words, and above all
  traced ones, take longer to send between threads.

## Random numbers

```ts
import { createSeededRng, generateWord } from "@unglish/word-generator";

const rand = createSeededRng(42);
const a = generateWord({ rand });
const b = generateWord({ rand });
```

Each word takes exactly two numbers from `rand` as its key. Every stage of the
word then draws from [its own stream](./docs/stage-random-streams.md), which
follows from that key.

## Your own language

Import from `@unglish/word-generator/core` to build a language without loading any
English. [Tamiku](./examples/tamiku.mts) is a complete one in about 50 lines: each
syllable is a consonant and a vowel, /ti/ is forbidden, and stress falls on the last
syllable but one. After building the package, run `node examples/tamiku.mts` with
Node 24. It prints `lamupaki la.muˈpa.ki`.

A config is plain data. `src/config/language.ts` describes every field.

| Section | What it holds |
| --- | --- |
| `phonology` | The sounds, how many consonants a cluster can have, and which sounds can stand together. |
| `root` | How roots are drawn and stressed. |
| `rootLengths` | How common roots are with this many sounds and, inside that, this many syllables. |
| `morphology` | Prefixes and suffixes. Leave it out for a language without them. |
| `pronunciation` | Puffs of air, weak vowels and dropped sounds. Leave it out to say words as they are stored. |
| `spelling` | How sounds are written. Leave it out for pronunciation alone. Both written strings are then empty. |

There are no on and off switches. Leave a setting out and nothing happens for it.

TypeScript checks a config. Nothing checks it again when the program runs, so a
mistake that the types cannot see, such as a sound with no spelling, throws when a
generator first needs it. Treat a config as read-only once a generator uses it.

### Two ways to draw roots

- `root.engine: "phonotactics"` draws from the weights of your sounds and from your
  rules. Set `stress` to `"first"`, `"last"`, `"penultimate"` or `"none"`. If it gets
  stuck it goes back to an earlier sound, and it throws if no root is possible.
- `root.engine: "joint-rime-onset"` draws from counts of a dictionary's roots, as
  English does. It needs all of those counts: `fittedRoots`,
  [`fittedStress`](./docs/fitted-stress.md), and the cluster lengths.

Both follow the same `phonology`:

- `clusterLimits` sets the longest onset and coda. Its `attestedOnsets` and
  `attestedCodas` list the clusters of two or more sounds that are allowed.
- `sonority` orders the sounds of a cluster, and of a join between two syllables, by
  how open they are. Without it, only your lists and bans count.
- `boundaryRules` say which sounds may meet where one syllable ends and the next
  begins. The coda loses the sounds that a rule bans.
- `codaConstraints`, `checkedVowels`, `bannedWordFinalCodas` and `stressBans` keep
  sounds out of places where the language never has them. See
  [rimes and joins](./docs/root-rime-compatibility.md).

### Vowel harmony

In some languages, such as Finnish, certain vowels never share a root. With the
`phonotactics` engine you can list them as groups in `root.vowelHarmony`:

```ts
const vowelHarmony = { groups: [["a", "o", "u"], ["æ", "ø", "y"]] };
```

A root takes its vowels from one group. Vowels in no group go with any of them.
Counterparts share a position, so a suffix listed as /næ/ becomes /na/ after a root
with /a/, /o/ or /u/. After a root with no grouped vowel, the suffix keeps its vowels
and decides the word's group. Prefixes never change. List all of a suffix's vowels
from one group.

The rule covers one contrast, so it can't also match lip rounding as Turkish does.
Use direct spelling with it, because fitted spelling gives each suffix fixed letters.
[Tyvelä](./examples/tyvela.mts) is a small language with this rule.

### Spelling

`writer: "direct"` writes each sound one way. A spelling can be several letters in any
script.

```ts
const spelling = {
  writer: "direct",
  mapping: { k: "kh", a: "a", m: "m", u: "u" },
} as const;
```

It spells the whole word by its sounds, affixes included, and ignores how the affixes
are `written`.

`writer: "fitted-pair-trigram"` spells a root the way a dictionary's roots spell their
sounds, and then attaches the affixes' own spellings. It needs `fittedSpellings`. Give
a sound that no dictionary root has a spelling in `fallbackSpellings`. See
[fitted spelling](./docs/fitted-writer.md).

### Changing English

Spread `englishConfig` and replace the part you want. This bans a final /ns/:

```ts
import { createGenerator, englishConfig } from "@unglish/word-generator";

const { phonology } = englishConfig;
const generator = createGenerator({
  ...englishConfig,
  phonology: {
    ...phonology,
    bannedWordFinalCodas: [...(phonology.bannedWordFinalCodas ?? []), ["n", "s"]],
  },
});
```

This bans /st/ and /str/ at the start of a syllable:

```ts
import { createGenerator, englishConfig } from "@unglish/word-generator";

const { phonology } = englishConfig;
const { attestedOnsets = [] } = phonology.clusterLimits;
const generator = createGenerator({
  ...englishConfig,
  phonology: {
    ...phonology,
    clusterLimits: {
      ...phonology.clusterLimits,
      attestedOnsets: attestedOnsets.filter(([first, second]) => first !== "s" || second !== "t"),
    },
  },
});
```

And this gives every voiceless stop at the start of a word a puff of air, and no other:

```ts
import { createGenerator, englishConfig } from "@unglish/word-generator";

const generator = createGenerator({
  ...englishConfig,
  pronunciation: {
    ...englishConfig.pronunciation,
    aspiration: { wordInitial: 100, afterS: 0, stressed: 0, postStressed: 0, otherwise: 0 },
  },
});
```

If you add a sound to English, it also needs an entry in `spelling.fallbackSpellings`.

### Affixes

An affix has the sounds it adds, its spelling, how common it is and what it does to
stress:

```ts
import type { Affix } from "@unglish/word-generator/core";

const suffix: Affix = {
  written: "ity",
  sounds: [
    { onset: [], nucleus: ["ɪ"], coda: [] },
    { onset: ["t"], nucleus: ["i:"], coda: [] },
  ],
  stressEffect: { kind: "attract-preceding" },
  frequency: 3,
};
```

- Use `sounds: { consonants: ["z"] }` for an affix that only adds consonants to the
  root's edge, like the -s of *dogs*.
- `stressEffect` can leave the stress alone, pull it to the syllable before the suffix,
  or put it on the affix. `SyllableWeight` lets a suffix pass over a light syllable, as
  in *personal* but *parental*.
- `allomorphs` are other forms of the affix. The first that fits the root wins.
- `hostCondition` limits which roots take the affix. A root that can't host it gets
  another of its `hostGroup` first, and then any that fits. See
  [affixes and vowels](./docs/morphological-hiatus.md).
- `soundRules` change the root, as *opaque* becomes *opacity*. `boundaryTransforms`
  change its spelling, as *happy* becomes *happiness*.
- `openFinalNucleusReplacements` swap an open vowel that ends the root.

English picks a suffix [to suit the root](./docs/fitted-suffixes.md), and about 4% of
American words take [a second one](./docs/second-suffixes.md), as in *painters*.

## See how a word was made

Look at the trace, not only at the spelling, to find out where a sound or a letter
came from.

```ts
import { generateWord } from "@unglish/word-generator";

const { written, trace } = generateWord({ seed: 42, trace: true });
console.log(written.clean);
console.log(trace?.syllablePlans); // how many consonants each syllable was to have
console.log(trace?.stages.map(({ name }) => name)); // the sounds before and after each stage
console.log(trace?.graphemeSelections); // the letters that each sound could get, and got
console.log(trace?.morphology?.parts); // the finished spelling, affix by affix
```

[The trace guide](./docs/word-trace-diagnostics.md) explains every field.

## Move from an earlier version

The [changelog](./CHANGELOG.md#simpler-config-and-engine) lists what each old setting,
export and trace field is called now.

## Development

```bash
npm run check   # lint, types and tests: run it before you push
npm run dev
```

- [Contributing](./CONTRIBUTING.md): the workflow, the checks and how to write tests
- [Agents](./agents.md): the rules that code changes must keep
- [Tuning](./TUNING.md): how to find and fix a sound or spelling that is too common
- [Docs](./docs/README.md): everything else, including the
  [quality baselines](./docs/quality-baselines.md)

The separate `review.html` page collects anonymous ratings of how English the
spellings look. See its [setup and export guide](./docs/human-review.md).
