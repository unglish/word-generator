# Select the English root engine

A consumer can use the English default or explicitly select `joint-rime-onset` and verify they agree.

## Sub-features

- Compare the default call with an explicitly configured `joint-rime-onset` engine.

## How to get to it (user POV)

Use `generateWord` for the English default. Use `createGenerator({ ...englishConfig, rootEngine: "joint-rime-onset" })` for an explicit engine.

## Driving it with Node

Precondition: start the engine check in a fresh Node process so it can observe registration.

Run `.cursor/skills/verify-word-generator/verify engines`. Seed 0 with a three-syllable bare request runs through both the default call and explicit `joint-rime-onset`. Both calls must agree, record `trace.engine === "joint-rime-onset"`, and return three root syllables.
