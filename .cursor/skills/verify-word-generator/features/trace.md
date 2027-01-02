# Explain a generated spelling

A caller can replay a word with diagnostics and follow its sounds through a repair and its spelling choices to the returned word.

## Sub-features

- Compare an ordinary word with the same request traced.
- Inspect the winning word's stages, graphemes, repairs, and pronunciation decisions.
- See how many roots were drawn and which one was kept.
- Make the word again from the key in its trace.

## How to get to it (user POV)

Call `generateWord` with a seed, two root syllables, and morphology disabled. Repeat the request with `trace: true`. English's writer, the fitted pair trigram, makes no spelling repairs, so the repair the probe looks for is a sound repair.

## Driving it with Node

Run `.cursor/skills/verify-word-generator/verify trace`. The probe searches seeds 0 through 127 in order for a trace with both a repair and an aspiration decision. It fails with the range and options if the search finds no match.

Read the selected seed in the transcript. The returned word must agree in both calls after removing its trace. Inspect the repair's before and after forms, the letters chosen for each sound, and the chance and result of the aspiration decision. The letters in `graphemeSelections` must join to the finished spelling. `selection.sizes` has one entry for each root drawn, and an accepted root is the last of them.

## Gotchas

`selection.selectedAttempt` counts from zero. When no root has the planned number of sounds, `accepted` is false and the first of the nearest roots is kept. One replay can explain this word. The [trace guide](../../../../docs/word-trace-diagnostics.md) describes how to investigate other seeds.
