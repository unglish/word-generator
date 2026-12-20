# Shared syllable weight

> **Historical design.** This document describes the retired rule-based
> stress system. The inventory no longer declares `nuclearQuantity`.
> See [fitted stress](./fitted-stress.md) for the current model.

OT stress, the alternative weight-sensitive primary strategy, and secondary
stress consume one analysis per syllable. English phonemes declare a
[partial quantity model](./english-partial-quantity.md): its five atomic
diphthongs are bimoraic and therefore heavy in open syllables. Unresolved
quantities remain explicit unknowns. English itself draws stress from a
[fitted table](./fitted-stress.md) and sets no weight policy, so only a config
with rule-based stress that opts in reads the model. Configurations that omit
the policy use the legacy rule: a coda or more than one nucleus **segment**
makes a syllable operationally heavy. That rule counts array elements, not characters in
a phoneme symbol.

## Quantity and weight are different

`Phoneme.nuclearQuantity` is optional model-qualified data:

```ts
{ analysis: "my-quantity-model-v1", moras: 1 } // or 2
```

It states the segment's nuclear contribution in that phonological analysis. It
does not predict acoustic duration. The existing `tense` flag continues to affect
its existing sonority, reduction and spelling rules; it supplies no quantity
information. Missing metadata, a different analysis name, and an absent stress
mark do not imply one mora. The partial English model deliberately leaves the
unresolved legacy /ɜ/ entry unspecified.

Moraic structure is a phonological representation whose consonantal contribution
can vary by language and analysis, rather than a direct duration measurement.
See [Hayes (1989)](https://brucehayes.org/papers/HayesCompensatoryLengthening1989Searchable.pdf).
English vowel classifications also require an explicit choice: Moore-Cantwell's
main-stress analysis treats monophthongs as short and diphthongs as long, notes
disagreement about [i, u], and separately analyzes final-[i] behavior. That work
does not justify equating this inventory's tense labels with mora counts. See
[Moore-Cantwell (2021)](https://www.cambridge.org/core/journals/phonology/article/weight-and-final-vowels-in-the-english-stress-system/30EDBFA90E382F68C400EEFCFC0DA31D).

## Opting into a custom model

Set `pronunciation.stress.syllableWeight` on a custom `LanguageConfig`:

```ts
{
  type: "moraic",
  analysis: "my-quantity-model-v1",
  coda: "weight-by-position", // or "nonmoraic"
  unknown: "legacy-segment-count", // or "error"
}
```

Declare each modeled phoneme's `nuclearQuantity` with the same analysis name.
As with other inventory changes, every object in `phonemeMaps` must also occur in
`phonemes`; copying inventory objects requires rebuilding those map references.
The public generator validates metadata, model names and policies. The public
`analyzeSyllableWeight` and `analyzeWordWeight` functions are pure analytical
helpers over typed inputs; they do not validate an entire language configuration.

The analysis reports two separate results:

- **Analytical weight:** light, heavy or unknown under the explicit model. At
  least two known nuclear moras establish heavy weight. A complete one-mora
  nucleus is light. An explicit weight-by-position coda establishes heavy weight
  for a nonempty nucleus even when nuclear quantity is unknown. An empty nucleus
  remains unknown. The exact nuclear total is `null` unless every contribution
  is known; no exact coda or total syllable mora count is asserted.
- **Operational weight:** the light/heavy decision the stress algorithm uses,
  with its basis recorded. Unknown analytical weight either uses the explicitly
  configured legacy fallback or throws with the model and syllable index.
  `unknown: "error"` concerns unknown **weight**, so a closed syllable can pass
  while its nuclear quantity is unknown. Every syllable is analysed whatever
  the primary strategy or syllable count, so `"error"` also throws for
  monosyllables and fixed-position strategies when an open syllable has
  unknown quantity. Declare quantity for every nucleus phoneme under strict
  handling.

The fallback policy `{ type: "legacy-segment-count" }` reports analytical weight as
unknown and operational weight as the original rule. It does not interpret even
declared quantities as belonging to an implicitly selected model.

## Reading the trace

Under rule-based stress, `word.trace.stressWeight` contains detached copies of the selected policy,
declared quantity data, each nuclear contribution, analytical and operational
weight, the primary strategy and selected index, and secondary candidates with
their actual weights, selected index and application decision. Two-argument
custom `OTConstraint.evaluate` functions remain compatible; a third optional
argument exposes the shared analysis.

The trace explicitly identifies its domain as `root-before-nucleus-repair` at
`applyStress`. Primary and secondary decisions precede the separate rhythmic
pass, stressed-nucleus replacement, reduction, resyllabification and morphology.
Secondary `applied: false` does not mean the final word lacks secondary stress:
the rhythmic pass or morphology may subsequently add it. Legacy monosyllables
retain the existing omitted primary mark and `selectedIndex: null`. This trace is
not a final-word analysis or a reconstruction of underlying identity after
reduction. Historical traces without the field have unavailable decision
evidence, not zero unknown quantities.

## Evidence and scope

Adding the shared analysis left legacy output, every pre-existing trace field and
RNG use unchanged. Controlled custom-model fixtures in the unit suite exercise all
primary strategies, secondary selection rates, unknown policies, multi-element
nuclei and immutable observations. No gate or weight is tuned.

The shared analytical foundation was verified separately from English quantity
activation. Final-vowel effects, a different WSP objective, rhythm and dialect
migration remain separate changes. The reference dialect has not been
established by user preference.

The preregistered parity protocol and probe (20,000 scheduled draws in four
profiles and five streams, with trace on and off), the frozen comparison with
its source bundles and witnesses, and the partial-quantity control probe used
by #322 are kept at tag `archive/evidence-pre-cleanup`:

```sh
git fetch origin tag archive/evidence-pre-cleanup
git show archive/evidence-pre-cleanup:evaluation/quality/probes/syllable-weight/README.md
git show archive/evidence-pre-cleanup:evaluation/experiments/syllable-weight/README.md
git show archive/evidence-pre-cleanup:evaluation/quality/probes/syllable-quantity/README.md
```
