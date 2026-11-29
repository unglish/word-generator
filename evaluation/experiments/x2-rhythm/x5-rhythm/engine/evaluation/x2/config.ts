import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import type { Protocol } from "../quality/model.js";
import { validateProtocol } from "../quality/capture.js";
import { englishConfig } from "../../src/index.js";

export const BASE = "bdf494fa817f60adbdf1513367baa04c3c6ceb71";
export const protocol: Protocol = JSON.parse(await readFile(new URL("../quality/protocol.json", import.meta.url), "utf8"));
validateProtocol(protocol);
const confirmation = process.env.X2_CONFIRMATION_SEEDS;
const fresh: Record<string, number[]> | undefined = confirmation
  ? JSON.parse(await readFile(confirmation, "utf8")) : undefined;
const lexiconProfiles = protocol.profiles.filter(({ id }) => id === "lexicon-bare" || id === "lexicon-default");
if (fresh) {
  const used = new Set(protocol.profiles.flatMap(p => [...p.seeds.development, ...p.seeds.validation]));
  for (const profile of lexiconProfiles) {
    const seeds = fresh[profile.id];
    assert(Array.isArray(seeds) && seeds.length === 5, profile.id);
    for (const seed of seeds) {
      assert(Number.isInteger(seed) && seed >= 0 && seed < 2 ** 32 && !used.has(seed));
      used.add(seed);
    }
  }
}
export const profiles = lexiconProfiles
  .map(profile => fresh
    ? { ...profile, seeds: { ...profile.seeds, validation: fresh[profile.id] } }
    : profile);
export const targets = {
  production: englishConfig,
  control: { ...englishConfig, syllableStructure: {
    ...englishConfig.syllableStructure, letterLengthTargets: undefined, letterLengthRelaxedAfter: undefined,
  } },
};
export const arms = ["A", "B", "C", "D"] as const;
export type Arm = typeof arms[number];
