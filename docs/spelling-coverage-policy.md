# Phone-preserving spelling budgets

English sets `writtenFormConstraints.policy` to `preserve-phones`.
When morphology attaches affixes, the pipeline skips the consonant-letter
repair even if the result exceeds `maxConsonantLetters`. If a custom
configuration omits the policy and sets the cap, the pipeline can shorten
a consonant run in the assembled word.

To inspect a spelling, compare `trace.baseSpelling.surface` with
`trace.morphology.realization.assembledParts` and `emittedParts` when
present. See the [writer interface](./writer-seam.md) for how a letter
group can cover two sounds.

## Earlier spelling budgets

The legacy writer could certify replacements of entire spelling units.
The current generator emits a version-1 root snapshot and has no spelling
budget events, including at the end of morphology. Use the
[earlier policy and trace schema](https://github.com/unglish/word-generator/blob/9aec729ecb7a31f964a2287e3c6bc957132a1f9e/docs/spelling-coverage-policy.md)
to interpret archived `trace.spellingBudgets` and version-2 certificates.
