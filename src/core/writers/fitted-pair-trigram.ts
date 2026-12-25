/**
 * The pair trigram writer: the pair chain at order 3. The chance of a pair
 * depends on the two pairs before it, backing off through the letter before
 * the last pair, the last pair, the last two letters, and the last letter
 * to the pair's share of all pairs.
 */
import { FITTED_PAIR_TRIGRAM_WRITER_ID } from "../../config/builtin-ids.js";
import { createFittedPairChainWriter, type FittedPairChainConfig } from "./fitted-pair-chain.js";
import type { Writer } from "./registry.js";

export type FittedPairTrigramConfig = FittedPairChainConfig & Required<Pick<FittedPairChainConfig, "misread">>;

export function createFittedPairTrigramWriter(config: FittedPairTrigramConfig): Writer {
  return createFittedPairChainWriter(FITTED_PAIR_TRIGRAM_WRITER_ID, config);
}
