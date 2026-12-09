## Why

Issue #604 rebuilds the writer, the step that spells a root's sounds, from real spellings. The pair bigram reads one letter-and-sound pair back. A pair trigram reads two back. It is the next candidate the maintainer will judge by reading. Nothing changes English's default output.

## What changed

- `fitted-pair-trigram`, a new writer that is not the default. Each pair's chance depends on the two pairs before it. It backs off to the bigram and then to the pair's overall share, with the bigram's smoothing. It draws a whole root at once, like the bigram.
- One model, two orders. `fitted-pair-chain.ts` holds the pair model and sampler once. The bigram and trigram files only name them. The bigram's spellings, traced weights and rolls are unchanged.
- `npm run fit:writer-tables` also writes `fitted-pair-trigram-v1.json`: 182 KB, 57 KB gzipped, every count kept, byte-identical across runs. In `dist`, tsc re-spaces it to 249 KB.
- Tests for determinism, the seam contract, a hand-worked order-3 table, the fallback, and the bigram pinned to its old spellings. Docs updated in `docs/fitted-writer.md`.

## Tradeoffs

- Held out by the scorer's folds, it spells 46.9% of dictionary roots exactly, against 25.7% for the bigram and 15.2% for `legacy`. When word families share a fold, that drops to 40.4%, against 24.8% for the bigram. Part of its gain comes from relatives in other folds.
- It copies more. 12.3% of generated roots with five or more pairs contain a run of five pairs from one dictionary root. The bigram gives 8.7% and `legacy` 7.2%.
- About 76 µs per root, against 37 for the bigram and 23 for `legacy`. Joining the two orders also slowed the bigram, from about 22 µs to 30.

## Blast Radius

The trigram runs only when a config names it. The bigram's output is unchanged. `legacy` and the golden output are untouched.

## Verification

- `npm run check` and `npm run build` passed at c6dc4602 on a clean VM.
- First 20 rows of a packet no one had read (default generator, morphology off, seeds 804000 + 25·i, roots held fixed):

| # | Sounds | legacy | bigram | trigram |
| ---: | --- | --- | --- | --- |
| 1 | /ˈkaʊ.swəld/ | couswald | couseuild | cousewled |
| 2 | /pɚ.ˈti:/ | purty | pirti | partee |
| 3 | /ˈdun/ | dune | dune | dune |
| 4 | /ˈsəʊʒ.mɛd/ | soasmed | sosmed | sosimed |
| 5 | /ˈhʌ.ˌleɪ.ʃənt/ | holaysant | hullationt | hullaciant |
| 6 | /ˈwɚ.ðɚ/ | wurthor | worther | worther |
| 7 | /təl.ˈfɚ/ | talfor | tilfer | telfer |
| 8 | /ˈstræŋ/ | strang | strang | strang |
| 9 | /ˈsaɪ.laɪ/ | sily | sily | sily |
| 10 | /ˌɔ.ˈnu/ | onue | aunew | onew |
| 11 | /ʃæŋ.ˈgrɪ.rə/ | shangrira | shangrera | shangrira |
| 12 | /ˈgri:m/ | greme | grym | greme |
| 13 | /ˈfɔ.ləst/ | folast | fallast | fallast |
| 14 | /mɛ.ˈspɛnd/ | mespeand | mespend | mespend |
| 15 | /ˈweɪ.ʃət/ | washat | watiot | watiate |
| 16 | /bɔɪn.ˈdʒɚ/ | boinjer | boinger | boynger |
| 17 | /ˈræn.brɑnd/ | ranbrand | ranbrond | ranbrond |
| 18 | /ˈsəʊ.sɛ.ˌri:/ | sowsery | sosery | socery |
| 19 | /ˈbræm/ | bram | bram | bram |
| 20 | /ˈprəʊt/ | prote | prot | prote |

- The full packets, failure classes, both held-out tables, the copying measure and coverage are in the evidence tag. Keep them under `archive/pr-<number>`.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
