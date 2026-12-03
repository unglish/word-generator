# Paired English spelling review for issue 586

The public generator ran once per development draw in each revision. All four profiles in `evaluation/quality/protocol.json` contributed five independent streams of 10,000 words. Each stream used its published seed, options and continuous RNG. The baseline was `8ca7a91c308143a5c0e0354a414d1eff5ca5be7a`. The candidate was `aace65ae4ee356076b68e335256aa8d511112124`. Both sources came directly from their Git trees.

## Results

| Screened spelling | Positions | Baseline matches | Candidate matches | Changed |
| --- | ---: | ---: | ---: | ---: |
| ck for /k/ | 1,541 | 254 | 524 | 270 |
| tch for /tʃ/ | 547 | 0 | 184 | 184 |
| dge for /dʒ/ before vowel-owned e | 219 | 0 | 38 | 38 |

The screen counted each stressed open root syllable with its vowel spelled by one owned letter and the next singleton onset immediately followed by a vowel-owned vowel letter. English supplies æ/a, ɛ/e, ɪ/i, ʌ/u, ɑ/o, and ʊ/u. The dge row additionally requires the following vowel to begin with e. These context denominators include ordinary and alternate spellings, and positions where the projected spelling, quotas, budgets, or draw keep the existing letters. The broader context and dictionary comparisons are distinct measurements.

The 492 changed words each gained one letter. There were 365 bare words, 101 suffixed words, 17 prefixed words and nine with both a prefix and suffix. The 50,000 forced monosyllables had zero edits. Every paired draw matched on the lexical root and assembled lexical word, realized syllables, IPA, root selection and retry counts, structural trace, syllable plan, and selected grapheme choices.

An independent deep comparison of every public word and its entire trace found 199,508 identical payloads. Each of the other 492 had a visible spelling change. Differences were confined to the spelling and its trace, including the assembled and emitted root spelling and final spelling-budget record for the 127 words with affixes. Both golden fixtures replayed after updating one fitted-engine spelling, *bachat* to *batchat* (/ˈbæ.tʃət/, seed 4, draw 19). Every per-stage draw count stayed equal.

We replayed every changed draw by its stream key in both revisions. The 492 pairs reconciled base and final letters, the ownership of the new letters, the full root spelling after affix attachment, all emitted affix parts, and both clean and hyphenated spellings. The marginal length score stayed equal. No exceeded base or finished-word spelling budget grew. Tracing on and off produced equal spellings. In all 38 dge examples /dʒ/ owns the new dg sequence and the next vowel retains its original e.

Three default-lexicon review pairs illustrate the contexts.

| Before | After | IPA | Development seed | Zero-based draw |
| --- | --- | --- | ---: | ---: |
| bacage | backage | ˈbæ.kʰədʒ | 69212153 | 631 |
| hachers | hatchers | ˈhæ.tʃɚz | 101601885 | 1695 |
| pujers | pudgers | ˈpʰʌ.dʒɚz | 2089697863 | 3311 |

In *hatchers*, the unchanged suffix is s. A suffixed dge example is *mijelted* to *midgelted* at seed 2089697863, draw 8151. Its root changed from *mijelt* to *midgelt*, and its ed suffix survived. The spelling-trigram divergence against the filtered ordinary dictionary fell from 0.139943 to 0.139599 bits in the default lexicon sample. See the four-profile values in `written-trigrams.json`.

## Replay

Use the package's installed Node dependencies and Python 3. Set `packet` to this packet's absolute directory, `baseline` to a clean checkout of the baseline above, `candidate` to the issue 586 implementation, and `out` to an empty scratch directory. Run from the candidate checkout.

```sh
mkdir -p "$out"
for profile in lexicon-default lexicon-bare monosyllables-bare text-default; do
  node --import tsx "$packet/capture.mjs" "$baseline" "$out/before" "$profile"
  node --import tsx "$packet/capture.mjs" "$candidate" "$out/after" "$profile"
  node --import tsx "$packet/trace-diff.mjs" "$baseline" "$candidate" "$profile" "$out/results"
done
python3 "$packet/compare.py" "$out/before" "$out/after" "$out/results"
python3 "$packet/report.py" "$out/before" "$out/after" "$out/results"
node --import tsx "$packet/verify.mjs" "$baseline" "$candidate" "$out/results"
python3 "$packet/distribution.py" "$candidate/data/cmu/ordinary/trigrams.json" \
  "$out/before" "$out/after" "$out/results/written-trigrams.json"
```

`changed-pairs.json.gz` contains all 492 changes and their selection keys, lexical position, realized IPA, emitted root and affix parts, pre- and post-edit ownership references, and root spelling. `coverage.json` includes unchanged control words. `summary.json` holds counts by vowel, mode and form. `ownership.json` reports the exhaustive changed-word verification.

## Audited dictionary and standard quality comparison

[Corpus alignment methods and controls](corpus/README.md) give the conditional rates used for the English settings. `ck` uses the rounded two-, three- and longer-root rates (72/78, 29/40 and 9/31). For `tch`, the individual length strata are small, so all lengths use the pooled 21/28. Before vowel-owned `e`, `dg` uses 9/14, 3/7 and 0/15.

The [standard development quality report](quality-comparison.md) was captured just before committing the candidate. Its 106 generator files, 11 evaluator files, nine reference files and two package files were individually compared byte for byte with the clean candidate checkout. The source digest in its manifest is `a15824decc5e189fb2cac486ab117e87fd550ef515add10c6fe50139195e58bb`. The separate paired replay above was run on the two immutable revisions.
