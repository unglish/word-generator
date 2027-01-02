# Request a root with or without affixes

A caller can constrain the root to one syllable and still receive a longer finished word when morphology adds a suffix.

## Sub-features

- Generate a bare root with morphology disabled.
- Generate an affixed form and inspect its suffix, spelling parts and syllable count.

## How to get to it (user POV)

Call `generateWord` with `syllableCount: 1` and `trace: true`. Set `morphology` explicitly for each arm.

## Driving it with Node

Run `.cursor/skills/verify-word-generator/verify morphology`. The probe searches seeds 0 through 127 in order for a root with the suffix -s in its longer form, the "es" of *buses*, which adds a syllable. It fails with the range and options if the search finds no match.

Read the selected seed in the transcript. The bare call must return one syllable. The affixed call must keep a one-syllable lexical root and add one syllable for the suffix. The spelling parts in `trace.morphology.parts` must join to the visible word. Compare `trace.morphology.suffix`, which names the suffix, with the text of the last part, which is the form the word has.

## Gotchas

Enabling morphology permits a bare result in general. This recipe needs a word with a suffix. The requested syllable count describes the root, so the word can be longer.
