import type { ClusterContext, Phoneme } from "../types.js";
import { clusterCandidateRejection, type ClusterBuildingRuntime } from "./cluster-building.js";
import { buildPrefixSet } from "./phonotactic-tables.js";
import { noDraws } from "./stage-streams.js";

export type FinalCodasByNucleus = Map<string, Map<number, [Phoneme[], number][]>>;
const emptySet: ReadonlySet<string> = new Set();

/** Validate corpus choices against the audited whitelist and the root coda rules. */
export function prepareRootFinalCodas(
  rt: ClusterBuildingRuntime,
  weights: Readonly<Record<string, number>>,
): FinalCodasByNucleus {
  const clusters = Object.entries(weights).map(([key, weight]) => ({
    sounds: key.split(","), weight,
  }));
  const audited = clusters.map(choice => choice.sounds);
  const codaRuntime: ClusterBuildingRuntime = {
    ...rt,
    attestedCodaSet: new Set(audited.map(sounds => sounds.join("|"))),
    attestedCodaPrefixSet: buildPrefixSet(audited),
  };
  const codaPhones = new Map(rt.positionPhonemes.coda.map(phoneme => [phoneme.sound, phoneme]));
  const byNucleus: FinalCodasByNucleus = new Map();
  for (const nucleus of rt.positionPhonemes.nucleus) {
    const byLength: Map<number, [Phoneme[], number][]> = new Map();
    for (const { sounds, weight } of clusters) {
      const last = sounds[sounds.length - 1];
      if (rt.allowedFinalSet && !rt.allowedFinalSet.has(last)) continue;
      const context: ClusterContext = {
        rand: noDraws("Root-final coda preparation must not consume RNG."),
        position: "coda",
        cluster: [],
        clusterSounds: [],
        ignoreSet: emptySet,
        isStartOfWord: false,
        isEndOfWord: true,
        syllableCount: 1,
        maxLength: sounds.length,
        nucleus: [nucleus],
      };
      for (const sound of sounds) {
        // A known corpus phone can be unlicensed in coda position (/j/).
        const phone = codaPhones.get(sound);
        if (!phone || clusterCandidateRejection(phone, codaRuntime, context, "audited")) break;
        context.cluster.push(phone);
        context.clusterSounds.push(sound);
      }
      if (context.cluster.length !== sounds.length) continue;
      const choices = byLength.get(sounds.length) ?? [];
      choices.push([context.cluster, weight]);
      byLength.set(sounds.length, choices);
    }
    byNucleus.set(nucleus.sound, byLength);
  }
  return byNucleus;
}
