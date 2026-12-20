import { describe, expect, it } from "vitest";
import { englishConfig } from "../config/english.js";
import {
  buildBannedWordFinalCodas,
  buildClusterHardBans,
  clusterKey,
  isHardBannedCluster,
  matchesClusterBan,
} from "./phonotactic-tables.js";

describe("bannedWordFinalCodas guard", () => {
  it("matches the English /bs bz gs gz/ hard bans", () => {
    const bans = buildBannedWordFinalCodas(englishConfig);
    expect(bans).toEqual(
      new Set([
        clusterKey(["b", "s"]),
        clusterKey(["b", "z"]),
        clusterKey(["g", "s"]),
        clusterKey(["g", "z"]),
      ]),
    );
  });

  it("matches explicit bans in matchesClusterBan and isHardBannedCluster", () => {
    const bans = buildClusterHardBans(englishConfig);
    expect(isHardBannedCluster(["g", "z"], bans.codaFinal, bans.codaFinalAllowances)).toBe(true);
    expect(isHardBannedCluster(["n", "s"], bans.codaFinal, bans.codaFinalAllowances)).toBe(false);
    const withNs = buildClusterHardBans({
      ...englishConfig,
      bannedWordFinalCodas: [...(englishConfig.bannedWordFinalCodas ?? []), ["n", "s"]],
    });
    expect(withNs.codaFinal.has("n,s")).toBe(true);
    expect(matchesClusterBan(["n"], "s", withNs.codaFinal, withNs.codaFinalAllowances)).toBe(true);
    expect(isHardBannedCluster(["n", "s"], withNs.codaFinal, withNs.codaFinalAllowances)).toBe(true);
  });
});
