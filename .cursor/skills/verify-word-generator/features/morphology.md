# Request a root with or without affixes

A caller can constrain the root to one syllable and still receive a longer finished word when morphology adds a suffix.

## Sub-features

- Generate a bare root with morphology disabled.
- Generate an affixed form and inspect the suffix spelling and syllable count.

## How to get to it (user POV)

Call `generateWord` with `syllableCount: 1`, `mode: "lexicon"`, and `trace: true`. Set `morphology` explicitly for each arm.

## Driving it with Node

Run `.cursor/skills/verify-word-generator/verify morphology`. The probe searches seeds 0 through 127 in order for a suffix whose resolved form adds syllables to its planned form. It fails with the range and options if the search finds no match.

Read the selected seed in the transcript. The bare call must return one syllable. The affixed call must keep a one-syllable lexical root and add the resolved affix syllables. The emitted spelling parts must join to the visible word. Inspect the planned and resolved suffix in the morphology record.

## Gotchas

Enabling morphology permits a bare result in general. This recipe needs a realized suffix. The requested syllable count describes the root, and a context-dependent suffix can add more syllables than its planned form.
