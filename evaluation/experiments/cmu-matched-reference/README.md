# CMU matched reference (fixed input)

`reference.json.gz` is the pinned joint CMU reference. Every reference that
`evaluation/corpus/cmu-references.ts` writes names it as its parent, and
`evaluation/review/cmu-references.test.ts` checks its digest.
`baseline-manifest.json.gz` describes the generated words of the archived
sensitivity study. See [the matched-reference doc](../../../docs/cmu-matched-reference.md).

The packet's verification reports, sensitivity study and test logs are kept at tag
`archive/evidence-pre-cleanup`:

```sh
git show archive/evidence-pre-cleanup:evaluation/experiments/cmu-matched-reference/README.md
```
