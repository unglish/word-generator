/**
 * The pair trigram writer: the pair chain at order 3. The chance of a pair
 * depends on the two pairs before it, backing off through the letter before
 * the last pair, the last pair, the last two letters, and the last letter
 * to the pair's share of all pairs.
 */
import { FITTED_PAIR_TRIGRAM_WRITER_ID } from "../../config/builtin-ids.js";
import { createFittedPairChainWriter, type FittedPairChainConfig, type MisreadPair } from "./fitted-pair-chain.js";
import type { FittedPairBigramTable } from "./fitted-pair-bigram-data.js";
import type { JoinOdds } from "./fitted-pair-joins.js";
import type { FittedPairTrigramTable } from "./fitted-pair-trigram-data.js";
import type { InitialSpelling } from "./initial-spelling.js";
import type { Writer } from "./registry.js";

export interface FittedPairTrigramConfig {
  readonly table: FittedPairBigramTable;
  readonly fallback: Readonly<Record<string, string>>;
  readonly trigrams: FittedPairTrigramTable;
  readonly misread: readonly MisreadPair[];
  readonly joins?: JoinOdds;
  readonly initialSpellings?: readonly InitialSpelling[];
  readonly oneLetterWords?: FittedPairChainConfig["oneLetterWords"];
  readonly wordStartOnly?: FittedPairChainConfig["wordStartOnly"];
}

export function createFittedPairTrigramWriter(config: FittedPairTrigramConfig): Writer {
  return createFittedPairChainWriter(FITTED_PAIR_TRIGRAM_WRITER_ID, config);
}
