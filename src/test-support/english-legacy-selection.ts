/**
 * Legacy-weighted selection tables for the English language config, for
 * cluster-building unit tests. Built on first use.
 */
import { englishConfig } from "../config/english.js";
import { buildCluster } from "../core/cluster-building.js";
import {
  legacyWeightedConfigFromLanguage,
  rootPhonologyFromLanguage,
} from "../core/engines/language-adapters.js";
import { buildLegacySelectionRuntime } from "../core/engines/legacy-weighted-factory.js";
import type { LegacySelectionRuntime } from "../core/legacy-weighted.js";
import type { ClusterContext, Phoneme } from "../types.js";

let selection: LegacySelectionRuntime | undefined;

function englishLegacySelection(): LegacySelectionRuntime {
  selection ??= buildLegacySelectionRuntime(
    legacyWeightedConfigFromLanguage(englishConfig),
    rootPhonologyFromLanguage(englishConfig),
  );
  return selection;
}

/** Build a cluster with the English legacy-weighted selection tables. */
export function buildEnglishCluster(context: ClusterContext): Phoneme[] {
  return buildCluster(englishLegacySelection(), context);
}
