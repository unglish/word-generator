# Select the English root engine

A consumer can use the English default, replay the legacy engine, or opt into sound-first and inspect how it split the root into syllables.

## Sub-features

- Compare the default call with an explicitly configured fitted engine.
- Select the legacy engine for the same request.
- Register sound-first and check its consonant plan and observed boundaries.

## How to get to it (user POV)

Use `generateWord` for the English default. Use `createGenerator({ ...englishConfig, rootEngine })` for an explicit engine. Import `@unglish/word-generator/dist/core/engines/sound-first.js` before selecting `sound-first`.

## Driving it with Node

Precondition: start the engine check in a fresh Node process so it can observe registration.

Run `.cursor/skills/verify-word-generator/verify engines`. Each engine receives seed 0 and a three-syllable bare lexicon request. The default and explicit `joint-rime-onset` calls must agree. Inspect the distinct legacy result. The sound-first trace must report two planned gaps. Its sound sequence and coda lengths must match the root's drawn syllables. Repeating the call must replay the complete word and trace.

## Gotchas

The experimental import registers a factory for the process. Compare its derived boundaries to the initial draw, before repairs and surface pronunciation. For experimental field definitions, see the [engine guide](../../../../docs/e3-engine-bakeoff.md#replaying-the-sound-first-experiment).
