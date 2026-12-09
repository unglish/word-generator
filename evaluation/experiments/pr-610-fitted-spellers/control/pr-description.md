feat(write): add a context-free fitted writer as the #604 W4 control

## Why

#604 W4 fits writers from the CMU writer alignment. Later fitted writers need a baseline to beat: a writer that spells each sound at the rate the dictionary roots use each letter group, with no context. This PR adds that control behind the writer seam, never as the default. It is stacked on #609 (aligner v2), and its table is fitted from v2.

## What changed

- **Table.** `npm run fit:writer-tables` runs the aligner and counts its output into `src/core/writers/data/fitted-writer-v1.json`. It holds letter-group counts per sound, plus, for two adjacent sounds that one group can spell (`x` for /k s/, `le` for /ə l/), how often one group spells both. It records the aligner version (`writer-alignment-v2`), the aligned corpus digest and the input pins. Two runs give byte-identical tables (measured).
- **Writer.** `fitted-context-free` reads sounds left to right and draws a letter group at the table's rate. Where a two-sound row exists, it first draws whether one group spells both. It reads no position, stress or neighbour beyond that. A sound the table lacks takes the inventory's most frequent spelling. In English that is only /ɜ/, spelled `e`.
- **Config.** The control runs as `{ ...englishConfig, writer: "fitted-context-free", gapSpellings: [], doubling without medialOnset }`, because the table already holds doubling and common-word spellings.
- **Lint rule.** The ESLint `LanguageConfig` boundary that keeps root engines on their own config now covers `src/core/writers/` too, except `legacy.ts`, `registry.ts` and `language-adapters.ts`. `agents.md` lists the rule.
- **Docs.** `docs/fitted-writer.md`, a note in `docs/writer-seam.md`.

## Scope

English's default writer stays `legacy`. Golden fixtures are byte-identical (`npm run check` passes at the head). The control is a measuring stick, not a candidate default.

## Tradeoffs

What the control gets wrong is what having no context costs. Over 5,000 fixed roots (measured, v2 table, legacy in brackets): a consonant + silent-e group inside the root in 704 (26), such as `kreab`; /ʃ/ as `ti`, `ci` or `si` in 267 (34), such as `krati`; a doubled consonant at the start of the word in 135 (0); `c` for /s/ not before e, i or y in 126 (64); `q` without `u` in 47 (0); root-initial `ck` in 37 (0). Aligner v2 adds one new row class: `all` for /l/ (from -ically) appears in 24. On real dictionary roots it is exact 6.1% of the time against legacy's 15.2%, and writes a trigram no other word has in 32.5% against 17.1% (measured, in sample).

## Blast Radius

Only callers that set `writer: "fitted-context-free"`. The table adds 7.7 KB of JSON to the package.

## Verification

- `npm run check` on a cloud VM at the head: passed: `npm ci`, then lint, typecheck, bounded models and the test suites, about 195 s.
- Packet, failure classes, real-word score, 20 end-to-end words and coverage: kept out of the branch (`docs/experiments.md#where-evidence-lives`), for an `archive/pr-<number>` tag.
- Packet, first 20 of 48 fixed roots (default generator, morphology off, seed 604000 + 25·i):

| # | Sounds | legacy | control (v2 table) |
| ---: | --- | --- | --- |
| 1 | /ˈsnɪk/ | snick | snic |
| 2 | /ˈpæ.li:.ˌgɑn/ | palegan | palyguon |
| 3 | /ɪ.ˈvɔɪ.tə/ | ivoita | ivoite |
| 4 | /ˈpæŋ.ədʒ/ | pangage | pangcege |
| 5 | /ˈfaɪ.dəs/ | fiedas | fydes |
| 6 | /ˈθɪŋ/ | thing | thing |
| 7 | /ˈkræb/ | crab | kreab |
| 8 | /ˈrɪ.tɚv/ | riterve | riterv |
| 9 | /ˈrɔ.rɔɪ/ | roroy | roroye |
| 10 | /ˈtɚ.bəl/ | terbal | turboll |
| 11 | /ˈɪ.dʒəl.ˌfi:s.tʃəp/ | ijolfeaschap | igealphyctip |
| 12 | /pɑ.lət.ˈskeɪ.zəʊ/ | palitschayzo | palitscaso |
| 13 | /ˈdɪn.wɛs/ | dinwes | dinwes |
| 14 | /ˈkrutʃ/ | crooch | crut |
| 15 | /ˈkɛn.tɪz/ | kentis | centis |
| 16 | /ˈpraɪ.vɪ.ˌhaɪd/ | prievihide | privihid |
| 17 | /æ.lɑ.ˈtæŋ.ɛ.lən/ | alotanguelon | alloteangalan |
| 18 | /ˈkræʃ/ | crash | krati |
| 19 | /ˈhaɪ.lən.ʃɑb/ | hielanshob | hilintiab |
| 20 | /kɚ.ˈvaɪ/ | curvy | kervi |

🤖 Generated with [Claude Code](https://claude.com/claude-code)
