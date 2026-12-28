# Pronunciation config migration

## Current shape

Choose a rule or a fitted table under `phonology.stress`. All settings in `pronunciation` are optional.

```ts
interface PronunciationConfig {
  rootRepetition?: { minimumNucleusSyllables?: number; tripleReductionMultiplier?: number };
  aspiration?: AspirationRules | { enabled: false };
  vowelReduction?: VowelReductionConfig;
  stressedRootOpening?: {
    letter: string;
    following: string;
    source: string;
    target: string;
  };
  prevocalicOnly?: readonly string[];
}
```

Omit `aspiration` or set it to `{ enabled: false }` to skip aspiration without
drawing random numbers. English supplies its own selectors and probabilities.
To enable aspiration, provide targets, rules and a fallback probability.

The generator applies aspiration, then vowel reduction, then
`prevocalicOnly`, which drops each listed sound from the end of a syllable
unless a vowel follows it. Vowel reduction still sees the dropped sound.

## Stress schema

Both root engines accept a single stress rule. For example, set
`phonology.stress` to `{ rule: "penultimate" }` to stress the second-to-last
syllable. Replace the whole stress setting if you start from an English config.
The generator rejects a setting that supplies both a rule and a fitted table.

| Rule | Three-syllable root | One-syllable root |
| --- | --- | --- |
| `first` | **ka**.mu.ma | stressed |
| `last` | ka.mu.**ma** | stressed |
| `penultimate` | ka.**mu**.ma | stressed |
| `none` | ka.mu.ma | unstressed |

The first three rules give the root one primary stress and no secondary stress.
Affixes can then change stress. With `none`, the whole word stays unstressed,
even when an affix would normally add or move stress. The pronunciation omits
the stress mark on a one-syllable word. Check the syllable's `stress` field
to see the distinction.

A rule takes no random draw. With `trace: true`, `trace.stressRule` names the
rule. The `applyStress` stage shows the root before affixes. Only a fitted
draw produces `trace.fittedStress`.

```ts
interface StressNucleusRules {
  stressedNucleusBan?: string[];
  secondaryStressBan?: string[];
}

type StressRules =
  | { rule: "first" | "last" | "penultimate" | "none"; nucleus?: StressNucleusRules; fitted?: never }
  | { fitted: FittedStressTable; nucleus: StressNucleusRules; rule?: never };
```

Use `nucleus` to list vowels that cannot bear primary or secondary stress.
For example, with `{ rule: "last", nucleus: { stressedNucleusBan: ["a"] } }`,
the phonotactics engine can draw /ma.ku/ but must avoid /ku.ma/. If no
legal root fits the constraints, generation fails.

The validator rejects the old `primary`, `secondary`, `rhythmic`, `strategy`,
`syllableWeight` and the old `nucleus.unstressedNucleusBoost` setting.
To use the English table and allow secondary stress on /ɚ/, keep just schwa
in the secondary ban.

```ts
import { createGenerator, englishConfig } from "@unglish/word-generator";

const { stress } = englishConfig.phonology;
const generator = createGenerator({
  ...englishConfig,
  phonology: {
    ...englishConfig.phonology,
    stress: {
      fitted: stress.fitted,
      nucleus: { ...stress.nucleus, secondaryStressBan: ["ə"] },
    },
  },
});
```

See [fitted stress](fitted-stress.md) for the table format, the draw and
how to regenerate the counts.

## Aspiration schema

```ts
interface AspirationRules {
  enabled: boolean;
  targets: AspirationTargetSelector[];
  rules: AspirationRule[];
  fallbackProbability: number;
}

interface AspirationTargetSelector {
  segment: "onset" | "nucleus" | "coda";
  index?: number;
  sounds?: string[];
  manner?: Phoneme["mannerOfArticulation"][];
  place?: Phoneme["placeOfArticulation"][];
  voiced?: boolean;
}

interface AspirationRule {
  id: string;
  when: {
    wordInitial?: boolean;
    stressed?: boolean;
    postStressed?: boolean;
    syllableIndexClass?: "initial" | "medial" | "final";
    previousCodaSounds?: string[];
  };
  probability: number;
}
```

Supply arrays for `sounds`, `manner`, `place` and `previousCodaSounds` when
you use them. For example, `sounds: ["tʃ"]` matches one affricate. Passing
`sounds: "tʃ"` raises a validation error.

## Vowel reduction schema

```ts
interface VowelReductionConfig {
  enabled: boolean;
  rules: VowelReductionRule[];
  reduceSecondaryStress: boolean;
  secondaryStressProbability?: number;
  positionalModifiers?: { wordInitial?: number; wordMedial?: number; wordFinal?: number };
}

interface VowelReductionRule {
  source: string;
  target: string;
  probability: number;
  finalProbability?: number;
  codaModifiers?: {
    sounds?: string[];
    manner?: Phoneme["mannerOfArticulation"][];
    place?: Phoneme["placeOfArticulation"][];
    voiced?: boolean;
    multiplier: number;
  }[];
}
```

The base probability is `probability` times the positional modifier.
At the last syllable of the word or lexical root, `finalProbability` overrides
that product when set. This also allows a tense vowel to reduce there.
Multiply the result by `secondaryStressProbability` / 100 when configured
for a secondary-stressed syllable, and by the multiplier from the
first `codaModifiers` entry whose selector (`sounds`, `manner`, `place`,
`voiced`, as in `matchesPhoneme`) matches the first coda consonant of the
vowel's own syllable (open syllables and unlisted codas use 1). The product is
rounded to a whole percent and clamped to 0–100, so a multiplier of 0 (or one
small enough to round to 0) blocks the rule there. Every candidate vowel still
draws once, so a blocked reduction does not shift later random draws. English
blocks /ɪ/ → /ə/ before /ŋ k g ʃ tʃ dʒ v/, where CMU keeps unstressed /ɪ/ (-ing
stays /ɪŋ/), and still applies it elsewhere, e.g. before /z s d t/ (roses
[ˈɹoʊzəz]).

## Notes

- Aspiration is represented on phonemes via `phoneme.aspirated = true`.
- `phoneme.sound` remains canonical (no mutation to append `ʰ`).
- Pronunciation output still renders aspiration diacritics when `aspirated` is set.
