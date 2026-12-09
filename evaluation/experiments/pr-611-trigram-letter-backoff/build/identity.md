# Identity: main (fd7d3262) against the branch

SHA-256 digests. Roots: the default generator with morphology off, each root spelled through `writeRoot` with
`createSeededRng(seed)` and a trace; each line hashed holds the written forms, the units and every traced grapheme
selection (weights and rolls). `fixedRoots`: the 5,000 fixed roots, seeds 604000 + 25·i. `roots20000`: seeds 0..19999.
`tracedWords`: 5,000 traced words (seeds 0..4999) from that writer's config (written, pronunciation, grapheme selections).

| Writer | Set | main | branch | Same |
| --- | --- | --- | --- | --- |
| fitted-pair-bigram | fixedRoots | `08ed070a129bef5c` | `08ed070a129bef5c` | yes |
| fitted-pair-bigram | roots20000 | `83fc54d4d30274a9` | `83fc54d4d30274a9` | yes |
| fitted-pair-bigram | tracedWords | `cf46f4bc9ac20c9d` | `cf46f4bc9ac20c9d` | yes |
| fitted-context-free | fixedRoots | `91388ffb49db92f5` | `91388ffb49db92f5` | yes |
| fitted-context-free | roots20000 | `f67f988c65e91b3b` | `f67f988c65e91b3b` | yes |
| fitted-context-free | tracedWords | `4de608d2893edff1` | `4de608d2893edff1` | yes |
| legacy | fixedRoots | `e9b34106d25cc33f` | `e9b34106d25cc33f` | yes |
| legacy | roots20000 | `94fa317c3fb97f12` | `94fa317c3fb97f12` | yes |
| legacy | tracedWords | `35d7b8d02977afa3` | `35d7b8d02977afa3` | yes |
| fitted-pair-trigram | fixedRoots | `90d0b1d24ce8740c` | `64bac1c7fe2ce3a4` | **no** |
| fitted-pair-trigram | roots20000 | `54c9b26fa85a2d6d` | `4d396a3486470c31` | **no** |
| fitted-pair-trigram | tracedWords | `c8491d9de99a412a` | `c8a6a871c4ddfc16` | **no** |
| defaultGenerator | tracedWords | `35d7b8d02977afa3` | `35d7b8d02977afa3` | yes |

`legacy` and `defaultGenerator` use English's default config, so their words share a digest.

# Production against scratch A

The 5,000 fixed roots spelled by the branch's `fitted-pair-trigram` and by the scratch chain with `letterBackoffProb`
(idea A) fitted from the same aligned corpus (SHA-256 0ce2…6090), both through `writeRoot` with a trace.

Pair sequences that differ: 0 of 5000. Traced weight lists that differ (compared as exact
decimal strings): 0. Traced rolls that differ: 0.
