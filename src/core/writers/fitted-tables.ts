/** The tables the fitted writer draws from. `npm run fit:writer-tables` builds all three in one run, because they share pair numbers. */
import type { FittedPairBigramTable } from "./fitted-pair-bigram-data.js";
import type { FittedPairJoinTable } from "./fitted-pair-join-data.js";
import type { FittedPairTrigramTable } from "./fitted-pair-trigram-data.js";

export interface FittedSpellings {
  readonly bigrams: FittedPairBigramTable;
  readonly trigrams: FittedPairTrigramTable;
  readonly joins: FittedPairJoinTable;
}
