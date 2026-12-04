# Replay seeded generation

A caller can reproduce one word or a sequence of words in the same order.

## Sub-features

- Repeat a single request with a seed.
- Replay a batch from that seed.
- Advance a shared random stream across single calls.

## How to get to it (user POV)

Import `generateWord`, `generateWords`, and `createSeededRng` from `@unglish/word-generator`. The default export also provides `generateWord`. Pass `seed` to restart a stream or `rand` to reuse it.

## Driving it with Node

Precondition: the doctor resolves the packed module in its own consumer.

Run `.cursor/skills/verify-word-generator/verify replay`. It requests four bare lexicon words with seed 42. Repeating the batch must reproduce the complete words and traces. The first word must match a single seeded call through either export. Four single calls sharing one RNG must match the batch in order. Inspect the four words and their stream keys in the transcript.

## Gotchas

Construct the shared RNG once. Recreating it for every word restarts the stream. A seed identifies an output within a given configuration and generator version.
