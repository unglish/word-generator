# Base-spelling provenance (Q02a / Q13 foundation)

The fitted writer records a version-1 `trace.baseSpelling` snapshot of the
root before morphology. It stores one unit per phone in syllable order.
A letter group that spans two sounds goes on the first unit and leaves the
second empty. The snapshot's `surface` matches the writer's `written.clean`
at that point. Affix attachment can change the final spelling without
changing the snapshot. See the [current writer interface](./writer-seam.md).

## Historical repair examples

The rest of this note describes the retired `legacy` writer. Its edit
history and `trace.orthography` are relevant when interpreting archived
traces. The current trace type has no `orthography` field.

At commit `2dc31a68`, seed 2643 produces `bunhtreern` with morphology and
tracing enabled. Its `/θ/` selected `th`, and the raw consonant-letter cap deleted
the `t`. `trace.baseSpelling` identifies that exact source cell and edit. The
ledger adds diagnostics while preserving the generated words, probabilities,
and RNG calls.

See the [spelling coverage policy](./spelling-coverage-policy.md) for
the current handling of affixed words.

## Contract and boundary

`WordTrace.baseSpelling` is optional and versioned. Its `phones`, `units`, and
`cells` describe the base spelling at the writer boundary. IDs are stable and
local to one generated attempt; IDs must not be compared across independently
generated words or rejected attempts. The chosen attempt carries the trace.

- A phone records its root syllable, onset/nucleus/coda position, and
  `soundAtSpelling`. That sound is an observation at the moment the writer runs,
  not a promise about final pronunciation after subsequent phonological or
  morphological transformations. Integration with stress/reduction ordering can
  change the lifecycle boundary without changing this meaning.
- A unit links the original grapheme-selection decision to its phone ID and
  source cell IDs. `selected` is the sampled form; `afterDoubling` is the form
  before adjacent-letter deduplication. A unit survives in the trace even when
  all its cells are removed. This distinguishes an empty spelling from an actual
  phoneme deletion.
- A cell contains one JavaScript UTF-16 code unit. A direct selection cell has
  exact unit ownership. A replacement cell records the exact edit ID and the
  transitive source units consumed by that edit, but its phoneme ownership is
  **unresolved**. Source lineage does not license a pronunciation. A medial
  closure explicitly respells one intact selection. Its rewrite cells also carry
  `spellingUnitId` for that selection. For example, the consonant supplies both
  letters of `dg` in *budget* and the vowel supplies `e`. The reading of the
  rewrite still counts toward `unresolvedCells`. Older traces omit this field.
  For other rewrites, `BaseSpelling.letterSource` infers which phone supplied a replacement cell's
  letter from that lineage: the only source unit whose spelling contains the
  letter (magic-e's `iec` → `ice` keeps `c` with /k/). It returns nothing when
  the lineage is ambiguous. The hard-letter respell uses it to tell /k/ `c` from
  /s/ `c`.
- An edit records its actual rule, phase, current offset, consumed cells and
  produced cells. Pure insertions have no consumed source units. Deleted cells
  remain in the event history; surviving cells keep their IDs. IDs and edit
  decisions advance identically with tracing disabled. Only historical event
  retention and trace serialization are conditional on tracing.

The default scope, `root-before-morphology`, ends after base-word spelling rules
and repairs. It excludes affixes, morphophonemic changes, and post-morphology
cleanup. Consequently `baseSpelling.surface` can differ from `written.clean`.
For example seed 3700 with morphology enabled emits `maner`, while its base surface
is `mane`. For a selected bare gap override the scope becomes
`bare-after-gap-spelling`, and its exact whole-word replacement is recorded.
Whole-word gap mappings do not automatically provide per-letter phone ownership.

Regex replacements, silent-e swaps/insertions, and boundary insertions all retain
unresolved ownership. This foundation does not yet model a licensed split digraph
or a joint `/k s/` → `x` construction. It deliberately does not assign inserted
letters to the nearest phone. The old `trace.orthography` field used
edit-distance alignment. It could only suggest ownership.

## What is recorded

The ledger observes edits where they actually execute: adjacent-choice duplicate
removal; syllable spelling rules; cross-syllable duplicate removal; silent-e
swaps and markers; consonant-conditioned final-e appends; boundary insertions;
grapheme and raw-letter caps; junction repair; whole-word spelling rules;
post-join vowel caps; final backstops; and bare gap overrides. Native deterministic
replacement-string semantics and the existing limited probabilistic replacement
semantics are both preserved.

The history can be replayed by initializing each unit's `afterDoubling` cells in
unit order using `sourceCellIds`, then applying edits in recorded order. Later
choices append at the end, so their presence at the tail does not change earlier
edit coordinates. Validate input cell IDs and origins at every step, not just
rendered strings: repeated letters can conceal wrong ownership.

## Measurement and next boundaries

Recording provenance does not change output: words, RNG use and legacy traces
are identical with and without the ledger. The historical 200,000-word archives
have no exact ledger; their absence is unavailable evidence, not zero damage.
The parity probe and its measurements are kept at tag
`archive/evidence-pre-cleanup`:

```sh
git fetch origin tag archive/evidence-pre-cleanup
git show archive/evidence-pre-cleanup:evaluation/quality/probes/base-spelling/README.md
git show archive/evidence-pre-cleanup:evaluation/experiments/base-spelling-provenance/README.md
```

Subsequent independent changes must address sound coverage and licensed spelling:

1. Replace destructive raw-letter repair policy with coverage-preserving decisions.
   Keeping whole digraphs while deleting other pronounced units is insufficient.
   Licensed long spellings such as `strengths` need an explicit cap contract.
2. Model split-digraph eligibility and completion using actual vowel/consonant
   roles, including `/j/` written `y`; an ad-hoc `y` ban is insufficient.
3. Model joint phone-to-grapheme constructions and following-letter constraints
   for soft `c`/`g`, with their own conditional denominators and witnesses.
4. Compose root ownership with resolved morphology parts from Q06; do not recover
   boundaries by slicing planned affix lengths or infer ownership across root
   transformations.

Commit `2dc31a68` produces `cack` /sæk/ at seed 1104, `spam` /speɪm/ at
seed 661, and `bunhtreern` with clipped `/θ/` at seed 2643. To replay these
witnesses, check out that commit and call `generateWord` with the seed and
`{ mode: "lexicon", morphology: true, trace: true }`. Leave the syllable count
unset.
