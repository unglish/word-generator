import type { ClusterContext, Phoneme } from "../../types.js";
import { clusterCandidateRejection } from "../cluster-building.js";
import type { PhonotacticTables } from "../phonotactic-tables.js";
import { noDraws } from "../stage-streams.js";

const ignoreSet: ReadonlySet<string> = new Set();
const rand = noDraws("Classifying a fitted cluster must not consume a draw.");

/** Apply the same progressive variety checks to a complete fitted cluster. */
export function fittedClusterAccept(
  tables: PhonotacticTables,
  position: "onset" | "coda",
  atEdge: boolean,
): (phones: readonly Phoneme[]) => boolean {
  const known = new Map<string | Phoneme, boolean>();
  const attested = position === "onset" ? tables.attestedOnsetSet : tables.attestedCodaSet;
  const maxOnset = tables.clusterLimits?.maxOnset ?? tables.maxOnsetLength;
  return (phones) => {
    const len = phones.length;
    // Fitted multi-phone outcomes are resolved by sound. Singleton fallbacks
    // can also come directly from the inventory, including same-sound variants.
    const cacheKey = len === 1
      ? phones[0]
      : len === 0
        ? ""
        : len === 2
          ? `${phones[0].sound}|${phones[1].sound}`
          : len === 3
            ? `${phones[0].sound}|${phones[1].sound}|${phones[2].sound}`
            : phones.map(phone => phone.sound).join("|");
    const previous = known.get(cacheKey);
    if (previous !== undefined) return previous;
    const context: ClusterContext = {
      position, rand, ignoreSet, cluster: [], clusterSounds: [],
      isStartOfWord: atEdge && position === "onset",
      isEndOfWord: atEdge && position === "coda",
      maxLength: len, syllableCount: 1,
    };
    let legal = position !== "onset" || len <= maxOnset;
    if (len > 1 && attested && !attested.has(cacheKey as string)) {
      legal &&= position === "coda" && !!tables.attestedCodaPrefixSet?.has(cacheKey as string);
    }
    if (legal) {
      for (let i = 0; i < len; i++) {
        const phone = phones[i];
        if (clusterCandidateRejection(phone, tables, context, position === "coda" ? "extension" : "ordinary")) {
          legal = false;
          break;
        }
        context.cluster.push(phone);
        context.clusterSounds.push(phone.sound);
      }
    }
    if (legal && position === "coda" && atEdge && len && tables.allowedFinalSet) {
      legal = tables.allowedFinalSet.has(phones[len - 1].sound);
    }
    known.set(cacheKey, legal);
    return legal;
  };
}
