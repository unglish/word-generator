# Where the fitted English engine places syllable boundaries

**Decision for #588.** Use the audited longest-onset rule as the first pre-stress rule in the opt-in prototype. On the shipping engine it reproduced every one of 57,561 medial boundaries in 50,000 selected bare roots. Applying the rule to finished roots alone would therefore give no benefit on this sample. The open experiment is whether choosing the *sounds* from the total consonant count between vowels, before assigning those consonants to syllables, improves the resulting words. Keep the fitted default, writer and root chooser as the comparison. Judge the prototype on paired examples, pronunciation, spelling, retries and throughput. [#587](https://github.com/unglish/word-generator/issues/587) · [#588](https://github.com/unglish/word-generator/issues/588) · [#572](https://github.com/unglish/word-generator/issues/572)

## Same phones, two sets of boundaries

On merged main at `06c0becb`, generate 10,000 traced bare lexicon words from each of the five development RNG streams. For each selected root, keep the lexical phone identities in their original order and hide the supplied split. Between two vowels, give the following syllable the longest suffix of the consonant run licensed as an English onset. The inventory includes the empty onset and initial onsets observed in at least three distinct spellings in the 20,851-stem audited reference (65 entries in total). The rule receives no spelling, stress, random draw, or planned coda length. The comparison verifies that every phone and nucleus keeps its index. CMU supplies the onset evidence rather than annotated gold breaks. [X5 boundary policy](../../../docs/cmu-syllabified-reference.md) · [Protocol](../../quality/protocol.json)

| Words or boundaries that changed | Fitted default | Legacy control |
| --- | ---: | ---: |
| All drawn words | 0 / 50,000 | 15,041 / 50,000 (30.08%) |
| Words with two or more syllables | 0 / 39,355 | 15,041 / 39,355 |
| All medial boundaries | 0 / 57,561 | 17,111 / 57,561 (29.73%) |
| One consonant between vowels | 0 / 37,599 | 12,623 / 37,424 |
| Two or more consonants | 0 / 19,962 | 4,488 / 20,107 |
| No consonant | 0 observed | 0 / 30 |

Each draw counts once, including 10,645 monosyllables per engine. Boundary counts include every adjacent pair of nuclei. Across the five fitted streams there were respectively 11,472, 11,520, 11,455, 11,711 and 11,403 medial boundaries. All were classifiable. An independent implementation stripped the phones down to their sound strings, located the vowels itself, and reproduced the fitted counts. Changing only the engine to `legacy-weighted` in that implementation reproduced the earlier X5b disagreement count exactly. [Results and per-seed counts](results.json) · [Independent control and examples](control.json) · [Original X5b report](https://github.com/unglish/word-generator/blob/archive/issue-555-x5b/evaluation/experiments/x5b-syllable-convention/README.md)

Dots mark lexical splits. These examples use seed `2380207674` and zero-based draw indices. The spelling in each row identifies the original draw.

| Engine | Draw | Spelling | Supplied | Derived |
| --- | ---: | --- | --- | --- |
| Fitted | 2 | driteked | drɪ.tɛ.kɛd | drɪ.tɛ.kɛd |
| Fitted | 6 | ransont | rən.sɔnt | rən.sɔnt |
| Legacy | 5 | tedgess | tɜdʒ.ɛs | tɜ.dʒɛs |
| Legacy | 23 | fiteexibac | fɪ.ti:gz.ɪb.ək | fɪ.ti:g.zɪ.bək |
| Legacy | 2439 | clagil | klæ.ʒɪl | klæʒ.ɪl |

### Why the fitted result differs from the legacy result

The fitted English onset table was trained using this same syllabification policy. Its medial rows condition the following onset on the last phone of the preceding syllable. The sampler prefers a supported outcome of the planned length and can fall back to another supported length. The initial `engineDraws` trace already matched the audited rule at all 57,561 boundaries in the selected attempts, although 1,937 boundaries (3.37%) had different realized coda or onset lengths from the plan. This explains why a new pass over the selected phones has little leverage. A new sampler could produce consonant runs outside the set observed here. [Fitting](../../corpus/build-fitted-engine-data.ts) · [Onset sampling](../../../src/core/engines/fitted-common.ts) · [Root construction](../../../src/core/engines/joint-rime-onset.ts)

## Which spelling, stress and repair decisions were exposed?

The writer trace identifies which consonant owns each printed cue. The baseline below covers 81,242 consonant phones between fitted-engine nuclei. A marked phone counts once. The last column counts marked phones that would have changed syllable membership.

| Cue | Attributable marked phones | Moved |
| --- | ---: | ---: |
| Ordinary doubled letters | 2,127 | 0 |
| /k/ written ck | 419 | 0 |
| /tʃ/ written tch | 46 | 0 |
| /dʒ/ in a dge spelling | 14 | 0 |

For 12 of the 14 `dge` cases the consonant owns `dg` and the following vowel owns `e`, as in *drudgen*. In the other two the consonant owns all three letters, as in *modgemas*. The counters set aside 2,603 ambiguous or discontinuous letter spans and 153 deleted spellings. No consonant moved in those groups either. Examples are keyed by seed, draw and boundary, including *stellat*, *pricke* and *tratchla*. [Spelling witnesses](examples.json) · [Full public traces](witness-traces.jsonl.gz)

No fitted syllable changed its operational weight with the lexical phones held fixed. The same held when recalculating weight from the earlier nucleus recorded in the stress trace. There were zero additional boundary repair edits under the derived split. Replaying the deterministic structural repairs on later lexical forms edited the same four roots under both splits. That replay describes sensitivity to stage order. The prototype must generate words to measure resulting stress and repairs. Reader preference requires a paired reading or listening study.

The separate X5 configuration diagnostic admitted the audited split at 57,352 boundaries. At the other 209, in 209 words, it also rejected the supplied split and found no alternative satisfying both the onset inventory and its configuration checks. For example, *cordrede* retained /kɔr.dri:d/. That diagnostic includes the legacy cluster candidate filters. Using it as a hard veto would reject examples the fitted default already produces. In #588, trace any new unsupported junctions separately from these existing disagreements. [Boundary and repair counters](results.json) · [Diagnostic definition](../../corpus/syllabified-reference.ts)

## Reproduce

Use Node 24.22.1 and npm 11.19.1. Run from a fresh checkout of the archive tag. `compare.ts` uses the existing corpus boundary implementation. `control.ts` classifies English consonants and vowels and reconstructs the split independently. Both use the public word generator, continuous seeded RNGs and the published development cohort. The held-out validation seeds remain available for a future default decision.

```sh
git fetch origin tag archive/issue-587
git switch --detach archive/issue-587
npm ci
study=evaluation/experiments/issue-587
out=$(mktemp -d)
node --import tsx "$study/compare.ts" --out "$out"
node --import tsx "$study/control.ts" --out "$out"
for file in results.json examples.json witness-traces.jsonl.gz control.json; do
  cmp "$study/$file" "$out/$file" || exit 1
done
```

The committed onset list was extracted from `onsets.minimumThree` in the decompressed `reference.json.gz` at `archive/pr-568`. The SHA-256 of the decompressed source is `cb2ddaf27a0ac1837a55df3ff8c4e50f26a3005164990e2b76294fd148d8c14a`. Each stream's fingerprint covers spelling, pronunciation, raw phones and stress, both sets of coda lengths, and the root selection. [Reference manifest](https://github.com/unglish/word-generator/blob/archive/pr-568/evaluation/experiments/x5-syllabified-root-reference/run/manifest.json)

Two complete runs produced byte-identical copies of all four output files. The independent counter also agreed with the primary implementation on every seed's word, boundary and movement totals. Every archived spelling example was checked against its selected word's full public trace.
