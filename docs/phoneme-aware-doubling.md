# Sound-specific consonant doubling

> Since #604 W6 English spells roots with the `fitted-pair-trigram` writer
> ([fitted writers](./fitted-writer.md)) and builds no medial onset doubler.
> Medial onset doubling and medial closures here describe the `legacy` writer,
> which #669 deleted along with the medial onset doubler. They are kept as
> history.

English doubling now declares ordinary sound/spelling relations. In particular, /k/ spelled c or k can expand to ck, but /s/ spelled c cannot. Likewise the ordinary policy expands /s/ s to ss and /z/ z to zz; it does not infer a lexical ss reading for another sound. Refused expansion leaves the selected spelling unchanged. Existing selection and final spelling obligations still apply.

`DoublingConfig.realizations` lists the sound, source spelling, replacement and reading for each supported correspondence. The ordinary doubling sampler and spelling-coverage planner use entries with the default scope. The output reading belongs to the realized unit and is recomputed by the spelling-coverage planner and its certificate verification. Repeated keys, invalid expansion shapes and invalid reading contracts fail at model construction. Probability, stress/reduction guards, cluster constraints and the per-word quota still apply. English grants the optional `allowInCodaCluster` permission only to its two ck relations.

An entry with `scope: "medial-closure"` supplies a single-phone spelling only after root selection. English uses this scope for /tʃ/ ch → tch and /dʒ/ g or j → dg. The English ck rule reuses its ordinary /k/ correspondence and obeys `neverDouble`. A custom profile can remove any one of these medial options by removing its sound and source from `realizations`. Setting `realizations: []` disables ordinary doubling and every inherited English closure. A profile that supplies its own explicit `to` in `medialOnset.closureSpellings` can still request that replacement.

When `realizations` is omitted, the existing legacy behavior remains: `doubledForms` is keyed by the selected grapheme form, and otherwise the selected letter is repeated. To use that behavior while spreading the new English config, opt out explicitly:

```ts
const legacy = createGenerator({
  ...englishConfig,
  doubling: { ...englishConfig.doubling!, realizations: undefined },
});
```

`doubledForms` is ignored when a structured realization list is present. Directly selected doubled forms consume quota by sound plus spelling in the structured policy. The existing quota preference in grapheme selection uses the same classification. As before, direct selection is counted only after the sampler's preceding position/cluster guards; this change does not redefine those guards.

An unsupported expansion consumes no doubling draw, so that word's later spelling draws can differ even with the same seed; other stages' draws are unaffected ([Per-stage random streams](./stage-random-streams.md)). Repeating the same configuration and seed remains deterministic. The original measurements are kept at tag `archive/pr-338`, and the version stacked on the deduplication layer at `archive/pr-338-pre-main` (see [Experiments and evidence](./experiments.md#where-evidence-lives)).
