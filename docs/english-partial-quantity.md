# Partial English quantity

> **Historical design.** This document describes the retired rule-based
> stress system. The inventory no longer declares `nuclearQuantity`.
> See [fitted stress](./fitted-stress.md) for the current model.

The English inventory gives the five existing atomic diphthongs two nuclear
moras. Under a config that selects this model, OT primary stress, the
alternative weight-sensitive strategy, and secondary stress recognize an open
diphthong syllable as heavy. The shared legacy rule counts nucleus array
elements, so under it an atomic diphthong in an open syllable is light.

English itself draws stress from a [fitted table](./fitted-stress.md) and sets
no `stress.syllableWeight`, so nothing reads these quantities unless a config
with rule-based stress opts in.

The named model is `english-legacy-partial-quantity-v1`:

| Source inventory entries | Nuclear contribution |
| --- | --- |
| /eɪ aɪ əʊ ɔɪ aʊ/ | 2 moras |
| /ɪ ɛ æ ʊ ʌ ə/ | 1 mora |
| /i: u ɑ ɔ ɚ ɜ/ | Unspecified |

These are model-qualified phonological quantities, not predictions of acoustic
duration. The inventory's source symbols and `tense` flags remain unchanged:
/ʊ/ still has its legacy `tense: true`, /əʊ/ is not renamed, and /ɜ/ receives no
assumed lexical identity or quantity. This partial model does not establish a
reference dialect. See the [quantity/weight distinction and linguistic sources](./syllable-weight.md).

The policy below uses `coda: "weight-by-position"`. A nonempty coda establishes
heavy weight without asserting an exact coda mora count. An open syllable whose
quantity is unspecified retains analytical weight `unknown`; its operational
decision explicitly falls back to the legacy segment-count rule. Against the
legacy rule, the only operational classification change in the English
inventory is an open atomic diphthong changing from light to heavy.

## Opting in

A config with rule-based stress selects the model with `syllableWeight`:

```ts
import { createGenerator, englishConfig } from "@unglish/word-generator";

const generator = createGenerator({
  ...englishConfig,
  pronunciation: {
    ...englishConfig.pronunciation,
    stress: {
      syllableWeight: {
        type: "moraic",
        analysis: "english-legacy-partial-quantity-v1",
        coda: "weight-by-position",
        unknown: "legacy-segment-count",
      },
      primary: {
        type: "weight-sensitive",
        disyllabicWeights: [70, 30],
        polysyllabicWeights: {
          heavyPenult: 70,
          lightPenult: 30,
          antepenultHeavy: 20,
          antepenultLight: 60,
          initial: 10,
        },
      },
      secondary: {
        enabled: true,
        probability: 30,
        heavyWeight: 70,
        lightWeight: 30,
        candidateWindow: "first-three",
      },
      rhythmic: { enabled: true, probability: 40, requireUnstressedNeighbors: true },
      nucleus: englishConfig.pronunciation.stress.nucleus,
    },
  },
});
```

Output phoneme objects carry the additive `nuclearQuantity` metadata whether
or not a config reads it. Under rule-based stress, declared quantity snapshots
are visible in `trace.stressWeight`. Exact historical object
comparisons must explicitly strip that metadata and compare the newly added
stress-weight observation separately. Removing metadata from a custom inventory
alone is insufficient because the existing reduction implementation can obtain
replacement phones from the default module inventory. That implementation is
outside this change.

## Where the weight decision applies

`trace.stressWeight` describes the root at stress assignment (`domain:
"root-before-nucleus-repair"`), before nucleus repair, reduction,
resyllabification and the rhythmic pass; its secondary decision also precedes
the rhythmic pass. Final lexical stress for affixed words is resolved later, in
the look-ahead step before spelling: the planned affix's `stressEffect` moves or
adds prominence on top of the root's weight-based stress, and does not re-read
syllable weight. Quantity therefore changes final stress only through the root
decision. Bare roots and affixes with `stressEffect: "none"` keep the root's
primary; stress-shifting affixes can override it.

An affix syllable can also carry its own secondary stress
(`AffixSyllable.stress: "secondary"`), and an allomorph can be chosen by the
stress of the root syllable it attaches to (`AllomorphVariant.boundarySyllable`).
If the suffix moves stress on or off that syllable, the choice is made again.
English `-ary` and `-ory` use both and keep the root's primary (#477, #631),
unless it is three or more syllables before the suffix (`pullDistantStress`).
After an
unstressed root syllable they keep a full vowel with secondary stress, /ˌɛr.i:/
and /ˌɔr.i:/, as in *military* and *category*. After a primary- or
secondary-stressed root syllable they reduce to /ɚ.i:/, as in *binary* and
*factory*, so no two stressed syllables meet at the join.

A corrected weight classification alone does not establish an overall quality
gain. Changed stress can change later random consumption (stressed-nucleus
repair, reduction), so equal seeds after activation need not produce the same
roots. The measurements behind this change are in the PR #322 description and
the `archive/pr-322` tag.
