# Pronunciation config migration

## Current shape

The generator requires a fitted stress table under `phonology.stress`. The other settings are optional.

```ts
interface PronunciationConfig {
  rootRepetition?: { minimumNucleusSyllables?: number; tripleReductionMultiplier?: number };
  aspiration?: AspirationRules;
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

The word is realized in a fixed order: aspiration, then vowel reduction, then
`prevocalicOnly`, which drops each listed sound from the end of a syllable
unless a vowel follows it. Vowel reduction still sees the dropped sound.

## Stress schema

```ts
interface FittedStressRules {
  fitted: FittedStressTable;
  nucleus: {
    stressedNucleusBan?: string[];
    secondaryStressBan?: string[];
  };
}
```

Replace the old `stress` object. Carry over only the two nucleus bans you
need. The validator rejects `primary`, `secondary`, `rhythmic`, `strategy`,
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
