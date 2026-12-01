/**
 * Experimental E2 fitting assumption for #555 while the maintainer's X5b decision
 * is still open. Documented so it can be accepted or revised without retuning
 * the tool's shape.
 *
 * Evidence: archive/issue-555-x5b (syllable convention + ER),
 * archive/issue-555-x5b-letter-filter-v2 (letter-length filter effect).
 */
export const E2_FITTING_ASSUMPTION = {
  version: "e2-vowel-neighbor-assumption-v1",
  issue: 555,
  status: "experimental-pending-maintainer",
  /** No maintainer decision recorded on #555 as of this assumption's write-up. */
  maintainerDecision: null,
  syllables: {
    choice: "vowel-neighbor",
    rationale:
      "Fit tables around each vowel and its neighboring sounds so counts do not " +
      "depend on where the generator places the medial syllable break. The " +
      "generator's split is a length-budget artefact (X5b), not a phonological " +
      "convention worth encoding in engine data.",
    whenSyllablesRequired: "audited-min3",
    whenSyllablesRequiredRule:
      "Where a comparison needs syllable units (#304 onset/rime reconciliation, " +
      "any rime-unit cell), apply audited-min3 to both dictionary and generated " +
      "populations, as X5 specified.",
  },
  er: {
    mapping: { ER0: "ɚ", ER1: "ɚ", ER2: "ɚ" },
    rationale:
      "The generator has one r-coloured vowel /ɚ/ for both NURSE and lettER. " +
      "Mapping all CMU ER stress forms to /ɚ/ fills the withheld rime mass. " +
      "/ɜ/ identity remains a separate question (retire or merge with /ɛ/).",
  },
  ah: {
    mapping: { AH0: "ə", AH1: "ʌ", AH2: "ʌ" },
    rationale:
      "Keep the declared X5 convention. Fitted engines will not reproduce " +
      "unstressed /ʌ/, which CMU cannot distinguish from schwa.",
  },
  letterLengthFilter: {
    shipping: "keep",
    measurement: "paired-filter-on-and-off",
    rationale:
      "The shipping letter-length band stays in the generator. Paired runs " +
      "measure how much it reshapes the sound tables relative to CMU; they do " +
      "not remove the filter.",
  },
} as const;

export type E2FittingAssumption = typeof E2_FITTING_ASSUMPTION;
