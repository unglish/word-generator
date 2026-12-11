import { describe, expect, it } from "vitest";
import { englishConfig } from "../config/english.js";
import {
  buildBannedWordFinalCodas,
  buildClusterHardBans,
  CLUSTER_WEIGHT_BAN_THRESHOLD,
  clusterKey,
  isHardBannedCluster,
  matchesClusterBan,
} from "./phonotactic-tables.js";

function codaFinalWeights(
  config: typeof englishConfig,
): Record<string, number> {
  const coda = config.clusterWeights?.coda;
  if (!coda || typeof coda !== "object" || !("final" in coda) || typeof coda.final !== "object") {
    return {};
  }
  return coda.final;
}

describe("bannedWordFinalCodas guard (X1 D1)", () => {
  it("lists every word-final coda cluster weight below 0.01", () => {
    const bans = buildBannedWordFinalCodas(englishConfig) ?? new Set();
    const below = Object.entries(codaFinalWeights(englishConfig)).filter(
      ([, weight]) => weight < CLUSTER_WEIGHT_BAN_THRESHOLD,
    );
    expect(below.length).toBeGreaterThan(0);
    for (const [key] of below) {
      expect(bans.has(key), `${key} is below ${CLUSTER_WEIGHT_BAN_THRESHOLD} but not banned`).toBe(
        true,
      );
    }
  });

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

  it("derives custom zero weights into hard bans for every slot", () => {
    const config = {
      ...englishConfig,
      clusterWeights: {
        ...englishConfig.clusterWeights,
        onset: { "t,r": 0 },
        coda: {
          final: { "n,d": 0 },
          nonFinal: { "m,p": 0 },
        },
      },
    };
    const bans = buildClusterHardBans(config);
    expect(bans.onset.has("t,r")).toBe(true);
    expect(bans.codaFinal.has("n,d")).toBe(true);
    expect(bans.codaNonFinal.has("m,p")).toBe(true);
  });

  it("records longer positive weights as allowances for longest-match", () => {
    const config = {
      ...englishConfig,
      clusterWeights: {
        ...englishConfig.clusterWeights,
        onset: { "t,r": 0, "s,t,r": 50 },
      },
    };
    const bans = buildClusterHardBans(config);
    expect(bans.onset.has("t,r")).toBe(true);
    expect(bans.onsetAllowances.has("s,t,r")).toBe(true);
    expect(matchesClusterBan(["t"], "r", bans.onset, bans.onsetAllowances)).toBe(true);
    expect(matchesClusterBan(["s", "t"], "r", bans.onset, bans.onsetAllowances)).toBe(
      false,
    );
  });

  it("lets an explicit ban win over a positive weight for the same cluster", () => {
    const config = {
      ...englishConfig,
      bannedWordFinalCodas: [
        ...(englishConfig.bannedWordFinalCodas ?? []),
        ["n", "s"],
      ],
    };
    const bans = buildClusterHardBans(config);
    expect(bans.codaFinal.has("n,s")).toBe(true);
    expect(bans.codaFinalAllowances.has("n,s")).toBe(false);
    expect(
      matchesClusterBan(["n"], "s", bans.codaFinal, bans.codaFinalAllowances),
    ).toBe(true);
    // Different-length longest-match still prefers a longer allowance.
    const onset = buildClusterHardBans({
      ...englishConfig,
      clusterWeights: {
        ...englishConfig.clusterWeights,
        onset: { "t,r": 0, "s,t,r": 50 },
      },
    });
    expect(
      matchesClusterBan(["s", "t"], "r", onset.onset, onset.onsetAllowances),
    ).toBe(false);
  });

  it("isHardBannedCluster mirrors incremental longest-match / equal-key bans", () => {
    const bans = buildClusterHardBans(englishConfig);
    expect(isHardBannedCluster(["g", "z"], bans.codaFinal, bans.codaFinalAllowances)).toBe(
      true,
    );
    expect(isHardBannedCluster(["n", "s"], bans.codaFinal, bans.codaFinalAllowances)).toBe(
      false,
    );
    const withNs = buildClusterHardBans({
      ...englishConfig,
      bannedWordFinalCodas: [
        ...(englishConfig.bannedWordFinalCodas ?? []),
        ["n", "s"],
      ],
    });
    expect(
      isHardBannedCluster(["n", "s"], withNs.codaFinal, withNs.codaFinalAllowances),
    ).toBe(true);
    // Banned prefix /st/ also rejects longer /str/ (incremental would stop at /t/).
    const stPrefix = buildClusterHardBans({
      ...englishConfig,
      clusterWeights: {
        ...englishConfig.clusterWeights,
        onset: { "s,t": 0 },
      },
    });
    expect(isHardBannedCluster(["s", "t"], stPrefix.onset, stPrefix.onsetAllowances)).toBe(
      true,
    );
    expect(
      isHardBannedCluster(["s", "t", "r"], stPrefix.onset, stPrefix.onsetAllowances),
    ).toBe(true);
    // Longer allowance still overrides a shorter ban.
    const onset = buildClusterHardBans({
      ...englishConfig,
      clusterWeights: {
        ...englishConfig.clusterWeights,
        onset: { "t,r": 0, "s,t,r": 50 },
      },
    });
    expect(isHardBannedCluster(["t", "r"], onset.onset, onset.onsetAllowances)).toBe(true);
    expect(isHardBannedCluster(["s", "t", "r"], onset.onset, onset.onsetAllowances)).toBe(
      false,
    );
  });
});
