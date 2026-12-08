# PR #606: writer real-word score (#604 W2)

Evidence for https://github.com/unglish/word-generator/pull/606. This tag
holds what the PR description cites. None of it is on `main`.

| File | What it is |
| --- | --- |
| `report.md` | The scorer's full report for the `legacy` writer at `ffe45df0`. |
| `probe-w0.ts` | The one-off probe that splits the difference from W0 into steps. |
| `probe-out.txt` | The probe's output, from the commit before the seam swap (`73438020`). |

## Reproduce the report

Build the Phase 1 root ledger as `docs/cmu-root-reference.md#reproduce`
describes, then:

```sh
npm run score:writer-real-words -- \
  --source "$CMU_SOURCE" --phase-one "$ROOT_JSON" --out report.md
```

Two runs gave byte-identical 6,403-byte reports with SHA-256 `723314f7…`.
`report.md` here has the same digest.

## Reading the probe output

Each line is one population and one set of seeds and folds. The figures are
by root syllable count: 1, 2, 3, 4 or more, then all. `wr` is the writer's
rare-trigram rate, `ex` exact match, `dr` the dictionary's own rare rate,
`rw` the real-word rate and `dup` the duplicate rate.

| Line | Population | Seeds and folds |
| --- | --- | --- |
| `A_tool` | Audited roots, `audited-min3` syllables | The tool's |
| `B_audited_w0syl` | Audited roots, W0's syllabifier | The tool's |
| `A2_tool_inRepertoire` | Audited roots inside W0's repertoire filter | The tool's |
| `C_w0kept_w0syl` | W0's word list, unfiltered | The tool's |
| `D_w0rep_w0syl` | W0's word list inside its repertoire filter | The tool's |
| `Dprime_w0rep_w0seeds_w0folds` | As `D` | W0's. This reproduces W0's published row. |
| `Aprime_tool_w0seeds_w0folds` | As `A_tool` | W0's |

The repertoire filter keeps only words whose onsets, codas and rimes appeared
in 40,000 generated roots. It accounts for the rise from W0's published rates
to the tool's: compare `A_tool` with `A2_tool_inRepertoire`.
