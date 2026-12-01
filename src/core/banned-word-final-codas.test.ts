import { describe, expect, it } from "vitest";
import { englishConfig } from "../config/english.js";
import {
  buildBannedWordFinalCodas,
  clusterKey,
} from "./phonotactic-tables.js";

const BAN_THRESHOLD = 0.01;

function codaFinalWeights(
  config: typeof englishConfig,
): Record<string, number> {
  const coda = config.clusterWeights?.coda;
  if (!coda || typeof coda !== "object" || !("final" in coda) || !coda.final) {
    return {};
  }
  return coda.final;
}

describe("bannedWordFinalCodas guard (X1 D1)", () => {
  it("lists every word-final coda cluster weight below 0.01", () => {
    const bans = buildBannedWordFinalCodas(englishConfig) ?? new Set();
    const below = Object.entries(codaFinalWeights(englishConfig)).filter(
      ([, weight]) => weight < BAN_THRESHOLD,
    );
    expect(below.length).toBeGreaterThan(0);
    for (const [key] of below) {
      expect(bans.has(key), `${key} is below ${BAN_THRESHOLD} but not banned`).toBe(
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
});
