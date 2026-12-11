# Explain a generated spelling

A caller can replay a word with diagnostics and follow a spelling choice through a repair to the returned word.

## Sub-features

- Compare an ordinary word with the same request traced.
- Inspect the winning word's stages, graphemes, repairs, and pronunciation decisions.
- Distinguish the selected attempt from the number executed.

## How to get to it (user POV)

Create a generator from `{ ...englishConfig, writer: "legacy" }` and call its `generateWord` with a seed, two root syllables, and morphology disabled. Repeat the request with `trace: true`. English's own writer, the fitted pair trigram, makes no spelling repairs, so the probe names `legacy`.

## Driving it with Node

Run `.cursor/skills/verify-word-generator/verify trace`. The probe searches seeds 0 through 127 in order for a trace with both a spelling repair and an aspiration decision with `evaluated: true`. It fails with the range and options if the search finds no match.

Read the selected seed in the transcript. The returned word must agree in both calls after removing its trace. Inspect the repair's before and after forms, the grapheme choices, and the aspiration roll. The spelling cells must reconstruct the finished spelling. The retry count must equal the number of executed attempts minus one.

## Gotchas

The selected attempt is a zero-based index. An early attempt can win after later attempts have executed. One replay can explain this word. The [trace guide](../../../../docs/word-trace-diagnostics.md) describes how to investigate other seeds.
