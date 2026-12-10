# Evidence for #617: the trigram's join table (#604 W5)

- `packet/packet.md`: the review packet. It covers seeds 2,604,000–2,607,999 in three versions: before (`047624cd`), the earlier version (`fbdd3011`) and this PR. The packet was made at `30c68548`, whose trigram output and weights hash the same as the PR head `4cba84ca` over 4,000 seeds.
- `packet/measures.txt`: every band for the three versions, on 16,000 roots from seed 7,604,000.
- `packet/*.mts`, `packet/*.py`: the scripts that made the packet.
- `report/head1-*.md`, `report/head2-*.md`: `npm run report:writer-rules` at #616's head (trigram and `legacy`) and at this PR's head (trigram).
- `report/hash-*.json`: output and weight hashes over 4,000 seeds for each writer, at #616's head, this PR's head and `30c68548`.
