# Read-back writers for the fitted pair chain (#604 W4)

A parked candidate for [#604](https://github.com/unglish/word-generator/issues/604).
The code is this tag's tree: `src/core/writers/read-back.ts`,
`fitted-read-back.ts` and `pair-chain-model.ts`. It was not merged to `main`.
Each claim is **measured** unless it says otherwise.

## What it is

`fitted-pair-bigram-read-back` and `fitted-pair-trigram-read-back` draw the
pair chain's spelling and read it back. The reader gives the chance of the
intended sounds given the letters and the stress pattern. A spelling is flagged
when that chance is below the 5th percentile of the dictionary's own held-out
scores for its vowel count. The writer redraws up to 8 times and keeps the
first unflagged draw, or the best draw when all 8 are flagged.

## Why it is parked

- It fixed 10 of 22 witness spellings (`herd` became `heard`). It left 12,
  among them `partee`, `larine`, `virk`, `dealwon`, `firtun` and `chetray`.
  A reader fitted on the dictionary cannot reject a spelling the dictionary
  allows (inferred).
- Redraws made a few rows worse (`ecccial`, `teasmment`, `alazagniellan`),
  because the reader scores sound and not letter shape.
- Exact match on held-out roots, with word families in one fold, went from
  40.4% to 41.0% for the trigram.
- It takes about 2.7 ms per root, against about 0.1 ms for the trigram alone,
  and adds a 404 KB table to `dist`.
- Two readers the plain trigram never used flag 0.8% and 2.9% of its
  spellings. They flag 5.0% and 3.5% of the dictionary's own. Misreading is
  not the trigram's main gap.

## What is worth keeping

The stress-keyed reader is the only one of three that flags vowel witnesses
(5 of 12; the letter reader and the plain chain read backwards flag 0 or 1).
It would serve as a `misread` gauge in the real-word scorer.

## Files

| File | What it holds |
| --- | --- |
| `forkA-witnesses.md`, `forkA-heldout.md` | The three readers on the witnesses, the controls and held-out roots |
| `forkb.json`, `forkb-variety.md`, `forkb-examples.md` | Best of K, weighted pick and redraw compared, with the K sweep |
| `packet-604000.md` to `packet-904000.md` | 48 fixed roots each, five columns, no row chosen by hand |
| `heldout-rb.md` | Both held-out splits and the variety table |
| `classes.out`, `copying.out`, `coverage.out`, `e2e.out`, `throughput.out` | The other measurements |
| `identity-before.json`, `identity-after.json` | Digests showing the existing writers did not change |
| `probes/` | The scripts. They read the pinned inputs from paths that need adjusting |

The per-root reader scores for the dictionary (about 100 MB) and the aligned
corpus are left out. The probes rebuild them.
