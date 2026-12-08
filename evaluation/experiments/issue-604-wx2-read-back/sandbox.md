# Clean reproduction runs

Two throwaway boat.dev sandboxes ran this experiment from its pinned inputs with
`node --import tsx`. Each step below exited 0 unless stated.

## Inputs, rebuilt from pins (both runs)

| Input | SHA-256 |
| --- | --- |
| `cmudict.dict` | `81917843c7f44ce2b094ac63873c2c7a4cf802040792c455ba3ca406891c3d22` |
| SCOWL 2020.12.07 | `5587667caa20c4891390c2d42dbb4d5c4c3f41bee77af1457ece3ba23fb859cc` |
| WordNet 3.0 | `640db279c949a88f61f851dd54ebbb22d003f8b90b85267042ef85a3781d3a52` |
| Phase 1 root ledger, built at `0de88f5c` (digest `2eacf788…`) | `89fd0e23a0821c2cb628dcc7ce3ea09f9339b5207f51a809be9c6759bb6d1e22` |
| W3 aligned corpus (`npm run align:writer-roots`, 20,848 aligned, 3 not) | `521278ea4f64d9987126885266738cc2080508743789b89acb83a302d2cf1c13` |

The ledger and the aligned corpus are byte-identical to the copies used locally.

## Run 2, commit `6f421ef9`: every committed output

| File | SHA-256 | Matches the committed file |
| --- | --- | :---: |
| `blind-spots.md` | `5893aa7ad75a385d220570fcc54b1841af1c8c1b39024094f925aa915fb651f9` | yes |
| `ceiling.md` | `ec7537fdf5de10277c345982a7106a9f90f679f4b0db3da1a8e22e91400a6474` | yes |
| `ceiling-left-first-vowel.md` | `e46480c9b0710ccc3f6b3797739c006253a70dfc27b2863d4f331e990efd9176` | yes |
| `ceiling-left-last-split.md` | `2fb730c4f2cc06972ebeb8ef27b9243a1e1266a3d0bec555479562cac62dc5a3` | yes |
| `inventory-breakdown.md` | `e593cde64d7cca78a42d945107fa1bd91370d99150066903f5bbecc50343badc` | yes |
| `legacy.md` (5 replicates; 133 s wall, 138 s user) | `e3a1dfa349808e49850c78a05032ae4b6b9941902557e2f597a3ee71e3f15a6b` | yes |
| `witnesses.md` | `584ed8bd103a5f204b0b1f27297ccd19019f7b944960f0d7aba70d182471c13c` | yes |
| `witnesses-left-first-vowel.md` | `82f291eeba8fbe21d81bb5feb9c4b38c51003f32eeb0e8bc87bce8ba54943cc4` | yes |
| `witnesses-left-last-split.md` | `c2c3dfa741188cfb0b2f09ddcbf63b695198d7a406cf379d8bde16b957718176` | yes |
| `witnesses.jsonl` | `50796d8aaec5ac88e8d3f73aac2998a29257332783dc26358a8e4585347a41dc` | yes, after the fix below |

The run's last step, a checksum comparison, failed on `witnesses.jsonl` only.
Bun and node write it differently: bun gives `562a7f72…`, node gives
`50796d8a…`, on this machine and in the sandbox. A leaf-by-leaf comparison found
11 floating-point values that differ, by at most 3.7e-15 relative, and nothing
else. Each runtime is deterministic. The markdown reports print fewer digits,
so they match across both. The committed `witnesses.jsonl` is now the node
output.

## Run 1, commit `884039b7`: large per-root outputs not committed

The reader, scores and thresholds are unchanged between `884039b7` and
`6f421ef9`. `legacy.md` and `ceiling.md` from run 1 have the same hashes as in
run 2.

| File | Size | SHA-256 |
| --- | ---: | --- |
| `ceiling.jsonl` | 7,511,287 bytes | `9e0a4d03a9b5facce7d8ba6e3ba340270e5fb9dc44f23c73b29a417f5866ce6a` |
| `legacy.jsonl` | 43,600,864 bytes | `063a8c8ff0744b22cca14af5aac5da4933c2b5278e30e24eb59f103b4fc89158` |
