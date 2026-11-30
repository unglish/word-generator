# Sound-first pipeline: design sketch

**Status:** exploration only, nothing adopted. Written 2026-11-29 against
`origin/main` at `aa91559a`. It grew out of the X5b measurements for #555
(tag `archive/issue-555-x5b`).

Files:

- `current-architecture.html`: today's pipeline, simplified.
- `proposed-v2-before-review.html`: the first sketch with the writer moved out of the loop.
- `proposed-v3-after-review.html`: the sketch after Fable's review. This is the current proposal.
- `fable-reviews.md`: three independent reviews by Claude Fable 5.2, verbatim.

The HTML files open in any browser.

## Today's pipeline

```mermaid
flowchart TD
  C[1 · Word constraints<br/>phoneme and syllable count, affixes, edge lengths] --> P
  subgraph L[Retry loop, up to 20 attempts]
    P[2 · Shape planner<br/>onset/coda lengths per syllable,<br/>fixes the medial split] --> S[3 · Phoneme selection]
    S --> R[4 · Structural repairs]
    R --> T[5 · Stress<br/>weight read from the coda] --> W[6 · Spelling + pronunciation]
  end
  W --> CH[7 · Choose attempt<br/>phoneme and letter length]
  CH -. next attempt .-> P
  CH --> F[8 · Finish<br/>medial onset doubling, morphology, trace]
```

## Problems found

1. **The shape planner fixes the medial coda/onset split before any sound exists.**
   - The split comes from stress-blind length weights plus an inverse-weight
     budget trim (`generate.ts:522`, `:533`). No config value states it.
   - It decides syllable weight, so stress partly follows a coin flip.
   - It decides whether the coda spelling path doubles or uses ck/tch/dge.
   - X5b measured a 22.3% lone-coda rate, and identical contexts split both
     ways (*vicker* /ˈvɪk.ɚ/ against *siler* /ˈsɪ.lɚ/).
2. **Spelling sits inside the retry loop.**
   - The chooser scores attempts on letter length (`generate.ts:1014-1020`),
     so the returned sound distribution is filtered by how each sound spells.
   - Sound tables fitted against the dictionary reference (E2) won't
     reproduce that filtered distribution, and the trace doesn't show why.
   - `docs/rejection-accounting.md` already documents one case: the letter
     check selects between stress patterns (#393).

## Proposal

```mermaid
flowchart TD
  PR[(Language profile<br/>features, phonotactics, syllabification rule,<br/>lexical/surface rules, morphology, writing system)]
  WP[1 · Word plan, fixed across retries<br/>size in sounds calibrated to letter targets,<br/>affix plan, word-level features] --> SK
  subgraph L[Attempt loop, one shared budget]
    SK[2 · Skeleton<br/>consonant count between vowels, no split] --> FI[3 · Segment fill]
    FI --> MO[4 · Morphological realization] --> RE[5 · Phonotactic repair]
    RE --> PS[6 · Prosody: root pass, then word pass]
    PS --> LX[7 · Lexical rules → lexical form]
    LX --> AC[8 · Accept or retry, sound only]
    AC --> WR[9 · Writer<br/>spells the lexical form, re-spells to land in the band]
  end
  WR -. veto: no spelling in band → next attempt .-> SK
  WR --> SU[10 · Surface realization<br/>reduction, aspiration]
  SU --> TR[11 · Trace → word<br/>veto rate = remaining spelling bias]
```

Syllabification is a derived view with no randomness. It is recomputed after
stages 4, 5 and 7.

### Principles

1. **Language knowledge lives in data; stages stay generic.** English doubling
   is a property of the English writer, not of the pipeline.
2. **Structure is derived from sounds, not planned before them.** Planning
   reserves slots; syllables and weight come from the actual sounds.
3. **Sound is chosen without spelling.** The writer can still veto an attempt,
   so some bias remains. The trace counts vetoes, which measures it.
4. **The writer spells the lexical form.** Reduction and aspiration come
   after, as they do today.

### Veto semantics

- A veto advances to the next attempt index under the same word plan.
- Sound rejections and writer vetoes share one budget.
- On exhaustion, the best attempt seen is returned and flagged, as
  `chooseRootAttempt` does today.

### Extension points, not stages

Moras, feet, tone, infixes, reduplication and non-Latin scripts are left as
profile extension points. The project is an English-like generator, so none of
them is planned.

## Tensions to resolve first

- **#393 kept the letter-length coupling on purpose**
  (`docs/rejection-accounting.md:56-90`).
  - Scoring length without doubling's letters raised phoneme total variation
    from CMU from about 1.4% to about 1.8%, past the gate.
  - The phoneme weights were tuned with doubling counted in the length.
  - Moving the writer out means re-tuning those weights, not just reordering
    stages.
- **The letter-length check rejects many attempts.** In the 2026-10-04
  rejection-accounting evidence (`lexicon-default`, 5,000 words), it ran
  13,214 attempts. Rejected attempts failed `letterLength` 2,209 times and
  `warmup` 3,108 times (reasons overlap).
- **The medial split change is option B from X5b.**
  - It moves slots in about 30% of words.
  - Spelling must take over closure doubling first: medial onset doubling
    lacks ck/tch/dge (#517).
  - It interacts with the E3 selection freeze.

## Measurements before any decision

Both are read-only and use development seeds only.

1. **First attempt against selected attempt.** Compare onset and rime tables,
   and stress patterns, between each word's first attempt and its returned
   attempt. This sizes the spelling bias today.
2. **Current letter-length rejection rate.** Use `trace.selection` on today's
   code; the October evidence predates later changes.

## Suggested order, if pursued

1. Extend medial onset doubling to ck/tch/dge (#517).
2. Skeleton plus derived syllabification (stages 2 and 5): option B.
3. Writer out of the loop, with the phoneme weights re-tuned.
4. Word-level feature slot, only when something needs it.
