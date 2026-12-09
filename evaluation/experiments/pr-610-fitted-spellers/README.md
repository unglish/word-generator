# PR #610: fitted spellers (#604 W4)

Evidence for [#610](https://github.com/unglish/word-generator/pull/610). Nothing
here merges to `main`.

| Folder | Writer | Start with |
| --- | --- | --- |
| `control/` | `fitted-context-free` | `NOTES.md`, `packet.md` |
| `pair-bigram/` | `fitted-pair-bigram` | `NOTES.md`, `packet-604000.md`, `packet-704000.md`, `classes.md`, `heldout.md` |
| `pair-trigram/` | `fitted-pair-trigram` | `NOTES.md`, `packet-804000.md`, `classes.md`, `heldout.md`, `copying.json` |

Each packet holds 48 roots at fixed seeds with the roots held fixed, so only
the writer changes between columns. No row was chosen by hand.

The probe scripts in each `probes/` folder were run from a scratch folder
beside the repository. They read the pinned CMU source and the phase-one root
ledger from paths given on the command line or in the environment, so they need
those paths adjusted before they run again.

The aligned corpus (`aligned.jsonl`, 17 MB) is left out. `npm run
align:writer-roots` rebuilds it, and the fitted tables record its digest.

The scratch columns in `pair-trigram/` that key vowels by stress were never
built in a branch. They did not fix the vowel errors they targeted.
