# Fable reviews (verbatim)

Three independent reviews by Claude Fable 5.2, run read-only against `origin/main`
at `aa91559a` on 2026-11-29. Fable read code; it ran no measurements. Line
citations refer to that commit. Spot checks by the session author confirmed
`types.ts:324-333`, `legacy-weighted.ts` `maxLength: 1`, `utils/letters.ts:1`,
`generate.ts:802-809`, `language.ts:574` and `length-semantics.ts:19-24`; the
other citations are unchecked.

## Review 1: stage order, and does the shape planner decide too much?

### 1. Stage order

"Shape planner → phonemes → written form" is the right skeleton, but two things qualify it: decisions are made before the planner, and spelling sits inside the retry loop. All citations are `src/core/generate.ts` unless noted.

1. **Word-level constraints, fixed across retries** (`set_constraints` stream): root phoneme count and syllable count (`:959-961`), affix plan (`:964`), root-final coda length (`:968`), root-initial onset length (`:972-976`).
2. **Per attempt, `plan_shape`**: `distributePhonemes` (`:985-991`) draws onset/coda lengths per syllable (`:368-400`), then trims or pads to the consonant budget (`:403-551`).
3. **Segment selection** (`:1076-1081`; `legacy-weighted.ts:984-1000`): per syllable onset → nucleus → coda (`legacy-weighted.ts:926-974`), then `adjustBoundary` on each junction and `repairVowelHiatus`.
4. **Structural repairs, no RNG**: `repairClusters` (`:1083`), `repairFinalCoda` (`:1087`), `repairClusterShape` (`:1091`), `repairHAfterBackVowel` (`:1111`).
5. **Stress**: `applyStress` (`:1114-1115`), which reads syllable weight from the coda (`syllable-weight.ts:79,91`; `ot-stress.ts:67-69`).
6. **Post-stress repair** (`:1116-1130`): stressed-nucleus repair, root-nucleus position repair, unstressed-nucleus alternation.
7. **Scoring, still inside the attempt**: affix sound effects and final-stress nucleus repair (`:767-793`), then spelling (`:802`, `:824`), which asserts rime compatibility first (`:673`), then pronunciation (`:809`) and gap spellings (`:812`).
8. **Feedback**: `chooseRootAttempt` (`:983`) scores each attempt on phoneme and letter length (`:1014-1020`), so written form decides which shape plan survives.
9. **Finish, selected attempt only**: medial onset doubling (`:931`), written morphology, trace (`:942-947`).

The planned cut is consumed, never revisited. The nucleus is drawn knowing only whether the word-final coda is empty (`legacy-weighted.ts:652-655`), so medially the vowel is blind to whether its syllable is closed.

### 2. Verdict

The planner decides one thing too many: the medial cut. The rest belongs there.

- **Belongs early**: phoneme count, syllable count, edge lengths, and the number of consonants at each medial boundary. These are length targets that retries must not reweight, and they need no phoneme identity.
- **Does not belong**: where each medial cluster splits into coda and onset. That needs the phones, since onset legality depends on them.
- **The bigger problem is how it is decided.** The 22.3% lone-coda rate is in no config value. It falls out of the trim's inverse weights (`:522`, `:533`), with fixed edges forcing all trimming onto medial slots (`:412-413`). That is an implicit policy, against the config-driven rule in AGENTS.md.
- **The accident propagates.** Weight-by-position turns a random cut into a heavy syllable, so stress partly follows a coin flip. The coda spelling path then doubles or uses ck/tch/dge, so the cut is also the de facto doubling randomiser.

I disagree with moving the cut to "where stress is known". Stress reads weight, and weight reads the cut, so a stress-conditioned cut is circular. The cut has to be stress-independent.

### 3. Recommended division

- **Planner**: edges plus the consonant count per medial boundary. The hiatus guard (`:430-434`) stays here as "at least one consonant".
- **Engine**: draws each medial cluster, then a deterministic, RNG-free syllabifier places the cut by a config-declared rule. I would use the max-licensed-onset rule from the spike. Record planned cluster length and derived cut in `WordTrace`.
- **Stress**: unchanged code, but it now sees principled weights.
- **Spelling**: owns closure of stressed checked vowels as an explicit doubling probability. `medial-onset-doubling.ts:79-80` already matches the shape, but needs ck/tch/dge and more than ten letters.

Cost:
- **Modules**: `generate.ts:368-551`, `SyllableShapePlan` and the trace type, `legacy-weighted.ts` (onset and coda are drawn from position-specific inventories, so the phones change, not just the labels), `medial-onset-doubling.ts` and the English config.
- **Outputs**: full golden reset; distribution, phoneme-threshold and letter-length gates recalibrated. The spike puts slot changes at about 30% of words.
- **Stress**: every lone coda that becomes an onset turns a heavy syllable light, so primary placement shifts.
- **Spelling**: 2,930 doubled or ck/tch/dge spellings disappear unless the onset path is extended first. Land that extension first.
- **Determinism**: unaffected, since the syllabifier draws nothing. The `plan_shape` stream consumes differently, which the golden reset covers.

A smaller first step is to keep the cut in the planner but replace the inverse-weight trim with a named config policy. It also changes goldens and fixes only the "implicit" complaint, so I would not stop there.

### 4. Surprises

- Letter length selects among attempts, so the pipeline is a search rather than a line. Any change to the cut shifts which attempts win.
- When the initial onset is fixed, the hiatus guard is absolute rather than probabilistic (`:433`).
- `pickOnset` and `pickCoda` read the same length tables as the planner (`legacy-weighted.ts:564-575`, `796-807`). I did not check whether those paths are reachable when a plan length is supplied.
- Rime compatibility is asserted at spell time (`:673`), well after the repairs that could break it.

## Review 2: flexibility across the world's languages

The architecture is an English-shaped generator with a config surface, not a language-general engine, and I'd keep it that way with three or four cheap seams. Citations are verified code facts. "Breaks" claims are typological judgment; I built no non-English config to test them.

### 1. Baked-in assumptions

| Assumption (code) | Breaks for | Rating |
| --- | --- | --- |
| Syllable is `onset/nucleus/coda` arrays; plan is `{onsetLength, codaLength}`, one nucleus implied (`src/types.ts:324-333`, `:409-412`) | Moraic timing (Japanese: moraic nasal, geminate first half); languages where syllabification is contested (Salish, Berber) | Blocking for moras. CV-only works via config (`maxCodaLength` 0, `language.ts:168-174`) |
| Nucleus is one phoneme: `maxLength: 1` hardcoded in `pickNucleus` (`legacy-weighted.ts:635-661`), despite `maxNucleusLength` in config | Phonemic vowel length as VV, true diphthong sequences | New stage, or config with long vowels as unit phonemes |
| Vowelhood is the manner enum (`highVowel/midVowel/lowVowel`, `types.ts:59-70`; tested at `grapheme-selection.ts:105-108`) | Syllabic consonants (Czech, Berber) | Partly config: nucleus weight is a per-phoneme number (`types.ts:99`), but spelling treats nucleus as vowel |
| Phoneme features are closed unions: 11 manners, 13 places, `voiced`, `aspirated`, `tense` (`types.ts:30-112`) | Clicks, ejectives, implosives, phonation, contrastive nasalization, length, retroflex/uvular/pharyngeal | Blocking as typed. Additive fix, but sonority and repairs key on manner |
| Sonority sequencing shapes clusters and boundaries (`language.ts:131-139`; `segment-boundaries.ts:8-60`) | Georgian, Salish obstruent strings | Config (`exempt`, attested lists), awkwardly |
| Prosody is `stress?: "ˈ" \| "ˌ"` on the syllable (`types.ts:332`); five primary-stress types (`language.ts:358-393`) | Tone (register, contour, sandhi), pitch accent | Blocking: no slot on syllable or mora. Fixed and initial stress already work |
| Weight is at most two moras, coda by position or not (`syllable-weight.ts:6-17`) | Superheavy distinctions; coda weight by sonority (Kwak'wala type) | Config for vowel-length-only weight (`coda: "nonmoraic"`). Small type change otherwise |
| Phones drawn strictly left to right, syllable by syllable (`legacy-weighted.ts:984-1000`); context is the current syllable plus repetition penalty | Vowel harmony, consonant harmony, anything long-distance | New stage, or a word-level feature drawn in `set_constraints` and passed to selection |
| Morphology is four templates over prefix and suffix lists (`plan.ts:20-23`; `language.ts:1219-1271`); root built first, affix effects after (`generate.ts:767-793`) | Root-and-pattern, infixation, reduplication, polysynthesis | Blocking for templatic. Agglutination is config in principle, but one affix per side |
| Affix carries a fixed `written` string and regex boundary transforms (`language.ts:1145-1153`, `:1223`) | Harmony-alternating suffixes, non-concatenative scripts | Config via `allomorphs` for small harmony sets. Otherwise new stage |
| Grapheme maps one phoneme to a string form, with onset/nucleus/coda weights (`types.ts:226-263`) | Abugidas (inherent vowel, conjuncts), syllabaries (CV unit), abjads (vowel omission), logographic | Blocking for syllabaries and logographic. Abjad workable via empty forms; untested |
| Latin vowel letters hardcoded: `a e i o u y` with English y logic (`src/utils/letters.ts:1-15`), used by doubling, budget and hard-letter code | Any non-Latin script; Latin orthographies with other vowel letters | Blocking in those modules. Config if English-specific steps are disabled |
| Doubling, silent-e and gap spellings are top-level `LanguageConfig` fields (`language.ts:1019-1028`) | Nothing breaks; they are optional. The config schema is English-shaped | Cosmetic |
| Attempt selection scores letter length against per-syllable letter targets (`generate.ts:1014-1020`; `language.ts:176`) | Scripts where "letters" is not the unit | Config: targets are optional. The unit is still code-unit string length (`generate.ts:1013`) |
| Trace mirrors all of the above (`syllablePlans`, `graphemeSelections`; `trace.ts:396-423`) | Follows the data types | Follows the fix |

### 2. Changes that buy the most, in order

1. **Planner emits a CV skeleton with margins; a config-declared syllabifier derives the cut.** This is the change from the previous report. It removes the planned split as a primitive and makes moraic or onset-maximal analyses a policy choice. Cost: as before (planner, engine, golden reset, doubling work).
2. **Word-level feature slot drawn in `set_constraints` and visible to selection.** This covers harmony classes and gives tone or accent class a home later. Cost: small; `SegmentSelectionInput` gains a field (`segment-selection.ts:8-14`), and English output is unchanged if unused.
3. **Open the phoneme feature model**: optional `length`, `nasalized`, `phonation`, `airstream`, wider place and manner. Cost: additive types, but every `mannerOfArticulation` switch needs a default; sonority is the risk.
4. **Orthography as a pluggable writer behind the existing seam** (`rt.generateWrittenForm`, `generate.ts:674-679`), with length scoring delegated to the writer. Cost: large, since doubling, budget and hard-letter code assume Latin letters.
5. **Morphology as operations on the root, not four templates.** Cost: largest; it rewrites `plan.ts` and the attach and realization path. I would not do this.

### 3. Bearing on the medial split

Moving the split to a config-declared syllabifier helps generality. A planned `{onsetLength, codaLength}` assumes every language has a pre-phonemic, per-syllable split; a syllabifier makes the split a function of the phones and a language policy.

Two cautions:
- Have the planner emit medial cluster lengths, not a required minimum of one, so hiatus-tolerant languages stay expressible.
- Keep the syllabifier's output type richer than a cut index if you may ever want ambisyllabicity or moraic codas. A boundary record costs nothing now.

### 4. What I would not generalize

- **Tone, clicks, phonation, non-Latin scripts, templatic morphology.** None serves an English-like generator, and each multiplies gate and golden surface.
- **English spelling machinery.** Leave doubling, silent-e and gap spellings as named English config. Abstracting them would cost trace clarity.
- **Stress as the only prosody.** The five stress types already cover the stylized modes plausibly wanted.
- **Letter-length scoring.** It is doing real work for English wordlikeness.

Items 1 and 2 are the only ones I would do. Both pay for themselves in English: the split fix directly, and the word-level slot as the natural home for things like root-level register.

## Review 3: proposed pipeline v2 (writer after the sound loop)

V2 is the right direction, but as drawn it has one false claim, one missing level, and an ordering that English already contradicts. Items marked V are verified in code; J is judgment. I measured nothing.

### Edits to the diagram

1. **Reword "Sound is final" and "Never sees spelling".** (J) A veto that restarts the sound loop still conditions the sound distribution on spelling. V2 shrinks the bias; it does not remove it. Say "sound is chosen without spelling; a counted writer veto can reject it", and report the veto rate as the size of the remaining bias.

2. **Add a lexical/surface split; the writer reads the lexical form.** (V) Today English spells the lexical root, then renders pronunciation (`generate.ts:802-812`). Vowel reduction and aspiration live in the pronunciation config (`language.ts:569-575`), after spelling. As drawn, reduction (stage 7) precedes the writer, so English would spell schwas.
   - Split 7 into "7 · Lexical rules" and "9b · Surface realization (reduction, allophony)".
   - Have the profile declare which level the writer reads.
   - Pass morpheme boundaries and stress to the writer; English spelling uses both (`generate.ts:824-829`).

3. **Move phonotactic repair before prosody.** (V) Today cluster and coda repairs run at `generate.ts:1083-1111`, stress at `:1114`, and stress-dependent nucleus repairs at `:1116-1130`. Weight depends on the repaired clusters. Stage 7 as one box after prosody inverts this. Draw "5 · Phonotactic repair", then syllabify, then prosody, then stress-dependent rules.

4. **Make Syllabify a derived view, not a one-shot stage.** (J) Any rule that inserts, deletes or bridges segments invalidates it. Draw it as a side bar recomputed after stages 4, 5 and 7. It draws no randomness, so this costs nothing in determinism.

5. **Keep morphology planned in stage 1 and realized after fill.** (V, J) This matches today: affixes are planned before the root (`generate.ts:964`) and realized after it. Note on stage 2 that the plan can constrain the skeleton, as today's syllable reduction does. Two stress passes exist today, root then final-word (`:782`). Label 6–7 "per stratum: root, then word" rather than implying one pass.

6. **Define the veto.** (V for current behaviour, J for the proposal) Streams are keyed by attempt index and word-level draws are fixed across retries (`generate.ts:966`, `:984`). So:
   - The veto advances to the next attempt index under the same word plan; it never redraws stage 1.
   - Sound rejections and writer vetoes share one budget (today 20, `length-semantics.ts:19-24`).
   - Exhaustion emits the best-seen attempt flagged in the trace, as `chooseRootAttempt` does now (`root-attempt-search.ts:55-56`). AGENTS.md already requires every executed retry to be reported.
   - Draw the veto arrow to "Next attempt", not to the top.

7. **Have the writer search before it vetoes.** (J) Add "re-spell on an indexed spelling stream; veto only if no spelling lands in the band". That moves length control onto the spelling distribution, where it belongs.

8. **Rename 8 to "Accept or retry (sound)".** (V) Today is accept-first with a best-seen fallback, not pick-the-best.

### Can sound-length calibration replace letter scoring?

Mostly, in my judgment. Today's scoring is already close to a band veto (V):
- Bands are per syllable count; for two syllables the peak is 6–8 letters and the band 4–10 (`weights.ts:217-223`).
- Penalty is zero in the peak, 0.5 per letter inside the band, 1+ outside (`length-semantics.ts:77-93`).
- After three warm-up attempts a 0.5 penalty is accepted (`:141-143`).

Calibration can set the mean; the tails come from digraphs, doubling and silent-e, which only the writer sees. So you need edit 7. The 2-letter monosyllable schedule (`english.ts:271`) must move into the writer's veto policy. Before committing, count `failed.letterLength` in the rejection trace; I don't know today's rate.

### Missing

- Lexical/surface split (edit 2). This is the main gap.
- Affix-conditioned root phonology and affix stress effects (`language.ts:1231`) need a named home: the word-stratum pass.
- Real-word filter: I did not check whether one exists today. If wanted, it is a second veto after the writer.

### Over-built

- Mora slots, tone melody, register, foot, and "interleaves, infixes, copies". Keep them as profile extension points in a footnote, not as boxes or stage text.
- "Open feature bundles (any airstream…)": write "extensible features".
