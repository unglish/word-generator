# Word generator feature map

Use these recipes to check what a consumer can do with the installed Node package. Run commands from the repository root after the [launch prerequisites](../SKILL.md#launch). Each command creates a fresh consumer and checks its identity before exercising the requested entry points.

| User action | Feature | Evidence in the transcript |
| --- | --- | --- |
| Replay a word or a sequence from a seed | [Seeded generation](replay.md) | Ordered spellings, pronunciations, and stream keys |
| Request a root length and add or suppress affixes | [Morphology](morphology.md) | Bare and affixed words, realized suffix, and syllable counts |
| Explain how a spelling arose | [Generation trace](trace.md) | Stage order, grapheme choices, spelling repairs, and attempt counts |
| Choose a root engine for the same request | [Engine selection](engines.md) | Engine IDs, words, and sound-first boundary evidence |

Use the successful feature records to identify the entry points exercised. If a fixture stops producing the event under investigation, report the missing witness and its options. Retain the failed transcript.
