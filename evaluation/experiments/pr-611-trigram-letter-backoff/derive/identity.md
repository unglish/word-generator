# Identity: main, the previous commit and this one

SHA-256 digests from `probes/identity.ts`, run on all three checkouts. Roots: the default generator with morphology
off, each root spelled through `writeRoot` with `createSeededRng(seed)` and a trace. Each hashed line holds the
written forms, the units and every traced grapheme selection (weights and rolls). `fixedRoots`: the 5,000 fixed
roots, seeds 604000 + 25·i. `roots20000`: seeds 0..19999. `tracedWords`: 5,000 traced words from that writer's config.

| Writer | Set | main fd7d3262 | 3603adf0 | 44d598fb | 44d598fb equals |
| --- | --- | --- | --- | --- | --- |
| fitted-pair-bigram | fixedRoots | `08ed070a129bef5c` | `08ed070a129bef5c` | `08ed070a129bef5c` | 3603adf0, main |
| fitted-pair-bigram | roots20000 | `83fc54d4d30274a9` | `83fc54d4d30274a9` | `83fc54d4d30274a9` | 3603adf0, main |
| fitted-pair-bigram | tracedWords | `cf46f4bc9ac20c9d` | `cf46f4bc9ac20c9d` | `cf46f4bc9ac20c9d` | 3603adf0, main |
| fitted-context-free | fixedRoots | `91388ffb49db92f5` | `91388ffb49db92f5` | `91388ffb49db92f5` | 3603adf0, main |
| fitted-context-free | roots20000 | `f67f988c65e91b3b` | `f67f988c65e91b3b` | `f67f988c65e91b3b` | 3603adf0, main |
| fitted-context-free | tracedWords | `4de608d2893edff1` | `4de608d2893edff1` | `4de608d2893edff1` | 3603adf0, main |
| legacy | fixedRoots | `e9b34106d25cc33f` | `e9b34106d25cc33f` | `e9b34106d25cc33f` | 3603adf0, main |
| legacy | roots20000 | `94fa317c3fb97f12` | `94fa317c3fb97f12` | `94fa317c3fb97f12` | 3603adf0, main |
| legacy | tracedWords | `35d7b8d02977afa3` | `35d7b8d02977afa3` | `35d7b8d02977afa3` | 3603adf0, main |
| fitted-pair-trigram | fixedRoots | `90d0b1d24ce8740c` | `64bac1c7fe2ce3a4` | `64bac1c7fe2ce3a4` | 3603adf0 |
| fitted-pair-trigram | roots20000 | `54c9b26fa85a2d6d` | `4d396a3486470c31` | `4d396a3486470c31` | 3603adf0 |
| fitted-pair-trigram | tracedWords | `c8491d9de99a412a` | `c8a6a871c4ddfc16` | `c8a6a871c4ddfc16` | 3603adf0 |
| defaultGenerator | tracedWords | `35d7b8d02977afa3` | `35d7b8d02977afa3` | `35d7b8d02977afa3` | 3603adf0, main |

The trigram equals 3603adf0 on every set, weights and rolls included. Every other writer and the default generator
equal main. Full digests are in `identity-*.json`.

`variants-speed.json` and `variants-speed-2.json` also hold the trigram fixed-roots digest for each chain variant
tried; all equal `64bac1c7fe2ce3a4…`, the 3603adf0 digest.
