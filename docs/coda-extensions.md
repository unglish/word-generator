# Tracing root codas

The former weighted engine could append /s/ or a stop after a nasal. The
current English engine draws a coda from its fitted rime table after choosing
the onset and nucleus. To find where a coda changed, replay the seed with
`trace: true`.

1. Find `engineDraws` in `trace.stages`. Its `after` snapshot shows each
   syllable's original coda for the selected attempt.
2. Compare it with the `after` snapshot of `generateSyllables`. For changes at
   syllable joins, match `leftSyllableIndex` in [boundary events](./word-trace-diagnostics.md#boundary-structural-events-060)
   to the syllable that lost a consonant. A [medial coda drop](./phoneme-edge-contexts.md#medial-coda-drops)
   records the original and remaining sounds in `junctionBoundaryDrop`.
3. Check `trace.repairs` and `trace.morphology` for later edits. A suffix can
   add a final consonant even when the original root had an empty coda.
