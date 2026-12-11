# Evidence for #620 (#604 W6: pair trigram becomes English's writer)

- `packet/`: the W6 review packet at `f2149f57` (legacy beside the trigram, 192 seeds, acceptance cases, #536 detail, rule reports, guide measures) with its scripts and raw tables.
- `report/measures.txt`: 20,000-word measures on the branch under Node, and the 20 paired words.
- `report/probe-short.txt`, `monos-trigram.txt`: short-monosyllable and word-start counts behind #619 and the recalibrated floors.
- `report/hash-*.json`: `legacyEnglishConfig` against old `main` over 4,000 seeds (byte-identical).
- `report/rules-*.md`: `npm run report:writer-rules` for both writers.
- `report/boat-review.json`: `test:review:e2e`, `test:review:db`, `test:review:smoke` on a fresh Ubuntu VM at `79a484fd`, all exit 0.
