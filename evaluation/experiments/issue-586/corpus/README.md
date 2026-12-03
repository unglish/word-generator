# Short-vowel closure spellings in audited English roots

This is the initial reference screen for PR #590. The [reviewed root contexts](review-context.md) remove unsupported windows and the [following-vowel fit](followers/README.md) gives the current English proposals.

The #568 archive has 20,851 distinct stems representing 42,670 surface types. The unit below is one position per distinct stem pronunciation. A candidate is a single /k/, /tʃ/ or /dʒ/ between adjacent vowel nuclei within the stem. At eligible positions the left vowel carries primary or secondary stress and has a one-letter spelling. The six phone-to-spelling pairs are AE → a, EH → e, IH → i, AH → u, AA → o and UH → u. Results for the original four-vowel policy excluding AA and UH are also recorded in the JSON files.

CMU provides the spelled word and its phone string. Its rows carry inferred syllable splits but no authoritative phone–letter alignment. Two spelling screens pair a grapheme window with a phone window. The ordinal screen requires equal numbers of written vowel groups and pronounced nuclei, a full one-letter left group, and the next vowel group at the corresponding ordinal. The independent unique screen uses a single matching written and phonological window within the word. Where these screens require a following vowel letter, the regular expression uses a, e, i, o, u or y.

| Sound and comparison | Ordinal, all lengths | Unique, all lengths | Ordinal, two syllables | Ordinal, three syllables |
| --- | ---: | ---: | ---: | ---: |
| /k/, ck among c/k/ck | 110/149 | 119/180 | 72/78 | 29/40 |
| /tʃ/, tch among ch/tch | 21/28 | 23/30 | 16/21 | 4/5 |
| /dʒ/, dg before written e among g/j/dg before e | 12/36 | 12/43 | 9/14 | 3/7 |

The JH window counts *budget*, *fidget*, *widget* and *gadget*. Its surface spelling includes dge because the following nucleus already begins with e. Ordinary readings include *legend* and *tragedy* before e, and *magic* and *rigid* before i. Across the four-vowel subset the ordinal screen finds no dg before i and 44 g. Across all six vowels, dg + vowel group also occurs before y in four stems. The data do not support a blanket dge before an arbitrary following letter. *Badger* is stripped to *badge* in the audited corpus. *Pocket* uses the AA → o mapping, which contributes 29 ck versus one c among the direct alternatives. *Hatchet* and *kitchen* illustrate tch. *Duchess* and *lecher* use ch.

Among unstressed contexts with the same left phone-to-letter mappings and the same recognized alternatives, the ordinal screen finds ck at 4/149, tch at 0/2 and dg before e at 0/3. After a stressed diphthong or tense vowel written with a corresponding vowel digraph, the observed closure counts are 0/26 for ck and 0/6 for tch. No dg-before-e example met that control's conditions. Small counts merit caution.

These rates are conditional on the recognizable alternatives. The unrestricted ordinal counts in reference.json include other correspondences such as t in *natural* and the ckl consonant-letter group in a spelling that ends in -ckle. Such groups do not match the proposed writer's local source and next-vowel conditions. Because a writer also has a per-word spelling budget, length score and affix conditions, its configured proposal probability and the realized fraction across all qualifying words may differ.

## Reproduce

Run from a checkout holding tag archive/pr-568, with Python 3. Input and output paths can point at a temporary directory.

```sh
git show archive/pr-568:evaluation/experiments/x5-syllabified-root-reference/run/mapped-roots.jsonl.gz > mapped-roots.jsonl.gz
python3 reference.py mapped-roots.jsonl.gz > reference.json
python3 sensitivity.py mapped-roots.jsonl.gz > sensitivity.json
python3 controls.py mapped-roots.jsonl.gz > controls.json
```
