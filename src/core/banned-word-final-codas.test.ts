import { describe, expect, it } from "vitest";
import { englishConfig } from "../config/english.js";
import type { LanguageConfig } from "../config/language.js";
import { rootPhonologyFromLanguage } from "./engines/language-adapters.js";
import { clusterBansAt, clusterKey, isHardBannedCluster, matchesClusterBan } from "./phonotactic-tables.js";

const tables = (bannedWordFinalCodas: LanguageConfig["bannedWordFinalCodas"]) =>
  rootPhonologyFromLanguage({ ...englishConfig, bannedWordFinalCodas }).tables;

describe("bannedWordFinalCodas guard", () => {
  it("matches the English /bs bz gs gz/ bans", () => {
    expect(tables(englishConfig.bannedWordFinalCodas).bannedWordFinalCodas).toEqual(
      new Set([
        clusterKey(["b", "s"]),
        clusterKey(["b", "z"]),
        clusterKey(["g", "s"]),
        clusterKey(["g", "z"]),
      ]),
    );
  });

  it("matches a ban at the end of a cluster", () => {
    const bans = tables([["g", "z"], ["n", "s"]]).bannedWordFinalCodas;
    expect(isHardBannedCluster(["g", "z"], bans)).toBe(true);
    expect(isHardBannedCluster(["l", "n", "s"], bans)).toBe(true);
    expect(isHardBannedCluster(["n", "t"], bans)).toBe(false);
    expect(matchesClusterBan(["n"], "s", bans)).toBe(true);
  });

  it("applies only to word-final codas", () => {
    const banned = tables([["n", "s"]]);
    expect(clusterBansAt(banned, "coda", true)).toBe(banned.bannedWordFinalCodas);
    expect(clusterBansAt(banned, "coda", false)).toBeUndefined();
    expect(clusterBansAt(banned, "onset", true)).toBeUndefined();
  });

  it.each([undefined, []])("bans nothing when the config lists %j", (none) => {
    expect(tables(none).bannedWordFinalCodas).toBeUndefined();
  });
});
