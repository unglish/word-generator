# Nucleus segment edges

Q07 separates a nucleus segment's position in the generated base word from the
legacy syllable-position weights. FOOT /ʊ/ must be available inside closed final
rimes while remaining forbidden at an actual open base-word edge. Issue #398
extends the open-final ban to the full checked set /ɪ ɛ æ ʌ ʊ/ without retuning
inventory frequencies: closed finals keep legacy syllable weights.

## Inventory audit and contract

Legacy `startWord`, `midWord`, and `endWord` do not consistently describe literal
segments. Onset selection sees the first-syllable flag, coda selection sees the
last-syllable flag, and nucleus selection sees both. A nucleus in a monosyllable
must pass both filters; weighting then prefers its initial weight. Grapheme
position fields have their own syllable-based contract and are unchanged here.

The inventory's zero position weights include /ʊ/ at both ends (via
`nucleusWordPosition`), /ŋ/ at the start, /h/ at the end, and /ʒ/ at both ends.
/ʊ/ has `nucleusWordPosition: { initial: 0, medial: 2, final: 0 }` so closed
finals remain legal when legacy `endWord` is 0. The zero initial weight keeps
words from opening with /ʊ/, which English almost never does (#500), and still
allows /ʊ/ after an onset in the first syllable. /ŋ/ already has zero onset
weight, /h/ zero coda weight, and /ʒ/ needs a separate distributional audit.

English sets `forbidOpenCheckedFinal: true`. That bans /ɪ ɛ æ ʌ ʊ/ at an open
final base-word edge during nucleus selection and post-coda / stress repair,
independent of `nucleusWordPosition`, so /ɪ ɛ æ ʌ/ keep their legacy closed-final
weights (`endWord` ≠ `midWord`). Forms like `tra` / `sny` / `swa` are excluded.
Custom configs may set `forbidOpenCheckedFinal: false` (morphology fixtures with
checked-only pools do this).

An optional structured `nucleusWordPosition: { initial, medial, final }` overrides
the legacy position tuple during nucleus selection when present. Its scope is each
nucleus segment in the generated root word, before affix assembly. Weights must
be finite and nonnegative. Zero excludes the corresponding open edge. An isolated
nucleus segment is both initial and final and must satisfy both restrictions.
A zero on either edge forbids it. Otherwise the initial weight has precedence.

The initial generation decision uses the realized onset and planned coda.
Structure repair can remove a coda, so shared eligibility is checked again on
the actual base word after stress and structure changes, before spelling or
pronunciation. Stress-driven nucleus replacement uses the same eligibility.
If no eligible replacement exists, generation reports an incompatible
configuration instead of emitting a prohibited nucleus.

## Evidence

Checked vowels appear in closed final base syllables and closed monosyllables,
and not at an open final edge of the prepared base under the default English
inventory. Custom-configuration tests force coda removal to cover
`repairNucleusWordPositions`. Issue #398 measures the residual open-checked rate
with the quality harness metric `final_open_checked_vowel`, especially on
`monosyllables-bare`.

The preregistered protocol, the original 200,000-word comparison with its
supplementary nucleus-edge reports, and the cumulative reproduction after Q06
(2026-10-03) are kept at tag `archive/evidence-pre-cleanup`, along with the
`nucleus-edges.ts` probe that produced the supplementary reports:

```sh
git fetch origin tag archive/evidence-pre-cleanup
git show archive/evidence-pre-cleanup:evaluation/experiments/nucleus-word-edges/comparison.md
git show archive/evidence-pre-cleanup:evaluation/experiments/nucleus-word-edges/nucleus-comparison.json
git show archive/evidence-pre-cleanup:evaluation/experiments/nucleus-word-edges/current-composition-2026-10-03/README.md
git show archive/evidence-pre-cleanup:evaluation/quality/probes/nucleus-edges.ts
```

## Medial root codas

`medialCodaMultiplier` scales the sampling weight of a phoneme in a non-final
root coda. It composes with the legacy `midWord` and cluster weights. The
multiplier must be positive and finite and defaults to 1.

English downweights /z/ in this position using the syllabified, audited
CMU root reference (#496). When /z/ in a root coda meets an onset beginning with
/p/, /t/, or /k/, the cluster repair drops /z/ before spelling. The rule applies
inside the root, before affix assembly.

## Root syllable joins

`clusterWeights.boundary` scales the first phoneme sampled for an onset
according to the last sound of the preceding root coda. The outer key is the
coda sound and the inner key is the onset sound. Multipliers must be positive
and finite. Unlisted pairs use a multiplier of 1. Cluster constraints still
apply to the sampled sounds.

English uses these weights to make several nasal–stop and stop–stop pairs
rarer and favor /ŋ/ before /k/ and /g/ within roots (#499, #540). The weights
operate during root generation. Affixes are assembled later.

### Medial coda drops

A medial /ŋk/ followed by an onset beginning with /s/ survives the general
sonority checks more often than other /ŋk/ joins. In the aligned dictionary,
only *prankster* has this sequence across a syllable boundary. The default
English `joint-rime-onset` engine drops /k/ with 98% probability in this
context. It keeps /ŋk/ before the complete syllable /stɚ/ and before the
single /s/ plus rimes listed below, so the later alternations remain possible.
The probability leaves a small chance for other joins. It is a sampling
choice calibrated against the generated roots, not a dictionary count.

Each `medialCodaDrops` rule names the complete left `coda` (at least two
sounds), the first sound of the right onset (`onsetInitial`), and a
`probability` from 0 to 100. The first matching rule applies. Its
`keepBefore` exceptions match every sound of the right syllable as drawn,
before stress and vowel repairs. Omit the rules or use an empty array to
disable this step independently of onset alternations.

For an eligible join with a legal shortened coda and rime, a positive
probability consumes one `adjust_boundary` draw. A drop records
`junctionBoundaryDrop` with its probability. The usual boundary checks and
onset redraw then use the surviving coda. Look for `onsetNeighborRedraw`
between `engineDraws` and `generateSyllables`. A shorter proposal can miss
the phoneme target, so the returned word may come from another attempt.
The trace shows boundary events for the winning attempt only.

### Medial onset alternations

The English `joint-rime-onset` engine sometimes changes a single /s/ following
the complete coda /ŋk/. It uses /ʃ/ before /ən/ and /əs/, and /t/ before
/aɪ/, /ɪv/, /ɚ/, /ɪ/, /ə/ and /əm/. This later step leaves longer onsets such as /st/
intact. This happens after stress and root vowel repairs, before affix
assembly. It uses no random draws. A spelling length change can still affect
which attempt wins.

Each `medialOnsetAlternations` entry names the exact preceding `coda`, a
single `source` and `target` sound, and a list of `rimes`. A rime contains
one nucleus sound followed by every sound of the right coda. The first
matching legal replacement wins. Omit the setting or use an empty list to
disable the alternations.

The engine checks the target onset, boundary bans and right rime.
`validateJunction` checks the consonants only. With the English config it
allows /ŋk.ʃ/ and /ŋk.t/ as completed joins. The initial syllable draws
still use the ordinary sonority hierarchy for boundary trimming. The
/k.tʃ/ ban remains in force. With tracing enabled, look for the
`alternateMedialOnset` stage and repair to compare the original and
replacement sounds.
