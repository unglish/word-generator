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
): (phones: Phoneme[]) => boolean {
  const known = new Map<string | Phoneme, boolean>();
  const attested = position === "onset" ? tables.attestedOnsetSet : tables.attestedCodaSet;
  const maxOnset = tables.clusterLimits?.maxOnset ?? tables.config.syllableStructure.maxOnsetLength;
  return (phones) => {
    const key = phones.map(phone => phone.sound).join("|");
    // Fitted multi-phone outcomes are resolved by sound. Singleton fallbacks
    // can also come directly from the inventory, including same-sound variants.
    const cacheKey = phones.length === 1 ? phones[0] : key;
    const previous = known.get(cacheKey);
    if (previous !== undefined) return previous;
    const context: ClusterContext = {
      position, rand, ignoreSet, cluster: [], clusterSounds: [],
      isStartOfWord: atEdge && position === "onset",
      isEndOfWord: atEdge && position === "coda",
      maxLength: phones.length, syllableCount: 1,
    };
    let legal = position !== "onset" || phones.length <= maxOnset;
    if (phones.length > 1 && attested && !attested.has(key)) {
      legal &&= position === "coda" && !!tables.attestedCodaPrefixSet?.has(key);
    }
    if (legal) {
      for (const phone of phones) {
        if (clusterCandidateRejection(phone, tables, context, position === "coda" ? "extension" : "ordinary")) {
          legal = false;
          break;
        }
        context.cluster.push(phone);
        context.clusterSounds.push(phone.sound);
      }
    }
    if (legal && position === "coda" && atEdge && phones.length && tables.allowedFinalSet) {
      legal = tables.allowedFinalSet.has(phones[phones.length - 1].sound);
    }
    known.set(cacheKey, legal);
    return legal;
  };
}
