# Run the long-word reading review

Send the [reading sheet](../reader/reading-sheet.md) alone. Ask the reader to return both vote lists before revealing which engine produced each word. The reading sheet links to the [intended pronunciations](../reader/pronunciations.md) for use after the first pass. Keep the [engine key](engine-key.md) and this guide with the facilitator.

## Sample

Both arms use the public generator from merged commit `413d69c3f0764da4ed902553be8bff8316aa3944`. The fitted arm uses the English default, `joint-rime-onset`. The other arm opts into `sound-first`. Both use the same English config, the same writer and root chooser, and the quality protocol's `lexicon-default` options. Morphology is enabled, so a displayed word may include affixes. Eligibility uses syllable counts in the lexical root.

The script walks all 10,000 scheduled draws in each of the five development streams with a separate copy of the same seeded random stream for each arm. It requires the same trace word key on both sides. Eligible pairs have different spellings and the same root syllable count of three or more. The script excludes [the 20 keys from the earlier sheet](v2-word-keys.txt). The validation streams remain unused.

For each stream, the script takes the four eligible pairs with the lowest SHA-256 hashes of their keys under the `sample` salt. Two pairs per stream put the fitted engine in column A, according to a separate `side` salt. An `order` salt shuffles the 20 displayed rows. Each hash also includes the sample identifier `issue-588-post-merge-reading-v1`. Each field separator is one NUL byte. Scores and spelling preferences play no role in the rankings. The sample is for development review of longer roots with changed spellings.

The exclusion list comes from `evaluation/experiments/issue-588/reading-key.md` in archive commit `f43560e6e6f40ab1ed2d02bf592a6679c67341c6`, tagged `archive/pr-592-v2`. The list is included so the earlier archive is optional for replay. [Earlier engine key](https://github.com/unglish/word-generator/blob/archive/pr-592-v2/evaluation/experiments/issue-588/reading-key.md)

## Replay offline

Run these commands from a local checkout containing the pinned commit. Replace `PACKET` with the path to the directory that contains `reader` and `facilitator`. The checkout may contain the archived packet. The preflight checks the source files, package manifest and protocol on disk against the pinned commit.

```sh
bun PACKET/facilitator/generate.mjs . --preflight
bun PACKET/facilitator/generate.mjs . --check
bun PACKET/facilitator/verify.mjs .
```

Bun imports the checkout's TypeScript directly. With the lockfile dependencies already installed, Node can run the same commands. Use `node --import tsx` in place of `bun`. All replay steps run locally.

The `--check` pass regenerates the full sample and compares the three Markdown files byte for byte. Run the generator without a flag to write those files. The independent verifier reads the three finished files and replays only the published draws through the public API. It checks that the spellings and pronunciations match the recorded sides, the reader files omit engine labels, and each stream contributes two fitted-A and two fitted-B rows.
