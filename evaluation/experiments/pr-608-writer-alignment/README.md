# PR #608: writer alignment (#604 W3)

Evidence for https://github.com/unglish/word-generator/pull/608. This tag
holds what the PR description cites. None of it is on `main`.

| File | What it is |
| --- | --- |
| `report.md` | The tool's full report at `cb8cf527`: coverage, the alignment checks and the two open questions. SHA-256 `87ac59b3…`. |
| `counts.json` | Letter groups by sound, context-free and by slot, stress and word edge, with counts per fold. SHA-256 `693aecd9…`. |
| `prototypes/` | The one-off scripts that compared aligner designs before the committed one. They are not maintained and may not run against the final code. |

`aligned.jsonl` is not here. It is 16.5 MB and the tool reproduces it
byte for byte (SHA-256 `521278ea…`).

## Reproduce

Build the Phase 1 root ledger as `docs/cmu-root-reference.md#reproduce`
describes, then:

```sh
npm run align:writer-roots -- --source "$CMU_SOURCE" --phase-one "$ROOT_JSON" --out NEW_DIR
```

Two runs on a throwaway sandbox gave byte-identical files with the digests
above.

## Designs tried before the committed one

All were fitted on the 20,851 audited roots and judged on fixed test words.

| Variant | Result |
| --- | --- |
| Joint probability, one side single | Prefers fewer, larger pairs: `nation` came out `tio`=/ʃ/, `n`=/ə n/ in 1,902 roots. |
| Joint probability with two-to-two groups | Groups grew to syllable size: `atio`=/eɪ ʃ/. |
| P(letters given sounds) in one stage | `nation` correct, but rare sound pairs took one letter cheaply: `p`=/s aɪ/ in `psychology`. |
| Free two-to-two groups, or a symmetric score | Merged a vowel with its neighbour where a split exists: `it`=/ə t/ 270 times. |
| No swap | Every `-le` root came out crossed. |
| Swap with its own learned share | Its share fell to about 0.0001 and the crossed reading still won. |
| Swap allowed anywhere | It absorbed silent e: `te`=/eɪ t/ in `late`. |

The committed design fits P(letters given sounds) in two stages and ties a
swap to its two one-letter readings.
