# Explain a generated spelling

A caller can replay a word with diagnostics and follow a spelling choice through a repair to the returned word.

## Sub-features

- Compare an ordinary word with the same request traced.
- Inspect the winning word's stages, graphemes, repairs, and pronunciation decisions.
- Distinguish the selected attempt from the number executed.

## How to get to it (user POV)

Call `generateWord` with seed 1 in lexicon mode, request two root syllables, and disable morphology. Repeat the call with `trace: true`.

## Driving it with Node

Precondition: this request must exercise a spelling repair and an aspiration decision.

Run `.cursor/skills/verify-word-generator/verify trace`. The returned word must agree in both calls after removing its trace. Inspect the repair's before and after forms, the grapheme choices, and the stage order. The spelling cells must reconstruct the finished spelling. The retry count must equal the number of executed attempts minus one.

## Gotchas

The selected attempt is a zero-based index. An early attempt can win after later attempts have executed. One replay can explain this word. The [trace guide](../../../../docs/word-trace-diagnostics.md) describes how to investigate other seeds.
