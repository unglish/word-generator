# PR #575 — engine contract review follow-ups

Tip: `5126b50aef4ec02288e5af4bea745a067454e515`

## Equal-length explicit ban (`5126b50aef4ec02288e5af4bea745a067454e515`)
`bannedWordFinalCodas` includes `['n','s']` with positive final weight kept.
Seed 19 lexicon morph-off 1 syl: pre-fix **freence**/fri:ns; fixed **freend**/fri:nd.
Same-cluster: ban beats weight. Different clusters: longest-match preserved (seed 284 string).

Also preserved: seed 51 nence; seed 0 wordStream stability.

## Paired 50k
**0/50000** vs origin/main. See paired-50k-equal-ban.json.
