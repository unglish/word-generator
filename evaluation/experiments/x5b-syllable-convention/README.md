# X5b: syllable convention and `ER` (measurement report)

Refs [#555](https://github.com/unglish/word-generator/issues/555), item X5b. This
is a measurement spike for the maintainer to decide from. It changes nothing in
`src/`, and golden output is untouched. The recommendation at the end is the
author's, and is marked as such.

**Inputs.** The X5 mapped rows and reference report from `archive/pr-568`
(`run/mapped-roots.jsonl`, sha256 `11370761…0308`; `run/reference.json`,
`cb2ddaf2…c14a`, the same hashes as the X5 manifest). Generation is regenerated
on `main` at `aa91559a` through the public `generateWord` API: the five
`lexicon-bare` **development** seeds, 10,000 words each, 57,561 medial
boundaries. No validation seeds were used.

**Reproduction check.** The X5 default rule (*audited-min3*, written **m3**
below) matches **40,450 of 57,561** generator boundaries, the figure #568
reported. [`probe.ts`](probe.ts) run twice gives byte-identical
`results.json` (sha256 `f18c0d3e…1146`) and `examples.md` (`be5c4493…484f`).

**No metric stopping rules.** Each rule below was written once from a
phonological argument, before its agreement was known. No rule was tuned
toward a number.

---

## Finding that frames Question 1: the generator's split is not a convention

`plan_shape` (`distributePhonemes`) fixes every medial split before any
phoneme is chosen. In 99.3% of boundaries the supplied split equals
`trace.syllablePlans` (for example, `1+0` supplied with `1+0` planned 12,842
times, and `0+1` with `0+1` 24,549 times; see `generatorSplits.splitByPlan`).
The split therefore comes from two sources:

- **The length draw**, which ignores stress and vowels
  (`src/core/generate.ts:275-305`, `368-400`). The weights are mid-word coda
  0/1/2/3 = 6000/3000/900/100 and onset after a coda 0/1/2/3 = 30/675/125/80
  (`src/config/weights.ts:41-54`, `80-87`). By itself the draw gives a `1+0`
  split at about 1% of two-syllable medial boundaries (0.30 × 30/910), or 5%
  with the `long` onset table.
- **Budget trimming** in `tweakConsonantPlanToBudget`
  (`src/core/generate.ts:403-551`). It removes a segment with weight
  1/weight(current length). An onset of one has weight 1/675 and a coda of one
  has 1/3000 (`:522`, `:533`), so trimming a `1+1` boundary strips the onset
  4.4 times as often as the coda. In lexicon mode the root edges are fixed
  (`:412-413`), so only medial slots absorb the trimming.

Observed: **22.3%** of medial boundaries are `1+0` (12,842 of 57,561). Almost
all of them must come from budget trimming, not from the length draw.

The result is a near coin flip in identical contexts. It also follows lexical
stress only loosely, which fits syllable weight (a coda makes a syllable
heavy, `src/core/syllable-weight.ts:79,91`) attracting stress after the split
has already been made. For a lone medial consonant the generator chooses the
coda in these shares:

| Left vowel | Stress (left>right) | Coda share | n |
| --- | --- | ---: | ---: |
| checked (ɪ ɛ æ ʌ ʊ ɜ) | primary > unstressed | 48.6% | 8,931 |
| checked | primary > secondary | 42.5% | 2,482 |
| free | primary > unstressed | 38.3% | 6,112 |
| checked | unstressed > unstressed | 25.6% | 2,914 |
| schwa | unstressed > unstressed | 24.6% | 3,096 |
| checked | unstressed > primary | 20.4% | 2,401 |

Contrasting pairs from seed 2380207674: *vicker* /ˈvɪk.ɚ/ and *siler*
/ˈsɪ.lɚ/; *moppop* /ˈmʌp.əp/ and *chata* /ˈtʃæ.tə/; *seppel* /ˈsɛp.ˌɛl/ and
*glepong* /ˈglɛ.ˌpʌŋ/.

---

## Question 1: options

### Agreement and table movement

The reference tables use the surface weighting: 97,581 onset events and
97,581 rime events, of which 54,911 are medial. "Mass moved" is half the sum
of the absolute cell differences against m3. "Gen mismatch" is the same
distance, measured on the 50,000 generated roots, between tables built from
the generator's supplied split and tables built from the rule. It is the
size of the unit mismatch that E2 would fit across.

| Rule | Agreement (57,561) | Lone C (37,424) | 2+ C (20,107) | Words with a mismatch (50k) | Ref onset: cells changed, mass | Ref rime: cells changed (+new/−gone), mass | Gen mismatch onset / rime |
| --- | ---: | ---: | ---: | ---: | --- | --- | --- |
| **m3** (X5 default) | **70.3%** (40,450) | 66.3% | 77.7% | 15,041 | – | – | 13.8% / 14.0% |
| A1 close a stressed checked vowel | 67.7% (38,995) | 62.0% | 78.4% | 16,034 | 144, 9.3% | 172 (+49/−6), 10.6% | 2.6% / 16.2% |
| A2 close a checked vowel, any stress | 62.0% (35,712) | 53.6% | 77.7% | 17,801 | 173, 12.0% | 224 (+62/−9), 13.9% | 5.4% / 19.4% |
| A3 Wells stress attraction | 59.3% (34,128) | 57.3% | 62.9% | 20,473 | 122 (−18), 24.2% | 918 (+538/−2), 22.7% | 14.8% / 17.2% |
| A4 Wells after checked vowels only | 65.2% (37,508) | 62.9% | 69.3% | 17,425 | 117 (−6), 12.9% | 403 (+227/−1), 11.8% | 5.3% / 15.1% |
| A5 lone C after stress → coda | 63.4% (36,496) | 55.7% | 77.7% | 18,152 | 59, 18.3% | 491 (+204/−1), 18.3% | 11.2% / 15.7% |
| Bound: maximal coda | 43.0% (24,727) | 35.6% | 56.6% | 24,953 | 185 (−49), 41.3% | 1,281 (+787/−20), 39.6% | 27.2% / 25.7% |

Under m3 there are 371 reference onset cells and 1,589 rime cells. Each rule
is applied the same way to both populations. Licensing uses the audited-min3
onsets and a matching inventory of 74 codas, each the final coda of at least
three audited stems.

**Learned upper bound** (`oracle`). For each feature key, take the
generator's majority split on the three trial seeds and score it on the two
confirmation seeds. On those seeds m3 scores 70.2% (16,219 of 23,114).

| Features | Keys | Held out | In sample |
| --- | ---: | ---: | ---: |
| cluster length + vowel class + flanking stress | 81 | 68.6% (15,862) | 68.6% |
| exact cluster + vowel + flanking stress | 7,298 | **71.8%** (16,606) | 76.7% (overfit) |

### A. Fit the reference to the generator's convention

- **Agreement.** No phonologically motivated rule beats m3. The best, A1,
  falls to 67.7%. It gains the *vicker* cases and loses the equally common
  *siler* cases (see `examples.md`, last table). The most any rule could do,
  learned from the generator's own draws, is about 72% held out.
- **Defensibility.** A1 is the standard defensible variant: a stressed
  checked vowel must be closed, which resolves the ambisyllabic consonant
  into the coda (Hammond; Wells 1990 in its narrow form). A3 is Wells's full
  rule. Both are sound phonology. They simply are not what the generator
  does, because the generator's split is a budget artefact rather than a
  stress or tenseness rule.
- **Cells.** A1 moves 9–11% of reference mass and creates 49 rime cells,
  mostly checked vowel + coda cells such as `ɪ k` and `æ p`.
- **E2/E3.** E2 would fit tables to a rule that still disagrees with the
  generator on about 30% of boundaries. Matching the generator more closely
  would mean encoding noise from `tweakConsonantPlanToBudget`.

### B. Keep m3 and change the generator later

Reference tables are unchanged: 0 cells move. The generator would have to
produce m3-consistent slots. That changes the slot assignment at 17,111
boundaries in 15,041 of 50,000 words (30.1%), although the phones themselves
need not change. What would have to change (from reading the code; nothing
was implemented):

1. **`plan_shape`.** The cut would no longer be drawn before the phones
   exist (`generate.ts:368-551`). Instead `plan_shape` would plan the
   interlude length per boundary, and a syllabification helper would place
   the cut once the phones are known. That is X1's open question about
   boundary helpers, or the engine would own the cut. The plan guard and the
   budget logic (`:114`, `:430-434`) would move with it.
2. **Engine.** `generateSyllable` draws the onset and coda from
   position-specific inventories and limits (`legacy-weighted.ts:925-980`).
   Re-slotting after selection relabels phones without changing them. Drawing
   with the new cut changes the phones and `legacy-weighted`'s baseline,
   which conflicts with the E3 selection freeze unless it lands before E3.
   The generator's own local boundary check (`config-legal`) accepts the m3
   split at 16,273 of the 17,111 disagreeing boundaries (95.1%) and rejects
   838.
3. **Stress.** Syllable weight reads the coda
   (`syllable-weight.ts:79,91`). Every `1+0` that becomes `0+1` turns a heavy
   syllable light, so stress assignment changes.
4. **Repairs.** Rime compatibility already checks an open nucleus against
   the following onset (`rime-compatibility.ts:120-128`, `:155`), so most
   nucleus and coda bans carry over.
5. **Spelling.** At lone `1+0` boundaries after a stressed checked vowel,
   the writer doubles the coda consonant or spells it `ck`/`tch`/`dge` in
   2,930 of 5,395 cases (coda path, `spelling-doubling.ts:174-181`). Under m3
   these consonants become onsets. `medialOnsetDoubling` already targets that
   shape: it requires an empty left coda and a single onset
   (`medial-onset-doubling.ts:79-80`). It covers only `b d f g l m n p s t`,
   after `æ ɛ ɪ ʌ`, at 45% or 28% and never in roots of four or more
   syllables (`config/english.ts:484-488`), and has no `ck`/`tch`/`dge`.
   *vicker* would need onset `ck`. This is the open half of #517, which #552
   started.
6. **Gates.** A golden reset, plus the distribution, phoneme-threshold and
   letter-length recalibrations (E4b's list).

**E2/E3.** E2 can start now on m3, as X5 specified: apply m3 to both
populations, never to the supplied split. E3 engines would receive
m3-consistent syllables only after this generator change lands.

### C. Make the fitting independent of the convention

Tables keyed on vowel-anchored adjacency never read a cut, so **0 cells
move under any of the seven rules**. This is the same idea as the
vowel-anchored slots in #566's root census
(`evaluation/corpus/uci-root-counts.ts:46-58`).

| Table | Independent? | Reference cells / events |
| --- | --- | --- |
| Root-initial onset (`initial:*`) | Yes, already: it is the edge | part of the 371 onset cells; 42,670 events |
| Root-final rime (`final:*`) | Yes, already | part of the 1,589 rime cells; 42,670 events |
| Vowel → next phone (joint-rime's "vowel and its following consonant") | Yes, if keyed on the next phone rather than the coda | 1,505 / 97,581 |
| Previous phone → vowel (onset→vowel pairs) | Yes | 1,683 / 97,581 |
| Medial interlude V [C\*] V, cut at `plan_shape`'s coda length | Yes. The draw uses the plan's cut; the fit does not | 5,018 / 54,911 (sparser, so it needs X4 backoff) |
| Previous sound → whole onset unit | **No.** The extent of the onset is the cut | – |
| Medial rime unit (nucleus + medial coda), medial onset unit | **No.** They are defined by the cut | 54,911 medial events each |
| #304 onset/rime reconciliation (E2 Accept) | **No.** It needs units; use m3 on both populations | – |

Reference medial clusters by length (surface): 0 → 4,382; 1 → 31,313;
2 → 15,834; 3 or more → 3,382. Only boundaries with a cluster are sensitive
to the cut.

**E2/E3.** E2 fits the edge tables, the V→C and C→V tables and the interlude
table. E3's `joint-rime` engine draws the vowel with its next phone, and the
onset from the interlude given the previous sound. The cut stays the
generator's own, and it still feeds stress weight, repairs and spelling. C
removes the fitting problem but leaves B's question open.

### Worked examples

IPA is shown with stress, and `.` marks the syllable split. Every column for
the dictionary words and the 55 generated roots is in
[`examples.md`](examples.md). In the generated rows, bold marks a rule that
reproduces the generator's supplied split.

| Word | Source | Supplied (generator) | m3 (X5, B) | A1 | A3 Wells | C interlude |
| --- | --- | --- | --- | --- | --- | --- |
| happy | CMU | – | /ˈhæ.pi:/ | /ˈhæp.i:/ | /ˈhæp.i:/ | æ[p]i: |
| city | CMU | – | /ˈsɪ.ti:/ | /ˈsɪt.i:/ | /ˈsɪt.i:/ | ɪ[t]i: |
| lemon | CMU | – | /ˈlɛ.mən/ | /ˈlɛm.ən/ | /ˈlɛm.ən/ | ɛ[m]ə |
| money | CMU | – | /ˈmʌ.ni:/ | /ˈmʌn.i:/ | /ˈmʌn.i:/ | ʌ[n]i: |
| body | CMU | – | /ˈbɑ.di:/ | /ˈbɑ.di:/ | /ˈbɑd.i:/ | ɑ[d]i: |
| tiger | CMU | – | /ˈtaɪ.gɚ/ | /ˈtaɪ.gɚ/ | /ˈtaɪg.ɚ/ | aɪ[g]ɚ |
| water | CMU | – | /ˈwɔ.tɚ/ | /ˈwɔ.tɚ/ | /ˈwɔt.ɚ/ | ɔ[t]ɚ |
| whisper | CMU | – | /ˈwɪ.spɚ/ | /ˈwɪs.pɚ/ | /ˈwɪsp.ɚ/ | ɪ[sp]ɚ |
| chapter | CMU | – | /ˈtʃæp.tɚ/ | /ˈtʃæp.tɚ/ | /ˈtʃæpt.ɚ/ | æ[pt]ɚ |
| enemy | CMU | – | /ˈɛ.nə.mi:/ | /ˈɛn.ə.mi:/ | /ˈɛn.ə.mi:/ | ɛ[n]ə, ə[m]i: |
| vicker | gen 2380207674:7 | /ˈvɪk.ɚ/ | /ˈvɪ.kɚ/ | **/ˈvɪk.ɚ/** | **/ˈvɪk.ɚ/** | ɪ[k]ɚ |
| siler | gen :68 | /ˈsɪ.lɚ/ | **/ˈsɪ.lɚ/** | /ˈsɪl.ɚ/ | /ˈsɪl.ɚ/ | ɪ[l]ɚ |
| moppop | gen :110 | /ˈmʌp.əp/ | /ˈmʌ.pəp/ | **/ˈmʌp.əp/** | **/ˈmʌp.əp/** | ʌ[p]ə |
| chata | gen :101 | /ˈtʃæ.tə/ | **/ˈtʃæ.tə/** | /ˈtʃæt.ə/ | /ˈtʃæt.ə/ | æ[t]ə |
| haggich | gen :9 | /ˈhæ.gɪtʃ/ | **/ˈhæ.gɪtʃ/** | /ˈhæg.ɪtʃ/ | /ˈhæg.ɪtʃ/ | æ[g]ɪ |
| seppel | gen :39 | /ˈsɛp.ˌɛl/ | /ˈsɛ.ˌpɛl/ | **/ˈsɛp.ˌɛl/** | **/ˈsɛp.ˌɛl/** | ɛ[p]ɛ |
| fecor | gen :119 | /ˈfɜ.kɚ/ | **/ˈfɜ.kɚ/** | /ˈfɜk.ɚ/ | /ˈfɜk.ɚ/ | ɜ[k]ɚ |
| chamy | gen :32 | /ˈtʃɑm.i:/ | /ˈtʃɑ.mi:/ | /ˈtʃɑ.mi:/ | **/ˈtʃɑm.i:/** | ɑ[m]i: |
| riblop | gen :61 | /ˈrɪb.ləp/ | /ˈrɪ.bləp/ | **/ˈrɪb.ləp/** | **/ˈrɪb.ləp/** | ɪ[bl]ə |
| bablat | gen :91 | /ˈbæ.blət/ | **/ˈbæ.blət/** | /ˈbæb.lət/ | /ˈbæb.lət/ | æ[bl]ə |

The last two rows show the same problem with a two-consonant cluster.

---

## Question 2: `ER`, and the `AH` convention

### What the generator's identities are

- **/ɚ/** is the generator's only r-coloured vowel. In 50,000 words it occurs
  as 6,630 nuclei: 1,745 primary-stressed (26%), 4,885 unstressed and 0
  secondary (secondary stress is banned, `config/english.ts:418`). Every one
  is spelled with an r letter: `er` 2,363, `ur` 1,784, `or` 1,397, `ar` 437,
  `ure` 245, `ir` 216, `re` 188. It serves both NURSE (*bird*, stressed) and
  lettER (unstressed).
- **/ɜ/** occurs as 1,341 nuclei: 897 primary, 104 secondary, 340
  unstressed. It is never r-coloured. It is spelled `e` (1,264) or `ai` (77),
  the grapheme comment reads *bed, said* (`graphemes/rhotics.ts:5`), and it
  is banned next to /r/ (`elements/phonemes.ts:589`).
  `docs/phoneme-identity.md:60` already records its identity as unresolved.
- `config/english.ts:860,867,876` name an r-coloured `ɝ` that is not in the
  inventory, so those bans never match it.

### Reference rows and cells affected

There are 7,625 `ER` tokens (surface-weighted): `ER0` 5,789, `ER1` 1,570,
`ER2` 266. They make up 7.8% of 97,581 vowels and occur in 3,935 distinct
roots (7,303 surface). Withheld today are **70 rime cells, 7,625 events
(4,123 distinct-weighted)**, which is 7.8% of rime mass. **No onset cells are
withheld**, because onset cells need only the nucleus's stress, which `ER`
has. By context:

| Context | final:0 | medial:0 | final:1 | medial:1 | final:2 | medial:2 |
| --- | --- | --- | --- | --- | --- | --- |
| Cells / events | 14 / 3,033 | 7 / 2,756 | 19 / 625 | 16 / 945 | 13 / 125 | 1 / 141 |

| Option | Cells fitted | What it implies |
| --- | --- | --- |
| **ER0/1/2 → ɚ** | all 70 (7,625 events) | Matches the generator's usage: one rhotic identity, stressed and unstressed. `ER2` (14 cells, 266 events) fills a stress context the generator never draws ɚ in. It is harmless, but the maintainer could fold it into stress 1 or drop it. Fitted engines would never draw /ɜ/. |
| ER1/2 → ɜ, ER0 → ɚ (stress split, like AH) | 70: 49 cells (1,836 events) as ɜ, 21 cells (5,789) as ɚ | Contradicts the generator's usage. It teaches /ɜ/, which is spelled `e`/`ai` and never sits next to /r/, for NURSE, so stressed r-coloured rimes would lose their r spelling. It also takes the stressed half away from ɚ, which the generator uses stressed 26% of the time. |
| Withhold (status quo) | 0 | 7.8% of rime mass stays unfitted, and fitted engines would need a hand-set rule to draw ɚ at all. |

Under any option, /ɜ/ has no CMU source except as a misreading of `ER`. Its
fate is a separate identity decision: retire it, or merge it with /ɛ/.

### `AH`

CMU has `AH0` 21,126, `AH1` 2,821 and `AH2` 405 tokens, in 10,452 distinct
roots (19,039 surface). In the generator, /ə/ is 18,340 nuclei, all of them
unstressed. Stressed schwa is banned and re-drawn (`config/english.ts:417-418`,
`elements/phonemes.ts:100-104`). /ʌ/ is 5,371 nuclei: 3,600 primary (67%), 694
secondary (13%) and 1,077 unstressed (20%).

The stress-based split therefore matches the generator exactly for /ə/ and
for 80% of /ʌ/. The generator's 1,077 unstressed /ʌ/ have no fitted cells,
because CMU cannot tell unstressed STRUT from schwa. A fitted engine would
stop producing unstressed /ʌ/, which affects at most 2.2% of words (1,077 nuclei in 50,000).

---

## Recommendation (author's; the maintainer decides)

1. **Syllables: C for E2, B as a separate later item, not A.** The
   generator's split is a byproduct of length budgeting, not a convention, so
   there is nothing principled to fit to. Fitting to it would lower agreement
   and encode noise. Fit E2's selection tables vowel-anchored: the edges, V→C,
   C→V and the medial interlude cut at `plan_shape`'s coda length. Wherever a
   syllable unit is unavoidable (the #304 reconciliation and any rime-unit
   cell), keep m3 on both populations, as X5 specified. Track replacing
   `plan_shape`'s arbitrary cut with a rule (m3, or A1 if the maintainer
   prefers closed stressed checked syllables) as its own behaviour change. It
   touches stress weight and spelling (#517), and it belongs to X1's
   boundary-helper question, timed before E3 or after E4c because of the
   selection freeze.
2. **`ER`: map ER0/1/2 → ɚ.** Decide /ɜ/'s identity separately, and note
   that the `ɝ` entries in the config bans are dead.
3. **`AH`: keep the declared convention.** Accept that fitted engines will
   not reproduce unstressed /ʌ/.

## Files

- `LETTER-FILTER.md`, `probe-letter-filter.ts`, `letter-filter-results.json`: follow-up measurement of how letter-length selection reshapes the sounds.
- `probe.ts`: the measurement. It reads the archived X5 rows, generates
  through the public API and writes `results.json` and `examples.md`.
- `results.json`: every number above (`agreement`, `oracle`,
  `generatorSplits`, `referenceTables`, `generatedTables`, `optionC`, `er`).
- `examples.md`: 30 curated CMU roots under every rule, 40 generated roots
  where m3 misses, and 15 where A1 misses.

```sh
git show archive/pr-568:evaluation/experiments/x5-syllabified-root-reference/run/mapped-roots.jsonl.gz | gunzip > /tmp/x5b/mapped-roots.jsonl
git show archive/pr-568:evaluation/experiments/x5-syllabified-root-reference/run/reference.json.gz | gunzip > /tmp/x5b/reference.json
node --import tsx evaluation/experiments/x5b-syllable-convention/probe.ts \
  --rows /tmp/x5b/mapped-roots.jsonl --reference /tmp/x5b/reference.json --out /tmp/x5b/results.json
```

Run it from this tag's commit, whose `src/` is identical to `main` at
`aa91559a`.
