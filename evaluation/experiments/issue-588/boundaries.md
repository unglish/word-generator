# Boundary diagnostic

The prototype and fitted engine each agreed with the audited longest-onset rule at all 57,561 medial boundaries, both immediately after sampling and in the returned lexical roots. The five bare-lexicon development streams produced 50,000 words per engine, including 39,355 polysyllables. Each comparison uses the selected attempt's public trace. [Probe](boundary-diagnostic.mjs) · [Fitted results](boundaries-fitted.json) · [Prototype results](boundaries-sound-first.json)

| Diagnostic | Fitted sound draw | Prototype sound draw | Fitted lexical root | Prototype lexical root |
| --- | ---: | ---: | ---: | ---: |
| Audited-min3 chose a different split | 0 | 0 | 0 | 0 |
| No audited split meets the strict X5 checks | 2,094 (3.638%) | 181 (0.314%) | 209 (0.363%) | 181 (0.314%) |
| Strict X5 admits only a different audited split | 4 | 0 | 0 | 0 |

The strict check tests every split with an onset in the published 65-entry inventory, including empty. It applies the X5 legacy cluster candidate filters, junction rules and adjacent-nucleus compatibility tests to each split. Multiple candidate splits at the same boundary count as one observation. The fitted engine resolved 1,885 unsupported boundaries before returning the lexical root. The prototype resolved zero. Neither engine introduced a newly unsupported boundary between those two stages. The returned fitted roots exactly reproduce #587's 209 unsupported boundaries in 209 words. [#587 comparison and definition](https://github.com/unglish/word-generator/blob/archive/issue-587/evaluation/experiments/issue-587/README.md)

The 181 unsupported prototype boundaries occur in 181 words. Of these, 172 have a coda/onset consonant pattern that occurred among the fitted engine's 209 unsupported cases. The other nine introduce four patterns to this sample. For example, *decsquan* has /k.skw/ (four cases), *wardscry* has /rd.skr/ (three), *rolflas* has /l.fl/ (one), and *dircscra* has /rk.skr/ (one). Here the dot marks the chosen syllable break. Including the identities of both neighboring vowels distinguishes 132 prototype occurrences whose exact vowel-plus-consonant junction was absent from the baseline's unsupported results. These are diagnostic disagreements with legacy constraints. Reader judgments and pronunciation evidence are separate outcomes. [Per-pattern seed, draw, word and IPA witnesses](boundaries-sound-first.json)

## Reproduce

Use a checkout of the candidate with its evidence and installed dependencies. Prepare a separate checkout of fitted baseline commit `8a354d0f9e486063c353f65c3b909479bc1dbc5e` with its dependencies installed. Fetch the archived onset inventory once. Run these commands from the candidate checkout, setting `study` to this directory's path and `baseline` to the fitted checkout.

```sh
git fetch origin tag archive/issue-587
node --import tsx "$study/boundary-diagnostic.mjs" --engine joint-rime-onset --checkout "$baseline" --out /tmp/boundaries-fitted.json
node --import tsx "$study/boundary-diagnostic.mjs" --engine sound-first --checkout . --out /tmp/boundaries-sound-first.json
cmp "$study/boundaries-fitted.json" /tmp/boundaries-fitted.json
cmp "$study/boundaries-sound-first.json" /tmp/boundaries-sound-first.json
```

The probe reads each checkout's quality protocol and advances a continuous seeded RNG through 10,000 words per development seed exactly as in #587. It maps the raw `engineDraws.after` and returned `word.lexical.root` independently. The archived onset list is verified by SHA-256, and the probe calls the same corpus-side `inferSyllables` and `configClusterLicense` implementations that #587 used. The reference splits therefore use the corpus implementation's ARPAbet onset matching independently of each engine's sound picker.
